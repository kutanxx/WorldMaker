// seaBearingAt takes the mean of unit vectors to the nearest ring of sea cells. When those cells lie
// on opposite sides of the town the vectors cancel and the mean points nowhere in particular (1:22:
// sea at -145 and +25 averages to -60, where the world's roads run up an isthmus). For every port of
// worlds 1..12: how long is that mean (resultant / count), and where the short ones point.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
const deg = (r: number) => Math.round((r * 180) / Math.PI);
const Rs: number[] = [];
const rows: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const g = w.grid;
  for (const c of w.cities) {
    if (c.seaBearing === undefined) continue;
    const cx = g.points[c.cell * 2], cy = g.points[c.cell * 2 + 1];
    const seen = new Set<number>([c.cell]); let ring = [c.cell]; let sx = 0, sy = 0, found = 0, steps = 0;
    for (let step = 0; step < 4 && found === 0; step++) {
      const next: number[] = []; steps++;
      for (const a of ring) for (const n of g.neighbors[a]) {
        if (seen.has(n)) continue; seen.add(n); next.push(n);
        if (w.terrain[n] !== OCEAN) continue;
        const dx = g.points[n * 2] - cx, dy = g.points[n * 2 + 1] - cy, m = Math.hypot(dx, dy) || 1;
        sx += dx / m; sy += dy / m; found++;
      }
      ring = next;
    }
    const R = Math.hypot(sx, sy) / found;
    Rs.push(R);
    if (R < 0.6) rows.push(`${s}:${c.id} mean length ${R.toFixed(2)} of ${found} sea cells (ring ${steps}), bearing ${deg(c.seaBearing)} arc ${deg(c.seaArc ?? 0)}${c.otherSea ? " +other sea" : ""} roads ${(c.roads ?? []).map((r) => deg(r.bearing)).join("/")}`);
  }
}
Rs.sort((a, b) => a - b);
const q = (p: number) => Rs[Math.floor(p * (Rs.length - 1))].toFixed(2);
console.log(`ports ${Rs.length}: mean length min ${q(0)} p10 ${q(0.1)} p25 ${q(0.25)} median ${q(0.5)}; under 0.3 ${Rs.filter((r) => r < 0.3).length}, under 0.5 ${Rs.filter((r) => r < 0.5).length}, under 0.6 ${Rs.filter((r) => r < 0.6).length}`);
console.log(rows.join("\n"));
