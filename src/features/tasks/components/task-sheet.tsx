import { CircleAlert, Trash } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import {
  TASK_PRIORITIES,
  type Task,
  type TaskPriority,
  updateTaskInputSchema,
} from "@/api/contracts";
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
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteTask, useUpdateTask } from "../api";
import { PRIORITY_LABELS, STATUS_LABELS } from "../labels";
import { DocumentField } from "./document-field";

const NO_PRIORITY = "none";
type PriorityValue = TaskPriority | typeof NO_PRIORITY;

const priorityItems: { label: string; value: PriorityValue }[] = [
  { label: "None", value: NO_PRIORITY },
  ...TASK_PRIORITIES.map((value) => ({ label: PRIORITY_LABELS[value], value })),
];

type FieldErrors = Partial<
  Record<"description" | "priority" | "title", { message: string }[]>
>;

function DeleteTaskDialog({
  onDeleted,
  task,
}: {
  onDeleted: () => void;
  task: Task;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { deleteTask, error, isPending, reset } = useDeleteTask(task.projectId);

  const handleDelete = () => {
    void deleteTask(task.id, {
      onSaved: () => {
        setIsOpen(false);
        onDeleted();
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
        render={<Button variant="destructive">Delete Task</Button>}
      />
      <AlertDialogPortal>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
              <Trash />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete {task.title}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this task? This action cannot be
              undone.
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

export type TaskSheetProps = {
  onClose: () => void;
  task: Task;
};

/** A side panel to edit a task's details or delete it. */
export function TaskSheet({ onClose, task }: TaskSheetProps) {
  const { error, isPending, reset, updateTask } = useUpdateTask(task.projectId);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [priority, setPriority] = useState<PriorityValue>(
    task.priority ?? NO_PRIORITY,
  );

  const [documentId, setDocumentId] = useState(task.documentId);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      reset();
      onClose();
    }
  };

  const handleSubmit = (evt: SubmitEvent<HTMLFormElement>) => {
    evt.preventDefault();

    const data = new FormData(evt.currentTarget);
    const result = updateTaskInputSchema.safeParse({
      description: data.get("description"),
      // Sent only when changed, so other edits save even if the document it
      // was assigned to has since been deleted.
      ...(documentId !== task.documentId && { documentId }),
      priority: priority === NO_PRIORITY ? null : priority,
      title: data.get("title") ?? "",
    });

    if (!result.success) {
      const errors: FieldErrors = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0];

        if (
          field === "title" ||
          field === "description" ||
          field === "priority"
        ) {
          errors[field] = [
            ...(errors[field] ?? []),
            { message: issue.message },
          ];
        }
      }

      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    void updateTask(task.id, result.data, { onSaved: onClose });
  };

  return (
    <Sheet onOpenChange={handleOpenChange} open={true}>
      <SheetContent>
        <form
          className="flex grow flex-col gap-4"
          noValidate
          onSubmit={handleSubmit}
        >
          <SheetHeader>
            <SheetTitle>Task details</SheetTitle>
            <SheetDescription>In {STATUS_LABELS[task.status]}</SheetDescription>
          </SheetHeader>
          <FieldGroup className="px-4">
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>{error.message}</AlertTitle>
              </Alert>
            )}
            <Field data-invalid={Boolean(fieldErrors.title)}>
              <Label htmlFor="task-title">Title</Label>
              <Input
                aria-invalid={Boolean(fieldErrors.title)}
                defaultValue={task.title}
                disabled={isPending}
                id="task-title"
                name="title"
                required={true}
              />
              <FieldError errors={fieldErrors.title} />
            </Field>
            <Field data-invalid={Boolean(fieldErrors.description)}>
              <Label htmlFor="task-description">Description</Label>
              <Textarea
                defaultValue={task.description ?? ""}
                disabled={isPending}
                id="task-description"
                name="description"
                rows={6}
              />
              <FieldError errors={fieldErrors.description} />
            </Field>
            <Field>
              <Label id="task-priority-label">Priority</Label>
              <Select
                disabled={isPending}
                items={priorityItems}
                onValueChange={(value) => {
                  if (value) {
                    setPriority(value);
                  }
                }}
                value={priority}
              >
                <SelectTrigger
                  aria-labelledby="task-priority-label"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorityItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <DocumentField
              disabled={isPending}
              onChange={setDocumentId}
              projectId={task.projectId}
              value={documentId}
            />
          </FieldGroup>
          <SheetFooter className="mt-auto flex-row justify-between">
            <DeleteTaskDialog onDeleted={onClose} task={task} />
            <Button disabled={isPending} type="submit">
              {isPending && <Spinner />} Save
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
