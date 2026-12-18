// Numbers under the research ideas: history events with a place, road trips in days, towns no road reaches.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { KM_PER_UNIT } from "C:/projects/WorldMaker/src/ui/scaleBar";
const kinds: Record<string, number[]> = {};
const lens: number[] = [], ratio: number[] = [];
let towns = 0, roadless = 0, worldsWithRoadless = 0;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const per: Record<string, number> = {};
  for (const e of h.events) per[e.type] = (per[e.type] ?? 0) + 1;
  for (const k of Object.keys(per)) (kinds[k] ??= []).push(per[k]);
  for (const r of w.roads) { lens.push(r.length * KM_PER_UNIT); ratio.push(r.effort / r.length); }
}
for (let s = 1; s <= 60; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  let n = 0;
  for (const c of w.cities) { towns++; if (!c.roads?.length) { roadless++; n++; } }
  if (n) worldsWithRoadless++;
}
const q = (a: number[], p: number) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(p * (b.length - 1))]; };
console.log("events per world (median, max):", Object.entries(kinds).map(([k, v]) => `${k} ${q(v, 0.5)}/${Math.max(...v)}`).join(" · "));
console.log(`roads ${lens.length}: km p10 ${q(lens, 0.1).toFixed(0)} median ${q(lens, 0.5).toFixed(0)} p90 ${q(lens, 0.9).toFixed(0)} max ${Math.max(...lens).toFixed(0)}; effort/length median ${q(ratio, 0.5).toFixed(2)} p90 ${q(ratio, 0.9).toFixed(2)}`);
console.log(`60 worlds: towns ${towns}, no road ${roadless} (${(100 * roadless / towns).toFixed(1)}%), in ${worldsWithRoadless} worlds`);
console.log("KM_PER_UNIT", KM_PER_UNIT);
