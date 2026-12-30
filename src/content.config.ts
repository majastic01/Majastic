import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Unified collaborator entry so each activity detail page can show BOTH
 * individual people (cutout portrait matching `/team`) AND partner organizations
 * (clean centered logo mark) inside the exact same row/grid.
 */
const involvedEntrySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('person'),
    // Optional reference to src/data/team.ts ID (inherits cutout, role, LinkedIn, & /team link)
    teamId: z.string().optional(),
    name: z.string().optional(),
    role: z.string().optional(),
    note: z.string().optional(),
    tag: z.string().optional(),
    portraitWebp: z.string().optional(),
    portraitPng: z.string().optional(),
    portraitWidth: z.number().optional(),
    portraitHeight: z.number().optional(),
    url: z.string().optional(),
    isPlaceholder: z.boolean().default(false),
  }),
  z.object({
    type: z.literal('org'),
    name: z.string(),
    role: z.string(),
    note: z.string().optional(),
    tag: z.string().optional(),
    logoSrc: z.string().optional(),
    logoAlt: z.string().optional(),
    url: z.string().optional(),
    isPlaceholder: z.boolean().default(false),
  }),
]);

const activities = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/activities' }),
  schema: z.object({
    slugKey: z.string(),
    locale: z.enum(['id', 'en']),
    division: z.enum(['game', 'web']).default('web'),
    category: z.enum(['game-ip', 'web', 'education', 'collaboration']).default('web'),
    statusLabel: z.string().optional(),
    isTemplate: z.boolean().default(false),
    title: z.string(),
    client: z.string(),
    year: z.string(),
    role: z.string(),
    summary: z.string(),
    stack: z.array(z.string()),
    featured: z.boolean().default(true),
    order: z.number().default(1),
    accentColor: z.string().default('#a9f3f8'),
    metrics: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
        })
      )
      .default([]),
    gallery: z
      .array(
        z.object({
          src: z.string().optional(),
          alt: z.string(),
          caption: z.string().optional(),
          position: z.enum(['center', 'top', 'bottom']).default('center'),
        })
      )
      .default([]),
    involved: z.array(involvedEntrySchema).default([]),
  }),
});

export const collections = { activities };
