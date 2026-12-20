import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { NotFoundError } from "@/api/errors";
import {
  DOCUMENT_TYPE_INFO,
  DocumentCrumb,
  DocumentPage,
  documentQueryOptions,
  useDocument,
} from "@/features/documents";
import { DocumentTasks } from "@/features/tasks";

export const Route = createFileRoute(
  "/projects/$projectId/features/$documentId",
)({
  component: FeatureComponent,
  loader: {
    handler: async ({ context, params: { documentId, projectId } }) => {
      try {
        const document = await context.queryClient.query({
          ...documentQueryOptions(context, projectId, documentId),
          staleTime: 0,
        });

        if (document.projectId !== projectId || document.type !== "feature") {
          throw notFound();
        }
      } catch (error) {
        if (error instanceof NotFoundError) {
          throw notFound();
        }

        throw error;
      }
    },
    // The page reads the content only when it mounts, so wait for the latest
    // rather than open an old copy that the next edit would save again.
    staleReloadMode: "blocking",
  },
  staticData: {
    crumbs: [DOCUMENT_TYPE_INFO.feature.pluralLabel, FeatureCrumb],
  },
  // The open task lives in the URL, so it can be linked to and Back closes it.
  validateSearch: z.object({ task: z.string().optional() }),
});

function FeatureCrumb() {
  return <DocumentCrumb {...Route.useParams()} />;
}

function FeatureComponent() {
  const { documentId, projectId } = Route.useParams();
  const { task: openTaskId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: document } = useDocument(projectId, documentId);

  return (
    <DocumentPage document={document} key={document.id}>
      <DocumentTasks
        document={document}
        onCloseTask={() => {
          void navigate({ resetScroll: false, search: {} });
        }}
        openTaskId={openTaskId}
      />
    </DocumentPage>
  );
}
