import { describe, it, expect } from "vitest";
import { OCEAN, LAND, MOUNTAIN, classifyTerrain } from "./terrain";

describe("terrain", () => {
  it("classifies by thresholds", () => {
    const h = new Float32Array([0.1, 0.5, 0.9]);
    const t = classifyTerrain(h, 0.4, 0.8);
    expect(Array.from(t)).toEqual([OCEAN, LAND, MOUNTAIN]);
  });
});
