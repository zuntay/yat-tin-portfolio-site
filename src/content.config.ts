import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import registry from '../content/categories.json';

const categoryIds = new Set(registry.categories.map(category => category.id));
const category = z.string().refine(id => categoryIds.has(id), 'Use a category ID from content/categories.json');
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/projects' }),
  schema: z.object({
    title: z.string(), subtitle: z.string(), summary: z.string(),
    event: z.string().optional(),
    wordmark: z.string().optional(),
    cardDescription: z.string().min(1).optional(),
    outcomeBrief: z.string().min(1),
    order: z.number(), primaryCategory: category,
    secondaryCategories: z.array(category).default([]),
    year: z.string().optional(), context: z.string(), client: z.string().optional(),
    stage: z.string(), role: z.string().optional(), team: z.string().optional(),
    recognition: z.string().optional(),
    hero: z.string().optional(), portraitHero: z.string().optional(), heroAlt: z.string().optional(),
    cover: z.string(), cardScene: z.string().startsWith("/media/").optional(), coverAlt: z.string(), coverNote: z.string().optional(),
    heroPosition: z.enum(['top','center','bottom']).default('center'),
    thumbnailPosition: z.enum(['left', 'center', 'right']).default('center'),
    studies: z.array(z.object({
      label: z.string(), title: z.string(), text: z.string(),
      layout: z.enum(['split','reverse','pair','sequence','wide','lineup','swatches','board']),
      images: z.array(z.object({
        src: z.string(), caption: z.string(), width: z.number(), height: z.number(),
      })).min(1),
    })).min(1).optional(),
    outputs: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), url: z.string().refine(value =>
      /^https?:\/\//.test(value) || (/^\/(?!\/)/.test(value) && !value.includes('\\')),
      'Use an http(s) URL or a path beginning with one /') })).default([]),
    draft: z.boolean().default(false),
  }).refine(p => !p.secondaryCategories.includes(p.primaryCategory), {
    message: 'The primary category must not repeat in secondaryCategories',
  }).refine(p => new Set(p.secondaryCategories).size === p.secondaryCategories.length, {
    message: 'Remove duplicate supporting categories',
  }),
});
export const collections = { projects };
