// Throwaway audit: measure plate defects over 12 seeds x 28 towns. Not part of the repo.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import type { CityLayout } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon, area, bbox, pointSegDist, clipToConvex, centroid, perimeter } from "C:/projects/WorldMaker/src/engine/geometry";
import type { Point, Polygon, Polyline } from "C:/projects/WorldMaker/src/engine/geometry";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { inMountains } from "C:/projects/WorldMaker/src/engine/city/mountain";

const SEEDS = Number(process.env.SEEDS ?? 12);
type Row = { k: string; L: CityLayout };
const rows: Row[] = [];
for (let s = 1; s <= SEEDS; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) rows.push({ k: `${s}:${c.id}`, L: generateCityLayout(cityContext(c), s) });
}

const counters: Record<string, { n: number; ex: string[] }> = {};
const hit = (name: string, k: string, note = "") => {
  const c = (counters[name] ??= { n: 0, ex: [] });
  c.n++;
  if (c.ex.length < 6) c.ex.push(k + (note ? `(${note})` : ""));
};
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToLines = (p: Point, lines: Polyline[]) => {
  let d = Infinity;
  for (const r of lines) for (let i = 0; i < r.length - 1; i++) d = Math.min(d, pointSegDist(p, r[i], r[i + 1]));
  return d;
};
const ringPts = (poly: Polygon, step = 1.5): Point[] => {
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
};
const edgeDist = (p: Point, poly: Polygon) => {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDist(p, poly[i], poly[(i + 1) % poly.length]));
  return d;
};
const iq = (poly: Polygon) => (4 * Math.PI * area(poly)) / perimeter(poly) ** 2; // 1 = disc

const stats: Record<string, number[]> = {};
const put = (name: string, v: number) => (stats[name] ??= []).push(v);

for (const { k, L } of rows) {
  const B = L.boundary;
  // ---------- castle ----------
  if (L.castle) {
    const ca = L.castle;
    const keepOut = ca.keep.filter((p) => !pointInPolygon(p, B)).length;
    if (keepOut > 0) hit("castle: keep corner outside town (clipped)", k, `${keepOut}/4`);
    if (ca.keep.every((p) => !pointInPolygon(p, B))) hit("castle: keep ENTIRELY outside town (invisible)", k);
    const inner = ringPts(ca.innerWall);
    // beyond the wall = outside the town AND more than half a unit off its line (the castle's wall
    // side is the town's outline now, so points ON it are not "outside")
    const beyond = (p: Point) => !pointInPolygon(p, B) && edgeDist(p, B) > 0.5;
    const innerOutFrac = inner.filter(beyond).length / inner.length;
    put("castle inner-wall share beyond the town wall", innerOutFrac);
    if (innerOutFrac > 0.01) hit("castle: enceinte runs beyond the town wall", k, innerOutFrac.toFixed(2));
    if (ca.outerWall) {
      const outer = ringPts(ca.outerWall);
      const f = outer.filter(beyond).length / outer.length;
      if (f > 0.01) hit("castle: outer curtain runs beyond the town wall", k, f.toFixed(2));
      // the bailey: on the TOWN side (points of the enceinte not on the town's outline), how far is
      // the curtain?
      let gap = Infinity;
      const ow = ca.outerWall;
      const townEdges = ow.map((a, i) => [a, ow[(i + 1) % ow.length]] as [Point, Point]).filter(([a, b]) => edgeDist([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], B) > 0.5);
      for (let i = 0; i < ca.innerWall.length; i++) {
        const a = ca.innerWall[i], b = ca.innerWall[(i + 1) % ca.innerWall.length];
        const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (edgeDist(m, B) <= 0.5) continue;
        for (const [c, d] of townEdges) gap = Math.min(gap, pointSegDist(m, c, d));
      }
      put("castle bailey depth (great, town side)", gap);
      if (gap < 6) hit("castle: bailey < 6 deep on the town side", k, gap.toFixed(1));
    }
    for (const p of ca.keep) if (!pointInPolygon(p, ca.innerWall) || edgeDist(p, ca.innerWall) < 3) { hit("castle: keep on or outside its enceinte", k); break; }
    put("castle yard IQ (4piA/P^2)", iq(ca.innerWall));
    if (iq(ca.innerWall) < 0.55) hit("castle: sliver enceinte (IQ<0.55)", k, iq(ca.innerWall).toFixed(2));
    const keepA = area(ca.keep), yardA = area(ca.innerWall);
    put("castle keep/yard area", keepA / yardA);
    // gate inside town?
    if (!pointInPolygon(ca.gate, B)) hit("castle: gate outside town", k);
    // does the TOWN wall run through the castle yard? sample wall segment points inside inner wall (inset 3)
    if (L.wall) {
      let inYard = 0, tot = 0;
      for (const s of L.wall.segments) for (let i = 0; i < s.length - 1; i++) {
        const n = Math.ceil(dist(s[i], s[i + 1]) / 2);
        for (let q = 0; q <= n; q++) { tot++; const p: Point = [s[i][0] + ((s[i + 1][0] - s[i][0]) * q) / n, s[i][1] + ((s[i + 1][1] - s[i][1]) * q) / n]; if (pointInPolygon(p, ca.innerWall) && edgeDist(p, ca.innerWall) > 3) inYard++; }
      }
      if (inYard > 0) hit("castle: town wall runs through castle yard", k, `${inYard}pts`);
    }
    // castle ward vs visible: how much of the castle ward lies outside the town
    const cw = L.wards.find((w) => w.type === "castle")!;
    const vis = clipToConvex(B, cw.polygon);
    const visFrac = vis.length >= 3 ? area(vis) / area(cw.polygon) : 0;
    put("castle ward visible share", visFrac);
    // label: a 18x8 box (a Korean/English name at the plate's 7 units) on the keep or on a wall line?
    const lab = L.labels.find((l) => l.type === "castle");
    if (lab) {
      const box: Point[] = [];
      // the name as the page measures it: "성채" at font 7 is 13.5 wide, 7.1 above its baseline and 2.1 below
      for (let x = -6.75; x <= 6.76; x += 1.35) for (const y of [-7.07, -4.5, -2, 0.5, 2.09]) box.push([lab.x + x, lab.y + y]);
      if (box.some((p) => pointInPolygon(p, ca.keep))) hit("castle: its name covers the keep", k);
      const onWallLine = box.some((p) => edgeDist(p, ca.innerWall) < 2.2);
      if (onWallLine) hit("castle: its name crosses the enceinte's line", k);
    }
    // annexes outside town
    for (const an of ca.annexes) if (an.some((p) => !pointInPolygon(p, B))) { hit("castle: annex corner outside town", k); break; }
  }
  // ---------- bridges ----------
  const drawnRoads: Polyline[] = [...L.suburbRoads];
  for (const [a, b] of L.water.bridges) {
    const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const inTown = pointInPolygon(a, B) || pointInPolygon(b, B) || pointInPolygon(m, B);
    if (!inTown && distToLines(a, drawnRoads) > 3 && distToLines(b, drawnRoads) > 3) hit("bridge: floating outside town (no road)", k, `len ${dist(a, b).toFixed(0)}`);
    put("bridge length", dist(a, b));
  }
  // bridges close to each other (inside town)
  for (let i = 0; i < L.water.bridges.length; i++) for (let j = i + 1; j < L.water.bridges.length; j++) {
    const [a, b] = L.water.bridges[i], [c, d] = L.water.bridges[j];
    const m1: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m2: Point = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    if (dist(m1, m2) < 25 && pointInPolygon(m1, B)) hit("bridge: two bridges <25 apart in town", k, dist(m1, m2).toFixed(0));
  }
  put("bridges per plate", L.water.bridges.length);
  // ---------- gates ----------
  if (L.wall) {
    for (const g of L.wall.gates) {
      const road = L.suburbRoads.find((r) => dist(r[0], g) < 0.5);
      if (!road) hit("gate: no road leaves it (gate to nowhere)", k);
      const nearSeaGate = L.wall.seaGates.some((sg) => dist(sg, g) < 10);
      if (nearSeaGate) hit("gate: sits at a wall end by the water", k);
    }
    put("gates per plate", L.wall.gates.length);
    // tower spacing along the wall
    let minGap = Infinity;
    for (const s of L.wall.segments) for (let i = 0; i < s.length - 1; i++) minGap = Math.min(minGap, dist(s[i], s[i + 1]));
    put("wall min tower gap", minGap);
    if (minGap < 6) hit("wall: towers < 6 apart", k, minGap.toFixed(1));
  }
  // ---------- buildings ----------
  let bTot = 0, bWet = 0, bOut = 0, bUnderMain = 0, bUnderMinor = 0, misAl = 0, alN = 0;
  for (const w of L.wards) {
    for (const b of w.buildings) {
      bTot++;
      const c = centroid(b);
      const wetV = b.filter((p) => inWater(L.water, p)).length;
      if (wetV >= 2 && !L.features.onStilts) bWet++;
      if (b.some((p) => !pointInPolygon(p, B))) bOut++;
      // road casing: main 4.6 wide, minor 2.6 wide, measured from centreline to any building vertex/edge sample
      const samp = ringPts(b, 1);
      if (samp.some((p) => distToLines(p, L.mainRoads) < 2.3)) bUnderMain++;
      else if (samp.some((p) => distToLines(p, L.minorRoads) < 1.3)) bUnderMinor++;
      // alignment: building's longest edge vs nearest ward edge direction (mod 90)
      let le = 0, ang = 0;
      for (let i = 0; i < b.length; i++) { const p = b[i], q = b[(i + 1) % b.length]; const l = dist(p, q); if (l > le) { le = l; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      let nd = Infinity, eang = 0;
      for (let i = 0; i < w.polygon.length; i++) { const p = w.polygon[i], q = w.polygon[(i + 1) % w.polygon.length]; const d = pointSegDist(c, p, q); if (d < nd) { nd = d; eang = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      let da = Math.abs(ang - eang) % (Math.PI / 2); da = Math.min(da, Math.PI / 2 - da);
      alN++; if (da > (15 * Math.PI) / 180) misAl++;
      put("building area", area(b));
    }
    const hasLandmark = (L as unknown as { landmarks?: { kind: string }[] }).landmarks?.some((m) => m.kind === w.type) ?? false;
    if (!["plaza", "park", "castle"].includes(w.type) && w.buildings.length === 0 && !hasLandmark) {
      const vis = clipToConvex(B, w.polygon);
      if (vis.length >= 3) {
        // dry buildable ground: inside, off the water, 3.5 off the wall line
        const bb = bbox(vis); let n = 0;
        for (let y = bb.minY; y < bb.maxY; y += 3) for (let x = bb.minX; x < bb.maxX; x += 3) { const p: Point = [x, y]; if (pointInPolygon(p, vis) && !inWater(L.water, p) && edgeDist(p, B) >= 3.5) n++; }
        if (n * 9 > 250) hit("ward: 250+ units of dry ground and no buildings", k, `${w.type} ${n * 9}`);
      }
    }
  }
  put("buildings per plate", bTot);
  if (bWet) hit("building: >=2 corners in water (not stilts)", k, `${bWet}/${bTot}`);
  if (bOut) put("buildings with a corner outside wall", bOut);
  if (bUnderMain) hit("building: under a main-road casing", k, `${bUnderMain}`);
  if (bUnderMinor) hit("building: under a minor-road casing", k, `${bUnderMinor}`);
  put("buildings misaligned >15deg to nearest street", alN ? misAl / alN : 0);
  // ---------- harbour ----------
  if (L.harbor) {
    const H = L.harbor;
    for (const b of H.boats) if (!inWater(L.water, b.at)) { hit("harbour: boat on land", k); break; }
    for (const p of H.piers) if (!inWater(L.water, p[p.length - 1])) { hit("harbour: pier ends on land", k); break; }
    if (!inWater(L.water, H.lighthouse)) hit("harbour: lighthouse on land", k);
    // breakwater crossing land: sample
    const bwLand = ringPts(H.breakwater.concat([H.breakwater[0]]).slice(0, -1), 2).filter((p) => !inWater(L.water, p)).length;
    if (bwLand > 3) hit("harbour: breakwater over land", k, `${bwLand}`);
    const hl = L.labels.find((l) => l.type === "harbor");
    if (hl) { let d = Infinity; for (const b of L.water.bodies) d = Math.min(d, edgeDist([hl.x, hl.y], b)); put("harbour label dist to water", d); if (d > 30) hit("harbour: its name stands > 30 from the water", k, d.toFixed(0)); }
  } else if (L.coastal) hit("harbour: coastal plate without a harbour", k);
  // ---------- suburb roads ----------
  for (const r of L.suburbRoads) {
    let wet = 0;
    for (const p of ringPts(r.concat([r[r.length - 1]]).slice(0, -1), 2)) if (inWater(L.water, p)) wet++;
    if (wet > 1) {
      const bridged = L.water.bridges.some(([a, b]) => distToLines(a, [r]) < 4 && distToLines(b, [r]) < 4);
      if (!bridged) hit("suburb road: crosses water with no bridge", k, `${wet}`);
    }
    // (a road out is an open line: ringPts would close it back to its gate, across the plate)
    let mt = 0; for (const p of ringPts(r, 2).slice(0, -Math.max(1, Math.ceil(dist(r[r.length - 1], r[0]) / 2)))) if (inMountains(L.mountains, p)) mt++;
    if (mt > 1) hit("suburb road: runs over the mountain mass", k, `${mt}`);
  }
  // ---------- parish churches / market cross / well ----------
  const allRoads = [...L.mainRoads, ...L.minorRoads];
  for (const p of L.parishChurches) {
    if (!pointInPolygon(p, B)) hit("parish church: outside wall", k);
    else if (inWater(L.water, p)) hit("parish church: in water", k);
    else if (distToLines(p, allRoads) < 2) hit("parish church: on a street", k);
  }
  if (L.well && distToLines(L.well, allRoads) < 2.5) hit("well: on a street", k);
  if (L.marketCross && distToLines(L.marketCross, allRoads) < 2.5) hit("market cross: on a street", k);
  // ---------- labels ----------
  for (const l of L.labels) {
    if (!pointInPolygon([l.x, l.y], B)) hit("label: outside wall", k, l.type);
  }
  // ---------- furniture over the land (title tablet approx, compass disc, scale bar) ----------
  const furn = [
    { name: "title", test: (p: Point) => p[1] < 44 && Math.abs(p[0] - 230) < 70 },
    { name: "compass", test: (p: Point) => Math.hypot(p[0] - (460 - 32), p[1] - (460 - 32 + 2 - 5)) < 22 },
    { name: "scale", test: (p: Point) => p[0] > 14 && p[0] < 120 && p[1] > 460 - 30 },
  ];
  const cs = L.countryside;
  const things: [string, Point][] = [
    ...cs.villages.map((v) => ["hamlet", v.chapel] as [string, Point]),
    ...cs.farmsteads.map((f) => ["farm", centroid(f.house)] as [string, Point]),
    ...(L.abbey ? [["abbey", L.abbey.at] as [string, Point]] : []),
    ...(L.cemetery ? [["cemetery", L.cemetery.at] as [string, Point]] : []),
    ...(L.gallows ? [["gallows", L.gallows] as [string, Point]] : []),
    ...(L.leperHouse ? [["leper", L.leperHouse.at] as [string, Point]] : []),
    ...(L.fairground ? [["fair", L.fairground.at] as [string, Point]] : []),
    ...L.outworks.map((o) => [o.type, o.at] as [string, Point]),
    ...L.inns.map((p) => ["inn", p] as [string, Point]),
  ];
  for (const f of furn) for (const [nm, p] of things) if (f.test(p)) hit(`furniture: ${f.name} covers a ${nm}`, k);
  for (const f of furn) { const bb = bbox(B); const corners: Point[] = [[bb.minX, bb.minY], [bb.maxX, bb.minY], [bb.minX, bb.maxY], [bb.maxX, bb.maxY]]; void corners; }
  // town itself under furniture
  for (const f of furn) if (ringPts(B, 3).some((p) => f.test(p))) hit(`furniture: ${f.name} covers the town wall`, k);
}

const pct = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
console.log(`plates: ${rows.length}`);
for (const [name, c] of Object.entries(counters).sort()) console.log(`${String(c.n).padStart(5)}  ${name}   e.g. ${c.ex.join(" ")}`);
console.log("--- distributions (p10 / median / p90 / max) ---");
for (const [name, a] of Object.entries(stats).sort()) console.log(`${name}: n=${a.length} ${pct(a, 0.1).toFixed(2)} / ${pct(a, 0.5).toFixed(2)} / ${pct(a, 0.9).toFixed(2)} / ${Math.max(...a).toFixed(2)}`);
