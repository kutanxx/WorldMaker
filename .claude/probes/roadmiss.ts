// Which world roads leave their plate more than 30 degrees off, and why?
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const ang = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const deg = (r: number) => Math.round(r * 180 / Math.PI);
const why: Record<string, number> = {}; const ex: Record<string, string[]> = {};
let all = 0, miss = 0;
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (!c.roads?.length) continue;
    const L = generateCityLayout(cityContext(c), s);
    const cx = L.bounds.w / 2, cy = L.bounds.h / 2;
    const exits = L.suburbRoads.map((r) => Math.atan2(r[r.length - 1][1] - cy, r[r.length - 1][0] - cx));
    const gr = L.wall?.gateRoads ?? [];
    for (const r of c.roads) {
      all++;
      const gap = Math.min(...exits.map((e) => ang(e, r.bearing)));
      if (gap <= Math.PI / 6) continue;
      miss++;
      // is this road served by a gate?
      const gi = gr.findIndex((g) => g.some((x) => x.to.includes(r.to)));
      let k: string;
      if (gi < 0) k = "no gate for it";
      else {
        const g = L.wall!.gates[gi];
        const gd = ang(Math.atan2(g[1] - cy, g[0] - cx), r.bearing);
        const own = L.suburbRoads.find((sr) => Math.hypot(sr[0][0] - g[0], sr[0][1] - g[1]) < 0.01);
        const merged = ang(gr[gi].find((x) => x.to.includes(r.to))!.bearing, r.bearing);
        k = !own ? "gate has no road out" : merged > Math.PI / 9 ? "merged with another road" : gd > 0.78 + 0.26 ? "gate too far round" : "road out could not turn";
        k += "";
        (ex[k] ??= []).length < 4 && ex[k].push(`${s}:${c.id} ${L.archetype.id} gap ${deg(gap)} gateDir ${deg(gd)}`);
      }
      if (gi < 0) (ex[k] ??= []).length < 6 && ex[k].push(`${s}:${c.id} ${L.archetype.id} gap ${deg(gap)} water ${L.water.kind} gates ${L.wall?.gates.length}`);
      why[k] = (why[k] ?? 0) + 1;
    }
  }
}
console.log(`roads ${all}, more than 30deg off ${miss} (${(100 * miss / all).toFixed(0)}%)`);
for (const [k, n] of Object.entries(why)) console.log(`  ${n}  ${k}   e.g. ${ex[k]?.join(" | ")}`);
