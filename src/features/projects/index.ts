// The projects feature's public API. Code outside this folder imports only
// from here; a lint rule in biome.json enforces it.
export {
  type ProjectsDeps,
  projectKeys,
  projectQueryOptions,
  projectsQueryOptions,
  useCreateProject,
  useDeleteProject,
  useProject,
  useProjects,
} from "./api";
export {
  CreateProjectDialog,
  type CreateProjectDialogProps,
} from "./components/create-project-dialog";
export { ProjectNav, type ProjectNavProps } from "./components/project-nav";
export {
  ProjectSettingsDialog,
  type ProjectSettingsProps,
} from "./components/project-settings-dialog";
export {
  ProjectSwitcher,
  type ProjectSwitcherProps,
} from "./components/project-switcher";
export { ProjectsEmptyState } from "./components/projects-empty-state";
