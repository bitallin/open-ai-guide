import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { glob } from 'astro/loaders'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'

const handbook = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/handbook' }),
  schema: z.object({
    uid: z.string().regex(/^(foundations|core|systems|apps|agents|eval)(\.[a-z0-9-]+)*$|^(fnd|sys|app|agt|ev)(\.[a-z0-9-]+)+$/),
    kind: z.enum(['domain', 'branch', 'topic', 'unit']),
    title: z.string().min(2),
    description: z.string().min(20),
    order: z.number().int().min(1).optional(),
    reviewed: z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.iso.date()),
    status: z.enum(['draft', 'published']).default('published'),
  }),
})


const guides = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().min(2),
    summary: z.string().min(20),
    updated: z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.iso.date()),
    atoms: z.array(z.string()).default([]),
    outcomes: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
})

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
  handbook,
  guides,
}
