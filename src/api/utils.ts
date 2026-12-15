import { z } from "zod";

export const baseSchema = z.object({
  created_at: z.iso.datetime(),
  id: z.uuid(),
  owner: z.object({
    id: z.uuid(),
    name: z.string(),
  }),
  updated_at: z.iso.datetime(),
});
