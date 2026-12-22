import { openPrices, LICENCE_LINE, DISCLAIMER, latestAsOf } from "../../../lib/open-prices.js";
export function GET() {
  const rows = openPrices();
  const num = (v) => (v === "" ? null : Number(v));
  const out = { name: "KnowsMyCar Dubai Service Price Index", url: "https://knowsmycar.com/dubai/service-price-index/",
    licence: LICENCE_LINE(latestAsOf(rows).slice(0, 7)), licence_url: "https://creativecommons.org/licenses/by/4.0/",
    disclaimer: DISCLAIMER, updated: latestAsOf(rows), currency: "AED", count: rows.length,
    prices: rows.map((r) => ({ ...r, aed_low: num(r.aed_low), aed_high: num(r.aed_high) ?? num(r.aed_low) })) };
  return new Response(JSON.stringify(out, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
