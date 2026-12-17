import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { ProjectsLayout } from "@/features/projects";
import { projectsQueryOptions } from "@/features/projects/api";

export type RouterContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  loader: ({ context: { queryClient } }) =>
    queryClient.query({
      ...projectsQueryOptions,
      staleTime: "static",
    }),
});

function RootComponent() {
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(projectsQueryOptions);
  const { projectId } = useParams({ from: "/projects/$projectId" });
  const onChangeProject = (id: string) => {
    navigate({ href: `/projects/${id}` });
  };

  return (
    <ProjectsLayout
      data={data}
      onChangeProject={onChangeProject}
      projectId={projectId}
    />
  );
}
