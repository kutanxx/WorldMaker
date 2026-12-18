// the destination pin for city.test's byte-lock: FNV over JSON(layout.suburbRoadTo ?? null) of every town
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const fold = (h: number, c: number) => Math.imul(h ^ c, 16777619) >>> 0;
const fnv = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = fold(h, s.charCodeAt(i)); return h >>> 0; };
let multi = 0, outs = 0, named = 0;
for (const seed of [1, 12]) {
  const { world } = generateWorld({ ...DEFAULT_PARAMS, seed });
  let h = 2166136261 >>> 0, n = 0;
  for (const c of world.cities) { h = fold(h, fnv(JSON.stringify(generateCityLayout(cityContext(c), seed).suburbRoadTo ?? null))); n++; }
  console.log(seed, JSON.stringify({ h, n }));
}
for (let s = 1; s <= 12; s++) { const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world; for (const c of w.cities) { const l = generateCityLayout(cityContext(c), s); for (const to of l.suburbRoadTo ?? []) { outs++; if (to.length) named++; if (to.length > 1) multi++; } } }
console.log(`roads out ${outs}, with a destination ${named}, with two or more ${multi}`);
