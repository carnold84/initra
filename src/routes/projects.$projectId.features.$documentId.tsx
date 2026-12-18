import { createFileRoute, notFound } from "@tanstack/react-router";
import { NotFoundError } from "@/api/errors";
import {
  DocumentCrumb,
  DocumentPage,
  documentQueryOptions,
  useDocument,
} from "@/features/documents";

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
  staticData: { crumb: FeatureCrumb },
});

function FeatureCrumb() {
  return <DocumentCrumb {...Route.useParams()} />;
}

function FeatureComponent() {
  const { documentId, projectId } = Route.useParams();
  const { data: document } = useDocument(projectId, documentId);

  return <DocumentPage document={document} key={document.id} />;
}
