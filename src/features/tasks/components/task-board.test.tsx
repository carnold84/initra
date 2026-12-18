import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Task } from "@/api/contracts";
import { PROJECT_IDS, TASK_IDS, taskRecord } from "@/test/fixtures";
import { renderApp } from "@/test/render";

const PROJECT = PROJECT_IDS[0];
const BOARD_PATH = `/projects/${PROJECT}/tasks`;

const seededTasks = () => [
  taskRecord(TASK_IDS[0], PROJECT, "Write brief", {
    description: "First line\nSecond line",
    priority: "high",
  }),
  taskRecord(TASK_IDS[1], PROJECT, "Book venue", { position: 1 }),
  taskRecord(TASK_IDS[2], PROJECT, "Draft agenda", { status: "in_progress" }),
];

const renderBoard = (options: Parameters<typeof renderApp>[1] = {}) =>
  renderApp(BOARD_PATH, {
    projects: ["Alpha"],
    tasks: seededTasks(),
    ...options,
  });

const column = async (name: string) =>
  screen.findByRole("region", { name: new RegExp(`^${name}`) });

/** The task titles shown in a column, top to bottom. */
const titlesIn = async (name: string) =>
  within(await column(name))
    .queryAllByRole("listitem")
    .map((item) => within(item).getAllByRole("link")[0]?.textContent);

describe("TaskBoard", () => {
  it("shows each column's tasks in order, with hints for empty columns", async () => {
    renderBoard();

    expect(await titlesIn("To do")).toEqual(["Write brief", "Book venue"]);
    expect(await titlesIn("In progress")).toEqual(["Draft agenda"]);
    expect(await titlesIn("Done")).toEqual([]);
    expect(within(await column("Done")).getByText("No tasks")).toBeTruthy();

    const card = within(await column("To do")).getAllByRole("listitem")[0];
    if (!card) {
      throw new Error("Card not found.");
    }
    expect(within(card).getByText("First line")).toBeTruthy();
    expect(within(card).queryByText("Second line")).toBeNull();
    expect(within(card).getByText("High")).toBeTruthy();
  });

  it("adds a task to the end of a column and keeps the field open", async () => {
    const { api, user } = renderBoard();
    const done = await column("Done");

    await user.click(within(done).getByRole("button", { name: "Add task" }));
    const input = within(done).getByRole("textbox", {
      name: "New task in Done",
    });
    await user.type(input, "  Send invites {Enter}");

    await waitFor(async () => {
      expect(await titlesIn("Done")).toEqual(["Send invites"]);
    });
    expect((input as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(input);
    expect((await api.getTasks(PROJECT)).map((t) => t.title)).toContain(
      "Send invites",
    );
  });

  it("rejects a blank title without saving", async () => {
    const { api, user } = renderBoard();
    const todo = await column("To do");

    await user.click(within(todo).getByRole("button", { name: "Add task" }));
    await user.type(
      within(todo).getByRole("textbox", { name: "New task in To do" }),
      "   {Enter}",
    );

    expect(await within(todo).findByText("Title is required.")).toBeTruthy();
    expect(await api.getTasks(PROJECT)).toHaveLength(3);
  });

  it("opens a task's details from its card", async () => {
    const { router, user } = renderBoard();

    await user.click(await screen.findByRole("link", { name: "Write brief" }));

    const sheet = await screen.findByRole("dialog");
    expect(router.state.location.search).toEqual({ task: TASK_IDS[0] });
    expect(
      (within(sheet).getByLabelText("Title") as HTMLInputElement).value,
    ).toBe("Write brief");
    expect(
      (within(sheet).getByLabelText("Description") as HTMLTextAreaElement)
        .value,
    ).toBe("First line\nSecond line");
    expect(
      within(sheet).getByRole("combobox", { name: "Priority" }).textContent,
    ).toContain("High");
  });

  it("saves edits from the details sheet and closes it", async () => {
    const { router, user } = renderApp(`${BOARD_PATH}?task=${TASK_IDS[1]}`, {
      projects: ["Alpha"],
      tasks: seededTasks(),
    });
    const sheet = await screen.findByRole("dialog");

    const title = within(sheet).getByLabelText("Title");
    await user.clear(title);
    await user.type(title, "Book a bigger venue");
    await user.click(within(sheet).getByRole("combobox", { name: "Priority" }));
    await user.click(await screen.findByRole("option", { name: "Medium" }));
    await user.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(router.state.location.search).toEqual({});
    expect(await titlesIn("To do")).toEqual([
      "Write brief",
      "Book a bigger venue",
    ]);
    expect(within(await column("To do")).getByText("Medium")).toBeTruthy();
  });

  it("deletes a task after confirming", async () => {
    const { api, user } = renderApp(`${BOARD_PATH}?task=${TASK_IDS[0]}`, {
      projects: ["Alpha"],
      tasks: seededTasks(),
    });
    const sheet = await screen.findByRole("dialog");

    await user.click(
      within(sheet).getByRole("button", { name: "Delete Task" }),
    );
    const confirm = await screen.findByRole("alertdialog");
    await user.click(
      within(confirm).getByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(async () => {
      expect(await titlesIn("To do")).toEqual(["Book venue"]);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect((await api.getTasks(PROJECT)).map((t) => t.id)).not.toContain(
      TASK_IDS[0],
    );
  });

  it("moves a task with the menu before the API answers", async () => {
    let finish: () => void = () => undefined;
    const { user } = renderBoard({
      overrideApi: (api) => ({
        moveTask: (taskId, input) =>
          new Promise<Task[]>((resolve, reject) => {
            finish = () => {
              api.moveTask(taskId, input).then(resolve, reject);
            };
          }),
      }),
    });

    await user.click(
      await screen.findByRole("button", { name: "Actions for Write brief" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Done" }));

    expect(await titlesIn("Done")).toEqual(["Write brief"]);
    expect(await titlesIn("To do")).toEqual(["Book venue"]);

    finish();

    await waitFor(async () => {
      expect(await titlesIn("Done")).toEqual(["Write brief"]);
    });
    expect(await titlesIn("To do")).toEqual(["Book venue"]);
  });

  it("puts a task back and shows the error when a move fails", async () => {
    const { user } = renderBoard({
      overrideApi: () => ({
        moveTask: () => Promise.reject(new Error("Storage is locked.")),
      }),
    });

    await user.click(
      await screen.findByRole("button", { name: "Actions for Draft agenda" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Done" }));

    expect(
      await screen.findByText("Couldn't move the task: Storage is locked."),
    ).toBeTruthy();
    expect(await titlesIn("In progress")).toEqual(["Draft agenda"]);
    expect(await titlesIn("Done")).toEqual([]);
  });
});
