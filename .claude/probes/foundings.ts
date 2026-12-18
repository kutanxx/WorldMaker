// When are towns founded? The world page opens at year 0 and its town list shows every town.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
const years: number[] = [];
let total = 0, atZero = 0, capitalsLate = 0, neverFounded = 0;
const perWorld: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const steps = h.snapshots.map((x) => x.year);
  let late = 0;
  for (const c of w.cities) {
    total++;
    const y = f.get(c.id);
    if (y === undefined) { neverFounded++; continue; }  // not in the chronicle: on the map from year 0
    if (y > 0) { late++; atZero++; years.push(y); if (c.isCapital) capitalsLate++; }
  }
  perWorld.push(`${s}:${late}/${w.cities.length}`);
  if (s === 1) console.log("snapshot years", steps.slice(0, 5).join(","), "...", steps.slice(-2).join(","), "n", steps.length);
}
years.sort((a, b) => a - b);
const q = (p: number) => years[Math.min(years.length - 1, Math.floor(p * years.length))];
console.log(`towns ${total}, unfounded at year 0: ${atZero}, not in the chronicle: ${neverFounded}, capitals founded late: ${capitalsLate}`);
console.log("per world", perWorld.join(" "));
console.log(`founding year of the late ones: p10 ${q(0.1)} p25 ${q(0.25)} median ${q(0.5)} p75 ${q(0.75)} p90 ${q(0.9)} max ${years[years.length - 1]}`);
for (const Y of [0, 50, 100, 200, 300, 400, 500]) console.log(`  still unfounded at ${Y}: ${years.filter((y) => y > Y).length}`);
