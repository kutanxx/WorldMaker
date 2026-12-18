import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const ang = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const deg = (r: number) => Math.round(r * 180 / Math.PI);
const G = (globalThis as any).__GATES = [] as any[];
const cands: number[] = [], nearest: number[] = [], nearestSpare: number[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (!c.roads?.length) continue;
    G.length = 0;
    generateCityLayout(cityContext(c), s);
    for (const g of G) {
      cands.push(g.cands.length);
      for (const a of g.aims) {
        nearest.push(g.cands.length ? Math.min(...g.cands.map((d: number) => ang(d, a))) : Math.PI);
        nearestSpare.push(g.spare.length ? Math.min(...g.spare.map((d: number) => ang(d, a))) : Math.PI);
      }
    }
  }
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
console.log(`good gate candidates per town: p10 ${q(cands, 0.1)} median ${q(cands, 0.5)} p90 ${q(cands, 0.9)}`);
console.log(`aim to nearest good candidate: median ${deg(q(nearest, 0.5))} p75 ${deg(q(nearest, 0.75))} p90 ${deg(q(nearest, 0.9))}; > 45deg ${nearest.filter((x) => x > Math.PI / 4).length}/${nearest.length}, > 90deg ${nearest.filter((x) => x > Math.PI / 2).length}`);
console.log(`aim to nearest spare (bad) candidate: median ${deg(q(nearestSpare, 0.5))}`);
