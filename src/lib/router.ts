import type { QueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory } from "@tanstack/react-router";
import type { ComponentType } from "react";
import type { Api } from "@/api/contracts";
import { LoadingScreen } from "@/components/loading-screen";
import { NotFound } from "@/components/not-found";
import { RouteError } from "@/components/route-error";
import { routeTree } from "@/routeTree.gen";

type CreateAppRouterOptions = {
  api: Api;
  history?: RouterHistory;
  queryClient: QueryClient;
};

/** Creates the app router. Used by the app entry point and by tests. */
export const createAppRouter = ({
  api,
  history,
  queryClient,
}: CreateAppRouterOptions) =>
  createRouter({
    context: { api, queryClient },
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: NotFound,
    defaultPendingComponent: LoadingScreen,
    defaultPendingMinMs: 300,
    defaultPendingMs: 200,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    history,
    routeTree,
    scrollRestoration: true,
  });

declare module "@tanstack/react-router" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: This is the requirement of the type definition
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }

  // biome-ignore lint/style/useConsistentTypeDefinitions: Module augmentation needs an interface
  interface StaticDataRouteOption {
    /**
     * The levels a route adds to the page's breadcrumb, after those of its
     * parent routes. Each is text, or a component when it depends on data.
     */
    crumbs?: readonly (string | ComponentType)[];
  }
}
