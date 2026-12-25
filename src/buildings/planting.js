// Register of the flowers planted while the village is built (primitives.js, flowerBeds.js, landmarks). The models and
// their drawing are in foliage/flowers.js; here, only what stands where. Each plant also leaves a tiny level triangle in
// the batch "plantSky", never drawn: it goes through the bake of the walls (shadeStore.js) and brings back the share of
// the sky that this very place sees, so that a pot under a balcony has the shade of the wall behind it.
import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

let plants = [];
const WHITE = color(0xffffff), LEVEL = [[0, 0], [1, 0], [0, 1]], CORNER = 0.004;

/**
 * One plant, its foot at (x, y, z). `kind`: a model of tools/foliage/flower_models.py; `size`: 1 for the plant as
 * modelled; `yaw`: heading in radians (the box plants spill towards +z, turned by it); `tints`: the two colours between
 * which its flowers vary; `high`: height at which its share of the sky is read; `up`: the way it grows, on a steep bank.
 */
export function plantFlower(kind, x, y, z, { size = 1, yaw = 0, tints = [0xffffff, 0xffffff], seed = 0, high = 0.2, up = null } = {}) {
  const h = y + high * size;
  getBuildingContext().batches.plantSky.tri([x - CORNER, h, z - CORNER], [x - CORNER, h, z + CORNER], [x + CORNER, h, z - CORNER], WHITE, LEVEL);
  plants.push({ kind, x, y, z, size, yaw, tints: [tints[0], tints[1] ?? tints[0]], seed, up });
}

/** Remembers which vertex of the finished batch belongs to each plant, before the walls are cut and shaded. */
export function takePlants(geometry) {
  const taken = plants, first = geometry ? Uint32Array.from(taken, (_p, i) => geometry.index.array[3 * i]) : null;
  plants = [];
  return {
    plants: taken,
    /** Share of the sky of each plant, once the walls are shaded. */
    skies: () => Float32Array.from(taken, (_p, i) => {
      const { array, itemSize } = geometry.attributes.color;
      return array[first[i] * itemSize + (itemSize === 4 ? 3 : 0)];
    }),
  };
}
