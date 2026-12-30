import * as T from "three";
import { describe, expect, it } from "vitest";
import { trimAtRoofs } from "../../src/buildings/roofTrims.js";

function geometry(source, place = new T.Matrix4()) {
  const g = source.clone().applyMatrix4(place);
  g.setAttribute("color", new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.5), 3));
  g.setIndex(new T.BufferAttribute(Uint32Array.from(g.index.array), 1));
  return g;
}
const box = (x, y, z, w, h, d) => geometry(new T.BoxGeometry(w, h, d), new T.Matrix4().makeTranslation(x, y, z));
/** 10 m square of covering that climbs with x: y = level + x / 2. */
function covering(level) {
  const g = new T.BufferGeometry();
  const corners = [[0, 0], [0, 10], [10, 10], [10, 0]].flatMap(([x, z]) => [x, level + x / 2, z]);
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(corners), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(8), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return geometry(g);
}
const above = (g, level) => {
  const p = g.attributes.position;
  return Math.max(...[...g.index.array].map((i) => p.getY(i) - level - p.getX(i) / 2));
};
const bottom = (g) => Math.min(...[...g.index.array].map((i) => g.attributes.position.getY(i)));

describe("pieces that come out of a roof", () => {
  it("cuts a rafter level with the covering", () => {
    const beam = box(5, 5.3, 5, 0.2, 0.8, 4);
    expect(above(beam, 3)).toBeGreaterThan(0.2);
    expect(trimAtRoofs([{ key: "zinc", geometry: covering(3) }, { key: "timber", geometry: beam }]).count).toBeGreaterThan(0);
    expect(above(beam, 3)).toBeLessThan(0);
  });

  it("leaves a chimney whole", () => {
    const stack = box(5, 5.6, 5, 0.5, 2, 0.5);
    trimAtRoofs([{ key: "zinc", geometry: covering(3) }, { key: "plaster", geometry: stack }]);
    expect(above(stack, 3)).toBeCloseTo(6.6 - 3 - 4.75 / 2, 2);
  });

  it("carries down a chimney whose foot is in the air", () => {
    const stack = box(5, 6.5, 5, 0.5, 1, 0.5);
    expect(trimAtRoofs([{ key: "zinc", geometry: covering(3) }, { key: "plaster", geometry: stack }]).stacks).toBe(1);
    expect(bottom(stack)).toBeLessThan(3 + 4.75 / 2);
  });
});
