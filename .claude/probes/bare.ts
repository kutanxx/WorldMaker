// A4's two bare wards: where they are and what shape (area, bbox, thinness)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { clipToConvex, pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
type P = [number, number];
for (const [s, id, type] of [[3, 8, "market"], [11, 15, "slum"]] as const) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const L = generateCityLayout(cityContext(w.cities[id]), s);
  for (const wd of L.wards) {
    if (wd.type !== type || wd.buildings.length) continue;
    const vis = clipToConvex(L.boundary as P[], wd.polygon as P[]) as P[];
    const xs = vis.map((p) => p[0]), ys = vis.map((p) => p[1]);
    let dry = 0, all = 0;
    for (let y = Math.min(...ys); y < Math.max(...ys); y += 1) for (let x = Math.min(...xs); x < Math.max(...xs); x += 1) { if (!pointInPolygon([x, y], vis)) continue; all++; if (!inWater(L.water, [x, y])) dry++; }
    console.log(`${s}:${id} ${w.cities[id].name} ${L.archetype.id} ${type}: visible area ${all}, dry ${dry}, bbox ${Math.min(...xs).toFixed(0)},${Math.min(...ys).toFixed(0)} - ${Math.max(...xs).toFixed(0)},${Math.max(...ys).toFixed(0)}, label ${JSON.stringify(L.labels.find((l) => l.type === type))}`);
  }
}
