// How sea routes (rule B) would follow the chronicle: (i) once both ports stand, or (ii) the roads'
// own rule (라) over roads + sea routes together — a route shows while it lies on the cheapest way
// between two standing towns. Also: does (ii) change which ROADS show, if roads were decided with it?
process.env.NOMAIN = "1";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { roadsInUse } from "C:/projects/WorldMaker/src/engine/worldRoads";
import { seaNet } from "./searoutes";
const SEA = Number(process.env.SEA ?? 1);   // a unit of sea costs this many units of flat road
const at = [0, 100, 200, 300, 500];
const sum: Record<string, number[]> = { both: at.map(() => 0), combined: at.map(() => 0), roadsNow: at.map(() => 0), roadsCombined: at.map(() => 0), all: at.map(() => 0) };
let lost = 0;
const w1: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const n = seaNet(w);
  const edges = [...w.roads.map((r) => ({ a: r.a, b: r.b, effort: r.effort, sea: false })), ...n.B.map(([a, b]) => ({ a, b, effort: SEA * n.sea(a, b), sea: true }))];
  let prev: boolean[] | null = null;
  for (const snap of h.snapshots) {
    const stands = (id: number) => (f.get(id) ?? 0) <= snap.year;
    const comb = roadsInUse(edges, stands);
    if (prev) for (let k = 0; k < comb.length; k++) if (prev[k] && !comb[k]) lost++;
    prev = comb;
    const i = at.indexOf(snap.year); if (i < 0) continue;
    sum.all[i] += n.B.length;
    sum.both[i] += n.B.filter(([a, b]) => stands(a) && stands(b)).length;
    sum.combined[i] += comb.filter((u, k) => u && edges[k].sea).length;
    sum.roadsNow[i] += roadsInUse(w.roads, stands).filter(Boolean).length;
    sum.roadsCombined[i] += comb.filter((u, k) => u && !edges[k].sea).length;
    if (s === 1) w1.push(`${snap.year}: both ${n.B.filter(([a, b]) => stands(a) && stands(b)).length} combined ${comb.filter((u, k) => u && edges[k].sea).length} roads ${roadsInUse(w.roads, stands).filter(Boolean).length}->${comb.filter((u, k) => u && !edges[k].sea).length}`);
  }
}
console.log(`SEA ${SEA}; years ${at.join("/")}`);
for (const [k, v] of Object.entries(sum)) console.log(`  ${k.padEnd(14)} ${v.join(" / ")}`);
console.log(`  edges that vanish in a later step (combined): ${lost}`);
console.log(`world 1: ${w1.join(" | ")}`);
