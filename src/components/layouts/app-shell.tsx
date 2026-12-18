import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";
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

export type AppShellProps = {
  children: ReactNode;
  /** Extra buttons shown next to the theme toggle at the foot of the sidebar. */
  footerActions?: ReactNode;
  /** Content for the top of the sidebar, such as a workspace switcher. */
  header: ReactNode;
};

/** The app's frame: a sidebar with navigation, and the page in `<main>`. */
export function AppShell({ children, footerActions, header }: AppShellProps) {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>{header}</SidebarHeader>
        <SidebarContent className="p-2">
          <SidebarGroup>
            <SidebarGroupLabel>Projects</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={
                      <Link activeOptions={{ exact: true }} to="/projects">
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
          {footerActions}
        </SidebarFooter>
      </Sidebar>
      <main className="grow">{children}</main>
    </SidebarProvider>
  );
}
