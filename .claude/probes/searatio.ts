process.env.NOMAIN = "1";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { seaNet } from "./searoutes";
const rows: string[] = [];
const tot: Record<string, number> = {};
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const n = seaNet(w);
  const cross = n.A.filter(([a, b]) => n.massOf(a) !== n.massOf(b));
  const r = (k: number) => n.A.filter(([a, b]) => n.landLen(a, b) > k * n.sea(a, b)).length;
  const row = { "cross": cross.length, "1.5": r(1.5), "2": r(2), "2.5": r(2.5), "3": r(3) };
  for (const [k, v] of Object.entries(row)) tot[k] = (tot[k] ?? 0) + v;
  rows.push(`${s}: ${Object.entries(row).map(([k, v]) => `${k}=${v}`).join(" ")}`);
}
console.log("totals", JSON.stringify(tot)); console.log(rows.join(" | "));
