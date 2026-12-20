import type { z } from "zod";
import { ValidationError } from "../errors";
import type { Db } from "./db";

/**
 * What each part of the local API needs from `createLocalApi`: the database's
 * `read` and `write`, run after the simulated network delay.
 */
export type LocalApiContext = Pick<Db, "read" | "write">;

/** Parses API input, throwing a `ValidationError` with the first issue. */
export const parse = <T extends z.ZodType>(
  schema: T,
  input: unknown,
): z.output<T> => {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ValidationError(
      result.error.issues[0]?.message ?? "Invalid input.",
    );
  }

  return result.data;
};
