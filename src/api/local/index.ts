import type { Api } from "../contracts";
import { TIME_OUT_MS } from "./constants";
import type { LocalApiContext } from "./context";
import { type Db, initDB } from "./db";
import { createDocumentMethods } from "./documents";
import { createProjectMethods } from "./projects";
import { createTaskMethods } from "./tasks";

/**
 * Creates an `Api` backed by the browser's IndexedDB. Responses are delayed by
 * `delayMs` to mimic a network round trip. Results are mapped from stored
 * records into new objects, so callers never share references with storage.
 */
export const createLocalApi = (
  db: Db = initDB(),
  { delayMs = TIME_OUT_MS }: { delayMs?: number } = {},
): Api => {
  const delay = () => new Promise((resolve) => setTimeout(resolve, delayMs));
  const context: LocalApiContext = {
    read: async (fn) => {
      await delay();
      return db.read(fn);
    },
    write: async (fn) => {
      await delay();
      return db.write(fn);
    },
  };

  return {
    ...createDocumentMethods(context),
    ...createProjectMethods(context),
    ...createTaskMethods(context),
  };
};
