import * as T from "three";
import { describe, expect, it } from "vitest";
import { cutReplacedWalls, inset, subtract } from "../../src/buildings/wallCuts.js";
import { groundWalls } from "../../src/buildings/wallFeet.js";

/** Geometry of upright panels facing +z: [x0, y0, x1, y1, z]. Corners are not shared, as in the batches. */
function panels(...list) {
  const position = [], uv = [], index = [];
  for (const [x0, y0, x1, y1, z] of list) {
    const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];
    for (const [x, y] of corners) {
      index.push(index.length);
      position.push(x, y, z);
      uv.push(x * 0.5, y * 0.5);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(position.length).fill(0.5), 3));
  geometry.computeVertexNormals();
  geometry.setIndex(new T.BufferAttribute(new Uint32Array(index), 1));
  return geometry;
}

function area(geometry) {
  const p = geometry.attributes.position, ix = geometry.index.array, v = [0, 1, 2].map(() => new T.Vector3());
  let sum = 0;
  for (let t = 0; t < ix.length; t += 3) sum += new T.Triangle(...v.map((q, k) => q.fromBufferAttribute(p, ix[t + k]))).getArea();
  return sum;
}

describe("walls cut behind the panels that replace them", () => {
  it("keeps one layer, with a narrow lap round the panel", () => {
    const wall = panels([0, 0, 10, 6, 0]), render = panels([2, 1, 8, 4, 0.03]);
    const cut = cutReplacedWalls([{ key: "stone", geometry: wall }, { key: "plaster", geometry: render }]);
    expect(cut.count).toBe(1);
    expect(area(wall)).toBeCloseTo(60 - (6 - 0.12) * (3 - 0.12), 2);
    expect(area(render)).toBeCloseTo(18, 4);
  });

  it("keeps the texture of the wall where it was and its faces turned outwards", () => {
    const wall = panels([0, 0, 10, 6, 0]);
    cutReplacedWalls([{ key: "stone", geometry: wall }, { key: "plaster", geometry: panels([2, 1, 8, 4, 0.03]) }]);
    const { position, uv, normal } = wall.attributes, ix = wall.index.array;
    for (const i of ix) {
      expect(uv.getX(i)).toBeCloseTo(position.getX(i) * 0.5, 4);
      expect(uv.getY(i)).toBeCloseTo(position.getY(i) * 0.5, 4);
      expect(normal.getZ(i)).toBeCloseTo(1, 4);
    }
    const [a, b, c] = [ix.length - 3, ix.length - 2, ix.length - 1].map((k) => new T.Vector3().fromBufferAttribute(position, ix[k]));
    expect(b.sub(a).cross(c.sub(a)).z).toBeGreaterThan(0);
  });

  it("leaves a wall alone when the piece stands clear of it", () => {
    const wall = panels([0, 0, 10, 6, 0]);
    expect(cutReplacedWalls([{ key: "stone", geometry: wall }, { key: "plaster", geometry: panels([2, 1, 8, 4, 0.5]) }]).count).toBe(0);
    expect(area(wall)).toBeCloseTo(60, 4);
  });

  it("subtracts convex polygons", () => {
    const square = [[0, 0], [4, 0], [4, 4], [0, 4]];
    const size = (list) => list.reduce((s, q) => s + Math.abs(T.ShapeUtils.area(q.map((p) => new T.Vector2(...p)))), 0);
    expect(size(subtract([square], inset(square, 1)))).toBeCloseTo(12, 6);
    expect(size(subtract([square], [[5, 5], [6, 5], [6, 6], [5, 6]]))).toBeCloseTo(16, 6);
    expect(inset(square, 3)).toBeNull();
  });
});

describe("walls stand on the ground", () => {
  it("carries a hanging wall down as one piece, texture included", () => {
    const wall = panels([0, 1, 6, 4, 0]);
    const { count } = groundWalls([{ key: "plaster", geometry: wall }], (x) => 0.5 - 0.1 * x);
    expect(count).toBe(1);
    const { position, uv } = wall.attributes;
    for (let i = 0; i < position.count; i++) {
      expect(position.getY(i) === 4 || position.getY(i) < 0.5 - 0.1 * position.getX(i)).toBe(true);
      expect(uv.getY(i)).toBeCloseTo(position.getY(i) * 0.5, 4);
    }
  });

  it("leaves a wall that rests on its base", () => {
    const wall = panels([0, 1, 6, 4, 0]), base = panels([0, -0.5, 6, 1, 0.03]);
    expect(groundWalls([{ key: "plaster", geometry: wall }, { key: "masonry", geometry: base }], () => 0).count).toBe(0);
  });

  it("leaves the storeys over a passage", () => {
    expect(groundWalls([{ key: "boards", geometry: panels([0, 2.7, 6, 5, 0]) }], () => 0).count).toBe(0);
  });
});
