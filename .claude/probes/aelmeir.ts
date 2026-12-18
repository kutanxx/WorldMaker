import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const w = generateWorld({ ...DEFAULT_PARAMS, seed: 1 }).world;
const c = w.cities[22];
const l = generateCityLayout(cityContext(c), 1);
console.log("roads", JSON.stringify(c.roads), "gates", l.wall?.gates.length, "gateRoads", JSON.stringify(l.wall?.gateRoads), "suburbRoads", l.suburbRoads.length, "to", JSON.stringify(l.suburbRoadTo));
// over 12 worlds: towns with world roads whose plate draws no road out carrying any of them
let n = 0; const ex: string[] = [];
for (let s = 1; s <= 12; s++) { const W = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world; for (const t of W.cities) { if (!t.roads?.length) continue; const L = generateCityLayout(cityContext(t), s); const named = (L.suburbRoadTo ?? []).flat().length; if (!named) { n++; ex.push(`${s}:${t.id}(${L.archetype.id}, gates ${L.wall?.gates.length ?? 0}, outs ${L.suburbRoads.length}, gateRoads ${JSON.stringify(L.wall?.gateRoads?.map((g) => g.map((r) => r.to)))})`); } } }
console.log("towns with roads but no named road out:", n, ex.join(" | "));
