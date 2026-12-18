import { useDocuments } from "../api";
import { documentTitle } from "../types";

export type DocumentCrumbProps = {
  documentId: string;
  projectId: string;
};

/** A document's title for the breadcrumb, kept current as it is renamed. */
export function DocumentCrumb({ documentId, projectId }: DocumentCrumbProps) {
  const { data: documents } = useDocuments(projectId);
  const document = documents?.find(({ id }) => id === documentId);

  return document ? documentTitle(document) : null;
}
