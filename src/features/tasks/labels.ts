import type { TaskPriority, TaskStatus } from "@/api/contracts";

/** Column names on the board. */
export const STATUS_LABELS: Record<TaskStatus, string> = {
  done: "Done",
  in_progress: "In progress",
  todo: "To do",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: "High",
  low: "Low",
  medium: "Medium",
};
