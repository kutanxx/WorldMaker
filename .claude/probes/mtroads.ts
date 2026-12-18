// How far do the lanes out of town run into a mountain mass? (mtdir flags any vertex inside)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { pointInPolygon } from "C:/projects/WorldMaker/src/engine/geometry";
type P = [number, number];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    if (!L.mountains.length) continue;
    const kinds: [string, P[][]][] = [["suburb lane", L.suburbRoads as P[][]], ["main road", L.mainRoads as P[][]], ["minor road", L.minorRoads as P[][]]];
    for (const [kind, roads] of kinds) for (const r of roads) {
      let inside = 0, total = 0;
      for (let i = 0; i + 1 < r.length; i++) {
        const a = r[i], b = r[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        total += len;
        const n = Math.max(1, Math.ceil(len / 1));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n, p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          // the town is drawn OVER the rock (clipped to its outline), so only the part outside the town shows
          if (!pointInPolygon(p, L.boundary) && L.mountains.some((m) => pointInPolygon(p, m.polygon))) inside += len / n;
        }
      }
      if (inside > 0) console.log(`${s}:${c.id} ${L.archetype.id} ${kind}: ${inside.toFixed(1)} of ${total.toFixed(1)} over rock outside the town`);
    }
  }
}
