import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { properName } from "C:/projects/WorldMaker/src/ui/properName";
const w = generateWorld({ ...DEFAULT_PARAMS, seed: 1 }).world;
for (const id of [1, 0]) {
  const c = w.cities[id];
  const L = generateCityLayout(cityContext(c), 1);
  const compass = (b: number) => ["동", "남동", "남", "남서", "서", "북서", "북", "북동"][((Math.round(b / (Math.PI / 4)) % 8) + 8) % 8];
  console.log(`${properName("ko", c.name)} (${c.name}): roads ${c.roads?.map((r) => `${properName("ko", w.cities[r.to].name)} ${compass(r.bearing)}`).join(", ")}`);
  console.log("  gates:", L.wall!.gates.map((g, i) => `${compass(Math.atan2(g[1] - 230, g[0] - 230))}쪽 ${(L.wall!.gateRoads?.[i] ?? []).flatMap((r) => r.to).map((t) => properName("ko", w.cities[t].name)).join("·") || "(자체)"}`).join(" | "));
}
