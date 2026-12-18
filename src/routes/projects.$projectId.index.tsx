import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/projects/$projectId/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      params,
      replace: true,
      to: "/projects/$projectId/tasks",
    });
  },
});
