// Throwaway: every pair of drawn things that must not lie on each other, over 12 worlds x 28 plates.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import type { CityLayout } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon, pointSegDist, polysOverlap, segmentsIntersect, bbox } from "C:/projects/WorldMaker/src/engine/geometry";
import type { Point, Polygon, Polyline } from "C:/projects/WorldMaker/src/engine/geometry";

const counters: Record<string, { n: number; ex: string[] }> = {};
const hit = (name: string, k: string, note = "") => {
  const c = (counters[name] ??= { n: 0, ex: [] });
  c.n++;
  if (c.ex.length < 6) c.ex.push(k + (note ? `(${note})` : ""));
};
// distance from polygon to a polyline (0 if they cross or the line enters it)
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
const disc = (c: Point, r: number, n = 12): Polygon => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * Math.PI * 2) * r, c[1] + Math.sin((i / n) * Math.PI * 2) * r] as Point);
const box = (c: Point, hw: number, hh: number): Polygon => [[c[0] - hw, c[1] - hh], [c[0] + hw, c[1] - hh], [c[0] + hw, c[1] + hh], [c[0] - hw, c[1] + hh]];

let plates = 0;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L: CityLayout = generateCityLayout(cityContext(c), s);
    const k = `${s}:${c.id}`;
    plates++;
    const houses = L.wards.flatMap((wd) => wd.buildings);
    const roads: [Polyline, number][] = [
      ...L.mainRoads.map((r) => [r, 2.3] as [Polyline, number]),
      ...L.minorRoads.map((r) => [r, 1.3] as [Polyline, number]),
    ];
    // ---- the buildings a town has one of, against the roads drawn through their ward
    for (const m of L.landmarks) {
      for (const [r, half] of roads) if (polyLineDist(m.outline, r) < half) { hit(`${m.kind} building under a road`, k); break; }
      for (const t of L.features.trees) if (pointInPolygon(t, m.outline) || Math.min(...m.outline.map((_, i) => pointSegDist(t, m.outline[i], m.outline[(i + 1) % m.outline.length]))) < 2.2) { hit(`forest tree on the ${m.kind}`, k); break; }
      for (const p of L.parishChurches) if (pointInPolygon(p, m.outline) || Math.min(...m.outline.map((_, i) => pointSegDist(p, m.outline[i], m.outline[(i + 1) % m.outline.length]))) < 3) { hit(`parish church cross on the ${m.kind}`, k); break; }
    }
    // ---- the castle, against roads, trees and the harbour
    if (L.castle) {
      const ca = L.castle;
      const rings = [ca.innerWall, ...(ca.outerWall ? [ca.outerWall] : [])];
      const castleArea = ca.outerWall ?? ca.innerWall;
      for (const [r, half] of roads) {
        // a road running into the castle's walls or across its yard (the approach lane is its own)
        if (polyLineDist(ca.innerWall, r) < half + 2.2) { hit("road runs into the castle's enceinte", k); break; }
      }
      for (const [r, half] of roads) if (ca.outerWall && polyLineDist(ca.outerWall, r) < half + 1.7) { hit("road runs into a great castle's outer curtain", k); break; }
      for (const t of L.features.trees) if (pointInPolygon(t, castleArea)) { hit("forest tree inside the castle", k); break; }
      for (const p of L.parishChurches) if (pointInPolygon(p, castleArea)) { hit("parish church cross in the castle", k); break; }
      if (L.harbor) for (const wf of L.harbor.wharves) if (polysOverlap(wf, castleArea)) { hit("harbour wharf on the castle", k); break; }
      if (L.harbor) for (const pr of L.harbor.piers) if (polyLineDist(castleArea, pr) < 2.5) { hit("harbour pier on the castle", k); break; }
      if (L.harbor && polyLineDist(castleArea, L.harbor.breakwater) < 3) hit("breakwater on the castle", k);
      for (const g of L.wall?.gates ?? []) for (const r of rings) if (pointInPolygon(g, r)) { hit("town gate inside the castle", k); break; }
      // the gate block as drawn (a 4-wide core grown by 1.5 with its outline) against the castle's
      // towers (2.8*TS, outline 0.9) and walls (4.4 wide)
      const TS = Math.pow(ca.scale, 0.7);
      const core = (p: Point, g: Point) => Math.hypot(Math.max(Math.abs(p[0] - g[0]) - 2, 0), Math.max(Math.abs(p[1] - g[1]) - 2, 0));
      for (const g of L.wall?.gates ?? []) {
        let bad = "";
        for (const r of rings) {
          for (let i = 0; i < r.length; i++) {
            if (core(r[i], g) < 1.5 + 2.8 * TS + 0.45) bad = "castle tower on a town gate";
            else if (!bad && pointSegDist(g, r[i], r[(i + 1) % r.length]) < 3.5 + 2.2) bad = "castle wall on a town gate";
          }
        }
        if (bad) { hit(bad, k); break; }
      }
      void rings;
    }
    // ---- houses against the bridges drawn over them (a bridge is 5.4 wide)
    for (const [a, b] of L.water.bridges) {
      let bad = false;
      for (const h of houses) if (polyLineDist(h, [a, b]) < 2.7) { bad = true; break; }
      if (bad) { hit("house under a bridge", k); break; }
    }
    // ---- forest trees on the square, the market cross, the well, a road
    const plaza = L.wards.find((wd) => wd.type === "plaza");
    if (plaza && L.features.trees.some((t) => pointInPolygon(t, plaza.polygon))) hit("forest tree on the market square", k);
    for (const p of [L.marketCross, L.well]) if (p && L.features.trees.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < 4)) { hit("forest tree on the market cross/well", k); break; }
    // ---- towers on gates
    if (L.wall) for (const g of L.wall.gates) if (L.wall.towers.some((t) => Math.hypot(Math.max(Math.abs(t[0] - g[0]) - 2, 0), Math.max(Math.abs(t[1] - g[1]) - 2, 0)) < 1.5 + 3.0)) { hit("wall tower on a gate (outlines)", k); break; }
    // ---- the country: landmarks' and mills' footprints against the fields, pastures, orchards, hamlets, farms
    const cs = L.countryside;
    const patches: [string, Polygon][] = [
      ...cs.fields.map((f) => ["field", f.polygon] as [string, Polygon]),
      ...cs.pastures.map((p) => ["pasture", p.fence] as [string, Polygon]),
      ...cs.orchards.map((o) => ["orchard", o.polygon] as [string, Polygon]),
      ...cs.gardens.map((g) => ["garden", g] as [string, Polygon]),
      ...cs.villages.flatMap((v) => [["hamlet green", v.green] as [string, Polygon], ...v.houses.map((h) => ["hamlet house", h] as [string, Polygon])]),
      ...cs.farmsteads.flatMap((f) => [["farmhouse", f.house] as [string, Polygon], ["barn", f.barn] as [string, Polygon]]),
    ];
    const things: [string, Polygon][] = [];
    if (L.abbey) things.push(["abbey", disc(L.abbey.at, 8.5)]);
    if (L.cemetery) things.push(["cemetery", box(L.cemetery.at, 6, 6.5)]);
    if (L.leperHouse) things.push(["lazar house", disc(L.leperHouse.at, 7.8)]);
    if (L.fairground) things.push(["fairground", disc(L.fairground.at, 9)]);
    if (L.gallows) things.push(["gallows", box([L.gallows[0] + 2.5, L.gallows[1] - 1], 3, 5)]);
    for (const o of L.outworks) things.push([o.type, disc(o.at, o.type === "windmill" ? 4 : 3.2)]);
    for (const p of L.inns) things.push(["inn", box([p[0] + 1.4, p[1] - 0.3], 4.4, 2.8)]);
    for (const t of L.riversideTrades) things.push([t.kind, box(t.at, 2, 1.6)]);
    for (const bb of L.barbicans) for (const t of bb.towers) things.push(["barbican tower", disc(t, 2.6)]);
    for (const [tn, tp] of things) {
      for (const [pn, pp] of patches) if (polysOverlap(tp, pp)) { hit(`${tn} on a ${pn}`, k); break; }
      for (const sb of L.suburbs) if (polysOverlap(tp, sb)) { hit(`${tn} on a gate house`, k); break; }
      for (const r of L.suburbRoads) if (polyLineDist(tp, r) < 0.8) { hit(`${tn} on a road out of town`, k); break; }
    }
    for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) if (polysOverlap(things[i][1], things[j][1])) hit(`${things[i][0]} on the ${things[j][0]}`, k);
    // ---- the town under the plate's own name
    const b = bbox(L.boundary);
    if (b.minY < 46) hit("the town reaches under its own name's tablet", k, b.minY.toFixed(0));
  }
}
console.log(`plates: ${plates}`);
for (const [name, c] of Object.entries(counters).sort((a, b) => b[1].n - a[1].n)) console.log(`${String(c.n).padStart(5)}  ${name}   e.g. ${c.ex.join(" ")}`);
