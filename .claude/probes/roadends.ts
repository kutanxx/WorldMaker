// Where the plate's roads out end — the room a "To Kaag" at the edge of the plate would have.
// Every road out runs to the canvas edge (roadOut: L = room - 1). Counts, over 336 plates: road ends,
// how many carry a world road (a destination to name), ends under the plate's furniture (the name's
// tablet, compass, scale — boxes as in underfurn.ts), ends near a corner, and pairs of ends on one
// edge closer than a label's width.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
const KEY = 108, LABEL = 40;   // a destination name of 3-4 Hangul at 7 units plus an arrow
let ends = 0, named = 0, underFurn = 0, nearCorner = 0, crowded = 0, plates = 0, platesWithNamed = 0;
const perPlate: Record<number, number> = {};
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    plates++;
    const L = generateCityLayout(cityContext(c), s);
    const W = L.bounds.w, H = L.bounds.h, th = Math.max(60, (c.name.length * 13) / 2 + 22);
    const furn: P[][] = [
      [[W / 2 - th, 0], [W / 2 + KEY / 2 + th, 0], [W / 2 + KEY / 2 + th, 50], [W / 2 - th, 50]],
      Array.from({ length: 16 }, (_, k) => [W - 32 + Math.cos((k / 16) * Math.PI * 2) * 27, H - 35 + Math.sin((k / 16) * Math.PI * 2) * 27] as P),
      [[10, H - 38], [122, H - 38], [122, H], [10, H]],
    ];
    const gr = (L.wall as { gateRoads?: { to: number[] }[][] } | null)?.gateRoads ?? [];
    const dests = new Set(gr.flat().flatMap((r) => r.to));
    const n = dests.size;
    perPlate[n] = (perPlate[n] ?? 0) + 1;
    if (n) platesWithNamed++;
    named += n;
    const es = (L.suburbRoads as P[][]).map((r) => r[r.length - 1]);
    ends += es.length;
    const edgeOf = (p: P) => { const d = [p[1], W - p[0], H - p[1], p[0]]; return d.indexOf(Math.min(...d)); }; // 0 N 1 E 2 S 3 W
    for (const e of es) {
      // the label's box, laid along the edge the road meets, just inside it
      const k = edgeOf(e);
      const box: P[] = k === 0 || k === 2
        ? [[e[0] - LABEL / 2, e[1] - 6], [e[0] + LABEL / 2, e[1] - 6], [e[0] + LABEL / 2, e[1] + 6], [e[0] - LABEL / 2, e[1] + 6]]
        : [[e[0] - 6, e[1] - LABEL / 2], [e[0] + 6, e[1] - LABEL / 2], [e[0] + 6, e[1] + LABEL / 2], [e[0] - 6, e[1] + LABEL / 2]];
      if (furn.some((f) => box.some((q) => pointInPolygon(q, f)) || f.some((q) => pointInPolygon(q, box)))) underFurn++;
      const along = k === 0 || k === 2 ? e[0] : e[1], span = k === 0 || k === 2 ? W : H;
      if (along < LABEL / 2 || along > span - LABEL / 2) nearCorner++;
    }
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j];
      if (edgeOf(a) === edgeOf(b) && Math.hypot(a[0] - b[0], a[1] - b[1]) < LABEL) crowded++;
    }
  }
}
console.log(`plates ${plates}; road ends ${ends}; destinations to name ${named} (plates with one or more: ${platesWithNamed}); per plate ${JSON.stringify(perPlate)}`);
console.log(`ends whose label box meets the tablet/compass/scale: ${underFurn}; within half a label of a corner: ${nearCorner}; pairs on one edge closer than a label: ${crowded}`);
