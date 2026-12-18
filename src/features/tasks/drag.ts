import {
  type MoveTaskInput,
  TASK_STATUSES,
  type TaskStatus,
} from "@/api/contracts";
import { sortTasks } from "@/api/task-order";

type Orderable = {
  id: string;
  position: number;
  status: TaskStatus;
};

const isStatus = (id: string): id is TaskStatus =>
  (TASK_STATUSES as readonly string[]).includes(id);

/**
 * The move that puts `activeId` where it was dropped in `tasks`. `overId` is
 * the task or the column (a status) under the pointer. Dropping on a column
 * means its end. Dropping on a task means before it, except when dragging
 * down its own column, where it means after it, as in a sortable list.
 * Returns `null` when there is nothing to move to.
 */
export const moveForDrop = (
  tasks: readonly Orderable[],
  activeId: string,
  overId: string,
): MoveTaskInput | null => {
  const active = tasks.find((task) => task.id === activeId);

  if (!active || overId === activeId) {
    return null;
  }

  if (isStatus(overId)) {
    return { beforeTaskId: null, status: overId };
  }

  const over = tasks.find((task) => task.id === overId);

  if (!over) {
    return null;
  }

  if (over.status !== active.status || active.position > over.position) {
    return { beforeTaskId: over.id, status: over.status };
  }

  const column = sortTasks(
    tasks.filter((task) => task.status === over.status && task.id !== activeId),
  );
  const next = column[column.findIndex((task) => task.id === over.id) + 1];

  return { beforeTaskId: next?.id ?? null, status: over.status };
};

/** The move that describes where `taskId` already is in `tasks`. */
export const moveInputFor = (
  tasks: readonly Orderable[],
  taskId: string,
): MoveTaskInput | null => {
  const task = tasks.find((t) => t.id === taskId);

  if (!task) {
    return null;
  }

  const column = sortTasks(tasks.filter((t) => t.status === task.status));
  const next = column[column.findIndex((t) => t.id === taskId) + 1];

  return { beforeTaskId: next?.id ?? null, status: task.status };
};

/** Whether two lists put every task in the same column and order. */
export const isSameOrder = (
  a: readonly Orderable[],
  b: readonly Orderable[],
): boolean => {
  const key = (tasks: readonly Orderable[]) =>
    sortTasks(tasks)
      .map((task) => `${task.status}:${task.id}`)
      .join(",");

  return key(a) === key(b);
};
