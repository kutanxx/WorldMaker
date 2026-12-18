// Do the plate's highways leave toward the towns around it in the world? (A6 — measured before proposing)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
type P = [number, number];
const ang = (a: number, b: number) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
const errs: number[] = [], base: number[] = [], exitsPer: number[] = [];
let rnd = 12345; const rand = () => ((rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    const { w: W, h: H } = L.bounds, cx = W / 2, cy = H / 2, EDGE = 8;
    const exits: number[] = [];
    for (const r of L.suburbRoads as P[][]) for (const p of [r[0], r[r.length - 1]]) {
      if (p[0] < EDGE || p[0] > W - EDGE || p[1] < EDGE || p[1] > H - EDGE) exits.push(Math.atan2(p[1] - cy, p[0] - cx));
    }
    exitsPer.push(exits.length);
    if (!exits.length) continue;
    const near = w.cities.filter((o) => o.id !== c.id).map((o) => ({ o, d: Math.hypot(o.x - c.x, o.y - c.y) })).sort((a, b) => a.d - b.d).slice(0, 3);
    for (const { o } of near) {
      const b = Math.atan2(o.y - c.y, o.x - c.x);
      errs.push(Math.min(...exits.map((e) => ang(e, b))));
      const rb = rand() * 2 * Math.PI - Math.PI;
      base.push(Math.min(...exits.map((e) => ang(e, rb))));
    }
  }
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
const deg = (r: number) => (r * 180 / Math.PI).toFixed(0);
const within = (a: number[], d: number) => (100 * a.filter((x) => x <= d * Math.PI / 180).length / a.length).toFixed(0) + "%";
console.log(`plates 336, highway exits per plate: median ${q(exitsPer, 0.5)} (p10 ${q(exitsPer, 0.1)}, p90 ${q(exitsPer, 0.9)}), plates with none ${exitsPer.filter((n) => n === 0).length}`);
console.log(`nearest-3 neighbours: n ${errs.length}, gap to the nearest highway median ${deg(q(errs, 0.5))}deg, within 30deg ${within(errs, 30)}, within 15deg ${within(errs, 15)}`);
console.log(`random bearings (same exits): median ${deg(q(base, 0.5))}deg, within 30deg ${within(base, 30)}, within 15deg ${within(base, 15)}`);
