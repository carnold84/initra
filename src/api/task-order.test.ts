import { describe, expect, it } from "vitest";
import type { TaskStatus } from "./contracts";
import { ValidationError } from "./errors";
import { moveInOrder, sortTasks } from "./task-order";

type Item = { id: string; position: number; status: TaskStatus };

const item = (id: string, status: TaskStatus, position: number): Item => ({
  id,
  position,
  status,
});

/** Each column's ids, in order. */
const columns = (items: Item[]) => ({
  done: sortTasks(items.filter((i) => i.status === "done")).map((i) => i.id),
  in_progress: sortTasks(items.filter((i) => i.status === "in_progress")).map(
    (i) => i.id,
  ),
  todo: sortTasks(items.filter((i) => i.status === "todo")).map((i) => i.id),
});

const board = () => [
  item("d1", "done", 0),
  item("a", "todo", 0),
  item("c", "todo", 2),
  item("b", "todo", 1),
  item("p1", "in_progress", 5),
];

describe("sortTasks", () => {
  it("orders by status column, then position, without changing the input", () => {
    const input = board();

    expect(sortTasks(input).map((i) => i.id)).toEqual([
      "a",
      "b",
      "c",
      "p1",
      "d1",
    ]);
    expect(input.map((i) => i.id)).toEqual(["d1", "a", "c", "b", "p1"]);
  });
});

describe("moveInOrder", () => {
  it("moves a task up within its column and renumbers it", () => {
    const result = moveInOrder(board(), "c", {
      beforeTaskId: "a",
      status: "todo",
    });

    expect(columns(result).todo).toEqual(["c", "a", "b"]);
    expect(
      result.filter((i) => i.status === "todo").map((i) => i.position),
    ).toEqual([0, 1, 2]);
  });

  it("moves a task down within its column", () => {
    const result = moveInOrder(board(), "a", {
      beforeTaskId: "c",
      status: "todo",
    });

    expect(columns(result).todo).toEqual(["b", "a", "c"]);
  });

  it("moves a task to the end of its column", () => {
    const result = moveInOrder(board(), "a", { status: "todo" });

    expect(columns(result).todo).toEqual(["b", "c", "a"]);
  });

  it("moves a task into another column and renumbers both", () => {
    const result = moveInOrder(board(), "b", {
      beforeTaskId: "p1",
      status: "in_progress",
    });

    expect(columns(result)).toEqual({
      done: ["d1"],
      in_progress: ["b", "p1"],
      todo: ["a", "c"],
    });
    expect(result.find((i) => i.id === "b")).toEqual(
      item("b", "in_progress", 0),
    );
    expect(result.find((i) => i.id === "p1")?.position).toBe(1);
    expect(result.find((i) => i.id === "c")?.position).toBe(1);
  });

  it("moves a task into an empty column", () => {
    const result = moveInOrder([item("a", "todo", 0)], "a", { status: "done" });

    expect(result).toEqual([item("a", "done", 0)]);
  });

  it("leaves the order alone when a task is placed before itself", () => {
    const result = moveInOrder(board(), "b", {
      beforeTaskId: "b",
      status: "todo",
    });

    expect(result).toEqual(sortTasks(board()));
  });

  it("returns untouched columns as the same objects and never mutates input", () => {
    const input = board();
    const snapshot = structuredClone(input);

    const result = moveInOrder(input, "a", { status: "in_progress" });

    expect(input).toEqual(snapshot);
    expect(result.find((i) => i.id === "d1")).toBe(input[0]);
    expect(result.find((i) => i.id === "a")).not.toBe(input[1]);
  });

  it.each([
    ["an unknown task", "x", { status: "todo" as const }],
    [
      "an unknown neighbour",
      "a",
      { beforeTaskId: "x", status: "todo" as const },
    ],
    [
      "a neighbour in another column",
      "a",
      { beforeTaskId: "d1", status: "todo" as const },
    ],
  ])("rejects %s", (_label, taskId, move) => {
    expect(() => moveInOrder(board(), taskId, move)).toThrow(ValidationError);
  });
});
