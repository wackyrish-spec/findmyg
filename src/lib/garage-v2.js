// Garage page v2 (Daniel's spec 28 Dec, Yuki's mock round 3, leadership 29 Dec): the first phone screen answers
// "is it any good, and for which cars?" Every line here is computed from evidence the page shows; empty blocks are hidden.
import { slugify, normPrices } from "./data.js";
import { isIndexableUrl } from "./indexable.js";

export const PRAISE_V2 = { honest: "Honest", knows_its_stuff: "Knows its stuff", fast: "Fast", fair_price: "Fair price", explains: "Explains the work", communicates: "Keeps you updated" };
export const JOB_V2 = { minor_service: "Minor service", oil_service: "Oil and filter", major_service: "Major service", brake_pads_front: "Front brake pads", brake_pads_axle: "Brake pads, one axle",
  ac_regas: "AC regas", interval_service: "Interval service", pre_purchase_inspection: "Pre-purchase inspection", brake_repair: "Brakes" };
const EVERYDAY = ["minor_service", "oil_service", "interval_service"];
const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export const dayMon = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${Number(m[3])} ${MON[Number(m[2]) - 1]}` : ""; };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const countLabel = (r, t) => [r ? plural(r, "review") : "", t ? plural(t, "thread") : ""].filter(Boolean).join(" · ");
// Links go only to indexable pages (Karim 20 Nov): the model page, else the make page, else no link.
export function carHref(em, make, model) {
  const b = `/${em}/${slugify(make)}/`, d = `/dubai/${slugify(make)}/`;
  if (model) for (const u of [`${b}${slugify(model)}/`, `${d}${slugify(model)}/`]) if (isIndexableUrl(u)) return u;
  return isIndexableUrl(b) ? b : isIndexableUrl(d) ? d : "";
}

export function garageV2(g) {
  const em = g.sharjah ? "sharjah" : "dubai";
  // Live evidence filters (round 2): specialties medium/high on reviews, community or founder; threads linked, positive, not Facebook.
  const sp = (g.specialties || []).filter((x) => ["high", "medium"].includes(x.confidence) && /reviews|community|founder/.test(x.basis || ""));
  const cm = g.community_mentions || {};
  const pos = (cm.sources || []).filter((s) => s.sentiment === "positive" && s.url && !/facebook/i.test(s.type || ""));
  const ev = {}, ment = {};
  for (const s of pos) for (const x of s.makes || []) ev[x] = (ev[x] || 0) + 1;
  for (const s of sp) ment[s.make] = Math.max(ment[s.make] || 0, s.mentions || 0);
  let mks = Object.keys(ment).sort((a, b) => (ment[b] - ment[a]) || ((ev[b] || 0) - (ev[a] || 0))).filter((m) => ment[m] || ev[m]);
  // A second make needs 2+ evidence points (reviews + threads).
  mks = mks.slice(0, 1).concat(mks.slice(1, 2).filter((m) => ment[m] + (ev[m] || 0) >= 2));
  const allm = g.works_on_all_makes === true;
  // All-makes garages lead with the evidenced make only when 2+ owner threads back it (Daniel 29 Dec).
  // Daniel 29 Dec: the evidenced make leads with 2+ positive owner discussions. Leadership 29 Dec: on reviews alone only
  // with a clear majority (high confidence and at least half the reviews read), so 15 of 60 isn't a specialist.
  if (allm) {
    const nRead = Number(g.review_themes?.reviews_read) || Number(g.reviews_analysed) || 0;
    const high = new Set(sp.filter((x) => x.confidence === "high" && nRead > 0 && (x.mentions || 0) * 2 >= nRead).map((x) => x.make));
    mks = [...new Set([...Object.keys(ev), ...high])].filter((m) => high.has(m) || ev[m] >= 2)
      .sort((a, b) => ((ev[b] || 0) - (ev[a] || 0)) || ((ment[b] || 0) - (ment[a] || 0))).slice(0, 1);
  }
  const make = mks[0] || null;
  const npos = pos.length;
  // PR 56 rule: the lead model when it is in at least half the discussions (no tie), else the lead make at half, else nothing.
  let who = null, whoc = null;
  const pbm = cm.positive_by_model || {};
  if (npos) {
    const e = Object.entries(pbm).sort((a, b) => b[1] - a[1])[0];
    if (e && e[1] * 2 >= npos && Object.values(pbm).filter((c) => c === e[1]).length === 1) [who, whoc] = e;
    if (!who) {
      const k = Object.entries(ev).sort((a, b) => b[1] - a[1])[0];
      if (k && k[1] * 2 >= npos) [who, whoc] = k;
    }
  }
  const yrs = pos.map((s) => Number(s.year)).filter(Boolean);
  // Model chips: review mentions plus positive threads, 2 or more, top 3.
  const rv = new Map(), th = new Map(), key = (a, b) => `${a}|${b}`;
  for (const [mk, ms] of Object.entries(g.model_mentions?.counts || {})) for (const [m, c] of Object.entries(ms || {})) rv.set(key(mk, m), c);
  for (const s of pos) for (const m of s.models || []) {
    const hit = [...rv.keys()].find((k) => { const [a, b] = k.split("|"); return b === m && (s.makes?.length ? s.makes : [a]).includes(a); });
    const k = hit || key((s.makes || [])[0] || make || "", m);
    th.set(k, (th.get(k) || 0) + 1);
  }
  const chips = [...new Set([...rv.keys(), ...th.keys()])].map((k) => { const [mk, m] = k.split("|"); return { make: mk, model: m, r: rv.get(k) || 0, t: th.get(k) || 0 }; })
    .filter((c) => c.r + c.t >= 2 && c.make).sort((a, b) => (b.r + b.t) - (a.r + a.t) || b.t - a.t || a.model.localeCompare(b.model)).slice(0, 3);
  const rt = g.review_themes || {};
  const praise = Object.entries(rt.praise_counts || {}).filter(([k, c]) => c >= 2 && PRAISE_V2[k]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  // One price: the cheapest everyday job for the lead make, never an offer or promo row.
  const pe = (g.price_examples || []).filter((p) => EVERYDAY.includes(p.job) && p.aed_low && (!make || p.make === make) && !/offer|promo|until|valid/i.test(p.note || ""));
  const raw = pe.length ? pe.reduce((a, b) => (b.aed_low < a.aed_low ? b : a)) : null;
  // Shown including VAT, like every price on the site (normPrices adds 5% to rows that exclude it).
  const n = raw ? normPrices([raw])[0] : null;
  const price = n ? { job: JOB_V2[raw.job] || raw.job, aed: n.low, from: n.from || /from/i.test(raw.note || ""), vat: n.vatNote ? "incl. VAT" : "VAT not stated", model: raw.model || make || "", when: dayMon(raw.as_of || raw.date || raw.last_checked) } : null;
  return { em, sp, pos, ev, ment, mks: make ? mks : [], allm, make, npos, who, whoc, latest: yrs.length ? Math.max(...yrs) : null, chips, praise, read: rt.reviews_read || 0, price };
}

// "Also listed as" only when the listing name doesn't just extend the name word for word.
export function alsoListed(g) {
  const ln = g.listing_name || "";
  const lw = (x) => String(x).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const a = lw(ln), b = lw(g.name);
  const pre = (x, y) => x.slice(0, y.length).join(" ") === y.join(" ");
  return ln && !pre(a, b) && !pre(b, a) ? ln : "";
}

// Prices table: one row per job, model and amount (exact duplicates removed), AED including VAT.
export function priceRows(list) {
  const seen = new Set(), rows = [];
  const sorted = [...(list || [])].sort((a, b) => String(a.job || "").localeCompare(String(b.job || "")) || (Number(a.aed_low) || 0) - (Number(b.aed_low) || 0));
  for (const p of sorted) {
    const n = normPrices([p])[0];
    if (!n) continue;
    const k = [p.job || p.item, p.model, n.low, n.high].join("|");
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push({ job: JOB_V2[p.job] || n.item || p.job, model: p.model || "", aed: n.low === n.high ? n.low.toLocaleString("en-US") : `${n.low.toLocaleString("en-US")}–${n.high.toLocaleString("en-US")}`,
      vat: n.vatNote ? "incl." : "not stated", when: dayMon(p.as_of || p.date || p.last_checked), owner: n.owner });
  }
  return rows;
}

// Website: no tracking parameters in the link, domain only on screen (Daniel 29 Dec).
export function cleanUrl(u) {
  try { const x = new URL(u); for (const k of [...x.searchParams.keys()]) if (/^(utm_|_ga$|_gl$|gclid$|fbclid$|msclkid$)/i.test(k)) x.searchParams.delete(k); return x.toString().replace(/\?$/, ""); } catch { return u; }
}
export const domainOf = (u) => String(u).replace(/^https?:\/\/(www\.)?/i, "").replace(/[/?#].*$/, "");
