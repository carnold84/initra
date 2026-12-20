import {
  type DBSchema,
  type IDBPDatabase,
  type IDBPTransaction,
  openDB,
} from "idb";
import { LOCAL_DB_NAME, LOCAL_DB_VERSION } from "./constants";
import type { DocumentRecord, ProjectRecord, TaskRecord } from "./records";

interface LocalSchema extends DBSchema {
  documents: {
    indexes: { by_project: string };
    key: string;
    value: DocumentRecord;
  };
  projects: {
    key: string;
    value: ProjectRecord;
  };
  tasks: {
    // Tasks without a document are left out of `by_document`.
    indexes: { by_document: string; by_project: string };
    key: string;
    value: TaskRecord;
  };
}

const STORE_NAMES = ["documents", "projects", "tasks"] as const;

type Connection = IDBPDatabase<LocalSchema>;
type Tx<Mode extends IDBTransactionMode> = IDBPTransaction<
  LocalSchema,
  typeof STORE_NAMES,
  Mode
>;

export type WriteTx = Tx<"readwrite">;
/** A transaction that can at least read. */
export type ReadTx = Tx<"readonly"> | WriteTx;

export type Db = {
  /** Connects to the database, creating it first if needed. */
  open: () => Promise<Connection>;
  /** Runs `fn` in a transaction that can only read. */
  read: <T>(fn: (tx: Tx<"readonly">) => Promise<T>) => Promise<T>;
  /**
   * Runs `fn` in a transaction that can write, and resolves once its changes
   * are saved. If anything fails, none of them are. Write transactions run one
   * at a time, across tabs too, so nothing changes between reading and saving.
   *
   * In `fn`, await only the transaction's own requests: the browser commits
   * it as soon as it is left idle.
   */
  write: <T>(fn: (tx: WriteTx) => Promise<T>) => Promise<T>;
};

const ignore = () => {};

/** Opens the database, creating it on first use. */
const openConnection = (onClose: () => void): Promise<Connection> =>
  openDB<LocalSchema>(LOCAL_DB_NAME, LOCAL_DB_VERSION, {
    blocking: (_currentVersion, _blockedVersion, event) => {
      // Another tab runs a newer version of the app and needs to upgrade.
      (event.target as IDBDatabase).close();
      onClose();
    },
    terminated: onClose,
    upgrade: (connection) => {
      connection.createObjectStore("projects", { keyPath: "id" });
      const documents = connection.createObjectStore("documents", {
        keyPath: "id",
      });
      const tasks = connection.createObjectStore("tasks", { keyPath: "id" });
      documents.createIndex("by_project", "project_id");
      tasks.createIndex("by_project", "project_id");
      tasks.createIndex("by_document", "document_id");
    },
  });

const runTransaction = async <Mode extends "readonly" | "readwrite", T>(
  connection: Connection,
  mode: Mode,
  fn: (tx: Tx<Mode>) => Promise<T>,
): Promise<T> => {
  const tx = connection.transaction(STORE_NAMES, mode);
  // If `fn` fails, its error is the one to report.
  tx.done.catch(ignore);

  try {
    const result = await fn(tx);
    await tx.done;
    return result;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // The transaction has already ended.
    }

    throw error;
  }
};

/**
 * The local database. It is opened on first use, and opened again if that
 * failed or the connection was closed.
 */
export const initDB = (): Db => {
  let connection: Promise<Connection> | null = null;

  const open = () => {
    if (!connection) {
      const reset = () => {
        connection = null;
      };
      connection = openConnection(reset);
      connection.catch(reset);
    }

    return connection;
  };

  return {
    open,
    read: async (fn) => runTransaction(await open(), "readonly", fn),
    write: async (fn) => runTransaction(await open(), "readwrite", fn),
  };
};
