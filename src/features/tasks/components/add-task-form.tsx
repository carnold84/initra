import { Plus } from "lucide-react";
import { type KeyboardEvent, type SubmitEvent, useState } from "react";
import { createTaskInputSchema, type TaskStatus } from "@/api/contracts";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCreateTask } from "../api";
import { STATUS_LABELS } from "../labels";

export type AddTaskFormProps = {
  /** The document to assign new tasks to, if any. */
  documentId?: string;
  projectId: string;
  status: TaskStatus;
};

/**
 * An "Add task" button that becomes a title field. Enter saves and keeps the
 * field open for the next task; Escape closes it.
 */
export function AddTaskForm({
  documentId,
  projectId,
  status,
}: AddTaskFormProps) {
  const { createTask, error, reset } = useCreateTask(projectId);
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const message = validationError ?? error?.message;

  const close = () => {
    setIsOpen(false);
    setTitle("");
    setValidationError(null);
    reset();
  };

  const handleSubmit = (evt: SubmitEvent<HTMLFormElement>) => {
    evt.preventDefault();

    const result = createTaskInputSchema.safeParse({
      documentId,
      status,
      title,
    });

    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? "Invalid task.");
      return;
    }

    setValidationError(null);
    // Clear at once so the next title can be typed while this one saves.
    setTitle("");
    void createTask(result.data).then((task) => {
      if (!task) {
        setTitle((current) => current || result.data.title);
      }
    });
  };

  const handleKeyDown = (evt: KeyboardEvent<HTMLInputElement>) => {
    if (evt.key === "Escape") {
      close();
    }
  };

  if (!isOpen) {
    return (
      <Button
        className="text-muted-foreground justify-start"
        onClick={() => {
          setIsOpen(true);
        }}
        size="sm"
        variant="ghost"
      >
        <Plus /> Add task
      </Button>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <Field data-invalid={Boolean(message)}>
        <Input
          aria-invalid={Boolean(message)}
          aria-label={`New task in ${STATUS_LABELS[status]}`}
          autoFocus
          onBlur={() => {
            if (!title.trim()) {
              close();
            }
          }}
          onChange={(evt) => {
            setTitle(evt.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Task title"
          value={title}
        />
        <FieldError errors={message ? [{ message }] : undefined} />
      </Field>
    </form>
  );
}
