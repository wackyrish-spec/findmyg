// Guard (leadership 31 Dec): a garage page gives one "recommend" count. The verdict, the "In short" answer and the meta
// description must agree on how many owner discussions recommend the garage. Fails the build on a mismatch.
import { readFileSync, readdirSync, existsSync } from "node:fs";
const dir = "dist/garage";
const W = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const num = (x) => (W[x.toLowerCase()] ?? Number(x));
const bad = [];
let n = 0, withV = 0;
for (const slug of readdirSync(dir)) {
  const f = `${dir}/${slug}/index.html`;
  if (!existsSync(f)) continue;
  const h = readFileSync(f, "utf8").replace(/&#39;/g, "'");
  const lead = (h.match(/<div class="v2q lead">([\s\S]*?)<\/div>/) || [])[1] || "";
  const t = lead.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const v = /\b(\d+) [A-Za-z ]*discussions? recommends? it/.exec(t)?.[1] ?? "0";
  const short = ((h.match(/<h2>In short<\/h2><p>([^<]*)/) || [])[1] || "");
  const meta = ((h.match(/<meta name="description" content="([^"]*)/) || [])[1] || "");
  for (const [where, text] of [["In short", short], ["meta", meta]]) {
    for (const m of text.matchAll(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:owner |Reddit (?:and forum )?|forum )?discussions? (?:recommends?|that recommend)/gi))
      if (num(m[1]) !== Number(v)) bad.push(`${slug}: verdict ${v}, ${where} says "${m[0]}"`);
    for (const m of text.matchAll(/(?:recommends?(?: it)?|suggests?(?: it)?) in (\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:Reddit |forum |owner )?discussions?|\b(\d+|two|three|four|five|six|seven|eight|nine|ten) (?:Reddit |forum |owner )?discussions? \([^)]*\) (?:suggest|recommend)/gi))
      if (num(m[1] || m[2]) !== Number(v)) bad.push(`${slug}: verdict ${v}, ${where} says "${m[0]}"`);
  }
  n++; if (v !== "0") withV++;
}
if (bad.length) { console.error("check-garage-counts: recommend counts disagree:\n  " + bad.join("\n  ")); process.exit(1); }
// The verdict wording changed once and the guard read 0 everywhere: finding no verdicts at all is a failure too.
if (!withV) { console.error("check-garage-counts: no verdict counts found, the page wording changed"); process.exit(1); }
console.log(`check-garage-counts: ${n} garage pages agree on the recommend count`);
