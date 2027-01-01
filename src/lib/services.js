// Car-care service guides (CEO 22 Nov: isolated window-tint test, 4 weeks). Markdown in src/content/services/.
// Indexable and in the sitemap, but never linked from brand hubs, cards, lists or site search.
const files = Object.values(import.meta.glob("../content/services/*.md", { eager: true }));
export const SERVICES = files.map((f) => {
  const fm = f.frontmatter || {};
  const raw = typeof f.rawContent === "function" ? f.rawContent() : "";
  const faqBlock = raw.split(/^## FAQs?\s*$/m)[1] || "";
  const faq = [...faqBlock.matchAll(/^\*\*(.+?)\*\*\s*([\s\S]+?)(?=\n\s*\n|\n\*\*|$)/gm)].map((m) => ({ q: m[1].trim(), a: m[2].trim().replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }));
  return { f, fm, slug: fm.slug, url: fm.url, faq, service: true,
    live: /^(approved|published)/i.test(String(fm.status || "")), updated: fm.updated || "2026-12-01", published: fm.published };
}).filter((g) => g.url && g.slug);

// Hub pages (Rania bet 2, 8 Dec): the service price index. Same shape as a guide; linked from nowhere yet, indexable.
const hubFiles = Object.values(import.meta.glob("../content/hubs/*.md", { eager: true }));
export const HUBS = hubFiles.map((f) => {
  const fm = f.frontmatter || {};
  const raw = typeof f.rawContent === "function" ? f.rawContent() : "";
  const faqBlock = raw.split(/^## FAQs?\s*$/m)[1] || "";
  const faq = [...faqBlock.matchAll(/^\*\*(.+?)\*\*\s*([\s\S]+?)(?=\n\s*\n|\n\*\*|$)/gm)].map((m) => ({ q: m[1].trim(), a: m[2].trim().replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }));
  return { f, fm, slug: fm.slug, url: fm.url, faq, service: true, hub: true,
    live: /^(approved|published)/i.test(String(fm.status || "")), updated: fm.updated || "2026-12-08", published: fm.published };
}).filter((g) => g.url && g.slug);
