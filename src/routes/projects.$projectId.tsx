import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  notFound,
  redirect,
  useParams,
} from "@tanstack/react-router";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar/sidebar";
import { projectQueryOptions } from "@/features/projects/api";

export const Route = createFileRoute("/projects/$projectId")({
  component: ProjectComponent,
  loader: ({ context: { queryClient }, params: { projectId } }) => {
    console.log(projectId);
    return queryClient.query({
      ...projectQueryOptions(projectId),
      staleTime: "static",
    });
  },
  onError: (error) => {
    console.log(error);
    throw notFound();
  },
});

function ProjectComponent() {
  const { projectId } = Route.useParams();
  console.log(projectId);
  const { data } = useSuspenseQuery(projectQueryOptions(projectId));
  console.log(data);
  if (!data) {
    return <div>Error</div>;
  }
  return (
    <div className="grow">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator className="mr-2 h-4 self-center!" orientation="vertical" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="#">Build Your Application</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>Data Fetching</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>
      <h3>Welcome Home!</h3>
    </div>
  );
}
