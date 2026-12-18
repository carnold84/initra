import {
  type Announcements,
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CircleAlert, X } from "lucide-react";
import { useState } from "react";
import { TASK_STATUSES, type Task, type TaskStatus } from "@/api/contracts";
import { moveInOrder } from "@/api/task-order";
import { Alert, AlertAction, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useMoveTask, useTasks } from "../api";
import { isSameOrder, moveForDrop, moveInputFor } from "../drag";
import { STATUS_LABELS } from "../labels";
import { TaskCard } from "./task-card";
import { TaskColumn } from "./task-column";

export type TaskBoardProps = {
  projectId: string;
};

/**
 * The board's order while a card is dragged between columns. `base` is the
 * cached list it was made from: once the cache changes, the preview is stale.
 */
type Preview = { base: Task[]; tasks: Task[] };

const noop = () => undefined;

/** A project's tasks as a kanban board with one column per status. */
export function TaskBoard({ projectId }: TaskBoardProps) {
  const { data: tasks } = useTasks(projectId);
  const { error, moveTask, reset } = useMoveTask(projectId);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const sensors = useSensors(
    // A short distance first, so a click still opens the card.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // After a drop the preview stays until the move's optimistic update reaches
  // the cache, so the card never flicks back to where it started.
  if (preview && preview.base !== tasks && activeId === null) {
    setPreview(null);
  }

  const shown = preview?.tasks ?? tasks;
  const activeTask = shown.find((task) => task.id === activeId);

  const titleOf = (id: UniqueIdentifier) =>
    shown.find((task) => task.id === id)?.title ?? "task";
  const placeOf = (id: UniqueIdentifier) =>
    id in STATUS_LABELS
      ? `the end of ${STATUS_LABELS[id as TaskStatus]}`
      : titleOf(id);
  const announcements: Announcements = {
    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} was dropped at ${placeOf(over.id)}.`
        : `${titleOf(active.id)} was dropped.`,
    onDragOver: ({ active, over }) =>
      over ? `${titleOf(active.id)} is over ${placeOf(over.id)}.` : undefined,
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    reset();
    setActiveId(String(active.id));
    setPreview({ base: tasks, tasks });
  };

  // Moving between columns updates the preview, so the target column opens a
  // gap. Within a column the sortable list shows the gap by itself.
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) {
      return;
    }

    setPreview((current) => {
      const list = current?.tasks ?? tasks;
      const dragged = list.find((task) => task.id === active.id);
      const move = moveForDrop(list, String(active.id), String(over.id));

      if (!dragged || !move || move.status === dragged.status) {
        return current;
      }

      return {
        base: current?.base ?? tasks,
        tasks: moveInOrder(list, dragged.id, move),
      };
    });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const taskId = String(active.id);
    const list = preview?.tasks ?? tasks;
    const move = over ? moveForDrop(list, taskId, String(over.id)) : null;
    const final = move ? moveInOrder(list, taskId, move) : list;
    const input = moveInputFor(final, taskId);

    setActiveId(null);

    if (!input || isSameOrder(final, tasks)) {
      setPreview(null);
      return;
    }

    setPreview({ base: tasks, tasks: final });
    void moveTask(taskId, input);
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setPreview(null);
  };

  return (
    <div className="flex min-h-0 grow flex-col gap-4">
      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Couldn't move the task: {error.message}</AlertTitle>
          <AlertAction>
            <Button
              aria-label="Dismiss"
              onClick={() => {
                reset();
              }}
              size="icon-xs"
              variant="ghost"
            >
              <X />
            </Button>
          </AlertAction>
        </Alert>
      )}
      <DndContext
        accessibility={{ announcements }}
        collisionDetection={closestCorners}
        onDragCancel={handleDragCancel}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDragStart={handleDragStart}
        sensors={sensors}
      >
        <div className="flex grow items-start gap-4 overflow-x-auto pb-2">
          {TASK_STATUSES.map((status) => (
            <TaskColumn
              key={status}
              onMove={(taskId, nextStatus) => {
                void moveTask(taskId, { status: nextStatus });
              }}
              projectId={projectId}
              status={status}
              tasks={shown.filter((task) => task.status === status)}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask && (
            <TaskCard
              className="cursor-grabbing shadow-lg"
              onMove={noop}
              task={activeTask}
            />
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
