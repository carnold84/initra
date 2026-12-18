import { Link, useMatchRoute } from "@tanstack/react-router";
import { Ellipsis, Plus } from "lucide-react";
import type { DocumentType } from "@/api/contracts";
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "@/components/ui/sidebar/sidebar";
import { useSidebar } from "@/components/ui/sidebar/use-sidebar";
import { useCreateDocument, useDocuments } from "../api";
import { DOCUMENT_TYPE_INFO, documentTitle } from "../types";
import { DocumentMenu } from "./document-menu";

export type DocumentNavProps = {
  projectId: string;
  type: DocumentType;
};

/** The sidebar group that lists a project's documents of one type. */
export function DocumentNav({ projectId, type }: DocumentNavProps) {
  const { icon: Icon, noun, pluralLabel, to } = DOCUMENT_TYPE_INFO[type];
  const matchRoute = useMatchRoute();
  const { setOpenMobile } = useSidebar();
  const { data, isError } = useDocuments(projectId);
  const { createDocument, error, isPending } = useCreateDocument(projectId);
  const documents = data?.filter((document) => document.type === type);

  const handleCreate = async () => {
    if (await createDocument({ type })) {
      // On small screens the sidebar covers the page that just opened.
      setOpenMobile(false);
    }
  };

  return (
    <SidebarGroup className="p-0">
      <SidebarGroupLabel>{pluralLabel}</SidebarGroupLabel>
      <SidebarGroupAction
        className="top-1.5 right-1"
        disabled={isPending}
        onClick={() => void handleCreate()}
      >
        <Plus />
        <span className="sr-only">Add {noun}</span>
      </SidebarGroupAction>
      <SidebarGroupContent>
        {error && (
          <p className="text-destructive px-2 py-1" role="alert">
            Couldn't add a {noun}: {error.message}
          </p>
        )}
        {documents?.length === 0 && (
          <p className="text-muted-foreground px-2 py-1">
            No {pluralLabel.toLowerCase()} yet
          </p>
        )}
        {!documents &&
          (isError ? (
            <p className="text-muted-foreground px-2 py-1">
              Couldn't load {pluralLabel.toLowerCase()}
            </p>
          ) : (
            <SidebarMenuSkeleton />
          ))}
        <SidebarMenu aria-label={pluralLabel}>
          {documents?.map((document) => {
            const params = { documentId: document.id, projectId };
            const title = documentTitle(document);

            return (
              <SidebarMenuItem key={document.id}>
                <SidebarMenuButton
                  isActive={Boolean(matchRoute({ params, to }))}
                  render={
                    <Link params={params} to={to}>
                      <Icon />
                      <span>{title}</span>
                    </Link>
                  }
                />
                <DocumentMenu
                  document={document}
                  renderTrigger={
                    <SidebarMenuAction showOnHover>
                      <Ellipsis />
                      <span className="sr-only">Actions for {title}</span>
                    </SidebarMenuAction>
                  }
                />
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
