import { describe, expect, it } from "vitest";
import { terrainMeshRaw } from "../../src/world/terrainMath.js";

const bumpy = (x, z) => 3 * Math.sin(x / 9) * Math.cos(z / 7) + (x > 12 && x < 13 ? 0.6 : 0);
const hole = [4, 6, 9, 10.5];
const raw = (surface, box = [0, 0, 33, 21]) => terrainMeshRaw(box, 0.5, surface, [hole], { detached: true });

// Edges seen from above, each with the number of triangles on it.
function edgesOf({ positions, indices }) {
  const edges = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = indices[i + k], b = indices[i + ((k + 1) % 3)];
      const key = a < b ? `${a} ${b}` : `${b} ${a}`;
      const edge = edges.get(key) ?? { count: 0, long: Math.hypot(positions[a * 3] - positions[b * 3], positions[a * 3 + 2] - positions[b * 3 + 2]) };
      edge.count++;
      edges.set(key, edge);
    }
  }
  return [...edges.values()];
}

describe("thinned ground", () => {
  it("covers the same area, holes left open, every triangle facing up", () => {
    const { positions: p, indices } = raw(bumpy);
    let area = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
      const s = ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2])) / 2;
      expect(s).toBeGreaterThan(0);
      area += s;
    }
    expect(area).toBeCloseTo(33 * 21 - 5 * 4.5, 3);
  });

  it("has no crack, and keeps every point along borders and holes", () => {
    const edges = edgesOf(raw(bumpy));
    expect(edges.every((e) => e.count <= 2)).toBe(true);
    const open = edges.filter((e) => e.count === 1);
    expect(open.every((e) => e.long < 0.51)).toBe(true);
    expect(open.reduce((s, e) => s + e.long, 0)).toBeCloseTo(2 * (33 + 21) + 2 * (5 + 4.5), 3);
  });

  it("stays within a centimetre of the surface", () => {
    const { positions: p, indices } = raw(bumpy);
    let worst = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
      const xs = [p[a], p[b], p[c]], zs = [p[a + 2], p[b + 2], p[c + 2]];
      const s = (xs[1] - xs[0]) * (zs[2] - zs[0]) - (xs[2] - xs[0]) * (zs[1] - zs[0]);
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) {
        for (let z = Math.min(...zs); z <= Math.max(...zs); z += 0.5) {
          const u = ((x - xs[0]) * (zs[2] - zs[0]) - (xs[2] - xs[0]) * (z - zs[0])) / s;
          const v = ((xs[1] - xs[0]) * (z - zs[0]) - (x - xs[0]) * (zs[1] - zs[0])) / s;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          worst = Math.max(worst, Math.abs(p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1]) - bumpy(x, z)));
        }
      }
    }
    expect(worst).toBeLessThan(0.01);
  });

  it("draws a flat meadow with few triangles", () => {
    expect(raw(() => 2).indices.length / 3).toBeLessThan(66 * 42 * 2 * 0.3);
  });
});
