import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Trash } from "lucide-react";
import { type ComponentProps, useState } from "react";
import type { Project } from "@/api/contracts";
import { LoadingScreen } from "@/components/loading-screen";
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
import { projectsQueryOptions, useDeleteProject } from "../api";

function DeleteConfirmationDialog({
  onConfirmComplete,
  project,
  projects,
}: {
  onConfirmComplete: () => void;
  project: Project;
  projects: Project[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { isPending, mutate } = useDeleteProject();
  const navigation = useNavigate();

  const handleDelete = () => {
    mutate(project.id, {
      onSuccess: () => {
        setIsOpen(false);
        onConfirmComplete?.();

        const nextProject = projects.find((p) => p.id !== project.id);

        if (nextProject) {
          navigation({ href: `/projects/${nextProject.id}`, replace: true });
        } else {
          navigation({ href: "/", replace: true });
        }
      },
    });
  };

  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
  };

  return (
    <AlertDialog onOpenChange={onOpenChange} open={isOpen}>
      <AlertDialogTrigger
        render={<Button variant="default">Delete Project</Button>}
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
          <AlertDialogFooter>
            <AlertDialogCancel
              render={<Button variant="outline">Cancel</Button>}
            />
            <AlertDialogAction
              render={
                <Button onClick={handleDelete} variant="destructive">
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
          projects={projects}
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
