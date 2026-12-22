import { createFileRoute, Outlet, useParams } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { DOCUMENT_TYPES } from "@/api/contracts";
import { AppShell } from "@/components/layouts/app-shell";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DocumentNav } from "@/features/documents";
import {
  ProjectNav,
  ProjectSettingsDialog,
  ProjectSwitcher,
  projectsQueryOptions,
} from "@/features/projects";

export const Route = createFileRoute("/projects")({
  component: ProjectsComponent,
  loader: ({ context }) =>
    context.queryClient.query({
      ...projectsQueryOptions(context),
      staleTime: "static",
    }),
});

function ProjectsComponent() {
  const { projectId } = useParams({ strict: false });

  return (
    <AppShell
      footerActions={
        projectId && (
          <ProjectSettingsDialog
            projectId={projectId}
            renderTrigger={
              <Button size="icon" variant="outline">
                <Settings className="size-4" />
                <span className="sr-only">Open project settings</span>
              </Button>
            }
          />
        )
      }
      header={<ProjectSwitcher activeProjectId={projectId} />}
      nav={
        projectId && (
          <>
            {DOCUMENT_TYPES.map((type) => (
              <DocumentNav key={type} projectId={projectId} type={type} />
            ))}
            <Separator className="my-2" />
            <ProjectNav projectId={projectId} />
          </>
        )
      }
    >
      <Outlet />
    </AppShell>
  );
}
