import { Link, useMatchRoute } from "@tanstack/react-router";
import { SquareKanban } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar/sidebar";

/** The sections of a project, in the order the sidebar lists them. */
const sections = [
  { icon: SquareKanban, label: "Tasks", to: "/projects/$projectId/tasks" },
] as const;

export type ProjectNavProps = {
  projectId: string;
};

/** Sidebar links to the sections of the open project. */
export function ProjectNav({ projectId }: ProjectNavProps) {
  const matchRoute = useMatchRoute();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Project</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {sections.map(({ icon: Icon, label, to }) => (
            <SidebarMenuItem key={to}>
              <SidebarMenuButton
                isActive={Boolean(
                  matchRoute({ fuzzy: true, params: { projectId }, to }),
                )}
                render={
                  <Link params={{ projectId }} to={to}>
                    <Icon />
                    <span>{label}</span>
                  </Link>
                }
              />
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
