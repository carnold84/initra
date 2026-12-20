import {
  type Api,
  createTaskInputSchema,
  moveTaskInputSchema,
  updateTaskInputSchema,
} from "../contracts";
import { NotFoundError, ValidationError } from "../errors";
import { moveInOrder, sortTasks } from "../task-order";
import { type LocalApiContext, parse } from "./context";
import type { ReadTx } from "./db";
import { findDocumentRecord } from "./documents";
import { findProjectRecord } from "./projects";
import {
  parseRecord,
  type TaskRecord,
  taskRecordSchema,
  toTask,
} from "./records";

const findTaskRecord = async (
  tx: ReadTx,
  taskId: string,
): Promise<TaskRecord> => {
  const record = await tx.objectStore("tasks").get(taskId);

  if (!record) {
    throw new NotFoundError("Task not found.");
  }

  return parseRecord(taskRecordSchema, record);
};

const projectTasks = async (
  tx: ReadTx,
  projectId: string,
): Promise<TaskRecord[]> => {
  const records = await tx
    .objectStore("tasks")
    .index("by_project")
    .getAll(projectId);

  return records.map((record) => parseRecord(taskRecordSchema, record));
};

/** Throws unless tasks of the project can be assigned to the document. */
const checkAssignable = async (
  tx: ReadTx,
  projectId: string,
  documentId: string,
) => {
  const document = await findDocumentRecord(tx, documentId);

  if (document.project_id !== projectId) {
    throw new ValidationError(
      "Tasks can only be assigned to documents in the same project.",
    );
  }
};

type TaskMethods = Pick<
  Api,
  "createTask" | "deleteTask" | "getTasks" | "moveTask" | "updateTask"
>;

export const createTaskMethods = ({
  read,
  write,
}: LocalApiContext): TaskMethods => ({
  createTask: (projectId, input) =>
    write(async (tx) => {
      await findProjectRecord(tx, projectId);
      const { description, documentId, priority, status, title } = parse(
        createTaskInputSchema,
        input,
      );

      if (documentId) {
        await checkAssignable(tx, projectId, documentId);
      }

      const column = (await projectTasks(tx, projectId)).filter(
        (t) => t.status === status,
      );
      const now = new Date().toISOString();
      const record: TaskRecord = {
        created_at: now,
        description,
        document_id: documentId,
        id: crypto.randomUUID(),
        position: Math.max(-1, ...column.map((t) => t.position)) + 1,
        priority,
        project_id: projectId,
        status,
        title,
        updated_at: now,
      };

      await tx.objectStore("tasks").add(record);

      return toTask(record);
    }),
  deleteTask: (taskId) =>
    write(async (tx) => {
      const record = await findTaskRecord(tx, taskId);

      await tx.objectStore("tasks").delete(taskId);

      return toTask(record);
    }),
  getTasks: (projectId) =>
    read(async (tx) => {
      await findProjectRecord(tx, projectId);

      return sortTasks(await projectTasks(tx, projectId)).map(toTask);
    }),
  moveTask: (taskId, input) =>
    write(async (tx) => {
      const { project_id: projectId } = await findTaskRecord(tx, taskId);
      const move = parse(moveTaskInputSchema, input);
      const now = new Date().toISOString();
      const tasks = await projectTasks(tx, projectId);
      const moved = moveInOrder(tasks, taskId, move).map((t) =>
        t.id === taskId ? { ...t, updated_at: now } : t,
      );
      // `moveInOrder` returns the tasks it did not change as they were.
      const unchanged = new Set(tasks);

      await Promise.all(
        moved
          .filter((t) => !unchanged.has(t))
          .map((t) => tx.objectStore("tasks").put(t)),
      );

      return moved.map(toTask);
    }),
  updateTask: (taskId, input) =>
    write(async (tx) => {
      const record = await findTaskRecord(tx, taskId);
      const changes = parse(updateTaskInputSchema, input);

      if (changes.documentId) {
        await checkAssignable(tx, record.project_id, changes.documentId);
      }

      const updatedRecord: TaskRecord = {
        ...record,
        description:
          changes.description === undefined
            ? record.description
            : changes.description,
        document_id:
          changes.documentId === undefined
            ? record.document_id
            : changes.documentId,
        priority:
          changes.priority === undefined ? record.priority : changes.priority,
        title: changes.title ?? record.title,
        updated_at: new Date().toISOString(),
      };

      await tx.objectStore("tasks").put(updatedRecord);

      return toTask(updatedRecord);
    }),
});
