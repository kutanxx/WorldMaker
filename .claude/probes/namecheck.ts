import { toHangul, properNoun } from "C:/projects/WorldMaker/src/engine/hangul";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
for (const s of ["Winterfell", "Quixby", "아르델", "Ardel", "Minas Tirith"]) {
  let out: string; try { out = toHangul(s); } catch (e) { out = "THROWS " + (e as Error).message; }
  console.log(JSON.stringify(s), "->", JSON.stringify(out));
}
const w = generateWorld({ ...DEFAULT_PARAMS, seed: 1 }).world;
const h = simulateHistory(w, 1);
const n = { towns: w.cities.length, realms: h.polities.length, regions: w.regions.length, rivers: w.rivers.length, provinces: w.provinces.length, peoples: w.cultures.length };
const total = Object.values(n).reduce((a, b) => a + b, 1);
console.log("world 1 names:", JSON.stringify(n), "total incl. the world", total);
const book: Record<string, string> = {};
let k = 0; for (const [kind, count] of Object.entries(n)) for (let i = 0; i < count; i++) book[`${kind[0]}${i}`] = "이름" + (k++);
const json = JSON.stringify(book);
console.log(`every name renamed to a 3-syllable Korean word: JSON ${json.length} chars, in a URL (encodeURIComponent) ${encodeURIComponent(json).length} chars`);
