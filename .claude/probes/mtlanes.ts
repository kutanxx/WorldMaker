// The lanes out of town are the only roads the plate draws outside its outline: how deep into the rock
// does a vertex of one go? (mtdir counts any vertex inside a mass)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon, pointSegDist } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
const depth = (p: P, poly: P[]) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDist(p, poly[i], poly[(i + 1) % poly.length])); return d; };
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    let worst = 0, n = 0;
    for (const r of L.suburbRoads as P[][]) for (const p of r) for (const m of L.mountains) if (pointInPolygon(p, m.polygon as P[])) { n++; worst = Math.max(worst, depth(p, m.polygon as P[])); }
    if (n) console.log(`${s}:${c.id} ${L.archetype.id}: ${n} lane vertices inside rock, deepest ${worst.toFixed(2)} units`);
  }
}
