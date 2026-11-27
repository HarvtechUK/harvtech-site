/**
 * The categories a news article can carry, in the order the filter shows
 * them. Kept free of any `astro:content` import so the content schema and
 * the pages can both read it.
 *
 * The news desk (the private harvtech-news repository) writes one of these
 * names, spelt exactly, into each article's front matter. Adding a category
 * here means adding it there too: its EDITORIAL.md, scripts/record.py and
 * scripts/publish.py.
 */
export const newsCategories = [
  'Security',
  'Azure',
  'Infrastructure as code',
  'DevOps',
  'Microsoft 365 and Surface',
  'AI',
  'FinOps',
  'Insurance technology',
  'Weekly round-up',
] as const;

export type NewsCategory = (typeof newsCategories)[number];

/** One line on each, shown at the top of its page. */
export const categoryBlurb: Record<NewsCategory, string> = {
  Security:
    'Vulnerabilities, incidents and research affecting Azure, Entra ID, Microsoft 365 and the tools around them.',
  Azure: 'New features, changes of default, retirements and outages in the Azure services we work on.',
  'Infrastructure as code': 'Terraform, OpenTofu, the Azure providers and the scanners that check them.',
  DevOps: 'GitHub and Azure DevOps: changes that affect security, cost or delivery.',
  'Microsoft 365 and Surface':
    'Microsoft 365 changes that affect security, governance or licensing, and Surface for business.',
  AI: 'OpenAI, Azure OpenAI and Microsoft Foundry, where it bears on a regulated firm.',
  FinOps: 'Azure and Microsoft pricing, licensing, reservations and savings plans.',
  'Insurance technology': 'Technology and regulation in the UK and London insurance market.',
  'Weekly round-up': "The week's changes worth knowing, in one read.",
};

/**
 * One colour per category. It tints the category's label and filter pill,
 * and is the main colour of the cover art drawn for each article
 * (src/lib/newsArt.ts). All are bright enough to read on the black page.
 * Insurance technology keeps the brand teal: it is the home ground.
 */
export const categoryColour: Record<NewsCategory, string> = {
  Security: '#FF5D5D',
  Azure: '#3B9EFF',
  'Infrastructure as code': '#9B8CFF',
  DevOps: '#FF9F43',
  'Microsoft 365 and Surface': '#5ED36A',
  AI: '#E36BFF',
  FinOps: '#F7C948',
  'Insurance technology': '#19C5BA',
  'Weekly round-up': '#C8CCCE',
};

/** "Infrastructure as code" -> "infrastructure-as-code", for /news/category/<slug>. */
export function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
