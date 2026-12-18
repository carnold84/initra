export const TIME_OUT_MS = 0;

export const LOCAL_STORE_KEY = "initra-store";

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
