import { redirect, useNavigate } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import type { ComponentProps, SubmitEvent } from "react";
import type { CreateProjectInput, Project } from "@/api/contracts";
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
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useCreateProject } from "../api";

export function CreateProjectDialog({
  renderTrigger,
}: {
  renderTrigger: ComponentProps<typeof DialogTrigger>["render"];
}) {
  const { error, isPending, isError, mutate } = useCreateProject();
  const navigation = useNavigate();

  const handleSubmit = (evt: SubmitEvent<HTMLFormElement>) => {
    evt.preventDefault();

    const data = new FormData(evt.currentTarget);
    const input: CreateProjectInput = {
      description: data.get("description") as string | null,
      name: data.get("name") as string,
    };

    mutate(input, {
      onSuccess: (project: Project) => {
        navigation({ href: `/projects/${project.id}`, replace: true });
      },
    });
  };

  return (
    <Dialog>
      <DialogTrigger render={renderTrigger} />
      <DialogContent className="sm:max-w-sm">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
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
                <CheckCircle2 />
                <AlertTitle>{error.message}</AlertTitle>
              </Alert>
            )}
            <Field>
              <Label htmlFor="name">Name</Label>
              <Input
                disabled={isPending}
                id="name"
                name="name"
                placeholder="Name for project"
                required={true}
              />
            </Field>
            <Field>
              <Label htmlFor="description">Description</Label>
              <Input
                disabled={isPending}
                id="description"
                name="description"
                placeholder="A brief description of what the project is, who it's for etc"
              />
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
