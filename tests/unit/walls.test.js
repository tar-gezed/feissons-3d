import * as T from "three";
import { describe, expect, it } from "vitest";
import { cutReplacedWalls, inset, subtract } from "../../src/buildings/wallCuts.js";
import { groundWalls } from "../../src/buildings/wallFeet.js";
import { bakeArchitectureAO } from "../../src/buildings/architectureAO.js";
import { applyShade } from "../../src/buildings/shadeStore.js";
import { recordWalls } from "../../src/bake/recordWalls.js";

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

  it("leaves the wall over a low doorway, its reveal going back from the edge itself", () => {
    const wall = panels([0, 1.4, 1, 3, 0]), head = new T.BufferGeometry();
    head.setAttribute("position", new T.Float32BufferAttribute([0, 1.4, 0, 1, 1.4, 0, 1, 1.4, -0.3, 0, 1.4, -0.3], 3));
    head.setAttribute("normal", new T.Float32BufferAttribute([0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0], 3));
    head.setIndex([0, 1, 2, 0, 2, 3]);
    expect(groundWalls([{ key: "stone", geometry: wall }], () => 0).count).toBe(1);
    expect(groundWalls([{ key: "stone", geometry: panels([0, 1.4, 1, 3, 0]) }, { key: "plaster", geometry: head }], () => 0).count).toBe(0);
  });

  it("leaves the storeys over a passage", () => {
    expect(groundWalls([{ key: "boards", geometry: panels([0, 2.7, 6, 5, 0]) }], () => 0).count).toBe(0);
  });
});

describe("shade of the walls", () => {
  // Two halves of a façade, one of them cut below a window, on ground that climbs along it.
  const ground = (x) => 0.1 * x;
  const facade = () => [{ key: "plaster", geometry: panels([0, -1, 4, 6, 0], [4, -1, 8, 2, 0], [4, 2, 8, 6, 0]) }];
  const shadeAt = (geometry, x, y) => {
    const p = geometry.attributes.position, c = geometry.attributes.color, ix = geometry.index.array, v = [0, 1, 2].map(() => new T.Vector3()), at = new T.Vector3(x, y, 0), w = new T.Vector3();
    for (let t = 0; t < ix.length; t += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, ix[t + k]));
      if (!T.Triangle.containsPoint(at, ...v)) continue;
      T.Triangle.getBarycoord(at, ...v, w);
      return [0, 1, 2].reduce((sum, k) => sum + w.getComponent(k) * c.getX(ix[t + k]), 0);
    }
    return NaN;
  };

  it("fades within half a metre of the ground and leaves no seam between two pieces of a wall", () => {
    const [entry] = facade();
    bakeArchitectureAO([entry], ground);
    expect(shadeAt(entry.geometry, 2, 3)).toBeCloseTo(0.5, 3);
    expect(shadeAt(entry.geometry, 2, 0.25)).toBeLessThan(0.4);
    for (const y of [0.5, 0.7, 1, 1.9, 3, 5]) expect(Math.abs(shadeAt(entry.geometry, 3.999, y) - shadeAt(entry.geometry, 4.001, y))).toBeLessThan(0.02);
  });

  it("leaves no gap between pieces placed from a sliver", () => {
    // Each cut takes its corners from the thinnest triangle of the one before.
    const [live, stored] = [facade(), facade()], record = recordWalls(live, ground);
    for (const y of [1.0004, 3.0007, 4.9991]) cutReplacedWalls([...live, { key: "timber", geometry: panels([0.5, y, 7.5, y + 0.6003, 0.03]) }]);
    expect(applyShade(record.pack(false).buffer, stored, ground)).toBe(true);
    const corners = ({ geometry }) => Array.from(geometry.index.array, (v) => new T.Vector3().fromBufferAttribute(geometry.attributes.position, v));
    const [a, b] = [corners(live[0]), corners(stored[0])];
    expect(b.length).toBe(a.length);
    expect(Math.max(...a.map((p, i) => p.distanceTo(b[i])))).toBeLessThan(0.0001);
  });

  it("is the same once stored, and is refused for other walls or another ground", () => {
    const [live, stored, moved] = [facade(), facade(), facade()];
    const record = recordWalls(live, ground);
    groundWalls(live, ground);
    bakeArchitectureAO(live, ground, true);
    cutReplacedWalls([...live, { key: "timber", geometry: panels([1, 2, 3, 3, 0.03]) }]); // cuts walls that were already divided
    const file = record.pack(false).buffer;
    expect(applyShade(file, stored, ground)).toBe(true);
    expect(stored[0].geometry.index.array.length).toBe(live[0].geometry.index.array.length);
    expect(area(stored[0].geometry)).toBeCloseTo(area(live[0].geometry), 3);
    expect(area(stored[0].geometry)).toBeLessThan(area(facade()[0].geometry) - 1.5);
    for (const [x, y] of [[1, 0.2], [3.3, 0.6], [6, 0.9], [6, 4]]) expect(shadeAt(stored[0].geometry, x, y)).toBeCloseTo(shadeAt(live[0].geometry, x, y), 2);
    moved[0].geometry.attributes.position.array[0] += 0.2;
    const before = moved[0].geometry.attributes.color.array.slice();
    expect(applyShade(file, moved, ground)).toBe(false);
    expect(applyShade(file, facade(), (x) => ground(x) + 0.1)).toBe(false);
    expect(applyShade(null, facade(), ground)).toBe(false);
    expect(moved[0].geometry.attributes.color.array).toEqual(before);
  });
});
