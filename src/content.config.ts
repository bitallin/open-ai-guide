import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        uid: z
          .string()
          .regex(/^[a-z][a-z0-9.-]+$/)
          .optional(),
        aliases: z.array(z.string().min(1)).default([]),
        reviewed: z.iso.date().optional(),
        requires: z.array(z.string()).default([]),
        related: z.array(z.string()).default([]),
        next: z.array(z.string()).default([]),
      }),
    }),
  }),
}
