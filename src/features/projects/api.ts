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
});

export const useCreateProject = () => {
  return useMutation(createProjectMutationOptions);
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
