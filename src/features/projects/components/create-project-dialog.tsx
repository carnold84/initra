import type { ComponentProps, SubmitEvent } from "react";
import type { CreateProjectInput } from "@/api/contracts";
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
  const { isPending, isSuccess, isError, mutate } = useCreateProject();
  console.log(isPending, isSuccess, isError);

  const handleSubmit = (evt: SubmitEvent<HTMLFormElement>) => {
    console.log("handleSubmit");
    evt.preventDefault();

    const data = new FormData(evt.currentTarget);
    console.log("data", data);
    const input: CreateProjectInput = {
      name: data.get("name") as string,
      description: data.get("description") as string | null,
    };

    mutate(input, {
      onSuccess: () => {
        console.log("Project created successfully!");
      },
      onError: (error) => {
        console.error("Error creating project:", error);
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
