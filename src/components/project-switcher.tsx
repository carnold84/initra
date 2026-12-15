"use client";

import { Check, ChevronsUpDown, GalleryVerticalEnd } from "lucide-react";
import * as React from "react";
import type { Project } from "@/api/contracts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar/sidebar";

export function ProjectSwitcher({
  defaultProject,
  projects,
}: {
  defaultProject: string;
  projects: Project[];
}) {
  const [selectedProjectId, setSelectedProjectId] =
    React.useState(defaultProject);
  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId,
  );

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
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <GalleryVerticalEnd className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  {selectedProject?.name}
                </div>
                <ChevronsUpDown className="ml-auto" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            align="start"
            className="w-(--radix-dropdown-menu-trigger-width)"
          >
            {projects.map((project) => (
              <DropdownMenuItem
                key={project.id}
                onSelect={() => setSelectedProjectId(project.id)}
              >
                {project.id === selectedProjectId && (
                  <Check className="ml-auto" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
