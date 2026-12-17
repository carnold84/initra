import { act, render, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeEffect } from "@/components/theme-effect";
import {
  readStoredTheme,
  THEME_STORAGE_KEY,
  useTheme,
  useThemeStore,
} from "./use-theme";

const mockSystemTheme = (dark: boolean) => {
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

beforeEach(() => {
  // jsdom does not implement matchMedia; give it a stub that spies can replace.
  window.matchMedia ??= (() => ({})) as unknown as typeof window.matchMedia;
  document.documentElement.className = "";
  act(() => {
    useThemeStore.setState({ theme: "system" });
  });
});

describe("readStoredTheme", () => {
  it.each([
    [null, "system"],
    ["purple", "system"],
    ["dark", "dark"],
    ["light", "light"],
  ])("reads %s as %s", (stored, expected) => {
    if (stored !== null) {
      localStorage.setItem(THEME_STORAGE_KEY, stored);
    }

    expect(readStoredTheme()).toBe(expected);
  });
});

describe("useTheme", () => {
  it("follows the operating system when set to system", () => {
    const system = mockSystemTheme(false);
    const { result } = renderHook(() => useTheme());

    expect(result.current).toMatchObject({
      resolvedTheme: "light",
      theme: "system",
    });

    act(() => system.setDark(true));

    expect(result.current.resolvedTheme).toBe("dark");
  });

  it("persists an explicit choice", () => {
    mockSystemTheme(false);
    const { result } = renderHook(() => useTheme());

    act(() => result.current.setTheme("dark"));

    expect(result.current).toMatchObject({
      resolvedTheme: "dark",
      theme: "dark",
    });
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});

describe("ThemeEffect", () => {
  it("applies the resolved theme to the html element", () => {
    mockSystemTheme(true);
    render(createElement(ThemeEffect));

    expect(document.documentElement).toHaveProperty("className", "dark");

    act(() => useThemeStore.getState().setTheme("light"));

    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
