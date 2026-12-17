import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CircleAlert, Trash } from "lucide-react";
import { type ComponentProps, useState } from "react";
import type { Project } from "@/api/contracts";
import { LoadingScreen } from "@/components/loading-screen";
import { Alert, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { projectKeys, projectsQueryOptions, useDeleteProject } from "../api";

function DeleteConfirmationDialog({
  onConfirmComplete,
  project,
}: {
  onConfirmComplete: () => void;
  project: Project;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { error, isError, isPending, mutate, reset } = useDeleteProject();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleDelete = () => {
    mutate(project.id, {
      onSuccess: async () => {
        setIsOpen(false);
        onConfirmComplete();

        // The mutation has already removed the project from the cached list.
        const [nextProject] =
          queryClient.getQueryData(projectsQueryOptions.queryKey) ?? [];

        await (nextProject
          ? navigate({
              params: { projectId: nextProject.id },
              replace: true,
              to: "/projects/$projectId",
            })
          : navigate({ replace: true, to: "/" }));

        // Only drop the deleted project's query once its page is gone.
        queryClient.removeQueries({
          exact: true,
          queryKey: projectKeys.detail(project.id),
        });
      },
    });
  };

  const onOpenChange = (open: boolean) => {
    if (isPending) {
      return;
    }

    if (!open) {
      reset();
    }

    setIsOpen(open);
  };

  return (
    <AlertDialog onOpenChange={onOpenChange} open={isOpen}>
      <AlertDialogTrigger
        render={<Button variant="destructive">Delete Project</Button>}
      />
      <AlertDialogPortal>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
              <Trash />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete {project.name}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this project? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {isError && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>{error.message}</AlertTitle>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel
              render={
                <Button disabled={isPending} variant="outline">
                  Cancel
                </Button>
              }
            />
            <AlertDialogAction
              render={
                <Button
                  disabled={isPending}
                  onClick={handleDelete}
                  variant="destructive"
                >
                  {isPending && <Spinner />} Yes, delete it
                </Button>
              }
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialog>
  );
}

const ProjectSettings = ({
  onOpenChange,
  projectId,
}: {
  onOpenChange?: (open: boolean) => void;
  projectId: string;
}) => {
  const {
    data: projects,
    isError: isProjectsError,
    isPending: isProjectsPending,
  } = useQuery(projectsQueryOptions);
  const project = projects?.find((p) => p.id === projectId) || null;

  if (isProjectsPending) {
    return <LoadingScreen />;
  }

  if (isProjectsError || !project) {
    return <div>Could not load project.</div>;
  }

  const handleConfirmComplete = () => {
    onOpenChange?.(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Settings</DialogTitle>
        <DialogDescription>Settings for "{project.name}".</DialogDescription>
      </DialogHeader>
      <div>
        <DeleteConfirmationDialog
          onConfirmComplete={handleConfirmComplete}
          project={project}
        />
      </div>
    </div>
  );
};

export type ProjectSettingsProps = {
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  projectId: string;
  renderTrigger?: ComponentProps<typeof DialogTrigger>["render"];
};

export function ProjectSettingsDialog({
  onOpenChange,
  open,
  projectId,
  renderTrigger,
}: ProjectSettingsProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      {renderTrigger && <DialogTrigger render={renderTrigger} />}
      <DialogPortal>
        <DialogContent className="sm:max-w-sm" showCloseButton={true}>
          <ProjectSettings onOpenChange={onOpenChange} projectId={projectId} />
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
