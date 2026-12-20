import {
  type Api,
  createDocumentInputSchema,
  DOCUMENT_TYPES,
  updateDocumentInputSchema,
} from "../contracts";
import { NotFoundError } from "../errors";
import { DOCUMENT_CONTENT_VERSION } from "./constants";
import { type LocalApiContext, parse } from "./context";
import type { ReadTx } from "./db";
import { findProjectRecord } from "./projects";
import {
  type DocumentRecord,
  documentRecordSchema,
  parseRecord,
  taskRecordSchema,
  toDocument,
  toDocumentSummary,
} from "./records";

export const findDocumentRecord = async (
  tx: ReadTx,
  documentId: string,
): Promise<DocumentRecord> => {
  const record = await tx.objectStore("documents").get(documentId);

  if (!record) {
    throw new NotFoundError("Document not found.");
  }

  return parseRecord(documentRecordSchema, record);
};

const projectDocuments = async (
  tx: ReadTx,
  projectId: string,
): Promise<DocumentRecord[]> => {
  const records = await tx
    .objectStore("documents")
    .index("by_project")
    .getAll(projectId);

  return records.map((record) => parseRecord(documentRecordSchema, record));
};

type DocumentMethods = Pick<
  Api,
  | "createDocument"
  | "deleteDocument"
  | "getDocument"
  | "getDocuments"
  | "updateDocument"
>;

export const createDocumentMethods = ({
  read,
  write,
}: LocalApiContext): DocumentMethods => ({
  createDocument: (projectId, input) =>
    write(async (tx) => {
      await findProjectRecord(tx, projectId);
      const { title, type } = parse(createDocumentInputSchema, input);
      const siblings = (await projectDocuments(tx, projectId)).filter(
        (d) => d.type === type,
      );
      const now = new Date().toISOString();
      const record: DocumentRecord = {
        content: [],
        content_version: DOCUMENT_CONTENT_VERSION,
        created_at: now,
        id: crypto.randomUUID(),
        position: Math.max(-1, ...siblings.map((d) => d.position)) + 1,
        project_id: projectId,
        title,
        type,
        updated_at: now,
      };

      await tx.objectStore("documents").add(record);

      return toDocument(record);
    }),
  deleteDocument: (documentId) =>
    write(async (tx) => {
      const record = await findDocumentRecord(tx, documentId);
      const now = new Date().toISOString();

      const tasks = tx.objectStore("tasks");
      const assigned = (
        await tasks.index("by_document").getAll(documentId)
      ).map((task) => parseRecord(taskRecordSchema, task));

      await Promise.all([
        tx.objectStore("documents").delete(documentId),
        ...assigned.map((task) =>
          tasks.put({ ...task, document_id: null, updated_at: now }),
        ),
      ]);

      return toDocumentSummary(record);
    }),
  getDocument: (documentId) =>
    read(async (tx) => toDocument(await findDocumentRecord(tx, documentId))),
  getDocuments: (projectId) =>
    read(async (tx) => {
      await findProjectRecord(tx, projectId);

      return (await projectDocuments(tx, projectId))
        .sort(
          (a, b) =>
            DOCUMENT_TYPES.indexOf(a.type) - DOCUMENT_TYPES.indexOf(b.type) ||
            a.position - b.position,
        )
        .map(toDocumentSummary);
    }),
  updateDocument: (documentId, input) =>
    write(async (tx) => {
      const record = await findDocumentRecord(tx, documentId);
      const { content, title } = parse(updateDocumentInputSchema, input);
      const updatedRecord: DocumentRecord = {
        ...record,
        ...(content && { content, content_version: DOCUMENT_CONTENT_VERSION }),
        title: title ?? record.title,
        updated_at: new Date().toISOString(),
      };

      await tx.objectStore("documents").put(updatedRecord);

      return toDocument(updatedRecord);
    }),
});
