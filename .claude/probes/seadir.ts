// A port's plate draws its sea as an arc of `seaArc` (scaled so a straight coast is a half circle)
// centred on `seaBearing` — the mean direction of the NEAREST ring of sea cells. Where that nearest
// sea is off to one side of a wide arc (a port on a peninsula's tip with a cove beside it), the arc
// is centred wrong and can cover the land the world's roads leave over. For every port of worlds
// 1..12: the nearest-sea bearing vs the middle of the wet run it looks into, and the world roads
// that leave into the drawn sea under each.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
import { SEA_ARC_STRAIGHT } from "C:/projects/WorldMaker/src/engine/city/water";
const BINS = 36, OPEN_MIN = Math.PI / 3;
const binBearing = (b: number) => -Math.PI + ((b + 0.5) / BINS) * 2 * Math.PI;
const across = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const deg = (r: number) => Math.round((r * 180) / Math.PI);
let ports = 0, twoSea = 0, roadsAll = 0;
let inNow = 0, inCentre = 0, portsNow = 0, portsCentre = 0;
const diffs: number[] = [];
const rows: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const g = w.grid, P = (i: number) => [g.points[2 * i], g.points[2 * i + 1]];
  for (const c of w.cities) {
    if (c.seaBearing === undefined || c.seaArc === undefined) continue;
    ports++;
    if (c.otherSea) { twoSea++; continue; }
    const [x, y] = P(c.cell);
    const near = new Set<number>(g.neighbors[c.cell]);
    for (const n of g.neighbors[c.cell]) for (const m of g.neighbors[n]) near.add(m);
    near.delete(c.cell);
    const dist = new Array(BINS).fill(Infinity), sea = new Array(BINS).fill(false);
    for (const n of near) {
      const [px, py] = P(n); const d = Math.hypot(px - x, py - y);
      const b = Math.floor(((Math.atan2(py - y, px - x) + Math.PI) / (2 * Math.PI)) * BINS) % BINS;
      if (d < dist[b]) { dist[b] = d; sea[b] = w.terrain[n] === OCEAN; }
    }
    const wetAt = (b: number) => { for (let k = 0; k < BINS; k++) for (const j of [(b + k) % BINS, (b - k + BINS) % BINS]) if (dist[j] < Infinity) return sea[j]; return false; };
    const wet = Array.from({ length: BINS }, (_, b) => wetAt(b));
    const runs: number[][] = [];
    const start = wet.findIndex((v, b) => v && !wet[(b + BINS - 1) % BINS]);
    if (start >= 0) for (let i = 0; i < BINS; i++) { const b = (start + i) % BINS; if (!wet[b]) continue; if (i > 0 && wet[(b + BINS - 1) % BINS]) runs[runs.length - 1].push(b); else runs.push([b]); }
    else if (wet.every(Boolean)) runs.push([...Array(BINS).keys()]);
    const centreOf = (run: number[]) => { let sx = 0, sy = 0; for (const b of run) { sx += Math.cos(binBearing(b)); sy += Math.sin(binBearing(b)); } return Math.atan2(sy, sx); };
    // the run the nearest sea looks into (the longest, if the bearing falls in none)
    const mine = runs.find((r) => r.some((b) => across(binBearing(b), c.seaBearing!) <= Math.PI / BINS)) ?? runs.reduce((a, r) => (r.length > a.length ? r : a), runs[0] ?? []);
    const centre = mine.length ? centreOf(mine) : c.seaBearing;
    const d = across(centre, c.seaBearing);
    diffs.push(d);
    const open = Math.max(OPEN_MIN, Math.min(2 * Math.PI - OPEN_MIN, (Math.PI * c.seaArc) / SEA_ARC_STRAIGHT));
    let a = 0, b2 = 0;
    for (const r of c.roads ?? []) {
      roadsAll++;
      if (across(r.bearing, c.seaBearing) < open / 2) a++;
      if (across(r.bearing, centre) < open / 2) b2++;
    }
    inNow += a; inCentre += b2; if (a) portsNow++; if (b2) portsCentre++;
    if (a || b2 || d > Math.PI / 6) rows.push(`${s}:${c.id} arc ${deg(c.seaArc)} open ${deg(open)} runs ${runs.length} nearest ${deg(c.seaBearing)} centre ${deg(centre)} (off ${deg(d)}) roads ${(c.roads ?? []).map((r) => deg(r.bearing)).join("/")} in-sea now ${a} centred ${b2}`);
  }
}
diffs.sort((p, q) => p - q);
const q = (p: number) => deg(diffs[Math.floor(p * (diffs.length - 1))]);
console.log(`ports ${ports} (two seas ${twoSea}), one-sea ports ${diffs.length}: nearest vs run centre median ${q(0.5)} p90 ${q(0.9)} max ${q(1)}; over 30deg ${diffs.filter((d) => d > Math.PI / 6).length}`);
console.log(`roads of one-sea ports ${roadsAll}: leaving into the drawn sea now ${inNow} (${portsNow} ports), if centred on the run ${inCentre} (${portsCentre} ports)`);
console.log(rows.join("\n"));
