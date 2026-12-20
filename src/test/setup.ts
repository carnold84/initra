import "fake-indexeddb/auto";
import { cleanup } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeAll } from "vitest";

beforeAll(() => {
  // jsdom implements neither; the sidebar, theme and router call them.
  window.matchMedia ??= ((query: string) => ({
    addEventListener: () => {},
    matches: false,
    media: query,
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  // Start the next test without any databases.
  globalThis.indexedDB = new IDBFactory();
});
