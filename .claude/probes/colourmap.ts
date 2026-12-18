// World 1's colour map in its four views, hashed as inkStyle.test.ts pins it (data-name taken out), and again
// with the key taken out too — run at a commit and at the working tree (`bash run.sh colourmap <rev>`) to show
// a change touched the keys and nothing else.
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document, XMLSerializer: dom.window.XMLSerializer, Element: dom.window.Element, SVGElement: dom.window.SVGElement });
const { generateWorld } = await import("C:/projects/WorldMaker/src/engine/world");
const { DEFAULT_PARAMS } = await import("C:/projects/WorldMaker/src/types/world");
const { renderWorld } = await import("C:/projects/WorldMaker/src/ui/svgWorldRenderer");
const { svgToString } = await import("C:/projects/WorldMaker/src/ui/export");

const fnv = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; };
const world = generateWorld({ ...DEFAULT_PARAMS, seed: 1 }).world;
const full: number[] = [], keyless: number[] = [];
for (const v of ["terrain", "political", "culture", "province"] as const) {
  const svg = renderWorld(world, v, [], "ko");
  for (const el of svg.querySelectorAll("[data-name]")) el.removeAttribute("data-name");
  full.push(fnv(svgToString(svg)));
  for (const el of svg.querySelectorAll(".legend")) el.remove();
  keyless.push(fnv(svgToString(svg)));
}
console.log("full   ", JSON.stringify(full));
console.log("keyless", JSON.stringify(keyless));
// ...and the ink map as inkStyle.test.ts pins it
const ink: number[] = [];
for (const v of ["terrain", "political", "culture", "province"] as const) {
  const svg = renderWorld(world, v, [], "ko", new Set(), undefined, undefined, "ink");
  for (const el of svg.querySelectorAll("[data-name]")) el.removeAttribute("data-name");
  ink.push(fnv(svgToString(svg)));
}
console.log("ink    ", JSON.stringify(ink));
