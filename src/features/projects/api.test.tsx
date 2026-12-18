import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PROJECT_IDS, TASK_IDS, taskRecord } from "@/test/fixtures";
import { findOpenProject } from "@/test/queries";
import { renderApp } from "@/test/render";
import { projectKeys } from "./api";

const deleteCurrentProject = async (
  user: ReturnType<typeof renderApp>["user"],
) => {
  await user.click(
    await screen.findByRole("button", { name: "Open project settings" }),
  );
  await user.click(
    await screen.findByRole("button", { name: "Delete Project" }),
  );
  const confirm = await screen.findByRole("alertdialog");
  await user.click(
    within(confirm).getByRole("button", { name: "Yes, delete it" }),
  );
};

describe("useDeleteProject", () => {
  it("drops the deleted project's cached tasks", async () => {
    const { queryClient, user } = renderApp(`/projects/${PROJECT_IDS[0]}`, {
      projects: ["Alpha", "Beta"],
      tasks: [taskRecord(TASK_IDS[0], PROJECT_IDS[0], "Write brief")],
    });
    await screen.findByRole("link", { name: "Write brief" });
    const tasksKey = ["projects", PROJECT_IDS[0], "tasks"];
    expect(queryClient.getQueryData(tasksKey)).toBeDefined();

    await deleteCurrentProject(user);

    await findOpenProject("Beta");
    await waitFor(() => {
      expect(queryClient.getQueryData(tasksKey)).toBeUndefined();
    });
  });

  it("opens the next project and drops the deleted one from the cache", async () => {
    const { api, queryClient, router, user } = renderApp(
      `/projects/${PROJECT_IDS[0]}`,
      { projects: ["Alpha", "Beta"] },
    );
    await findOpenProject("Alpha");

    await deleteCurrentProject(user);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/projects/${PROJECT_IDS[1]}/tasks`,
      );
    });
    await findOpenProject("Beta");
    expect((await api.getProjects()).map((p) => p.name)).toEqual(["Beta"]);
    await waitFor(() => {
      expect(
        queryClient.getQueryData(projectKeys.detail(PROJECT_IDS[0])),
      ).toBeUndefined();
    });
  });

  it("shows the empty state after deleting the last project", async () => {
    const { router, user } = renderApp(`/projects/${PROJECT_IDS[0]}`, {
      projects: ["Alpha"],
    });
    await findOpenProject("Alpha");

    await deleteCurrentProject(user);

    expect(await screen.findByText("No Projects Yet")).toBeTruthy();
    expect(router.state.location.pathname).toBe("/projects");
  });

  it("stays on the project and shows the error when deleting fails", async () => {
    const { router, user } = renderApp(`/projects/${PROJECT_IDS[0]}`, {
      overrideApi: () => ({
        deleteProject: () => Promise.reject(new Error("Storage is locked.")),
      }),
      projects: ["Alpha", "Beta"],
    });
    await findOpenProject("Alpha");

    await deleteCurrentProject(user);

    expect(await screen.findByText("Storage is locked.")).toBeTruthy();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(router.state.location.pathname).toBe(
      `/projects/${PROJECT_IDS[0]}/tasks`,
    );
  });
});

describe("projectQueryOptions", () => {
  it("uses the cached list instead of fetching listed projects", async () => {
    const getProject = vi.fn();
    const { user } = renderApp("/projects", {
      overrideApi: (api) => ({
        getProject: getProject.mockImplementation(api.getProject),
      }),
      projects: ["Alpha", "Beta"],
    });
    await findOpenProject("Alpha");

    const [switcher] = screen.getAllByRole("button", { name: /Alpha/ });
    if (!switcher) {
      throw new Error("Project switcher not found.");
    }
    await user.click(switcher);
    await user.click(await screen.findByRole("menuitem", { name: "Beta" }));

    await findOpenProject("Beta");
    expect(getProject).not.toHaveBeenCalled();
  });
});
