import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { Api, CreateProjectInput, Project } from "@/api/contracts";
import { useApi } from "@/lib/use-api";

/** What the projects queries need. The router context has this shape. */
export type ProjectsDeps = {
  api: Api;
  queryClient: QueryClient;
};

export const projectKeys = {
  all: ["projects"] as const,
  detail: (projectId: string) => ["projects", projectId] as const,
};

export const projectsQueryOptions = ({ api }: ProjectsDeps) =>
  queryOptions({
    queryFn: () => api.getProjects(),
    queryKey: projectKeys.all,
  });

/**
 * Options for one project. The query is seeded from the cached project list,
 * so opening a project that is already listed needs no extra request.
 */
export const projectQueryOptions = (
  { api, queryClient }: ProjectsDeps,
  projectId: string,
) =>
  queryOptions({
    initialData: () =>
      queryClient
        .getQueryData<Project[]>(projectKeys.all)
        ?.find((project) => project.id === projectId),
    initialDataUpdatedAt: () =>
      queryClient.getQueryState(projectKeys.all)?.dataUpdatedAt,
    queryFn: () => api.getProject(projectId),
    queryKey: projectKeys.detail(projectId),
  });

const useProjectsDeps = (): ProjectsDeps => ({
  api: useApi(),
  queryClient: useQueryClient(),
});

export const useProjects = () =>
  useSuspenseQuery(projectsQueryOptions(useProjectsDeps()));

export const useProject = (projectId: string) =>
  useSuspenseQuery(projectQueryOptions(useProjectsDeps(), projectId));

type FlowOptions = {
  /** Called as soon as the change is saved, before navigating. */
  onSaved?: () => void;
};

/**
 * Creates a project, adds it to the cached list and opens it.
 *
 * `createProject` resolves to the new project, or `null` if saving failed;
 * the failure is then available as `error`.
 */
export const useCreateProject = () => {
  const { api, queryClient } = useProjectsDeps();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: (input: CreateProjectInput) => api.createProject(input),
  });

  const createProject = async (
    input: CreateProjectInput,
    { onSaved }: FlowOptions = {},
  ): Promise<Project | null> => {
    let project: Project;

    try {
      project = await mutation.mutateAsync(input);
    } catch {
      return null;
    }

    onSaved?.();
    queryClient.setQueryData<Project[]>(projectKeys.all, (projects) =>
      projects ? [...projects, project] : projects,
    );
    void queryClient.invalidateQueries({
      exact: true,
      queryKey: projectKeys.all,
    });
    await navigate({
      params: { projectId: project.id },
      replace: true,
      to: "/projects/$projectId",
    });

    return project;
  };

  return {
    createProject,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
};

/**
 * Deletes a project, then opens the next project, or the projects index if
 * none are left.
 *
 * The order matters: the cached list is updated before navigating so the
 * index route never redirects back to the deleted project, and the deleted
 * project's own queries, including nested ones such as its tasks, are
 * removed only after its page is gone.
 *
 * `deleteProject` resolves to `true` on success, or `false` if deleting
 * failed; the failure is then available as `error`.
 */
export const useDeleteProject = () => {
  const { api, queryClient } = useProjectsDeps();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: (projectId: string) => api.deleteProject(projectId),
  });

  const deleteProject = async (
    projectId: string,
    { onSaved }: FlowOptions = {},
  ): Promise<boolean> => {
    try {
      await mutation.mutateAsync(projectId);
    } catch {
      return false;
    }

    onSaved?.();
    const remaining = (
      queryClient.getQueryData<Project[]>(projectKeys.all) ?? []
    ).filter((project) => project.id !== projectId);
    queryClient.setQueryData<Project[]>(projectKeys.all, remaining);
    void queryClient.invalidateQueries({
      exact: true,
      queryKey: projectKeys.all,
    });

    const [nextProject] = remaining;
    // Unsaved changes in a deleted project are not worth a warning.
    await (nextProject
      ? navigate({
          ignoreBlocker: true,
          params: { projectId: nextProject.id },
          replace: true,
          to: "/projects/$projectId",
        })
      : navigate({ ignoreBlocker: true, replace: true, to: "/projects" }));

    // Not exact: this also drops queries nested under the project's key,
    // such as its tasks.
    queryClient.removeQueries({ queryKey: projectKeys.detail(projectId) });

    return true;
  };

  return {
    deleteProject,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
};
