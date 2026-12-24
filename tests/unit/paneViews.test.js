import { describe, expect, it } from "vitest";
import * as T from "three";
import { assignPaneViews, VIEW_COLUMNS, viewCells, viewRows } from "../../src/world/paneViews.js";

/** A square facing +z at (x, y, z), or lying flat. */
function square(x, y, z, flat = false) {
  const g = new T.PlaneGeometry(1, 1);
  if (flat) g.rotateX(-Math.PI / 2);
  return g.translate(x, y, z);
}
const chosen = (g) => [...new Set(Array.from({ length: g.attributes.aView.count }, (_, i) => g.attributes.aView.getW(i)))];

describe("views mirrored by the panes", () => {
  const views = [[0, 1, 0.25, 0, 0, 1], [5, 1, 0.25, 0, 0, 1], [0, 1, -0.25, 0, 0, -1], [0, 0.5, 3, 0, 1, 0]];

  it("gives a pane the nearest view that faces the same way", () => {
    const [near, other] = [square(0.4, 1, 0), square(4, 1, 0)];
    expect(assignPaneViews([{ key: "glass", geometry: near }, { key: "homeGlass", geometry: other }], views)).toBe(2);
    expect(chosen(near)).toEqual([-1]);
    expect(chosen(other)).toEqual([-2]);
  });

  it("leaves the sky to a pane without a view, and other materials alone", () => {
    const [far, wall] = [square(60, 1, 0), square(0, 1, 0)];
    expect(assignPaneViews([{ key: "glass", geometry: far }, { key: "plaster", geometry: wall }], views)).toBe(0);
    expect(chosen(far)).toEqual([1]);
    expect(wall.attributes.aView).toBeUndefined();
  });

  it("keeps the views of the basins for the water, falling water included", () => {
    const [still, falling] = [square(0, 0.25, 3, true), square(0, 0.8, 3)];
    assignPaneViews([{ key: "basin", geometry: still }, { key: "basin", geometry: falling }], views);
    expect(chosen(still)).toEqual([-4]);
    expect(chosen(falling)).toEqual([-4]);
  });

  it("places the large views first, two rows at a time, and the others after them", () => {
    const mixed = [[...views[0], 1], views[1]], [large, small] = [square(0, 1, 0), square(5, 1, 0)];
    assignPaneViews([{ key: "glass", geometry: large }, { key: "glass", geometry: small }], mixed);
    expect(chosen(large)).toEqual([-1 - 4096]);
    expect(chosen(small)).toEqual([-1 - 2 * VIEW_COLUMNS]);
    expect(viewRows(mixed)).toBe(3);
    // No two views share a tile.
    const many = Array.from({ length: 60 }, (_, i) => (i < 25 ? [...views[0], 1] : views[0])), used = new Set();
    for (const { wide, cell } of viewCells(many)) {
      const half = VIEW_COLUMNS / 2, tiles = wide ? [0, 1, VIEW_COLUMNS, VIEW_COLUMNS + 1].map((k) => Math.floor(cell / half) * 2 * VIEW_COLUMNS + (cell % half) * 2 + k) : [cell];
      for (const t of tiles) used.add(t);
    }
    expect(used.size).toBe(25 * 4 + 35);
  });

  it("does nothing without the stored views", () => expect(assignPaneViews([{ key: "glass", geometry: square(0, 1, 0) }], null)).toBe(0));
});
