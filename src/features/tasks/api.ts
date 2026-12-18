import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import type {
  Api,
  CreateTaskInput,
  MoveTaskInput,
  Task,
  UpdateTaskInput,
} from "@/api/contracts";
import { moveInOrder, sortTasks } from "@/api/task-order";
import { useApi } from "@/lib/use-api";

/** What the tasks queries need. The router context has this shape. */
export type TasksDeps = {
  api: Api;
  queryClient: QueryClient;
};

export const taskKeys = {
  // Nested under the project's own key, ["projects", projectId], so removing
  // a deleted project's queries also removes its tasks.
  list: (projectId: string) => ["projects", projectId, "tasks"] as const,
  move: (projectId: string) => ["moveTask", projectId] as const,
};

export const tasksQueryOptions = ({ api }: TasksDeps, projectId: string) =>
  queryOptions({
    queryFn: () => api.getTasks(projectId),
    queryKey: taskKeys.list(projectId),
  });

const useTasksDeps = (): TasksDeps => ({
  api: useApi(),
  queryClient: useQueryClient(),
});

/** A project's tasks, in board order: by status, then position. */
export const useTasks = (projectId: string) =>
  useSuspenseQuery(tasksQueryOptions(useTasksDeps(), projectId));

type FlowOptions = {
  /** Called as soon as the change is saved. */
  onSaved?: () => void;
};

/**
 * Runs a mutation and resolves to its result, or `null` if it failed; the
 * failure is then available as the hook's `error`.
 */
const settle = async <T>(promise: Promise<T>): Promise<T | null> => {
  try {
    return await promise;
  } catch {
    return null;
  }
};

/** Creates a task at the end of its column and adds it to the cached list. */
export const useCreateTask = (projectId: string) => {
  const { api, queryClient } = useTasksDeps();
  const queryKey = taskKeys.list(projectId);
  const mutation = useMutation({
    mutationFn: (input: CreateTaskInput) => api.createTask(projectId, input),
  });

  const createTask = async (
    input: CreateTaskInput,
    { onSaved }: FlowOptions = {},
  ): Promise<Task | null> => {
    const task = await settle(mutation.mutateAsync(input));

    if (!task) {
      return null;
    }

    onSaved?.();
    queryClient.setQueryData<Task[]>(queryKey, (tasks) =>
      tasks ? sortTasks([...tasks, task]) : tasks,
    );
    void queryClient.invalidateQueries({ exact: true, queryKey });

    return task;
  };

  return {
    createTask,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
};

/** Updates a task's details and replaces it in the cached list. */
export const useUpdateTask = (projectId: string) => {
  const { api, queryClient } = useTasksDeps();
  const queryKey = taskKeys.list(projectId);
  const mutation = useMutation({
    mutationFn: ({
      input,
      taskId,
    }: {
      input: UpdateTaskInput;
      taskId: string;
    }) => api.updateTask(taskId, input),
  });

  const updateTask = async (
    taskId: string,
    input: UpdateTaskInput,
    { onSaved }: FlowOptions = {},
  ): Promise<Task | null> => {
    const task = await settle(mutation.mutateAsync({ input, taskId }));

    if (!task) {
      return null;
    }

    onSaved?.();
    queryClient.setQueryData<Task[]>(queryKey, (tasks) =>
      tasks?.map((t) => (t.id === task.id ? task : t)),
    );
    void queryClient.invalidateQueries({ exact: true, queryKey });

    return task;
  };

  return {
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
    updateTask,
  };
};

/**
 * Deletes a task and removes it from the cached list. Resolves to `true` on
 * success, or `false` if deleting failed.
 */
export const useDeleteTask = (projectId: string) => {
  const { api, queryClient } = useTasksDeps();
  const queryKey = taskKeys.list(projectId);
  const mutation = useMutation({
    mutationFn: (taskId: string) => api.deleteTask(taskId),
  });

  const deleteTask = async (
    taskId: string,
    { onSaved }: FlowOptions = {},
  ): Promise<boolean> => {
    const task = await settle(mutation.mutateAsync(taskId));

    if (!task) {
      return false;
    }

    onSaved?.();
    queryClient.setQueryData<Task[]>(queryKey, (tasks) =>
      tasks?.filter((t) => t.id !== taskId),
    );
    void queryClient.invalidateQueries({ exact: true, queryKey });

    return true;
  };

  return {
    deleteTask,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
};

type MoveVariables = { input: MoveTaskInput; taskId: string };
type MoveContext = { previous: Task[] | undefined };

/**
 * Moves a task, showing the new order at once and undoing it if saving
 * fails. While several moves are in flight, only the last to finish writes
 * the server's answer, so an earlier answer never undoes a later move.
 */
export const useMoveTask = (projectId: string) => {
  const { api, queryClient } = useTasksDeps();
  const queryKey = taskKeys.list(projectId);
  const mutationKey = taskKeys.move(projectId);
  const isLastMove = () => queryClient.isMutating({ mutationKey }) === 1;
  const mutation = useMutation<Task[], Error, MoveVariables, MoveContext>({
    mutationFn: ({ input, taskId }) => api.moveTask(taskId, input),
    mutationKey,
    onError: (_error, _variables, context) => {
      if (context) {
        queryClient.setQueryData<Task[]>(queryKey, context.previous);
      }
    },
    onMutate: async ({ input, taskId }) => {
      await queryClient.cancelQueries({ exact: true, queryKey });
      const previous = queryClient.getQueryData<Task[]>(queryKey);

      if (previous) {
        queryClient.setQueryData<Task[]>(
          queryKey,
          moveInOrder(previous, taskId, {
            beforeTaskId: input.beforeTaskId,
            status: input.status,
          }),
        );
      }

      return { previous };
    },
    onSettled: () => {
      if (isLastMove()) {
        void queryClient.invalidateQueries({ exact: true, queryKey });
      }
    },
    onSuccess: (tasks) => {
      if (isLastMove()) {
        queryClient.setQueryData<Task[]>(queryKey, tasks);
      }
    },
  });

  const moveTask = async (
    taskId: string,
    input: MoveTaskInput,
  ): Promise<boolean> =>
    (await settle(mutation.mutateAsync({ input, taskId }))) !== null;

  return {
    error: mutation.error,
    isPending: mutation.isPending,
    moveTask,
    reset: mutation.reset,
  };
};
