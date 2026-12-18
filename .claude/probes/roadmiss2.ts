// The world roads a plate's road out misses by 30+ degrees, one by one: which gate serves it, what the
// road out tried (roadOut's turns, and why each was refused), and whether a road from that gate straight
// to the plate's edge in the world road's own direction would be dry, off the rock and off the town.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { inMountains } from "C:/projects/WorldMaker/src/engine/city/mountain";
import { squareCrossing } from "C:/projects/WorldMaker/src/engine/city/riverStreets";
import { pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
const ang = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const deg = (r: number) => Math.round((r * 180) / Math.PI);
const OUT_TURNS = [0, 0.26, -0.26, 0.52, -0.52, 0.78, -0.78];
const center: P = [230, 230];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    if (!c.roads?.length) continue;
    const L = generateCityLayout(cityContext(c), s);
    const { w: W, h: H } = L.bounds;
    const exits = L.suburbRoads.map((r) => Math.atan2(r[r.length - 1][1] - center[1], r[r.length - 1][0] - center[0]));
    const gr = L.wall?.gateRoads ?? [];
    const dryLink = (a: P, b: P) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k <= n; k++) if (inWater(L.water, [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])) return false; return true; };
    const overRock = (a: P, b: P) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k <= n; k++) if (inMountains(L.mountains, [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])) return true; return false; };
    const throughTown = (a: P, b: P) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 1; k <= n; k++) if (pointInPolygon([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], L.boundary as P[])) return true; return false; };
    const inCanvas = (p: P) => p[0] > 3 && p[0] < W - 3 && p[1] > 3 && p[1] < H - 3;
    // roadOut's straight road for a turn from straight out of the town, and why it is refused
    const tryTurn = (g: P, turn: number) => {
      const dx = g[0] - center[0], dy = g[1] - center[1], gl = Math.hypot(dx, dy) || 1;
      const co = Math.cos(turn), si = Math.sin(turn);
      const ux = (dx * co - dy * si) / gl, uy = (dx * si + dy * co) / gl;
      const start: P = [g[0] + ux * 8, g[1] + uy * 8];
      const distX = ux > 0.001 ? (W - 3 - start[0]) / ux : ux < -0.001 ? (3 - start[0]) / ux : Infinity;
      const distY = uy > 0.001 ? (H - 3 - start[1]) / uy : uy < -0.001 ? (3 - start[1]) / uy : Infinity;
      const room = Math.min(distX, distY);
      const end: P = [start[0] + ux * (room - 1), start[1] + uy * (room - 1)];
      const why = room < 14 ? "room" : inWater(L.water, start) ? "start wet" : inMountains(L.mountains, start) ? "start on rock" : !inCanvas(start) ? "start off plate"
        : pointInPolygon(start, L.boundary as P[]) ? "start in town" : inWater(L.water, end) ? "end in water" : overRock(start, end) ? "over rock"
        : !dryLink(start, end) && !squareCrossing(start, end, L.water) ? "crosses water badly" : "ok";
      return { why, exit: Math.atan2(end[1] - center[1], end[0] - center[0]) };
    };
    for (const r of c.roads) {
      const gap = Math.min(...exits.map((e) => ang(e, r.bearing)));
      if (gap <= Math.PI / 6) continue;
      const gi = gr.findIndex((g) => g.some((x) => x.to.includes(r.to)));
      // the plate's edge in the road's own direction, from the middle
      const bx = Math.cos(r.bearing), by = Math.sin(r.bearing);
      const t = Math.min(bx > 0 ? (W - 4 - center[0]) / bx : bx < 0 ? (4 - center[0]) / bx : Infinity, by > 0 ? (H - 4 - center[1]) / by : by < 0 ? (4 - center[1]) / by : Infinity);
      const target: P = [center[0] + bx * t, center[1] + by * t];
      const head = `${s}:${c.id} ${L.archetype.id}${c.seaBearing !== undefined ? ` sea ${deg(c.seaBearing)} arc ${deg(c.seaArc ?? 0)}` : ""} road to ${r.to} at ${deg(r.bearing)} gap ${deg(gap)}`;
      if (gi < 0) {
        const gates = (L.wall?.gates ?? []).map((g) => deg(ang(Math.atan2(g[1] - center[1], g[0] - center[0]), r.bearing)));
        console.log(`${head} | NO GATE (gates at ${gates.join(",")} deg from it) | edge target ${inWater(L.water, target) ? "in water" : "dry"}`);
        continue;
      }
      const g = L.wall!.gates[gi] as P;
      const gd = ang(Math.atan2(g[1] - center[1], g[0] - center[0]), r.bearing);
      const radial = Math.atan2(g[1] - center[1], g[0] - center[0]);
      const off = Math.atan2(Math.sin(r.bearing - radial), Math.cos(r.bearing - radial));
      const tried = [...(Math.abs(off) <= 0.78 + 1e-9 ? [off] : []), ...[...OUT_TURNS].sort((a, b) => Math.abs(off - a) - Math.abs(off - b))]
        .map((tu) => { const x = tryTurn(g, tu); return `${deg(tu)}:${x.why}${x.why === "ok" ? `(exit off ${deg(ang(x.exit, r.bearing))})` : ""}`; });
      const straight = `${inWater(L.water, target) ? "target wet" : dryLink([g[0], g[1]], target) || squareCrossing([g[0], g[1]], target, L.water) ? "dry" : "wet"}${overRock([g[0], g[1]], target) ? " rock" : ""}${throughTown([g[0], g[1]], target) ? " through town" : ""}`;
      console.log(`${head} | gate ${deg(gd)} round | turns ${tried.slice(0, 4).join(" ")} | straight to edge: ${straight}`);
    }
  }
}
