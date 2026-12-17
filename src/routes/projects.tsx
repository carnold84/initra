import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { ProjectsLayout } from "@/features/projects";
import { projectsQueryOptions } from "@/features/projects/api";

export const Route = createFileRoute("/projects")({
  component: ProjectsComponent,
  loader: ({ context: { queryClient } }) =>
    queryClient.query({
      ...projectsQueryOptions,
      staleTime: "static",
    }),
});

function ProjectsComponent() {
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(projectsQueryOptions);
  const { projectId } = useParams({ strict: false });
  const onChangeProject = (id: string) => {
    void navigate({ params: { projectId: id }, to: "/projects/$projectId" });
  };

  return (
    <ProjectsLayout
      data={data}
      onChangeProject={onChangeProject}
      projectId={projectId}
    />
  );
}
