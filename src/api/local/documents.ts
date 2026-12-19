import {
  type Api,
  createDocumentInputSchema,
  DOCUMENT_TYPES,
  updateDocumentInputSchema,
} from "../contracts";
import { NotFoundError } from "../errors";
import { DOCUMENT_CONTENT_VERSION } from "./constants";
import { type LocalApiContext, parse } from "./context";
import type { Db } from "./db";
import { findProjectRecord } from "./projects";
import { type DocumentRecord, toDocument, toDocumentSummary } from "./records";

export const findDocumentRecord = (
  db: Db,
  documentId: string,
): DocumentRecord => {
  const record = db.data.documents.find((d) => d.id === documentId);

  if (!record) {
    throw new NotFoundError("Document not found.");
  }

  return record;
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
  db,
  respond,
}: LocalApiContext): DocumentMethods => ({
  createDocument: (projectId, input) =>
    respond(() => {
      findProjectRecord(db, projectId);
      const { title, type } = parse(createDocumentInputSchema, input);
      const siblings = db.data.documents.filter(
        (d) => d.project_id === projectId && d.type === type,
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

      db.data.documents = [...db.data.documents, record];
      db.update();

      return toDocument(record);
    }),
  deleteDocument: (documentId) =>
    respond(() => {
      const record = findDocumentRecord(db, documentId);
      const now = new Date().toISOString();

      db.data.documents = db.data.documents.filter((d) => d.id !== documentId);
      db.data.tasks = db.data.tasks.map((t) =>
        t.document_id === documentId
          ? { ...t, document_id: null, updated_at: now }
          : t,
      );
      db.update();

      return toDocumentSummary(record);
    }),
  getDocument: (documentId) =>
    respond(() => toDocument(findDocumentRecord(db, documentId))),
  getDocuments: (projectId) =>
    respond(() => {
      findProjectRecord(db, projectId);

      return db.data.documents
        .filter((d) => d.project_id === projectId)
        .sort(
          (a, b) =>
            DOCUMENT_TYPES.indexOf(a.type) - DOCUMENT_TYPES.indexOf(b.type) ||
            a.position - b.position,
        )
        .map(toDocumentSummary);
    }),
  updateDocument: (documentId, input) =>
    respond(() => {
      const record = findDocumentRecord(db, documentId);
      const { content, title } = parse(updateDocumentInputSchema, input);
      const updatedRecord: DocumentRecord = {
        ...record,
        ...(content && { content, content_version: DOCUMENT_CONTENT_VERSION }),
        title: title ?? record.title,
        updated_at: new Date().toISOString(),
      };

      db.data.documents = db.data.documents.map((d) =>
        d.id === documentId ? updatedRecord : d,
      );
      db.update();

      return toDocument(updatedRecord);
    }),
});
