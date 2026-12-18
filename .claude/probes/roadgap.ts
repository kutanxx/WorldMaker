import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const ang = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const gaps: number[] = [], rnd: number[] = [], gatesPer: number[] = [], roadsPer: number[] = [], stubs: number[] = [];
let seedR = 7; const rand = () => ((seedR = (seedR * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    gatesPer.push(L.wall?.gates.length ?? 0); roadsPer.push(L.suburbRoads.length);
    if (!c.roads?.length) continue;
    const cx = L.bounds.w / 2, cy = L.bounds.h / 2;
    const exits = L.suburbRoads.map((r) => Math.atan2(r[r.length - 1][1] - cy, r[r.length - 1][0] - cx));
    for (const r of c.roads) { gaps.push(Math.min(...exits.map((e) => ang(e, r.bearing)))); const b = rand() * 2 * Math.PI; rnd.push(Math.min(...exits.map((e) => ang(e, b)))); }
  }
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
const d = (r: number) => (r * 180 / Math.PI).toFixed(0);
const w = (a: number[], x: number) => (100 * a.filter((g) => g <= x * Math.PI / 180).length / a.length).toFixed(0) + "%";
console.log(`world roads ${gaps.length}: gap to the plate's nearest road out median ${d(q(gaps, 0.5))}deg p90 ${d(q(gaps, 0.9))}; within 15 ${w(gaps, 15)}, 30 ${w(gaps, 30)}`);
console.log(`same exits, random bearings: median ${d(q(rnd, 0.5))}deg; within 30 ${w(rnd, 30)}`);
console.log(`gates per plate: median ${q(gatesPer, 0.5)} p90 ${q(gatesPer, 0.9)} max ${q(gatesPer, 1)}; roads out per plate: median ${q(roadsPer, 0.5)} p90 ${q(roadsPer, 0.9)} max ${q(roadsPer, 1)}`);
