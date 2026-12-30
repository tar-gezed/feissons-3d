// What lines the street of the town hall: stone wall under the lawn, fire hydrant, sign of the defibrillator, bays painted on the asphalt,
// sheep netting above the field (LqfyHs, n21lfl, ldxdWf, UvUQ2P, 2iQTcb, October 2024; PCRS).
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { HYDRANT, LAWN_WALL, LOW_END } from "../../world/schoolStreet.js";
import { getBuildingContext } from "../context.js";
import { box, groundPolygon, object, segment } from "../primitives.js";
import { coatedHydrant } from "../hydrant.js";
import { signBoard } from "../signBoards.js";
import { rock, rubbleWall } from "../stonework.js";
import { pastureNet } from "./carParkGarden.js";

/** Level of a wall read along its line. */
const along = (line, column) => (x) => {
  let k = 1;
  while (k < line.length - 1 && x < line[k][0]) k++;
  const [a, b] = [line[k - 1], line[k]];
  return mix(a[column], b[column], Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))));
};

function lawnWall() {
  rubbleWall(LAWN_WALL.map(([x, z]) => [x, z]), { width: 0.5, topAt: along(LAWN_WALL, 2), shade: 0xb6b4ab, cap: 0xa5a299, seed: 149 });
  // West corner and its broken end: big stones, one step lower after the other.
  const corner = LAWN_WALL.at(-1), [x0, z0] = corner;
  rock(x0 + 0.1, corner[2] + 0.12, z0, 0.3, 0.26, 0.25, 0.5, 0xb3b1aa, 3);
  for (let i = 1; i < LOW_END.length; i++) {
    const [a, b] = [LOW_END[i - 1], LOW_END[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(length / 0.42), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, foot = mix(a[3], b[3], t) - 0.12, top = mix(a[2], b[2], t) - 0.1 * noise(i * 7 + k), rows = Math.max(1, Math.round((top - foot) / 0.27)), high = (top - foot) / rows;
      for (let r = 0; r < rows; r++) {
        const s = t + (r % 2 ? 0.45 : 0) / n, q = i * 31 + k * 7 + r * 3;
        rock(mix(a[0], b[0], s), foot + high * (r + 0.5), mix(a[1], b[1], s) - 0.05 * r, 0.25 + 0.05 * noise(q), high * 0.56, 0.24 + 0.05 * noise(q + 1), yaw + 0.3 * (noise(q + 2) - 0.5), 0xb6b3aa, q);
      }
    }
  }
}

/** Hydrant of the street, on a block of concrete; its lock faces the bays. */
function hydrant() {
  const { ground } = getBuildingContext(), [x, z] = HYDRANT, y = ground(x, z) + 0.15;
  box("aged", x, y - 0.13, z, 0.56, 0.26, 0.5, 0.35, 0xb9b6ac);
  coatedHydrant(x, y, z, [0.8, 0.6], "3");
}

/** White lines of the bays, nearly gone: along the front of the town hall, then south of the road. */
function bays() {
  const { batches } = getBuildingContext();
  const LINES = [[[-24.35, 3.75], [-23.95, 5.35]], [[-19.05, 2.5], [-18.62, 4.15]], [[-13.75, 1.2], [-13.35, 2.75]],
    [[-9.1, 3.25], [-8.0, 7.0]], [[-6.6, 1.5], [-5.65, 5.7]], [[-4.4, 0.4], [-3.5, 4.4]], [[-1.7, 0.25], [-1.1, 4.3]], [[1.0, 0.3], [1.35, 4.2]], [[3.7, 0.5], [3.9, 4.2]], [[6.5, 0.9], [6.5, 4.4]]];
  for (const [i, [a, b]] of LINES.entries()) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, n = Math.round(l / 0.22), p = (t, d) => [mix(a[0], b[0], t) + nx * d, mix(a[1], b[1], t) + nz * d];
    for (let k = 0; k < n; k++) {
      const worn = noise(i * 13.7 + k * 2.9);
      if (worn < (i < 3 ? 0.2 : 0.42)) continue;
      const w = 0.03 + 0.022 * noise(i + k * 5.3), s = k / n, e = (k + 0.72 + 0.28 * noise(k + i * 3.1)) / n;
      groundPolygon([p(s, w), p(e, w), p(e, -w), p(s, -w)], batches.paint, color(i < 3 ? 0x9b9a94 : 0x84837d).multiplyScalar(0.78 + 0.22 * worn), 0.008);
    }
  }
}

/**
 * Lit case on a square post, on the lawn behind the wall: on both faces the arrow shows the other side of the street, where the defibrillator hangs under
 * the porch of the school (n21lfl, UvUQ2P, LqfyHs).
 */
function defibrillatorSign(x, z) {
  const { ground } = getBuildingContext(), foot = ground(x, z), y = foot + 0.78, way = [0.64, 0.77], wide = 0.21;
  const ends = [-1, 1].map((s) => [x + way[0] * wide * s, z + way[1] * wide * s]), yaw = Math.atan2(-way[1], way[0]);
  box("zinc", x, foot + 0.24, z, 0.06, 0.88, 0.06, yaw, 0xa4a9a9);
  const r = 0.045, [w, h] = [wide - r, 0.098 - r], outline = new T.Shape();
  outline.absarc(w, h, r, 0, Math.PI / 2).absarc(-w, h, r, Math.PI / 2, Math.PI).absarc(-w, -h, r, Math.PI, Math.PI * 1.5).absarc(w, -h, r, Math.PI * 1.5, Math.PI * 2);
  const slice = (depth) => new T.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -depth / 2);
  // Two shells of white plastic closed on a blue band.
  const shell = slice(0.026), band = slice(0.012);
  for (const d of [-0.03, 0.03]) object(shell, "paint", x - way[1] * d, y, z + way[0] * d, 1, 1, 1, yaw, 0xc9ccc9);
  object(band, "paint", x, y, z, 0.985, 0.97, 1, yaw, 0x2a3f6e);
  shell.dispose();
  band.dispose();
  for (const [name, a, b] of [["defibLeft", 0, 1], ["defibRight", 1, 0]]) {
    const e = segment(ends[a], ends[b], 1);
    signBoard(name, e, e.len / 2, y, 0.053);
  }
}

export function addSchoolStreet() {
  lawnWall();
  hydrant();
  bays();
  defibrillatorSign(-33.3, -1.75);
  pastureNet([[-10.9, 9.3], [-6.2, 7.9], [-0.4, 6.2], [4.4, 5.6], [9.2, 4.9]]);
}
