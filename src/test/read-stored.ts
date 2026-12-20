import type { Db } from "@/api/local/db";

/** Reads every stored record, ordered by id, bypassing the API. */
export const readStored = async (db: Db) => {
  const connection = await db.open();
  const [documents, projects, tasks] = await Promise.all([
    connection.getAll("documents"),
    connection.getAll("projects"),
    connection.getAll("tasks"),
  ]);

  return { documents, projects, tasks };
};
