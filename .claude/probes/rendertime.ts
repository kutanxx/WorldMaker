// renderWorld's time under jsdom, colour and ink, world 1 — at a rev and now (a test's slowdown, traced)
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document, XMLSerializer: dom.window.XMLSerializer, Element: dom.window.Element, SVGElement: dom.window.SVGElement });
const { generateWorld } = await import("C:/projects/WorldMaker/src/engine/world");
const { DEFAULT_PARAMS } = await import("C:/projects/WorldMaker/src/types/world");
const { renderWorld } = await import("C:/projects/WorldMaker/src/ui/svgWorldRenderer");
const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: 1 });
for (const style of ["colour", "ink"] as const) {
  renderWorld(world, "terrain", [], "ko", new Set(), undefined, undefined, style);
  const t0 = performance.now();
  for (let i = 0; i < 3; i++) renderWorld(world, "terrain", [], "ko", new Set(), undefined, undefined, style);
  console.log(style, ((performance.now() - t0) / 3).toFixed(0), "ms");
}
