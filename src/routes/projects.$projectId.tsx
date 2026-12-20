import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { NotFoundError } from "@/api/errors";
import { AppShellSidebarTrigger } from "@/components/layouts/app-shell";
import { HeaderActionsContext } from "@/components/layouts/header-actions-context";
import { Separator } from "@/components/ui/separator";
import { projectQueryOptions, useProject } from "@/features/projects";

export const Route = createFileRoute("/projects/$projectId")({
  component: ProjectLayout,
  loader: async ({ context, params: { projectId } }) => {
    try {
      return await context.queryClient.query({
        ...projectQueryOptions(context, projectId),
        staleTime: "static",
      });
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw notFound();
      }

      throw error;
    }
  },
});

/** The frame of an open project: its header, then the current section. */
function ProjectLayout() {
  const { projectId } = Route.useParams();
  const { data } = useProject(projectId);
  const [actionsElement, setActionsElement] = useState<HTMLElement | null>(
    null,
  );

  return (
    <div className="flex min-h-full grow flex-col">
      <header className="bg-background sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b px-4">
        <div className="flex min-w-0 items-center gap-2">
          <AppShellSidebarTrigger className="shrink-0" />
          <Separator className="mr-2 h-4 self-center!" orientation="vertical" />
          <p className="truncate text-sm">{data.name}</p>
        </div>
        {/* Pages fill this in with HeaderActionsPortal. */}
        <div
          className="flex shrink-0 items-center gap-2"
          ref={setActionsElement}
        />
      </header>
      <HeaderActionsContext value={actionsElement}>
        <Outlet />
      </HeaderActionsContext>
    </div>
  );
}
