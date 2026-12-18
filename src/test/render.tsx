import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Api } from "@/api/contracts";
import { createLocalApi } from "@/api/local";
import { initDB } from "@/api/local/db";
import { createQueryClient } from "@/lib/query-client";
import { createAppRouter } from "@/lib/router";
import { type featureRecord, seedProjects, type taskRecord } from "./fixtures";
import { MemoryStorage } from "./memory-storage";

type RenderAppOptions = {
  /** Document records to store before the app starts. */
  documents?: ReturnType<typeof featureRecord>[];
  /** Replace or wrap parts of the real local API. */
  overrideApi?: (api: Api) => Partial<Api>;
  /** Project names to store before the app starts. */
  projects?: string[];
  /** Task records to store before the app starts. */
  tasks?: ReturnType<typeof taskRecord>[];
};

/**
 * Renders the whole app at `path` with the real route tree and a real local
 * API backed by in-memory storage, with no simulated network delay.
 */
export const renderApp = (
  path: string,
  {
    documents = [],
    overrideApi,
    projects = [],
    tasks = [],
  }: RenderAppOptions = {},
) => {
  const storage = new MemoryStorage();
  seedProjects(storage, projects, tasks, documents);

  const localApi = createLocalApi(initDB(storage), { delayMs: 0 });
  const api: Api = { ...localApi, ...overrideApi?.(localApi) };
  const queryClient = createQueryClient({ retry: false });
  const router = createAppRouter({
    api,
    history: createMemoryHistory({ initialEntries: [path] }),
    queryClient,
  });

  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { api, queryClient, router, storage, user };
};
