import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { NotFoundError } from "@/api/errors";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { projectQueryOptions } from "@/features/projects/api";

export const Route = createFileRoute("/projects/$projectId")({
  component: ProjectComponent,
  loader: async ({ context: { queryClient }, params: { projectId } }) => {
    try {
      return await queryClient.query({
        ...projectQueryOptions(projectId),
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

function ProjectComponent() {
  const { projectId } = Route.useParams();
  const { data, isFetching } = useSuspenseQuery(projectQueryOptions(projectId));

  return (
    <div className="grow">
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator className="mr-2 h-4 self-center!" orientation="vertical" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbPage>{data.name}</BreadcrumbPage>
              </BreadcrumbItem>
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
      <h3>{data.name}</h3>
    </div>
  );
}
