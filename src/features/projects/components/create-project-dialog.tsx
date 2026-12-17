import { useNavigate } from "@tanstack/react-router";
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
  const { error, isPending, isError, mutate, reset } = useCreateProject();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const navigate = useNavigate();

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      reset();
      setFieldErrors({});
    }

    onOpenChange?.(isOpen);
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
    mutate(result.data, {
      onSuccess: (project) => {
        handleOpenChange(false);
        void navigate({
          params: { projectId: project.id },
          replace: true,
          to: "/projects/$projectId",
        });
      },
    });
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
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
            {isError && (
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
