import { screen, within } from "@testing-library/react";

/**
 * Waits until the project called `name` is open, judged by the page's
 * breadcrumb, and returns the breadcrumb's element for that name.
 */
export const findOpenProject = async (name: string) =>
  within(
    await screen.findByRole("navigation", { name: "breadcrumb" }),
  ).findByText(name);
