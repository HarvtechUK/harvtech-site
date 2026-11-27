// Regenerates src/lib/newsArtText.ts: the wordmark, the site address and the
// news category names as SVG outlines.
//
// The site draws its news cover art and share images itself (src/lib/newsArt.ts)
// and has no text-layout library, so any lettering in a share image is stored
// as outlines. Run this only when the lettering changes, for example after
// adding a category to src/data/newsCategories.ts:
//
//   cd site
//   npm install --no-save satori
//   node scripts/make-news-art-text.mjs
//
// satori is used here once, as a tool, and is deliberately NOT a dependency of
// the site.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const satori = (await import('satori')).default;

const inter = fs.readFileSync(require.resolve('@fontsource/inter/files/inter-latin-700-normal.woff'));
const grotesk = fs.readFileSync(require.resolve('@fontsource/space-grotesk/files/space-grotesk-latin-600-normal.woff'));
const fonts = [
  { name: 'Inter', data: inter, weight: 700, style: 'normal' },
  { name: 'Space Grotesk', data: grotesk, weight: 600, style: 'normal' },
];

// The category names, read from the one place they are defined.
const source = fs.readFileSync(new URL('../src/data/newsCategories.ts', import.meta.url), 'utf8');
const list = source.match(/export const newsCategories = \[([\s\S]*?)\] as const/)[1];
const categories = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);

const items = {
  wordmark: { text: 'HarvTech', family: 'Space Grotesk', weight: 600, spacing: -2 },
  site: { text: 'harvtech.co.uk/news', family: 'Inter', weight: 700, spacing: 0 },
};
for (const c of categories) items[c] = { text: c.toUpperCase(), family: 'Inter', weight: 700, spacing: 12 };

const rows = [];
for (const [key, it] of Object.entries(items)) {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: { display: 'flex', fontFamily: it.family, fontWeight: it.weight, fontSize: 100, letterSpacing: it.spacing, color: '#fff', lineHeight: 1 },
        children: it.text,
      },
    },
    { width: 4000, height: 200, fonts },
  );
  const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join(' ');
  // satori writes absolute commands only, so every number pair is a point
  const n = [...d.matchAll(/-?\d*\.?\d+(?:e-?\d+)?/g)].map((m) => parseFloat(m[0]));
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]);
  }
  const box = [x0, y0, x1, y1].map((v) => Math.round(v * 10) / 10);
  rows.push(`  ${JSON.stringify(key)}: {\n    box: ${JSON.stringify(box)},\n    d: ${JSON.stringify(d)},\n  },`);
}

const header = `/**
 * GENERATED. The HarvTech wordmark, the site address and each news category
 * name as SVG outlines, at a font size of 100, so the share images can carry
 * lettering without the build loading a font or a text-layout library.
 *
 * \`box\` is [left, top, right, bottom] of the outline at that size.
 *
 * To regenerate (after adding a category, say), see
 * scripts/make-news-art-text.mjs.
 */
export interface Outline {
  d: string;
  box: [number, number, number, number];
}

export const artText: Record<string, Outline> = {`;
fs.writeFileSync(new URL('../src/lib/newsArtText.ts', import.meta.url), `${header}\n${rows.join('\n')}\n};\n`);
console.log(`Wrote ${rows.length} outlines to src/lib/newsArtText.ts`);
