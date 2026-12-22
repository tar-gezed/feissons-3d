import { color } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, box, fixtureBox, segment } from "../primitives.js";
import { rock, rubbleWall } from "../stonework.js";

/** Tarpaulin thrown over a heap: a height field with sagging folds, its hem a little above the ground. */
function drape(x, z, halfLength, halfWidth, height, along, shade) {
  const { batches, ground } = getBuildingContext();
  const across = [-along[1], along[0]], columns = 48, rows = 12;
  const point = (i, k) => {
    const t = (i / columns) * Math.PI * 2, r = k / rows;
    const reach = r * (1 + r * r * (0.05 * Math.sin(t * 7) + 0.035 * Math.sin(t * 12 + 1)));
    const c = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.75, s = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.75;
    const px = x + along[0] * c * halfLength * reach + across[0] * s * halfWidth * reach;
    const pz = z + along[1] * c * halfLength * reach + across[1] * s * halfWidth * reach;
    const folds = r * (0.055 * Math.sin(t * 9 + r * 3) + 0.03 * Math.sin(t * 17 - r * 5)) + 0.04 * Math.sin(px * 5.1) * Math.sin(pz * 4.3) * (1 - r);
    return [px, ground(px, pz) + 0.14 + height * (1 - r ** 2.6) ** 0.7 + folds * (r < 1 ? 1 : 0.6), pz];
  };
  for (let i = 0; i < columns; i++) for (let k = 0; k < rows; k++) {
    const q = [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)];
    const tone = color(shade).multiplyScalar(0.92 + 0.12 * (0.5 + 0.5 * Math.sin(i * 1.7 + k * 0.6)));
    batches.plaster.quad(...q, tone);
    batches.plaster.quad(q[1], q[0], q[3], q[2], tone);
  }
}

/**
 * Kitchen garden west of 57 (57:3, 57:5, 79:2, Oct. 2024; plan on the PCRS orthophoto): mossy retaining wall along
 * the lane, rows of leeks and cabbages in bare earth, a plastic tunnel, the tarpaulin over a wood heap.
 */
export function addJosephGarden() {
  const { ground } = getBuildingContext();
  const line = [[-113.4, 222.2], [-109.6, 225.7], [-104.9, 229.9], [-102.4, 231.8]];
  const inward = [0.674, -0.739], along = [0.739, 0.674];
  rubbleWall(line, { topAt: (x, z) => ground(x + inward[0] * 0.5, z + inward[1] * 0.5) + 0.12, width: 0.4, shade: 0x8f8d80, cap: 0x86897a, seed: 57 });
  const spot = (u, v) => {
    const x = -113.4 + along[0] * u + inward[0] * v, z = 222.2 + along[1] * u + inward[1] * v;
    return [x, ground(x, z), z];
  };
  // Leeks: a fan of blue-green blades per plant.
  for (let row = 0; row < 4; row++) for (let k = 0; k < 19; k++) {
    const [x, y, z] = spot(1.3 + k * 0.21, 0.95 + row * 0.42), turn = k * 2.4 + row;
    for (let b = 0; b < 5; b++) {
      const a = turn + b * 1.256, reach = 0.13 + 0.05 * ((k + b) % 3), h = 0.42 + 0.06 * ((k * 3 + b) % 4);
      beam("hedge", [x, y, z], [x + Math.cos(a) * reach, y + h, z + Math.sin(a) * reach], 0.036, [0x6d8a72, 0x7d9a80, 0x5f7c69][(k + b) % 3], false, 0.008);
    }
  }
  // Cabbages, chard and beet tops.
  for (let row = 0; row < 4; row++) for (let k = 0; k < 11; k++) {
    if ((k * 7 + row * 5) % 6 === 0) continue;
    const [x, y, z] = spot(5.9 + k * 0.42, 0.9 + row * 0.55), s = 0.13 + 0.05 * ((k * 5 + row) % 3);
    const shade = [0x5d8246, 0x6f9452, 0x4b6d3f, 0x6b4a4a][(k + row * 2) % 4];
    for (let b = 0; b < 5; b++) ball("hedge", x + Math.cos(b * 1.256 + k) * s * 0.7, y + s * 0.8, z + Math.sin(b * 1.256 + k) * s * 0.7, s * 0.8, s * 0.75, s * 0.32, b * 1.256 + k, shade);
    ball("hedge", x, y + s * 0.95, z, s * 0.62, s * 0.62, s * 0.62, k, shade);
  }
  // Tunnel of clouded plastic on hoops.
  {
    const [cx, cy, cz] = spot(8.4, 4.1), length = 3.6, r = 0.82, film = color(0xb4b7ac);
    const { batches } = getBuildingContext();
    const ring = (t, u) => [cx + along[0] * u + inward[0] * Math.cos(t) * r, cy - 0.1 + Math.sin(t) * r * (1.02 + 0.05 * Math.sin(u * 5.2)), cz + along[1] * u + inward[1] * Math.cos(t) * r];
    for (let i = 0; i < 6; i++) for (let k = 0; k < 10; k++) {
      const u0 = (i / 6 - 0.5) * length, u1 = ((i + 1) / 6 - 0.5) * length, t0 = (Math.PI * k) / 10, t1 = (Math.PI * (k + 1)) / 10;
      const q = [ring(t0, u0), ring(t0, u1), ring(t1, u1), ring(t1, u0)];
      const shade = film.clone().multiplyScalar(0.9 + 0.1 * ((i * 3 + k) % 3));
      batches.paint.quad(...q, shade);
      batches.paint.quad(q[1], q[0], q[3], q[2], shade);
    }
    for (const u of [-0.5, 0.5]) for (let k = 0; k < 10; k++) {
      const p = ring((Math.PI * k) / 10, u * length), q = ring((Math.PI * (k + 1)) / 10, u * length), c = ring(Math.PI / 2, u * length);
      c[1] = cy - 0.1;
      const flat = [[0, 0], [1, 0], [0.5, 1]];
      batches.paint.tri(c, p, q, film, flat);
      batches.paint.tri(c, q, p, film, flat);
    }
  }
  // Wood heap under a brown tarpaulin, stones and planks round it.
  {
    const x = -100.9, z = 230.1;
    // Log ends showing under the hem, on the lane side.
    for (let k = 0; k < 9; k++) {
      const u = -1.15 + k * 0.29, px = x + along[0] * u - inward[0] * 0.55, pz = z + along[1] * u - inward[1] * 0.55, h = ground(px, pz) + 0.1;
      beam("timber", [px, h, pz], [px - inward[0] * 0.36, h - 0.03, pz - inward[1] * 0.36], 0.09 + 0.02 * (k % 3), [0x8c7a62, 0x75654f][k % 2], true);
    }
    drape(x, z, 1.55, 0.85, 0.62, along, 0x756a5c);
    for (let k = 0; k < 7; k++) {
      const a = k * 0.55 - 0.3, px = x + Math.cos(a) * 2.0, pz = z + Math.sin(a) * 1.35;
      rock(px, ground(px, pz) + 0.09, pz, 0.24 + 0.05 * (k % 3), 0.15, 0.19, k * 1.9, 0xa39d8f);
    }
    box("plaster", x + 2.1, ground(x + 2.1, z + 1.4) + 0.2, z + 1.4, 0.9, 0.5, 0.6, 0.5, 0x9b988e);
  }
  const post = segment([-101.4, 229.0], [-100.4, 229.0], 1);
  fixtureBox(post, "timber", 0, ground(-101.4, 229) + 0.6, 0, 0.1, 1.3, 0.1, 0x7a7266);
}
