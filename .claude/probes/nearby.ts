// The plate's "Nearby" row (cityFacts: the three nearest towns as the crow flies) against the world's
// roads (worldRoads.ts): how many entries are across the water (no way over land), how many are on
// the same land but not a road neighbour, and how many road neighbours — the towns the plate's gates
// are named for — the row leaves out.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";

let towns = 0, entries = 0, across = 0, townsAcross = 0, sameLandNoRoad = 0, roadEnds = 0, roadNotListed = 0, townsRoadNotListed = 0;
const hops: Record<string, number> = {};
const acrossList: string[] = [];
const kmPerUnit = 3; // only for the report; the probe compares ranks, not km
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const g = w.grid;
  // landmass of every land cell (BFS over non-ocean cells)
  const mass = new Int32Array(g.count).fill(-1);
  let m = 0;
  for (let i = 0; i < g.count; i++) {
    if (w.terrain[i] === OCEAN || mass[i] >= 0) continue;
    const q = [i]; mass[i] = m;
    while (q.length) { const c = q.pop()!; for (const n of g.neighbors[c]) if (w.terrain[n] !== OCEAN && mass[n] < 0) { mass[n] = m; q.push(n); } }
    m++;
  }
  // hops over the road graph
  const hop = (a: number, b: number) => {
    const d = new Map<number, number>([[a, 0]]); const q = [a];
    while (q.length) { const c = q.shift()!; if (c === b) return d.get(c)!; for (const r of w.cities[c].roads ?? []) if (!d.has(r.to)) { d.set(r.to, d.get(c)! + 1); q.push(r.to); } }
    return Infinity;
  };
  for (const c of w.cities) {
    towns++;
    const near = w.cities.filter((o) => o.id !== c.id)
      .map((o) => ({ o, d: Math.hypot(o.x - c.x, o.y - c.y) })).sort((a, b) => a.d - b.d).slice(0, 3);
    const roadTo = new Set((c.roads ?? []).map((r) => r.to));
    let anyAcross = false;
    for (const { o, d } of near) {
      entries++;
      if (mass[o.cell] !== mass[c.cell]) { across++; anyAcross = true; acrossList.push(`${s}:${c.id}->${o.id} ${Math.round(d * kmPerUnit)}km`); continue; }
      if (!roadTo.has(o.id)) { sameLandNoRoad++; const h = hop(c.id, o.id); hops[String(h)] = (hops[String(h)] ?? 0) + 1; }
    }
    if (anyAcross) townsAcross++;
    const listed = new Set(near.map((n) => n.o.id));
    let missing = 0;
    for (const r of c.roads ?? []) { roadEnds++; if (!listed.has(r.to)) { roadNotListed++; missing++; } }
    if (missing) townsRoadNotListed++;
  }
}
console.log(`towns ${towns}, Nearby entries ${entries}`);
console.log(`across the water (no way over land): ${across} entries, in ${townsAcross} towns`);
console.log(`same land, not a road neighbour: ${sameLandNoRoad} — hops over the roads ${JSON.stringify(hops)}`);
console.log(`road ends ${roadEnds} (roads ${roadEnds / 2}); road neighbours the row leaves out: ${roadNotListed}, in ${townsRoadNotListed} towns`);
console.log("across, first 12:", acrossList.slice(0, 12).join(" | "));
