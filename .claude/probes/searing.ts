// One port's ring two cells out, bin by bin (36 bins of 10deg, from -180): ~ sea, . land, r a road's bearing
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
const [S, ID] = (process.env.PORT ?? "1:22").split(":").map(Number);
const w = generateWorld({ ...DEFAULT_PARAMS, seed: S }).world;
const g = w.grid, P = (i: number) => [g.points[2 * i], g.points[2 * i + 1]];
const c = w.cities[ID];
const [x, y] = P(c.cell);
const BINS = 36;
for (const depth of [1, 2, 3]) {
  const near = new Set<number>([c.cell]);
  let ring = [c.cell];
  for (let k = 0; k < depth; k++) { const nx: number[] = []; for (const a of ring) for (const n of g.neighbors[a]) if (!near.has(n)) { near.add(n); nx.push(n); } ring = nx; }
  near.delete(c.cell);
  const dist = new Array(BINS).fill(Infinity), sea = new Array(BINS).fill(false);
  for (const n of near) {
    const [px, py] = P(n); const d = Math.hypot(px - x, py - y);
    const b = Math.floor(((Math.atan2(py - y, px - x) + Math.PI) / (2 * Math.PI)) * BINS) % BINS;
    if (d < dist[b]) { dist[b] = d; sea[b] = w.terrain[n] === OCEAN; }
  }
  const roadBins = new Set((c.roads ?? []).map((r) => Math.floor(((r.bearing + Math.PI) / (2 * Math.PI)) * BINS) % BINS));
  let line = "";
  for (let b = 0; b < BINS; b++) line += dist[b] === Infinity ? " " : roadBins.has(b) ? (sea[b] ? "R" : "r") : sea[b] ? "~" : ".";
  console.log(`within ${depth} ring(s): |${line}|  (bin 0 = -180 W, 9 = -90 N, 18 = 0 E, 27 = 90 S)`);
}
console.log("seaBearing", Math.round((c.seaBearing! * 180) / Math.PI), "seaArc", Math.round((c.seaArc! * 180) / Math.PI), "roads", (c.roads ?? []).map((r) => Math.round((r.bearing * 180) / Math.PI)));
