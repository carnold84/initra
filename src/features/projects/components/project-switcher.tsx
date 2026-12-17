import { Check, ChevronsUpDown, GalleryVerticalEnd, Plus } from "lucide-react";
import { useState } from "react";
import type { Project } from "@/api/contracts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar/sidebar";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";

export type ProjectSwitcherProps = {
  activeProjectId: string | undefined;
  onChangeProject: (projectId: string) => void;
  projects: Project[];
};

export function ProjectSwitcher({
  activeProjectId,
  onChangeProject,
  projects,
}: ProjectSwitcherProps) {
  const activeProject = projects.find(
    (project) => project.id === activeProjectId,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const onDialogOpenChange = (isOpen: boolean) => {
    setDialogOpen(isOpen);
  };
  const onDialogOpen = () => {
    setDialogOpen(true);
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                size="lg"
              >
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <GalleryVerticalEnd className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  {activeProject?.name}
                </div>
                <ChevronsUpDown className="ml-auto" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            align="start"
            className="w-(--radix-dropdown-menu-trigger-width)"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>Projects</DropdownMenuLabel>
              {projects.map((project) => (
                <DropdownMenuItem
                  key={project.id}
                  onClick={() => {
                    onChangeProject(project.id);
                  }}
                >
                  {project.id === activeProjectId && <Check />}
                  {project.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDialogOpen}>
              <Plus />
              Create New Project
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <CreateProjectDialog
          onOpenChange={onDialogOpenChange}
          open={dialogOpen}
        />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
