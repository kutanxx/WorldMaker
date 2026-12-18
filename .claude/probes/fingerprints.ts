// The same list as out/fingerprint.html, in Node (V8) — the reference to compare a browser's page against.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { worldFingerprint, plateFingerprint } from "C:/projects/WorldMaker/src/engine/fingerprint";
const lines: string[] = [];
for (let s = 1; s <= 12; s++) {
  const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: s });
  lines.push(`w${s} ${worldFingerprint(world, simulateHistory(world, s))}`);
  if (s <= 2) for (const c of world.cities) lines.push(`p${s}:${c.id} ${plateFingerprint(generateCityLayout(cityContext(c), s))}`);
}
let h = 2166136261; for (const ch of lines.join("|")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
console.log(`node — all ${lines.length}: ${h.toString(16).toUpperCase()}`);
console.log(lines.join("  "));
