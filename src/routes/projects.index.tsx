import { createFileRoute, redirect } from "@tanstack/react-router";
import { SidebarTrigger } from "@/components/ui/sidebar/sidebar";
import { ProjectsEmptyState, projectsQueryOptions } from "@/features/projects";

export const Route = createFileRoute("/projects/")({
  component: ProjectsIndexComponent,
  loader: async ({ context }) => {
    const [firstProject] = await context.queryClient.query({
      ...projectsQueryOptions(context),
      staleTime: "static",
    });

    if (firstProject) {
      throw redirect({
        params: { projectId: firstProject.id },
        replace: true,
        to: "/projects/$projectId",
      });
    }
  },
});

function ProjectsIndexComponent() {
  return (
    <div className="flex size-full grow flex-col">
      <header className="flex h-16 shrink-0 items-center border-b px-4">
        <SidebarTrigger className="-ml-1" />
      </header>
      <div className="flex grow items-center justify-center p-4">
        <ProjectsEmptyState />
      </div>
    </div>
  );
}
