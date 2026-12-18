import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { overlapsWater, inWater } from "C:/projects/WorldMaker/src/engine/city/water";
import { pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
const angDiff = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const t: Record<string, number> = {}; const ex: Record<string, string[]> = {};
const hit = (k: string, e: string) => { t[k] = (t[k] ?? 0) + 1; (ex[k] ??= []).length < 6 && ex[k].push(e); };
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    const k = `${s}:${c.id}`;
    if (c.mountainBearing !== undefined && !L.mountains.length) hit("world mountains beside the town, none on the plate", k + " " + L.archetype.id);
    if (!L.mountains.length) continue;
    hit(`plate with mountains: ${["hilltopFortress", "hillside", "spur", "valleyPass"].includes(L.archetype.id) ? "mountain town" : "foothills"}`, k);
    if (c.mountainBearing === undefined) { hit("plate mountains with no world mountains beside the town", k); continue; }
    const dirs = L.mountains.map((m) => { let x = 0, y = 0; for (const p of m.innerEdge) { x += p[0] - 230; y += p[1] - 230; } return Math.atan2(y, x); });
    const best = Math.min(...dirs.map((d) => angDiff(d, c.mountainBearing!)));
    if (best > Math.PI / 4) hit("no plate mass within 45deg of the world's mountains", `${k} ${L.archetype.id} ${(best * 180 / Math.PI).toFixed(0)}`);
    // mountains over water / over the town / roads over them
    for (const m of L.mountains) if (overlapsWater(L.water, m.polygon)) { hit("a mountain mass over the water", k + " " + L.archetype.id); break; }
    for (const m of L.mountains) if (L.boundary.some((p) => pointInPolygon(p, m.polygon))) { hit("a mountain mass over the town (a boundary corner inside it)", k + " " + L.archetype.id); break; }
    if (L.suburbRoads.some((r) => r.some((p) => L.mountains.some((m) => pointInPolygon(p, m.polygon))))) hit("a road out of town into the mountains", k);
    if (!L.wall || L.wall.gates.length === 0) hit("a town with no gate", k);
    void inWater;
  }
}
for (const [k, v] of Object.entries(t).sort()) console.log(String(v).padStart(4), k, "  e.g.", ex[k].join(", "));
