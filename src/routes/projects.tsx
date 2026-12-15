import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Link,
  Outlet,
} from "@tanstack/react-router";
import { ModeToggle } from "@/components/mode-toggle";
import { ProjectSwitcher } from "@/components/project-switcher";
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
  const { data } = useSuspenseQuery(projectsQueryOptions);

  return (
    <div>
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader>
            <ProjectSwitcher defaultProject="Home" projects={data} />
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
          <SidebarFooter>
            <ModeToggle />
          </SidebarFooter>
        </Sidebar>
        <main className="grow">
          <Outlet />
        </main>
      </SidebarProvider>
    </div>
  );
}
