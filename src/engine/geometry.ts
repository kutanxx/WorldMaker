import { dhypot } from "./dmath";
export type Point = [number, number];
export type Polygon = Point[];
export type Polyline = Point[];

export function signedArea(p: Polygon): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

export function area(p: Polygon): number {
  return Math.abs(signedArea(p));
}

export function centroid(p: Polygon): Point {
  if (p.length === 0) return [0, 0];
  const a = signedArea(p);
  if (Math.abs(a) < 1e-9) {
    let sx = 0, sy = 0;
    for (const [x, y] of p) { sx += x; sy += y; }
    return [sx / p.length, sy / p.length];
  }
  let cx = 0, cy = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    const cross = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }
  return [cx / (6 * a), cy / (6 * a)];
}

export function bbox(p: Polygon): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of p) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

export function pointInPolygon(pt: Point, poly: Polygon): boolean {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function cross(o: Point, a: Point, b: Point): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

export function convexHull(pts: Point[]): Polygon {
  const p = pts.slice().sort((u, v) => (u[0] === v[0] ? u[1] - v[1] : u[0] - v[0]));
  if (p.length < 3) return p.slice();
  const lower: Point[] = [];
  for (const pt of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pt) <= 0) lower.pop();
    lower.push(pt);
  }
  const upper: Point[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const pt = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pt) <= 0) upper.pop();
    upper.push(pt);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function ensureCCW(poly: Polygon): Polygon {
  return signedArea(poly) < 0 ? poly.slice().reverse() : poly;
}

export function clipToConvex(subject: Polygon, clip: Polygon): Polygon {
  const c = ensureCCW(clip);
  let output: Point[] = subject.slice();
  for (let i = 0; i < c.length; i++) {
    const a = c[i];
    const b = c[(i + 1) % c.length];
    const input = output;
    output = [];
    const inside = (p: Point) => cross(a, b, p) >= -1e-9;
    for (let j = 0; j < input.length; j++) {
      const cur = input[j];
      const prev = input[(j + input.length - 1) % input.length];
      const curIn = inside(cur);
      const prevIn = inside(prev);
      if (curIn) {
        if (!prevIn) output.push(lineIntersect(prev, cur, a, b));
        output.push(cur);
      } else if (prevIn) {
        output.push(lineIntersect(prev, cur, a, b));
      }
    }
    if (output.length === 0) return [];
  }
  return output;
}

function lineIntersect(p1: Point, p2: Point, a: Point, b: Point): Point {
  const A1 = p2[1] - p1[1];
  const B1 = p1[0] - p2[0];
  const C1 = A1 * p1[0] + B1 * p1[1];
  const A2 = b[1] - a[1];
  const B2 = a[0] - b[0];
  const C2 = A2 * a[0] + B2 * a[1];
  const det = A1 * B2 - A2 * B1;
  if (Math.abs(det) < 1e-12) return p2;
  return [(B2 * C1 - B1 * C2) / det, (A1 * C2 - A2 * C1) / det];
}

export function splitByLine(poly: Polygon, a: Point, b: Point): Polygon[] {
  const side = (p: Point) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const pos: Point[] = [];
  const neg: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const nxt = poly[(i + 1) % poly.length];
    const sc = side(cur);
    const sn = side(nxt);
    if (sc >= 0) pos.push(cur);
    if (sc <= 0) neg.push(cur);
    if ((sc > 0 && sn < 0) || (sc < 0 && sn > 0)) {
      const t = sc / (sc - sn);
      const ip: Point = [cur[0] + t * (nxt[0] - cur[0]), cur[1] + t * (nxt[1] - cur[1])];
      pos.push(ip);
      neg.push(ip);
    }
  }
  const out: Polygon[] = [];
  if (pos.length >= 3) out.push(pos);
  if (neg.length >= 3) out.push(neg);
  return out;
}

export function pointSegDist(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  if (L2 < 1e-12) return dhypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2));
  return dhypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  const o = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

// true if a simple polygon's edges cross each other (a "bowtie"). Non-adjacent edge pairs only.
export function polygonSelfIntersects(poly: Polygon): boolean {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i || (j + 1) % n === i || (i + 1) % n === j) continue; // skip shared-vertex neighbours
      if (segmentsIntersect(poly[i], poly[(i + 1) % n], poly[j], poly[(j + 1) % n])) return true;
    }
  }
  return false;
}

// true when two simple polygons overlap: a vertex of one inside the other, or crossing edges
export function polysOverlap(a: Polygon, b: Polygon): boolean {
  // Two shapes whose boxes miss cannot overlap: no vertex of either is inside the other's box, and
  // a proper crossing lies inside both boxes. The tests below are exact, so the answer is the same;
  // the box is linear where they are quadratic. (Measured: the countryside asks this of every field,
  // pasture and hamlet against every water body and every claimed patch — 21% of generating a plate.)
  const ab = bbox(a), bb = bbox(b), AIR = 1e-6;
  if (ab.maxX < bb.minX - AIR || bb.maxX < ab.minX - AIR || ab.maxY < bb.minY - AIR || bb.maxY < ab.minY - AIR) return false;
  for (const p of a) if (pointInPolygon(p, b)) return true;
  for (const p of b) if (pointInPolygon(p, a)) return true;
  for (let i = 0; i < a.length; i++) {
    const a1 = a[i], a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      if (segmentsIntersect(a1, a2, b[j], b[(j + 1) % b.length])) return true;
    }
  }
  return false;
}

export function insetPolygon(poly: Polygon, d: number): Polygon {
  const c = centroid(poly);
  return poly.map(([x, y]) => {
    const dx = c[0] - x;
    const dy = c[1] - y;
    const len = dhypot(dx, dy);
    if (len < 1e-6) return [x, y] as Point;
    const move = Math.min(d, len * 0.9);
    return [x + (dx / len) * move, y + (dy / len) * move] as Point;
  });
}

/**
 * The exact inward offset of a CONVEX polygon: every edge moved in by its own distance (one number
 * for all of them, or one per edge, in the polygon's order), as the intersection of the half-planes
 * those edges now bound. Where an offset swallows a short edge whole, that edge simply stops
 * bounding anything — which a corner-by-corner mitre cannot see (the mitred inset this replaced fell
 * back to a shrink toward the centroid whose sides were no longer parallel to the edges they came
 * from: a castle's curtain and enceinte, asked to stand 8 apart, came out 3.9 apart on one side).
 * Empty when nothing is that far inside.
 */
export function insetEdges(poly: Polygon, d: number | number[]): Polygon {
  const n = poly.length;
  if (n < 3) return [];
  const c = centroid(poly);
  let out: Polygon = poly.slice();
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const L = dhypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-9) continue;
    let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    if ((c[0] - a[0]) * nx + (c[1] - a[1]) * ny < 0) { nx = -nx; ny = -ny; } // point inward
    const off = typeof d === "number" ? d : d[i] ?? 0;
    const side = (p: Point) => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny - off;
    const next: Polygon = [];
    for (let j = 0; j < out.length; j++) {
      const cur = out[j], prev = out[(j + out.length - 1) % out.length];
      const sc = side(cur), sp = side(prev);
      if (sc >= 0) {
        if (sp < 0) { const t = sp / (sp - sc); next.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t]); }
        next.push(cur);
      } else if (sp >= 0) {
        const t = sp / (sp - sc); next.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t]);
      }
    }
    out = next;
    if (out.length < 3) return [];
  }
  return Math.abs(area(out)) < 1e-6 ? [] : out;
}
