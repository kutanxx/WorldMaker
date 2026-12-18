// The plate's "Nearby" row as cityFacts builds it now, over worlds 1..12: entries across the water,
// road neighbours (the gates' towns) left out, towns with none, and how far road km runs past the
// crow's. (nearby.ts measured the old rule — the three nearest as the crow flies.)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
import { cityFacts } from "C:/projects/WorldMaker/src/ui/cityFacts";
import { KM_PER_UNIT } from "C:/projects/WorldMaker/src/ui/scaleBar";
import type { CityLayout } from "C:/projects/WorldMaker/src/engine/city";

const layout = { archetype: { id: "market" } } as unknown as CityLayout;   // only `kind` reads it
let towns = 0, entries = 0, across = 0, leftOut = 0, platesLeftOut = 0, lonely = 0, sizes: Record<number, number> = {};
const stretch: number[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const g = w.grid;
  const mass = new Int32Array(g.count).fill(-1);
  let m = 0;
  for (let i = 0; i < g.count; i++) {
    if (w.terrain[i] === OCEAN || mass[i] >= 0) continue;
    const q = [i]; mass[i] = m;
    while (q.length) { const c = q.pop()!; for (const n of g.neighbors[c]) if (w.terrain[n] !== OCEAN && mass[n] < 0) { mass[n] = m; q.push(n); } }
    m++;
  }
  for (const c of w.cities) {
    towns++;
    const f = cityFacts(w, c, layout, "en", KM_PER_UNIT);
    sizes[f.neighbours.length] = (sizes[f.neighbours.length] ?? 0) + 1;
    if (!c.roads?.length) lonely++;
    const listed = new Set(f.neighbours.map((n) => n.id));
    for (const n of f.neighbours) {
      entries++;
      const o = w.cities[n.id];
      if (mass[o.cell] !== mass[c.cell]) across++;
      if (c.roads?.length) stretch.push(n.km / (Math.hypot(o.x - c.x, o.y - c.y) * KM_PER_UNIT));
    }
    const missing = (c.roads ?? []).filter((r) => !listed.has(r.to)).length;
    leftOut += missing; if (missing) platesLeftOut++;
  }
}
stretch.sort((a, b) => a - b);
const q = (p: number) => stretch[Math.floor(p * (stretch.length - 1))].toFixed(2);
console.log(`towns ${towns}, Nearby entries ${entries}, row lengths ${JSON.stringify(sizes)}`);
console.log(`across the water: ${across}; road neighbours left out: ${leftOut} on ${platesLeftOut} plates; towns with no road (crow-flies fallback): ${lonely}`);
console.log(`road km / crow km: median ${q(0.5)} p90 ${q(0.9)} max ${q(1)}`);
