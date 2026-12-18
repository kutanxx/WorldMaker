import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
let forks = 0, gatesAll = 0; const ex: string[] = [];
for (let s = 1; s <= 3; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    const gr = L.wall?.gateRoads ?? [];
    gatesAll += L.wall?.gates.length ?? 0;
    const f = gr.filter((g) => g.length > 1).length;
    forks += f;
    if (f && ex.length < 8) ex.push(`${s}:${c.id} ${L.archetype.id} roads ${c.roads?.map((r) => w.cities[r.to].name).join("/")}`);
  }
}
console.log(`seeds 1-3: gates ${gatesAll}, forked gates ${forks}`); console.log(ex.join("\n"));
