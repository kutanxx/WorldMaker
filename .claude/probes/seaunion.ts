// The joint timeline rule with the roads kept as they are: a road shows while it is on the cheapest way
// between two standing towns over land (as now) OR with ships; a sea route while it is on one with ships.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { roadsInUse } from "C:/projects/WorldMaker/src/engine/worldRoads";
const N = Number(process.env.N ?? 12);
const at = [0, 100, 200, 300, 500];
const tot = { land: at.map(() => 0), union: at.map(() => 0), sea: at.map(() => 0) };
let vanish = 0, endOff = 0, w1 = "";
for (let s = 1; s <= N; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const all = [...w.roads, ...w.seaRoutes.map((r) => ({ a: r.a, b: r.b, effort: r.length }))];
  let prev: boolean[] | null = null;
  for (const snap of h.snapshots) {
    const stands = (id: number) => (f.get(id) ?? 0) <= snap.year;
    const land = roadsInUse(w.roads, stands), joint = roadsInUse(all, stands);
    const shown = [...w.roads.map((_, k) => land[k] || joint[k]), ...w.seaRoutes.map((_, k) => joint[w.roads.length + k])];
    if (prev) shown.forEach((u, k) => { if (prev![k] && !u) vanish++; });
    prev = shown;
    const i = at.indexOf(snap.year);
    if (i >= 0) { tot.land[i] += land.filter(Boolean).length; tot.union[i] += shown.slice(0, w.roads.length).filter(Boolean).length; tot.sea[i] += shown.slice(w.roads.length).filter(Boolean).length; }
    if (s === 1 && snap.year === 0) w1 = `world 1 year 0: roads ${land.filter(Boolean).length} -> ${shown.slice(0, w.roads.length).filter(Boolean).length}, sea ${shown.slice(w.roads.length).filter(Boolean).length}`;
  }
  endOff += prev!.filter((u) => !u).length;
}
console.log(`${N} worlds, years ${at.join("/")}`);
for (const [k, v] of Object.entries(tot)) console.log(`  ${k.padEnd(6)} ${v.join(" / ")}`);
console.log(`  ways taken away over the play: ${vanish}; ways not shown when every town stands: ${endOff}`);
console.log(w1);
