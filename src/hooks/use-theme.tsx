import { useEffect, useState } from "react";
import { create } from "zustand";

type Theme = "dark" | "light" | "system";

const THEME_STORAGE_KEY = "planning-app-theme";

type ThemeState = {
  setTheme: (theme: Theme) => void;
  theme: Theme;
};

const useThemeStore = create<ThemeState>((set) => ({
  setTheme: (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    set({
      theme,
    });
  },
  theme: (localStorage.getItem(THEME_STORAGE_KEY) as Theme) ?? "system",
}));

const resolveTheme = (theme: Theme): Theme => {
  if (theme === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  return theme;
};

export const useTheme = () => {
  const setTheme = useThemeStore((state) => state.setTheme);
  const theme = useThemeStore((state) => state.theme);
  const [themeClass, setThemeClass] = useState(resolveTheme(theme));

  useEffect(() => {
    const unsubscribeStore = useThemeStore.subscribe(({ theme }) => {
      const themeClass = resolveTheme(theme);
      setThemeClass(themeClass);
    });

    return () => {
      unsubscribeStore();
    };
  }, []);

  useEffect(() => {
    const body = document.querySelector("body");
    if (body) {
      body.classList.remove(themeClass === "dark" ? "light" : "dark");
      body.classList.add(themeClass);
      setThemeClass(themeClass);
    }
  }, [themeClass]);

  return {
    setTheme,
    theme: themeClass,
  };
};
