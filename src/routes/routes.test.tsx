import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PROJECT_IDS } from "@/test/fixtures";
import { findOpenProject } from "@/test/queries";
import { renderApp } from "@/test/render";

const NOT_FOUND = "We couldn't find what you were looking for.";

describe("routes", () => {
  it("opens the first project's tasks when visiting / with projects", async () => {
    const { router } = renderApp("/", { projects: ["Alpha", "Beta"] });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/projects/${PROJECT_IDS[0]}/tasks`,
      );
    });
    await findOpenProject("Alpha");
    expect(screen.getByRole("heading", { name: "Tasks" })).toBeTruthy();
  });

  it("opens tasks when visiting a project's root", async () => {
    const { router } = renderApp(`/projects/${PROJECT_IDS[1]}`, {
      projects: ["Alpha", "Beta"],
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/projects/${PROJECT_IDS[1]}/tasks`,
      );
    });
    await findOpenProject("Beta");
  });

  it("shows the project and section in the breadcrumb", async () => {
    renderApp(`/projects/${PROJECT_IDS[0]}/tasks`, { projects: ["Alpha"] });

    const breadcrumb = await screen.findByRole("navigation", {
      name: "breadcrumb",
    });
    expect(
      within(breadcrumb).getByRole("link", { name: "Alpha" }),
    ).toBeTruthy();
    expect(within(breadcrumb).getByText("Tasks")).toBeTruthy();
  });

  it("marks the current section active in the sidebar", async () => {
    renderApp(`/projects/${PROJECT_IDS[0]}/tasks`, { projects: ["Alpha"] });

    const link = await screen.findByRole("link", { name: "Tasks" });
    expect(link.hasAttribute("data-active")).toBe(true);
  });

  it("shows the empty state inside the shell when there are no projects", async () => {
    const { router } = renderApp("/");

    expect(await screen.findByText("No Projects Yet")).toBeTruthy();
    expect(router.state.location.pathname).toBe("/projects");
    expect(screen.getByRole("button", { name: "Toggle theme" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Tasks" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Open project settings" }),
    ).toBeNull();
  });

  it("shows the board without a details sheet for an unknown task id", async () => {
    renderApp(`/projects/${PROJECT_IDS[0]}/tasks?task=missing`, {
      projects: ["Alpha"],
    });

    expect(await screen.findByRole("heading", { name: "Tasks" })).toBeTruthy();
    expect(screen.getByRole("region", { name: /^To do/ })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows not-found for an unknown project id", async () => {
    renderApp("/projects/00000000-0000-4000-8000-00000000dead", {
      projects: ["Alpha"],
    });

    expect(await screen.findByText(NOT_FOUND)).toBeTruthy();
  });

  it("shows not-found for an unknown project's tasks", async () => {
    renderApp("/projects/00000000-0000-4000-8000-00000000dead/tasks", {
      projects: ["Alpha"],
    });

    expect(await screen.findByText(NOT_FOUND)).toBeTruthy();
  });
});
