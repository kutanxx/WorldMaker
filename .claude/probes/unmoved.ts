import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
const out: string[] = [];
for (let s = 1; s <= 12; s++) { const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world; for (const c of w.cities) if (!c.roads?.length) out.push(`${s}:${c.id}`); }
console.log("towns with no world road:", out.join(" "));
