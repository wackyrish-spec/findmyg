// Real sentences people type into the search box, and what must come first. Runs on the built site after every build.
// A wrong car is worse than no answer: it is saved and carried onto later pages.
import fs from "node:fs";
import { makeSearch } from "../src/scripts/search.js";
const html = fs.readFileSync("dist/index.html", "utf8");
const DATA = JSON.parse(html.match(/id="picker-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const IDX = JSON.parse(fs.readFileSync("dist/search-index.json", "utf8"));
const { find, searchCars } = makeSearch(DATA, () => IDX);
const key = (x) => (!x ? "none" : x.type === "problem" ? x.slug : x.type === "car" ? [x.make, x.model].filter(Boolean).join(" ") : x.type);
const FIRST = {
  "ac-not-cold": ["ac weak in the morning", "my ac is weak", "ac", "a/c", "AC", "a.c. not cold", "ac not cold", "air con not working", "my car ac is not working", "car ac blowing hot air", "aircon"],
  "noise-over-bumps": ["my car is making a weird sound", "engine sound loud", "clicking noise when turning", "my car makes a noise", "car making noise", "noise", "knocking sound", "clunk over bumps", "suspension"],
  "brakes-noise": ["my brakes feel soft", "there's a squeal when I turn", "brakes squeaking", "brake noise", "noise when braking", "brakes"],
  "wont-start": ["car won't turn on", "car not starting in the morning", "my car stalls", "my car battery keeps dying", "my car wont start", "car won't start", "car broke down", "battery dead", "car dead", "car wont go", "battery"],
  "warning-light": ["engine light", "check engine light on", "warning light", "no power", "my car is slow"],
  "overheating": ["radiator leak", "coolant low", "car overheating", "temperature high", "car hot"],
  "oil-leak": ["oil leak", "car leaking oil"],
  "gearbox-jerks": ["car jerks when I accelerate", "gear stuck", "gearbox jerking", "gear slipping"],
  "steering": ["car pulls to left", "steering wheel shaking", "car shaking at high speed"],
  "service-due": ["service light on", "need a service", "car service", "oil change"],
  "dents-scratches": ["scratch on my car", "car paint"],
  // Said honestly instead of guessing.
  none: ["flat tyre", "flat tire", "tyres", "puncture", "burning smell", "white smoke", "something wrong with my car", "car", "my car", "car smells like petrol", "window not working", "scratch on door"],
  "Porsche 911": ["911", "my car 911", "carrera", "996"],
  "Porsche Cayenne": ["cayenne", "porshe cayene"], "BMW 3 Series": ["e30 bmw", "e90 335i"], "Nissan Patrol": ["patrol", "patrol y62"],
  "Mercedes-Benz A-Class": ["a class"], "Mercedes-Benz C-Class": ["c200", "merc c class"], "Hyundai Accent": ["accent"], Fiat: ["fiat"], BMW: ["bmw"], "Audi A3": ["a3"],
  garage: ["sss garage", "german motec", "octain"], 
};
// Car plus problem: the problem first, and the car in the list too.
const BOTH = [["cayenne ac not cold", "ac-not-cold", "Porsche Cayenne"], ["Cayenne coolant leak", "overheating", "Porsche Cayenne"], ["patrol overheating", "overheating", "Nissan Patrol"], ["x5 oil leak", "oil-leak", "BMW X5"],
  ["merc c class shaking", "steering", "Mercedes-Benz C-Class"], ["g class ac", "ac-not-cold", "Mercedes-Benz G-Class"], ["golf gti jerking", "gearbox-jerks", "Volkswagen Golf GTI"], ["bmw noise", "noise-over-bumps", "BMW"], ["lc200 noise", "noise-over-bumps", "Toyota Land Cruiser"]];
const bad = [];
let n = 0;
for (const [want, qs] of Object.entries(FIRST)) for (const q of qs) { n++; const got = key(find(q)[0]); if (got !== want) bad.push(`"${q}": wanted ${want}, got ${got}`); }
for (const [q, prob, carName] of BOTH) { n++; const r = find(q); if (key(r[0]) !== prob || !r.some((x) => key(x) === carName)) bad.push(`"${q}": wanted ${prob} + ${carName}, got ${r.slice(0, 4).map(key).join(", ")}`); }
// Every car we list can still be found by its own name.
for (const c of DATA.rows) { n++; const q = `${c.make} ${c.model}`; if (!searchCars(q).some((x) => x.make === c.make && x.model === c.model)) bad.push(`"${q}": car not found`); }
if (bad.length) { console.error(`check-search: ${bad.length} of ${n} wrong\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log(`check-search: ${n} searches give the right first answer`);
