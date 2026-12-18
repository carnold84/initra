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

/** One status column: its cards in order, then a way to add another. */
export function TaskColumn({
  onMove,
  projectId,
  status,
  tasks,
}: TaskColumnProps) {
  const headingId = useId();
  // The column itself is a drop target, so an empty column accepts cards.
  const { isOver, setNodeRef } = useDroppable({ id: status });

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "bg-muted/50 flex w-72 shrink-0 flex-col gap-2 rounded-xl p-2 transition-colors",
        isOver && "bg-muted",
      )}
      ref={setNodeRef}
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
        {tasks.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                onMove={(nextStatus) => {
                  onMove(task.id, nextStatus);
                }}
                task={task}
              />
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground px-1 py-4 text-center text-xs">
            No tasks
          </p>
        )}
      </SortableContext>
      <AddTaskForm projectId={projectId} status={status} />
    </section>
  );
}
