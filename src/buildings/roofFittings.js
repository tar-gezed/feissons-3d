// What stands on a roof: windows, chimney stacks and solar panels, laid on the drawn slope.
import * as T from "three";
import { color, noise } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { ball, beam, box, chimneyHead, object, topTri } from "./primitives.js";

/** Window lying in a roof: raised frame and pane, sides along the slope. `at(u, v)`: plan, `height(u, v)`: roof. */
export function roofWindow(at, u, v, height, along = 0.78, down = 1, pane = 0x2c363d) {
  const p = (du, dv, lift) => { const [x, z] = at(u + du, v + dv); return [x, height(u + du, v + dv) + lift, z]; }, [a, b] = [along / 2, down / 2], c = [[-a, -b], [a, -b], [a, b], [-a, b]];
  for (let k = 0; k < 4; k++) beam("paint", p(...c[k], 0.05), p(...c[(k + 1) % 4], 0.05), 0.09, 0x5d6468);
  const q = c.map(([du, dv]) => p(du, dv, 0.08)), { batches } = getBuildingContext();
  // Coordinates past 1: a roof window has no net curtains (materials.js, roomFragment).
  const uv = [[2, 2], [3, 2], [3, 3], [2, 3]];
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) topTri(batches.glass, q[i], q[j], q[k], color(pane), [uv[i], uv[j], uv[k]]);
}

/** Rendered chimney from `foot`, inside the roof, to `top`, the top of its slab. */
export function roofStack([x, z], foot, top, width, yaw = 0, shade = 0xcac3b4) {
  box("plaster", x, (foot + top - 0.3) / 2, z, width, top - foot - 0.3, width, yaw, shade);
  chimneyHead(x, top, z, width, yaw, shade);
}

/**
 * The same corners in the order that faces the sky. The materials show both sides of a sheet, so it is drawn once: a second one the other way round
 * would flicker with the first.
 */
export function skyward(corners) {
  const [a, b, c] = corners;
  return (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0 ? corners.slice().reverse() : corners;
}

/** Rows of folded steel stops that hold the snow, every other row shifted by half a `pitch`. `at(u, v, y)`: point, `slope(v, u)`: roof, `lines`: their places from eave to eave. */
export function snowStops(at, slope, ridge, [from, to], lines, pitch = 0.524) {
  const { batches } = getBuildingContext(), shade = color(0x3f494e);
  for (const [k, line] of lines.entries()) {
    const front = line + (line < ridge ? -0.05 : 0.05);
    for (let a = from + ((k % 2) * pitch) / 2; a < to; a += pitch) {
      const list = [at(a, line, slope(line, a) + 0.012), at(a + 0.25, line, slope(line, a) + 0.012), at(a + 0.25, front, slope(front, a) + 0.075), at(a, front, slope(front, a) + 0.075)];
      const back = [at(a, front, slope(front, a) + 0.012), at(a + 0.25, front, slope(front, a) + 0.012), list[2], list[3]];
      batches.paint.quad(...skyward(list), shade);
      batches.paint.quad(...(skyward(list) === list ? back.reverse() : back), shade);
    }
  }
}

/** Solar panels side by side. `at(u, v, lift)`: point above the roof, v down the slope. */
export function solarPanels(at, columns, rows, [width, height] = [1.1, 0.77], { cell = 0x343d57, frame = 0xb5bcc0 } = {}) {
  const { batches } = getBuildingContext();
  const patch = (a, b, c, d, shade, lift) => {
    const A = at(a, b, lift), B = at(c, b, lift), C = at(c, d, lift), D = at(a, d, lift);
    topTri(batches.paint, A, B, C, shade, [[0, 0], [1, 0], [1, 1]]);
    topTri(batches.paint, A, C, D, shade, [[0, 0], [1, 1], [0, 1]]);
  };
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const u = i * width, v = j * height;
    patch(u, v, u + width - 0.025, v + height - 0.03, color(frame), 0.104);
    patch(u + 0.035, v + 0.028, u + width - 0.055, v + height - 0.056, color(cell).multiplyScalar(0.84 + 0.25 * noise(i * 5 + j)), 0.109);
    for (const a of [0.25, 0.5, 0.75]) beam("iron", at(u + a * (width / 1.1), v + 0.05, 0.114), at(u + a * (width / 1.1), v + height - 0.07, 0.114), 0.008, 0xabb3b9);
  }
}

/** Television aerial on its mast of `high` metres; the boom looks along `yaw`. */
export function tvAerial(x, y, z, high = 1.75, yaw = 0) {
  const rod = (a, b, r) => beam("paint", a, b, r, 0x8b8f90, true), at = (along, side) => [x + along * Math.cos(yaw) - side * Math.sin(yaw), y + high - 0.1, z + along * Math.sin(yaw) + side * Math.cos(yaw)];
  rod([x, y, z], [x, y + high, z], 0.02);
  rod(at(-0.38, 0), at(0.38, 0), 0.012);
  for (let k = 0; k < 7; k++) rod(at(-0.33 + 0.11 * k, -0.26 + 0.016 * k), at(-0.33 + 0.11 * k, 0.26 - 0.016 * k), 0.006);
}

/** Bowl of radius 1 and its back, turned towards +z and a little up. */
const bowl = [];
for (let k = 0; k <= 5; k++) bowl.push(new T.Vector2(k / 5, 0.2 * (k / 5) ** 2 - 0.035));
for (let k = 5; k >= 0; k--) bowl.push(new T.Vector2(k / 5, 0.2 * (k / 5) ** 2));
const dishGeometry = new T.LatheGeometry(bowl, 28).rotateX(Math.PI / 2 - 0.2);

/** Offset dish on its arm, turned to the south. */
export function satelliteDish(e, u, y, d, r, foot) {
  const [x, , z] = e.at(u, y, d);
  beam("paint", e.at(...foot), e.at(u, y - 0.1, d - 0.08), 0.022, 0x8d9092, true);
  object(dishGeometry, "paint", x, y, z, r, r, r, 0.35, 0xb4b5b1);
  beam("paint", [x, y - 0.3, z], [x + 0.13, y - 0.06, z + 0.42], 0.012, 0x7f8385, true);
  ball("paint", x + 0.13, y - 0.05, z + 0.43, 0.04, 0.04, 0.06, 0, 0x6d7072);
}
