// (platehash with NOWOODS=1: the drawing less the woods too — the proof the 2026-10-12 forest moved only woods)
// the DRAWING of each plate: its layout less `suburbRoadTo` (where its roads out go — a note, not a drawn thing; see city.test)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const fnv = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; };
const out: Record<string, { h: number; castle: boolean; arch: string }> = {};
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) { const L = generateCityLayout(cityContext(c), s); out[`${s}:${c.id}`] = { h: fnv(JSON.stringify(L, (k, v) => (k === "suburbRoadTo" || (process.env.NOWOODS && k === "woods") || (process.env.NOMARKS && k === "marks") ? undefined : v))), castle: !!L.castle, arch: L.archetype.id }; }
}
console.log(JSON.stringify(out));
