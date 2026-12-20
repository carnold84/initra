import { z } from "zod";
import {
  documentContentSchema,
  documentTypeSchema,
  type Project,
  type ProjectDocument,
  type ProjectDocumentSummary,
  type Task,
  taskPrioritySchema,
  taskStatusSchema,
} from "../contracts";

/**
 * Checks a record read from storage. A record that is not valid is never
 * overwritten: every call that needs it fails instead, so it can be recovered.
 */
export const parseRecord = <T extends z.ZodType>(
  schema: T,
  value: unknown,
): z.output<T> => {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new Error("Stored project data is invalid.");
  }

  return result.data;
};

/**
 * A project as the local API keeps it in storage. This snake_case format is
 * what existing users already have saved, so change it only with a migration.
 */
export const projectRecordSchema = z.object({
  created_at: z.iso.datetime(),
  description: z.string().nullish(),
  id: z.uuid(),
  name: z.string(),
  owner: z.object({
    id: z.uuid(),
    name: z.string(),
  }),
  updated_at: z.iso.datetime(),
});

export type ProjectRecord = z.infer<typeof projectRecordSchema>;

/** Maps a stored record to the app's `Project`. Always returns a new object. */
export const toProject = (record: ProjectRecord): Project => ({
  createdAt: record.created_at,
  description: record.description ?? null,
  id: record.id,
  name: record.name,
  owner: { id: record.owner.id, name: record.owner.name },
  updatedAt: record.updated_at,
});

/**
 * A task as the local API keeps it in storage, in the same snake_case format
 * as projects. Change it only with a migration.
 */
export const taskRecordSchema = z.object({
  created_at: z.iso.datetime(),
  description: z.string().nullish(),
  /** Missing from tasks saved before they could be assigned. */
  document_id: z.uuid().nullish(),
  id: z.uuid(),
  position: z.number().int().nonnegative(),
  priority: taskPrioritySchema.nullish(),
  project_id: z.uuid(),
  status: taskStatusSchema,
  title: z.string(),
  updated_at: z.iso.datetime(),
});

export type TaskRecord = z.infer<typeof taskRecordSchema>;

/** Maps a stored record to the app's `Task`. Always returns a new object. */
export const toTask = (record: TaskRecord): Task => ({
  createdAt: record.created_at,
  description: record.description ?? null,
  documentId: record.document_id ?? null,
  id: record.id,
  position: record.position,
  priority: record.priority ?? null,
  projectId: record.project_id,
  status: record.status,
  title: record.title,
  updatedAt: record.updated_at,
});

/**
 * A document as the local API keeps it in storage, in the same snake_case
 * format as projects. Change it only with a migration.
 */
export const documentRecordSchema = z.object({
  content: documentContentSchema,
  /** Which format `content` is in; see `DOCUMENT_CONTENT_VERSION`. */
  content_version: z.number().int().positive(),
  created_at: z.iso.datetime(),
  id: z.uuid(),
  position: z.number().int().nonnegative(),
  project_id: z.uuid(),
  title: z.string(),
  type: documentTypeSchema,
  updated_at: z.iso.datetime(),
});

export type DocumentRecord = z.infer<typeof documentRecordSchema>;

/** Maps a stored record to a listed document, leaving out its content. */
export const toDocumentSummary = (
  record: DocumentRecord,
): ProjectDocumentSummary => ({
  createdAt: record.created_at,
  id: record.id,
  position: record.position,
  projectId: record.project_id,
  title: record.title,
  type: record.type,
  updatedAt: record.updated_at,
});

/** Maps a stored record to the app's `ProjectDocument`. */
export const toDocument = (record: DocumentRecord): ProjectDocument => ({
  ...toDocumentSummary(record),
  content: record.content,
});
