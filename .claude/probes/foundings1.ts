import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
const seed = Number(process.env.SEED ?? 1);
const w = generateWorld({ ...DEFAULT_PARAMS, seed }).world;
const h = simulateHistory(w, seed);
const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
console.log(JSON.stringify(Object.fromEntries(w.cities.map((c) => [c.id, f.get(c.id) ?? 0]))));
// how often does the list change while the scrubber plays? (steps at which at least one town is founded)
const steps = h.snapshots.map((s) => s.year);
const changes = steps.filter((y, i) => i > 0 && [...f.values()].some((fy) => fy > steps[i - 1] && fy <= y)).length;
console.log("steps", steps.length, "steps where a town appears", changes);
