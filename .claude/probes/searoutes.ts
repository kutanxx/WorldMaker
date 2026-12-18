// Three rules for which ports get a sea route, over worlds 1..12 (all towns standing):
//  A. the relative neighbourhood graph over the ports by the way over water (roads' own rule)
//  B. A, kept only where the sea is the better way: no road links them, or the road is 1.5x+ the voyage
//  C. only between landmasses: the cheapest port-to-port crossing for each pair of landmasses, then a
//     minimum spanning tree over the landmasses (every landmass with a port reached, fewest crossings)
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS, type World } from "C:/projects/WorldMaker/src/types/world";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
export const RATIO = Number(process.env.RATIO ?? 1.5);
export function seaNet(w: World) {
  const g = w.grid, T = w.terrain;
  const px = (c: number) => g.points[c * 2], py = (c: number) => g.points[c * 2 + 1];
  const ports = w.cities.filter((c) => c.coastal).map((c) => c.id);
  const portCell = new Set(ports.map((id) => w.cities[id].cell));
  const overSea = (from: number) => {
    const dist = new Float64Array(g.count).fill(Infinity), prev = new Int32Array(g.count).fill(-1), done = new Uint8Array(g.count);
    dist[from] = 0;
    const heap = [from];
    const less = (a: number, b: number) => dist[a] < dist[b] || (dist[a] === dist[b] && a < b);
    const up = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
    const down = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < heap.length && less(heap[l], heap[s])) s = l; if (r < heap.length && less(heap[r], heap[s])) s = r; if (s === i) return; [heap[i], heap[s]] = [heap[s], heap[i]]; i = s; } };
    while (heap.length) {
      const c = heap[0]; const last = heap.pop()!; if (heap.length) { heap[0] = last; down(0); }
      if (done[c]) continue; done[c] = 1;
      if (c !== from && T[c] !== OCEAN) continue;            // a port is where a voyage ends, not a way through
      for (const n of g.neighbors[c]) {
        if (done[n] || (T[n] !== OCEAN && !portCell.has(n))) continue;
        const d = dist[c] + Math.hypot(px(n) - px(c), py(n) - py(c));
        if (d < dist[n]) { dist[n] = d; prev[n] = c; heap.push(n); up(heap.length - 1); }
      }
    }
    return { dist, prev };
  };
  const trees = new Map(ports.map((id) => [id, overSea(w.cities[id].cell)]));
  const sea = (a: number, b: number) => (a < b ? trees.get(a)!.dist[w.cities[b].cell] : trees.get(b)!.dist[w.cities[a].cell]);
  const route = (a: number, b: number) => { const lo = Math.min(a, b), hi = Math.max(a, b); const p: number[] = []; for (let c = w.cities[hi].cell; c !== -1; c = trees.get(lo)!.prev[c]) p.push(c); return p.reverse(); };
  // land: shortest way over the road network (road length)
  const adj = new Map<number, [number, number][]>();
  for (const r of w.roads) { (adj.get(r.a) ?? adj.set(r.a, []).get(r.a)!).push([r.b, r.length]); (adj.get(r.b) ?? adj.set(r.b, []).get(r.b)!).push([r.a, r.length]); }
  const landFrom = (s: number) => { const d = new Map<number, number>([[s, 0]]); const open = new Set([s]); while (open.size) { let u = -1; for (const x of open) if (u < 0 || d.get(x)! < d.get(u)!) u = x; open.delete(u); for (const [o, l] of adj.get(u) ?? []) { const nd = d.get(u)! + l; if (nd < (d.get(o) ?? Infinity)) { d.set(o, nd); open.add(o); } } } return d; };
  const land = new Map(ports.map((id) => [id, landFrom(id)]));
  const landLen = (a: number, b: number) => land.get(a)!.get(b) ?? Infinity;
  // A
  const A: [number, number][] = [];
  for (let i = 0; i < ports.length; i++) for (let j = i + 1; j < ports.length; j++) {
    const a = ports[i], b = ports[j], ab = sea(a, b);
    if (!Number.isFinite(ab)) continue;
    if (!ports.some((c) => c !== a && c !== b && Math.max(sea(a, c), sea(c, b)) < ab)) A.push([a, b]);
  }
  const B = A.filter(([a, b]) => landLen(a, b) > RATIO * sea(a, b));
  // C: landmasses
  const mass = new Int32Array(g.count).fill(-1); let m = 0;
  for (let i = 0; i < g.count; i++) { if (T[i] === OCEAN || mass[i] >= 0) continue; const q = [i]; mass[i] = m; while (q.length) { const c = q.pop()!; for (const n of g.neighbors[c]) if (T[n] !== OCEAN && mass[n] < 0) { mass[n] = m; q.push(n); } } m++; }
  const massOf = (id: number) => mass[w.cities[id].cell];
  const best = new Map<string, [number, number, number]>();
  for (let i = 0; i < ports.length; i++) for (let j = i + 1; j < ports.length; j++) {
    const a = ports[i], b = ports[j]; if (massOf(a) === massOf(b)) continue;
    const ab = sea(a, b); if (!Number.isFinite(ab)) continue;
    const k = `${Math.min(massOf(a), massOf(b))}-${Math.max(massOf(a), massOf(b))}`;
    if (!best.has(k) || ab < best.get(k)![2]) best.set(k, [a, b, ab]);
  }
  const parent = new Map<number, number>(); const find = (x: number): number => { while (parent.has(x) && parent.get(x) !== x) x = parent.get(x)!; return x; };
  const C: [number, number][] = [];
  for (const [a, b] of [...best.values()].sort((x, y) => x[2] - y[2])) { const ra = find(massOf(a)), rb = find(massOf(b)); if (ra === rb) continue; parent.set(ra, rb); C.push([a, b]); }
  const len = (E: [number, number][]) => E.reduce((s, [a, b]) => s + sea(a, b), 0);
  return { ports, A, B, C, sea, landLen, route, len, massOf, px, py };
}
if (!process.env.NOMAIN) {
  const tot = { ports: 0, A: 0, B: 0, C: 0, lenA: 0, lenB: 0, lenC: 0, roadless: 0, roadlessB: 0, roadlessC: 0, portsB: 0, portsA: 0 };
  const per: string[] = [];
  for (let s = 1; s <= 12; s++) {
    const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
    const n = seaNet(w);
    tot.ports += n.ports.length; tot.A += n.A.length; tot.B += n.B.length; tot.C += n.C.length;
    tot.lenA += n.len(n.A); tot.lenB += n.len(n.B); tot.lenC += n.len(n.C);
    const on = (E: [number, number][], id: number) => E.some(([a, b]) => a === id || b === id);
    for (const c of w.cities) if (!c.roads?.length) { tot.roadless++; if (on(n.B, c.id)) tot.roadlessB++; if (on(n.C, c.id)) tot.roadlessC++; }
    tot.portsA += n.ports.filter((id) => on(n.A, id)).length; tot.portsB += n.ports.filter((id) => on(n.B, id)).length;
    per.push(`${s}: ports ${n.ports.length} A ${n.A.length} B ${n.B.length} C ${n.C.length}`);
  }
  console.log(`RATIO ${RATIO}; 12 worlds: ports ${tot.ports}; routes A ${tot.A} (len ${tot.lenA.toFixed(0)}) · B ${tot.B} (len ${tot.lenB.toFixed(0)}) · C ${tot.C} (len ${tot.lenC.toFixed(0)}); ports with a route A ${tot.portsA} B ${tot.portsB}; roadless towns ${tot.roadless}: reached by B ${tot.roadlessB}, C ${tot.roadlessC}`);
  console.log(per.join(" | "));
}

// A ship's course: the water path pulled straight — from each point, the farthest later point the
// straight leg to which stays over water (sampled every 2 units against the nearest cell).
export function puller(w: World) {
  const g = w.grid, T = w.terrain;
  const B = 20, cols = Math.ceil(g.width / B), rows = Math.ceil(g.height / B);
  const buckets: number[][] = Array.from({ length: cols * rows }, () => []);
  for (let i = 0; i < g.count; i++) { const x = g.points[2 * i], y = g.points[2 * i + 1]; buckets[Math.min(rows - 1, Math.floor(y / B)) * cols + Math.min(cols - 1, Math.floor(x / B))].push(i); }
  const cellAt = (x: number, y: number) => {
    const cx = Math.floor(x / B), cy = Math.floor(y / B); let best = -1, bd = Infinity;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= cols || Y >= rows) continue; for (const i of buckets[Y * cols + X]) { const d = (g.points[2 * i] - x) ** 2 + (g.points[2 * i + 1] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
    return best;
  };
  const wet = (ax: number, ay: number, bx: number, by: number, ends: Set<number>) => {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 2));
    for (let k = 0; k <= n; k++) { const c = cellAt(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n); if (T[c] !== OCEAN && !ends.has(c)) return false; }
    return true;
  };
  return (cells: number[]): [number, number][] => {
    const P = cells.map((c) => [g.points[2 * c], g.points[2 * c + 1]] as [number, number]);
    const ends = new Set([cells[0], cells[cells.length - 1]]);
    const out: [number, number][] = [P[0]];
    let i = 0;
    while (i < P.length - 1) {
      let j = P.length - 1;
      while (j > i + 1 && !wet(P[i][0], P[i][1], P[j][0], P[j][1], ends)) j--;
      out.push(P[j]); i = j;
    }
    return out;
  };
}
