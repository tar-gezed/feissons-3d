// Cast iron of the roads: round manhole covers, square covers in their concrete frame, gully grates. Places in
// world/roadIron.js, look on the panoramas (oBJWwz, lpFhiX). The road as drawn differs from ground() by a few
// centimetres where the ground breaks: a new place must be looked at from above.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { topTri } from "../primitives.js";
import { GULLIES, ROUND_COVERS, SQUARE_COVERS } from "../../world/roadIron.js";

const RUST = 0x4e4136, BROWN = 0x4a443d, DARK = 0x171513, FRAME = 0x6f6a60, ROAD = 0x5d584f;

// Plane of the road under a piece of half size `r`, whose corners are at `corner`: at(u, v, h) in metres along the piece, across it and above it.
function laid(x, z, r, degrees = 0, corner = r) {
  const a = (degrees * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), y = ground(x, z);
  const along = (ground(x + c * r, z + s * r) - ground(x - c * r, z - s * r)) / (2 * r);
  const across = (ground(x - s * r, z + c * r) - ground(x + s * r, z - c * r)) / (2 * r);
  // Above the road everywhere, whatever its small bumps.
  let lift = 0;
  for (let k = 0; k < 16; k++) {
    const u = Math.cos(k * Math.PI / 8) * corner, v = Math.sin(k * Math.PI / 8) * corner;
    lift = Math.max(lift, ground(x + c * u - s * v, z + s * u + c * v) - (y + along * u + across * v));
  }
  return (u, v, h) => [x + c * u - s * v, y + lift + 0.006 + along * u + across * v + h, z + s * u + c * v];
}

function flat(batch, points, tint) {
  for (let k = 1; k + 1 < points.length; k++) topTri(batch, points[0], points[k], points[k + 1], tint);
}

// Asphalt that rises gently to the piece; `rim` turns from east to south, seen from above.
function edge(batch, rim) {
  const middle = [0, 1, 2].map((c) => rim.reduce((sum, p) => sum + p[c], 0) / rim.length);
  const low = (p) => {
    const reach = Math.hypot(p[0] - middle[0], p[2] - middle[2]);
    return [p[0] + ((p[0] - middle[0]) / reach) * 0.07, p[1] - 0.03, p[2] + ((p[2] - middle[2]) / reach) * 0.07];
  };
  rim.forEach((a, k) => {
    const b = rim[(k + 1) % rim.length];
    batch.quad(low(b), low(a), a, b, color(ROAD), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  });
}

function band(batch, outer, inner, tint) {
  outer.forEach((a, k) => {
    const n = (k + 1) % outer.length;
    flat(batch, [a, outer[n], inner[n], inner[k]], tint);
  });
}

// Raised pattern polished by the tyres: squares in rows, one row in two shifted.
function studs(batch, at, inside, shade) {
  const step = 0.062, half = 0.019;
  for (let j = -6; j <= 6; j++) {
    for (let i = -6; i <= 6; i++) {
      const u = (i + (j % 2 ? 0.5 : 0)) * step, v = j * step;
      if (!inside(Math.abs(u) + half, Math.abs(v) + half)) continue;
      flat(batch, [at(u - half, v - half, 0.005), at(u + half, v - half, 0.005), at(u + half, v + half, 0.005), at(u - half, v + half, 0.005)], color(shade).multiplyScalar(1.08 + 0.12 * noise(u * 31 + v * 17)));
    }
  }
}

function roundCover(batch, x, z, shade) {
  const at = laid(x, z, 0.33, noise(x + z) * 90), ring = (r) => Array.from({ length: 28 }, (_, k) => at(Math.cos((k / 14) * Math.PI) * r, Math.sin((k / 14) * Math.PI) * r, 0));
  const [outer, frame, joint] = [ring(0.33), ring(0.297), ring(0.288)];
  edge(batch, outer);
  band(batch, outer, frame, color(shade).multiplyScalar(1.12));
  band(batch, frame, joint, color(DARK));
  flat(batch, joint, color(shade).multiplyScalar(0.78));
  studs(batch, at, (u, v) => Math.hypot(u, v) < 0.27, shade);
}

const square = (at, r) => [at(-r, -r, 0), at(r, -r, 0), at(r, r, 0), at(-r, r, 0)];

function squareCover(batch, x, z, side, degrees) {
  const half = side / 2, wide = 0.06, at = laid(x, z, half + wide, degrees, (half + wide) * Math.SQRT2);
  const outer = square(at, half + wide), hole = square(at, half), plate = square(at, half - 0.009);
  edge(batch, outer);
  band(batch, outer, hole, color(FRAME));
  band(batch, hole, plate, color(DARK));
  flat(batch, plate, color(BROWN).multiplyScalar(0.78));
  studs(batch, at, (u, v) => Math.max(u, v) < half - 0.02, BROWN);
}

function grate(batch, x, z, side, degrees) {
  const half = side / 2, at = laid(x, z, half, degrees, half * Math.SQRT2), outer = square(at, half), inner = square(at, half - 0.03);
  edge(batch, outer);
  band(batch, outer, inner, color(BROWN));
  // Bars and dark slots side by side, a wider bar across the middle.
  const reach = half - 0.03, count = Math.round((2 * reach) / 0.052), step = (2 * reach) / count;
  const strip = (u0, u1, v0, v1, tint) => flat(batch, [at(u0, v0, 0), at(u1, v0, 0), at(u1, v1, 0), at(u0, v1, 0)], tint);
  strip(-reach, reach, -0.018, 0.018, color(BROWN));
  for (let k = 0; k < count; k++) {
    const u = -reach + k * step, bar = color(BROWN).multiplyScalar(0.95 + 0.2 * noise(k + x)), slot = color(DARK).multiplyScalar(0.5);
    for (const [v0, v1] of [[-reach, -0.018], [0.018, reach]]) {
      strip(u, u + step * 0.45, v0, v1, bar);
      strip(u + step * 0.45, u + step, v0, v1, slot);
    }
  }
}

export function addStreetIron(batches) {
  const batch = batches.paint;
  for (const [x, z, shade] of ROUND_COVERS) roundCover(batch, x, z, shade === "rust" ? RUST : BROWN);
  for (const [x, z, side, degrees] of GULLIES) grate(batch, x, z, side, degrees);
  for (const [x, z, side, degrees] of SQUARE_COVERS) squareCover(batch, x, z, side, degrees);
}
