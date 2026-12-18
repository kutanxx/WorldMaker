import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
const counts: number[] = [], gaps: number[] = [], lens: number[] = [];
let t = 0;
for (let s = 1; s <= 12; s++) {
  const t0 = performance.now();
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  t += performance.now() - t0;
  for (const c of w.cities) {
    counts.push(c.roads?.length ?? 0);
    for (const r of c.roads ?? []) {
      const o = w.cities[r.to], st = Math.atan2(o.y - c.y, o.x - c.x);
      gaps.push(Math.abs(Math.atan2(Math.sin(r.bearing - st), Math.cos(r.bearing - st))) * 180 / Math.PI);
      lens.push(Math.hypot(o.x - c.x, o.y - c.y));
    }
  }
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
const hist: Record<number, number> = {}; for (const n of counts) hist[n] = (hist[n] ?? 0) + 1;
console.log("roads per town", JSON.stringify(hist), "median", q(counts, 0.5));
console.log(`departure vs straight: median ${q(gaps, 0.5).toFixed(0)} p90 ${q(gaps, 0.9).toFixed(0)} max ${q(gaps, 1).toFixed(0)} deg`);
console.log(`road length (straight): median ${q(lens, 0.5).toFixed(0)} p90 ${q(lens, 0.9).toFixed(0)} units`);
console.log(`generateWorld x12: ${t.toFixed(0)} ms`);
