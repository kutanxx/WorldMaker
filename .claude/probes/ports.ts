// Throwaway: what a port plate gets wrong, counted over the 336 plates of twelve worlds.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { pointInPolygon, pointSegDist, polysOverlap, centroid } from "C:/projects/WorldMaker/src/engine/geometry";
import type { Point, Polygon, Polyline } from "C:/projects/WorldMaker/src/engine/geometry";

const counters: Record<string, { n: number; ex: string[] }> = {};
const hit = (name: string, k: string, note = "") => { const c = (counters[name] ??= { n: 0, ex: [] }); c.n++; if (c.ex.length < 6) c.ex.push(k + (note ? `(${note})` : "")); };
const stats: Record<string, number[]> = {};
const put = (name: string, v: number) => (stats[name] ??= []).push(v);
const pct = (a: number[], q: number) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
const edgeDist = (p: Point, poly: Polygon) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDist(p, poly[i], poly[(i + 1) % poly.length])); return d; };
// fraction of a polyline's length over land (not water), sampled every unit
const landShare = (line: Polyline, water: Parameters<typeof inWater>[0]) => {
  let n = 0, dry = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let k = 0; k < L; k++) { n++; if (!inWater(water, [a[0] + ((b[0] - a[0]) * k) / L, a[1] + ((b[1] - a[1]) * k) / L])) dry++; }
  }
  return n ? dry / n : 0;
};
const seaOf = (L: ReturnType<typeof generateCityLayout>) => ({ kind: L.water.kind, bodies: L.water.bodies.slice(0, 1), bridges: [] as [Point, Point][] });

let ports = 0, plates = 0;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    plates++;
    if (!c.coastal) continue;
    const L = generateCityLayout(cityContext(c), s);
    const k = `${s}:${c.id}`;
    ports++;
    const H = L.harbor;
    if (!H) { hit("port without a harbour", k); continue; }
    const sea = seaOf(L);
    // the quay: how far its points stand from the sea
    const q = H.quay;
    const gaps: number[] = [];
    for (let i = 0; i + 1 < q.length; i++) for (let t = 0; t <= 4; t++) {
      const p: Point = [q[i][0] + ((q[i + 1][0] - q[i][0]) * t) / 4, q[i][1] + ((q[i + 1][1] - q[i][1]) * t) / 4];
      let d = Infinity;
      for (const b of sea.bodies) d = Math.min(d, pointInPolygon(p, b) ? 0 : edgeDist(p, b));
      gaps.push(d);
    }
    const med = pct(gaps, 0.5), max = Math.max(...gaps);
    put("quay: median gap to the sea", med);
    put("quay: widest gap to the sea", max);
    if (med > 8) hit("quay stands off the water (median gap > 8)", k, med.toFixed(0));
    // piers over land
    for (const p of H.piers) { const f = landShare(p, sea); const len = p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); put("pier: land length", f * len); if (f * len > 6) { hit("pier runs over more than 6 of land", k, (f * len).toFixed(1)); break; } }
    // breakwater over land
    const bw = landShare(H.breakwater, sea); put("breakwater: share over land", bw);
    if (bw > 0.1) hit("breakwater over land >10%", k, bw.toFixed(2));
    // wharves: how far from the water
    for (const wf of H.wharves) {
      let d = Infinity;
      for (const p of wf) for (const b of sea.bodies) d = Math.min(d, pointInPolygon(p, b) ? 0 : edgeDist(p, b));
      put("wharf: gap to the sea", d);
      if (d > 6) { hit("warehouse stands off the water (> 6)", k, d.toFixed(0)); break; }
    }
    // the harbour's pieces against each other: a pier on the mole or another pier, a warehouse on a
    // pier or the mole, a boat on any of them
    const segSeg = (a: Point, b: Point, c: Point, d: Point) => { const o = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return (o(c, d, a) > 0) !== (o(c, d, b) > 0) && (o(a, b, c) > 0) !== (o(a, b, d) > 0); };
    const lineGap = (r1: Polyline, r2: Polyline) => { let g = Infinity; for (let i = 0; i + 1 < r1.length; i++) for (let j = 0; j + 1 < r2.length; j++) { if (segSeg(r1[i], r1[i + 1], r2[j], r2[j + 1])) return 0; g = Math.min(g, pointSegDist(r1[i], r2[j], r2[j + 1]), pointSegDist(r1[i + 1], r2[j], r2[j + 1]), pointSegDist(r2[j], r1[i], r1[i + 1]), pointSegDist(r2[j + 1], r1[i], r1[i + 1])); } return g; };
    for (const pr of H.piers) if (lineGap(pr, H.breakwater) < 2.5) { hit("pier on the mole", k); break; }
    for (let i = 0; i < H.piers.length; i++) for (let j = i + 1; j < H.piers.length; j++) if (lineGap(H.piers[i], H.piers[j]) < 3) hit("pier on a pier", k);
    for (const wf of H.wharves) for (const r of [...H.piers, H.breakwater]) if (wf.some((p) => r.some((_, i) => i + 1 < r.length && pointSegDist(p, r[i], r[i + 1]) < 1)) || r.some((q) => pointInPolygon(q, wf))) { hit("warehouse on a pier or the mole", k); break; }
    for (const b of H.boats) if ([...H.piers, H.breakwater].some((r) => r.some((_, i) => i + 1 < r.length && pointSegDist(b.at, r[i], r[i + 1]) < 1.5)) || H.wharves.some((wf) => pointInPolygon(b.at, wf))) { hit("boat on a pier, the mole or a warehouse", k); break; }
    put("piers per port", H.piers.length);
    // the docks ward: its edge to the sea
    const dock = L.wards.find((wd) => wd.type === "harbor");
    if (dock) { let d = Infinity; for (const p of dock.polygon) for (const b of sea.bodies) d = Math.min(d, pointInPolygon(p, b) ? 0 : edgeDist(p, b)); put("docks ward: gap to the sea", d); }
    else hit("port without a docks ward", k);
    // houses in the sea / streets into the sea
    const houses = L.wards.flatMap((wd) => wd.buildings);
    const wet = houses.filter((h) => inWater(sea, centroid(h))).length;
    if (wet) hit("house in the sea", k, String(wet));
    // boats on land, boats on piers
    for (const b of H.boats) if (!inWater(sea, b.at)) { hit("boat on land", k); break; }
    // the lighthouse in the water
    if (!inWater(sea, H.lighthouse)) hit("lighthouse on land", k);
    // sea side walled? a wall segment running along the water within 6
    if (L.wall) {
      let along = 0, tot = 0;
      for (const seg of L.wall.segments) for (let i = 0; i + 1 < seg.length; i++) {
        const m: Point = [(seg[i][0] + seg[i + 1][0]) / 2, (seg[i][1] + seg[i + 1][1]) / 2];
        tot++;
        let d = Infinity; for (const b of sea.bodies) d = Math.min(d, edgeDist(m, b));
        if (d < 6) along++;
      }
      if (along) hit("town wall runs along the sea (within 6)", k, `${along}/${tot}`);
    }
    // stretches of the town's edge left without a wall although they stand on dry land (> 8 from any water)
    if (L.wall) {
      const walled = (a: Point, b: Point) => L.wall!.segments.some((seg) => seg.some((q, i) => i + 1 < seg.length && Math.hypot(q[0] - a[0], q[1] - a[1]) < 0.01 && Math.hypot(seg[i + 1][0] - b[0], seg[i + 1][1] - b[1]) < 0.01));
      let open = 0, openLen = 0;
      for (let i = 0; i < L.boundary.length; i++) {
        const a = L.boundary[i], b = L.boundary[(i + 1) % L.boundary.length];
        if (walled(a, b) || walled(b, a)) continue;
        const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        let d = Infinity; for (const bd of L.water.bodies) d = Math.min(d, pointInPolygon(m, bd) ? 0 : edgeDist(m, bd));
        if (d > 8) { open++; openLen += Math.hypot(b[0] - a[0], b[1] - a[1]); }
      }
      put("unwalled edge on dry land: length", openLen);
      if (open) hit("town edge left unwalled on dry land (>8 from water)", k, openLen.toFixed(0));
    }
    // how much of the town touches the sea: boundary points within 3 of it
    const touch = L.boundary.filter((p) => { let d = Infinity; for (const b of sea.bodies) d = Math.min(d, pointInPolygon(p, b) ? 0 : edgeDist(p, b)); return d < 3; }).length;
    put("town outline points on the shore (<3)", touch);
    if (touch === 0) hit("town touches the sea nowhere", k);
    put("arch biome", c.biome);
  }
}
console.log(`plates ${plates}, ports ${ports}`);
for (const [name, c] of Object.entries(counters).sort((a, b) => b[1].n - a[1].n)) console.log(`${String(c.n).padStart(5)}  ${name}   e.g. ${c.ex.join(" ")}`);
console.log("--- p10 / median / p90 / max");
for (const [name, a] of Object.entries(stats).sort()) if (name !== "arch biome") console.log(`${name}: n=${a.length} ${pct(a, 0.1).toFixed(1)} / ${pct(a, 0.5).toFixed(1)} / ${pct(a, 0.9).toFixed(1)} / ${Math.max(...a).toFixed(1)}`);
const bio: Record<number, number> = {}; for (const b of stats["arch biome"] ?? []) bio[b] = (bio[b] ?? 0) + 1; console.log("port biomes", JSON.stringify(bio));
