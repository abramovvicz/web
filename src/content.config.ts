import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One file per app and language: src/content/apps/<lang>/<slug>.md
const apps = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './src/content/apps' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      platform: z.string(),
      status: z.string(),
      order: z.number(),
      screenshots: z.array(z.object({ src: image(), alt: z.string() })).default([]),
      repo: z.url().optional(),
      /** Platforms visitors can ask for. Keep it the same in every language. */
      wanted: z.array(z.enum(['android', 'ios'])).default([]),
    }),
});

// One file per design work: src/content/works/<number>.md
// Its pictures are every file in src/assets/archive/<number>/, in name order.
const localized = <T extends z.ZodType>(value: T) => z.object({ en: value, pl: value });

const works = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/works' }),
  schema: z.object({
    category: z.enum(['logo', 'print', 'interface', 'web']),
    title: localized(z.string()),
    notes: localized(z.array(z.string())).optional(),
    files: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
  }),
});

export const collections = { apps, works };
