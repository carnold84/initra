import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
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

  useEffect(() => {
    console.log("Projects loaded:", data);
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <main className="bg-white flex flex-col dark:bg-neutral-900 min-h-screen">
        <Outlet />
      </main>
      <TanStackRouterDevtools position="bottom-right" />
    </>
  );
}
