import { CircleAlert } from "lucide-react";
import { type ComponentProps, type SubmitEvent, useState } from "react";
import { createProjectInputSchema } from "@/api/contracts";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useCreateProject } from "../api";

type FieldErrors = Partial<
  Record<"description" | "name", { message: string }[]>
>;

export type CreateProjectDialogProps = {
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  renderTrigger?: ComponentProps<typeof DialogTrigger>["render"];
};

const readFormString = (data: FormData, key: string): string | null => {
  const value = data.get(key);
  return typeof value === "string" ? value : null;
};

export function CreateProjectDialog({
  onOpenChange,
  open,
  renderTrigger,
}: CreateProjectDialogProps) {
  const { createProject, error, isPending, reset } = useCreateProject();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // Used when the parent does not control `open`, so the dialog can still
  // close itself after saving.
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = open ?? uncontrolledOpen;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
      setFieldErrors({});
    }

    setUncontrolledOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  const handleSubmit = (evt: SubmitEvent<HTMLFormElement>) => {
    evt.preventDefault();

    const data = new FormData(evt.currentTarget);
    const result = createProjectInputSchema.safeParse({
      description: readFormString(data, "description"),
      name: readFormString(data, "name") ?? "",
    });

    if (!result.success) {
      const errors: FieldErrors = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0];

        if (field === "name" || field === "description") {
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
    void createProject(result.data, {
      onSaved: () => handleOpenChange(false),
    });
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={isOpen}>
      {renderTrigger && <DialogTrigger render={renderTrigger} />}
      <DialogContent className="sm:max-w-sm">
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit}
        >
          <DialogHeader>
            <DialogTitle>Create Project</DialogTitle>
            <DialogDescription>
              Create a new project to help you organize your work and keep track
              of what you're working on.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            {error && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>{error.message}</AlertTitle>
              </Alert>
            )}
            <Field data-invalid={Boolean(fieldErrors.name)}>
              <Label htmlFor="name">Name</Label>
              <Input
                aria-invalid={Boolean(fieldErrors.name)}
                disabled={isPending}
                id="name"
                name="name"
                placeholder="Name for project"
                required={true}
              />
              <FieldError errors={fieldErrors.name} />
            </Field>
            <Field data-invalid={Boolean(fieldErrors.description)}>
              <Label htmlFor="description">Description</Label>
              <Input
                aria-invalid={Boolean(fieldErrors.description)}
                disabled={isPending}
                id="description"
                name="description"
                placeholder="A brief description of what the project is, who it's for etc"
              />
              <FieldError errors={fieldErrors.description} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancel</Button>} />
            <Button disabled={isPending} type="submit">
              {isPending && <Spinner />} Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
