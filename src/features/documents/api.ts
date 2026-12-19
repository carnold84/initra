import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import type {
  Api,
  CreateDocumentInput,
  ProjectDocument,
  ProjectDocumentSummary,
  Task,
  UpdateDocumentInput,
} from "@/api/contracts";
import { taskKeys, tasksQueryOptions } from "@/lib/task-queries";
import { useApi } from "@/lib/use-api";
import { DOCUMENT_TYPE_INFO } from "./types";

/** What the documents queries need. The router context has this shape. */
export type DocumentsDeps = {
  api: Api;
  queryClient: QueryClient;
};

export const documentKeys = {
  detail: (projectId: string, documentId: string) =>
    ["projects", projectId, "documents", documentId] as const,
  // Nested under the project's own key, ["projects", projectId], so removing
  // a deleted project's queries also removes its documents.
  list: (projectId: string) => ["projects", projectId, "documents"] as const,
};

export const documentsQueryOptions = (
  { api }: Pick<DocumentsDeps, "api">,
  projectId: string,
) =>
  queryOptions({
    queryFn: () => api.getDocuments(projectId),
    queryKey: documentKeys.list(projectId),
  });

export const documentQueryOptions = (
  { api }: Pick<DocumentsDeps, "api">,
  projectId: string,
  documentId: string,
) =>
  queryOptions({
    queryFn: () => api.getDocument(documentId),
    queryKey: documentKeys.detail(projectId, documentId),
  });

const useDocumentsDeps = (): DocumentsDeps => ({
  api: useApi(),
  queryClient: useQueryClient(),
});

/**
 * A project's documents, without their content. Does not suspend, so the
 * sidebar can show the rest of itself while they load or if they fail to.
 */
export const useDocuments = (projectId: string) =>
  useQuery(documentsQueryOptions(useDocumentsDeps(), projectId));

/** One document with its content. */
export const useDocument = (projectId: string, documentId: string) =>
  useSuspenseQuery(
    documentQueryOptions(useDocumentsDeps(), projectId, documentId),
  );

const toSummary = ({
  content: _content,
  ...summary
}: ProjectDocument): ProjectDocumentSummary => summary;

/**
 * Creates a document, adds it to the cached list and opens it.
 *
 * `createDocument` resolves to the new document, or `null` if saving failed;
 * the failure is then available as `error`.
 */
export const useCreateDocument = (projectId: string) => {
  const { api, queryClient } = useDocumentsDeps();
  const navigate = useNavigate();
  const queryKey = documentKeys.list(projectId);
  const mutation = useMutation({
    mutationFn: (input: CreateDocumentInput) =>
      api.createDocument(projectId, input),
  });

  const createDocument = async (
    input: CreateDocumentInput,
  ): Promise<ProjectDocument | null> => {
    let document: ProjectDocument;

    try {
      document = await mutation.mutateAsync(input);
    } catch {
      return null;
    }

    queryClient.setQueryData<ProjectDocumentSummary[]>(queryKey, (documents) =>
      documents ? [...documents, toSummary(document)] : documents,
    );
    void queryClient.invalidateQueries({ exact: true, queryKey });
    await navigate({
      params: { documentId: document.id, projectId },
      to: DOCUMENT_TYPE_INFO[document.type].to,
    });

    return document;
  };

  return {
    createDocument,
    error: mutation.error,
    isPending: mutation.isPending,
  };
};

/**
 * Returns a function that saves changes to a document and updates the cached
 * copies. It rejects if saving fails, for the autosaver to handle.
 */
export const useSaveDocument = (projectId: string, documentId: string) => {
  const { api, queryClient } = useDocumentsDeps();

  return async (changes: UpdateDocumentInput): Promise<void> => {
    const document = await api.updateDocument(documentId, changes);

    queryClient.setQueryData<ProjectDocument>(
      documentKeys.detail(projectId, documentId),
      document,
    );
    queryClient.setQueryData<ProjectDocumentSummary[]>(
      documentKeys.list(projectId),
      (documents) =>
        documents?.map((d) => (d.id === documentId ? toSummary(document) : d)),
    );
  };
};

/**
 * How many tasks are assigned to a document. Loads only while `enabled`, since
 * every document in the sidebar has a delete dialog that may never open.
 */
export const useAssignedTaskCount = (
  { id, projectId }: Pick<ProjectDocumentSummary, "id" | "projectId">,
  { enabled }: { enabled: boolean },
) =>
  useQuery({
    ...tasksQueryOptions(useDocumentsDeps(), projectId),
    enabled,
    select: (tasks) => tasks.filter((task) => task.documentId === id).length,
  });

/**
 * Deletes a document, which unassigns its tasks, and, if it is open, goes to
 * the project's tasks.
 * Resolves to `true` on success, or `false` if deleting failed.
 */
export const useDeleteDocument = (projectId: string) => {
  const { api, queryClient } = useDocumentsDeps();
  const router = useRouter();
  const queryKey = documentKeys.list(projectId);
  const mutation = useMutation({
    mutationFn: (documentId: string) => api.deleteDocument(documentId),
  });

  const deleteDocument = async (
    documentId: string,
    { onSaved }: { onSaved?: () => void } = {},
  ): Promise<boolean> => {
    try {
      await mutation.mutateAsync(documentId);
    } catch {
      return false;
    }

    onSaved?.();

    const isOpen = router.state.matches.some(
      ({ params }) =>
        "documentId" in params && params.documentId === documentId,
    );

    if (isOpen) {
      await router.navigate({
        // Unsaved changes to a deleted document are not worth a warning.
        ignoreBlocker: true,
        params: { projectId },
        replace: true,
        to: "/projects/$projectId/tasks",
      });
    }

    queryClient.setQueryData<ProjectDocumentSummary[]>(queryKey, (documents) =>
      documents?.filter((d) => d.id !== documentId),
    );
    void queryClient.invalidateQueries({ exact: true, queryKey });
    queryClient.setQueryData<Task[]>(taskKeys.list(projectId), (tasks) =>
      tasks?.map((task) =>
        task.documentId === documentId ? { ...task, documentId: null } : task,
      ),
    );
    void queryClient.invalidateQueries({
      exact: true,
      queryKey: taskKeys.list(projectId),
    });
    queryClient.removeQueries({
      queryKey: documentKeys.detail(projectId, documentId),
    });

    return true;
  };

  return {
    deleteDocument,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
};
