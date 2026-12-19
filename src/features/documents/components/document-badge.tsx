import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { useDocuments } from "../api";
import { DOCUMENT_TYPE_INFO, documentTitle } from "../types";

export type DocumentBadgeProps = {
  className?: string;
  documentId: string;
  projectId: string;
};

/**
 * A document's icon and title, linking to it. Shows nothing until the
 * project's documents have loaded.
 */
export function DocumentBadge({
  className,
  documentId,
  projectId,
}: DocumentBadgeProps) {
  const { data: documents } = useDocuments(projectId);
  const document = documents?.find(({ id }) => id === documentId);

  if (!document) {
    return null;
  }

  const { icon: Icon, to } = DOCUMENT_TYPE_INFO[document.type];

  return (
    <Badge
      className={cn("max-w-full shrink", className)}
      render={
        <Link params={{ documentId, projectId }} to={to}>
          <Icon className="shrink-0" />
          <span className="truncate">{documentTitle(document)}</span>
        </Link>
      }
      variant="outline"
    />
  );
}
