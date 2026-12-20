import type { DocumentContent, TaskStatus } from "@/api/contracts";
import { DOCUMENT_CONTENT_VERSION, LOCAL_USER } from "@/api/local/constants";
import type { Db } from "@/api/local/db";

const at = "2026-01-01T00:00:00.000Z";

/** A stored project record, in the format the local API keeps in storage. */
export const projectRecord = (id: string, name: string) => ({
  created_at: at,
  description: null,
  id,
  name,
  owner: { ...LOCAL_USER },
  updated_at: at,
});

type TaskRecordOverrides = {
  description?: string | null;
  document_id?: string | null;
  position?: number;
  priority?: "high" | "low" | "medium" | null;
  status?: TaskStatus;
};

/** A stored task record, in the format the local API keeps in storage. */
export const taskRecord = (
  id: string,
  projectId: string,
  title: string,
  overrides: TaskRecordOverrides = {},
) => ({
  created_at: at,
  description: null,
  id,
  position: 0,
  priority: null,
  project_id: projectId,
  status: "todo" as TaskStatus,
  title,
  updated_at: at,
  ...overrides,
});

/** A stored feature record, in the format the local API keeps in storage. */
export const featureRecord = (
  id: string,
  projectId: string,
  title: string,
  overrides: { content?: DocumentContent; position?: number } = {},
) => ({
  content: [] as DocumentContent,
  content_version: DOCUMENT_CONTENT_VERSION,
  created_at: at,
  id,
  position: 0,
  project_id: projectId,
  title,
  type: "feature" as const,
  updated_at: at,
  ...overrides,
});

export const PROJECT_IDS = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
  "33333333-3333-4333-8333-333333333333",
] as const;

export const TASK_IDS = [
  "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
] as const;

export const DOCUMENT_IDS = [
  "a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1",
  "b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2",
  "c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3",
] as const;

type SeedRecords = {
  documents?: ReturnType<typeof featureRecord>[];
  projects?: ReturnType<typeof projectRecord>[];
  tasks?: ReturnType<typeof taskRecord>[];
};

/**
 * Writes records straight into the database, bypassing the API. Anything that
 * uses the same `db` afterwards sees them, even without awaiting this, since
 * transactions run in the order they were started.
 */
export const seedDb = (
  db: Db,
  { documents = [], projects = [], tasks = [] }: SeedRecords,
) =>
  db.write(async (tx) => {
    await Promise.all([
      ...documents.map((record) => tx.objectStore("documents").put(record)),
      ...projects.map((record) => tx.objectStore("projects").put(record)),
      ...tasks.map((record) => tx.objectStore("tasks").put(record)),
    ]);
  });
