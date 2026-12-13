import { describe, expect, it } from "vitest";
import { segment } from "../../src/buildings/primitives.js";
import { sampleWallBaseProfile } from "../../src/buildings/landmarks/villardComplex.js";

describe("villardComplex wall foundation profile", () => {
  it("conforms vcWallA to a sharp initial terrain drop without mid-span air gaps", () => {
    const we = segment([105.9, 174.1], [98.44, 184.99], 1);
    // Synthetic concave-up terrain drop matching the measured vcWallA profile (27.58m -> 26.61m -> 25.97m)
    const ground = (x, z) => {
      const dx = x - 105.9;
      const dz = z - 174.1;
      const d = dx * we.along[0] + dz * we.along[1];
      if (d <= 0.6) return 27.58 - (d / 0.6) * 0.95;
      return 26.63 - ((d - 0.6) / (we.len - 0.6)) * 0.66;
    };

    const profile = sampleWallBaseProfile(we, ground, 28.6);
    expect(profile.length).toBeGreaterThanOrEqual(40);
    expect(profile[0].w).toBe(0);
    expect(profile.at(-1).w).toBeCloseTo(we.len, 9);

    // Every piecewise-linear segment must remain seated below terrain + workingFloor (+0.032m)
    for (let i = 0; i < profile.length - 1; i++) {
      const a = profile[i];
      const b = profile[i + 1];
      for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
        const w = a.w + (b.w - a.w) * frac;
        const wallY = a.y + (b.y - a.y) * frac;
        const pOut = we.at(w, 0, 0);
        const pIn = we.at(w, 0, -0.03);
        const terrainY = Math.min(ground(pOut[0], pOut[2]), ground(pIn[0], pIn[2]));
        expect(wallY).toBeLessThan(terrainY - 0.15);
      }
    }
  });

  it("clamps base below maxTop when ground exceeds wall mid height", () => {
    const we = segment([0, 0], [4, 0], 1);
    const profile = sampleWallBaseProfile(we, () => 30.0, 28.6);
    for (const sample of profile) {
      expect(sample.y).toBeCloseTo(28.55, 9);
    }
  });
});
