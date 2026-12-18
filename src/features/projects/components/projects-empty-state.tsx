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
import { CreateProjectDialog } from "./create-project-dialog";

/** Shown when there are no projects, with a button to create the first one. */
export function ProjectsEmptyState() {
  return (
    <Card className="max-w-sm">
      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderCode />
            </EmptyMedia>
            <EmptyTitle>No Projects Yet</EmptyTitle>
            <EmptyDescription>
              You haven&apos;t created any projects yet. Get started by creating
              your first project.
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
  );
}
