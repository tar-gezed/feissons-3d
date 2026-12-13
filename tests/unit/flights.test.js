import { describe, expect, it } from "vitest";
import { smoother, softPlus } from "../../src/core/utils.js";
import { evaluateCubicBSpline, flightClearance, upperEnvelope } from "../../src/core/flights.js";

describe("C2 flight curve helpers", () => {
  it("smoother has exact endpoints and zero 1st/2nd derivatives at t=0 and t=1", () => {
    expect(smoother(0, 1, -0.5)).toBe(0);
    expect(smoother(0, 1, 0)).toBe(0);
    expect(smoother(0, 1, 0.5)).toBeCloseTo(0.5, 12);
    expect(smoother(0, 1, 1)).toBe(1);
    expect(smoother(0, 1, 1.5)).toBe(1);

    const eps = 1e-4;
    const d0 = (smoother(0, 1, eps) - smoother(0, 1, 0)) / eps;
    const d1 = (smoother(0, 1, 1) - smoother(0, 1, 1 - eps)) / eps;
    expect(Math.abs(d0)).toBeLessThan(1e-7);
    expect(Math.abs(d1)).toBeLessThan(1e-7);
  });

  it("softPlus smoothly lower-bounds positive clearances without hard kinks", () => {
    expect(softPlus(0, 12)).toBeCloseTo(6, 12);
    expect(softPlus(20, 12)).toBeGreaterThan(20);
    expect(softPlus(-100, 12)).toBeGreaterThan(0);
    expect(softPlus(-100, 12)).toBeLessThan(0.5);

    // Continuity and smoothness across d=0
    const left = softPlus(-1e-3, 12);
    const mid = softPlus(0, 12);
    const right = softPlus(1e-3, 12);
    expect(Math.abs(right - 2 * mid + left)).toBeLessThan(1e-6);
  });

  it("upperEnvelope & evaluateCubicBSpline bound terrain ridges smoothly without jumps", () => {
    const raw = new Float64Array([10, 12, 40, 14, 11, 10]);
    const env = upperEnvelope(raw);
    expect(Array.from(env)).toEqual([12, 40, 40, 40, 14, 11]);

    // Uniform cubic B-spline stays bounded within convex hull and has smooth second differences
    const prev = [];
    const N = 200;
    for (let i = 0; i <= N; i++) {
      const y = evaluateCubicBSpline(env, i / N);
      expect(y).toBeGreaterThanOrEqual(11 - 1e-9);
      expect(y).toBeLessThanOrEqual(40 + 1e-9);
      prev.push(y);
    }
    for (let i = 1; i < prev.length - 1; i++) {
      const d2 = Math.abs(prev[i + 1] - 2 * prev[i] + prev[i - 1]);
      expect(d2).toBeLessThan(0.02);
    }
  });

  it("flightClearance matches baseY at lift=0 (exact endpoints) and clears floor at lift>0", () => {
    expect(flightClearance(50, 90, 0, 12)).toBe(50);
    expect(flightClearance(50, 90, 1, 12)).toBeGreaterThan(90);
  });
});
