import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const deg = (a?: number) => (a === undefined ? "   -" : ((a * 180) / Math.PI).toFixed(0).padStart(4));
const t: Record<string, number> = {};
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (!c.onMountain) continue;
    const L = generateCityLayout(cityContext(c), s);
    t[c.relief!] = (t[c.relief!] ?? 0) + 1;
    console.log(`${s}:${String(c.id).padEnd(2)} ${String(c.relief).padEnd(6)} rb${deg(c.reliefBearing)} mb${deg(c.mountainBearing)} now ${L.archetype.id}${c.river ? " (river)" : ""}`);
  }
}
console.log(t);
