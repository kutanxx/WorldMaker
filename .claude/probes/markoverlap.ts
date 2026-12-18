// census: do the ground marks (placed as points) overlap anything AS DRAWN? disc of the mark's drawn half-width
// against every polygon/line/point thing on the plate outside the town, over the 114 marked plates of worlds 1..12
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon, pointSegDist } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
const R: Record<string, number> = { marsh: 1.8, dune: 0.63, hummock: 2.2 };
const discHitsPoly = (p: P, r: number, poly: P[]) => {
  if (pointInPolygon(p, poly)) return true;
  for (let i = 0; i < poly.length; i++) if (pointSegDist(p, poly[i], poly[(i + 1) % poly.length]) < r) return true;
  return false;
};
const discHitsLine = (p: P, r: number, line: P[], half: number) => { for (let i = 0; i + 1 < line.length; i++) if (pointSegDist(p, line[i], line[i + 1]) < r + half) return true; return false; };
const near = (p: P, q: P, d: number) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
const cats: Record<string, number> = {}; const worst: Record<string, number> = {};
let plates = 0, marks = 0, hitMarks = 0;
const inc = (k: string, plate: string) => { cats[k] = (cats[k] ?? 0) + 1; worst[plate] = (worst[plate] ?? 0) + 1; };
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L: any = generateCityLayout(cityContext(c), s);
    const M = L.countryside.marks; if (!M) continue;
    plates++; const r = R[M.kind]; const plate = s + ":" + c.id + " " + M.kind;
    const cs = L.countryside;
    const polys: [string, P[]][] = [];
    for (const f of cs.fields) polys.push(["field", f.polygon]);
    for (const p of cs.pastures) polys.push(["pasture", p.fence]);
    for (const o of cs.orchards) polys.push(["orchard", o.polygon]);
    for (const g of cs.gardens) polys.push(["garden", g]);
    for (const f of cs.farmsteads) { polys.push(["farmstead", f.house], ["farmstead", f.barn]); if (f.yard) polys.push(["farmstead", f.yard]); }
    for (const v of cs.villages) { polys.push(["hamlet", v.green]); for (const h of v.houses) polys.push(["hamlet", h]); for (const cr of v.crofts) polys.push(["hamlet", cr]); if (v.pond) polys.push(["hamlet", v.pond]); }
    for (const sb of L.suburbs) polys.push(["suburb", sb]);
    for (const b of L.water.bodies) polys.push(["water", b]);
    polys.push(["town", L.boundary]);
    if (L.fairground) for (const st of L.fairground.stalls) polys.push(["fairground", st]);
    if (L.harbor) for (const wh of L.harbor.wharves) polys.push(["harbour", wh]);
    for (const m of L.mountains) { const poly = m.polygon ?? m.outline ?? m.outerEdge ?? null; if (poly) polys.push(["mountain", poly]); }
    const pts: [string, P, number][] = [];
    for (const t of cs.woods) pts.push(["tree", t, 3]);
    for (const o of L.outworks) pts.push(["mill", o.at, 3]);
    for (const i of L.inns) pts.push(["inn", i, 2]);
    if (L.abbey) pts.push(["abbey", L.abbey.at, 4]);
    if (L.cemetery) pts.push(["cemetery", L.cemetery.at, 4]);
    if (L.gallows) pts.push(["gallows", L.gallows, 1.5]);
    if (L.leperHouse) pts.push(["leper", L.leperHouse.at, 2.5]);
    for (const t of L.riversideTrades) pts.push(["trade", t.at, 1.8]);
    for (const b of L.barbicans) for (const t of b.towers) pts.push(["barbican", t, 2.2]);
    for (const v of cs.villages) pts.push(["chapel", v.chapel, 2]);
    const lines: [string, P[], number][] = [];
    for (const rd of L.suburbRoads) lines.push(["road", rd, 0.8]);
    if (L.wall) for (const seg of L.wall.segments) lines.push([L.wall.palisade ? "palisade" : "wall", seg, L.wall.palisade ? 0.9 : 2]);
    if (L.moat) for (const seg of L.moat) lines.push(["moat", seg, 2.5]);
    if (L.harbor) { lines.push(["harbour", L.harbor.breakwater, 1.5]); for (const pr of L.harbor.piers) lines.push(["harbour", pr, 0.8]); }
    for (const p of M.at) {
      marks++; let hit = false;
      for (const [k, poly] of polys) if (discHitsPoly(p, r, poly)) { inc(k, plate); hit = true; }
      for (const [k, q, d] of pts) if (near(p, q, r + d)) { inc(k, plate); hit = true; }
      for (const [k, line, half] of lines) if (discHitsLine(p, r, line, half)) { inc(k, plate); hit = true; }
      if (p[0] < r || p[1] < r || p[0] > L.bounds.w - r || p[1] > L.bounds.h - r) { inc("edge", plate); hit = true; }
      if (hit) hitMarks++;
    }
  }
}
console.log(JSON.stringify({ plates, marks, hitMarks, cats }, null, 1));
const w2 = Object.entries(worst).sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log("worst plates:", w2.map(([k, v]) => k + "=" + v).join(" | "));
