import { CircleAlert } from "lucide-react";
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

export type LeaveUnsavedDialogProps = {
  isOpen: boolean;
  onLeave: () => void;
  onStay: () => void;
};

/** Warns that leaving the page loses changes that could not be saved. */
export function LeaveUnsavedDialog({
  isOpen,
  onLeave,
  onStay,
}: LeaveUnsavedDialogProps) {
  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) {
          onStay();
        }
      }}
      open={isOpen}
    >
      <AlertDialogPortal>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
              <CircleAlert />
            </AlertDialogMedia>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>
              Your latest changes couldn't be saved. If you leave now, they will
              be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              render={<Button variant="outline">Stay</Button>}
            />
            <AlertDialogAction
              render={
                <Button onClick={onLeave} variant="destructive">
                  Leave
                </Button>
              }
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialog>
  );
}
