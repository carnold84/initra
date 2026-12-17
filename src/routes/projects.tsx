import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { useState } from "react";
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
import { projectsQueryOptions } from "@/features/projects/api";
import { ProjectSettingsDialog } from "@/features/projects/components/project-settings-dialog";
import { ProjectSwitcher } from "@/features/projects/components/project-switcher";

export type RouterContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  loader: ({ context: { queryClient } }) =>
    queryClient.query({
      ...projectsQueryOptions,
      staleTime: "static",
    }),
});

function RootComponent() {
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(projectsQueryOptions);
  const { projectId } = useParams({ from: "/projects/$projectId" });
  const onChangeProject = (id: string) => {
    navigate({ href: `/projects/${id}` });
  };
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div>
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
            <ProjectSettingsDialog
              onOpenChange={(open: boolean) => setIsSettingsOpen(open)}
              open={isSettingsOpen}
              projectId={projectId}
              renderTrigger={
                <Button size="icon" variant="outline">
                  <Settings className="size-4" />
                  <span className="sr-only">Open Project Settings Dialog</span>
                </Button>
              }
            />
          </SidebarFooter>
        </Sidebar>
        <main className="grow">
          <Outlet />
        </main>
      </SidebarProvider>
    </div>
  );
}
