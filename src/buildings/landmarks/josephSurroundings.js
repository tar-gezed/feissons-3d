import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { boardWall } from "../facades/helpers.js";
import { ball, beam, bottomTri, box, fixtureBox, segment, topTri } from "../primitives.js";
import { planesHeightAt } from "../roofs.js";
import { rock, rubbleWall } from "../stonework.js";

/**
 * Roof carried past an eave wall: sheet, plank soffit, fascia and rafter tails, with an optional band of old boards
 * hung under it. `level(u)` is the roof at the wall.
 */
function deepEave(batches, e, from, to, level, { out, slope = 0.5, material, shade, band = 0, boards = 0x5b4536 }) {
  const n = Math.max(2, Math.round((to - from) / 0.9));
  const tone = color(shade);
  for (let k = 0; k < n; k++) {
    const u0 = mix(from, to, k / n), u1 = mix(from, to, (k + 1) / n);
    const at = (u, d, lift) => e.at(u, level(u) - d * slope + lift, d);
    const p = at(u0, -0.12, 0.05), q = at(u1, -0.12, 0.05), r = at(u1, out, 0.05), s = at(u0, out, 0.05);
    const uv = (v) => [v[2] * 0.36, v[0] * 0.42 + v[1] * 0.12];
    topTri(batches[material], p, q, r, tone, [uv(p), uv(q), uv(r)]);
    topTri(batches[material], p, r, s, tone, [uv(p), uv(r), uv(s)]);
    const low = (v) => [v[0], v[1] - 0.05, v[2]];
    const plank = color(0x5d4637);
    bottomTri(batches.timber, low(p), low(q), low(r), plank, [uv(p), uv(q), uv(r)]);
    bottomTri(batches.timber, low(p), low(r), low(s), plank, [uv(p), uv(r), uv(s)]);
    beam("timber", at(u0, out, -0.02), at(u1, out, -0.02), 0.04, 0x54412f, false, 0.15);
    beam("timber", at((u0 + u1) / 2, -0.05, -0.08), at((u0 + u1) / 2, out - 0.06, -0.08), 0.1, 0x4f3c2d);
  }
  if (band) boardWall(e, from, to, (u) => level(u) - band + 0.12 * Math.abs(Math.sin(u * 5.1)), (u) => level(u) - 0.03, boards, { width: 0.19, depth: 0.05, seed: 3, spread: 0.5, back: null });
}

/** Overhanging eaves of house 57 and its barn (57:0, 57:3, 57:4, Oct. 2024; outline on the PCRS orthophoto). */
export function addJosephEaves() {
  const { geo, batches } = getBuildingContext();
  const { planes } = geo.josephBarn;
  const roofAt = (e, slope) => (u) => {
    const [x, , z] = e.at(u, 0, -0.45);
    const y = planesHeightAt(planes, x, z);
    return y == null ? null : y - 0.45 * slope;
  };
  const steady = (e, slope, fallback) => {
    const read = roofAt(e, slope);
    const levels = [0.2, 0.35, 0.5, 0.65, 0.8].map((f) => read(e.len * f)).filter((y) => y != null).sort((a, b) => a - b);
    const y = levels.length ? levels[levels.length >> 1] : fallback;
    return () => y;
  };
  const west = segment([-95.9, 232.7], [-95.3, 226.5], 1);
  deepEave(batches, west, -0.45, west.len - 0.15, steady(west, 0.5, 0.98), { out: 0.6, material: "rustedZinc", shade: 0xc9c2b8, band: 0.75 });
  const house = segment([-98.6, 224.2], [-97.2, 213.2], 1);
  deepEave(batches, house, -0.5, house.len + 0.1, steady(house, 0.5, 2.47), { out: 0.7, material: "zinc", shade: 0xc0c8cc, band: 1.1 });
  const east = segment([-80.0, 216.3], [-81.2, 227.0], 1);
  deepEave(batches, east, -0.2, east.len + 0.3, steady(east, 0.5, 2.5), { out: 1.0, material: "slate", shade: 0xf3c0a4 });
}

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
