import { vi } from "vitest";

/**
 * Replaces `window.matchMedia` with a controllable fake. Call `setDark` to
 * simulate the OS switching between light and dark mode.
 */
export const mockSystemTheme = (dark: boolean) => {
  const listeners = new Set<() => void>();
  const mql = {
    addEventListener: (_: string, listener: () => void) =>
      listeners.add(listener),
    matches: dark,
    removeEventListener: (_: string, listener: () => void) =>
      listeners.delete(listener),
  };
  vi.spyOn(window, "matchMedia").mockReturnValue(
    mql as unknown as MediaQueryList,
  );

  return {
    setDark: (value: boolean) => {
      mql.matches = value;
      for (const listener of listeners) {
        listener();
      }
    },
  };
};
