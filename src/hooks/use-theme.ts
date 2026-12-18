import { useSyncExternalStore } from "react";
import {
  getSystemTheme,
  type ResolvedTheme,
  subscribeToSystemTheme,
  useThemeStore,
} from "@/lib/theme";

/**
 * Returns the user's chosen theme, the theme actually in effect (following
 * the OS when the choice is "system"), and a setter that persists the choice.
 */
export const useTheme = () => {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
  );
  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  return { resolvedTheme, setTheme, theme };
};
