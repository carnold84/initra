import { z } from "zod";
import { baseSchema } from "./utils";

export const projectSchema = baseSchema.extend({
  description: z.string().optional().nullable(),
  name: z.string(),
});

export type Project = z.infer<typeof projectSchema>;

/**
 * Input accepted when creating a project. Names are trimmed and must not be
 * blank; a blank or missing description is stored as `null`.
 */
export const createProjectInputSchema = z.object({
  description: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value || null),
  name: z.string().trim().min(1, "Name is required."),
});

/**
 * Input accepted when updating a project. Omitted fields keep their current
 * value; `description: null` or `""` clears the description.
 */
export const updateProjectInputSchema = createProjectInputSchema.partial();

export type CreateProjectInput = z.input<typeof createProjectInputSchema>;
export type UpdateProjectInput = z.input<typeof updateProjectInputSchema>;

export type Api = {
  createProject(input: CreateProjectInput): Promise<Project>;
  deleteProject(projectId: string): Promise<Project>;
  getProject(projectId: string): Promise<Project>;
  getProjects(): Promise<Project[]>;
  updateProject(projectId: string, input: UpdateProjectInput): Promise<Project>;
};
