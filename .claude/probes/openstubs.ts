import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const O = (globalThis as any).__OPEN = [] as number[];
let plates = 0, gates = 0;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) { const n = O.length; const L = generateCityLayout(cityContext(c), s); gates += L.wall?.gates.length ?? 0; if (O.length > n) plates++; }
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
console.log(`opened gates ${O.length} of ${gates} gates, on ${plates} plates; stub to the nearest street node: p10 ${q(O, 0.1).toFixed(0)} median ${q(O, 0.5).toFixed(0)} p90 ${q(O, 0.9).toFixed(0)} max ${q(O, 1).toFixed(0)}`);
for (const t of [15, 20, 25, 30]) console.log(`  within ${t}: ${O.filter((x) => x <= t).length}`);
