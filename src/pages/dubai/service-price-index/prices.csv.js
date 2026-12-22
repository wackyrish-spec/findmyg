import { openPrices, COLUMNS, LICENCE_LINE, latestAsOf } from "../../../lib/open-prices.js";
const esc = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
export function GET() {
  const rows = openPrices();
  const body = [`# ${LICENCE_LINE(latestAsOf(rows).slice(0, 7))}`, COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => esc(r[c])).join(","))].join("\n") + "\n";
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
}
