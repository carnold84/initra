import { createFileRoute } from "@tanstack/react-router";
import { SquareKanban } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export const Route = createFileRoute("/projects/$projectId/tasks")({
  component: TasksComponent,
  staticData: { crumb: "Tasks" },
});

function TasksComponent() {
  return (
    <div className="flex grow flex-col gap-4 p-4">
      <h1 className="text-lg font-semibold">Tasks</h1>
      <Empty className="grow">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SquareKanban />
          </EmptyMedia>
          <EmptyTitle>No tasks yet</EmptyTitle>
          <EmptyDescription>
            Tasks for this project will appear here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
