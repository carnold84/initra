// The documents feature's public API. Code outside this folder imports only
// from here; a lint rule in biome.json enforces it.
export {
  type DocumentsDeps,
  documentKeys,
  documentQueryOptions,
  documentsQueryOptions,
  useCreateDocument,
  useDeleteDocument,
  useDocument,
  useDocuments,
} from "./api";
export {
  DocumentCrumb,
  type DocumentCrumbProps,
} from "./components/document-crumb";
export { DocumentNav, type DocumentNavProps } from "./components/document-nav";
export {
  DocumentPage,
  type DocumentPageProps,
} from "./components/document-page";
