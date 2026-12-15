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
  const response = await api.createProject(data);

  if (!response) {
    throw new Error("Failed to create project.");
  }

  return response;
}

export const createProjectMutationOptions = mutationOptions({
  mutationFn: createProject,
});

export const useCreateProject = () => {
  return useMutation(createProjectMutationOptions);
};

export async function getProjects(): Promise<Project[]> {
  const response = await api.getProjects();

  if (!response) {
    throw new Error("Failed to fetch projects.");
  }

  return response;
}

export const projectsQueryOptions = queryOptions({
  queryKey: ["projects"],
  queryFn: () => getProjects(),
});
