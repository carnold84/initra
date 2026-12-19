import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Ellipsis } from "lucide-react";
import type { ReactNode } from "react";
import { TASK_STATUSES, type Task, type TaskStatus } from "@/api/contracts";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DocumentBadge } from "@/features/documents";
import { STATUS_LABELS } from "../labels";
import { PriorityBadge } from "./priority-badge";

export type TaskCardProps = {
  className?: string;
  /** A drag handle, shown before the title. */
  handle?: ReactNode;
  onMove: (status: TaskStatus) => void;
  task: Task;
};

/**
 * One task on the board. The title link covers the whole card, so clicking
 * anywhere opens the task; the actions menu and the link to the document the
 * task is assigned to sit above that link.
 */
export function TaskCard({ className, handle, onMove, task }: TaskCardProps) {
  const firstLine = task.description?.split("\n")[0];

  return (
    <div
      className={cn(
        "bg-card hover:border-ring/60 focus-within:border-ring relative flex flex-col gap-2 rounded-lg border p-3 text-sm shadow-xs transition-colors",
        className,
      )}
    >
      <div className="flex items-start gap-2">
        {handle}
        <Link
          className="grow font-medium outline-none after:absolute after:inset-0 after:rounded-lg"
          params={{ projectId: task.projectId }}
          search={{ task: task.id }}
          to="/projects/$projectId/tasks"
        >
          {task.title}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                aria-label={`Actions for ${task.title}`}
                className="relative z-10 -mt-1 -mr-1 shrink-0"
                size="icon-xs"
                variant="ghost"
              >
                <Ellipsis />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Move to</DropdownMenuLabel>
              {TASK_STATUSES.filter((status) => status !== task.status).map(
                (status) => (
                  <DropdownMenuItem
                    key={status}
                    onClick={() => {
                      onMove(status);
                    }}
                  >
                    {STATUS_LABELS[status]}
                  </DropdownMenuItem>
                ),
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {firstLine && (
        <p className="text-muted-foreground line-clamp-1">{firstLine}</p>
      )}
      {(task.priority || task.documentId) && (
        <div className="flex flex-wrap items-center gap-1.5 empty:hidden">
          {task.priority && <PriorityBadge priority={task.priority} />}
          {task.documentId && (
            <DocumentBadge
              className="relative z-10"
              documentId={task.documentId}
              projectId={task.projectId}
            />
          )}
        </div>
      )}
    </div>
  );
}
