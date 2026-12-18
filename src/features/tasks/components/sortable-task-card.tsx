import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { Task, TaskStatus } from "@/api/contracts";
import { TaskCard } from "./task-card";

export type SortableTaskCardProps = {
  onMove: (status: TaskStatus) => void;
  task: Task;
};

/**
 * A card that can be dragged. The pointer can drag it from anywhere; the
 * keyboard drags it from its handle only, so Enter on the title still opens
 * the task.
 */
export function SortableTaskCard({ onMove, task }: SortableTaskCardProps) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: task.id });

  return (
    <li
      onPointerDown={(event) => {
        listeners?.onPointerDown?.(event);
      }}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <TaskCard
        className={isDragging ? "opacity-40" : undefined}
        handle={
          <button
            {...attributes}
            aria-label={`Drag ${task.title}`}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 relative z-10 -ml-1 cursor-grab rounded-sm outline-none focus-visible:ring-3"
            onKeyDown={(event) => {
              listeners?.onKeyDown?.(event);
            }}
            ref={setActivatorNodeRef}
            type="button"
          >
            <GripVertical className="size-4" />
          </button>
        }
        onMove={onMove}
        task={task}
      />
    </li>
  );
}
