import { z } from "zod";
import { baseSchema } from "./utils";

const projectSchema = baseSchema.extend({
  description: z.string().optional().nullable(),
  name: z.string(),
});

export type Project = z.infer<typeof projectSchema>;

export type CreateProjectInput = {
  description?: string | null;
  name: string;
};

export type UpdateProjectInput = {
  description?: string | null;
  name?: string;
};

export type Api = {
  createProject(input: CreateProjectInput): Promise<Project>;
  deleteProject(projectId: string): Promise<Project>;
  getProject(projectId: string): Promise<Project>;
  getProjects(): Promise<Project[]>;
  updateProject(projectId: string, input: UpdateProjectInput): Promise<Project>;
};
