import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { newsCategories } from './data/newsCategories';

/**
 * The `newsPhotos` collection, the stock photographs an article may show.
 *
 * Each photo is two files under src/content/news-photos: <id>.jpg and
 * <id>.json. The .json holds the description read out by screen readers and
 * the credit printed under the photo. Both files arrive with the first
 * article that uses the photo: the news desk's publish script copies them
 * from its own library, where every photo's source and licence is recorded.
 * Nobody adds one here by hand.
 */
const newsPhotos = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/news-photos' }),
  schema: ({ image }) =>
    z.object({
      image: image(),
      alt: z.string().min(1),
      credit: z.string().min(1),
      creditUrl: z.string().url(),
      source: z.string().min(1),
      sourceUrl: z.string().url(),
      licence: z.string().min(1),
      licenceUrl: z.string().url(),
    }),
});

/**
 * The `news` collection, articles at /news/<slug>.
 *
 * One .md file per article under src/content/news: what happened, who is
 * affected, what to do. `category` is one of the names in
 * src/data/newsCategories.ts. `photo` is optional and names a photo in the
 * collection above; an article without one still has its drawn cover. The
 * `sources` list is rendered at the foot of the article, so every claim in
 * the body should trace back to one of them.
 *
 * draft: true keeps an article out of the listing AND prevents its page
 * from being generated. Publishing is a one-line frontmatter flip.
 */
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(newsCategories).default('Security'),
    photo: reference('newsPhotos').optional(),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    sources: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { news, newsPhotos };
