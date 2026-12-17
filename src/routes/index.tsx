import { createFileRoute, redirect } from "@tanstack/react-router";
import { FolderCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { projectsQueryOptions } from "@/features/projects/api";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";

export const Route = createFileRoute("/")({
  component: IndexComponent,
  loader: ({ context: { queryClient } }) => {
    return queryClient
      .query({
        ...projectsQueryOptions,
        staleTime: "static",
      })
      .then((data) => {
        const [firstProject] = data;

        if (firstProject) {
          throw redirect({
            params: { projectId: firstProject.id },
            replace: true,
            to: "/projects/$projectId",
          });
        }
      });
  },
});

function IndexComponent() {
  return (
    <main className="flex size-full grow items-center justify-center">
      <Card className="max-w-sm">
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderCode />
              </EmptyMedia>
              <EmptyTitle>No Projects Yet</EmptyTitle>
              <EmptyDescription>
                You haven&apos;t created any projects yet. Get started by
                creating your first project.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center gap-2">
              <CreateProjectDialog
                renderTrigger={<Button>Create Project</Button>}
              />
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    </main>
  );
}
