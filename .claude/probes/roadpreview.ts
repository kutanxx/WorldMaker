// Three ways the world map's roads could follow the chronicle, measured over every step of the play
// (worlds 1..12) and drawn for world 1 as a preview page (OUT=<file.html>):
//   A. the whole network (worldRoads.ts), a road shown once both its ends stand
//   B. the network re-drawn among the towns standing that year
//   C. the whole network, always
// "lost" is drawn road length (cell edges, map units) that one step of the play takes away again.
import { writeFileSync } from "node:fs";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS, type World } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { MOUNTAIN, OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
import { BIOME_COLORS } from "C:/projects/WorldMaker/src/engine/biome";
import { riverSize } from "C:/projects/WorldMaker/src/engine/rivers";
import { properName } from "C:/projects/WorldMaker/src/ui/properName";

// the costs of worldRoads.ts
const ROAD_MOUNTAIN = 3, ROAD_CLIMB = 8;
type Edge = [number, number];

function network(w: World) {
  const g = w.grid, H = w.heights, T = w.terrain;
  const px = (c: number) => g.points[c * 2], py = (c: number) => g.points[c * 2 + 1];
  const weight = (c: number) => (T[c] === MOUNTAIN ? ROAD_MOUNTAIN : 1);
  const step = (a: number, b: number) => Math.hypot(px(b) - px(a), py(b) - py(a)) * ((weight(a) + weight(b)) / 2) * (1 + ROAD_CLIMB * Math.abs(H[b] - H[a]));
  const overLand = (from: number) => {
    const dist = new Float64Array(g.count).fill(Infinity), prev = new Int32Array(g.count).fill(-1);
    dist[from] = 0;
    const heap: number[] = [from];
    const less = (a: number, b: number) => dist[a] < dist[b] || (dist[a] === dist[b] && a < b);
    const up = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
    const down = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < heap.length && less(heap[l], heap[s])) s = l; if (r < heap.length && less(heap[r], heap[s])) s = r; if (s === i) return; [heap[i], heap[s]] = [heap[s], heap[i]]; i = s; } };
    const done = new Uint8Array(g.count);
    while (heap.length) {
      const c = heap[0]; const last = heap.pop()!; if (heap.length) { heap[0] = last; down(0); }
      if (done[c]) continue; done[c] = 1;
      for (const n of g.neighbors[c]) { if (T[n] === OCEAN || done[n]) continue; const d = dist[c] + step(c, n); if (d < dist[n]) { dist[n] = d; prev[n] = c; heap.push(n); up(heap.length - 1); } }
    }
    return { dist, prev };
  };
  const towns = w.cities;
  const trees = towns.map((t) => overLand(t.cell));
  const cost = (a: number, b: number) => (a < b ? trees[a].dist[towns[b].cell] : trees[b].dist[towns[a].cell]);
  const rngOver = (ids: number[]): Edge[] => {
    const out: Edge[] = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = Math.min(ids[i], ids[j]), b = Math.max(ids[i], ids[j]);
      const ab = cost(a, b);
      if (!Number.isFinite(ab) || towns[a].cell === towns[b].cell) continue;
      let beaten = false;
      for (const c of ids) { if (c === a || c === b) continue; if (Math.max(cost(a, c), cost(c, b)) < ab) { beaten = true; break; } }
      if (!beaten) out.push([a, b]);
    }
    return out;
  };
  const route = ([a, b]: Edge) => { const p: number[] = []; for (let c = towns[b].cell; c !== -1; c = trees[a].prev[c]) p.push(c); return p; };
  // D: over the whole network (each road weighted by its route's cost), the roads on the cheapest way
  // between some two towns standing that year. Monotone: the standing towns only grow.
  const onWays = (full: Edge[], ids: number[]): Edge[] => {
    const adj = new Map<number, { to: number; w: number; e: Edge }[]>();
    for (const e of full) { const w = cost(e[0], e[1]); (adj.get(e[0]) ?? adj.set(e[0], []).get(e[0])!).push({ to: e[1], w, e }); (adj.get(e[1]) ?? adj.set(e[1], []).get(e[1])!).push({ to: e[0], w, e }); }
    const keep = new Set<Edge>();
    const set = new Set(ids);
    for (const s of ids) {
      const dist = new Map<number, number>([[s, 0]]), via = new Map<number, { from: number; e: Edge }>();
      const todo = new Set<number>([s]);
      while (todo.size) {
        let u = -1; for (const x of todo) if (u < 0 || dist.get(x)! < dist.get(u)! || (dist.get(x) === dist.get(u) && x < u)) u = x;
        todo.delete(u);
        for (const { to, w, e } of adj.get(u) ?? []) { const d = dist.get(u)! + w; if (d < (dist.get(to) ?? Infinity)) { dist.set(to, d); via.set(to, { from: u, e }); todo.add(to); } }
      }
      for (const t of ids) if (t > s && via.has(t)) for (let x = t; x !== s; x = via.get(x)!.from) keep.add(via.get(x)!.e);
    }
    void set;
    return full.filter((e) => keep.has(e));
  };
  const drawn = (edges: Edge[]) => {       // cell edge -> length, shared stretches once
    const m = new Map<string, number>();
    for (const e of edges) { const p = route(e); for (let k = 0; k + 1 < p.length; k++) { const u = Math.min(p[k], p[k + 1]), v = Math.max(p[k], p[k + 1]); m.set(`${u}-${v}`, Math.hypot(px(u) - px(v), py(u) - py(v))); } }
    return m;
  };
  return { rngOver, route, drawn, onWays, px, py };
}

const len = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);
const lost = (prev: Map<string, number>, now: Map<string, number>) => [...prev].reduce((s, [k, l]) => s + (now.has(k) ? 0 : l), 0);

let capsNoRoadA = 0, capsNoRoadD = 0, caps = 0, lostA = 0, lostB = 0, lostD = 0, drawnB = 0, drawnA = 0, stepsLostB = 0, steps = 0, vanishB = 0, maxStepLostB = 0, sanity = 0;
let y0 = { standing: 0, A: 0, B: 0, D: 0, lonelyA: 0, lonelyD: 0, throughD: 0, lenA: 0, lenB: 0, lenD: 0 };
for (let s = 1; s <= 12; s++) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  if (!w.cities.every((c, i) => c.id === i)) throw new Error("city id != index");
  const h = simulateHistory(w, s);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const net = network(w);
  const all = w.cities.map((c) => c.id);
  const full = net.rngOver(all);
  // sanity: the same network worldRoads.ts gave the world
  const worldEdges = new Set(w.cities.flatMap((c) => (c.roads ?? []).filter((r) => c.id < r.to).map((r) => `${c.id}-${r.to}`)));
  if (full.length !== worldEdges.size || full.some(([a, b]) => !worldEdges.has(`${a}-${b}`))) sanity++;
  let pA: Map<string, number> | null = null, pB: Map<string, number> | null = null, pBe: Set<string> | null = null, pD: Map<string, number> | null = null;
  for (const snap of h.snapshots) {
    const ids = all.filter((id) => (f.get(id) ?? 0) <= snap.year), set = new Set(ids);
    const A = full.filter(([a, b]) => set.has(a) && set.has(b)), B = net.rngOver(ids), D = net.onWays(full, ids);
    const dA = net.drawn(A), dB = net.drawn(B), dD = net.drawn(D);
    const lonely = (E: Edge[]) => ids.filter((id) => !E.some(([a, b]) => a === id || b === id)).length;
    if (snap.year === 0) {
      for (const c of w.cities) if (c.isCapital) {
        caps++;
        if (!A.some(([a, b]) => a === c.id || b === c.id)) capsNoRoadA++;
        if (!D.some(([a, b]) => a === c.id || b === c.id)) capsNoRoadD++;
      }
      y0.standing += ids.length; y0.A += A.length; y0.B += B.length; y0.D += D.length;
      y0.lonelyA += lonely(A); y0.lonelyD += lonely(D);
      y0.throughD += D.filter(([a, b]) => !set.has(a) || !set.has(b)).length;
      y0.lenA += len(dA); y0.lenB += len(dB); y0.lenD += len(dD);
    }
    if (pA && pB && pBe && pD) {
      steps++;
      lostA += lost(pA, dA); lostD += lost(pD, dD);
      const lb = lost(pB, dB); lostB += lb; if (lb > 0) stepsLostB++;
      maxStepLostB = Math.max(maxStepLostB, lb / Math.max(1, len(pB)));
      const eB = new Set(B.map(([a, b]) => `${a}-${b}`)); vanishB += [...pBe].filter((k) => !eB.has(k)).length;
    }
    drawnA += len(dA); drawnB += len(dB);
    pA = dA; pB = dB; pD = dD; pBe = new Set(B.map(([a, b]) => `${a}-${b}`));
  }
}
console.log(`sanity (worlds whose re-computed network differs from worldRoads.ts): ${sanity}`);
console.log(`year 0: towns standing ${y0.standing}; roads A ${y0.A} / B ${y0.B} / D ${y0.D} (D through a site not founded yet: ${y0.throughD}); standing towns with no road A ${y0.lonelyA} / D ${y0.lonelyD}; capitals with no road A ${capsNoRoadA}/${caps} / D ${capsNoRoadD}/${caps}`);
console.log(`year 0 drawn length (map units): A ${y0.lenA.toFixed(0)} / B ${y0.lenB.toFixed(0)} / D ${y0.lenD.toFixed(0)}`);
console.log(`over ${steps} steps of the play (12 worlds): A loses ${lostA.toFixed(0)} units of drawn road, D loses ${lostD.toFixed(0)}; B loses ${lostB.toFixed(0)} (${(100 * lostB / (drawnB / (steps + 12))).toFixed(0)}% of an average step's drawing, spread over ${stepsLostB} steps; worst step ${(100 * maxStepLostB).toFixed(0)}% of what was drawn), roads vanishing ${vanishB}`);

// ---- the preview: world 1 at year 0 and ~200 ----
const out = process.env.OUT;
if (out) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: 1 }).world;
  const h = simulateHistory(w, 1);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const net = network(w);
  const all = w.cities.map((c) => c.id);
  const full = net.rngOver(all);
  const g = w.grid;
  const byBiome = new Map<number, string>();
  for (let i = 0; i < g.count; i++) {
    if (w.terrain[i] === OCEAN) continue;
    const poly = g.polygons[i];
    byBiome.set(w.biome[i], (byBiome.get(w.biome[i]) ?? "") + "M" + poly.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L") + "Z");
  }
  const maxF = w.riverNet.reduce((m, s) => Math.max(m, s.f), 0);
  const rivers = w.riverNet.map((s) => `<path d="M${s.x1.toFixed(1)},${s.y1.toFixed(1)}L${s.x2.toFixed(1)},${s.y2.toFixed(1)}" stroke="#5b83a6" stroke-width="${[0.9, 1.5, 2.1][riverSize(s.f, maxF)]}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`).join("");
  const base = `<svg style="display:none"><symbol id="base" viewBox="0 0 ${g.width} ${g.height}"><rect width="${g.width}" height="${g.height}" fill="${BIOME_COLORS[0]}"/>${[...byBiome].map(([b, d]) => `<path d="${d}" fill="${BIOME_COLORS[b]}"/>`).join("")}${rivers}</symbol></svg>`;
  const star = (cx: number, cy: number) => { let d = ""; for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.9 : 4.2, a = -Math.PI / 2 + (i * Math.PI) / 5; d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1); } return d + "Z"; };
  const Y2 = h.snapshots.map((x) => x.year).reduce((b, y) => (Math.abs(y - 200) < Math.abs(b - 200) ? y : b), 0);
  const panel = (kind: "A" | "B" | "C" | "D", year: number) => {
    const ids = all.filter((id) => (f.get(id) ?? 0) <= year), set = new Set(ids);
    const edges = kind === "A" ? full.filter(([a, b]) => set.has(a) && set.has(b)) : kind === "B" ? net.rngOver(ids) : kind === "D" ? net.onWays(full, ids) : full;
    const d = edges.map((e) => "M" + net.route(e).map((c) => `${net.px(c).toFixed(1)},${net.py(c).toFixed(1)}`).join("L")).join("");
    const roadless = ids.filter((id) => !edges.some(([a, b]) => a === id || b === id)).length;
    const marks = ids.map((id) => { const c = w.cities[id]; return c.isCapital
      ? `<path d="${star(c.x, c.y)}" fill="#3c2f1c" stroke="#f3ead2" stroke-width="0.7"/><text x="${c.x + 5}" y="${c.y + 3}" font-size="11" font-weight="600" fill="#2a2118" stroke="#f3ead2" stroke-width="2" paint-order="stroke">${properName("ko", c.name)}</text>`
      : `<circle cx="${c.x}" cy="${c.y}" r="2.3" fill="#3c2f1c" stroke="#f3ead2" stroke-width="0.9"/>`; }).join("");
    const label = { A: "(가) 양 끝 읍이 선 해부터", B: "(나) 그해 선 읍끼리 다시", C: "(다) 연도 무시, 늘 전부", D: "(라) 선 읍 사이를 잇는 길만" }[kind];
    const toNowhere = kind === "D" ? 0 : edges.filter(([a, b]) => !set.has(a) || !set.has(b)).length;
    const through = kind === "D" ? new Set(edges.flat().filter((id) => !set.has(id))).size : 0;
    const note = `${year}년 · 선 읍 ${ids.length} · 길 ${edges.length}${roadless ? ` · 길 없는 읍 ${roadless}` : ""}${toNowhere ? ` · 없는 읍으로 가는 길 ${toNowhere}` : ""}${through ? ` · 아직 안 선 읍 자리 ${through}곳을 지나감` : ""}`;
    return `<figure><svg viewBox="0 0 ${g.width} ${g.height}"><use href="#base"/><path d="${d}" fill="none" stroke="#a0452e" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${marks}</svg><figcaption><b>${label}</b><br>${note}</figcaption></figure>`;
  };
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>길과 연표 미리보기</title><style>
  body{margin:16px;background:#f3ead2;color:#2a2118;font:14px/1.45 system-ui,sans-serif}
  h1{font-size:17px;margin:0 0 4px} p{margin:0 0 12px;color:#5a4a33}
  .row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:18px}
  figure{margin:0} svg{width:100%;height:auto;display:block;border:1px solid #b9a77f} figcaption{margin-top:4px;font-size:13px}
  </style></head><body>${base}
  <h1>세계 1(소덴드) — 세계 지도의 길이 연표를 따르는 네 방식</h1>
  <p>실제 세계 1 데이터로 그림. 붉은 선 = 읍 사이의 길(땅 위 최단 경로, 지금 코드 그대로). 별 = 수도, 점 = 읍(그해에 선 것만). 선 색·굵기는 잠정.</p>
  <div class="row">${panel("D", 0)}${panel("A", 0)}${panel("B", 0)}${panel("C", 0)}</div>
  <div class="row">${panel("D", Y2)}${panel("A", Y2)}${panel("B", Y2)}${panel("C", Y2)}</div>
  <div class="row">${panel("D", 500)}</div>
  <p>500년엔 네 방식이 같다(읍 28, 길 ${full.length}).</p>
  </body></html>`;
  writeFileSync(out, html);
  console.log(`preview: ${out} (year 0 and ${Y2})`);
}
