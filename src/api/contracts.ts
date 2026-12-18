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
/** Optional free text: trimmed, with blank or missing stored as `null`. */
const optionalTextSchema = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);

export const createProjectInputSchema = z.object({
  description: optionalTextSchema,
  name: z.string().trim().min(1, "Name is required."),
});

/**
 * Input accepted when updating a project. Omitted fields keep their current
 * value; `description: null` or `""` clears the description.
 */
export const updateProjectInputSchema = createProjectInputSchema.partial();

export type CreateProjectInput = z.input<typeof createProjectInputSchema>;
export type UpdateProjectInput = z.input<typeof updateProjectInputSchema>;

/** The board's columns, in the order they are shown. */
export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const taskStatusSchema = z.enum(TASK_STATUSES);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

/** A task on a project's board. */
export type Task = {
  createdAt: string;
  description: string | null;
  id: string;
  priority: TaskPriority | null;
  /** Order within the task's status column only; smaller comes first. */
  position: number;
  projectId: string;
  status: TaskStatus;
  title: string;
  updatedAt: string;
};

/**
 * Input accepted when creating a task. Titles are trimmed and must not be
 * blank. Status defaults to `"todo"`; a missing priority is stored as `null`.
 */
export const createTaskInputSchema = z.object({
  description: optionalTextSchema,
  priority: taskPrioritySchema.nullish().transform((value) => value ?? null),
  status: taskStatusSchema.default("todo"),
  title: z.string().trim().min(1, "Title is required."),
});

/**
 * Input accepted when updating a task. Omitted fields keep their current
 * value. A task changes column only through `moveTask`, so status is not here.
 */
export const updateTaskInputSchema = createTaskInputSchema
  .pick({ description: true, priority: true, title: true })
  .partial();

/**
 * Where to move a task: into `status`, just before `beforeTaskId`, or at the
 * end of that column when `beforeTaskId` is null or omitted.
 */
export const moveTaskInputSchema = z.object({
  beforeTaskId: z.string().nullish(),
  status: taskStatusSchema,
});

export type CreateTaskInput = z.input<typeof createTaskInputSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskInputSchema>;
export type MoveTaskInput = z.input<typeof moveTaskInputSchema>;

export type Api = {
  createProject(input: CreateProjectInput): Promise<Project>;
  /** Creates a task at the end of its status column. */
  createTask(projectId: string, input: CreateTaskInput): Promise<Task>;
  /** Deletes the project and all of its tasks. */
  deleteProject(projectId: string): Promise<Project>;
  deleteTask(taskId: string): Promise<Task>;
  getProject(projectId: string): Promise<Project>;
  getProjects(): Promise<Project[]>;
  /** A project's tasks, ordered by status (as in `TASK_STATUSES`), then position. */
  getTasks(projectId: string): Promise<Task[]>;
  /**
   * Moves a task and resolves to all of its project's tasks, in `getTasks`
   * order, since a move also renumbers the tasks around it.
   */
  moveTask(taskId: string, input: MoveTaskInput): Promise<Task[]>;
  updateProject(projectId: string, input: UpdateProjectInput): Promise<Project>;
  updateTask(taskId: string, input: UpdateTaskInput): Promise<Task>;
};
