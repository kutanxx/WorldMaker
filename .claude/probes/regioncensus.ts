// Region-export census (2026-09-30): the (114) export — putOnPage + the page's law — over worlds 1..12, four views,
// colour and ink, at 2x/4x/8x, on two pages a world (round the capital nearest the middle, and round the town
// furthest from it). Counts what a page should never have: a throw, a name standing past the page's frame, a name
// under the carried furniture, a town named whose dot is off the page; and how long an export takes, how many names
// and marks a page gets. jsdom + a getBBox ESTIMATE (glyph widths guessed), so overlap counts are only as good as
// that estimate — exceptions, timing and the off-page logic are exact.
// Bundle with --format=cjs --external:jsdom; run with NODE_PATH = the repo's node_modules.
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const gl = globalThis as unknown as Record<string, unknown>;
gl.window = dom.window; gl.document = dom.window.document; gl.XMLSerializer = dom.window.XMLSerializer;

import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { renderWorld, politicalOpts, type MapView } from "C:/projects/WorldMaker/src/ui/svgWorldRenderer";
import { politicalLayer } from "C:/projects/WorldMaker/src/ui/politicalLayer";
import { cultureLayer } from "C:/projects/WorldMaker/src/ui/cultureLayer";
import { provinceLayer, snapOwnersToProvinces } from "C:/projects/WorldMaker/src/ui/provinceLayer";
import { settlementKeyRows } from "C:/projects/WorldMaker/src/ui/settlementKey";
import { assignNationColors, nationColor } from "C:/projects/WorldMaker/src/ui/nationPalette";
import { classifyGovernments } from "C:/projects/WorldMaker/src/engine/government";
import { polityLabeller } from "C:/projects/WorldMaker/src/ui/properName";
import { inkSlot } from "C:/projects/WorldMaker/src/ui/inkStyle";
import { layOutLabelsForExport } from "C:/projects/WorldMaker/src/ui/exportLabels";
import { putOnPage, onPage, fitRiverNames, type Page } from "C:/projects/WorldMaker/src/ui/regionPage";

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

const hit = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const NAMES = ".region-label, .city-label, .river-label, .nation-label, .province-label, .culture-label";
const VIEWS: MapView[] = ["terrain", "political", "culture", "province"];
const tally: Record<string, number> = {};
const bump = (k: string, n = 1) => { tally[k] = (tally[k] ?? 0) + n; };
const times: number[] = [], names: number[] = [], marks: number[] = [], sizes: number[] = [];
const byCase: Record<string, number[]> = {};
const examples: Record<string, string[]> = {};
const note = (k: string, s: string) => { bump(k); (examples[k] ??= []).length < 10 && examples[k].push(s); };

for (let seed = 1; seed <= 12; seed++) {
  const params = { ...DEFAULT_PARAMS, seed };
  const { world } = generateWorld(params);
  const history = simulateHistory(world, seed);
  const last = history.snapshots.length - 1;
  const year = history.snapshots[last].year;
  const nationColors = assignNationColors(world.grid.neighbors, history.snapshots.map((s) => s.owner));
  const colorOf = (id: number) => nationColors.get(id) ?? nationColor(id);
  const labeller = polityLabeller("ko", classifyGovernments(world, history));
  const freeRealms = new Set(history.polities.filter((p) => p.free).map((p) => p.id));
  const unfounded = new Set<number>();
  for (const f of history.cityFoundings) if (f.year > year) unfounded.add(f.cityId);
  const econ = history.economicZones.map((z) => z.cell);
  const W = world.grid.width, H = world.grid.height;
  const live = world.cities.filter((c) => !unfounded.has(c.id));
  const byMiddle = [...live].sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
  const centres = [byMiddle.find((c) => c.isCapital) ?? byMiddle[0], byMiddle[byMiddle.length - 1]];
  for (const view of VIEWS) for (const style of ["colour", "ink"] as const) for (const z of [2, 4, 8]) for (const [ci, at] of centres.entries()) {
    const w = W / z, h = H / z;
    const page: Page = { x: Math.min(W - w, Math.max(0, at.x - w / 2)), y: Math.min(H - h, Math.max(0, at.y - h / 2)), w, h, z };
    const tag = `${seed}:${view}:${style}:${z}x:${ci ? "far" : "mid"}`;
    try {
      const t0 = performance.now();
      const svg = renderWorld(world, view, econ, "ko", unfounded, colorOf, labeller, style, page);
      const slot = svg.querySelector(".political-slot")!;
      const snap = history.snapshots[last];
      const freePorts = econ.length > 0;
      if (view === "culture") slot.replaceChildren(cultureLayer(world.grid, world.cultureOf, world.cultures, "ko", settlementKeyRows("ko", freePorts)));
      else if (view === "province") slot.replaceChildren(provinceLayer(world.grid, world.provinceOf, world.provinces, { owner: snap.owner, legend: true, lang: "ko", roads: world.roads.length > 0, seaRoutes: (world.seaRoutes?.length ?? 0) > 0, keyRows: settlementKeyRows("ko", freePorts) }));
      else slot.replaceChildren(politicalLayer(world.grid, snapOwnersToProvinces(world.grid.count, world.provinceOf, world.provinces, snap.owner, freeRealms), history.polities, politicalOpts(view, "ko", colorOf, labeller, freePorts)));
      if (style === "ink") inkSlot(slot);
      putOnPage(svg, page, world, "ko");
      // as app.ts lays a page out: a river's name that would run past the edge moves along the river first
      layOutLabelsForExport(svg, (s) => {
        const rs = [...s.querySelectorAll(".river-label")], was = rs.map((r) => r.getAttribute("x"));
        bump("river names before the fit", rs.length);
        fitRiverNames(s, page, world.rivers);
        const kept = rs.filter((r) => s.contains(r));
        bump("river names dropped by the fit", rs.length - kept.length);
        bump("river names moved by the fit", kept.filter((r) => r.getAttribute("x") !== was[rs.indexOf(r)]).length);
      }, z);
      times.push(performance.now() - t0);
      (byCase[`${style} ${z}x`] ??= []).push(performance.now() - t0);
      // the carried furniture, in the region's units
      const group = svg.querySelector(".page-furniture")!;
      const k = Number(group.getAttribute("data-k"));
      const furniture = [...group.querySelectorAll(":scope > .legend, :scope > .world-name, :scope > .compass, :scope > .scale-bar")].map((e) => {
        const b = bbox(e); return { x: page.x + b.x * k, y: page.y + b.y * k, width: b.width * k, height: b.height * k };
      });
      if (group.querySelectorAll(".legend").length < 1) note("no key on the page", tag);
      const pad = 8 / z;   // the frame's inner line
      const shown = [...svg.querySelectorAll<SVGElement>(NAMES)].filter((t) => t.style.visibility !== "hidden");
      names.push(shown.length);
      for (const t of shown) {
        const b = bbox(t), river = t.classList.contains("river-label");
        // the box as drawn: a river's name is turned about its own point
        let cs = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]];
        const turn = /rotate\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)/.exec(t.getAttribute("transform") ?? "");
        if (turn) {
          const a = (Number(turn[1]) * Math.PI) / 180, ox = Number(turn[2]), oy = Number(turn[3]);
          cs = cs.map(([x, y]) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)]);
        }
        const inside = cs.every(([x, y]) => x >= page.x + pad && y >= page.y + pad && x <= page.x + page.w - pad && y <= page.y + page.h - pad);
        const cut = cs.some(([x, y]) => x < page.x || y < page.y || x > page.x + page.w || y > page.y + page.h);
        if (!inside) note(river ? "river name over the frame line (as turned)" : "name over the frame line", `${tag} ${t.textContent}`);
        if (cut) note(river ? "river name cut by the page's edge (as turned)" : "name cut by the page's edge", `${tag} ${t.textContent}`);
        const under = furniture.findIndex((f) => hit(b, f));
        if (under >= 0) note("name under the furniture", `${tag} ${t.getAttribute("class")} "${t.textContent}" box ${[b.x, b.y, b.width, b.height].map((v) => v.toFixed(1))} under ${["legend", "world-name", "compass", "scale-bar"][under] ?? under} ${Object.values(furniture[under]).map((v) => v.toFixed(1))}`);
        if (t.classList.contains("city-label")) {
          const c = world.cities.find((q) => String(q.id) === t.getAttribute("data-city"))!;
          if (!onPage(page, c.x, c.y)) note("town named off its page", `${tag} ${t.textContent}`);
        }
      }
      marks.push(svg.querySelectorAll(".ink-marks > *").length + ((svg.querySelector(".relief")?.getAttribute("d") ?? "").match(/M/g)?.length ?? 0));
      if (seed <= 2 && ci === 0) sizes.push(new dom.window.XMLSerializer().serializeToString(svg).length);
      bump("exports");
    } catch (e) {
      note("THREW", `${tag} ${(e as Error).message}`);
    }
  }
  console.error(`world ${seed} done`);
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
console.log(JSON.stringify(tally));
for (const [k, v] of Object.entries(examples)) console.log(`${k}: ${v.join(" | ")}`);
for (const [k, v] of Object.entries(byCase)) console.log(`  ${k}: median ${q(v, 0.5).toFixed(0)} max ${Math.max(...v).toFixed(0)}`);
console.log(`ms per export: median ${q(times, 0.5).toFixed(0)} p90 ${q(times, 0.9).toFixed(0)} max ${Math.max(...times).toFixed(0)}`);
console.log(`names shown: min ${Math.min(...names)} median ${q(names, 0.5)} max ${Math.max(...names)}`);
console.log(`marks: median ${q(marks, 0.5)} max ${Math.max(...marks)}`);
console.log(`svg size (worlds 1-2, KB): median ${(q(sizes, 0.5) / 1024).toFixed(0)} max ${(Math.max(...sizes) / 1024).toFixed(0)}`);
