import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyTheme, readStoredTheme, THEME_STORAGE_KEY } from "./theme";

beforeEach(() => {
  document.documentElement.className = "";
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

  it("falls back to system when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Access is denied.", "SecurityError");
    });

    expect(readStoredTheme()).toBe("system");
  });
});

describe("applyTheme", () => {
  it("sets the dark class and colour scheme on the html element", () => {
    applyTheme("dark");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");

    applyTheme("light");

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });
});
