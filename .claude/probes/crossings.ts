// Where do the town's streets cross its wall, and how near do those crossings come to the world's roads?
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
type P = [number, number];
const ang = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const deg = (r: number) => Math.round(r * 180 / Math.PI);
const cross = (a: P, b: P, c: P, d: P): P | null => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null;
};
const near: number[] = [], counts: number[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (!c.roads?.length) continue;
    const L = generateCityLayout(cityContext(c), s);
    if (!L.wall) continue;
    const cx = L.bounds.w / 2, cy = L.bounds.h / 2;
    const streets = [...L.mainRoads, ...L.minorRoads] as P[][];
    const pts: P[] = [];
    for (const st of streets) for (let i = 0; i + 1 < st.length; i++) for (const seg of L.wall.segments as P[][]) for (let j = 0; j + 1 < seg.length; j++) { const x = cross(st[i], st[i + 1], seg[j], seg[j + 1]); if (x) pts.push(x); }
    counts.push(pts.length);
    for (const r of c.roads) near.push(pts.length ? Math.min(...pts.map((p) => ang(Math.atan2(p[1] - cy, p[0] - cx), r.bearing))) : Math.PI);
  }
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
console.log(`street/wall crossings per town: p10 ${q(counts, 0.1)} median ${q(counts, 0.5)} p90 ${q(counts, 0.9)}`);
console.log(`road to nearest crossing: median ${deg(q(near, 0.5))} p75 ${deg(q(near, 0.75))} p90 ${deg(q(near, 0.9))}; > 20deg ${near.filter((x) => x > Math.PI / 9).length}, > 45deg ${near.filter((x) => x > Math.PI / 4).length} of ${near.length}`);
