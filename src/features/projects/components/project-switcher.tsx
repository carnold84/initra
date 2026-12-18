import { useNavigate } from "@tanstack/react-router";
import { Check, ChevronsUpDown, GalleryVerticalEnd, Plus } from "lucide-react";
import { useState } from "react";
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
import { useProjects } from "../api";
import { CreateProjectDialog } from "./create-project-dialog";

export type ProjectSwitcherProps = {
  activeProjectId: string | undefined;
};

/** Lists all projects, opens the chosen one, and offers to create another. */
export function ProjectSwitcher({ activeProjectId }: ProjectSwitcherProps) {
  const { data: projects } = useProjects();
  const navigate = useNavigate();
  const onChangeProject = (projectId: string) => {
    void navigate({ params: { projectId }, to: "/projects/$projectId" });
  };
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
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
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
          <DropdownMenuContent align="start">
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
