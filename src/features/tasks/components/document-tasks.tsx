import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { ChevronRight, CircleAlert } from "lucide-react";
import {
  type ProjectDocumentSummary,
  TASK_STATUSES,
  type Task,
  type TaskStatus,
} from "@/api/contracts";
import { Alert, AlertTitle } from "@/components/ui/alert";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DOCUMENT_TYPE_INFO } from "@/features/documents";
import { useDocumentTasks, useMoveTask } from "../api";
import { STATUS_LABELS } from "../labels";
import { AddTaskForm } from "./add-task-form";
import { PriorityBadge } from "./priority-badge";
import { TaskSheet } from "./task-sheet";

const statusItems = TASK_STATUSES.map((value) => ({
  label: STATUS_LABELS[value],
  value,
}));

type DocumentTaskRowProps = {
  document: ProjectDocumentSummary;
  onMove: (status: TaskStatus) => void;
  task: Task;
};

function DocumentTaskRow({ document, onMove, task }: DocumentTaskRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-2 px-3 py-1.5 text-sm sm:flex-nowrap">
      <Link
        className={cn(
          "focus-visible:ring-ring/50 w-0 grow basis-full truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-3 sm:basis-0",
          task.status === "done" && "text-muted-foreground",
        )}
        params={{ documentId: document.id, projectId: document.projectId }}
        resetScroll={false}
        search={{ task: task.id }}
        to={DOCUMENT_TYPE_INFO[document.type].to}
      >
        {task.title}
      </Link>
      {task.priority && <PriorityBadge priority={task.priority} />}
      <Select
        items={statusItems}
        onValueChange={(status) => {
          if (status && status !== task.status) {
            onMove(status);
          }
        }}
        value={task.status}
      >
        <SelectTrigger
          aria-label={`Status of ${task.title}`}
          className="w-32 shrink-0"
          size="sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statusItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </li>
  );
}

export type DocumentTasksProps = {
  document: ProjectDocumentSummary;
  onCloseTask: () => void;
  /** The id of the task whose details are open, if any. */
  openTaskId?: string;
};

/** The tasks assigned to a document, for showing on the document's page. */
export function DocumentTasks({
  document,
  onCloseTask,
  openTaskId,
}: DocumentTasksProps) {
  const { id, projectId } = document;
  const { data: tasks, isError } = useDocumentTasks(projectId, id);
  const { error, moveTask } = useMoveTask(projectId);
  const openTask = tasks?.find((task) => task.id === openTaskId);
  const doneCount = tasks?.filter((task) => task.status === "done").length;

  return (
    // The side margin lines the section up with the title and content.
    <section aria-label="Tasks" className="mx-13.5">
      <Collapsible className="flex flex-col gap-2" defaultOpen={true}>
        <h2 className="text-sm">
          <CollapsibleTrigger className="group focus-visible:ring-ring/50 flex items-center gap-1 rounded-sm outline-none focus-visible:ring-3">
            <ChevronRight className="text-muted-foreground size-4 transition-transform group-data-panel-open:rotate-90" />
            <span className="font-semibold">Tasks</span>
            {tasks && tasks.length > 0 && (
              <span className="text-muted-foreground tabular-nums">
                · {doneCount} of {tasks.length} done
              </span>
            )}
          </CollapsibleTrigger>
        </h2>
        <CollapsibleContent className="flex flex-col gap-2">
          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Couldn't move the task: {error.message}</AlertTitle>
            </Alert>
          )}
          {!tasks &&
            (isError ? (
              <p className="text-muted-foreground text-sm" role="alert">
                Couldn't load tasks
              </p>
            ) : (
              <Skeleton className="h-8 w-full" />
            ))}
          {tasks && tasks.length > 0 && (
            <ul
              aria-label="Assigned tasks"
              className="divide-y rounded-lg border"
            >
              {tasks.map((task) => (
                <DocumentTaskRow
                  document={document}
                  key={task.id}
                  onMove={(status) => {
                    void moveTask(task.id, { status });
                  }}
                  task={task}
                />
              ))}
            </ul>
          )}
          {tasks && (
            <AddTaskForm documentId={id} projectId={projectId} status="todo" />
          )}
        </CollapsibleContent>
      </Collapsible>
      {openTask && (
        <TaskSheet key={openTask.id} onClose={onCloseTask} task={openTask} />
      )}
    </section>
  );
}
