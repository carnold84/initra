export const TIME_OUT_MS = 0;

/** The IndexedDB database that holds everything. */
export const LOCAL_DB_NAME = "initra";

/**
 * Raise this when the database's stores or indexes change, and handle the
 * older versions in `openConnection` in `db.ts`.
 */
export const LOCAL_DB_VERSION = 1;

/** The single user who owns everything in the local, browser-only store. */
export const LOCAL_USER = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Local user",
} as const;

/**
 * The format document content is saved in: version 1 is BlockNote's block
 * JSON. Raise it, and migrate older records, if that format ever changes.
 */
export const DOCUMENT_CONTENT_VERSION = 1;
