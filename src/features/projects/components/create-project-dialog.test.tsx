import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderApp } from "@/test/render";

const openDialog = async (options?: Parameters<typeof renderApp>[1]) => {
  const app = renderApp("/projects", options);
  await app.user.click(
    await screen.findByRole("button", { name: "Create Project" }),
  );
  await screen.findByRole("dialog");
  return app;
};

describe("CreateProjectDialog", () => {
  it("shows a validation error for a blank name and does not call the API", async () => {
    const createProject = vi.fn();
    const { user } = await openDialog({
      overrideApi: () => ({ createProject }),
    });

    await user.type(screen.getByLabelText("Name"), "   ");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Name is required.")).toBeTruthy();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(createProject).not.toHaveBeenCalled();
  });

  it("creates the project with trimmed input, closes and opens it", async () => {
    const { api, router, user } = await openDialog();

    await user.type(screen.getByLabelText("Name"), "  Alpha ");
    await user.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(
        /^\/projects\/[\w-]+\/tasks$/,
      );
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    const [project] = await api.getProjects();
    expect(project).toMatchObject({ description: null, name: "Alpha" });
    expect(router.state.location.pathname).toBe(
      `/projects/${project?.id}/tasks`,
    );
  });

  it("shows the API error when creation fails and stays put", async () => {
    const { router, user } = await openDialog({
      overrideApi: () => ({
        createProject: () => Promise.reject(new Error("Storage is full.")),
      }),
    });

    await user.type(screen.getByLabelText("Name"), "Alpha");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Storage is full.")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(router.state.location.pathname).not.toMatch(/^\/projects\/./);
  });
});
