import { QueryClient } from "@tanstack/react-query";

/**
 * Creates the app's query client. Data stays fresh for 30 seconds so a
 * query seeded from cached data (such as a project from the list) is not
 * refetched the moment it mounts.
 */
export const createQueryClient = ({ retry }: { retry?: boolean } = {}) =>
  new QueryClient({
    defaultOptions: {
      mutations: { retry: retry ?? false },
      queries: { retry, staleTime: 30_000 },
    },
  });
