import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import type { Api } from "@/api/contracts";
import { ThemeEffect } from "@/components/theme-effect";

export type RouterContext = {
  api: Api;
  queryClient: QueryClient;
};

const RouterDevtools =
  import.meta.env.DEV && import.meta.env.MODE !== "test"
    ? lazy(() =>
        import("@tanstack/react-router-devtools").then((module) => ({
          default: module.TanStackRouterDevtools,
        })),
      )
    : () => null;

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
});

function RootComponent() {
  return (
    <>
      <ThemeEffect />
      <div className="flex min-h-screen flex-col bg-white dark:bg-neutral-900">
        <Outlet />
      </div>
      <Suspense>
        <RouterDevtools position="bottom-right" />
      </Suspense>
    </>
  );
}
