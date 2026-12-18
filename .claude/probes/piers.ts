// A4's "piers over more than 6 of land" (ports.ts): the four plates, measured finely (0.02 steps) instead
// of the probe's one-unit samples
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { inWater } from "C:/projects/WorldMaker/src/engine/city/water";
let worst = 0; const rows: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const L = generateCityLayout(cityContext(c), s);
    if (!L.harbor) continue;
    const sea = { ...L.water, bodies: L.water.bodies.slice(0, 1) };
    for (const p of L.harbor.piers) {
      let dry = 0; const step = 0.02;
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i], b = p[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = 0; t < len; t += step) if (!inWater(sea, [a[0] + ((b[0] - a[0]) * t) / len, a[1] + ((b[1] - a[1]) * t) / len])) dry += step;
      }
      worst = Math.max(worst, dry);
      if (["1:10", "7:18", "11:2", "11:25"].includes(`${s}:${c.id}`) || dry > 6) rows.push(`${s}:${c.id} ${dry.toFixed(2)}`);
    }
  }
}
console.log("piers of the four plates (and any over 6):", rows.join(" | "));
console.log("worst land run over all piers, measured finely:", worst.toFixed(2));
