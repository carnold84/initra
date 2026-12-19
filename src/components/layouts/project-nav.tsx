import { Link, useMatchRoute } from "@tanstack/react-router";
import { SquareKanban } from "lucide-react";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar/sidebar";

const sections = [
  { icon: SquareKanban, label: "Tasks", to: "/projects/$projectId/tasks" },
] as const;

export type ProjectNavProps = {
  projectId: string;
};

export function ProjectNav({ projectId }: ProjectNavProps) {
  const matchRoute = useMatchRoute();

  return (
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
  );
}
