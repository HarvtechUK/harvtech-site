/**
 * /news/art/<slug>.svg, the cover art for one article.
 *
 * Built once per published article at build time. Nothing is stored: the
 * picture is drawn from the article's category and slug (src/lib/newsArt.ts).
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { publishedNews } from '../../../data/news';
import { newsArt } from '../../../lib/newsArt';

export const getStaticPaths: GetStaticPaths = async () =>
  (await publishedNews()).map((article) => ({
    params: { slug: article.id },
    props: { category: article.data.category },
  }));

export const GET: APIRoute = ({ params, props }) =>
  new Response(newsArt({ slug: params.slug!, category: props.category }), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
