// How far into its port's drawn sea does each world road leave? across(road, seaBearing) against
// half the drawn opening (1 = on the shore's line, 0 = straight out into the middle of the sea).
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { SEA_ARC_STRAIGHT } from "C:/projects/WorldMaker/src/engine/city/water";
const across = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const out: [number, string][] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (c.seaBearing === undefined || c.seaArc === undefined) continue;
    const open = Math.max(Math.PI / 3, Math.min(2 * Math.PI - Math.PI / 3, (Math.PI * c.seaArc) / SEA_ARC_STRAIGHT));
    for (const r of c.roads ?? []) out.push([across(r.bearing, c.seaBearing) / (open / 2), `${s}:${c.id}->${r.to}${c.otherSea ? " (two seas)" : ""}`]);
  }
}
out.sort((a, b) => a[0] - b[0]);
console.log(out.slice(0, 12).map(([v, k]) => `${k} ${v.toFixed(2)}`).join("\n"));
console.log("roads of ports", out.length, "under 0.5:", out.filter((x) => x[0] < 0.5).length, "under 0.6:", out.filter((x) => x[0] < 0.6).length);
