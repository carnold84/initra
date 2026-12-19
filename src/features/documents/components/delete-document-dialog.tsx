import { CircleAlert, Trash } from "lucide-react";
import type { ProjectDocumentSummary } from "@/api/contracts";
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
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAssignedTaskCount, useDeleteDocument } from "../api";
import { DOCUMENT_TYPE_INFO, documentTitle } from "../types";

export type DeleteDocumentDialogProps = {
  document: ProjectDocumentSummary;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

/** What to tell the user about the tasks assigned to a deleted document. */
const tasksNotice = (count: number) =>
  count === 1
    ? "Its 1 task will be kept, but no longer assigned to it."
    : `Its ${count} tasks will be kept, but no longer assigned to it.`;

/** Asks for confirmation, then deletes a document. */
export function DeleteDocumentDialog({
  document,
  isOpen,
  onOpenChange,
}: DeleteDocumentDialogProps) {
  const { deleteDocument, error, isPending, reset } = useDeleteDocument(
    document.projectId,
  );

  const { data: taskCount, isError: isCountUnknown } = useAssignedTaskCount(
    document,
    { enabled: isOpen },
  );

  const handleOpenChange = (open: boolean) => {
    if (isPending) {
      return;
    }

    if (!open) {
      reset();
    }

    onOpenChange(open);
  };

  return (
    <AlertDialog onOpenChange={handleOpenChange} open={isOpen}>
      <AlertDialogPortal>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
              <Trash />
            </AlertDialogMedia>
            <AlertDialogTitle>
              Delete {documentTitle(document)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this{" "}
              {DOCUMENT_TYPE_INFO[document.type].noun}? This action cannot be
              undone.
              {Boolean(taskCount) && ` ${tasksNotice(taskCount ?? 0)}`}
              {isCountUnknown &&
                taskCount === undefined &&
                " Any tasks assigned to it will be kept, but no longer assigned to it."}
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
                  onClick={() => {
                    void deleteDocument(document.id, {
                      onSaved: () => onOpenChange(false),
                    });
                  }}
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
