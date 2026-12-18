// Names touching the world title's rule (the line under the name) on the WHOLE map's export, worlds 1..12,
// four views, colour — to tell whether (114)'s "name under the title" is the page's or the map's own.
// jsdom + the same getBBox estimate as regioncensus.ts.
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>");
const gl = globalThis as unknown as Record<string, unknown>;
gl.window = dom.window; gl.document = dom.window.document; gl.XMLSerializer = dom.window.XMLSerializer;
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { renderWorld, type MapView } from "C:/projects/WorldMaker/src/ui/svgWorldRenderer";
import { layOutLabelsForExport } from "C:/projects/WorldMaker/src/ui/exportLabels";
type Box = { x: number; y: number; width: number; height: number };
const num = (e: Element, a: string, d = 0) => { const v = parseFloat(e.getAttribute(a) ?? ""); return Number.isFinite(v) ? v : d; };
const cw = (c: string) => { const cp = c.codePointAt(0)!; if (cp >= 0xac00 && cp <= 0xd7a3) return 0.92; if (cp >= 0x2e80) return 1; if (c === " ") return 0.28; if (/[A-Z]/.test(c)) return 0.66; if (/[0-9]/.test(c)) return 0.56; return 0.5; };
function bbox(e: Element): Box {
  const tag = e.tagName.toLowerCase();
  if (tag === "text") { const fs = num(e, "font-size", 10), ls = num(e, "letter-spacing", 0); const w = [...(e.textContent ?? "")].reduce((a, c) => a + cw(c) * fs + ls, 0); const an = e.getAttribute("text-anchor"); return { x: num(e, "x") - (an === "middle" ? w / 2 : an === "end" ? w : 0), y: num(e, "y") - fs * 0.88, width: w, height: fs * 1.15 }; }
  if (tag === "line") { const x0 = Math.min(num(e, "x1"), num(e, "x2")), y0 = Math.min(num(e, "y1"), num(e, "y2")); return { x: x0, y: y0 - 0.5, width: Math.abs(num(e, "x2") - num(e, "x1")), height: Math.abs(num(e, "y2") - num(e, "y1")) + 1 }; }
  if (tag === "rect") return { x: num(e, "x"), y: num(e, "y"), width: num(e, "width"), height: num(e, "height") };
  if (tag === "circle") { const r = num(e, "r"); return { x: num(e, "cx") - r, y: num(e, "cy") - r, width: 2 * r, height: 2 * r }; }
  const ns = ((e.getAttribute("d") ?? e.getAttribute("points") ?? "").match(/-?\d*\.?\d+/g) ?? []).map(Number);
  if (ns.length >= 2) { const xs = ns.filter((_, i) => i % 2 === 0), ys = ns.filter((_, i) => i % 2 === 1); return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) }; }
  const kids = [...e.children].map(bbox).filter((b) => b.width > 0 || b.height > 0);
  if (!kids.length) return { x: 0, y: 0, width: 0, height: 0 };
  const x0 = Math.min(...kids.map((b) => b.x)), y0 = Math.min(...kids.map((b) => b.y));
  return { x: x0, y: y0, width: Math.max(...kids.map((b) => b.x + b.width)) - x0, height: Math.max(...kids.map((b) => b.y + b.height)) - y0 };
}
(dom.window as unknown as { SVGElement: { prototype: Record<string, unknown> } }).SVGElement.prototype.getBBox = function (this: Element) { return bbox(this); };
const hit = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
let maps = 0, touching = 0; const seen: string[] = [];
for (let seed = 1; seed <= 12; seed++) {
  const { world } = generateWorld({ ...DEFAULT_PARAMS, seed });
  for (const view of ["terrain", "political", "culture", "province"] as MapView[]) {
    const svg = renderWorld(world, view, [], "ko");
    layOutLabelsForExport(svg);
    maps++;
    const rule = bbox(svg.querySelector(".world-name line")!);
    for (const t of svg.querySelectorAll<SVGElement>(".region-label, .city-label, .river-label, .nation-label, .province-label, .culture-label")) {
      if (t.style.visibility === "hidden") continue;
      if (hit(bbox(t), rule)) { touching++; if (seen.length < 8) seen.push(`${seed}:${view} ${t.textContent}`); }
    }
  }
}
console.log(`whole maps ${maps}: names on the title's rule ${touching}`, seen.join(" | "));
