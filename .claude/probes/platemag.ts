// How much do two engines' plates differ? World 1 and 2's plates, each summarised as counts a reader would
// notice (buildings, trees, roads, ward types) plus a per-plate list of building centres to 0.5 — print in
// Node; the same is shown by out/platemag.html in another browser.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
export function summary(): string[] {
  const out: string[] = [];
  const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(16).padStart(8, "0").slice(0, 6); };
  for (const seed of [1, 2]) {
    const { world } = generateWorld({ ...DEFAULT_PARAMS, seed });
    for (const c of world.cities) {
      const L = generateCityLayout(cityContext(c), seed);
      const b = L.wards.flatMap((w) => w.buildings);
      const centres = b.map((p) => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return `${Math.round(x / p.length * 2)},${Math.round(y / p.length * 2)}`; }).sort().join(";");
      out.push(`${seed}:${c.id} b${b.length} t${L.features.trees.length} pt${L.parkTrees.length} w${L.countryside.woods.length} r${L.minorRoads.length} ${fnv(centres)}`);
    }
  }
  return out;
}
if (typeof document === "undefined") console.log(summary().join("\n"));
