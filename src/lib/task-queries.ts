import { queryOptions } from "@tanstack/react-query";
import type { Api } from "@/api/contracts";

// Kept outside the tasks feature because the documents feature needs them too:
// deleting a document unassigns its tasks. Tasks import from documents, so
// documents can't import from tasks.

export const taskKeys = {
  // Nested under the project's own key, ["projects", projectId], so removing
  // a deleted project's queries also removes its tasks.
  list: (projectId: string) => ["projects", projectId, "tasks"] as const,
  move: (projectId: string) => ["moveTask", projectId] as const,
};

export const tasksQueryOptions = ({ api }: { api: Api }, projectId: string) =>
  queryOptions({
    queryFn: () => api.getTasks(projectId),
    queryKey: taskKeys.list(projectId),
  });
