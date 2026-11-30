import { defineConfig } from 'astro/config';
// Astro's own Markdown package. From Astro 6.4 a plugin is handed to its
// unified() (see `markdown.processor` below); listing it under
// `markdown.rehypePlugins` still works but prints a deprecation notice on
// every build. package.json names the exact version Astro itself depends on,
// so the site holds one copy: when Astro moves, move both together.
import { unified } from '@astrojs/markdown-remark';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { categoryColour } from './src/data/newsCategories.ts';

/**
 * In a weekly round-up each section is headed by a category name. This marks
 * those headings with the category's colour (as a CSS variable), so the page
 * can draw each section's bar in its own colour. A heading that is not a
 * category name is left alone.
 */
function categoryHeadings() {
  const textOf = (node) => (node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join(''));
  const walk = (node) => {
    if (node.type === 'element' && node.tagName === 'h2') {
      const colour = categoryColour[textOf(node).trim()];
      if (colour) node.properties = { ...node.properties, style: `--cat: ${colour}` };
    }
    (node.children ?? []).forEach(walk);
  };
  // A rehype plugin returns the function that is given the tree.
  return (tree) => {
    walk(tree);
  };
}

export default defineConfig({
  site: 'https://harvtech.co.uk',
  integrations: [sitemap()],
  markdown: {
    processor: unified({ rehypePlugins: [categoryHeadings] }),
  },
  // The Docs and Writing sections were replaced by News. Old links land there.
  redirects: {
    '/docs': '/news',
    '/writing': '/news',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
