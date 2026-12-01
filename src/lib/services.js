// Car-care service guides (CEO 22 Nov: isolated window-tint test, 4 weeks). Markdown in src/content/services/.
// Indexable and in the sitemap, but never linked from brand hubs, cards, lists or site search.
const files = Object.values(import.meta.glob("../content/services/*.md", { eager: true }));
export const SERVICES = files.map((f) => {
  const fm = f.frontmatter || {};
  const raw = typeof f.rawContent === "function" ? f.rawContent() : "";
  const faqBlock = raw.split(/^## FAQs?\s*$/m)[1] || "";
  const faq = [...faqBlock.matchAll(/^\*\*(.+?)\*\*\s*([\s\S]+?)(?=\n\s*\n|\n\*\*|$)/gm)].map((m) => ({ q: m[1].trim(), a: m[2].trim().replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }));
  return { f, fm, slug: fm.slug, url: fm.url, faq, service: true,
    live: /^(approved|published)/i.test(String(fm.status || "")), updated: fm.updated || "2026-12-01" };
}).filter((g) => g.url && g.slug);
