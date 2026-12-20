import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  TaskBoard,
  TaskSheet,
  tasksQueryOptions,
  useTasks,
} from "@/features/tasks";

export const Route = createFileRoute("/projects/$projectId/tasks")({
  component: TasksComponent,
  loader: ({ context, params: { projectId } }) =>
    context.queryClient.query({
      ...tasksQueryOptions(context, projectId),
      staleTime: "static",
    }),
  staticData: { crumbs: ["Tasks"] },
  // The open task lives in the URL, so it can be linked to and Back closes it.
  validateSearch: z.object({ task: z.string().optional() }),
});

function TasksComponent() {
  const { projectId } = Route.useParams();
  const { task: taskId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: tasks } = useTasks(projectId);
  const openTask = tasks.find((task) => task.id === taskId);

  return (
    <div className="flex grow flex-col gap-4 p-4">
      <h1 className="text-lg font-semibold">Tasks</h1>
      <TaskBoard projectId={projectId} />
      {openTask && (
        <TaskSheet
          key={openTask.id}
          onClose={() => {
            void navigate({ search: {} });
          }}
          task={openTask}
        />
      )}
    </div>
  );
}
