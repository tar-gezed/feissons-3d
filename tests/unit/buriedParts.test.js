import * as T from "three";
import { describe, expect, it } from "vitest";
import { trimUnderGround } from "../../src/buildings/buriedParts.js";

/** Wall 10 m long along x, from `foot` to `top`. */
function wall(foot, top) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array([0, foot, 0, 10, foot, 0, 10, top, 0, 0, top, 0]), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array([0, foot, 10, foot, 10, top, 0, top]), 2));
  g.setIndex(new T.BufferAttribute(Uint32Array.from([0, 1, 2, 0, 2, 3]), 1));
  return g;
}
const slope = (x) => x / 2;
const corners = (g) => [...g.index.array].map((i) => [g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.uv.getY(i)]);

describe("pieces under the ground", () => {
  it("end a little under the slope, with their texture in place", () => {
    const g = wall(-99, 8), { area } = trimUnderGround([{ key: "block", geometry: g }], slope);
    expect(area).toBeGreaterThan(900);
    const depths = corners(g).map(([x, y]) => slope(x) - y);
    expect(Math.max(...depths)).toBeLessThan(1);
    expect(Math.max(...depths)).toBeGreaterThan(0.5);
    for (const [, y, v] of corners(g)) expect(v).toBeCloseTo(y, 3);
  });

  it("disappear when nothing of them comes out", () => {
    const g = wall(-20, -5);
    trimUnderGround([{ key: "plaster", geometry: g }], slope);
    expect(g.index.array.length).toBe(0);
  });

  it("stay whole when their foot is shallow", () => {
    const g = wall(-0.6, 8);
    expect(trimUnderGround([{ key: "plaster", geometry: g }], () => 0).count).toBe(0);
  });
});
