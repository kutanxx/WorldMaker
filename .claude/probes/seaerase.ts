// With the sea routes in the network, is any road on no cheapest way even when every town stands
// (so the map would never draw it)? And any sea route? Over 60 worlds.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { roadsInUse } from "C:/projects/WorldMaker/src/engine/worldRoads";
let worlds = 0, roadsOff = 0, seaOff = 0, routes = 0, roads = 0, ms = 0; const ex: string[] = [];
for (let s = 1; s <= 60; s++) {
  const t0 = performance.now();
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  ms += performance.now() - t0;
  worlds++; routes += w.seaRoutes.length; roads += w.roads.length;
  const use = roadsInUse([...w.roads, ...w.seaRoutes.map((r) => ({ a: r.a, b: r.b, effort: r.length }))], () => true);
  const r = use.slice(0, w.roads.length).filter((u) => !u).length, sea = use.slice(w.roads.length).filter((u) => !u).length;
  roadsOff += r; seaOff += sea;
  if (r || sea) ex.push(`${s}: roads off ${r}, sea off ${sea}`);
}
console.log(`60 worlds: roads ${roads}, sea routes ${routes} (${(routes / worlds).toFixed(1)} a world); roads never drawn ${roadsOff}, sea routes never drawn ${seaOff}; ${(ms / worlds).toFixed(1)} ms a world`);
console.log(ex.join(" | "));
