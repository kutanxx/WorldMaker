// Region-export preview (2026-09-28, 8th session). World 1 at its last year, one region at 3x, drawn four
// ways: the zoomed screen as it stands, enlarged (가), against the region redrawn at the whole map's print
// sizes — names, marks and water lines the size they are on the whole map, more of them (나) — in colour
// and in ink. Also the whole map as the export writes it now, for the type sizes to be compared against.
// OUT=<file.html>. Bundle with --format=cjs --external:jsdom; run with NODE_PATH = the repo's node_modules.
import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const gl = globalThis as unknown as Record<string, unknown>;
gl.window = dom.window; gl.document = dom.window.document; gl.XMLSerializer = dom.window.XMLSerializer;

import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { renderWorld, politicalOpts } from "C:/projects/WorldMaker/src/ui/svgWorldRenderer";
import { politicalLayer } from "C:/projects/WorldMaker/src/ui/politicalLayer";
import { snapOwnersToProvinces } from "C:/projects/WorldMaker/src/ui/provinceLayer";
import { assignNationColors, nationColor } from "C:/projects/WorldMaker/src/ui/nationPalette";
import { classifyGovernments } from "C:/projects/WorldMaker/src/engine/government";
import { polityLabeller } from "C:/projects/WorldMaker/src/ui/properName";
import { applyLabelScale, applyMarkerScale } from "C:/projects/WorldMaker/src/ui/labelScale";
import { deconflictLabels, setRoom } from "./deconflictRoom";
import { inkSlot } from "C:/projects/WorldMaker/src/ui/inkStyle";
import { displayBiomes } from "C:/projects/WorldMaker/src/ui/displayBiome";
import { ALPINE, TAIGA, TEMPERATE_FOREST, TROPICAL, WETLAND, DESERT } from "C:/projects/WorldMaker/src/engine/biome";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
import { pointInPolygon, type Point } from "C:/projects/WorldMaker/src/engine/geometry";
import { scaleBar, KM_PER_UNIT, KM_PER_WALKING_DAY } from "C:/projects/WorldMaker/src/ui/scaleBar";
import { CITY_LABEL_DX } from "C:/projects/WorldMaker/src/ui/renderer";

// ---- a getBBox for jsdom: text by an estimate of its glyphs, shapes by their numbers ----
type Box = { x: number; y: number; width: number; height: number };
const num = (e: Element, a: string, d = 0) => { const v = parseFloat(e.getAttribute(a) ?? ""); return Number.isFinite(v) ? v : d; };
const charW = (c: string) => {
  const cp = c.codePointAt(0)!;
  if (cp >= 0xac00 && cp <= 0xd7a3) return 0.92;
  if (cp >= 0x2e80) return 1;
  if (c === " ") return 0.28;
  if (/[A-Z]/.test(c)) return 0.66;
  if (/[0-9]/.test(c)) return 0.56;
  return 0.5;
};
const union = (bs: Box[]): Box => {
  const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
  const x1 = Math.max(...bs.map((b) => b.x + b.width)), y1 = Math.max(...bs.map((b) => b.y + b.height));
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
};
function bbox(e: Element): Box {
  const tag = e.tagName.toLowerCase();
  if (tag === "text") {
    const fs = num(e, "font-size", 10), ls = num(e, "letter-spacing", 0);
    const w = [...(e.textContent ?? "")].reduce((a, c) => a + charW(c) * fs + ls, 0);
    const an = e.getAttribute("text-anchor");
    return { x: num(e, "x") - (an === "middle" ? w / 2 : an === "end" ? w : 0), y: num(e, "y") - fs * 0.88, width: w, height: fs * 1.15 };
  }
  if (tag === "circle") { const r = num(e, "r"); return { x: num(e, "cx") - r, y: num(e, "cy") - r, width: 2 * r, height: 2 * r }; }
  if (tag === "rect") return { x: num(e, "x"), y: num(e, "y"), width: num(e, "width"), height: num(e, "height") };
  if (tag === "line") return union([{ x: num(e, "x1"), y: num(e, "y1"), width: 0, height: 0 }, { x: num(e, "x2"), y: num(e, "y2"), width: 0, height: 0 }]);
  if (tag === "path" || tag === "polygon" || tag === "polyline") {
    const ns = ((e.getAttribute(tag === "path" ? "d" : "points") ?? "").match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
    const pts: Box[] = [];
    for (let i = 0; i + 1 < ns.length; i += 2) pts.push({ x: ns[i], y: ns[i + 1], width: 0, height: 0 });
    return pts.length ? union(pts) : { x: 0, y: 0, width: 0, height: 0 };
  }
  const kids = [...e.children].filter((c) => c.tagName.toLowerCase() !== "title").map(bbox).filter((b) => b.width > 0 || b.height > 0);
  return kids.length ? union(kids) : { x: 0, y: 0, width: 0, height: 0 };
}
(dom.window as unknown as { SVGElement: { prototype: Record<string, unknown> } }).SVGElement.prototype.getBBox = function (this: Element) { return bbox(this); };

const NS = "http://www.w3.org/2000/svg";
const el = (tag: string, attrs: Record<string, string | number> = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  return e;
};
const f2 = (v: number) => v.toFixed(2);

// ---- world 1 at its last year, as the page draws its terrain view ----
const params = { ...DEFAULT_PARAMS, seed: 1 };
const { world } = generateWorld(params);
const history = simulateHistory(world, params.seed);
const last = history.snapshots.length - 1;
const year = history.snapshots[last].year;
const nationColors = assignNationColors(world.grid.neighbors, history.snapshots.map((s) => s.owner));
const colorOf = (id: number) => nationColors.get(id) ?? nationColor(id);
const labeller = polityLabeller("ko", classifyGovernments(world, history));
const freeRealms = new Set(history.polities.filter((p) => p.free).map((p) => p.id));
const unfounded = new Set<number>();
for (const f of history.cityFoundings) if (f.year > year) unfounded.add(f.cityId);
const econ = history.economicZones.map((z) => z.cell);
const g = world.grid, W = g.width, H = g.height;
const shown = displayBiomes(g, world.biome);

function drawn(style: "colour" | "ink"): SVGSVGElement {
  const svg = renderWorld(world, "terrain", econ, "ko", unfounded, colorOf, labeller, style);
  const slot = svg.querySelector(".political-slot")!;
  const snapped = snapOwnersToProvinces(g.count, world.provinceOf, world.provinces, history.snapshots[last].owner, freeRealms);
  slot.replaceChildren(politicalLayer(g, snapped, history.polities, politicalOpts("terrain", "ko", colorOf, labeller, econ.length > 0)));
  if (style === "ink") inkSlot(slot);
  for (const e of svg.querySelectorAll("[data-name]")) e.removeAttribute("data-name");
  return svg;
}

// ---- the region: a 3x window with towns, a range, a forest and a coast in it ----
const Z = 3, RW = W / Z, RH = H / Z;
const liveCities = world.cities.filter((c) => !unfounded.has(c.id));
let best: { x: number; y: number; score: number; s: Record<string, number> } | null = null;
for (let x = 10; x + RW <= W - 10; x += 10) {
  for (let y = 10; y + RH <= H - 10; y += 10) {
    const s = { towns: 0, caps: 0, alp: 0, forest: 0, sea: 0, cells: 0, river: 0 };
    for (let i = 0; i < g.count; i++) {
      const px = g.points[2 * i], py = g.points[2 * i + 1];
      if (px < x || px > x + RW || py < y || py > y + RH) continue;
      s.cells++;
      if (world.terrain[i] === OCEAN) s.sea++;
      else if (shown[i] === ALPINE) s.alp++;
      else if (shown[i] === TEMPERATE_FOREST || shown[i] === TAIGA) s.forest++;
    }
    for (const c of liveCities) if (c.x > x + 15 && c.x < x + RW - 15 && c.y > y + 15 && c.y < y + RH - 15) { s.towns++; if (c.isCapital) s.caps++; }
    for (const r of world.riverNet) if (r.x1 > x && r.x1 < x + RW && r.y1 > y && r.y1 < y + RH) s.river++;
    const seaShare = s.sea / Math.max(1, s.cells);
    const score = Math.min(s.towns, 7) * 3 + Math.min(s.caps, 2) * 2 + (s.alp >= 8 ? 6 : 0) + (s.forest >= 15 ? 4 : 0)
      + (seaShare > 0.12 && seaShare < 0.4 ? 6 : 0) + (s.river >= 12 ? 3 : 0);
    if (!best || score > best.score) best = { x, y, score, s };
  }
}
const box = { x: best!.x, y: best!.y, w: RW, h: RH };
type Win = { x: number; y: number; w: number; h: number };
const within = (b: Win, x: number, y: number, m = 0) => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m;
const inBox = (x: number, y: number, m = 0) => within(box, x, y, m);

// ---- the furniture: moved onto the region's page at the size it has on the whole map ----
const FURN = ":scope > .compass, :scope > .world-name, :scope > .scale-bar, :scope > .map-frame, :scope > .legend";
const nice = (km: number) => { const p = 10 ** Math.floor(Math.log10(km)); return [1, 2, 5, 10].map((m) => m * p).filter((v) => v <= km).pop()!; };
function detachFurniture(svg: SVGSVGElement): Element[] { const f = [...svg.querySelectorAll(FURN)]; for (const e of f) e.remove(); return f; }
function placeFurniture(svg: SVGSVGElement, furn: Element[], z: number, style: "colour" | "ink"): Box[] {
  const grp = el("g", { class: "region-furniture", transform: `translate(${f2(box.x)} ${f2(box.y)}) scale(${(1 / z).toFixed(5)})` });
  for (const e of furn) if (!e.matches(".scale-bar")) grp.appendChild(e);
  const km = nice((120 * KM_PER_UNIT) / z), page = (km / KM_PER_UNIT) * z, days = km / KM_PER_WALKING_DAY;
  const bar = scaleBar(W / 2 - page / 2, H - 26, page, `${km} km`, days >= 1.5 ? `도보 ${Math.round(days)}일` : "도보 하루");
  if (style === "ink") for (const e of [bar, ...bar.querySelectorAll("*")]) for (const a of ["fill", "stroke"]) { const v = e.getAttribute(a); if (v && v !== "none") e.setAttribute(a, v === "#f3ead2" ? "#ffffff" : "#1b1612"); }
  grp.appendChild(bar);
  svg.appendChild(grp);
  // the boxes a name may not sit on, in the region's own units
  return [...grp.querySelectorAll(":scope > .legend, :scope > .world-name, :scope > .compass, :scope > .scale-bar")].map((e) => {
    const b = bbox(e);
    return { x: box.x + b.x / z, y: box.y + b.y / z, width: b.width / z, height: b.height / z };
  });
}
const hit = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const LABELS = ".region-label, .city-label, .river-label, .nation-label, .province-label, .culture-label";
function hideUnder(svg: SVGSVGElement, boxes: Box[]) {
  for (const t of svg.querySelectorAll<SVGElement>(LABELS)) if (t.style.visibility !== "hidden" && boxes.some((b) => hit(bbox(t), b))) t.style.visibility = "hidden";
}
const visibleNames = (svg: SVGSVGElement) => [...svg.querySelectorAll<SVGElement>(LABELS)].filter((t) => {
  if (t.style.visibility === "hidden") return false;
  const b = bbox(t);
  return b.x + b.width > box.x && b.x < box.x + box.w && b.y + b.height > box.y && b.y < box.y + box.h;
}).length;

// ---- (가) the screen at 3x, enlarged: what the reader is looking at, as it stands ----
function enlarged(style: "colour" | "ink"): { svg: SVGSVGElement; names: number } {
  const svg = drawn(style);
  const furn = detachFurniture(svg);
  applyLabelScale(svg, Z); applyMarkerScale(svg, Z);
  setRoom(4, 10);
  deconflictLabels(svg, Z);
  svg.setAttribute("viewBox", `${f2(box.x)} ${f2(box.y)} ${f2(box.w)} ${f2(box.h)}`);
  hideUnder(svg, placeFurniture(svg, furn, Z, style));
  return { svg, names: visibleNames(svg) };
}

// ---- (나) the region redrawn: everything the whole map sizes by the page keeps its page size ----
const READER: [string, number][] = [["city-capital", 1.3], ["city-town", 1.5], ["river-label", 1.3], ["province-label", 1.3]];
const MARKS = ".marker-capital, .marker-town, .econ-zone, .econ-zone-halo, .province-seat, .free-city-dot";
const hash = (i: number, k: number) => {
  let h = (Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// n points spread over cell i, each at least `gap` from the others, placed by the cell's hash
function spread(i: number, n: number, gap: number, salt: number): Point[] {
  const poly = g.polygons[i] as Point[];
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const out: Point[] = [];
  for (let k = 0; out.length < n && k < n * 12; k++) {
    const p: Point = [x0 + hash(i, salt + 2 * k) * (x1 - x0), y0 + hash(i, salt + 2 * k + 1) * (y1 - y0)];
    if (!pointInPolygon(p, poly)) continue;
    if (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < gap)) continue;
    out.push(p);
  }
  return out;
}
const INK = "#1b1612", PAPER = "#ffffff";
// the ink marks of inkStyle.ts, drawn at `s` of their size
function inkMark(kind: string, x: number, y: number, s: number, w = 12): SVGElement {
  const st = { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" };
  const P = (dx: number, dy: number) => `${f2(x + dx * s)},${f2(y + dy * s)}`;
  if (kind === "peak") {
    const ht = w * 0.78, gg = el("g", { class: "ink-peak" });
    gg.appendChild(el("path", { d: `M${P(-w / 2, 0)}L${P(0, -ht)}L${P(w / 2, 0)}Z`, fill: PAPER }));
    gg.appendChild(el("path", { d: `M${P(0, -ht)}L${P(w / 2, 0)}L${P(w * 0.1, 0)}Z`, fill: INK }));
    gg.appendChild(el("path", { d: `M${P(-w / 2, 0)}L${P(0, -ht)}L${P(w / 2, 0)}`, fill: "none", ...st, "stroke-width": f2(0.9 * s) }));
    return gg;
  }
  if (kind === "hill") return el("path", { d: `M${P(-4, 0)}Q${P(0, -4.2)} ${P(4, 0)}`, fill: PAPER, ...st, "stroke-width": f2(0.6 * s) });
  if (kind === "marsh") return el("path", { fill: "none", ...st, "stroke-width": f2(0.5 * s), d: `M${P(-3, 0)}L${P(3, 0)}M${P(-1.6, 0)}L${P(-2.3, -2)}M${P(0, 0)}L${P(0, -2.8)}M${P(1.6, 0)}L${P(2.3, -2)}` });
  if (kind === "dune") return el("circle", { cx: f2(x), cy: f2(y), r: f2(0.45 * s), fill: INK });
  const gg = el("g");
  if (kind === "conifer") gg.appendChild(el("path", { d: `M${P(0, -7.3)}L${P(-2.4, -1)}L${P(2.4, -1)}Z`, fill: PAPER, ...st, "stroke-width": f2(0.5 * s) }));
  else if (kind === "broadleaf") gg.appendChild(el("ellipse", { cx: f2(x), cy: f2(y - 4.1 * s), rx: f2(2.4 * s), ry: f2(3.1 * s), fill: PAPER, ...st, "stroke-width": f2(0.5 * s) }));
  else { gg.appendChild(el("path", { fill: "none", ...st, "stroke-width": f2(0.5 * s), d: `M${P(0, 0)}Q${P(1.1, -2.6)} ${P(0.6, -5.4)}M${P(0.6, -5.4)}L${P(-2.2, -4.4)}M${P(0.6, -5.4)}L${P(-1.6, -6.9)}M${P(0.6, -5.4)}L${P(0.8, -7.6)}M${P(0.6, -5.4)}L${P(3, -6.6)}M${P(0.6, -5.4)}L${P(3.3, -4.2)}` })); return gg; }
  gg.appendChild(el("path", { d: `M${P(0, -1)}L${P(0, 0)}`, ...st, "stroke-width": f2(0.5 * s) }));
  return gg;
}
function denseInkMarks(z: number): { layer: SVGElement; count: number } {
  const s = 1 / z, dens = z * z, hillFrom = world.params.mountainLevel - 0.07;
  const placed: { x: number; y: number; e: SVGElement }[] = [];
  for (let i = 0; i < g.count; i++) {
    if (world.terrain[i] === OCEAN || !inBox(g.points[2 * i], g.points[2 * i + 1], 20)) continue;
    const b = shown[i], h = world.heights[i];
    const put = (kind: string, n: number, gap: number, salt: number, w?: number) => { for (const [x, y] of spread(i, n, gap, salt)) { const e = inkMark(kind, x, y, s, w); e.setAttribute("data-x", f2(x)); e.setAttribute("data-y", f2(y)); placed.push({ x, y, e }); } };
    if (b === ALPINE) put("peak", Math.round(dens), 7 * s, 1, 10 + 5 * Math.min(1, Math.max(0, (h - world.params.mountainLevel) / 0.4)));
    else if (b === TEMPERATE_FOREST || b === TAIGA) put(b === TAIGA ? "conifer" : "broadleaf", Math.round(2 * dens), 4.2 * s, 10);
    else if (b === TROPICAL) put("palm", Math.round(3 * dens), 4 * s, 10);
    else if (b === WETLAND) put("marsh", Math.round(dens), 6 * s, 30);
    else if (b === DESERT) put("dune", Math.round(3 * dens), 2.5 * s, 50);
    else if (h >= hillFrom) put("hill", Math.round(dens), 7 * s, 2);
  }
  placed.sort((a, b) => a.y - b.y || a.x - b.x);
  const layer = el("g", { class: "ink-marks" });
  for (const p of placed) layer.appendChild(p.e);
  return { layer, count: placed.filter((p) => inBox(p.x, p.y)).length };
}
function redrawn(style: "colour" | "ink"): { svg: SVGSVGElement; names: number; marks: number } {
  const svg = drawn(style);
  const furn = detachFurniture(svg);
  const z = Z;
  // names: the whole map's print size (x reader size), and a town's name as near its dot as there
  for (const t of svg.querySelectorAll<SVGElement>(".region-label, .city-label, .river-label, .nation-label, .province-label, .culture-label")) {
    const k = (READER.find(([c]) => t.classList.contains(c))?.[1] ?? 1) / z;
    t.setAttribute("font-size", f2(Number(t.getAttribute("font-size")) * k));
    const sw = t.getAttribute("stroke-width"); if (sw) t.setAttribute("stroke-width", f2(Number(sw) * k));
    if (t.classList.contains("city-label")) {
      const c = world.cities.find((q) => String(q.id) === t.getAttribute("data-city"))!;
      t.setAttribute("x", f2(c.x + CITY_LABEL_DX / z)); t.setAttribute("y", f2(c.y + 3 / z));
    }
  }
  for (const m of svg.querySelectorAll(MARKS)) {
    const cx = m.getAttribute("cx") ?? m.getAttribute("data-cx"), cy = m.getAttribute("cy") ?? m.getAttribute("data-cy");
    if (cx === null || cy === null) continue;
    m.setAttribute("transform", `translate(${cx},${cy}) scale(${(1 / z).toFixed(4)}) translate(${-Number(cx)},${-Number(cy)})`);
  }
  // water lines at the whole map's spacing
  for (const p of svg.querySelectorAll(".waterlines path")) p.setAttribute("stroke-width", f2(Number(p.getAttribute("stroke-width")) / z));
  let marks = 0;
  if (style === "colour") {
    // the colour map's peak glyphs, z^2 as many at 1/z the size
    let d = "";
    for (let i = 0; i < g.count; i++) {
      if (shown[i] !== ALPINE || !inBox(g.points[2 * i], g.points[2 * i + 1], 20)) continue;
      if (!g.neighbors[i].some((nb) => shown[nb] === ALPINE)) continue;
      for (const [x, y] of spread(i, z * z, 5 / z, 1)) { d += `M${f2(x - 3 / z)},${f2(y + 2 / z)}L${f2(x)},${f2(y - 2.6 / z)}L${f2(x + 3 / z)},${f2(y + 2 / z)}`; marks++; }
    }
    svg.querySelector(".relief")?.setAttribute("d", d);
  } else {
    const dense = denseInkMarks(z);
    svg.querySelector(".ink-marks")?.replaceWith(dense.layer);
    marks = dense.count;
  }
  svg.dataset.baseViewbox = `${f2(box.x)} ${f2(box.y)} ${f2(box.w)} ${f2(box.h)}`;
  setRoom(4 / z, 10 / z);
  // a town beyond the region's edge keeps its name off this page (the clamp would pull it in)
  for (const t of svg.querySelectorAll<SVGElement>(".city-label")) {
    const c = world.cities.find((q) => String(q.id) === t.getAttribute("data-city"))!;
    if (!inBox(c.x, c.y)) t.remove();
  }
  deconflictLabels(svg, Number.MAX_SAFE_INTEGER);
  svg.setAttribute("viewBox", svg.dataset.baseViewbox);
  hideUnder(svg, placeFurniture(svg, furn, z, style));
  return { svg, names: visibleNames(svg), marks };
}

// ---- the whole map, as the export writes it now (for the type sizes) ----
function whole(): SVGSVGElement {
  const svg = drawn("colour");
  applyLabelScale(svg, 1); applyMarkerScale(svg, 1);
  setRoom(4, 10);
  deconflictLabels(svg, Number.MAX_SAFE_INTEGER);
  svg.appendChild(el("rect", { x: f2(box.x), y: f2(box.y), width: f2(box.w), height: f2(box.h), fill: "none", stroke: "#b3261e", "stroke-width": 2.5, "stroke-dasharray": "8 4" }));
  return svg;
}

// keep the files light: marks, markers and the pieces of long paths far outside the region go
function trim(svg: SVGSVGElement, win: Win | null = box) {
  if (win) {
    for (const e of svg.querySelectorAll("[data-x][data-y]")) if (!within(win, Number(e.getAttribute("data-x")), Number(e.getAttribute("data-y")), 12)) e.remove();
    for (const p of svg.querySelectorAll("path")) {
      if (p.closest(".region-furniture")) continue;
      const d = p.getAttribute("d") ?? "";
      if (d.length < 1500) continue;
      const kept = d.split(/(?=M)/).filter((sub) => {
        const ns = (sub.match(/-?\d*\.?\d+/g) ?? []).map(Number);
        for (let i = 0; i + 1 < ns.length; i += 2) if (within(win, ns[i], ns[i + 1], 40)) return true;
        return false;
      });
      p.setAttribute("d", kept.join(""));
    }
  }
  for (const e of svg.querySelectorAll("circle.marker-hit")) e.remove();
  for (const e of svg.querySelectorAll("title")) e.remove();
  svg.setAttribute("width", "100%");
  return new dom.window.XMLSerializer().serializeToString(svg);
}
// the same drawing through a smaller window: how the print reads up close
const crop = (svg: SVGSVGElement, c: Win) => {
  const k = svg.cloneNode(true) as SVGSVGElement;
  k.setAttribute("viewBox", `${f2(c.x)} ${f2(c.y)} ${f2(c.w)} ${f2(c.h)}`);
  return trim(k, c);
};

const A = { colour: enlarged("colour"), ink: enlarged("ink") };
const B = { colour: redrawn("colour"), ink: redrawn("ink") };
const inkMarksBefore = [...A.ink.svg.querySelectorAll(".ink-marks > *")].filter((e) => inBox(Number(e.getAttribute("data-x")), Number(e.getAttribute("data-y")))).length;
const W0 = whole();
const regionKm = `${Math.round(box.w * KM_PER_UNIT)}×${Math.round(box.h * KM_PER_UNIT)}km`;
console.error(`world 1 year ${year}; region x${box.x} y${box.y} ${f2(box.w)}x${f2(box.h)} (${regionKm}); stats ${JSON.stringify(best!.s)}`);
console.error(`names: (가) colour ${A.colour.names} ink ${A.ink.names} | (나) colour ${B.colour.names} ink ${B.ink.names}; ink marks in region: (가) ${inkMarksBefore} (나) ${B.ink.marks}; colour peaks (나) ${B.colour.marks}`);

const fig = (title: string, note: string, svg: string) => `<figure><figcaption><b>${title}</b><span>${note}</span></figcaption><div class="map">${svg}</div></figure>`;
// a close look: a window round the capital nearest the region's middle, a third of the region across
const mid = liveCities.filter((c) => c.isCapital && inBox(c.x, c.y, -20))
  .sort((a, b) => Math.hypot(a.x - box.x - box.w / 2, a.y - box.y - box.h / 2) - Math.hypot(b.x - box.x - box.w / 2, b.y - box.y - box.h / 2))[0];
const cw = box.w * 0.36, ch = box.h * 0.36;
// clear of the furniture along the page's edges: the middle of the region, nudged toward that capital
const cx0 = box.x + box.w / 2 + (mid.x - (box.x + box.w / 2)) * 0.35, cy0 = box.y + box.h / 2 + (mid.y - (box.y + box.h / 2)) * 0.35;
const near = {
  x: Math.min(box.x + box.w * 0.9 - cw, Math.max(box.x + box.w * 0.1, cx0 - cw / 2)),
  y: Math.min(box.y + box.h * 0.85 - ch, Math.max(box.y + box.h * 0.15, cy0 - ch / 2)), w: cw, h: ch,
};
const closeUp = (a: SVGSVGElement, b: SVGSVGElement) => `<div class="pair"><figure><figcaption><b>(가) 가까이</b></figcaption><div class="map">${crop(a, near)}</div></figure><figure><figcaption><b>(나) 가까이</b></figcaption><div class="map">${crop(b, near)}</div></figure></div>`;
const S = { ac: trim(A.colour.svg.cloneNode(true) as SVGSVGElement), bc: trim(B.colour.svg.cloneNode(true) as SVGSVGElement), ai: trim(A.ink.svg.cloneNode(true) as SVGSVGElement), bi: trim(B.ink.svg.cloneNode(true) as SVGSVGElement) };
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>보이는 부분 내보내기 시안</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--ink:#2a2118;--muted:#6b5d42;--line:#d8cfbf;--bg:#fbf8f2}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,-apple-system,"Segoe UI","Malgun Gothic",sans-serif}
main{max-width:1060px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:22px;margin:0 0 6px}h2{font-size:18px;margin:34px 0 8px;border-bottom:1px solid var(--line);padding-bottom:4px}
p{margin:6px 0}.lead{color:var(--muted)}
figure{margin:14px 0 22px}figcaption{display:flex;flex-direction:column;gap:2px;margin-bottom:6px}figcaption span{color:var(--muted);font-size:14px}
.map{border:1px solid var(--line);background:#fff;line-height:0}.map svg{display:block;width:100%;height:auto}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pair figure{margin:4px 0 18px}
</style></head><body><main>
<h1>보이는 부분 내보내기 — 시안</h1>
<p class="lead">세계 1(소덴드), ${year}년, 지형 보기. 빨간 점선 안(가로 ${regionKm})을 3배로 확대해 둔 상태에서 내보냈을 때입니다. 모든 그림은 같은 종이 폭에 인쇄된다고 보고 같은 폭으로 그렸습니다. 화면에서 폭 약 960px로 보면 폭 25cm로 인쇄한 것과 크기가 비슷합니다.</p>
${fig("지금의 전체 지도 내보내기 (비교용)", "글씨·표시 크기를 이것과 비교해 주세요.", trim(W0, null))}
<h2>채색</h2>
${fig("(가) 확대한 화면 그대로", `화면에서 보던 모습 그대로 크게: 글씨·마을 표시가 전체 지도의 1.6배, 산 표시·물결은 3배. 이름 ${A.colour.names}개.`, S.ac)}
${fig("(나) 인쇄 크기로 다시 그리기 (추천)", `글씨·마을 표시·물결은 전체 지도와 같은 크기, 산 표시는 같은 크기로 더 촘촘하게. 이름 ${B.colour.names}개.`, S.bc)}
${closeUp(A.colour.svg, B.colour.svg)}
<h2>흑백</h2>
${fig("(가) 확대한 화면 그대로", `나무·산·물결선이 3배 크기, 칸마다 개수는 그대로(이 지역 표시 ${inkMarksBefore}개). 이름 ${A.ink.names}개.`, S.ai)}
${fig("(나) 인쇄 크기로 다시 그리기 (추천)", `나무·산·물결선이 전체 지도와 같은 크기, 대신 촘촘하게(이 지역 표시 ${B.ink.marks}개). 이름 ${B.ink.names}개.`, S.bi)}
${closeUp(A.ink.svg, B.ink.svg)}
<p class="lead">나침반·제목·범례·축척은 네 그림 모두 전체 지도와 같은 크기로 지역 안에 다시 놓았고, 축척은 지역에 맞춰 다시 쟀습니다(${nice((120 * KM_PER_UNIT) / Z)}km). 글씨 폭은 이 시안에서만 어림값이라 실제 배치와 조금 다를 수 있습니다.</p>
</main></body></html>`;
const out = process.env.OUT ?? "C:/projects/WorldMaker/.claude/probes/out/region-preview.html";
writeFileSync(out, html);
console.error(`wrote ${out} (${(html.length / 1e6).toFixed(2)} MB)`);
