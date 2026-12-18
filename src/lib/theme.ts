import { create } from "zustand";

export const THEMES = ["dark", "light", "system"] as const;

export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = Exclude<Theme, "system">;

/** Must match the key read by the inline script in index.html. */
export const THEME_STORAGE_KEY = "planning-app-theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const isTheme = (value: unknown): value is Theme =>
  THEMES.includes(value as Theme);

/** Reads the saved theme, falling back to "system" for missing or bad values. */
export const readStoredTheme = (): Theme => {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  return isTheme(stored) ? stored : "system";
};

type ThemeState = {
  setTheme: (theme: Theme) => void;
  theme: Theme;
};

export const useThemeStore = create<ThemeState>((set) => ({
  setTheme: (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    set({ theme });
  },
  theme: readStoredTheme(),
}));

/** Subscribes to OS light/dark changes. Returns an unsubscribe function. */
export const subscribeToSystemTheme = (onChange: () => void) => {
  const mql = window.matchMedia(DARK_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};

export const getSystemTheme = (): ResolvedTheme =>
  window.matchMedia(DARK_QUERY).matches ? "dark" : "light";

/** Applies the resolved theme to the document root. */
export const applyTheme = (theme: ResolvedTheme) => {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
};
