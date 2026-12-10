import { describe, it, expect } from "vitest";
import { signedArea, area, centroid, bbox, pointInPolygon } from "./geometry";
import { convexHull, clipToConvex, splitByLine, insetPolygon, insetEdges } from "./geometry";
import { pointSegDist, segmentsIntersect, polysOverlap, polygonSelfIntersects } from "./geometry";
import type { Polygon } from "./geometry";

const square: Polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];

describe("proximity/overlap helpers", () => {
  it("measures point-to-segment distance incl. clamped endpoints", () => {
    expect(pointSegDist([5, 5], [0, 0], [10, 0])).toBeCloseTo(5, 6);
    expect(pointSegDist([-3, 4], [0, 0], [10, 0])).toBeCloseTo(5, 6); // beyond endpoint a
  });
  it("detects proper segment crossings only", () => {
    expect(segmentsIntersect([0, 0], [10, 10], [0, 10], [10, 0])).toBe(true);
    expect(segmentsIntersect([0, 0], [10, 0], [0, 5], [10, 5])).toBe(false);
  });
  it("detects polygon overlap: intersecting, contained, disjoint", () => {
    const shifted: Polygon = [[5, 5], [15, 5], [15, 15], [5, 15]];
    const inside: Polygon = [[4, 4], [6, 4], [6, 6], [4, 6]];
    const away: Polygon = [[20, 20], [30, 20], [30, 30], [20, 30]];
    expect(polysOverlap(square, shifted)).toBe(true);
    expect(polysOverlap(square, inside)).toBe(true);
    expect(polysOverlap(square, away)).toBe(false);
  });
});

describe("geometry measures", () => {
  it("computes signed area (CCW positive) and absolute area", () => {
    expect(signedArea(square)).toBeCloseTo(100, 6);
    expect(area([[0, 0], [0, 10], [10, 10], [10, 0]])).toBeCloseTo(100, 6);
    expect(signedArea([[0, 0], [0, 10], [10, 10], [10, 0]])).toBeCloseTo(-100, 6);
  });
  it("computes centroid of a square", () => {
    const c = centroid(square);
    expect(c[0]).toBeCloseTo(5, 6);
    expect(c[1]).toBeCloseTo(5, 6);
  });
  it("computes bbox", () => {
    expect(bbox(square)).toEqual({ minX: 0, minY: 0, maxX: 10, maxY: 10 });
  });
  it("tests point in polygon", () => {
    expect(pointInPolygon([5, 5], square)).toBe(true);
    expect(pointInPolygon([15, 5], square)).toBe(false);
  });
});

describe("geometry ops", () => {
  it("convexHull returns CCW hull of a point cloud", () => {
    const hull = convexHull([[0, 0], [10, 0], [10, 10], [0, 10], [5, 5]]);
    expect(area(hull)).toBeCloseTo(100, 6);
    expect(hull.length).toBe(4);
  });
  it("clipToConvex clips a square to a smaller square", () => {
    const sub: Polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const clip: Polygon = [[2, 2], [8, 2], [8, 8], [2, 8]];
    const out = clipToConvex(sub, clip);
    expect(area(out)).toBeCloseTo(36, 4);
  });
  it("splitByLine splits a square into two halves preserving total area", () => {
    const sq: Polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const parts = splitByLine(sq, [5, -1], [5, 11]);
    expect(parts.length).toBe(2);
    expect(area(parts[0]) + area(parts[1])).toBeCloseTo(100, 4);
    expect(area(parts[0])).toBeCloseTo(50, 4);
  });
  it("insetPolygon shrinks area and stays inside", () => {
    const sq: Polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const inner = insetPolygon(sq, 2);
    expect(area(inner)).toBeLessThan(100);
    expect(area(inner)).toBeGreaterThan(0);
    expect(area(inner)).toBeCloseTo(51.43, 1);
  });
  it("insetPolygon with negative d expands outward", () => {
    const sq: Polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const outer = insetPolygon(sq, -2);
    expect(area(outer)).toBeGreaterThan(100);
  });
  it("polygonSelfIntersects detects a bowtie and passes a simple quad", () => {
    expect(polygonSelfIntersects([[0,0],[10,0],[0,10],[10,10]])).toBe(true);   // classic bowtie
    expect(polygonSelfIntersects([[0,0],[10,0],[10,10],[0,10]])).toBe(false);  // simple square
  });
});

describe("insetEdges — the exact offset of a convex polygon", () => {
  const edgeDist = (p: [number, number], poly: Polygon) => {
    let d = Infinity;
    for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDist(p, poly[i], poly[(i + 1) % poly.length]));
    return d;
  };
  it("moves every edge of a square in by the distance asked", () => {
    const out = insetEdges(square, 2);
    const b = bbox(out);
    expect([b.minX, b.minY, b.maxX, b.maxY].map((v) => +v.toFixed(9))).toEqual([2, 2, 8, 8]);
  });
  it("takes a distance per edge, in the polygon's order", () => {
    const b = bbox(insetEdges(square, [0, 3, 0, 1]));
    expect([b.minX, b.minY, b.maxX, b.maxY].map((v) => +v.toFixed(9))).toEqual([1, 0, 7, 10]);
  });
  // A deep offset swallows the short edges of a Voronoi ward. A mitred inset (the one this replaced)
  // works each corner from its own two edges, finds the result flipped, and falls back to a shrink
  // that does not keep its distance: on this castle ward (Luor, seed 6) an 18-unit offset came back 5.2 from the ward's
  // edge — which put a great seat's enceinte 3.9 from its curtain, asked for 8 — and at 20 and 22
  // it came back empty although the ward has that much room.
  it("keeps its distance where a deep offset swallows the short edges", () => {
    const ward: Polygon = [[261.754, 201.689], [226.75, 202.677], [156.88, 136.789], [157.834, 135.952], [170.728, 127.337], [173.088, 126.173], [285.078, 173.778]];
    for (const d of [10, 18, 22]) {
      const out = insetEdges(ward, d);
      expect(out.length, `offset ${d}`).toBeGreaterThanOrEqual(3);
      for (const p of out) expect(edgeDist(p, ward), `offset ${d}`).toBeGreaterThanOrEqual(d - 1e-9);
    }
    // ...and two offsets stand exactly the difference apart
    const outer = insetEdges(ward, 2), inner = insetEdges(ward, 18);
    for (const p of inner) expect(edgeDist(p, outer)).toBeGreaterThanOrEqual(16 - 1e-9);
  });
  it("is empty where nothing is that far inside", () => {
    expect(insetEdges(square, 5.5)).toEqual([]);
  });
});
