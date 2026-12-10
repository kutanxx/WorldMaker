export const OCEAN = 0;
export const LAND = 1;
export const MOUNTAIN = 2;

export function classifyTerrain(
  heights: Float32Array,
  seaLevel: number,
  mountainLevel: number
): Uint8Array {
  const t = new Uint8Array(heights.length);
  for (let i = 0; i < heights.length; i++) {
    t[i] = heights[i] < seaLevel ? OCEAN : heights[i] > mountainLevel ? MOUNTAIN : LAND;
  }
  return t;
}
