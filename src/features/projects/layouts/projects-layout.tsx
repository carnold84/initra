import { Link, Outlet } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { useState } from "react";
import type { Project } from "@/api/contracts";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar/sidebar";
import { ProjectSettingsDialog } from "@/features/projects/components/project-settings-dialog";
import { ProjectSwitcher } from "@/features/projects/components/project-switcher";

export type ProjectsLayoutProps = {
  data: Project[];
  projectId: string | undefined;
  onChangeProject: (projectId: string) => void;
};

export function ProjectsLayout({
  data,
  projectId,
  onChangeProject,
}: ProjectsLayoutProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <ProjectSwitcher
            activeProjectId={projectId}
            onChangeProject={onChangeProject}
            projects={data}
          />
        </SidebarHeader>
        <SidebarContent className="p-2">
          <SidebarGroup>
            <SidebarGroupLabel>Projects</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={
                      <Link activeOptions={{ exact: true }} to="/">
                        Home
                      </Link>
                    }
                  />
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="flex-row">
          <ModeToggle />
          {projectId && (
            <ProjectSettingsDialog
              onOpenChange={(open: boolean) => setIsSettingsOpen(open)}
              open={isSettingsOpen}
              projectId={projectId}
              renderTrigger={
                <Button size="icon" variant="outline">
                  <Settings className="size-4" />
                  <span className="sr-only">Open project settings</span>
                </Button>
              }
            />
          )}
        </SidebarFooter>
      </Sidebar>
      <main className="grow">
        <Outlet />
      </main>
    </SidebarProvider>
  );
}
