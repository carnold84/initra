import type { TaskStatus } from "@/api/contracts";
import { LOCAL_STORE_KEY, LOCAL_USER } from "@/api/local/constants";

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

/**
 * Writes projects, and optionally task records, straight into storage,
 * bypassing the API. Projects get ids from `PROJECT_IDS` in order.
 */
export const seedProjects = (
  storage: Storage,
  names: string[],
  tasks: ReturnType<typeof taskRecord>[] = [],
) => {
  storage.setItem(
    LOCAL_STORE_KEY,
    JSON.stringify({
      projects: names.map((name, index) =>
        projectRecord(PROJECT_IDS[index] ?? crypto.randomUUID(), name),
      ),
      tasks,
    }),
  );
};
