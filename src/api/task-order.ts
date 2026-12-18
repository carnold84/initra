import { TASK_STATUSES, type TaskStatus } from "./contracts";
import { ValidationError } from "./errors";

/** The parts of a task, or a stored task record, that decide its order. */
type Orderable = {
  id: string;
  position: number;
  status: TaskStatus;
};

type Move = {
  beforeTaskId?: string | null;
  status: TaskStatus;
};

const statusRank = (status: TaskStatus) => TASK_STATUSES.indexOf(status);

/** Returns a copy of `tasks` ordered by status, then position. */
export const sortTasks = <T extends Orderable>(tasks: readonly T[]): T[] =>
  tasks.toSorted(
    (a, b) =>
      statusRank(a.status) - statusRank(b.status) || a.position - b.position,
  );

/**
 * Moves one task into `status`, just before `beforeTaskId`, or to the end of
 * that column when there is none. Returns the tasks in `sortTasks` order. The
 * columns the task left and joined are renumbered from 0 as new objects;
 * every other task is returned as it was. `tasks` is not changed.
 *
 * Shared by the API, which saves the result, and the UI, which shows it
 * before the API answers, so both agree on the new order.
 */
export const moveInOrder = <T extends Orderable>(
  tasks: readonly T[],
  taskId: string,
  { beforeTaskId, status }: Move,
): T[] => {
  const moving = tasks.find((task) => task.id === taskId);

  if (!moving) {
    throw new ValidationError("The task to move was not found.");
  }

  if (beforeTaskId === taskId) {
    return sortTasks(tasks);
  }

  const column = sortTasks(
    tasks.filter((task) => task.status === status && task.id !== taskId),
  );
  let index = column.length;

  if (beforeTaskId != null) {
    index = column.findIndex((task) => task.id === beforeTaskId);

    if (index === -1) {
      throw new ValidationError(
        "Tasks can only be placed before a task in the same column.",
      );
    }
  }

  const target = column.toSpliced(index, 0, { ...moving, status });
  const renumbered = new Map<string, T>();
  const renumber = (list: readonly T[]) => {
    list.forEach((task, position) => {
      renumbered.set(task.id, { ...task, position });
    });
  };

  renumber(target);
  if (moving.status !== status) {
    renumber(
      sortTasks(
        tasks.filter(
          (task) => task.status === moving.status && task.id !== taskId,
        ),
      ),
    );
  }

  return sortTasks(tasks.map((task) => renumbered.get(task.id) ?? task));
};
