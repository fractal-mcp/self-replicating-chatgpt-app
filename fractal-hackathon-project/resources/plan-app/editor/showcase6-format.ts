import { z } from 'zod';

const layoutNodeSchema = z.object({
  type: z.string(),
});

export const showcase6InternalSpecSchema = z
  .object({
    version: z.literal("3").optional(),
    root: layoutNodeSchema.passthrough(),
  })
  .passthrough();

export type Showcase6InternalSpecInput = z.input<typeof showcase6InternalSpecSchema>;
