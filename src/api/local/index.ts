import type {
  Api,
  CreateProjectInput,
  Project,
  UpdateProjectInput,
} from "../contracts";
import { TIME_OUT_MS } from "./constants";
import { initDB } from "./db";

const db = initDB();

export const createLocalApi = (): Api => {
  return {
    createProject: ({
      description,
      name,
    }: CreateProjectInput): Promise<Project> => {
      return new Promise((resolve, reject) => {
        if (db.error) {
          reject(db.error);
          return;
        }

        const createdProject: Project = {
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          description,
          name,
          owner: {
            id: crypto.randomUUID(),
            name: "John Doe",
          },
          updated_at: new Date().toISOString(),
        };

        db.data.projects.push(createdProject);
        db.update();

        setTimeout(() => {
          resolve(createdProject);
        }, TIME_OUT_MS);
      });
    },
    deleteProject: (projectId: string): Promise<Project> => {
      return new Promise((resolve, reject) => {
        if (db.error) {
          reject(db.error);
          return;
        }

        const deletedProject = db.data.projects.find(
          (p: Project) => p.id === projectId,
        );

        if (!deletedProject) {
          reject(new Error("Project not found."));
          return;
        }

        db.data.projects = db.data.projects.filter(
          (p: Project) => p.id !== projectId,
        );
        db.update();
        setTimeout(() => {
          resolve(deletedProject);
        }, TIME_OUT_MS);
      });
    },
    getProject: (projectId: string): Promise<Project> => {
      return new Promise((resolve, reject) => {
        if (db.error) {
          reject(db.error);
        }

        const project = db.data.projects.find(
          (p: Project) => p.id === projectId,
        );

        if (!project) {
          reject(new Error("Project not found."));
          return;
        }

        setTimeout(() => {
          resolve(project);
        }, TIME_OUT_MS);
      });
    },
    getProjects: (): Promise<Project[]> => {
      return new Promise((resolve, reject) => {
        if (db.error) {
          reject(db.error);
        }

        setTimeout(() => {
          resolve(db.data.projects);
        }, TIME_OUT_MS);
      });
    },
    updateProject: (
      projectId: string,
      { description, name }: UpdateProjectInput,
    ): Promise<Project> => {
      return new Promise((resolve, reject) => {
        if (db.error) {
          reject(db.error);
        }

        const project = db.data.projects.find(
          (p: Project) => p.id === projectId,
        );

        if (!project) {
          reject(new Error("Project not found."));
          return;
        }

        const updatedProject: Project = {
          ...project,
          description,
          name: name ?? project.name,
          updated_at: new Date().toISOString(),
        };

        db.data.projects = db.data.projects.map((p: Project) => {
          if (p.id === projectId) {
            return updatedProject;
          }

          return p;
        });
        db.update();

        setTimeout(() => {
          resolve(updatedProject);
        }, TIME_OUT_MS);
      });
    },
  };
};
