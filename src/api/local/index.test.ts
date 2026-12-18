import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROJECT_IDS, projectRecord } from "@/test/fixtures";
import { MemoryStorage } from "@/test/memory-storage";
import { NotFoundError, ValidationError } from "../errors";
import { LOCAL_STORE_KEY, LOCAL_USER, TIME_OUT_MS } from "./constants";
import { initDB } from "./db";
import { createLocalApi } from "./index";

const NOW = new Date("2026-01-01T00:00:00.000Z");

/** Timestamps are taken when a call completes, after the simulated delay. */
const completedAt = (start: Date) =>
  new Date(start.getTime() + TIME_OUT_MS).toISOString();

/** Runs the simulated network delay and returns the call's outcome. */
const settle = async <T>(promise: Promise<T>): Promise<T> => {
  const outcome = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ error, ok: false as const }),
  );
  await vi.advanceTimersByTimeAsync(TIME_OUT_MS);
  const result = await outcome;

  if (!result.ok) {
    throw result.error;
  }

  return result.value;
};

const setup = (stored?: string) => {
  const storage = new MemoryStorage();

  if (stored !== undefined) {
    storage.setItem(LOCAL_STORE_KEY, stored);
  }

  const api = createLocalApi(initDB(storage));
  const readStored = () =>
    JSON.parse(storage.getItem(LOCAL_STORE_KEY) ?? "null");

  return { api, readStored, storage };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createLocalApi", () => {
  it("creates a project with trimmed input and the local owner", async () => {
    const { api, readStored } = setup();

    const project = await settle(
      api.createProject({ description: "  ", name: "  Alpha  " }),
    );

    expect(project).toMatchObject({
      createdAt: completedAt(NOW),
      description: null,
      name: "Alpha",
      owner: LOCAL_USER,
      updatedAt: completedAt(NOW),
    });
    expect(readStored().projects).toEqual([
      {
        created_at: project.createdAt,
        description: null,
        id: project.id,
        name: "Alpha",
        owner: LOCAL_USER,
        updated_at: project.updatedAt,
      },
    ]);
  });

  it("rejects a blank name without saving anything", async () => {
    const { api, readStored } = setup();

    const result = expect(settle(api.createProject({ name: "   " }))).rejects;

    await result.toBeInstanceOf(ValidationError);
    await result.toThrow("Name is required.");
    expect(readStored().projects).toEqual([]);
  });

  it("lists projects as a copy that later writes do not change", async () => {
    const { api } = setup();
    await settle(api.createProject({ name: "Alpha" }));

    const before = await settle(api.getProjects());
    await settle(api.createProject({ name: "Beta" }));
    const after = await settle(api.getProjects());

    expect(before.map((p) => p.name)).toEqual(["Alpha"]);
    expect(after.map((p) => p.name)).toEqual(["Alpha", "Beta"]);
    expect(after).not.toBe(before);
  });

  it("gets a single project by id", async () => {
    const { api } = setup();
    const created = await settle(api.createProject({ name: "Alpha" }));

    await expect(settle(api.getProject(created.id))).resolves.toEqual(created);
  });

  it("updates only the fields provided", async () => {
    const { api } = setup();
    const created = await settle(
      api.createProject({ description: "First", name: "Alpha" }),
    );
    const later = new Date("2026-01-02T00:00:00.000Z");
    vi.setSystemTime(later);

    const renamed = await settle(
      api.updateProject(created.id, { name: "Beta" }),
    );
    const cleared = await settle(
      api.updateProject(created.id, { description: null }),
    );

    expect(renamed).toMatchObject({
      description: "First",
      name: "Beta",
      updatedAt: completedAt(later),
    });
    expect(cleared).toMatchObject({ description: null, name: "Beta" });
  });

  it("rejects an update that blanks the name", async () => {
    const { api } = setup();
    const created = await settle(api.createProject({ name: "Alpha" }));

    await expect(
      settle(api.updateProject(created.id, { name: " " })),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes a project", async () => {
    const { api, readStored } = setup();
    const created = await settle(api.createProject({ name: "Alpha" }));

    await expect(settle(api.deleteProject(created.id))).resolves.toEqual(
      created,
    );
    expect(readStored().projects).toEqual([]);
  });

  it.each([
    [
      "getProject",
      (api: ReturnType<typeof createLocalApi>) => api.getProject("missing"),
    ],
    [
      "updateProject",
      (api: ReturnType<typeof createLocalApi>) =>
        api.updateProject("missing", { name: "A" }),
    ],
    [
      "deleteProject",
      (api: ReturnType<typeof createLocalApi>) => api.deleteProject("missing"),
    ],
  ])("%s rejects with NotFoundError for an unknown id", async (_name, call) => {
    const { api } = setup();

    await expect(settle(call(api))).rejects.toBeInstanceOf(NotFoundError);
  });

  it.each([
    ["unparseable JSON", "{"],
    ["data of the wrong shape", JSON.stringify({ projects: [{ id: 1 }] })],
  ])(
    "fails every call and keeps storage untouched for %s",
    async (_label, stored) => {
      const { api, storage } = setup(stored);

      await expect(api.getProjects()).rejects.toThrow(/Stored project data/);
      await expect(api.createProject({ name: "Alpha" })).rejects.toThrow(
        /Stored project data/,
      );
      expect(storage.getItem(LOCAL_STORE_KEY)).toBe(stored);
    },
  );

  it("loads existing snake_case records as camelCase projects", async () => {
    const record = projectRecord(PROJECT_IDS[0], "Alpha");
    const { api } = setup(
      JSON.stringify({
        projects: [{ ...record, description: undefined }],
      }),
    );

    await expect(settle(api.getProjects())).resolves.toEqual([
      {
        createdAt: record.created_at,
        description: null,
        id: record.id,
        name: "Alpha",
        owner: record.owner,
        updatedAt: record.updated_at,
      },
    ]);
  });

  it("initialises empty storage", () => {
    const { readStored } = setup();

    expect(readStored()).toEqual({ projects: [] });
  });
});
