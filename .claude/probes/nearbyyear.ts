// The plate's "Nearby" row and road-end labels name the towns the roads lead to, whatever the year.
// At the year the reader scrubbed to, how many of those towns are not founded yet?
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
for (const Y of [0, 100, 200, 300, 500]) {
  let standing = 0, entries = 0, early = 0, plates = 0, allEarly = 0;
  for (let s = 1; s <= 12; s++) {
    const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
    const h = simulateHistory(w, s);
    const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
    const up = (id: number) => (f.get(id) ?? 0) <= Y;
    for (const c of w.cities) {
      if (!up(c.id)) continue;
      standing++;
      const ns = w.roads.filter((r) => r.a === c.id || r.b === c.id).map((r) => (r.a === c.id ? r.b : r.a));
      const bad = ns.filter((n) => !up(n)).length;
      entries += ns.length; early += bad;
      if (bad) plates++;
      if (ns.length && bad === ns.length) allEarly++;
    }
  }
  console.log(`year ${Y}: standing towns ${standing}, Nearby entries ${entries}, naming a town not founded yet ${early} (${(100 * early / entries).toFixed(0)}%), plates with one+ ${plates}, plates where ALL are not founded yet ${allEarly}`);
}
