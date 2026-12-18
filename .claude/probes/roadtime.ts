// If the world map drew its roads, what would the map show at each year? The world page opens at
// year 0, when only the seats the world starts with stand (170 of 336 towns unfounded). Two readings:
//   A. the whole network (worldRoads.ts over every town), a road shown once both its ends stand
//   B. the network re-drawn among the towns standing that year (roadsBetweenTowns over them)
// For each: roads shown, standing towns with no road, pieces the standing towns fall into (towns on
// one landmass that the shown roads leave apart), and for B how many of the year's roads are gone
// by the next year looked at (a road that vanishes when a town is founded between its ends).
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { roadsBetweenTowns } from "C:/projects/WorldMaker/src/engine/worldRoads";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";

const YEARS = [0, 100, 200, 300, 500];
const sum: Record<string, number[]> = {};
const add = (k: string, v: number) => { (sum[k] ??= []).push(v); };
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const standsAt = (id: number, y: number) => (f.get(id) ?? 0) <= y;
  const g = w.grid;
  const mass = new Int32Array(g.count).fill(-1);
  let m = 0;
  for (let i = 0; i < g.count; i++) {
    if (w.terrain[i] === OCEAN || mass[i] >= 0) continue;
    const q = [i]; mass[i] = m;
    while (q.length) { const c = q.pop()!; for (const n of g.neighbors[c]) if (w.terrain[n] !== OCEAN && mass[n] < 0) { mass[n] = m; q.push(n); } }
    m++;
  }
  // pieces: components of (standing towns, shown roads) minus components of (standing towns, same land)
  const pieces = (ids: number[], edges: [number, number][]) => {
    const p = new Map(ids.map((i) => [i, i]));
    const find = (x: number): number => { while (p.get(x) !== x) x = p.get(x)!; return x; };
    for (const [a, b] of edges) p.set(find(a), find(b));
    const roadsComp = new Set(ids.map(find)).size;
    const lands = new Set(ids.map((i) => mass[w.cities[i].cell])).size;
    return roadsComp - lands;   // extra pieces the roads leave on land that is one
  };
  let prevB: Set<string> | null = null;
  for (const Y of YEARS) {
    const ids = w.cities.filter((c) => standsAt(c.id, Y)).map((c) => c.id);
    const standing = new Set(ids);
    // A
    const eA: [number, number][] = [];
    for (const c of w.cities) for (const r of c.roads ?? []) if (c.id < r.to && standing.has(c.id) && standing.has(r.to)) eA.push([c.id, r.to]);
    const lonelyA = ids.filter((i) => !eA.some(([a, b]) => a === i || b === i)).length;
    add(`A ${Y} roads`, eA.length); add(`A ${Y} lonely`, lonelyA); add(`A ${Y} pieces`, pieces(ids, eA));
    // B
    const sub = ids.map((i) => w.cities[i]);
    const rb = roadsBetweenTowns(g, w.heights, w.terrain, sub);
    const eB: [number, number][] = [];
    rb.forEach((rs, k) => rs.forEach((r) => { if (k < r.to) eB.push([sub[k].id, sub[r.to].id]); }));
    const lonelyB = ids.filter((i) => !eB.some(([a, b]) => a === i || b === i)).length;
    add(`B ${Y} roads`, eB.length); add(`B ${Y} lonely`, lonelyB); add(`B ${Y} pieces`, pieces(ids, eB));
    const keyB = new Set(eB.map(([a, b]) => `${a}-${b}`));
    if (prevB) add(`B ${Y} gone since prev`, [...prevB].filter((k) => !keyB.has(k)).length);
    prevB = keyB;
    add(`${Y} standing`, ids.length);
  }
}
const tot = (k: string) => (sum[k] ?? []).reduce((a, b) => a + b, 0);
for (const Y of YEARS) {
  console.log(`year ${Y}: towns standing ${tot(`${Y} standing`)}`);
  console.log(`   A whole network: roads shown ${tot(`A ${Y} roads`)}/344, standing towns with no road ${tot(`A ${Y} lonely`)}, extra pieces ${tot(`A ${Y} pieces`)}`);
  console.log(`   B re-drawn:      roads ${tot(`B ${Y} roads`)}, no road ${tot(`B ${Y} lonely`)}, extra pieces ${tot(`B ${Y} pieces`)}${Y ? `, gone since the year before ${tot(`B ${Y} gone since prev`)}` : ""}`);
}
