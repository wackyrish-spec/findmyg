// Sharjah brand pages (Omar 10 Dec, Arjun's 2-week Sharjah search): a page opens at 3+ Sharjah garages with medium or high
// evidence for the make (the raw confidence, before the 3-year age step, because each card shows the evidence year).
import { GARAGES, BRANDS } from "./data.js";
export const SHARJAH_MIN = 3;
// Daniel and Omar 10 Dec: a page opens only when 3 of its garages have owner evidence from the last 5 years (2021 or later
// in 2026). Older evidence can still be listed, with its year, once the page is open.
const RECENT = new Date().getFullYear() - 5;
const strong = (s, make) => s.make === make && /^(medium|high)$/.test(s.confidence);
export const SHARJAH_BRANDS = BRANDS.map((b) => {
  const garages = GARAGES.filter((g) => g.sharjah && !g.isDealer && g.specs.some((s) => strong(s, b.make)))
    .map((g) => ({ g, s: g.specs.find((s) => strong(s, b.make)) }))
    .sort((x, y) => (y.s.confidence === "high") - (x.s.confidence === "high") || (y.s.year || 0) - (x.s.year || 0) || x.g.name.localeCompare(y.g.name));
  return { b, garages };
}).filter((x) => x.garages.filter((y) => (y.s.year || 0) >= RECENT).length >= SHARJAH_MIN);
export const sharjahFor = (slug) => SHARJAH_BRANDS.find((x) => x.b.slug === slug) || null;
// The card line: the evidence in our words, then the year it was last seen, so older evidence reads as older.
export const sharjahNote = (s) => {
  const ev = String(s.evidence || s.cardEvidence || "").replace(/\s*\(latest \d{4}\)$/, "").replace(/\.$/, "")
    // Reddit post ids (1jgh81g, v56r0e) are our references, not visitor text: drop them, keep the dates.
    .replace(/\s*\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{6,7}\b(?=\s*\()/g, "")
    .replace(/:\s*\(/g, " (").replace(/\) and \(/g, "), and another (");
  return `${ev}. Latest evidence: ${s.year || "year not known"}.`;
};
