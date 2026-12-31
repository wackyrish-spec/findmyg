// The search box's brain: cars, problems, garages and areas from what people really type.
// Pure functions, no DOM, so scripts/check-search.mjs can test real sentences on every build.
export const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// Typo-tolerant word match: prefix, or one edit away for words of 4+ letters.
function near(a, b) {
  if (b.startsWith(a)) return true;
  if (a.length < 4) return false;
  // A typo while still typing: compare with the same-length start of the word.
  if (a.length >= 5 && b.length > a.length + 1) b = b.slice(0, a.length);
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}
const PSTOP = new Set("my the a an is it its car cars vehicle when in on of and to with problem problems issue issues dubai please help why what i im getting get got has have keeps keep very bit there some something wrong do does make makes making need needs me at going not working works work".split(" "));
// Everyday words in a car problem. They must never be read as a misspelt or half-typed car ("flat" is not Fiat, "petrol" is not Patrol).
const PLAIN = new Set("flat squeal squeak squeaking squealing petrol fuel high low hot cold warm slow smoke smell burning light lights door window key wheel wheels tyre tyres tire tires puncture speed left right side front rear back broke broken down dead stuck start starting stop stopping loud sound noise noisy air oil leak leaking water power paint service repair change check pump gas belt seat roof lock horn wiper wipers mirror glass bumper engine battery brake brakes gear gears clutch steering".split(" "));
// "a/c", "a.c." and "air con" all mean ac.
const plainAc = (q) => q.replace(/\ba\s?[/.]\s?c\b\.?/gi, "ac").replace(/\bair\s?con(ditioning|ditioner)?\b/gi, "ac");
const pstem = (w) => w.replace(/(ing|ed|es|s)$/, "");
const problemWords = (q) => norm(q).split(" ").filter((t) => t && !PSTOP.has(t) && t.length > 1);
// Short names people type for a make.
const MAKE_ALIAS = { "Mercedes-Benz": "merc mercedes benz mb", Volkswagen: "vw volkswagon", BMW: "beemer bimmer", "Land Rover": "rangie landrover lr", "Alfa Romeo": "alfa", Toyota: "", Chevrolet: "chevy" };
const makeWords = (m) => `${m} ${MAKE_ALIAS[m] || ""}`.toLowerCase().split(/[\s-]+/).filter(Boolean);
export function makeSearch(DATA, IDX = () => null) {
const BRANDS = [...new Set(DATA.rows.map((r) => r.make))];
// Problems: forgiving match (users type sentences like "my car won't start" or "brakes squeaking").
// Filler words are ignored, word endings are trimmed, typos allowed; best match first.
function problemScores(q) {
  const ptoks = problemWords(plainAc(q));
  if (!ptoks.length) return [];
  return (DATA.problems || []).map((p) => {
    const hay = norm(`${p.label} ${p.syn}`), words = hay.split(" ");
    const hit = ptoks.filter((t) => words.some((w) => t.length < 3 ? w === t : near(t, w) || near(pstem(t), w) || (pstem(t).length >= 4 && pstem(w).startsWith(pstem(t))))).length;
    return { p, score: ` ${hay} `.includes(` ${ptoks.join(" ")}${ptoks.join("").length < 3 ? " " : ""}`) ? 99 : hit / ptoks.length };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
}
// Edit distance of 2 or less.
function lev2(a, b) {
  if (Math.abs(a.length - b.length) > 2) return false;
  let prev = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] <= 2;
}
function searchOthers(q) {
  const nq = norm(plainAc(q)), toks = nq.split(" ").filter(Boolean);
  // Only filler typed so far ("my car"): nothing to look up yet.
  if (!toks.some((t) => !PSTOP.has(t))) return [];
  const out = [];
  // Problems: forgiving match (users type sentences like "my car won't start" or "brakes squeaking").
  // Filler words are ignored, word endings are trimmed, typos allowed; best match first.
  problemScores(q).filter((x) => x.score >= 0.6)
    .forEach(({ p }) => out.push({ type: "problem", label: p.label, slug: p.slug }));
  if (IDX() && IDX().garages) {
    const gm = (fn) => IDX().garages.forEach((g) => {
      const words = norm(g.n).split(" ");
      if (toks.every((t) => words.some((w) => fn(t, w)))) out.push({ type: "garage", label: g.n, slug: g.s, sub: g.d ? "Main dealer" : g.a });
    });
    gm(near);
    // Nothing found: allow two wrong letters in longer words ("octain" finds Octane).
    if (!out.some((x) => x.type === "garage")) gm((t, w) => near(t, w) || (t.length >= 6 && lev2(t, w.slice(0, t.length + 1))));
    IDX().areas.forEach((a) => { if (toks.every((t) => norm(a.n).split(" ").some((w) => near(t, w)))) out.push({ type: "area", label: a.n, slug: a.s }); });
  }
  return [...out.filter((x) => x.type === "problem").slice(0, 3), ...out.filter((x) => x.type === "garage").slice(0, 5), ...out.filter((x) => x.type === "area").slice(0, 2)];
}

// Find a make named anywhere in the typed words ("e30 bmw", "merc e class"). Returns the make and the other words.
function resolveMake(toks) {
  const all = [...new Set(DATA.rows.map((r) => r.make))];
  for (const m of all) {
    const name = norm(m).split(" "), al = (MAKE_ALIAS[m] || "").split(" ").filter(Boolean);
    if (name.every((w) => toks.includes(w))) return { make: m, rest: toks.filter((t) => !name.includes(t)) };
    const hit = toks.find((t) => al.includes(t) || (t.length >= 4 && !PLAIN.has(t) && name.length === 1 && near(t, name[0]) && Math.abs(t.length - name[0].length) <= 1));
    if (hit) return { make: m, rest: toks.filter((t) => t !== hit && !name.includes(t)) };
  }
  return null;
}
function searchCars(q) {
  q = plainAc(q).toLowerCase().replace(/\b(19[5-9]\d|20[0-3]\d)\b/, "").replace(/[^a-z0-9\s,.-]+/g, " ").trim();
  if (!q) return [];
  // "my car 911" is a search for 911; "car" alone is not a car. "a" stays: it is also A-Class.
  const toks = q.split(/[\s,-]+/).filter((t) => t && (t === "a" || !PSTOP.has(t)));
  if (!toks.length) return [];
  const out = [];
  BRANDS.forEach((b) => {
    const bl = makeWords(b).join(" ");
    if (b.toLowerCase().startsWith(q) || toks.every((t) => bl.split(" ").some((w) => w.startsWith(t)))) out.push({ make: b, model: "", code: "", years: "", score: 3, brandOnly: true, exact: toks.every((t) => bl.split(" ").includes(t)) });
    else if (toks.every((t) => bl.split(" ").some((w) => w.startsWith(t) || (!PLAIN.has(t) && near(t, w))))) out.push({ make: b, model: "", code: "", years: "", score: 2, brandOnly: true });
  });
  DATA.rows.forEach((c) => {
    const hay = [c.make, MAKE_ALIAS[c.make] || "", c.model, c.code, c.aliases].join(" ").toLowerCase();
    const words = hay.split(/[\s-]+/);
    let s = 0, exact = true;
    for (const t of toks) {
      if (c.code && c.code.toLowerCase() === t) s += 5;
      else if (words.includes(t)) s += 3;
      else if (words.some((w) => w.startsWith(t))) { s += 1; exact = false; }
      else if (t.length >= 4 && !PLAIN.has(t) && /^[a-z]+$/.test(t) && words.some((w) => near(t, w))) { s += 1; exact = false; } // one typo: "porshe cayene" (never on codes like w212)
      else { s = -1; break; }
    }
    // Classic generations sit below current ones unless their code was typed.
    if (s > 0) out.push({ ...c, exact, score: c.classic && !toks.includes((c.code || "").toLowerCase()) ? s - 0.5 : s });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}
// Car plus problem ("Cayenne coolant leak", "merc c class shaking"): the longest run of words that names a car, and the rest as a problem.
const mixed = (v) => {
  const w = plainAc(v).trim().split(/\s+/).filter((t) => norm(t) && !(PSTOP.has(norm(t)) && norm(t) !== "a"));
  for (let len = Math.min(4, w.length - 1); len > 0; len--) for (let i = 0; i + len <= w.length; i++) {
    const run = w.slice(i, i + len);
    if (run.some((t) => PLAIN.has(norm(t))) || run.join("").length < 2) continue;
    // Half-typed words only count from three letters.
    const cars = searchCars(run.join(" ")).filter((c) => c.exact || run.every((t) => t.length >= 3));
    if (!cars.length) continue;
    // One model named exactly: remember it, so the problem page sorts garages for that car.
    const known = cars.every((c) => c.exact && c.model && c.make === cars[0].make && c.model === cars[0].model) ? { make: cars[0].make, model: cars[0].model } : null;
    const probs = problemScores([...w.slice(0, i), ...w.slice(i + len)].join(" ")).filter((x) => x.score >= 0.5).slice(0, 3)
      .map(({ p }) => ({ type: "problem", label: p.label, slug: p.slug, car: known }));
    if (probs.length) return [...probs, ...cars.slice(0, 2).map((c) => ({ ...c, type: "car" }))];
  }
  return null;
};
const find = (v) => {
  const cars = searchCars(v).slice(0, 5).map((c) => ({ ...c, type: "car" })), others = searchOthers(v);
  // A half-typed car never outranks a problem named in full: "ac" is AC not cold before it is an Accent.
  const r = others[0]?.type === "problem" && !cars.some((c) => c.exact) ? [...others.filter((x) => x.type === "problem"), ...cars, ...others.filter((x) => x.type !== "problem")] : [...cars, ...others];
  // No car matched the whole text: look for a car inside it before settling for the problem alone.
  return cars.length || r.some((x) => x.type === "garage" || x.type === "area") ? r : mixed(v) || r;
};
return { searchCars, resolveMake, problemScores, problemWords, find };
}
