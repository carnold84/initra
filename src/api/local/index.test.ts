import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DOCUMENT_IDS,
  featureRecord,
  PROJECT_IDS,
  projectRecord,
  TASK_IDS,
  taskRecord,
} from "@/test/fixtures";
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
    [
      "getTasks",
      (api: ReturnType<typeof createLocalApi>) => api.getTasks("missing"),
    ],
    [
      "createTask",
      (api: ReturnType<typeof createLocalApi>) =>
        api.createTask("missing", { title: "A" }),
    ],
    [
      "updateTask",
      (api: ReturnType<typeof createLocalApi>) =>
        api.updateTask("missing", { title: "A" }),
    ],
    [
      "moveTask",
      (api: ReturnType<typeof createLocalApi>) =>
        api.moveTask("missing", { status: "done" }),
    ],
    [
      "deleteTask",
      (api: ReturnType<typeof createLocalApi>) => api.deleteTask("missing"),
    ],
    [
      "getDocuments",
      (api: ReturnType<typeof createLocalApi>) => api.getDocuments("missing"),
    ],
    [
      "createDocument",
      (api: ReturnType<typeof createLocalApi>) =>
        api.createDocument("missing", { type: "feature" }),
    ],
    [
      "getDocument",
      (api: ReturnType<typeof createLocalApi>) => api.getDocument("missing"),
    ],
    [
      "updateDocument",
      (api: ReturnType<typeof createLocalApi>) =>
        api.updateDocument("missing", { title: "A" }),
    ],
    [
      "deleteDocument",
      (api: ReturnType<typeof createLocalApi>) => api.deleteDocument("missing"),
    ],
  ])("%s rejects with NotFoundError for an unknown id", async (_name, call) => {
    const { api } = setup();

    await expect(settle<unknown>(call(api))).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it.each([
    ["unparseable JSON", "{"],
    ["data of the wrong shape", JSON.stringify({ projects: [{ id: 1 }] })],
    [
      "a task of the wrong shape",
      JSON.stringify({ projects: [], tasks: [{ id: 1 }] }),
    ],
  ])(
    "fails every call and keeps storage untouched for %s",
    async (_label, stored) => {
      const { api, storage } = setup(stored);

      await expect(settle(api.getProjects())).rejects.toThrow(
        /Stored project data/,
      );
      await expect(
        settle(api.createProject({ name: "Alpha" })),
      ).rejects.toThrow(/Stored project data/);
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

    expect(readStored()).toEqual({ documents: [], projects: [], tasks: [] });
  });

  it("loads data saved before tasks existed", async () => {
    const stored = JSON.stringify({
      projects: [projectRecord(PROJECT_IDS[0], "Alpha")],
    });
    const { api, storage } = setup(stored);

    await expect(settle(api.getTasks(PROJECT_IDS[0]))).resolves.toEqual([]);
    expect(storage.getItem(LOCAL_STORE_KEY)).toBe(stored);
  });
});

describe("createLocalApi with storage shared between tabs", () => {
  it("keeps changes another tab made after this one opened", async () => {
    const { api: first, readStored, storage } = setup();
    const second = createLocalApi(initDB(storage));

    await settle(first.createProject({ name: "Alpha" }));
    await settle(second.createProject({ name: "Beta" }));

    const names = (projects: { name: string }[]) => projects.map((p) => p.name);
    expect(names(readStored().projects)).toEqual(["Alpha", "Beta"]);
    expect(names(await settle(first.getProjects()))).toEqual(["Alpha", "Beta"]);
  });

  it("does not show a change that could not be stored", async () => {
    const { api, storage } = setup();
    const setItem = vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("Storage is full.");
    });

    await expect(settle(api.createProject({ name: "Alpha" }))).rejects.toThrow(
      "Storage is full.",
    );
    setItem.mockRestore();

    await expect(settle(api.getProjects())).resolves.toEqual([]);
  });
});

/** Storage with projects Alpha and Beta and the given task records. */
const setupBoard = (tasks: ReturnType<typeof taskRecord>[] = []) =>
  setup(
    JSON.stringify({
      projects: [
        projectRecord(PROJECT_IDS[0], "Alpha"),
        projectRecord(PROJECT_IDS[1], "Beta"),
      ],
      tasks,
    }),
  );

const ids = (tasks: { id: string }[]) => tasks.map((t) => t.id);

describe("createLocalApi tasks", () => {
  it("creates a task with trimmed input and defaults", async () => {
    const { api, readStored } = setupBoard();

    const task = await settle(
      api.createTask(PROJECT_IDS[0], { description: " ", title: "  Write " }),
    );

    expect(task).toEqual({
      createdAt: completedAt(NOW),
      description: null,
      documentId: null,
      id: task.id,
      position: 0,
      priority: null,
      projectId: PROJECT_IDS[0],
      status: "todo",
      title: "Write",
      updatedAt: completedAt(NOW),
    });
    expect(readStored().tasks).toEqual([
      {
        created_at: task.createdAt,
        description: null,
        document_id: null,
        id: task.id,
        position: 0,
        priority: null,
        project_id: PROJECT_IDS[0],
        status: "todo",
        title: "Write",
        updated_at: task.updatedAt,
      },
    ]);
  });

  it("adds a new task to the end of its column", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A", { position: 0 }),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { position: 3 }),
      taskRecord(TASK_IDS[2], PROJECT_IDS[0], "C", {
        position: 7,
        status: "done",
      }),
    ]);

    const todo = await settle(api.createTask(PROJECT_IDS[0], { title: "D" }));
    const doing = await settle(
      api.createTask(PROJECT_IDS[0], {
        priority: "high",
        status: "in_progress",
        title: "E",
      }),
    );

    expect(todo.position).toBe(4);
    expect(doing).toMatchObject({
      position: 0,
      priority: "high",
      status: "in_progress",
    });
  });

  it.each([
    ["a blank title", { title: "  " }, "Title is required."],
    ["an unknown status", { status: "blocked", title: "A" }, undefined],
    ["an unknown priority", { priority: "urgent", title: "A" }, undefined],
  ])("rejects %s without saving anything", async (_label, input, message) => {
    const { api, readStored } = setupBoard();

    const result = expect(
      // @ts-expect-error: deliberately invalid input
      settle(api.createTask(PROJECT_IDS[0], input)),
    ).rejects;

    await result.toBeInstanceOf(ValidationError);
    if (message) {
      await result.toThrow(message);
    }
    expect(readStored().tasks).toEqual([]);
  });

  it("lists only the project's tasks, by status then position", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "Done", { status: "done" }),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "Second", { position: 1 }),
      taskRecord(TASK_IDS[2], PROJECT_IDS[1], "Other project"),
      taskRecord(TASK_IDS[3], PROJECT_IDS[0], "First", { position: 0 }),
      taskRecord(TASK_IDS[4], PROJECT_IDS[0], "Doing", {
        status: "in_progress",
      }),
    ]);

    const tasks = await settle(api.getTasks(PROJECT_IDS[0]));

    expect(tasks.map((t) => t.title)).toEqual([
      "First",
      "Second",
      "Doing",
      "Done",
    ]);
  });

  it("updates only the fields provided", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "Write", {
        description: "Notes",
        priority: "low",
      }),
    ]);
    const later = new Date("2026-01-02T00:00:00.000Z");
    vi.setSystemTime(later);

    const renamed = await settle(
      api.updateTask(TASK_IDS[0], { title: "Rewrite" }),
    );
    const cleared = await settle(
      api.updateTask(TASK_IDS[0], { description: "", priority: null }),
    );

    expect(renamed).toMatchObject({
      description: "Notes",
      priority: "low",
      title: "Rewrite",
      updatedAt: completedAt(later),
    });
    expect(cleared).toMatchObject({
      description: null,
      priority: null,
      title: "Rewrite",
    });
  });

  it("rejects an update that blanks the title", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "Write"),
    ]);

    await expect(
      settle(api.updateTask(TASK_IDS[0], { title: " " })),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("moves a task within its column and returns the renumbered list", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A", { position: 0 }),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { position: 5 }),
      taskRecord(TASK_IDS[2], PROJECT_IDS[0], "C", { position: 9 }),
    ]);

    const up = await settle(
      api.moveTask(TASK_IDS[2], { beforeTaskId: TASK_IDS[0], status: "todo" }),
    );
    expect(ids(up)).toEqual([TASK_IDS[2], TASK_IDS[0], TASK_IDS[1]]);
    expect(up.map((t) => t.position)).toEqual([0, 1, 2]);

    const down = await settle(
      api.moveTask(TASK_IDS[2], { beforeTaskId: TASK_IDS[1], status: "todo" }),
    );
    expect(ids(down)).toEqual([TASK_IDS[0], TASK_IDS[2], TASK_IDS[1]]);
    await expect(settle(api.getTasks(PROJECT_IDS[0]))).resolves.toEqual(down);
    expect(readStored().tasks).toHaveLength(3);
  });

  it("moves a task to the end of another column, touching only that task's date", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { status: "done" }),
      taskRecord(TASK_IDS[2], PROJECT_IDS[1], "Other", { status: "done" }),
    ]);

    const tasks = await settle(api.moveTask(TASK_IDS[0], { status: "done" }));

    expect(tasks.map((t) => [t.title, t.status, t.position])).toEqual([
      ["B", "done", 0],
      ["A", "done", 1],
    ]);
    expect(tasks[1]?.updatedAt).toBe(completedAt(NOW));
    expect(tasks[0]?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("rejects a move before a task in another project", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[1], "Other"),
    ]);

    await expect(
      settle(
        api.moveTask(TASK_IDS[0], {
          beforeTaskId: TASK_IDS[1],
          status: "todo",
        }),
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes a task", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { position: 1 }),
    ]);

    await expect(settle(api.deleteTask(TASK_IDS[0]))).resolves.toMatchObject({
      id: TASK_IDS[0],
      title: "A",
    });
    expect(ids(readStored().tasks)).toEqual([TASK_IDS[1]]);
  });

  it("deletes a project's tasks with the project and keeps the rest", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[1], "B"),
    ]);

    await settle(api.deleteProject(PROJECT_IDS[0]));

    expect(ids(readStored().tasks)).toEqual([TASK_IDS[1]]);
  });
});

/** Storage with projects Alpha and Beta and the given document records. */
const setupDocuments = (documents: ReturnType<typeof featureRecord>[] = []) =>
  setup(
    JSON.stringify({
      documents,
      projects: [
        projectRecord(PROJECT_IDS[0], "Alpha"),
        projectRecord(PROJECT_IDS[1], "Beta"),
      ],
      tasks: [],
    }),
  );

const CONTENT = [
  {
    children: [],
    content: [{ styles: { bold: true }, text: "Hello", type: "text" }],
    id: "1",
    props: { level: 2 },
    type: "heading",
  },
];

describe("createLocalApi documents", () => {
  it("creates an untitled, empty document at the end of the list", async () => {
    const { api, readStored } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "A", { position: 4 }),
      featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[1], "B", { position: 9 }),
    ]);

    const document = await settle(
      api.createDocument(PROJECT_IDS[0], { type: "feature" }),
    );

    expect(document).toEqual({
      content: [],
      createdAt: completedAt(NOW),
      id: document.id,
      position: 5,
      projectId: PROJECT_IDS[0],
      title: "",
      type: "feature",
      updatedAt: completedAt(NOW),
    });
    expect(readStored().documents[2]).toEqual({
      content: [],
      content_version: 1,
      created_at: document.createdAt,
      id: document.id,
      position: 5,
      project_id: PROJECT_IDS[0],
      title: "",
      type: "feature",
      updated_at: document.updatedAt,
    });
  });

  it("lists only the project's documents, in order and without content", async () => {
    const { api } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Second", { position: 1 }),
      featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[1], "Other"),
      featureRecord(DOCUMENT_IDS[2], PROJECT_IDS[0], "First", { position: 0 }),
    ]);

    const documents = await settle(api.getDocuments(PROJECT_IDS[0]));

    expect(documents.map((d) => d.title)).toEqual(["First", "Second"]);
    expect(documents[0]).not.toHaveProperty("content");
  });

  it("updates only the fields provided and keeps content intact", async () => {
    const { api } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Login"),
    ]);

    await settle(api.updateDocument(DOCUMENT_IDS[0], { content: CONTENT }));
    await settle(api.updateDocument(DOCUMENT_IDS[0], { title: "  " }));

    await expect(
      settle(api.getDocument(DOCUMENT_IDS[0])),
    ).resolves.toMatchObject({ content: CONTENT, title: "" });
  });

  it("rejects content that is not a list of blocks", async () => {
    const { api } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Login"),
    ]);

    await expect(
      settle(
        // @ts-expect-error: deliberately invalid input
        api.updateDocument(DOCUMENT_IDS[0], { content: [{ text: "Hi" }] }),
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes a document", async () => {
    const { api, readStored } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "A"),
      featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[0], "B", { position: 1 }),
    ]);

    await settle(api.deleteDocument(DOCUMENT_IDS[0]));

    expect(ids(readStored().documents)).toEqual([DOCUMENT_IDS[1]]);
  });

  it("deletes a project's documents with the project and keeps the rest", async () => {
    const { api, readStored } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "A"),
      featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[1], "B"),
    ]);

    await settle(api.deleteProject(PROJECT_IDS[0]));

    expect(ids(readStored().documents)).toEqual([DOCUMENT_IDS[1]]);
  });
});

describe("createLocalApi task assignment", () => {
  const setupAssigned = () =>
    setup(
      JSON.stringify({
        documents: [
          featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Login"),
          featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[1], "Elsewhere"),
        ],
        projects: [
          projectRecord(PROJECT_IDS[0], "Alpha"),
          projectRecord(PROJECT_IDS[1], "Beta"),
        ],
        tasks: [
          taskRecord(TASK_IDS[0], PROJECT_IDS[0], "Assigned", {
            document_id: DOCUMENT_IDS[0],
          }),
          // Saved before tasks could be assigned: no `document_id` key.
          taskRecord(TASK_IDS[1], PROJECT_IDS[0], "Old", { position: 1 }),
        ],
      }),
    );

  it("loads tasks saved before they could be assigned", async () => {
    const { api } = setupAssigned();

    const tasks = await settle(api.getTasks(PROJECT_IDS[0]));

    expect(tasks.map((t) => t.documentId)).toEqual([DOCUMENT_IDS[0], null]);
  });

  it("creates a task assigned to a document", async () => {
    const { api, readStored } = setupAssigned();

    const task = await settle(
      api.createTask(PROJECT_IDS[0], {
        documentId: DOCUMENT_IDS[0],
        title: "New",
      }),
    );

    expect(task.documentId).toBe(DOCUMENT_IDS[0]);
    expect(readStored().tasks[2].document_id).toBe(DOCUMENT_IDS[0]);
  });

  it("assigns, keeps and clears a task's document", async () => {
    const { api } = setupAssigned();
    const update = async (input: Parameters<typeof api.updateTask>[1]) =>
      (await settle(api.updateTask(TASK_IDS[1], input))).documentId;

    expect(await update({ documentId: DOCUMENT_IDS[0] })).toBe(DOCUMENT_IDS[0]);
    expect(await update({ title: "Renamed" })).toBe(DOCUMENT_IDS[0]);
    expect(await update({ documentId: null })).toBeNull();
  });

  it.each([
    ["a missing document", DOCUMENT_IDS[2], NotFoundError],
    ["another project's document", DOCUMENT_IDS[1], ValidationError],
  ])("rejects %s without saving", async (_label, documentId, error) => {
    const { api, readStored } = setupAssigned();
    const before = readStored();

    await expect(
      settle(api.createTask(PROJECT_IDS[0], { documentId, title: "New" })),
    ).rejects.toBeInstanceOf(error);
    await expect(
      settle(api.updateTask(TASK_IDS[0], { documentId })),
    ).rejects.toBeInstanceOf(error);
    expect(readStored()).toEqual(before);
  });

  it("keeps a deleted document's tasks, unassigned", async () => {
    const { api, readStored } = setupAssigned();
    const [assigned, old] = readStored().tasks;
    vi.setSystemTime(new Date("2026-02-01T00:00:00.000Z"));

    await settle(api.deleteDocument(DOCUMENT_IDS[0]));

    expect(readStored().tasks).toEqual([
      {
        ...assigned,
        document_id: null,
        updated_at: completedAt(new Date("2026-02-01T00:00:00.000Z")),
      },
      old,
    ]);
  });
});
