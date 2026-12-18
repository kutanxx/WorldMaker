// A port's nearest boundary point to its sea, and its archetype/arc — `PORT=seed:id`; run at a rev and now.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
const [s, id] = (process.env.PORT ?? "10:25").split(":").map(Number);
const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: s });
const c = world.cities[id];
const l = generateCityLayout(cityContext(c), s);
const sea = l.water.bodies[0] as [number, number][];
const seg = (p: number[], a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); return Math.sqrt((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2); };
const gap = (p: number[]) => pointInPolygon(p as [number, number], sea) ? 0 : Math.min(...sea.map((a, i) => seg(p, a, sea[(i + 1) % sea.length])));
console.log(JSON.stringify({ name: c.name, arch: l.archetype.id, kind: l.water.kind, harbor: !!l.harbor, minGap: Math.min(...l.boundary.map(gap)), bodies: l.water.bodies.length, seaPts: sea.length, seaArc: c.seaArc, seaBearing: c.seaBearing }));
