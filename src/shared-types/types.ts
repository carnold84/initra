import { z } from "zod";

const baseSchema = z.object({
  created_at: z.string(),
  id: z.string(),
  owner: z.object({
    id: z.string(),
    name: z.string(),
  }),
  updated_at: z.string(),
});

const projectSchema = baseSchema.extend({
  description: z.string(),
  title: z.string(),
});

export type ProjectResponse = z.infer<typeof projectSchema>;
