import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Api } from "@/api/contracts";
import {
  DOCUMENT_IDS,
  featureRecord,
  PROJECT_IDS,
  TASK_IDS,
  taskRecord,
} from "@/test/fixtures";
import { renderApp } from "@/test/render";

const PROJECT = PROJECT_IDS[0];
const BOARD_PATH = `/projects/${PROJECT}/tasks`;
const LOGIN_PATH = `/projects/${PROJECT}/features/${DOCUMENT_IDS[0]}`;

const renderAt = (
  path: string,
  options: Parameters<typeof renderApp>[1] = {},
) =>
  renderApp(path, {
    documents: [
      featureRecord(DOCUMENT_IDS[0], PROJECT, "Login"),
      featureRecord(DOCUMENT_IDS[1], PROJECT, "", { position: 1 }),
    ],
    projects: ["Alpha"],
    tasks: [
      taskRecord(TASK_IDS[0], PROJECT, "Ship form", {
        document_id: DOCUMENT_IDS[0],
        status: "done",
      }),
      taskRecord(TASK_IDS[1], PROJECT, "Add button", {
        document_id: DOCUMENT_IDS[0],
        priority: "high",
      }),
      taskRecord(TASK_IDS[2], PROJECT, "Unrelated", { position: 1 }),
    ],
    ...options,
  });

const findSection = () => screen.findByRole("region", { name: "Tasks" });
const rowTitles = async () =>
  within(await findSection())
    .queryAllByRole("listitem")
    .map((row) => within(row).getByRole("link").textContent);
const findTitle = () =>
  screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Title" });

describe("a document's tasks", () => {
  it("lists only its tasks, in board order, and collapses", async () => {
    const { user } = renderAt(LOGIN_PATH);

    const toggle = await screen.findByRole("button", {
      name: /Tasks.*1 of 2 done/,
    });
    expect(await rowTitles()).toEqual(["Add button", "Ship form"]);
    expect(within(await findSection()).getByText("High")).toBeTruthy();

    await user.click(toggle);
    await waitFor(async () => {
      expect(await rowTitles()).toEqual([]);
    });
  });

  it("adds a task already assigned to the document", async () => {
    const { api, user } = renderAt(LOGIN_PATH);

    await user.click(await screen.findByRole("button", { name: "Add task" }));
    await user.type(
      screen.getByRole("textbox", { name: "New task in To do" }),
      "Write copy{Enter}",
    );

    await waitFor(async () => {
      expect(await rowTitles()).toEqual([
        "Add button",
        "Write copy",
        "Ship form",
      ]);
    });
    expect(
      (await api.getTasks(PROJECT)).find((t) => t.title === "Write copy"),
    ).toMatchObject({ documentId: DOCUMENT_IDS[0], status: "todo" });
  });

  it("changes a task's status from its row", async () => {
    const { api, user } = renderAt(LOGIN_PATH);

    await user.click(
      await screen.findByRole("combobox", { name: "Status of Add button" }),
    );
    await user.click(await screen.findByRole("option", { name: "Done" }));

    expect(
      await screen.findByRole("button", { name: /2 of 2 done/ }),
    ).toBeTruthy();
    await waitFor(async () => {
      expect(
        (await api.getTasks(PROJECT)).filter((t) => t.status === "done"),
      ).toHaveLength(2);
    });
  });

  it("opens a task over the page without remounting the document", async () => {
    const { router, user } = renderAt(LOGIN_PATH, {
      // Slower than the router's pending delay.
      overrideApi: (api: Api) => ({
        getDocument: async (id) => {
          await new Promise((resolve) => setTimeout(resolve, 400));
          return api.getDocument(id);
        },
      }),
    });
    const title = await findTitle();

    await user.click(await screen.findByRole("link", { name: "Add button" }));
    const sheet = await screen.findByRole("dialog");
    expect(router.state.location.pathname).toBe(LOGIN_PATH);
    expect(router.state.location.search).toEqual({ task: TASK_IDS[1] });
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(title.isConnected).toBe(true);

    router.history.back();
    await waitFor(() => {
      expect(sheet.isConnected).toBe(false);
    });
    expect(title.isConnected).toBe(true);
  });

  it("opens a task without a warning when the document can't be saved", async () => {
    const { user } = renderAt(LOGIN_PATH, {
      overrideApi: () => ({
        updateDocument: () => Promise.reject(new Error("Storage is full.")),
      }),
    });

    await user.type(await findTitle(), "!");
    await user.click(await screen.findByRole("link", { name: "Add button" }));

    expect(
      await screen.findByRole("dialog", { name: "Task details" }),
    ).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("removes a task from the list when it is unassigned", async () => {
    const { user } = renderAt(`${LOGIN_PATH}?task=${TASK_IDS[1]}`);
    const sheet = await screen.findByRole("dialog");

    await user.click(
      await within(sheet).findByRole("combobox", { name: "Assigned to" }),
    );
    await user.click(await screen.findByRole("option", { name: "None" }));
    await user.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(async () => {
      expect(await rowTitles()).toEqual(["Ship form"]);
    });
  });

  it("keeps the document usable when tasks fail to load", async () => {
    renderAt(LOGIN_PATH, {
      overrideApi: () => ({
        getTasks: () => Promise.reject(new Error("Offline.")),
      }),
    });

    expect(await screen.findByText("Couldn't load tasks")).toBeTruthy();
    expect((await findTitle()).value).toBe("Login");
  });

  it("says what happens to its tasks, then unassigns them when deleted", async () => {
    const { api, router, user } = renderAt(LOGIN_PATH);

    await rowTitles();
    await user.click(await screen.findByRole("button", { name: "Open menu" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    expect(
      await screen.findByText(/Its 2 tasks will be kept, but no longer/),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Yes, delete it" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(BOARD_PATH);
    });
    expect(
      await screen.findByRole("link", { name: "Add button" }),
    ).toBeTruthy();
    expect((await api.getTasks(PROJECT)).map((t) => t.documentId)).toEqual([
      null,
      null,
      null,
    ]);
  });
});

describe("assigning on the board", () => {
  it("assigns a task from its details and links its card to the document", async () => {
    const { router, user } = renderAt(`${BOARD_PATH}?task=${TASK_IDS[2]}`);
    const sheet = await screen.findByRole("dialog");

    await user.click(
      await within(sheet).findByRole("combobox", { name: "Assigned to" }),
    );
    expect(
      await screen.findByText("Features", {
        selector: "[data-slot=select-label]",
      }),
    ).toBeTruthy();
    expect(
      await screen.findByRole("option", { name: "Untitled" }),
    ).toBeTruthy();
    await user.click(screen.getByRole("option", { name: "Login" }));
    expect(
      await within(sheet).findByRole("link", { name: "Open Login" }),
    ).toBeTruthy();
    await user.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    const card = (
      await screen.findByRole("link", { name: "Unrelated" })
    ).closest("li");
    if (!card) {
      throw new Error("Card not found.");
    }
    await user.click(await within(card).findByRole("link", { name: "Login" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(LOGIN_PATH);
    });
  });

  it("still saves tasks, keeping their document, when documents fail to load", async () => {
    const { api, user } = renderAt(`${BOARD_PATH}?task=${TASK_IDS[1]}`, {
      overrideApi: () => ({
        getDocuments: () => Promise.reject(new Error("Offline.")),
      }),
    });
    const sheet = await screen.findByRole("dialog");

    expect(
      await within(sheet).findByText(
        "Couldn't load what it can be assigned to",
      ),
    ).toBeTruthy();
    await user.type(within(sheet).getByLabelText("Title"), "!");
    await user.click(within(sheet).getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("link", { name: "Add button!" }),
    ).toBeTruthy();
    expect(
      (await api.getTasks(PROJECT)).find((t) => t.id === TASK_IDS[1]),
    ).toMatchObject({ documentId: DOCUMENT_IDS[0] });
  });
});
