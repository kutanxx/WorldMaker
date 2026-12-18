// Gate houses and roads out under the plate's furniture (the name's tablet, compass, scale)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
const KEY = 108;
let houses = 0, plates = 0, roadLen = 0, roadPlates = 0; const ex: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    const W = L.bounds.w, H = L.bounds.h, th = Math.max(60, (c.name.length * 13) / 2 + 22);
    const furn: P[][] = [
      [[W / 2 - th, 0], [W / 2 + KEY / 2 + th, 0], [W / 2 + KEY / 2 + th, 50], [W / 2 - th, 50]],
      Array.from({ length: 16 }, (_, k) => [W - 32 + Math.cos((k / 16) * Math.PI * 2) * 27, H - 35 + Math.sin((k / 16) * Math.PI * 2) * 27] as P),
      [[10, H - 38], [122, H - 38], [122, H], [10, H]],
    ];
    const under = (p: P) => furn.some((f) => pointInPolygon(p, f));
    const n = (L.suburbs as P[][]).filter((h) => h.some(under)).length;
    if (n) { houses += n; plates++; if (ex.length < 6) ex.push(`${s}:${c.id}(${n})`); }
    let len = 0;
    for (const r of L.suburbRoads as P[][]) for (let i = 0; i + 1 < r.length; i++) {
      const a = r[i], b = r[i + 1], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m; if (under([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) len += 1; }
    }
    if (len) { roadLen += len; roadPlates++; }
  }
}
console.log(`gate houses under the plate's furniture: ${houses} on ${plates} plates (${ex.join(" ")}); road out under it: ${roadLen} units on ${roadPlates} plates`);
