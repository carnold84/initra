import { screen, within } from "@testing-library/react";

/**
 * Waits until the project called `name` is open, judged by the name in the
 * page's header, and returns that element. The sidebar also shows the name,
 * so this looks only in the main area.
 */
export const findOpenProject = async (name: string) =>
  within(await screen.findByRole("main")).findByText(name);
