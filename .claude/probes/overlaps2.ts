// Throwaway: the country and the gate hamlets against the highways, the water, the mountains, the town and each other.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { overlapsWater, inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { inMountains } from "C:/projects/WorldMaker/src/engine/city/mountain";
import { pointInPolygon, pointSegDist, polysOverlap, segmentsIntersect, bbox } from "C:/projects/WorldMaker/src/engine/geometry";
import type { Point, Polygon, Polyline } from "C:/projects/WorldMaker/src/engine/geometry";

const counters: Record<string, { n: number; ex: string[] }> = {};
const hit = (name: string, k: string) => { const c = (counters[name] ??= { n: 0, ex: [] }); c.n++; if (c.ex.length < 6) c.ex.push(k); };
const edgeDist = (p: Point, poly: Polygon) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDist(p, poly[i], poly[(i + 1) % poly.length])); return d; };
const polyLineDist = (poly: Polygon, line: Polyline): number => {
  let d = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    if (pointInPolygon(a, poly) || pointInPolygon(b, poly)) return 0;
    for (let j = 0; j < poly.length; j++) {
      const p = poly[j], q = poly[(j + 1) % poly.length];
      if (segmentsIntersect(a, b, p, q)) return 0;
      d = Math.min(d, pointSegDist(p, a, b), pointSegDist(a, p, q), pointSegDist(b, p, q));
    }
  }
  return d;
};
// does the line run THROUGH the polygon's interior (deeper than `depth` from its edge)?
const runsThrough = (poly: Polygon, line: Polyline, depth: number) => {
  const b = bbox(poly);
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], c = line[i + 1];
    if (Math.max(a[0], c[0]) < b.minX || Math.min(a[0], c[0]) > b.maxX || Math.max(a[1], c[1]) < b.minY || Math.min(a[1], c[1]) > b.maxY) continue;
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1])));
    for (let k = 0; k <= n; k++) { const p: Point = [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n]; if (pointInPolygon(p, poly) && edgeDist(p, poly) > depth) return true; }
  }
  return false;
};
let plates = 0;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    const k = `${s}:${c.id}`;
    plates++;
    const cs = L.countryside;
    const open: [string, Polygon][] = [
      ...cs.fields.map((f) => ["field", f.polygon] as [string, Polygon]),
      ...cs.pastures.map((p) => ["pasture", p.fence] as [string, Polygon]),
      ...cs.orchards.map((o) => ["orchard", o.polygon] as [string, Polygon]),
      ...cs.gardens.map((g) => ["garden", g] as [string, Polygon]),
      ...cs.villages.map((v) => ["hamlet green", v.green] as [string, Polygon]),
    ];
    const built: [string, Polygon][] = [
      ...cs.villages.flatMap((v) => v.houses.map((h) => ["hamlet house", h] as [string, Polygon])),
      ...cs.farmsteads.flatMap((f) => [["farmhouse", f.house] as [string, Polygon], ["barn", f.barn] as [string, Polygon]]),
      ...L.suburbs.map((h) => ["gate house", h] as [string, Polygon]),
    ];
    const highways = L.suburbRoads;
    for (const [nm, p] of open) {
      if (highways.some((r) => runsThrough(p, r, 1))) { hit(`highway runs through a ${nm}`, k); }
      if (overlapsWater(L.water, p)) hit(`${nm} in the water`, k);
      if (p.some((q) => inMountains(L.mountains, q))) hit(`${nm} on the mountain`, k);
      if (p.some((q) => pointInPolygon(q, L.boundary))) hit(`${nm} inside the town wall`, k);
    }
    for (const [nm, p] of built) {
      if (highways.some((r) => polyLineDist(p, r) < 0.8)) hit(`${nm} on a highway`, k);
      if (overlapsWater(L.water, p)) hit(`${nm} in the water`, k);
      if (p.some((q) => inMountains(L.mountains, q))) hit(`${nm} on the mountain`, k);
      if (p.some((q) => pointInPolygon(q, L.boundary))) hit(`${nm} inside the town wall`, k);
      for (const [on, op] of open) if (on !== "hamlet green" && polysOverlap(p, op)) { hit(`${nm} on a ${on}`, k); break; }
      void 0;
    }
    const kindOf = new Map<Polygon, string>(); for (const f of cs.farmsteads) { kindOf.set(f.house, f.kind); kindOf.set(f.barn, f.kind); }
    for (let i = 0; i < built.length; i++) for (let j = i + 1; j < built.length; j++) if (polysOverlap(built[i][1], built[j][1])) { hit(`${built[i][0]} on a ${built[j][0]}${kindOf.get(built[i][1]) === "caravanserai" && kindOf.get(built[j][1]) === "caravanserai" ? " (caravanserai gate block, by design)" : ""}`, k); }
    // open ground on open ground (fields are laid edge to edge; count a real overlap only)
    for (let i = 0; i < open.length; i++) for (let j = i + 1; j < open.length; j++) {
      const a = open[i][1], b = open[j][1];
      if (!polysOverlap(a, b)) continue;
      // deep overlap: a vertex of one well inside the other
      if (a.some((q) => pointInPolygon(q, b) && edgeDist(q, b) > 1) || b.some((q) => pointInPolygon(q, a) && edgeDist(q, a) > 1)) hit(`${open[i][0]} on a ${open[j][0]}`, k);
    }
    // the moat and highways against the town's houses
    // bridges: a highway over water without a bridge is in the audit already
    // mills and trades by the water: in it?
    for (const o of L.outworks) if (inWater(L.water, o.at)) hit(`${o.type} standing in the water`, k);
    for (const t of L.riversideTrades) if (inWater(L.water, t.at)) hit(`${t.kind} standing in the water`, k);
  }
}
console.log(`plates: ${plates}`);
for (const [name, c] of Object.entries(counters).sort((a, b) => b[1].n - a[1].n)) console.log(`${String(c.n).padStart(5)}  ${name}   e.g. ${c.ex.join(" ")}`);
