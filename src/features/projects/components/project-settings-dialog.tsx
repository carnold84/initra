import { CircleAlert, Trash } from "lucide-react";
import { type ComponentProps, useState } from "react";
import type { Project } from "@/api/contracts";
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
import { useDeleteProject, useProjects } from "../api";

function DeleteConfirmationDialog({
  onConfirmComplete,
  project,
}: {
  onConfirmComplete: () => void;
  project: Project;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { deleteProject, error, isPending, reset } = useDeleteProject();

  const handleDelete = () => {
    void deleteProject(project.id, {
      onSaved: () => {
        setIsOpen(false);
        onConfirmComplete();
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
          {error && (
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
  const { data: projects } = useProjects();
  const project = projects.find((p) => p.id === projectId);

  // The project disappears from the list while the dialog closes after a
  // delete; render nothing rather than an error for that moment.
  if (!project) {
    return null;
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
  // Used when the parent does not control `open`, so the dialog can still
  // close itself after a delete.
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    setUncontrolledOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={open ?? uncontrolledOpen}>
      {renderTrigger && <DialogTrigger render={renderTrigger} />}
      <DialogPortal>
        <DialogContent className="sm:max-w-sm" showCloseButton={true}>
          <ProjectSettings
            onOpenChange={handleOpenChange}
            projectId={projectId}
          />
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
