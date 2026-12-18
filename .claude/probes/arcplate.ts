import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
// the world's arc measured here (the same as world.ts), so the HEAD copy can use it too
const rows: { world: number; plate: number }[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (!c.coastal) continue;
    const x = w.grid.points[c.cell * 2], y = w.grid.points[c.cell * 2 + 1];
    const near = new Set<number>(w.grid.neighbors[c.cell]); for (const n of w.grid.neighbors[c.cell]) for (const m of w.grid.neighbors[n]) near.add(m); near.delete(c.cell);
    const dist = new Array(36).fill(Infinity), sea = new Array(36).fill(false);
    for (const n of near) { const dx = w.grid.points[n * 2] - x, dy = w.grid.points[n * 2 + 1] - y, d = Math.hypot(dx, dy); const b = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 36) % 36; if (d < dist[b]) { dist[b] = d; sea[b] = w.terrain[n] === OCEAN; } }
    const wetAt = (b: number) => { for (let s2 = 0; s2 < 36; s2++) for (const k of [(b + s2) % 36, (b - s2 + 36) % 36]) if (dist[k] < Infinity) return sea[k]; return false; };
    let wet = 0; for (let b = 0; b < 36; b++) if (wetAt(b)) wet++;
    const L = generateCityLayout(cityContext(c), s);
    if (L.water.kind !== "sea") continue;
    const seaW = { ...L.water, bodies: L.water.bodies.slice(0, 1) };
    let wp = 0;
    for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * Math.PI; for (let r = 20; r <= 225; r += 5) if (inWater(seaW, [230 + Math.cos(a) * r, 230 + Math.sin(a) * r])) { wp++; break; } }
    rows.push({ world: wet / 36, plate: wp / 72 });
  }
}
rows.sort((p, q) => p.world - q.world);
const t = Math.floor(rows.length / 3);
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
const g = [rows.slice(0, t), rows.slice(t, 2 * t), rows.slice(2 * t)];
console.log(g.map((x, i) => `${["bays", "coasts", "headlands"][i]}: world ${(med(x.map((r) => r.world)) * 360).toFixed(0)}deg plate ${(med(x.map((r) => r.plate)) * 360).toFixed(0)}deg`).join(" | "));
// rank correlation
const n = rows.length; const rk = (arr: number[]) => { const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const r = new Array(n); idx.forEach(([, i], k) => (r[i] = k)); return r; };
const rw = rk(rows.map((r) => r.world)), rp = rk(rows.map((r) => r.plate));
let d2 = 0; for (let i = 0; i < n; i++) d2 += (rw[i] - rp[i]) ** 2;
console.log("spearman", (1 - (6 * d2) / (n * (n * n - 1))).toFixed(2), "n", n);
