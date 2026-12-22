// Open price dataset (Hannah's legal note, legal/open-dataset-licence-2027-01.md, 22 Dec 2026).
// Garages' and dealers' own published prices only: no Reddit/owner rows, no third-party estimates
// (AUTO.AE), no owner-submitted form prices (those live in Supabase, never in this CSV). Tracking params stripped.
import { readFileSync } from "node:fs";

export const LICENCE_LINE = (ym) => `KnowsMyCar Dubai Service Price Index, ${ym}. Licence: CC BY 4.0 (creativecommons.org/licenses/by/4.0). Credit: "KnowsMyCar Dubai Service Price Index" with a link to knowsmycar.com/dubai/service-price-index/. Prices as published by each garage or dealer on the as_of date; not quotes. Source pages remain their owners' property.`;
export const DISCLAIMER = "Prices are as each garage or dealer published them on the date shown in as_of. They are not quotes or offers from KnowsMyCar or the garage, and the price you're charged will depend on your car, its condition, parts and VAT. Always confirm with the garage first. Listing a garage here is not a recommendation or endorsement, and KnowsMyCar isn't paid by any garage or dealer. Spotted a wrong or out-of-date price, or want yours removed? Email hello@knowsmycar.com and we'll fix it within 7 days.";
export const COLUMNS = ["garage_id", "garage", "business_type", "make", "model", "job", "aed_low", "aed_high", "vat", "source", "url", "as_of", "includes"];

function parse(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; } else if (ch !== "\r") cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const cleanUrl = (u) => {
  try { const x = new URL(u); [...x.searchParams.keys()].filter((k) => /^(utm_|gclid|fbclid)/i.test(k)).forEach((k) => x.searchParams.delete(k)); return x.toString(); }
  catch { return u; }
};

const isHost = (u, h) => { try { const x = new URL(u).hostname.replace(/^www\./, ""); return x === h; } catch { return false; } };

export function openPrices() {
  const all = parse(readFileSync("data/price-benchmarks.csv", "utf8"));
  return all
    .filter((r) => !/reddit|owner/i.test(r.source))            // third-party claims about a named business
    .filter((r) => !isHost(r.url, "auto.ae") && !/estimate/i.test(r.source)) // third-party estimates (AUTO.AE)
    .filter((r) => r.url && r.as_of && Number(r.aed_low) > 0)
    .map((r) => {
      const o = Object.fromEntries(COLUMNS.map((c) => [c, (r[c] ?? "").trim()]));
      o.url = cleanUrl(o.url);
      if (o.business_type === "dealer") o.source = "dealer's promotional price list, may have ended";
      if (o.includes.length > 120) o.includes = o.includes.slice(0, 117).trimEnd() + "...";
      return o;
    })
    .sort((a, b) => a.make.localeCompare(b.make) || a.job.localeCompare(b.job) || Number(a.aed_low) - Number(b.aed_low));
}

export const latestAsOf = (rows) => rows.map((r) => r.as_of).sort().at(-1);
