/**
 * Cover art for news articles, drawn as SVG by the site itself.
 *
 * Every article gets a picture without anyone choosing or licensing one:
 * the picture is worked out from the article's category (which sets the
 * colour and the symbol) and its slug (which seeds the pattern, so two
 * articles in the same category do not look the same, and the same article
 * always looks the same).
 *
 * The pattern is a field of slanted bars, the same shape as the bars in the
 * HarvTech logo.
 *
 * Two versions:
 *   cover  no lettering. Used on the article page and on the news cards.
 *          Served as SVG at /news/art/<slug>.svg.
 *   share  adds the logo, the category name and the site address as
 *          outlines. Rendered to PNG at /news/og/<slug>.png for LinkedIn
 *          and other link previews.
 *
 * Everything sits on a 1200 x 630 canvas. The cover is cropped by the page
 * (object-fit: cover), so anything that must stay visible is kept in the
 * middle band.
 */
import { categoryColour, type NewsCategory } from '../data/newsCategories';
import { artText } from './newsArtText';

export const ART_WIDTH = 1200;
export const ART_HEIGHT = 630;

const W = ART_WIDTH;
const H = ART_HEIGHT;
const TEAL = '#00A19B';
const SILVER = '#C8CCCE';
/** How far a bar leans: the logo's bars shift 0.325 across for every 1 up. */
const LEAN = 0.325;

/** A 24 x 24 line drawing for each category. Stroked, never filled. */
const symbol: Record<NewsCategory, string[]> = {
  // shield with a tick
  Security: ['M12 3 19 6v5.5c0 4.4-2.9 8.2-7 9.5-4.1-1.3-7-5.1-7-9.5V6z', 'm9 11.8 2.2 2.2 4-4.2'],
  // cloud
  Azure: ['M7.5 18.5H17a4 4 0 0 0 .6-7.9A5.5 5.5 0 0 0 7 9.2a4.7 4.7 0 0 0 .5 9.3z'],
  // code brackets
  'Infrastructure as code': ['M8.5 7 4 12l4.5 5', 'M15.5 7 20 12l-4.5 5', 'm13.2 5.5-2.4 13'],
  // a branch joining a main line
  DevOps: [
    'M5 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    'M5 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    'M15 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    'M7 8v8',
    'M17 10c0 4-10 2-10 6',
  ],
  // four tiles
  'Microsoft 365 and Surface': [
    'M4.5 4.5h6v6h-6z',
    'M13.5 4.5h6v6h-6z',
    'M4.5 13.5h6v6h-6z',
    'M13.5 13.5h6v6h-6z',
  ],
  // spark
  AI: [
    'M11 5c.5 4.3 3.2 7 7.5 7.5-4.3.5-7 3.200-7.500 7.500-.5-4.300-3.200-7-7.500-7.500 4.300-.5 7-3.200 7.500-7.500z',
    'M18.500 3v3.500M16.750 4.750h3.500',
  ],
  // rising bars under a trend line
  FinOps: ['M5 20v-5', 'M10 20v-8', 'M15 20v-6', 'M20 20v-10', 'm4.500 9.500 5-4 3.500 3 6.500-5', 'M16.500 3.500h3v3'],
  // umbrella
  'Insurance technology': ['M3.5 12.5a8.5 8.5 0 0 1 17 0z', 'M12 12.5V18a2 2 0 0 0 4 0', 'M12 4V2.800'],
  // calendar
  'Weekly round-up': ['M5 6h14v14H5z', 'M5 10.500h14', 'M9 3.800v3.700M15 3.800v3.700', 'M8.500 14h1.500M14 14h1.500M8.500 17h1.500'],
};

/** The five bars of the HarvTech mark, on its 24 x 24 grid. */
const logoBars = [
  'M7 4h3.800L5.602 20h-3.800z',
  'M11.600 4h3.800L10.202 20h-3.800z',
  'M16.200 4h3.800L14.802 20h-3.800z',
  'M16.200 4h5.800l-1.234 3.800h-5.800z',
  'M6.993 11.100h4.400l-.584 1.800h-4.400z',
];

/** A small repeatable random number source, seeded from a string. */
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Lettering stored as an outline, placed with its top-left at (x, y). */
function lettering(key: string, x: number, y: number, size: number, fill: string, opacity = 1): string {
  const t = artText[key];
  if (!t) return '';
  const k = size / 100;
  return `<path transform="translate(${r1(x - t.box[0] * k)} ${r1(y - t.box[1] * k)}) scale(${k})" fill="${fill}" fill-opacity="${opacity}" d="${t.d}"/>`;
}

export interface ArtInput {
  slug: string;
  category: NewsCategory;
}

export function newsArt({ slug, category }: ArtInput, version: 'cover' | 'share' = 'cover'): string {
  const colour = categoryColour[category];
  const second = colour.toLowerCase() === '#19c5ba' ? SILVER : TEAL;
  const rand = seeded(`${category}/${slug}`);
  const share = version === 'share';

  // Where the glows sit moves a little from article to article.
  const gx = 900 + rand() * 180;
  const gy = 120 + rand() * 140;

  // The skyline: bars rise and fall on a slow wave with some noise on top,
  // and stay low on the left so the symbol has room.
  const phase = rand() * Math.PI * 2;
  const wave = 0.32 + rand() * 0.22;
  const step = 46;
  const width = 26;
  let bars = '';
  for (let i = 0, x = -140; x < W + 40; i++, x += step) {
    const ramp = Math.min(1, Math.max(0.28, (x + 80) / 520));
    const height = (150 + 210 * (0.5 + 0.5 * Math.sin(i * wave + phase)) + rand() * 130) * ramp;
    const top = H - height;
    const shift = LEAN * height;
    const roll = rand();
    const style = roll < 0.2 ? 'strong' : roll < 0.68 ? 'soft' : 'faint';
    const d = `M${r1(x + shift)} ${r1(top)}h${width}L${r1(x + width)} ${H}h${-width}z`;
    bars += `<path d="${d}" fill="url(#bar-${style})"/>`;
    if (style === 'strong') {
      bars += `<path d="M${r1(x + shift)} ${r1(top)}h${width}" stroke="${colour}" stroke-width="3"/>`;
    }
  }

  // The symbol, in a tile at the left of the middle band.
  const tile = 132;
  const tx = 84;
  const ty = share ? 232 : (H - tile) / 2;
  const scale = 3.5;
  const pad = (tile - 24 * scale) / 2;
  const glyph =
    `<rect x="${tx}" y="${ty}" width="${tile}" height="${tile}" rx="30" fill="#08090B" fill-opacity="0.78" stroke="${colour}" stroke-opacity="0.55" stroke-width="1.5"/>` +
    `<g transform="translate(${tx + pad} ${ty + pad}) scale(${scale})" fill="none" stroke="${colour}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">` +
    symbol[category].map((d) => `<path d="${d}"/>`).join('') +
    `</g>`;

  // Only the share version carries the logo and lettering.
  let brand = '';
  if (share) {
    brand =
      `<rect width="${W}" height="${H}" fill="url(#fade)"/>` +
      `<g transform="translate(78 62) scale(2.5)" fill="${TEAL}">${logoBars.map((d) => `<path d="${d}"/>`).join('')}</g>` +
      lettering('wordmark', 152, 74, 44, '#FFFFFF') +
      lettering(category, 84, 412, 30, colour) +
      lettering('site', 84, 520, 24, '#AEB2B7');
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">` +
    `<defs>` +
    `<radialGradient id="glow-a" gradientUnits="userSpaceOnUse" cx="${r1(gx)}" cy="${r1(gy)}" r="640"><stop offset="0" stop-color="${colour}" stop-opacity="0.34"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="glow-b" gradientUnits="userSpaceOnUse" cx="140" cy="640" r="520"><stop offset="0" stop-color="${second}" stop-opacity="0.16"/><stop offset="1" stop-color="${second}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="glow-c" gradientUnits="userSpaceOnUse" cx="${tx + tile / 2}" cy="${ty + tile / 2}" r="300"><stop offset="0" stop-color="${colour}" stop-opacity="0.2"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="bar-strong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${colour}" stop-opacity="0.92"/><stop offset="1" stop-color="${colour}" stop-opacity="0.04"/></linearGradient>` +
    `<linearGradient id="bar-soft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${colour}" stop-opacity="0.42"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="bar-faint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SILVER}" stop-opacity="0.2"/><stop offset="1" stop-color="${SILVER}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050607" stop-opacity="0.9"/><stop offset="0.45" stop-color="#050607" stop-opacity="0.62"/><stop offset="0.8" stop-color="#050607" stop-opacity="0"/></linearGradient>` +
    `<pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#FFFFFF" fill-opacity="0.07"/></pattern>` +
    `</defs>` +
    `<rect width="${W}" height="${H}" fill="#050607"/>` +
    `<rect width="${W}" height="${H}" fill="url(#glow-a)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#glow-b)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#glow-c)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#dots)"/>` +
    bars +
    brand +
    glyph +
    `</svg>`
  );
}
