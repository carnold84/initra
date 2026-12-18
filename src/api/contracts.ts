import { z } from "zod";

export type User = {
  id: string;
  name: string;
};

/** A project as the app sees it, whatever format the backend uses. */
export type Project = {
  createdAt: string;
  description: string | null;
  id: string;
  name: string;
  owner: User;
  updatedAt: string;
};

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
