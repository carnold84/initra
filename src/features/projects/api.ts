import {
  mutationOptions,
  queryOptions,
  useMutation,
} from "@tanstack/react-query";
import type { CreateProjectInput, Project } from "@/api/contracts";
import { api } from "@/lib/api";

export const projectKeys = {
  all: ["projects"] as const,
  detail: (projectId: string) => ["projects", projectId] as const,
};

export const createProjectMutationOptions = mutationOptions({
  mutationFn: (input: CreateProjectInput) => api.createProject(input),
  onSuccess: (project, _variables, _onMutateResult, context) => {
    context.client.setQueryData<Project[]>(projectKeys.all, (projects) =>
      projects ? [...projects, project] : projects,
    );
    void context.client.invalidateQueries({
      exact: true,
      queryKey: projectKeys.all,
    });
  },
});

export const useCreateProject = () => {
  return useMutation(createProjectMutationOptions);
};

/**
 * Deletes a project and removes it from the cached list straight away.
 *
 * The deleted project's own query is left in the cache because the page
 * showing it may still be mounted; callers should navigate away and then
 * remove it with `projectKeys.detail`.
 */
export const deleteProjectMutationOptions = mutationOptions({
  mutationFn: (projectId: string) => api.deleteProject(projectId),
  onSuccess: (_data, projectId, _onMutateResult, context) => {
    context.client.setQueryData<Project[]>(projectKeys.all, (projects) =>
      projects?.filter((p) => p.id !== projectId),
    );
    void context.client.invalidateQueries({
      exact: true,
      queryKey: projectKeys.all,
    });
  },
});

export const useDeleteProject = () => {
  return useMutation(deleteProjectMutationOptions);
};

export const projectsQueryOptions = queryOptions({
  queryFn: () => api.getProjects(),
  queryKey: projectKeys.all,
});

export const projectQueryOptions = (projectId: string) => {
  return queryOptions({
    queryFn: () => api.getProject(projectId),
    queryKey: projectKeys.detail(projectId),
  });
};
