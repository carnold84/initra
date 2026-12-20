import { act, render, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeEffect } from "@/components/theme-effect";
import { THEME_STORAGE_KEY, useThemeStore } from "@/lib/theme";
import { mockSystemTheme } from "@/test/match-media";
import { useTheme } from "./use-theme";

beforeEach(() => {
  document.documentElement.className = "";
  act(() => {
    useThemeStore.setState({ theme: "system" });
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

  it("applies a choice that cannot be stored", () => {
    mockSystemTheme(false);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage is full.", "QuotaExceededError");
    });
    const { result } = renderHook(() => useTheme());

    act(() => result.current.setTheme("dark"));

    expect(result.current).toMatchObject({
      resolvedTheme: "dark",
      theme: "dark",
    });
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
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
