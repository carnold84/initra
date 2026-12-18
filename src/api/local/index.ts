import type { z } from "zod";
import {
  type Api,
  createProjectInputSchema,
  updateProjectInputSchema,
} from "../contracts";
import { NotFoundError, ValidationError } from "../errors";
import { LOCAL_USER, TIME_OUT_MS } from "./constants";
import { type Db, initDB } from "./db";
import { type ProjectRecord, toProject } from "./records";

const parse = <T extends z.ZodType>(schema: T, input: unknown): z.output<T> => {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ValidationError(
      result.error.issues[0]?.message ?? "Invalid input.",
    );
  }

  return result.data;
};

/**
 * Creates an `Api` backed by browser storage. Responses are delayed by
 * `delayMs` to mimic a network round trip. Results are mapped from stored
 * records into new objects, so callers never share references with storage.
 */
export const createLocalApi = (
  db: Db = initDB(),
  { delayMs = TIME_OUT_MS }: { delayMs?: number } = {},
): Api => {
  const respond = <T>(fn: () => T): Promise<T> => {
    return new Promise((resolve, reject) => {
      if (db.error) {
        reject(db.error);
        return;
      }

      setTimeout(() => {
        try {
          resolve(fn());
        } catch (error) {
          reject(error);
        }
      }, delayMs);
    });
  };

  const findRecord = (projectId: string): ProjectRecord => {
    const record = db.data.projects.find((p) => p.id === projectId);

    if (!record) {
      throw new NotFoundError("Project not found.");
    }

    return record;
  };

  return {
    createProject: (input) =>
      respond(() => {
        const { description, name } = parse(createProjectInputSchema, input);
        const now = new Date().toISOString();
        const record: ProjectRecord = {
          created_at: now,
          description,
          id: crypto.randomUUID(),
          name,
          owner: { ...LOCAL_USER },
          updated_at: now,
        };

        db.data.projects = [...db.data.projects, record];
        db.update();

        return toProject(record);
      }),
    deleteProject: (projectId) =>
      respond(() => {
        const record = findRecord(projectId);

        db.data.projects = db.data.projects.filter((p) => p.id !== projectId);
        db.update();

        return toProject(record);
      }),
    getProject: (projectId) => respond(() => toProject(findRecord(projectId))),
    getProjects: () => respond(() => db.data.projects.map(toProject)),
    updateProject: (projectId, input) =>
      respond(() => {
        const record = findRecord(projectId);
        const changes = parse(updateProjectInputSchema, input);
        const updatedRecord: ProjectRecord = {
          ...record,
          description:
            changes.description === undefined
              ? record.description
              : changes.description,
          name: changes.name ?? record.name,
          updated_at: new Date().toISOString(),
        };

        db.data.projects = db.data.projects.map((p) =>
          p.id === projectId ? updatedRecord : p,
        );
        db.update();

        return toProject(updatedRecord);
      }),
  };
};
