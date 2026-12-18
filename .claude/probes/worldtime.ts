import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
for (let s = 1; s <= 12; s++) generateWorld({ ...DEFAULT_PARAMS, seed: s });   // warm up
let t = 0;
for (let rep = 0; rep < 3; rep++) for (let s = 1; s <= 12; s++) { const t0 = performance.now(); generateWorld({ ...DEFAULT_PARAMS, seed: s }); t += performance.now() - t0; }
console.log(`generateWorld: ${(t / 36).toFixed(1)} ms per world`);
