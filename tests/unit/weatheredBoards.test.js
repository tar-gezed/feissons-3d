import { describe, expect, it } from "vitest";
import { bindBuildings } from "../../src/buildings/context.js";
import { segment } from "../../src/buildings/primitives.js";
import { weatheredBoards } from "../../src/buildings/weatheredBoards.js";

// The shadow of the sun is read a little in front of a face, along its normal: boards that look at the wall behind them
// find that wall in the way and stay in the shade in full sun.
describe("weatheredBoards", () => {
  it.each([-1, 1])("faces outwards on a wall of orientation %i", (orientation) => {
    const quads = [];
    bindBuildings({ batches: { timber: { blend: (corners) => quads.push(corners) } } });
    const e = segment([1.5, 2], [4.5, 3], orientation);
    weatheredBoards(e, 0, e.len, () => 0, () => 2.5, [0x808080, 0xa0a0a0]);
    expect(quads.length).toBeGreaterThan(10);
    for (const [a, b, c] of quads) {
      const [u, v] = [b, c].map((p) => p.map((w, k) => w - a[k])), nx = u[1] * v[2] - u[2] * v[1], nz = u[0] * v[1] - u[1] * v[0];
      expect(nx * e.normal[0] + nz * e.normal[1]).toBeGreaterThan(0);
    }
  });
});
