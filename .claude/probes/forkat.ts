import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const w = generateWorld({ ...DEFAULT_PARAMS, seed: 2 }).world;
const c = w.cities[20];
const L = generateCityLayout(cityContext(c), 2);
L.wall!.gates.forEach((g, i) => console.log(`gate ${i} at ${g.map((v) => v.toFixed(0)).join(",")} roads ${JSON.stringify(L.wall!.gateRoads![i].map((r) => ({ to: r.to.map((id) => w.cities[id].name), deg: Math.round(r.bearing * 180 / Math.PI) })))}`));
console.log("roads out:", L.suburbRoads.map((r) => r.map((p) => p.map((v) => v.toFixed(0)).join(",")).join(" > ")).join(" | "));
