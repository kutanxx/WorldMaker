// Which of world 1's named rivers cross the region-export test page (x230 y250, 3x), and where their
// names stand (the renderer's middle point) — for regionPage.test.ts.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";

const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: 1 });
const page = { x: 230, y: 250, w: 1000 / 3, h: 700 / 3 };
const on = ([x, y]: [number, number], m = 0) => x >= page.x + m && x <= page.x + page.w - m && y >= page.y + m && y <= page.y + page.h - m;
world.rivers.forEach((r, vi) => {
  const mid = r.path[Math.floor(r.path.length / 2)];
  let best = 0, run = 0;
  for (const p of r.path) { run = on(p, 10) ? run + 1 : 0; best = Math.max(best, run); }
  console.log(`v${vi} ${r.name} points ${r.path.length} middle ${mid.map((v) => v.toFixed(0))} on page ${on(mid)} longest run on page ${best}`);
});
console.log("cities on page:", world.cities.filter((c) => on([c.x, c.y])).map((c) => `${c.id}:${c.name}`).join(" "));
