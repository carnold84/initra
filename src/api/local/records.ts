import { z } from "zod";
import type { Project } from "../contracts";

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
