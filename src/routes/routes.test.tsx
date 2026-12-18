import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PROJECT_IDS } from "@/test/fixtures";
import { renderApp } from "@/test/render";

describe("routes", () => {
  it("opens the first project when visiting / with projects", async () => {
    const { router } = renderApp("/", { projects: ["Alpha", "Beta"] });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/projects/${PROJECT_IDS[0]}`,
      );
    });
    expect(await screen.findByRole("heading", { name: "Alpha" })).toBeTruthy();
  });

  it("shows the empty state inside the shell when there are no projects", async () => {
    const { router } = renderApp("/");

    expect(await screen.findByText("No Projects Yet")).toBeTruthy();
    expect(router.state.location.pathname).toBe("/projects");
    expect(screen.getByRole("link", { name: "Home" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Toggle theme" })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Open project settings" }),
    ).toBeNull();
  });

  it("shows not-found for an unknown project id", async () => {
    renderApp("/projects/00000000-0000-4000-8000-00000000dead", {
      projects: ["Alpha"],
    });

    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeTruthy();
  });
});
