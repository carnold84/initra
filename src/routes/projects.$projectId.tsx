import {
  createFileRoute,
  Link,
  notFound,
  Outlet,
  useMatches,
} from "@tanstack/react-router";
import { Fragment } from "react";
import { NotFoundError } from "@/api/errors";
import { AppShellSidebarTrigger } from "@/components/layouts/app-shell";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { projectQueryOptions, useProject } from "@/features/projects";

export const Route = createFileRoute("/projects/$projectId")({
  component: ProjectLayout,
  loader: async ({ context, params: { projectId } }) => {
    try {
      return await context.queryClient.query({
        ...projectQueryOptions(context, projectId),
        staleTime: "static",
      });
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw notFound();
      }

      throw error;
    }
  },
});

/** The frame of an open project: its header, then the current section. */
function ProjectLayout() {
  const { projectId } = Route.useParams();
  const { data, isFetching } = useProject(projectId);
  const crumbs = useMatches().flatMap((match) => match.staticData.crumbs ?? []);

  return (
    <div className="flex min-h-full grow flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
        <div className="flex items-center gap-2">
          <AppShellSidebarTrigger />
          <Separator className="mr-2 h-4 self-center!" orientation="vertical" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                {crumbs.length > 0 ? (
                  <BreadcrumbLink
                    render={
                      <Link params={{ projectId }} to="/projects/$projectId">
                        {data.name}
                      </Link>
                    }
                  />
                ) : (
                  <BreadcrumbPage>{data.name}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {crumbs.map((Crumb, index) => {
                const label = typeof Crumb === "string" ? Crumb : <Crumb />;

                return (
                  // biome-ignore lint/suspicious/noArrayIndexKey: A crumb is identified by its level
                  <Fragment key={index}>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {index === crumbs.length - 1 ? (
                        <BreadcrumbPage>{label}</BreadcrumbPage>
                      ) : (
                        label
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                );
              })}
            </BreadcrumbList>
          </Breadcrumb>
        </div>
        <div className="flex items-center gap-2">
          {isFetching && (
            <>
              <p className="text-sm text-gray-400">Refreshing</p>
              <Spinner />
            </>
          )}
        </div>
      </header>
      <Outlet />
    </div>
  );
}
