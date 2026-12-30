import { describe, expect, it } from "vitest";
import { BY_TYPE } from "../../src/foliage/forestLayout.js";
import { GARDEN_TREES, SHRUBS, shrubTone } from "../../src/foliage/gardenShrubs.js";

describe("garden shrubs", () => {
  it("gives every shrub the hue and brightness of its colour: without them the forest does not load", () => {
    expect(SHRUBS.filter(([, , , , shade]) => shrubTone(shade)?.length !== 2)).toEqual([]);
  });

  it("knows the species of every garden tree", () => {
    expect(GARDEN_TREES.filter(([, , h, crown, , , type = 1]) => !(h > 0 && crown > 0 && Number.isInteger(type) && BY_TYPE[type]))).toEqual([]);
  });
});
