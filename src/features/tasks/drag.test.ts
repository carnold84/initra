import { describe, expect, it } from "vitest";
import type { TaskStatus } from "@/api/contracts";
import { moveInOrder } from "@/api/task-order";
import { isSameOrder, moveForDrop, moveInputFor } from "./drag";

const item = (id: string, status: TaskStatus, position: number) => ({
  id,
  position,
  status,
});

const board = () => [
  item("a", "todo", 0),
  item("b", "todo", 1),
  item("c", "todo", 2),
  item("p", "in_progress", 0),
];

/** Each column's ids after applying the drop. */
const afterDrop = (activeId: string, overId: string) => {
  const tasks = board();
  const move = moveForDrop(tasks, activeId, overId);

  if (!move) {
    return null;
  }

  const result = moveInOrder(tasks, activeId, move);
  return TASK_ORDER.map((status) =>
    result.filter((t) => t.status === status).map((t) => t.id),
  );
};

const TASK_ORDER: TaskStatus[] = ["todo", "in_progress", "done"];

describe("moveForDrop", () => {
  it("places a task dragged up before the task it is dropped on", () => {
    expect(afterDrop("c", "a")).toEqual([["c", "a", "b"], ["p"], []]);
  });

  it("places a task dragged down after the task it is dropped on", () => {
    expect(afterDrop("a", "b")).toEqual([["b", "a", "c"], ["p"], []]);
    expect(afterDrop("a", "c")).toEqual([["b", "c", "a"], ["p"], []]);
  });

  it("places a task dropped on a card in another column before that card", () => {
    expect(afterDrop("b", "p")).toEqual([["a", "c"], ["b", "p"], []]);
  });

  it("places a task dropped on a column at its end", () => {
    expect(afterDrop("a", "done")).toEqual([["b", "c"], ["p"], ["a"]]);
    expect(afterDrop("a", "todo")).toEqual([["b", "c", "a"], ["p"], []]);
  });

  it("returns null for a drop on itself or on something unknown", () => {
    expect(moveForDrop(board(), "a", "a")).toBeNull();
    expect(moveForDrop(board(), "a", "missing")).toBeNull();
    expect(moveForDrop(board(), "missing", "a")).toBeNull();
  });
});

describe("moveInputFor", () => {
  it("describes a task's place by the task after it", () => {
    expect(moveInputFor(board(), "a")).toEqual({
      beforeTaskId: "b",
      status: "todo",
    });
    expect(moveInputFor(board(), "c")).toEqual({
      beforeTaskId: null,
      status: "todo",
    });
  });

  it("round-trips through moveInOrder", () => {
    const moved = moveInOrder(board(), "c", {
      beforeTaskId: "a",
      status: "todo",
    });
    const input = moveInputFor(moved, "c");

    if (!input) {
      throw new Error("No input.");
    }
    expect(isSameOrder(moveInOrder(board(), "c", input), moved)).toBe(true);
  });
});

describe("isSameOrder", () => {
  it("ignores position numbers and compares columns and order", () => {
    const renumbered = board().map((t) => ({
      ...t,
      position: t.position * 10,
    }));

    expect(isSameOrder(board(), renumbered)).toBe(true);
    expect(
      isSameOrder(board(), moveInOrder(board(), "a", { status: "todo" })),
    ).toBe(false);
  });
});
