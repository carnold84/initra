import { z } from "zod";
import { LOCAL_STORE_KEY } from "./constants";
import {
  type ProjectRecord,
  projectRecordSchema,
  type TaskRecord,
  taskRecordSchema,
} from "./records";

const dataSchema = z.object({
  projects: z.array(projectRecordSchema),
  // Data saved before tasks existed has no `tasks` key, and must still load.
  tasks: z.array(taskRecordSchema).default([]),
});

type Data = {
  projects: ProjectRecord[];
  tasks: TaskRecord[];
};

export type Db = {
  data: Data;
  /** Set when the stored data could not be read; all API calls then fail. */
  error: Error | null;
  /**
   * Re-reads `data` and `error` from storage. Other tabs write to the same
   * key, so call this before each operation: `update` saves everything, and
   * would otherwise erase what they changed.
   */
  refresh: () => void;
  /** Saves all of `data` to storage. */
  update: () => void;
};

const readData = (storage: Storage): { data: Data; error: Error | null } => {
  const json = storage.getItem(LOCAL_STORE_KEY);

  if (json === null) {
    const data: Data = { projects: [], tasks: [] };
    storage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
    return { data, error: null };
  }

  try {
    const result = dataSchema.safeParse(JSON.parse(json));

    if (!result.success) {
      return {
        data: { projects: [], tasks: [] },
        error: new Error("Stored project data is invalid."),
      };
    }

    return { data: result.data, error: null };
  } catch {
    return {
      data: { projects: [], tasks: [] },
      error: new Error("Stored project data could not be read."),
    };
  }
};

/**
 * Loads the local database from storage. Invalid stored data is never
 * overwritten: `error` is set instead so the user's data can be recovered.
 */
export const initDB = (storage: Storage = localStorage): Db => {
  const db: Db = {
    ...readData(storage),
    refresh: () => {
      Object.assign(db, readData(storage));
    },
    update: () => {
      storage.setItem(LOCAL_STORE_KEY, JSON.stringify(db.data));
    },
  };

  return db;
};
