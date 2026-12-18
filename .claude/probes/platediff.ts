// world 1's first plate, part by part, in Node — compare with out/platediff.html in another browser
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(16).padStart(8, "0"); };
const r2 = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v);
const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: 1 });
const ctx = cityContext(world.cities[0]);
const L = generateCityLayout(ctx, 1) as unknown as Record<string, unknown>;
console.log(`ctx ${fnv(JSON.stringify(ctx))} ${fnv(JSON.stringify(ctx, r2))}`);
for (const k of Object.keys(L)) console.log(`${k} ${fnv(JSON.stringify(L[k]))} ${fnv(JSON.stringify(L[k], r2))}`);
console.log(`sin ${Math.sin(1e6).toPrecision(17)} pow ${Math.pow(1.1, 0.7).toPrecision(17)} atan2 ${Math.atan2(0.3, 0.7).toPrecision(17)}`);
