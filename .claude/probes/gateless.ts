import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const none: string[] = []; let min = Infinity;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) { const L = generateCityLayout(cityContext(c), s); const n = L.wall?.gates.length ?? -1; min = Math.min(min, n); if (n === 0) none.push(`${s}:${c.id}`); }
}
console.log(`fewest gates on a walled plate: ${min}; gateless: ${none.join(" ") || "none"}`);
