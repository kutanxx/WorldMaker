// why 9:11's road to town 4 is not turned: the knee and each check, for the first few search angles
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { inMountains } from "C:/projects/WorldMaker/src/engine/city/mountain";
import { squareCrossing } from "C:/projects/WorldMaker/src/engine/city/riverStreets";
import { pointInPolygon, pointSegDist } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
const w = generateWorld({ ...DEFAULT_PARAMS, seed: 9 }).world;
const c = w.cities[11];
const L = generateCityLayout(cityContext(c), 9);
const center: P = [230, 230];
const r = c.roads!.find((x) => x.to === 4)!;
const gi = L.wall!.gateRoads!.findIndex((g) => g.some((x) => x.to.includes(4)));
const g = L.wall!.gates[gi] as P;
const gl = Math.hypot(g[0] - 230, g[1] - 230);
const reach = L.moat ? 11 : 8;
const knee: P = [g[0] + ((g[0] - 230) / gl) * reach, g[1] + ((g[1] - 230) / gl) * reach];
console.log("gate", g.map((v) => v.toFixed(1)), "moat", !!L.moat, "knee", knee.map((v) => v.toFixed(1)), "knee wet", inWater(L.water, knee), "knee in town", pointInPolygon(knee, L.boundary as P[]));
const dry = (a: P, b: P) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k <= n; k++) if (inWater(L.water, [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])) return false; return true; };
const town = (a: P, b: P) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 1; k <= n; k++) if (pointInPolygon([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], L.boundary as P[])) return true; return false; };
for (const deg of [0, 2, -2, 4, -4, 8, -8, 16, -16, 24, -24]) {
  const b = r.bearing + (deg * Math.PI) / 180, bx = Math.cos(b), by = Math.sin(b);
  const t = Math.min(bx > 0.001 ? (457 - 230) / bx : bx < -0.001 ? (3 - 230) / bx : Infinity, by > 0.001 ? (457 - 230) / by : by < -0.001 ? (3 - 230) / by : Infinity) - 1;
  const end: P = [230 + bx * t, 230 + by * t];
  const others = L.suburbRoads.map((s, i) => [i, Math.min(...s.slice(1).map((q, k) => pointSegDist(knee, s[k], q)))]);
  console.log(`${deg}: end ${end.map((v) => v.toFixed(0))} wet ${inWater(L.water, end)} dry ${dry(knee, end)} square ${squareCrossing(knee, end, L.water)} town ${town(knee, end)} rock ${L.mountains.length}`);
}
console.log("roads out", L.suburbRoads.map((s) => s.map((q) => q.map((v) => v.toFixed(0)).join(",")).join(" ")).join(" | "));
const deg = (x: number) => Math.round((x * 180) / Math.PI);
console.log("world roads", JSON.stringify(c.roads!.map((x) => [x.to, deg(x.bearing)])), "gate roads", JSON.stringify(L.wall!.gateRoads!.map((gr) => gr.map((x) => [x.to, deg(x.bearing)]))));
