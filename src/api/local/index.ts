import type { z } from "zod";
import {
  type Api,
  createProjectInputSchema,
  type Project,
  updateProjectInputSchema,
} from "../contracts";
import { NotFoundError, ValidationError } from "../errors";
import { LOCAL_USER, TIME_OUT_MS } from "./constants";
import { type Db, initDB } from "./db";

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
 * Creates an `Api` backed by browser storage. Responses are delayed to mimic
 * a network round trip, and always return copies so callers never share
 * references with the stored data.
 */
export const createLocalApi = (db: Db = initDB()): Api => {
  const respond = <T>(fn: () => T): Promise<T> => {
    return new Promise((resolve, reject) => {
      if (db.error) {
        reject(db.error);
        return;
      }

      setTimeout(() => {
        try {
          resolve(structuredClone(fn()));
        } catch (error) {
          reject(error);
        }
      }, TIME_OUT_MS);
    });
  };

  const findProject = (projectId: string): Project => {
    const project = db.data.projects.find((p) => p.id === projectId);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }

    return project;
  };

  return {
    createProject: (input) =>
      respond(() => {
        const { description, name } = parse(createProjectInputSchema, input);
        const now = new Date().toISOString();
        const createdProject: Project = {
          created_at: now,
          description,
          id: crypto.randomUUID(),
          name,
          owner: { ...LOCAL_USER },
          updated_at: now,
        };

        db.data.projects = [...db.data.projects, createdProject];
        db.update();

        return createdProject;
      }),
    deleteProject: (projectId) =>
      respond(() => {
        const deletedProject = findProject(projectId);

        db.data.projects = db.data.projects.filter((p) => p.id !== projectId);
        db.update();

        return deletedProject;
      }),
    getProject: (projectId) => respond(() => findProject(projectId)),
    getProjects: () => respond(() => db.data.projects),
    updateProject: (projectId, input) =>
      respond(() => {
        const project = findProject(projectId);
        const changes = parse(updateProjectInputSchema, input);
        const updatedProject: Project = {
          ...project,
          description:
            changes.description === undefined
              ? project.description
              : changes.description,
          name: changes.name ?? project.name,
          updated_at: new Date().toISOString(),
        };

        db.data.projects = db.data.projects.map((p) =>
          p.id === projectId ? updatedProject : p,
        );
        db.update();

        return updatedProject;
      }),
  };
};
