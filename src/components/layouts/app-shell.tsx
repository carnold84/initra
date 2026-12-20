import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar/sidebar";

export type AppShellProps = {
  children: ReactNode;
  /** Extra buttons shown next to the theme toggle at the foot of the sidebar. */
  footerActions?: ReactNode;
  /** Content for the top of the sidebar, such as a workspace switcher. */
  header: ReactNode;
  /** Navigation for the sidebar's body, such as the open project's sections. */
  nav?: ReactNode;
};

export function AppShell({
  children,
  footerActions,
  header,
  nav,
}: AppShellProps) {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>{header}</SidebarHeader>
        <SidebarContent className="p-2">{nav}</SidebarContent>
        <SidebarFooter className="flex-row">
          <ModeToggle />
          {footerActions}
        </SidebarFooter>
      </Sidebar>
      <main className="min-w-0 grow">{children}</main>
    </SidebarProvider>
  );
}

export function AppShellSidebarTrigger({
  className,
  ...rest
}: ComponentProps<typeof SidebarTrigger>) {
  return <SidebarTrigger className={cn("-ml-1", className)} {...rest} />;
}
