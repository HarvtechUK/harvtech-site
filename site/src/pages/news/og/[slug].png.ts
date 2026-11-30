/**
 * /news/og/<slug>.png, the picture LinkedIn and other sites show when an
 * article's link is shared: the cover art with the HarvTech logo, the
 * category and the site address. 1200 x 630.
 *
 * Link previews need a bitmap, so the SVG is turned into a PNG here with
 * sharp, the image library the site already uses. The lettering is stored as
 * outlines, so no font is loaded.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { publishedNews } from '../../../data/news';
import { newsArt, ART_WIDTH, ART_HEIGHT } from '../../../lib/newsArt';

export const getStaticPaths: GetStaticPaths = async () =>
  (await publishedNews()).map((article) => ({
    params: { slug: article.id },
    props: { category: article.data.category },
  }));

export const GET: APIRoute = async ({ params, props }) => {
  const svg = newsArt({ slug: params.slug!, category: props.category }, 'share');
  const png = await sharp(Buffer.from(svg)).resize(ART_WIDTH, ART_HEIGHT).png({ compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
