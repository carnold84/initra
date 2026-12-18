import { z } from "zod";
import { LOCAL_STORE_KEY } from "./constants";
import { type ProjectRecord, projectRecordSchema } from "./records";

const dataSchema = z.object({
  projects: z.array(projectRecordSchema),
});

type Data = {
  projects: ProjectRecord[];
};

export type Db = {
  data: Data;
  /** Set when the stored data could not be read; all API calls then fail. */
  error: Error | null;
  update: () => void;
};

const readData = (storage: Storage): { data: Data; error: Error | null } => {
  const json = storage.getItem(LOCAL_STORE_KEY);

  if (json === null) {
    const data: Data = { projects: [] };
    storage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
    return { data, error: null };
  }

  try {
    const result = dataSchema.safeParse(JSON.parse(json));

    if (!result.success) {
      return {
        data: { projects: [] },
        error: new Error("Stored project data is invalid."),
      };
    }

    return { data: result.data, error: null };
  } catch {
    return {
      data: { projects: [] },
      error: new Error("Stored project data could not be read."),
    };
  }
};

/**
 * Loads the local database from storage. Invalid stored data is never
 * overwritten: `error` is set instead so the user's data can be recovered.
 */
export const initDB = (storage: Storage = localStorage): Db => {
  const { data, error } = readData(storage);

  return {
    data,
    error,
    update: () => {
      storage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
    },
  };
};
