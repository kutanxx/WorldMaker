import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const r: number[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    if (L.archetype.id !== "bridgeTown" || c.riverBearing === undefined) continue;
    const f = c.riverBearing, B = L.boundary;
    const extent = (a: number) => { const t = B.map((p) => (p[0] - 230) * Math.cos(a) + (p[1] - 230) * Math.sin(a)); return Math.max(...t) - Math.min(...t); };
    r.push(extent(f + Math.PI / 2) / extent(f));
  }
}
r.sort((a, b) => a - b);
console.log("n", r.length, "min", r[0].toFixed(2), "p10", r[Math.floor(r.length * 0.1)].toFixed(2), "median", r[r.length >> 1].toFixed(2), "max", r[r.length - 1].toFixed(2), "under 1:", r.filter((x) => x < 1).length);
