import { FileText, type LucideIcon } from "lucide-react";
import type { DocumentType, ProjectDocumentSummary } from "@/api/contracts";

type DocumentTypeInfo = {
  icon: LucideIcon;
  /** The singular name in running text, such as "delete this feature". */
  noun: string;
  /** The name of the sidebar group, such as "Features". */
  pluralLabel: string;
  /** The route that shows one document of this type. */
  to: "/projects/$projectId/features/$documentId";
};

/**
 * How each type of document is named and where it opens. To add a type, add
 * it to `DOCUMENT_TYPES`, describe it here and create its route.
 */
export const DOCUMENT_TYPE_INFO: Record<DocumentType, DocumentTypeInfo> = {
  feature: {
    icon: FileText,
    noun: "feature",
    pluralLabel: "Features",
    to: "/projects/$projectId/features/$documentId",
  },
};

/** A document's title as shown to the user, who may not have named it yet. */
export const documentTitle = ({
  title,
}: Pick<ProjectDocumentSummary, "title">) => title || "Untitled";
