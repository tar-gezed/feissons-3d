import * as T from "three";
import { mix, color, vector, up, noise, tint } from "../core/utils.js";
import { plantFlower } from "./planting.js";

export const boxGeometry = new T.BoxGeometry(1, 1, 1);
export const sphereGeometry = new T.SphereGeometry(1, 10, 7);
export const cylinderGeometry = new T.CylinderGeometry(1, 1, 1, 10, 1);
for (const model of [sphereGeometry, cylinderGeometry]) model.userData.turned = true;
const placeMatrix = new T.Matrix4();
const placeQuat = new T.Quaternion();

export const facadeColors = [0xe4d1b7, 0xc8b9a5, 0xe4d9c6, 0xd0bda5, 0xb9ae9e, 0xd6bda3, 0xe6dccb, 0xdfc3a4, 0xc8c1b5];
export const timberColors = [0x63412e, 0x543a2a, 0x79533a, 0x48372e, 0x714936, 0x684e38, 0x91674a, 0x605044];

let _ctx = null;

export function bindPrimitives({ batches, architecture, ground, anisotropy, physical }) {
  _ctx = { batches, architecture, ground, anisotropy, physical };
}

// Windows drawn so far and the small pieces fixed on each façade line, for windowRecess.js.
let windows = [], fixtures = new Map();
export function takeWindows() {
  const taken = { windows, fixtures };
  windows = [];
  fixtures = new Map();
  return taken;
}
/** The vertices that `draw` adds to a batch. */
function drawn(mat, draw) {
  const batch = _ctx.batches[mat], from = batch.n;
  draw();
  return { batch, from, to: batch.n };
}

function assertBound() {
  if (!_ctx) throw new Error("buildings/primitives.js: call bindPrimitives(...) before using building primitives.");
  return _ctx;
}

export const signedArea = (r) =>
  r.reduce((s, p, i) => {
    const q = r[(i + 1) % r.length];
    return s + p[0] * q[1] - p[1] * q[0];
  }, 0);

export function object(geom, material, x, y, z, sx, sy, sz, yaw, shade) {
  const { batches } = assertBound();
  placeQuat.setFromAxisAngle(up, yaw);
  placeMatrix.compose(vector(x, y, z), placeQuat, vector(sx, sy, sz));
  batches[material].geometry(geom, placeMatrix, tint(shade));
}

export function box(material, x, y, z, sx, sy, sz, yaw, shade) {
  object(boxGeometry, material, x, y, z, sx, sy, sz, yaw, shade);
}

export function ball(material, x, y, z, sx, sy, sz, yaw, shade) {
  object(sphereGeometry, material, x, y, z, sx, sy, sz, yaw, shade);
}

/** Plant of a pot: `soil`, level of its earth; `r`, half the width of what grows. `kind`: see planting.js. */
export function pottedFlowers(x, soil, z, r, tints = [0xd01522, 0xe2303c], { kind = "geranium", seed = Math.round((x + z) * 37) } = {}) {
  plantFlower(kind, x, soil, z, { size: r / 0.21, yaw: seed * 2.4, tints, seed });
}

/** Planter or window box along `e`, its plants a hand apart, the front ones spilling over; `box` null leaves only the plants, their earth at `y`. */
export function flowerBox(e, u, y, d, width, tints = [0xd01522, 0xe2303c], { box = 0x6d4a31, seed = 0, kind = null } = {}) {
  if (box != null) fixtureBox(e, "timber", u, y, d, width, 0.15, 0.19, box);
  const n = Math.max(1, Math.round(width / 0.21)), [ax, , az] = e.at(u, y, 0), [bx, , bz] = e.at(u, y, 1), out = Math.atan2(bx - ax, bz - az);
  for (let k = 0; k < n; k++) {
    const i = k + seed, [x, , z] = e.at(u + ((k + 0.5) / n - 0.5) * width, y, d + 0.02 * ((i % 3) - 1));
    // Two upright plants for each one that hangs over the edge.
    plantFlower(kind ?? (i % 3 === 1 ? "trailing" : "geranium"), x, y + (box == null ? 0 : 0.055), z, { size: 0.8 + 0.07 * ((i * 5) % 3), yaw: out + 0.5 * (((i * 7) % 5) / 2 - 1), tints: i % 4 === 3 ? [tints[1], tints[0]] : tints, seed: i });
  }
}

const beamAxes = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
const beamBasis = new T.Matrix4();
const COPINGS = new Set(["stone", "plaster", "aged"]);

/**
 * Bar from `a` to `b`. Its section lies square to the horizon, whatever its direction: `radius` and `thickness` each
 * go to the side (level, or upright) they are nearest to. Use `plank` to say which one is upright.
 */
export function beam(material, a, b, radius, shade, round = false, thickness = radius) {
  const { batches } = assertBound();
  const A = vector(...a);
  const B = vector(...b);
  const diff = B.clone().sub(A);
  const [across, along, over] = beamAxes;
  along.copy(diff).normalize();
  placeQuat.setFromUnitVectors(up, along);
  if (!round && Math.abs(along.y) < 0.98) {
    over.crossVectors(along, up).normalize();
    across.set(1, 0, 0).applyQuaternion(placeQuat);
    const lean = Math.abs(across.dot(over));
    // Turned about halfway: `radius` is the level side of a board or a rafter; a coping lies on its broad face.
    const halfway = lean > 0.35 && lean < 0.94 && Math.abs(along.y) < 0.45;
    if (halfway ? thickness <= radius || !COPINGS.has(material) : lean > Math.SQRT1_2) across.copy(over);
    else across.crossVectors(along, over);
    over.crossVectors(across, along);
    placeQuat.setFromRotationMatrix(beamBasis.makeBasis(across, along, over));
  }
  placeMatrix.compose(A.add(B).multiplyScalar(0.5), placeQuat, vector(radius, diff.length(), thickness));
  batches[material].geometry(round ? cylinderGeometry : boxGeometry, placeMatrix, tint(shade));
}

/** Flat board from `a` to `b`: `width` measured level, `height` upright. */
export function plank(material, a, b, width, height, shade) {
  const { batches } = assertBound();
  const A = vector(...a);
  const B = vector(...b);
  const diff = B.clone().sub(A);
  const [across, along, over] = beamAxes;
  along.copy(diff).normalize();
  across.crossVectors(along, up).normalize();
  over.crossVectors(across, along);
  placeQuat.setFromRotationMatrix(beamBasis.makeBasis(across, along, over));
  placeMatrix.compose(A.add(B).multiplyScalar(0.5), placeQuat, vector(width, diff.length(), height));
  batches[material].geometry(boxGeometry, placeMatrix, tint(shade));
}

export function topTri(batch, a, b, c, shade, uv = [[0, 0], [1, 0], [1, 1]]) {
  const upDir = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  if (upDir < 0) batch.tri(a, c, b, shade, [uv[0], uv[2], uv[1]]);
  else if (upDir > 1e-8) batch.tri(a, b, c, shade, uv);
}

export function bottomTri(batch, a, b, c, shade, uv = [[0, 0], [1, 0], [1, 1]]) {
  const upDir = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  if (upDir > 0) batch.tri(a, c, b, shade, [uv[0], uv[2], uv[1]]);
  else if (upDir < -1e-8) batch.tri(a, b, c, shade, uv);
}

// Sides that wallInsets.js set back, while the façade of their building is being drawn.
let movedLines = null;
export function followMovedWalls(lines) {
  movedLines = lines ?? null;
}
/** A façade line given in absolute coordinates follows its wall when it was set back. */
function followWall(a, b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const off = (l, q) => (q[0] - l.p[0]) * l.n[0] + (q[1] - l.p[1]) * l.n[1];
  // Lines derived from the corners of the ring have moved already: only surveyed points, written to the
  // millimetre in the façade sources, still refer to the old wall.
  const written = (q) => [q[0], q[1]].every((v) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6);
  if (!written(a) || !written(b)) return [a, b];
  const near = (l, q) => Math.abs(off(l, q)) < 0.5;
  const line = movedLines.find((l) => {
    const along = ((a[0] + b[0]) / 2 - l.p[0]) * l.u[0] + ((a[1] + b[1]) / 2 - l.p[1]) * l.u[1];
    const cross = ((b[0] - a[0]) * l.u[1] - (b[1] - a[1]) * l.u[0]) / len;
    return Math.abs(cross) < 0.12 && along > -0.3 && along < l.len + 0.3 && near(l, a) && near(l, b);
  });
  if (!line) return [a, b];
  const shift = (q) => [q[0] + line.n[0] * line.d, q[1] + line.n[1] * line.d];
  return [shift(a), shift(b)];
}

export function segment(a, b, orientation) {
  return movedLines ? edgeBetween(...followWall(a, b), orientation) : edgeBetween(a, b, orientation);
}

function edgeBetween(a, b, orientation) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const along = [dx / len, dz / len];
  const normal = [orientation * along[1], -orientation * along[0]];
  const yaw = -Math.atan2(along[1], along[0]);
  const at = (w, h, depth = 0) => [a[0] + along[0] * w + normal[0] * depth, h, a[1] + along[1] * w + normal[1] * depth];
  return { a, b, len, along, normal, yaw, at };
}

export function facadePanel(edge, mat, x0, x1, y0a, y0b, y1a, y1b, shade, shift = 0, horizontal = false) {
  const { batches } = assertBound();
  const points = [edge.at(x0, y0a, shift), edge.at(x1, y0b, shift), edge.at(x1, y1b, shift), edge.at(x0, y1a, shift)];
  const uv = [
    [x0 * 0.44, y0a * 0.39],
    [x1 * 0.44, y0b * 0.39],
    [x1 * 0.44, y1b * 0.39],
    [x0 * 0.44, y1a * 0.39],
  ];
  if (horizontal) for (const pair of uv) pair.reverse();
  // Whole façades are boards, cut round their windows (real planks on the profiles with `groundLayers`); trims keep
  // the plain wood.
  // A narrow piece in the plane of the wall belongs to the boards next to it.
  const high = Math.max(y1a - y0a, y1b - y0b) > 0.6, wide = x1 - x0 > 0.6 || (shift === 0 && edge.len > 1.2);
  if (mat === "timber" && wide && high) mat = "boards";
  if (mat === "stone" && batches.masonry && Math.max(y1a - y0a, y1b - y0b) > 0.45) mat = "masonry";
  if (edge.along[1] * edge.normal[0] - edge.along[0] * edge.normal[1] > 0) {
    batches[mat].quad(points[1], points[0], points[3], points[2], shade, [uv[1], uv[0], uv[3], uv[2]]);
  } else {
    batches[mat].quad(...points, shade, uv);
  }
}

export function fixtureBox(edge, mat, w, y, d, sx, sy, sz, shade) {
  const [x, , z] = edge.at(w, y, d);
  if (sx > 1.8 || sy > 2.4 || d + sz / 2 > 0.3 || (mat !== "timber" && mat !== "paint" && mat !== "glass")) {
    box(mat, x, y, z, sx, sy, sz, edge.yaw, shade);
    return;
  }
  const part = drawn(mat, () => box(mat, x, y, z, sx, sy, sz, edge.yaw, shade));
  if (fixtures.has(edge)) fixtures.get(edge).push({ ...part, u: w, y, w: sx, h: sy, d: d + sz / 2 });
  else fixtures.set(edge, [{ ...part, u: w, y, w: sx, h: sy, d: d + sz / 2 }]);
}

// Jambs, head and sill of an opening: the panes sit some 8 cm behind them and take their shadow.
function frameRing(edge, w, y, ww, hh, thick, front, wood) {
  const depth = front + 0.03;
  const d = front - depth / 2;
  for (const s of [-1, 1]) {
    fixtureBox(edge, "timber", w + s * (ww + thick) * 0.5, y, d, thick, hh + thick * 2, depth, wood);
    fixtureBox(edge, "timber", w, y + s * (hh + thick) * 0.5, d, ww, thick, depth, wood);
  }
}

/** Remembers a window: joinery that goes into the wall, sill, pieces that stay on its face. */
export function setWindow(edge, u, y, ww, hh, thick, front, [joinery, sillShade, outside], band = null) {
  const { batches } = assertBound(), own = fixtures.get(edge)?.length ?? 0;
  const at = { timber: batches.timber.n, glass: batches.glass.n, iron: batches.iron.n }, order = at.timber;
  const range = () => Object.keys(at).map((mat) => {
    const part = { batch: batches[mat], from: at[mat], to: batches[mat].n };
    at[mat] = part.to;
    return part;
  });
  joinery();
  const window = { edge, u, y, w: ww + 2 * thick, h: hh + 2 * thick, front, order, joinery: range(), outside: [], sill: null, band };
  if (sillShade != null) {
    const d = 0.124, depth = 0.26;
    window.sill = { ...drawn("stone", () => fixtureBox(edge, "stone", u, y - hh * 0.5 - 0.065, d, ww + 0.23, 0.09, depth, sillShade)), d0: d - depth / 2, d1: d + depth / 2 };
  }
  if (outside) outside();
  window.outside = range();
  if (fixtures.has(edge)) fixtures.get(edge).length = own;
  windows.push(window);
}

/** Plank door in its frame, `w` by `h` overall, its foot at `b`; two leaves when it is wide. */
export function setDoor(edge, u, b, w, h, wood, depth = 0.06) {
  const jamb = Math.min(0.07, w * 0.08), front = depth + 0.07, leaves = w > 1.35 ? 2 : 1;
  setWindow(edge, u, b + h / 2, w, h, 0, front, [() => {
    for (const s of [-1, 1]) fixtureBox(edge, "timber", u + (s * (w - jamb)) / 2, b + h / 2, front - 0.07, jamb, h, 0.14, wood);
    fixtureBox(edge, "timber", u, b + h - jamb / 2, front - 0.07, w - 2 * jamb, jamb, 0.14, wood);
    const inner = w - 2 * jamb, high = h - jamb, dark = color(wood).multiplyScalar(0.45);
    fixtureBox(edge, "timber", u, b + high / 2, front - 0.075, inner, high, 0.05, dark);
    for (let k = 0; k < leaves; k++) {
      const leaf = inner / leaves, from = u - inner / 2 + leaf * k, n = Math.max(3, Math.round(leaf / 0.135));
      for (let i = 0; i < n; i++) {
        const tone = color(wood).multiplyScalar(0.93 + 0.14 * (((i * 7 + k * 3) % 5) / 4));
        fixtureBox(edge, "timber", from + (leaf * (i + 0.5)) / n, b + high / 2 + 0.006, front - 0.045, leaf / n - 0.007, high - 0.012, 0.05, tone);
      }
      // Handle on the side of the closing stile.
      const side = leaves === 1 || k === 0 ? 1 : -1;
      fixtureBox(edge, "iron", from + leaf / 2 + side * (leaf / 2 - 0.09), b + Math.min(1.02, h * 0.5), front - 0.005, 0.045, 0.16, 0.03, 0x625951);
    }
  }, null]);
}

/** Panelled entrance door in two leaves: glass above, moulded panels below; its foot at `b`. */
export function panelDoor(edge, u, b, w, h, wood, { pane = 0x4a5256 } = {}) {
  const jamb = 0.07, front = 0.13, leaf = w / 2 - jamb, glassFoot = h * 0.42, dark = color(wood).multiplyScalar(0.6);
  setWindow(edge, u, b + h / 2, w, h, 0, front, [() => {
    for (const s of [-1, 1]) fixtureBox(edge, "timber", u + (s * (w - jamb)) / 2, b + h / 2, front - 0.07, jamb, h, 0.14, wood);
    fixtureBox(edge, "timber", u, b + h - jamb / 2, front - 0.07, w - 2 * jamb, jamb, 0.14, wood);
    for (const s of [-1, 1]) {
      const middle = u + (s * leaf) / 2, bar = (y, tall) => fixtureBox(edge, "timber", middle, b + y, front - 0.055, leaf - 0.2, tall, 0.055, wood);
      for (const side of [-1, 1]) fixtureBox(edge, "timber", middle + side * (leaf / 2 - 0.052), b + (h - jamb) / 2, front - 0.055, 0.1, h - jamb - 0.01, 0.055, wood);
      bar(0.09, 0.16);
      bar(glassFoot, 0.13);
      bar(h - jamb - 0.06, 0.1);
      fixtureBox(edge, "timber", middle, b + glassFoot / 2 + 0.05, front - 0.08, leaf - 0.19, glassFoot - 0.2, 0.03, dark);
      fixtureBox(edge, "timber", middle, b + glassFoot / 2 + 0.05, front - 0.065, leaf - 0.29, glassFoot - 0.3, 0.03, wood);
      fixtureBox(edge, "glass", middle, b + (glassFoot + h - jamb) / 2, front - 0.08, leaf - 0.19, h - jamb - glassFoot - 0.12, 0.02, pane);
    }
    fixtureBox(edge, "iron", u + 0.06, b + 1.0, front - 0.01, 0.04, 0.2, 0.04, 0x8d7a4e);
  }, null]);
}

/** Entrance closed by two louvred leaves over panels, `split`: share of the first one; its foot at `b`. */
export function louvredDoor(edge, u, b, w, h, wood, { split = 0.5, band = null } = {}) {
  const front = 0.1, bar = 0.075, share = 0.6, dark = color(wood).multiplyScalar(0.5);
  setWindow(edge, u, b + h / 2, w, h, 0, front, [() => {
    fixtureBox(edge, "timber", u, b + h / 2, front - 0.08, w, h, 0.02, dark);
    for (const [from, to] of [[0, split], [split, 1]]) {
      const [l, r] = [u + (from - 0.5) * w + 0.006, u + (to - 0.5) * w - 0.006], c = (l + r) / 2, inner = r - l - 2 * bar, foot = b + h * (1 - share);
      for (const x of [l + bar / 2, r - bar / 2]) fixtureBox(edge, "timber", x, b + h / 2, front - 0.04, bar, h - 0.01, 0.055, wood);
      for (const y of [b + 0.08, b + h * 0.2, foot, b + h - 0.05]) fixtureBox(edge, "timber", c, y, front - 0.04, inner, y === foot ? 0.13 : 0.1, 0.055, wood);
      for (const [y0, y1] of [[b + 0.13, b + h * 0.2 - 0.05], [b + h * 0.2 + 0.05, foot - 0.065]]) fixtureBox(edge, "timber", c, (y0 + y1) / 2, front - 0.055, inner - 0.03, y1 - y0 - 0.03, 0.03, wood);
      const [low, high] = [foot + 0.065, b + h - 0.1], n = Math.round((high - low) / 0.07);
      for (let k = 0; k < n; k++) fixtureBox(edge, "timber", c, low + ((high - low) * (k + 0.5)) / n, front - 0.05, inner, ((high - low) / n) * 0.72, 0.024, color(wood).multiplyScalar(0.92 + 0.12 * (((k * 7) % 5) / 4)));
    }
    fixtureBox(edge, "iron", u + (split - 0.5) * w - 0.05, b + 1.0, front, 0.11, 0.045, 0.03, 0x37322d);
  }, null], band);
}

/** Closed shutters set in their opening: red frames and bars round pale panels, as many columns per leaf. */
export function latticeShutters(edge, u, y, w, h, frame, pane, { leaves = 2, columns = 2, rows = 4, band = null, sill = null } = {}) {
  const front = 0.09, leaf = w / leaves;
  setWindow(edge, u, y, w, h, 0, front, [() => {
    for (let i = 0; i < leaves; i++) {
      const c = u - w / 2 + leaf * (i + 0.5), wide = leaf - 0.012, bar = 0.055, side = 0.075;
      fixtureBox(edge, "paint", c, y, front - 0.045, wide, h - 0.01, 0.03, pane);
      for (const s of [-1, 1]) {
        fixtureBox(edge, "paint", c + s * (wide - side) / 2, y, front - 0.02, side, h - 0.01, 0.04, frame);
        fixtureBox(edge, "paint", c, y + s * (h - 0.01 - side) / 2, front - 0.02, wide - 2 * side, side, 0.04, frame);
      }
      for (let k = 1; k < columns; k++) fixtureBox(edge, "paint", c - wide / 2 + (wide * k) / columns, y, front - 0.022, bar, h - 2 * side, 0.03, frame);
      for (let k = 1; k < rows; k++) fixtureBox(edge, "paint", c, y - h / 2 + (h * k) / rows, front - 0.024, wide - 2 * side, bar, 0.03, frame);
      for (const v of [-0.32, 0.32]) fixtureBox(edge, "iron", c + (i || leaves === 1 ? 1 : -1) * (wide / 2 - 0.05), y + h * v, front + 0.004, 0.09, 0.04, 0.012, frame);
    }
  }, sill], band);
}

/** Tilting garage door of narrow ribs with its handle, foot at `b`. */
export function ribbedDoor(edge, u, b, w, h, shade, band = null) {
  const front = 0.06, ribs = Math.round(w / 0.095);
  setWindow(edge, u, b + h / 2, w, h, 0, front, [() => {
    fixtureBox(edge, "paint", u, b + h / 2, front - 0.04, w, h, 0.03, color(shade).multiplyScalar(0.72));
    for (let k = 0; k < ribs; k++) fixtureBox(edge, "paint", u - w / 2 + (w * (k + 0.5)) / ribs, b + h / 2, front - 0.02, w / ribs - 0.014, h - 0.03, 0.026, shade);
    for (const [x, y, sx, sy] of [[-w * 0.17, h * 0.88, w * 0.32, 0.018], [-w * 0.335, h * 0.44, 0.016, h * 0.88], [-w * 0.01, h * 0.44, 0.016, h * 0.88]]) fixtureBox(edge, "iron", u - x, b + y, front - 0.004, sx, sy, 0.008, 0x3f3f33);
    fixtureBox(edge, "iron", u + w * 0.05, b + 1.02, front + 0.015, 0.13, 0.035, 0.03, 0x22221f);
  }, null], band);
}

/** Window of upright panes in one frame, clear or with its blind down (the shade of the panes says which); `parted`: one piece of glass per leaf, too narrow for a curtain. */
export function paneWindow(edge, u, y, w, h, { columns = 3, frame, pane, sill = null, bar = 0.07, parted = false }) {
  const front = 0.1, wide = (w - bar) / columns;
  setWindow(edge, u, y, w, h, 0, front, [() => {
    if (parted) for (let k = 0; k < columns; k++) fixtureBox(edge, "glass", u - (w - bar) / 2 + wide * (k + 0.5), y, front - 0.075, wide, h, 0.03, pane);
    else fixtureBox(edge, "glass", u, y, front - 0.075, w, h, 0.03, pane);
    for (let k = 0; k <= columns; k++) fixtureBox(edge, "timber", u - (w - bar) / 2 + wide * k, y, front - 0.03, bar, h, 0.06, frame);
    for (const s of [-1, 1]) fixtureBox(edge, "timber", u, y + (s * (h - bar)) / 2, front - 0.028, w, bar, 0.06, frame);
  }, sill]);
}

/**
 * `shutters`: true for a leaf on each side, "left" or "right" for both leaves folded on that side, next to another window.
 * `band`: { side, shade } of a painted surround, level with the wall, which is cut round it (windowRecess.js).
 */
export function windowFrame(edge, w, y, ww, hh, wood, shutters = false, band = null) {
  setWindow(edge, w, y, ww, hh, 0.075, 0.13, [
    () => {
      frameRing(edge, w, y, ww, hh, 0.075, 0.13, wood);
      fixtureBox(edge, "glass", w, y, 0.03, ww, hh, 0.034, 0x343e48);
      fixtureBox(edge, "timber", w, y, 0.052, 0.047, hh, 0.04, wood);
      fixtureBox(edge, "timber", w, y, 0.054, ww, 0.046, 0.04, wood);
    },
    0xaaa094,
    shutters && (() => {
      // Each leaf is half the window with its frame: closed, the two cover it. They stop over the sill.
      const leaf = ww / 2 + 0.075, off = ww / 2 + 0.095 + leaf / 2;
      const folded = shutters === "left" ? -1 : shutters === "right" ? 1 : 0;
      for (const side of folded ? [folded] : [-1, 1]) {
        fixtureBox(edge, "timber", w + side * off, y + 0.03, 0.067, leaf, hh + 0.09, folded ? 0.12 : 0.082, wood);
        for (const t of [-0.34, 0.31]) {
          fixtureBox(edge, "timber", w + side * off, y + hh * t, 0.13, leaf - 0.04, 0.053, 0.026, wood);
        }
      }
    }),
  ], band);
}

export function balcony(edge, w, y, span, shade) {
  fixtureBox(edge, "timber", w, y - 0.03, 0.54, span, 0.17, 1.12, shade);
  fixtureBox(edge, "timber", w, y + 0.87, 1.04, span, 0.075, 0.095, shade);
  fixtureBox(edge, "timber", w, y + 0.16, 1.04, span, 0.08, 0.075, shade);
  const rails = Math.max(3, Math.floor(span / 0.22));
  for (let i = 0; i <= rails; i++) {
    fixtureBox(edge, "timber", w - span / 2 + (span * i) / rails, y + 0.46, 1.04, 0.06, 0.82, 0.069, shade);
  }
  for (const s of [-1, 1]) {
    fixtureBox(edge, "timber", w + s * span * 0.49, y + 0.87, 0.55, 0.078, 0.086, 1.1, shade);
    beam("timber", edge.at(w + s * span * 0.36, y - 0.5, 0.07), edge.at(w + s * span * 0.36, y - 0.1, 0.92), 0.12, shade);
  }
}

/**
 * Roof of two slopes fitted on the LiDAR. `overhang`: one value, or { left, right, back, front }. `hip`: { from, slope }, the
 * front of the ridge cut by a third slope that starts `from` metres along the depth.
 */
export function roofProfileShape(prof, overhang = 0.4, hip = null) {
  const over = typeof overhang === "number" ? { left: overhang, right: overhang, back: overhang, front: overhang } : overhang;
  const [x, z] = prof.origin;
  const [ax, az] = prof.across;
  const [bx, bz] = prof.depth;
  const [ridge, uRidge, a, b, tilt] = prof.plane;
  const [[u0, v0], [u1, v1]] = prof.bounds;
  const bBox = [u0 - 0.16, v0 - 0.18, u1 + 0.17, v1 + 0.17];
  const drop = (v) => (hip && v > hip.from ? hip.slope * (v - hip.from) : 0);
  const h = (u, v) => ridge - Math.max(a * Math.max(0, uRidge - u), b * Math.max(0, u - uRidge), drop(v)) + tilt * v;
  const point = (u, v, y = h(u, v)) => [x + ax * u + bx * v, y, z + az * u + bz * v];
  /** Crest of the gable at the depth v: the ridge, or the two ends of the hip. */
  const crest = (v) => (drop(v) > 0.02 ? [uRidge - drop(v) / a, uRidge + drop(v) / b] : [uRidge]);
  const ring = [];
  const lower = bBox[1] + over.back;
  const upper = bBox[3] - over.front;
  const left = bBox[0] + over.left;
  const right = bBox[2] - over.right;
  for (const [u, v] of [
    [left, lower],
    [uRidge, lower],
    [right, lower],
    [right, upper],
    ...crest(upper).reverse().map((c) => [c, upper]),
    [left, upper],
  ]) {
    const [pa, pb, pc] = point(u, v, h(u, v) - 0.124);
    ring.push([pa, pc, pb]);
  }
  return { box: bBox, h, point, ring, ridgeU: uRidge, crest, hip };
}

export function addProfileRoof(prof, mat, shade, { soffit = 0x86634a, lining = "timber", sheets = null } = {}) {
  const { batches } = assertBound();
  const {
    point,
    h,
    box: [u0, v0, u1, v1],
    ridgeU,
    hip,
  } = prof;
  const front = prof.crest(v1), from = hip && front.length > 1 ? hip.from : v1;
  const slopes = [
    [[u0, v0], [ridgeU, v0], [ridgeU, from], [front[0], v1], [u0, v1]],
    [[ridgeU, v0], [u1, v0], [u1, v1], [front.at(-1), v1], [ridgeU, from]],
  ];
  if (from < v1) slopes.push([[ridgeU, from], [front[1], v1], [front[0], v1]]);
  slopes.forEach((outline, k) => {
    // The ribs run down each slope.
    const uv = ([u, v]) => (k === 2 ? [u * 0.37, v * 0.35] : [v * 0.37, u * 0.35]);
    for (let i = 1; i < outline.length - 1; i++) {
      const corners = [outline[0], outline[i], outline[i + 1]];
      if (Math.abs((corners[1][0] - corners[0][0]) * (corners[2][1] - corners[0][1]) - (corners[2][0] - corners[0][0]) * (corners[1][1] - corners[0][1])) < 1e-4) continue;
      const top = corners.map(([u, v]) => point(u, v)), under = top.map(([x, y, z]) => [x, y - 0.1, z]);
      if (sheets && (mat === "zinc" || mat === "rustedZinc")) sheets.push({ face: top, tint: color(shade), uv: corners.map(uv), rusty: mat === "rustedZinc" });
      else topTri(batches[mat], ...top, shade, corners.map(uv));
      bottomTri(batches[lining], ...under, new T.Color(soffit), corners.map(uv));
    }
  });
  for (const v of [v0, v1]) {
    const line = [u0, ...prof.crest(v), u1];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      beam("zinc", point(a, v, h(a, v) - 0.048), point(b, v, h(b, v) - 0.048), 0.103, 0x929a99);
      beam("timber", point(a, v, h(a, v) - 0.154), point(b, v, h(b, v) - 0.154), 0.108, 0x876b54);
    }
  }
  for (const u of [u0, u1]) beam("zinc", point(u, v0, h(u, v0) - 0.068), point(u, v1, h(u, v1) - 0.068), 0.07, 0x979e9c, true);
  beam("zinc", point(ridgeU, v0, h(ridgeU, v0) + 0.018), point(ridgeU, from, h(ridgeU, from) + 0.018), 0.09, 0x9da3a1, true);
  if (from < v1) for (const u of front) beam("zinc", point(ridgeU, from, h(ridgeU, from) + 0.012), point(u, v1, h(u, v1) + 0.012), 0.07, 0x9da3a1, true);
}

export function mergedEdges(edges) {
  const result = [];
  const direction = (e) => (e.normal[0] * e.along[1] - e.normal[1] * e.along[0] > 0 ? 1 : -1);
  const join = (a, b) =>
    Math.hypot(a.b[0] - b.a[0], a.b[1] - b.a[1]) < 0.025 && a.along[0] * b.along[0] + a.along[1] * b.along[1] > 0.9985;
  for (const edge of edges) {
    const previous = result.at(-1);
    if (previous && join(previous, edge)) result[result.length - 1] = edgeBetween(previous.a, edge.b, direction(previous));
    else result.push(edge);
  }
  if (result.length > 1 && join(result.at(-1), result[0])) {
    result[0] = edgeBetween(result.at(-1).a, result[0].b, direction(result[0]));
    result.pop();
  }
  return result;
}

export function faceToward(site, direction) {
  return mergedEdges(site.edges)
    .filter((e) => e.len > 1)
    .sort((a, b) => {
      const score = (e) => e.normal[0] * direction[0] + e.normal[1] * direction[1] + Math.min(7, e.len) * 0.017;
      return score(b) - score(a);
    })[0];
}

export function rectEdge(x, z, width, yaw) {
  const tangent = [Math.cos(yaw), -Math.sin(yaw)];
  return segment([x - (tangent[0] * width) / 2, z - (tangent[1] * width) / 2, 0], [x + (tangent[0] * width) / 2, z + (tangent[1] * width) / 2, 0], -1);
}

export function archFace(e, w, y, ww, hh, inside, surround, depth = 0.19, surroundMat = "stone") {
  const { batches } = assertBound();
  const radius = ww / 2;
  const spring = y + hh - radius;
  const mat = inside === "darkPaint" ? "paint" : inside;
  const inset = color(inside === "glass" ? 0x23272a : inside === "darkPaint" ? 0x1c1e20 : inside === "paint" ? surround : 0x685340);
  facadePanel(e, mat, w - radius, w + radius, y, y, spring, spring, inset, depth);
  for (let i = 0; i < 18; i++) {
    const t0 = (i * Math.PI) / 18;
    const t1 = ((i + 1) * Math.PI) / 18;
    const p = (r, t, d = depth) => e.at(w + r * Math.cos(t), spring + r * Math.sin(t), d);
    const a = p(radius, t0, depth);
    const b = p(radius, t1, depth);
    const c = e.at(w, spring, depth);
    const shade = inset;
    const uv = [
      [0, 0],
      [1, 0],
      [0.5, 1],
    ];
    const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
    if (flip) batches[mat].tri(a, c, b, shade, [uv[0], uv[2], uv[1]]);
    else batches[mat].tri(a, b, c, shade, uv);
    // The voussoirs are as thick as the jambs: front, underside and top.
    const sh = color(surround).multiplyScalar(0.87 + noise(i) * 0.26);
    const outer = radius + 0.148, face = depth + 0.05, back = depth - 0.13;
    for (const [r0, d0, r1, d1] of [[radius, face, outer, face], [radius, depth, radius, face], [outer, face, outer, back]]) {
      const ring = [p(r0, t0, d0), p(r1, t0, d1), p(r1, t1, d1), p(r0, t1, d0)];
      batches[surroundMat].quad(...(flip ? ring.reverse() : ring), sh);
    }
  }
  for (const side of [-1, 1]) {
    fixtureBox(e, surroundMat, w + side * (radius + 0.073), mix(y, spring, 0.5), depth - 0.04, 0.15, spring - y, 0.18, surround);
  }
}

export function profile(x, y, z, levels, rotation, material, shade, sides = 32) {
  const points = levels.map(([r, h]) => new T.Vector2(r, h));
  const geometry = new T.LatheGeometry(points, sides);
  object(geometry, material, x, y, z, 1, 1, 1, rotation, shade);
  geometry.dispose();
}

export function roofSurface(points, height, material, shade, downward = false) {
  const { batches } = assertBound();
  const indices = T.ShapeUtils.triangulateShape(
    points.map((p) => new T.Vector2(...p)),
    []
  );
  const at = ([x, z]) => [x, height(x, z), z];
  const uv = ([x, z]) => [x * 0.37, z * 0.33];
  const emit = downward ? bottomTri : topTri;
  for (const [i, j, k] of indices) {
    emit(batches[material], at(points[i]), at(points[j]), at(points[k]), shade, [uv(points[i]), uv(points[j]), uv(points[k])]);
  }
}

export function surveyWalls(points, height, mat, shade, base, skip = []) {
  const { ground } = assertBound();
  const o = Math.sign(signedArea(points));
  const edges = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const e = segment(a, b, o);
    const low = base === undefined ? Math.min(ground(...a), ground(...b)) - 0.16 : base;
    if (!skip.includes(i)) fitWallTop(e, mat, height, shade, low);
    edges.push(e);
  }
  return edges;
}

export function fitWallTop(edge, mat, height, shade, base, offset = 0) {
  const n = Math.max(1, Math.ceil(edge.len / 0.67));
  for (let j = 0; j < n; j++) {
    const a = (edge.len * j) / n;
    const b = (edge.len * (j + 1)) / n;
    const p = edge.at(a, 0);
    const q = edge.at(b, 0);
    facadePanel(edge, mat, a, b, base, base, height(p[0], p[2]), height(q[0], q[2]), shade, offset);
  }
}

export function gutterEdge(a, b, height, shade = 0x858d8b) {
  const top = ([x, z]) => [x, height(x, z) - 0.059, z];
  beam("zinc", top(a), top(b), 0.113, shade, false, 0.091);
}

export function polygonSurface(points, batch, shade, height, downward = false) {
  const contour = points.map(([x, z]) => new T.Vector2(x, z));
  const indices = T.ShapeUtils.triangulateShape(contour, []);
  const verts = points.map(([x, z]) => [x, height(x, z), z]);
  const emit = downward ? bottomTri : topTri;
  for (const [a, b, c] of indices) {
    emit(batch, verts[a], verts[b], verts[c], shade, [
      points[a].map((k) => k * 0.38),
      points[b].map((k) => k * 0.38),
      points[c].map((k) => k * 0.38),
    ]);
  }
}

/** Part of an outline between two lines across one axis (0: x, 1: z). */
function slice(points, axis, from, to) {
  for (const [limit, sign] of [[from, 1], [to, -1]]) {
    const kept = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      const a = (p[axis] - limit) * sign;
      const b = (q[axis] - limit) * sign;
      if (a >= 0) kept.push(p);
      if (a >= 0 !== b >= 0) {
        const cut = [mix(p[0], q[0], a / (a - b)), mix(p[1], q[1], a / (a - b))];
        cut[axis] = limit;
        kept.push(cut);
      }
    });
    points = kept;
  }
  return points;
}

/**
 * Surface laid on the ground inside an outline. It is cut by a square lattice, `maxSpan` from corner to corner: thin
 * triangles across the whole outline would turn each millimetre of relief into a ridge.
 */
export function groundPolygon(points, batch, shade, offset, maxSpan = 0.48) {
  const { ground } = assertBound();
  const step = maxSpan * Math.SQRT1_2;
  const lifted = ([x, z]) => [x, ground(x, z) + offset, z];
  const uv = (p) => [p[0] * 0.68, p[1] * 0.68];
  const cells = (outline, axis) => {
    const along = outline.map((p) => p[axis]);
    const parts = [];
    for (let k = Math.floor(Math.min(...along) / step); k * step < Math.max(...along); k++) parts.push(slice(outline, axis, k * step, (k + 1) * step));
    return parts.filter((part) => part.length > 2);
  };
  for (const row of cells(points, 1)) {
    for (const cell of cells(row, 0)) {
      const faces = T.ShapeUtils.triangulateShape(cell.map(([x, z]) => new T.Vector2(x, z)), []);
      for (const [a, b, c] of faces.map((face) => face.map((i) => cell[i]))) {
        if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-6) continue;
        topTri(batch, lifted(a), lifted(b), lifted(c), shade, [uv(a), uv(b), uv(c)]);
      }
    }
  }
}

export function benchAt(x, z, yaw, y) {
  box("timber", x, y + 0.48, z, 1.45, 0.1, 0.46, yaw, 0x88613f);
  const edge = rectEdge(x, z, 1.45, yaw);
  for (const d of [-0.55, 0.55]) {
    fixtureBox(edge, "iron", 0.725 + d, y + 0.24, 0, 0.105, 0.49, 0.36, 0x49483e);
    fixtureBox(edge, "iron", 0.725 + d, y + 0.66, -0.19, 0.077, 0.47, 0.08, 0x49483e);
  }
  fixtureBox(edge, "timber", 0.725, y + 0.79, -0.19, 1.45, 0.18, 0.075, 0x95714a);
}

/**
 * A shape sawn out of a unit board: its texture runs from 0 to 1 over the whole board, as on a box. Those of
 * ExtrudeGeometry are the coordinates of the shape: only the quarter above zero was read as a board (materials.js).
 */
export function sawnBoard(shape, curveSegments = 1) {
  const board = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments });
  board.translate(0, 0, -0.5);
  const { position, normal, uv } = board.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) + 0.5, y = position.getY(i) + 0.5, z = position.getZ(i) + 0.5;
    if (Math.abs(normal.getZ(i)) > 0.5) uv.setXY(i, x, y);
    else if (Math.abs(normal.getX(i)) > 0.5) uv.setXY(i, z, y);
    else uv.setXY(i, x, z);
  }
  return board;
}

export function piercedBaluster() {
  const panel = new T.Shape();
  panel.moveTo(-0.48, -0.5);
  panel.lineTo(0.48, -0.5);
  panel.lineTo(0.48, 0.5);
  panel.lineTo(-0.48, 0.5);
  panel.closePath();
  for (const y of [-0.2, 0.2]) {
    const hole = new T.Path();
    hole.moveTo(0, y - 0.145);
    hole.bezierCurveTo(-0.52, y + 0.065, -0.38, y + 0.224, 0, y + 0.1);
    hole.bezierCurveTo(0.38, y + 0.224, 0.52, y + 0.065, 0, y - 0.145);
    hole.closePath();
    panel.holes.push(hole);
  }
  return sawnBoard(panel, 3);
}

// Savoyard "balustre chantourne": a flat board sawn to a double-bellied outline, so that the gaps
// between neighbouring boards draw the classic pattern (houses 69 and 68, Street View avnBmJ / g8488f).
/** Concrete head of a masonry chimney stack: collar, four short legs and the slab over the smoke gap. */
export function chimneyHead(x, y, z, width, yaw, shade) {
  const tone = color(shade);
  box("plaster", x, y - 0.3, z, width + 0.1, 0.07, width + 0.1, yaw, tone);
  box("paint", x, y - 0.16, z, width * 0.66, 0.2, width * 0.66, yaw, 0x2b2927);
  const c = Math.cos(yaw), s = Math.sin(yaw), r = width / 2 - 0.05;
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box("plaster", x + (i * c + j * s) * r, y - 0.16, z + (j * c - i * s) * r, 0.1, 0.22, 0.1, yaw, tone);
  box("plaster", x, y - 0.02, z, width + 0.16, 0.07, width + 0.16, yaw, tone);
  box("plaster", x, y + 0.045, z, width - 0.06, 0.06, width - 0.06, yaw, tone);
}

export function shapedBaluster() {
  const s = new T.Shape();
  s.moveTo(-0.3, -0.5);
  s.lineTo(0.3, -0.5);
  s.bezierCurveTo(0.3, -0.4, 0.52, -0.36, 0.5, -0.2);
  s.bezierCurveTo(0.48, -0.06, 0.16, -0.1, 0.16, 0);
  s.bezierCurveTo(0.16, 0.1, 0.5, 0.06, 0.5, 0.22);
  s.bezierCurveTo(0.52, 0.38, 0.3, 0.4, 0.3, 0.5);
  s.lineTo(-0.3, 0.5);
  s.bezierCurveTo(-0.3, 0.4, -0.52, 0.38, -0.5, 0.22);
  s.bezierCurveTo(-0.5, 0.06, -0.16, 0.1, -0.16, 0);
  s.bezierCurveTo(-0.16, -0.1, -0.48, -0.06, -0.5, -0.2);
  s.bezierCurveTo(-0.52, -0.36, -0.3, -0.4, -0.3, -0.5);
  return sawnBoard(s, 4);
}

export function fittedBalcony(edge, center, y, span, depth, shade, carved = null, openLeft = false, rails = "timber", struts = true) {
  fixtureBox(edge, "timber", center, y - 0.075, depth * 0.49, span, 0.156, depth, shade);
  const railing = depth - 0.06;
  for (const h of [0.14, 0.87]) fixtureBox(edge, rails, center, y + h, railing, span, 0.083, 0.084, shade);
  const count = Math.max(3, Math.round(span / (carved ? 0.215 : 0.174)));
  for (let i = 0; i < count; i++) {
    const p = center - span / 2 + (span * (i + 0.5)) / count;
    if (carved) {
      const [x, , z] = edge.at(p, 0, railing);
      object(carved, "timber", x, y + 0.49, z, (span / count) * 0.97, 0.637, 0.065, edge.yaw, shade);
    } else {
      fixtureBox(edge, rails, p, y + 0.49, railing, 0.071, 0.68, 0.059, shade);
    }
  }
  for (const q of [-0.49, 0.49]) {
    fixtureBox(edge, rails, center + q * span, y + 0.45, railing, 0.112, 0.93, 0.11, shade);
    if (openLeft && q < 0) continue;
    fixtureBox(edge, rails, center + q * span, y + 0.86, depth * 0.47, 0.09, 0.084, depth * 0.95, shade);
    for (let i = 1; i < 5; i++) fixtureBox(edge, rails, center + q * span, y + 0.47, (depth * i) / 5, 0.06, 0.7, 0.075, shade);
  }
  for (let i = 0; struts && i < Math.floor(span / 1.48); i++) {
    const u = center - span * 0.45 + (span * i) / Math.floor(span / 1.48);
    beam("timber", edge.at(u, y - 0.58, 0.1), edge.at(u, y - 0.13, depth * 0.77), 0.094, shade);
  }
}

export function openGlazing(e, w, y, ww, hh, shade, door = false) {
  setWindow(e, w, y, ww, hh, 0.063, 0.15, [
    () => {
      frameRing(e, w, y, ww, hh, 0.063, 0.15, shade);
      fixtureBox(e, "glass", w, y, 0.045, ww, hh, 0.046, door ? 0x5f676b : 0x768c92);
      fixtureBox(e, "timber", w, y, 0.074, 0.061, hh, 0.05, shade);
    },
    door ? null : 0xbeb3a0,
  ]);
}
