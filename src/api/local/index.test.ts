import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DOCUMENT_IDS,
  featureRecord,
  PROJECT_IDS,
  projectRecord,
  seedDb,
  TASK_IDS,
  taskRecord,
} from "@/test/fixtures";
import { readStored } from "@/test/read-stored";
import { NotFoundError, ValidationError } from "../errors";
import { LOCAL_USER } from "./constants";
import { initDB } from "./db";
import { createLocalApi } from "./index";

const NOW = new Date("2026-01-01T00:00:00.000Z");

/** An API whose database starts with the given records. */
const setup = (records: Parameters<typeof seedDb>[1] = {}) => {
  const db = initDB();
  void seedDb(db, records);
  const api = createLocalApi(db, { delayMs: 0 });

  return { api, db, readStored: () => readStored(db) };
};

beforeEach(() => {
  // Only the clock: the database needs real timers to make progress.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createLocalApi", () => {
  it("creates a project with trimmed input and the local owner", async () => {
    const { api, readStored } = setup();

    const project = await api.createProject({
      description: "  ",
      name: "  Alpha  ",
    });

    expect(project).toMatchObject({
      createdAt: NOW.toISOString(),
      description: null,
      name: "Alpha",
      owner: LOCAL_USER,
      updatedAt: NOW.toISOString(),
    });
    expect((await readStored()).projects).toEqual([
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

    const result = expect(api.createProject({ name: "   " })).rejects;

    await result.toBeInstanceOf(ValidationError);
    await result.toThrow("Name is required.");
    expect((await readStored()).projects).toEqual([]);
  });

  it("lists projects as a copy that later writes do not change", async () => {
    const { api } = setup();
    await api.createProject({ name: "Alpha" });

    const before = await api.getProjects();
    vi.setSystemTime(new Date("2026-01-02T00:00:00.000Z"));
    await api.createProject({ name: "Beta" });
    const after = await api.getProjects();

    expect(before.map((p) => p.name)).toEqual(["Alpha"]);
    expect(after.map((p) => p.name)).toEqual(["Alpha", "Beta"]);
    expect(after).not.toBe(before);
  });

  it("gets a single project by id", async () => {
    const { api } = setup();
    const created = await api.createProject({ name: "Alpha" });

    await expect(api.getProject(created.id)).resolves.toEqual(created);
  });

  it("updates only the fields provided", async () => {
    const { api } = setup();
    const created = await api.createProject({
      description: "First",
      name: "Alpha",
    });
    const later = new Date("2026-01-02T00:00:00.000Z");
    vi.setSystemTime(later);

    const renamed = await api.updateProject(created.id, { name: "Beta" });
    const cleared = await api.updateProject(created.id, { description: null });

    expect(renamed).toMatchObject({
      description: "First",
      name: "Beta",
      updatedAt: later.toISOString(),
    });
    expect(cleared).toMatchObject({ description: null, name: "Beta" });
  });

  it("rejects an update that blanks the name", async () => {
    const { api } = setup();
    const created = await api.createProject({ name: "Alpha" });

    await expect(
      api.updateProject(created.id, { name: " " }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes a project", async () => {
    const { api, readStored } = setup();
    const created = await api.createProject({ name: "Alpha" });

    await expect(api.deleteProject(created.id)).resolves.toEqual(created);
    expect((await readStored()).projects).toEqual([]);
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

    await expect(call(api)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("loads existing snake_case records as camelCase projects", async () => {
    const record = projectRecord(PROJECT_IDS[0], "Alpha");
    const { api } = setup({
      projects: [{ ...record, description: null }],
    });

    await expect(api.getProjects()).resolves.toEqual([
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

  it("starts empty", async () => {
    const { readStored } = setup();

    expect(await readStored()).toEqual({
      documents: [],
      projects: [],
      tasks: [],
    });
  });
});

describe("createLocalApi with storage shared between tabs", () => {
  it("keeps changes another tab made after this one opened", async () => {
    const { api: first, readStored } = setup();
    const second = createLocalApi(initDB());

    await first.createProject({ name: "Alpha" });
    vi.setSystemTime(new Date("2026-01-02T00:00:00.000Z"));
    await second.createProject({ name: "Beta" });

    const names = (projects: { name: string }[]) => projects.map((p) => p.name);
    expect((await readStored()).projects).toHaveLength(2);
    expect(names(await first.getProjects())).toEqual(["Alpha", "Beta"]);
  });

  it("keeps both of two tabs' changes made at the same time", async () => {
    const { api: first } = setup();
    const second = createLocalApi(initDB(), { delayMs: 0 });
    const project = await first.createProject({ name: "Alpha" });

    const tasks = await Promise.all([
      first.createTask(project.id, { title: "A" }),
      second.createTask(project.id, { title: "B" }),
    ]);

    expect(tasks.map((t) => t.position).sort()).toEqual([0, 1]);
    await expect(first.getTasks(project.id)).resolves.toHaveLength(2);
  });

  it("does not show a change that could not be stored", async () => {
    const { api } = setup();
    const add = vi
      .spyOn(IDBObjectStore.prototype, "add")
      .mockImplementation(() => {
        throw new Error("Storage is full.");
      });

    await expect(api.createProject({ name: "Alpha" })).rejects.toThrow(
      "Storage is full.",
    );
    add.mockRestore();

    await expect(api.getProjects()).resolves.toEqual([]);
  });

  it("undoes all of a change when part of it fails", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { position: 1 }),
    ]);
    const before = await readStored();
    const original = IDBObjectStore.prototype.delete;
    const remove = vi
      .spyOn(IDBObjectStore.prototype, "delete")
      .mockImplementation(function (this: IDBObjectStore, key) {
        const request = original.call(this, key);

        if (key === TASK_IDS[1]) {
          this.transaction.abort();
        }

        return request;
      });

    await expect(api.deleteProject(PROJECT_IDS[0])).rejects.toThrow();
    remove.mockRestore();

    expect(await readStored()).toEqual(before);
  });
});

describe("createLocalApi with an invalid stored record", () => {
  it("fails only the calls that need it, and leaves it as it was", async () => {
    const { api, db } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[1], "B"),
    ]);
    const invalid = {
      ...taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      position: "first",
    };
    const connection = await db.open();
    // @ts-expect-error: deliberately invalid record
    await connection.put("tasks", invalid);

    await expect(api.getTasks(PROJECT_IDS[0])).rejects.toThrow(
      /Stored project data/,
    );
    await expect(api.updateTask(TASK_IDS[0], { title: "New" })).rejects.toThrow(
      /Stored project data/,
    );
    await expect(api.getTasks(PROJECT_IDS[1])).resolves.toHaveLength(1);
    await expect(api.getProjects()).resolves.toHaveLength(2);
    expect(await connection.get("tasks", TASK_IDS[0])).toEqual(invalid);
  });
});

/** Storage with projects Alpha and Beta and the given task records. */
const setupBoard = (tasks: ReturnType<typeof taskRecord>[] = []) =>
  setup({
    projects: [
      projectRecord(PROJECT_IDS[0], "Alpha"),
      projectRecord(PROJECT_IDS[1], "Beta"),
    ],
    tasks,
  });

const ids = (tasks: { id: string }[]) => tasks.map((t) => t.id);

describe("createLocalApi tasks", () => {
  it("creates a task with trimmed input and defaults", async () => {
    const { api, readStored } = setupBoard();

    const task = await api.createTask(PROJECT_IDS[0], {
      description: " ",
      title: "  Write ",
    });

    expect(task).toEqual({
      createdAt: NOW.toISOString(),
      description: null,
      documentId: null,
      id: task.id,
      position: 0,
      priority: null,
      projectId: PROJECT_IDS[0],
      status: "todo",
      title: "Write",
      updatedAt: NOW.toISOString(),
    });
    expect((await readStored()).tasks).toEqual([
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

    const todo = await api.createTask(PROJECT_IDS[0], { title: "D" });
    const doing = await api.createTask(PROJECT_IDS[0], {
      priority: "high",
      status: "in_progress",
      title: "E",
    });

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
      api.createTask(PROJECT_IDS[0], input),
    ).rejects;

    await result.toBeInstanceOf(ValidationError);
    if (message) {
      await result.toThrow(message);
    }
    expect((await readStored()).tasks).toEqual([]);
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

    const tasks = await api.getTasks(PROJECT_IDS[0]);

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

    const renamed = await api.updateTask(TASK_IDS[0], { title: "Rewrite" });
    const cleared = await api.updateTask(TASK_IDS[0], {
      description: "",
      priority: null,
    });

    expect(renamed).toMatchObject({
      description: "Notes",
      priority: "low",
      title: "Rewrite",
      updatedAt: later.toISOString(),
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
      api.updateTask(TASK_IDS[0], { title: " " }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("moves a task within its column and returns the renumbered list", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A", { position: 0 }),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { position: 5 }),
      taskRecord(TASK_IDS[2], PROJECT_IDS[0], "C", { position: 9 }),
    ]);

    const up = await api.moveTask(TASK_IDS[2], {
      beforeTaskId: TASK_IDS[0],
      status: "todo",
    });
    expect(ids(up)).toEqual([TASK_IDS[2], TASK_IDS[0], TASK_IDS[1]]);
    expect(up.map((t) => t.position)).toEqual([0, 1, 2]);

    const down = await api.moveTask(TASK_IDS[2], {
      beforeTaskId: TASK_IDS[1],
      status: "todo",
    });
    expect(ids(down)).toEqual([TASK_IDS[0], TASK_IDS[2], TASK_IDS[1]]);
    await expect(api.getTasks(PROJECT_IDS[0])).resolves.toEqual(down);
    expect((await readStored()).tasks).toHaveLength(3);
  });

  it("moves a task to the end of another column, touching only that task's date", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { status: "done" }),
      taskRecord(TASK_IDS[2], PROJECT_IDS[1], "Other", { status: "done" }),
    ]);

    const tasks = await api.moveTask(TASK_IDS[0], { status: "done" });

    expect(tasks.map((t) => [t.title, t.status, t.position])).toEqual([
      ["B", "done", 0],
      ["A", "done", 1],
    ]);
    expect(tasks[1]?.updatedAt).toBe(NOW.toISOString());
    expect(tasks[0]?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("rejects a move before a task in another project", async () => {
    const { api } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[1], "Other"),
    ]);

    await expect(
      api.moveTask(TASK_IDS[0], {
        beforeTaskId: TASK_IDS[1],
        status: "todo",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes a task", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[0], "B", { position: 1 }),
    ]);

    await expect(api.deleteTask(TASK_IDS[0])).resolves.toMatchObject({
      id: TASK_IDS[0],
      title: "A",
    });
    expect(ids((await readStored()).tasks)).toEqual([TASK_IDS[1]]);
  });

  it("deletes a project's tasks with the project and keeps the rest", async () => {
    const { api, readStored } = setupBoard([
      taskRecord(TASK_IDS[0], PROJECT_IDS[0], "A"),
      taskRecord(TASK_IDS[1], PROJECT_IDS[1], "B"),
    ]);

    await api.deleteProject(PROJECT_IDS[0]);

    expect(ids((await readStored()).tasks)).toEqual([TASK_IDS[1]]);
  });
});

/** Storage with projects Alpha and Beta and the given document records. */
const setupDocuments = (documents: ReturnType<typeof featureRecord>[] = []) =>
  setup({
    documents,
    projects: [
      projectRecord(PROJECT_IDS[0], "Alpha"),
      projectRecord(PROJECT_IDS[1], "Beta"),
    ],
    tasks: [],
  });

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

    const document = await api.createDocument(PROJECT_IDS[0], {
      type: "feature",
    });

    expect(document).toEqual({
      content: [],
      createdAt: NOW.toISOString(),
      id: document.id,
      position: 5,
      projectId: PROJECT_IDS[0],
      title: "",
      type: "feature",
      updatedAt: NOW.toISOString(),
    });
    expect(
      (await readStored()).documents.find((d) => d.id === document.id),
    ).toEqual({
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

    const documents = await api.getDocuments(PROJECT_IDS[0]);

    expect(documents.map((d) => d.title)).toEqual(["First", "Second"]);
    expect(documents[0]).not.toHaveProperty("content");
  });

  it("updates only the fields provided and keeps content intact", async () => {
    const { api } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Login"),
    ]);

    await api.updateDocument(DOCUMENT_IDS[0], { content: CONTENT });
    await api.updateDocument(DOCUMENT_IDS[0], { title: "  " });

    await expect(api.getDocument(DOCUMENT_IDS[0])).resolves.toMatchObject({
      content: CONTENT,
      title: "",
    });
  });

  it("rejects content that is not a list of blocks", async () => {
    const { api } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Login"),
    ]);

    await expect(
      // @ts-expect-error: deliberately invalid input
      api.updateDocument(DOCUMENT_IDS[0], { content: [{ text: "Hi" }] }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes a document", async () => {
    const { api, readStored } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "A"),
      featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[0], "B", { position: 1 }),
    ]);

    await api.deleteDocument(DOCUMENT_IDS[0]);

    expect(ids((await readStored()).documents)).toEqual([DOCUMENT_IDS[1]]);
  });

  it("deletes a project's documents with the project and keeps the rest", async () => {
    const { api, readStored } = setupDocuments([
      featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "A"),
      featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[1], "B"),
    ]);

    await api.deleteProject(PROJECT_IDS[0]);

    expect(ids((await readStored()).documents)).toEqual([DOCUMENT_IDS[1]]);
  });
});

describe("createLocalApi task assignment", () => {
  const setupAssigned = () =>
    setup({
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
    });

  it("loads tasks saved before they could be assigned", async () => {
    const { api } = setupAssigned();

    const tasks = await api.getTasks(PROJECT_IDS[0]);

    expect(tasks.map((t) => t.documentId)).toEqual([DOCUMENT_IDS[0], null]);
  });

  it("creates a task assigned to a document", async () => {
    const { api, readStored } = setupAssigned();

    const task = await api.createTask(PROJECT_IDS[0], {
      documentId: DOCUMENT_IDS[0],
      title: "New",
    });

    expect(task.documentId).toBe(DOCUMENT_IDS[0]);
    expect(
      (await readStored()).tasks.find((t) => t.id === task.id)?.document_id,
    ).toBe(DOCUMENT_IDS[0]);
  });

  it("assigns, keeps and clears a task's document", async () => {
    const { api } = setupAssigned();
    const update = async (input: Parameters<typeof api.updateTask>[1]) =>
      (await api.updateTask(TASK_IDS[1], input)).documentId;

    expect(await update({ documentId: DOCUMENT_IDS[0] })).toBe(DOCUMENT_IDS[0]);
    expect(await update({ title: "Renamed" })).toBe(DOCUMENT_IDS[0]);
    expect(await update({ documentId: null })).toBeNull();
  });

  it.each([
    ["a missing document", DOCUMENT_IDS[2], NotFoundError],
    ["another project's document", DOCUMENT_IDS[1], ValidationError],
  ])("rejects %s without saving", async (_label, documentId, error) => {
    const { api, readStored } = setupAssigned();
    const before = await readStored();

    await expect(
      api.createTask(PROJECT_IDS[0], { documentId, title: "New" }),
    ).rejects.toBeInstanceOf(error);
    await expect(
      api.updateTask(TASK_IDS[0], { documentId }),
    ).rejects.toBeInstanceOf(error);
    expect(await readStored()).toEqual(before);
  });

  it("keeps a deleted document's tasks, unassigned", async () => {
    const { api, readStored } = setupAssigned();
    const [assigned, old] = (await readStored()).tasks;
    vi.setSystemTime(new Date("2026-02-01T00:00:00.000Z"));

    await api.deleteDocument(DOCUMENT_IDS[0]);

    expect((await readStored()).tasks).toEqual([
      {
        ...assigned,
        document_id: null,
        updated_at: "2026-02-01T00:00:00.000Z",
      },
      old,
    ]);
  });
});
