import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

/** Published articles, newest first. Drafts never appear anywhere. */
export async function publishedNews() {
  return (await getCollection('news'))
    .filter((a) => !a.data.draft)
    .sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}

export function newsDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * The photo an article names, or undefined when it names none.
 *
 * An article that names a photo the site does not hold stops the build. A
 * failed build is seen and fixed; an article quietly missing its picture and
 * its credit is not.
 */
export async function newsPhoto(article: CollectionEntry<'news'>) {
  const wanted = article.data.photo;
  if (!wanted) return undefined;
  const photo = await getEntry(wanted);
  if (!photo) {
    throw new Error(
      `News article "${article.id}" names the photo "${wanted.id}", but there is no ` +
        `src/content/news-photos/${wanted.id}.json. Add the photo or remove the line.`,
    );
  }
  return photo;
}
