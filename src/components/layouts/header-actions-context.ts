import { createContext } from "react";

/**
 * The element in the header that holds the current page's controls. It is null
 * until the header mounts, and undefined outside a layout that provides it.
 */
export const HeaderActionsContext = createContext<
  HTMLElement | null | undefined
>(undefined);
