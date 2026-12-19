import {
  type Api,
  createTaskInputSchema,
  moveTaskInputSchema,
  updateTaskInputSchema,
} from "../contracts";
import { NotFoundError, ValidationError } from "../errors";
import { moveInOrder, sortTasks } from "../task-order";
import { type LocalApiContext, parse } from "./context";
import type { Db } from "./db";
import { findDocumentRecord } from "./documents";
import { findProjectRecord } from "./projects";
import { type TaskRecord, toTask } from "./records";

const findTaskRecord = (db: Db, taskId: string): TaskRecord => {
  const record = db.data.tasks.find((t) => t.id === taskId);

  if (!record) {
    throw new NotFoundError("Task not found.");
  }

  return record;
};

const projectTasks = (db: Db, projectId: string) =>
  db.data.tasks.filter((t) => t.project_id === projectId);

/** Throws unless tasks of the project can be assigned to the document. */
const checkAssignable = (db: Db, projectId: string, documentId: string) => {
  if (findDocumentRecord(db, documentId).project_id !== projectId) {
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
  db,
  respond,
}: LocalApiContext): TaskMethods => ({
  createTask: (projectId, input) =>
    respond(() => {
      findProjectRecord(db, projectId);
      const { description, documentId, priority, status, title } = parse(
        createTaskInputSchema,
        input,
      );

      if (documentId) {
        checkAssignable(db, projectId, documentId);
      }

      const column = projectTasks(db, projectId).filter(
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

      db.data.tasks = [...db.data.tasks, record];
      db.update();

      return toTask(record);
    }),
  deleteTask: (taskId) =>
    respond(() => {
      const record = findTaskRecord(db, taskId);

      db.data.tasks = db.data.tasks.filter((t) => t.id !== taskId);
      db.update();

      return toTask(record);
    }),
  getTasks: (projectId) =>
    respond(() => {
      findProjectRecord(db, projectId);

      return sortTasks(projectTasks(db, projectId)).map(toTask);
    }),
  moveTask: (taskId, input) =>
    respond(() => {
      const { project_id: projectId } = findTaskRecord(db, taskId);
      const move = parse(moveTaskInputSchema, input);
      const now = new Date().toISOString();
      const moved = moveInOrder(projectTasks(db, projectId), taskId, move).map(
        (t) => (t.id === taskId ? { ...t, updated_at: now } : t),
      );
      const byId = new Map(moved.map((t) => [t.id, t]));

      db.data.tasks = db.data.tasks.map((t) => byId.get(t.id) ?? t);
      db.update();

      return moved.map(toTask);
    }),
  updateTask: (taskId, input) =>
    respond(() => {
      const record = findTaskRecord(db, taskId);
      const changes = parse(updateTaskInputSchema, input);

      if (changes.documentId) {
        checkAssignable(db, record.project_id, changes.documentId);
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

      db.data.tasks = db.data.tasks.map((t) =>
        t.id === taskId ? updatedRecord : t,
      );
      db.update();

      return toTask(updatedRecord);
    }),
});
