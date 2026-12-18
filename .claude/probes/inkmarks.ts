// The ink map's ground marks (inkMarks) of worlds 1..3, serialised and hashed — run at a commit and at the
// working tree to prove a change to the marks' code left the ink map's marks byte for byte as they were.
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document, XMLSerializer: dom.window.XMLSerializer, Element: dom.window.Element, SVGElement: dom.window.SVGElement });
const { generateWorld } = await import("C:/projects/WorldMaker/src/engine/world");
const { DEFAULT_PARAMS } = await import("C:/projects/WorldMaker/src/types/world");
const { inkMarks } = await import("C:/projects/WorldMaker/src/ui/inkStyle");
const fnv = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
const out: number[] = [];
for (const seed of [1, 2, 3]) {
  const { world } = generateWorld({ ...DEFAULT_PARAMS, seed });
  out.push(fnv(new dom.window.XMLSerializer().serializeToString(inkMarks(world))));
  out.push(fnv(new dom.window.XMLSerializer().serializeToString(inkMarks(world, { x: 230, y: 250, w: 333, h: 233, z: 3 } as never))));
}
console.log(JSON.stringify(out));
