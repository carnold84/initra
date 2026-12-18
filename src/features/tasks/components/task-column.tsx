import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { cn } from "cn";
import { useId } from "react";
import type { Task, TaskStatus } from "@/api/contracts";
import { STATUS_LABELS } from "../labels";
import { AddTaskForm } from "./add-task-form";
import { SortableTaskCard } from "./sortable-task-card";

export type TaskColumnProps = {
  onMove: (taskId: string, status: TaskStatus) => void;
  projectId: string;
  status: TaskStatus;
  tasks: Task[];
};

export function TaskColumn({
  onMove,
  projectId,
  status,
  tasks,
}: TaskColumnProps) {
  const headingId = useId();
  // The list is the column's drop target, so an empty column accepts cards
  // and a drop never aims at the header or the add button.
  const { isOver, setNodeRef } = useDroppable({ id: status });

  return (
    <section
      aria-labelledby={headingId}
      className="bg-muted/50 flex w-72 shrink-0 flex-col gap-2 rounded-xl p-2"
    >
      <header className="flex items-center gap-2 px-1 pt-1">
        <h2 className="text-sm font-semibold" id={headingId}>
          {STATUS_LABELS[status]}
        </h2>
        <span className="text-muted-foreground text-xs tabular-nums">
          {tasks.length}
        </span>
      </header>
      <SortableContext
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul
          className={cn(
            "flex min-h-12 flex-col gap-2 rounded-lg transition-colors",
            isOver && "bg-muted",
          )}
          ref={setNodeRef}
        >
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              onMove={(nextStatus) => {
                onMove(task.id, nextStatus);
              }}
              task={task}
            />
          ))}
          {tasks.length === 0 && (
            <li
              className="text-muted-foreground px-1 py-4 text-center text-xs"
              role="presentation"
            >
              No tasks
            </li>
          )}
        </ul>
      </SortableContext>
      <AddTaskForm projectId={projectId} status={status} />
    </section>
  );
}
