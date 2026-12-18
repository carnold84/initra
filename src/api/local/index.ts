import type { Api } from "../contracts";
import { TIME_OUT_MS } from "./constants";
import type { LocalApiContext } from "./context";
import { type Db, initDB } from "./db";
import { createDocumentMethods } from "./documents";
import { createProjectMethods } from "./projects";
import { createTaskMethods } from "./tasks";

/**
 * Creates an `Api` backed by browser storage. Responses are delayed by
 * `delayMs` to mimic a network round trip. Results are mapped from stored
 * records into new objects, so callers never share references with storage.
 */
export const createLocalApi = (
  db: Db = initDB(),
  { delayMs = TIME_OUT_MS }: { delayMs?: number } = {},
): Api => {
  const respond: LocalApiContext["respond"] = (fn) =>
    new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          // Reading, changing and saving happen in one synchronous step, so
          // another tab cannot write in between.
          db.refresh();

          if (db.error) {
            throw db.error;
          }

          resolve(fn());
        } catch (error) {
          reject(error);
        }
      }, delayMs);
    });
  const context: LocalApiContext = { db, respond };

  return {
    ...createDocumentMethods(context),
    ...createProjectMethods(context),
    ...createTaskMethods(context),
  };
};
