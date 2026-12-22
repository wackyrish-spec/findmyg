// Guard (Karim 22 Dec, Bet 1): hand-written answer boxes must not say best/top/#1/cheapest.
// The garage's own name is removed first, so "Top Challenger" doesn't trip it. Fails the build on a hit.
import { readFileSync } from "node:fs";
const BAD = /(^|[^a-z0-9])(best|top|#1|cheapest)(?![a-z0-9])/i;
const gseo = JSON.parse(readFileSync("src/content/garage-seo.json", "utf8"));
const pages = JSON.parse(readFileSync("src/content/page-answers.json", "utf8"));
const garages = JSON.parse(readFileSync("data/garages.json", "utf8"));
const list = Array.isArray(garages) ? garages : garages.garages || Object.values(garages);
const names = list.map((g) => g.name || "").filter(Boolean);
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Remove any garage name (or its first two words, e.g. "Top Challenger") that appears in the text.
const strip = (text) => {
  let t = text;
  for (const name of names) {
    const w = name.split(/\s+/);
    for (const n of [w.length, 2]) if (n >= 2 && n <= w.length) t = t.replace(new RegExp(esc(w.slice(0, n).join(" ")), "g"), " ");
  }
  return t;
};
const bad = [];
for (const [k, v] of Object.entries(gseo)) if (!k.startsWith("_") && v && typeof v.answer === "string") {
  if (BAD.test(strip(v.answer))) bad.push(`garage ${k}`);
  if (v.answer.length > 400) bad.push(`garage ${k}: answer over 400 characters`);
}
for (const [k, v] of Object.entries(pages)) if (!k.startsWith("_") && typeof v === "string" && BAD.test(strip(v))) bad.push(`page ${k}`);
if (bad.length) { console.error("check-answers: banned word (best/top/#1/cheapest) in:\n  " + bad.join("\n  ")); process.exit(1); }
console.log(`check-answers: ${Object.values(gseo).filter((v) => v && v.answer).length} garage + ${Object.keys(pages).filter((k) => !k.startsWith("_")).length} page answers clean`);
