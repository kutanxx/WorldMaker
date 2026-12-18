import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { inMountains } from "C:/projects/WorldMaker/src/engine/city/mountain";
const w = generateWorld({ ...DEFAULT_PARAMS, seed: 12 }).world;
const L = generateCityLayout(cityContext(w.cities[16]), 12);
for (const [i, r] of L.suburbRoads.entries()) {
  const hits: string[] = [];
  for (let k = 0; k + 1 < r.length; k++) { const a = r[k], b = r[k + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5); for (let j = 0; j <= n; j++) { const p: [number, number] = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]; if (inMountains(L.mountains, p)) hits.push(`leg${k}@${(Math.hypot(p[0] - r[0][0], p[1] - r[0][1])).toFixed(1)}`); } }
  console.log(i, JSON.stringify(r.map((q) => q.map((v) => +v.toFixed(1)))), "to", JSON.stringify(L.suburbRoadTo?.[i]), "rock at", hits.length ? `${hits[0]} .. ${hits[hits.length - 1]} (${hits.length} samples)` : "none");
}
