import {
  type Api,
  createProjectInputSchema,
  updateProjectInputSchema,
} from "../contracts";
import { NotFoundError } from "../errors";
import { LOCAL_USER } from "./constants";
import { type LocalApiContext, parse } from "./context";
import type { ReadTx } from "./db";
import {
  type ProjectRecord,
  parseRecord,
  projectRecordSchema,
  toProject,
} from "./records";

export const findProjectRecord = async (
  tx: ReadTx,
  projectId: string,
): Promise<ProjectRecord> => {
  const record = await tx.objectStore("projects").get(projectId);

  if (!record) {
    throw new NotFoundError("Project not found.");
  }

  return parseRecord(projectRecordSchema, record);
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
  read,
  write,
}: LocalApiContext): ProjectMethods => ({
  createProject: (input) =>
    write(async (tx) => {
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

      await tx.objectStore("projects").add(record);

      return toProject(record);
    }),
  deleteProject: (projectId) =>
    write(async (tx) => {
      const record = await findProjectRecord(tx, projectId);

      const documents = tx.objectStore("documents");
      const tasks = tx.objectStore("tasks");
      const [documentIds, taskIds] = await Promise.all([
        documents.index("by_project").getAllKeys(projectId),
        tasks.index("by_project").getAllKeys(projectId),
      ]);

      await Promise.all([
        tx.objectStore("projects").delete(projectId),
        ...documentIds.map((id) => documents.delete(id)),
        ...taskIds.map((id) => tasks.delete(id)),
      ]);

      return toProject(record);
    }),
  getProject: (projectId) =>
    read(async (tx) => toProject(await findProjectRecord(tx, projectId))),
  getProjects: () =>
    read(async (tx) => {
      const records = await tx.objectStore("projects").getAll();

      // Stored in order of id, which is random, so put the oldest first.
      return records
        .map((record) => toProject(parseRecord(projectRecordSchema, record)))
        .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    }),
  updateProject: (projectId, input) =>
    write(async (tx) => {
      const record = await findProjectRecord(tx, projectId);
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

      await tx.objectStore("projects").put(updatedRecord);

      return toProject(updatedRecord);
    }),
});
