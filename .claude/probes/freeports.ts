// The map's free-port diamonds (history.economicZones, one per zone town) are drawn from year 0, while the
// scrubber hides the towns the chronicle has not founded yet. How many diamonds stand where no town stands,
// year by year, over 12 worlds — and what does the chronicle say about those towns at year 0?
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { buildChronicle } from "C:/projects/WorldMaker/src/engine/chronicleLines";

const years = [0, 50, 100, 200, 300, 500];
const lone = new Map(years.map((y) => [y, 0]));
let zones = 0, worldsHit = 0;
const detail: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const founded = new Map(h.cityFoundings.map((f) => [f.cityId, f.year]));
  const townAt = new Map(w.cities.map((c) => [c.cell, c]));
  let hit = false;
  for (const z of h.economicZones) {
    zones++;
    const town = townAt.get(z.cell);
    const since = town ? founded.get(town.id) ?? 0 : Infinity;
    for (const y of years) if (since > y) lone.set(y, lone.get(y)! + 1);
    if (since > 0) {
      hit = true;
      const at0 = buildChronicle(w, h, "en").filter((l) => l.year === 0 && town && l.text.includes(town.name)).map((l) => l.text);
      detail.push(`world ${s}: zone at town ${town ? `${town.id} ${town.name}` : "(none)"} founded ${since}; year-0 lines naming it: ${at0.length ? at0.join(" / ") : "none"}`);
    }
  }
  if (hit) worldsHit++;
}
console.log(`free-port zones over 12 worlds: ${zones}; worlds with a diamond before its town: ${worldsHit}`);
console.log("diamonds standing where no town stands, by year:", JSON.stringify(Object.fromEntries(lone)));
for (const d of detail) console.log(" ", d);
