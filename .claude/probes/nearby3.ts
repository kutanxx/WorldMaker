// The plate's Nearby row now that ports list their sea routes too (cityFacts): how long it runs.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { cityFacts } from "C:/projects/WorldMaker/src/ui/cityFacts";
import { KM_PER_UNIT } from "C:/projects/WorldMaker/src/ui/scaleBar";
import type { CityLayout } from "C:/projects/WorldMaker/src/engine/city";
const layout = { archetype: { id: "market" } } as unknown as CityLayout;
const sizes: Record<number, number> = {}; let sea = 0, max = 0; const worst: string[] = [];
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  for (const c of w.cities) {
    const n = cityFacts(w, c, layout, "ko", KM_PER_UNIT).neighbours;
    sizes[n.length] = (sizes[n.length] ?? 0) + 1;
    sea += n.filter((x) => x.bySea).length;
    if (n.length >= max) { if (n.length > max) worst.length = 0; max = n.length; worst.push(`${s}:${c.id}`); }
  }
}
console.log(`Nearby row lengths over 336 plates: ${JSON.stringify(sizes)}; entries by sea ${sea}; longest ${max} (${worst.join(" ")})`);
