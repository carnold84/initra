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

export const PROJECT_IDS = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
  "33333333-3333-4333-8333-333333333333",
] as const;

/** Writes projects straight into storage, bypassing the API. */
export const seedProjects = (storage: Storage, names: string[]) => {
  storage.setItem(
    LOCAL_STORE_KEY,
    JSON.stringify({
      projects: names.map((name, index) =>
        projectRecord(PROJECT_IDS[index] ?? crypto.randomUUID(), name),
      ),
    }),
  );
};
