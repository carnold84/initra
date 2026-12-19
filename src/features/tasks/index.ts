// The tasks feature's public API. Code outside this folder imports only from
// here; a lint rule in biome.json enforces it.
export { taskKeys, tasksQueryOptions } from "@/lib/task-queries";
export {
  type TasksDeps,
  useCreateTask,
  useDeleteTask,
  useDocumentTasks,
  useMoveTask,
  useTasks,
  useUpdateTask,
} from "./api";
export {
  DocumentTasks,
  type DocumentTasksProps,
} from "./components/document-tasks";
export { TaskBoard, type TaskBoardProps } from "./components/task-board";
export { TaskSheet, type TaskSheetProps } from "./components/task-sheet";
export { PRIORITY_LABELS, STATUS_LABELS } from "./labels";
