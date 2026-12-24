import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

export const CATEGORY_KEYS = ['cross-border', 'ecommerce', 'equity', 'family', 'notes'] as const;

export const SERIES_KEYS = [
  'cross-border-litigation',
  'cross-border-ecommerce',
  'startup-equity',
  'cross-border-family',
  'commercial-contracts',
  'outbound-investment',
] as const;

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(2),
    description: z.string().min(4),
    metaDescription: z.string().min(4).optional(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.enum(CATEGORY_KEYS),
    series: z.enum(SERIES_KEYS).optional(),
    seriesOrder: z.number().int().positive().optional(),
    tags: z.array(z.string()).default([]),
    translationKey: z.string().min(2),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
  }),
});

export const collections = { blog };
