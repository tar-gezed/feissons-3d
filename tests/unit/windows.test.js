import * as T from "three";
import { beforeEach, describe, expect, it } from "vitest";
import { Batch } from "../../src/buildings/batch.js";
import { bindPrimitives, facadePanel, fixtureBox, openGlazing, segment, setDoor, takeWindows, windowFrame } from "../../src/buildings/primitives.js";
import { cutOpenings } from "../../src/buildings/wallCuts.js";
import { setWindowsBack } from "../../src/buildings/windowRecess.js";

const shade = new T.Color(0.6, 0.6, 0.6);
let batches, edge;

beforeEach(() => {
  batches = Object.fromEntries(["plaster", "boards", "timber", "glass", "stone", "iron", "paint"].map((key) => [key, new Batch(null, null)]));
  bindPrimitives({ batches });
  takeWindows();
  edge = segment([0, 0], [10, 0], -1); // faces +z or -z: depths are read along its normal
});

const depths = (batch, from = 0) => {
  const list = [];
  for (let v = from; v < batch.n; v++) list.push((batch.p[3 * v] - edge.a[0]) * edge.normal[0] + (batch.p[3 * v + 2] - edge.a[1]) * edge.normal[1]);
  return [Math.min(...list), Math.max(...list)];
};
const setBack = () => {
  const { windows, fixtures } = takeWindows();
  return setWindowsBack(batches, windows, fixtures);
};

describe("windows set in their walls", () => {
  it("puts the joinery behind the face of a rendered wall drawn in front of it", () => {
    facadePanel(edge, "plaster", 0, 10, 0, 0, 6, 6, shade, 0.12);
    windowFrame(edge, 5, 3, 1, 1.2, 0x715343);
    const { openings, alone } = setBack();
    expect(alone).toBe(0);
    expect(openings).toHaveLength(1);
    expect(depths(batches.glass)[1]).toBeLessThan(0.12 - 0.1);
    expect(depths(batches.timber)[1]).toBeCloseTo(0.12 - 0.11, 4);
    // The sill comes out of the wall by a few centimetres, no more.
    expect(depths(batches.stone)[1]).toBeCloseTo(0.12 + 0.055, 4);
  });

  it("cuts the wall round the opening and closes the reveals", () => {
    facadePanel(edge, "plaster", 0, 10, 0, 0, 6, 6, shade, 0.05);
    const before = batches.plaster.n;
    openGlazing(edge, 5, 3, 1, 2, 0x715343, true);
    const { openings } = setBack();
    expect(batches.plaster.n - before).toBe(4 * 6);
    const geometry = batches.plaster.buildIndexedGeometry();
    const { area } = cutOpenings([{ key: "plaster", geometry }], openings);
    expect(area).toBeCloseTo((1 + 2 * 0.063) * (2 + 2 * 0.063), 3);
  });

  it("leaves no sliver of the wall across the pane, however thin the pieces the shade made", () => {
    // The wall is divided at 5.2 m, with a strip of a twentieth of a millimetre between the two parts.
    for (const [x0, x1] of [[0, 5.2], [5.20005, 10]]) facadePanel(edge, "plaster", x0, x1, 0, 0, 6, 6, shade);
    facadePanel(edge, "plaster", 5.2, 5.20005, 2.2, 2.2, 3.7, 3.7, shade);
    openGlazing(edge, 5, 3, 1, 2, 0x715343, true);
    const { openings } = setBack(), geometry = batches.plaster.buildIndexedGeometry();
    cutOpenings([{ key: "plaster", geometry }], openings);
    const { position } = geometry.attributes, ix = geometry.index.array, inPane = [];
    for (let i = 0; i < geometry.index.count; i += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => [0, 1, 2].reduce((s, j) => s + position.getComponent(ix[i + j], k) / 3, 0));
      if (Math.abs(x - 5) < 0.5 && Math.abs(y - 3) < 1 && Math.abs(z) < 0.005) inPane.push([x, y]);
    }
    expect(inPane).toEqual([]);
  });

  it("lets the frame stand a little out of the boards", () => {
    facadePanel(edge, "timber", 0, 10, 0, 0, 6, 6, shade, 0.02);
    const { n } = batches.timber;
    setDoor(edge, 5, 0, 0.9, 2, 0x755744);
    setBack();
    expect(depths(batches.timber, n)[1]).toBeCloseTo(0.02 + 0.045, 2);
  });

  it("does not take the shutters closed over a window for its wall", () => {
    facadePanel(edge, "plaster", 0, 10, 0, 0, 6, 6, shade, 0);
    windowFrame(edge, 5, 3, 1, 1.2, 0x715343);
    fixtureBox(edge, "timber", 5, 3, 0.16, 1.1, 1.3, 0.05, 0x715343);
    setBack();
    expect(depths(batches.glass)[1]).toBeLessThan(0);
  });

  it("brings a window left in front of its wall back to it", () => {
    facadePanel(edge, "plaster", 0, 10, 0, 0, 6, 6, shade, -0.45);
    windowFrame(edge, 5, 3, 1, 1.2, 0x715343);
    setBack();
    expect(depths(batches.glass)[1]).toBeLessThan(-0.45);
  });

  it("leaves a window alone when there is no wall near it", () => {
    windowFrame(edge, 5, 3, 1, 1.2, 0x715343);
    expect(setBack()).toEqual({ openings: [], alone: 1 });
    expect(depths(batches.glass)[1]).toBeCloseTo(0.047, 4);
  });
});
