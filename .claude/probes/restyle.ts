// The proof behind a RESTYLE re-pin of the whole-map hashes (inkStyle.test.ts): world 1's map in its four
// views, colour and ink, with the restyled layers taken out — rivers, the ground's marks (chevrons/painted
// peaks), water lines, compass, frame, title, vignette and its defs — and every biome colour blanked. If the
// rest hashes the same at the old commit and the working tree, the commit changed those layers and nothing
// else. Run at a commit and at the working tree: `bash run.sh restyle <rev>` vs `bash run.sh restyle`
// (needs jsdom — bundle with --external:jsdom, see colourmap).
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document, XMLSerializer: dom.window.XMLSerializer, Element: dom.window.Element, SVGElement: dom.window.SVGElement });
const { generateWorld } = await import("C:/projects/WorldMaker/src/engine/world");
const { DEFAULT_PARAMS } = await import("C:/projects/WorldMaker/src/types/world");
const { renderWorld } = await import("C:/projects/WorldMaker/src/ui/svgWorldRenderer");
const { svgToString } = await import("C:/projects/WorldMaker/src/ui/export");
const fnv = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; };
const world = generateWorld({ ...DEFAULT_PARAMS, seed: 1 }).world;
const STRIP = (process.env.EXTRA ? process.env.EXTRA + ", " : "") + ":scope > .rivers, :scope > .reliefs, :scope > .waterlines, :scope > .compass, :scope > .map-frame, :scope > .world-name, :scope > .vignette, :scope > defs, :scope > .ink-marks";
for (const style of ["colour", "ink"] as const) {
  const out: number[] = [], keyless: number[] = [];
  for (const v of ["terrain", "political", "culture", "province"] as const) {
    const svg = renderWorld(world, v, [], "ko", new Set(), undefined, undefined, style);
    for (const el of svg.querySelectorAll("[data-name]")) el.removeAttribute("data-name");
    for (const el of [...svg.querySelectorAll(STRIP)]) el.remove();
    for (const el of svg.querySelectorAll(".biome, .biome-legend .legend-item, :scope > rect")) el.removeAttribute("fill");
    // the one other change: the Korean face named after Cinzel (which has no Hangul) in the key's title
    out.push(fnv(svgToString(svg).split("Cinzel, 'Gowun Batang', serif").join("Cinzel, serif")));
    for (const el of [...svg.querySelectorAll(".legend")]) el.remove();
    keyless.push(fnv(svgToString(svg)));
    if (process.env.DUMP) (await import("node:fs")).writeFileSync(`${process.env.DUMP}-${style}-${v}.svg`, svgToString(svg).split("><").join(">" + String.fromCharCode(10) + "<"));
  }
  console.log(style, "with key", JSON.stringify(out), "keyless", JSON.stringify(keyless));
}
