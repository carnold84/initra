import {
  type Api,
  createProjectInputSchema,
  updateProjectInputSchema,
} from "../contracts";
import { NotFoundError } from "../errors";
import { LOCAL_USER } from "./constants";
import { type LocalApiContext, parse } from "./context";
import type { Db } from "./db";
import { type ProjectRecord, toProject } from "./records";

export const findProjectRecord = (db: Db, projectId: string): ProjectRecord => {
  const record = db.data.projects.find((p) => p.id === projectId);

  if (!record) {
    throw new NotFoundError("Project not found.");
  }

  return record;
};

type ProjectMethods = Pick<
  Api,
  | "createProject"
  | "deleteProject"
  | "getProject"
  | "getProjects"
  | "updateProject"
>;

export const createProjectMethods = ({
  db,
  respond,
}: LocalApiContext): ProjectMethods => ({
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
      const record = findProjectRecord(db, projectId);

      db.data.projects = db.data.projects.filter((p) => p.id !== projectId);
      db.data.documents = db.data.documents.filter(
        (d) => d.project_id !== projectId,
      );
      db.data.tasks = db.data.tasks.filter((t) => t.project_id !== projectId);
      db.update();

      return toProject(record);
    }),
  getProject: (projectId) =>
    respond(() => toProject(findProjectRecord(db, projectId))),
  getProjects: () => respond(() => db.data.projects.map(toProject)),
  updateProject: (projectId, input) =>
    respond(() => {
      const record = findProjectRecord(db, projectId);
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
});
