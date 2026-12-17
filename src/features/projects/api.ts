import {
  mutationOptions,
  queryOptions,
  useMutation,
} from "@tanstack/react-query";
import type { CreateProjectInput, Project } from "@/api/contracts";
import { api } from "@/lib/api";

export async function createProject(
  data: CreateProjectInput,
): Promise<Project> {
  return await api.createProject(data);
}

export const createProjectMutationOptions = mutationOptions({
  mutationFn: createProject,
  onSuccess: (_data, _variables, _onMutateResult, context) => {
    void context.client.invalidateQueries();
  },
});

export const useCreateProject = () => {
  return useMutation(createProjectMutationOptions);
};

export async function deleteProject(projectId: string): Promise<Project> {
  return await api.deleteProject(projectId);
}

export const deleteProjectMutationOptions = mutationOptions({
  mutationFn: deleteProject,
  onSuccess: (_data, _variables, _onMutateResult, context) => {
    void context.client.invalidateQueries();
  },
});

export const useDeleteProject = () => {
  return useMutation(deleteProjectMutationOptions);
};

export async function getProjects(): Promise<Project[]> {
  return await api.getProjects();
}

export const projectsQueryOptions = queryOptions({
  queryKey: ["projects"],
  queryFn: () => getProjects(),
});

export async function getProject(projectId: string): Promise<Project> {
  return await api.getProject(projectId);
}

export const projectQueryOptions = (projectId: string) => {
  return queryOptions({
    queryKey: ["project", projectId],
    queryFn: () => getProject(projectId),
  });
};
