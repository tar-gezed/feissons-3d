// House 103 of bare grey blocks: low gable towards the road before the higher one, dark tiles over orange carpentry, sheets on brackets between
// the floors, terrace on both garages, firewood under sheets, old wall under slates beside the yard. Frame and roofs from the IGN LiDAR, openings
// from Street View (October 2024) set on them: (-153.3, 199.8), (-157.6, 189.1), (-170.4, 160.5) below, (-138.9, 157.3) and (-130.6, 163.7) above.
import { color, mix } from "../../core/utils.js";
import { BLOCK_YARD, SLATE_WALL, TERRACE, blockAt } from "../../world/blockHouse.js";
import { ground } from "../../world/grids.js";
import { metalRail } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, fixtureBox, paneWindow, plank, segment, setDoor } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { slab } from "./boardedValley.js";
import { pipe, scalloped } from "./heartChalet.js";

const BLOCK = 0xadb2af, CONCRETE = 0xb3b1a9, WOOD = color(0xe0874f).multiplyScalar(1.3), BEAM = color(0xe08a58).multiplyScalar(1.45), GLASS = 0x5b666e;
/** Walls: left, right, road front of the low part, of the high part, back. */
const L = 1.55, R = 12.6, F = 1.57, H = 5.5, B = 10.05;
const RIDGE = 7.02;
/** Outlines of both roofs. */
const LOW = { left: 0.2, right: 14.04, near: 0, far: H - 0.02 }, HIGH = { left: 0.3, right: 14, near: 4.14, far: 11.76 };
const lowRoof = (u) => Math.min(0.4357 * u + 0.905, 6.985 - 0.4304 * u), highRoof = (u) => Math.min(0.4355 * u + 3.456, 9.582 - 0.4371 * u);
const under = (roof) => (u) => roof(u) - 0.1;
/** Frame of the kit: its second axis runs from the back to the road. */
const kit = houseKit((u, v) => blockAt(u, -v));
const point = (u, v, y) => { const [x, z] = blockAt(u, v); return [x, y, z]; };

/** Opening `a`..`b`, `low`..`high`, in its lining of orange boards; `columns`: panes side by side. */
function framed(e, a, b, low, high, columns) {
  const t = 0.075, u = (a + b) / 2, wide = b - a, tall = high - low;
  paneWindow(e, u, (low + high) / 2, wide - 2 * t, tall - 2 * t, { columns, frame: 0xc58a5c, pane: GLASS });
  for (const s of [-1, 1]) fixtureBox(e, "timber", u + (s * (wide - t)) / 2, (low + high) / 2, 0.05, t, tall, 0.17, WOOD);
  for (const y of [low + t / 2, high - t / 2]) fixtureBox(e, "timber", u, y, 0.05, wide - 2 * t, t, 0.17, WOOD);
}

/** White up-and-over door of ribbed sheet; both garages have the same. */
function garage(e, u) {
  const wide = 2.42, foot = BLOCK_YARD + 0.03, top = -3.95, n = 18;
  fixtureBox(e, "paint", u, (foot + top) / 2, 0.02, wide, top - foot, 0.04, 0xd9d6cc);
  for (let k = 0; k < n; k++) fixtureBox(e, "paint", u - wide / 2 + (wide * (k + 0.5)) / n, (foot + top) / 2, 0.047, wide / n - 0.03, top - foot - 0.1, 0.014, 0xe6e3da);
  for (const s of [-1, 1]) fixtureBox(e, "paint", u + s * (wide / 2 + 0.03), (foot + top) / 2, 0.035, 0.06, top - foot, 0.07, 0xc9c6bc);
  fixtureBox(e, "paint", u, top + 0.03, 0.035, wide + 0.12, 0.06, 0.07, 0xc9c6bc);
  fixtureBox(e, "iron", u, foot + 0.95, 0.065, 0.12, 0.035, 0.03, 0x55585a);
}

/** Rail of pale upright laths before a window door. */
function laths(e, a, b, d) {
  const high = 0.9, n = Math.round((b - a) / 0.135);
  for (const y of [0.12, 0.78]) fixtureBox(e, "timber", (a + b) / 2, TERRACE + y, d - 0.035, b - a, 0.09, 0.035, 0xc2ab8e);
  for (let k = 0; k <= n; k++) fixtureBox(e, "timber", mix(a + 0.045, b - 0.045, k / n), TERRACE + 0.04 + high / 2, d, 0.085, high - 0.05 * ((k * 5) % 3), 0.024, color(0xd8c4a6).multiplyScalar(0.88 + 0.06 * ((k * 3) % 5)));
}

function lowPart() {
  const roof = under(lowRoof), x = (u) => u - L, bands = [[-0.4, "plaster", CONCRETE], [99, "block", BLOCK]], foot = { foot: BLOCK_YARD - 0.3 };
  const road = kit.wall([L, -F], [R, -F], -1, roof, all([TERRACE, "plaster", CONCRETE], [99, "block", BLOCK]), { ...foot, ridge: RIDGE });
  framed(road, x(4.6), x(5.95), 0.18, 1.85, 2);
  framed(road, x(7.95), x(9.5), 0.18, 1.88, 2);
  framed(road, x(3.3), x(5.3), TERRACE + 0.03, -0.98, 3);
  framed(road, x(8.85), x(10.8), TERRACE + 0.03, -0.98, 3);
  garage(road, x(10.62));
  // Pale sheets on eight brackets over the terrace.
  fixtureBox(road, "paint", x(7.05), -0.32, 0.6, 11.8, 0.035, 1.2, 0xdcd8ca);
  for (const u of [2.0, 3.5, 5.05, 6.5, 7.5, 9.25, 10.7, 12.2]) fixtureBox(road, "timber", x(u), -0.45, 0.54, 0.13, 0.21, 1.08, BEAM);
  const west = kit.wall([L, -H], [L, -F], -1, roof, all(...bands), foot), w = (v) => H - v;
  framed(west, w(4.05), w(2.7), -2.12, -0.9, 2);
  garage(west, w(3.2));
  const east = kit.wall([R, -H], [R, -F], 1, roof, all(...bands), { foot: (_u, v) => ground(...blockAt(R + 0.2, -v)) - 0.4 });
  framed(east, w(4.25), w(2.65), -2.2, -1.02, 2);
  return { road, west, east, x, w };
}

/** Terrace: concrete slab over the road front, round both corners, with its rails and the firewood under it. */
function terrace({ road, west, east, x, w }) {
  const thick = 0.16, out = F - 0.08;
  slab(road, x(0), x(13.75), out, TERRACE, thick);
  slab(west, 0, west.len, L, TERRACE, thick);
  slab(east, w(3.6), east.len, 13.75 - R, TERRACE, thick);
  laths(road, x(3.2), x(5.45), out - 0.08);
  laths(road, x(8.75), x(12.1), out - 0.08);
  metalRail(west, 0.05, west.len + out - 0.05, TERRACE, L - 0.08, 0x6d6a64);
  // Split logs under the right end, seen from both sides.
  const e = kit.side([12.12, -0.3], [13.6, -0.3], -1), side = kit.side([13.6, -3.1], [13.6, -0.3], 1), foot = () => BLOCK_YARD - 0.02, top = () => TERRACE - thick - 0.03;
  logPile(e, 0, e.len, foot, top, 0, 1031, 0xb39a80, 0.6);
  logPile(side, 0, side.len, foot, top, 0, 1033, 0xb39a80, 0.6);
  // Long pile before the terrace, under blue-grey sheets held by a slope to the yard.
  const pile = kit.side([0.8, 0.62], [7.75, 0.62], -1), back = kit.side([7.75, -0.12], [0.8, -0.12], -1), high = (u) => -3.68 + 0.05 * Math.sin(u * 1.9);
  logPile(pile, 0, pile.len, foot, high, 0, 1035, 0xb08a68, 0.74);
  for (const [a, b, turn] of [[[0.8, -0.12], [0.8, 0.62], -1], [[7.75, -0.12], [7.75, 0.62], 1]]) logPile(kit.side(a, b, turn), 0, 0.74, foot, () => -3.7, 0, 1037 + turn, 0xb08a68, 0.4);
  logPile(back, 0, back.len, foot, high, 0, 1039, 0xa8957c, 0.4);
  const cover = (px, pz) => -3.5 + 0.1 * (0.7498 * (px + 155.2) - 0.6616 * (pz - 170.2) + 0.85);
  const rect = (a, b) => [[a, -0.85], [b, -0.85], [b, 0.02], [a, 0.02]].map(([u, v]) => blockAt(u, v));
  roofing([[rect(0.55, 4.4), cover, "zinc", 0xa9bcc4], [rect(4.4, 8), cover, "zinc", 0x9db2bc]], ([px, , pz]) => [(0.6616 * px + 0.7498 * pz) / 1.6, (0.7498 * px - 0.6616 * pz) / 1.6], { fascia: 0x8f9ba0, timber: 0x7f6656, overhang: false });
}

function highPart() {
  const roof = under(highRoof), low = under(lowRoof), x = (u) => u - L, w = (v) => B - v, bands = all([2.05, "plaster", CONCRETE], [99, "block", BLOCK]);
  const road = kit.wall([L, -H], [R, -H], -1, roof, all([99, "block", BLOCK]), { foot: (u) => low(u) - 0.06, ridge: RIDGE });
  framed(road, x(3.7), x(4.9), 3.28, 4.5, 2);
  const soil = (u) => ({ foot: (_u, v) => ground(...blockAt(u, -v)) - 0.4 });
  const west = kit.wall([L, -B], [L, -H], -1, roof, bands, soil(L - 0.2)), east = kit.wall([R, -B], [R, -H], 1, roof, bands, soil(R + 0.2));
  framed(west, w(7.55), w(6.2), 0.62, 1.92, 2);
  framed(east, w(8.0), w(6.35), 0.48, 1.75, 2);
  framed(east, w(8.0), w(6.4), -2.15, -1.0, 2);
  // Landing of concrete on the bank at the far corner.
  slab(east, -0.75, w(8.25), 1.55, -0.42, 0.26);
  const north = kit.wall([L, -B], [R, -B], 1, roof, all([1.25, "plaster", CONCRETE], [99, "block", BLOCK]), { foot: (u) => ground(...blockAt(u, B + 0.2)) - 0.4, ridge: RIDGE });
  framed(north, x(9.2), x(10.42), 2.78, 4.12, 2);
  // Loft door, and the footbridge of boards that leads to it from the bank.
  const sill = 2.05, a = 6.54, b = 7.5;
  setDoor(north, x((a + b) / 2), sill, 0.76, 2.1, color(0xf4f0e6).multiplyScalar(1.6));
  for (const u of [a + 0.03, b - 0.03]) fixtureBox(north, "timber", x(u), sill + 1.08, 0.05, 0.09, 2.2, 0.16, 0x8a5a40);
  fixtureBox(north, "timber", x((a + b) / 2), sill + 2.16, 0.05, b - a, 0.11, 0.16, 0x8a5a40);
  const far = 14.3, land = ground(...blockAt(7.02, far)) + 0.06, level = (v) => mix(sill - 0.02, land, (v - B) / (far - B)), n = 27;
  for (const u of [6.62, 7.42]) beam("timber", point(u, B - 0.05, level(B) - 0.13), point(u, far, land - 0.13), 0.075, 0x8b7a68, true);
  for (let k = 0; k < n; k++) {
    const v = mix(B + 0.09, far, k / (n - 1)), y = level(v) - 0.028, skew = 0.03 * Math.sin(k * 2.7);
    plank("timber", point(6.48 + skew, v, y), point(7.56 + skew, v, y), 0.145, 0.04, color(0xa89682).multiplyScalar(0.86 + 0.06 * ((k * 3) % 5)));
  }
  for (const u of [6.5, 7.54]) {
    const posts = [B + 0.25, 11.6, 12.9, far - 0.15];
    for (const v of posts) beam("timber", point(u, v, Math.max(level(v) - 0.2, ground(...blockAt(u, v)) - 0.3)), point(u, v, level(v) + 0.98), 0.04, 0x9c8a76, true);
    for (const h of [0.5, 0.95]) beam("timber", point(u, posts[0] - 0.1, level(posts[0]) + h), point(u, far, level(far) + h), 0.033, 0xa8957f, true);
  }
}

function roofs() {
  const rect = (a, b, near, far) => [[a, near], [b, near], [b, far], [a, far]].map(([u, v]) => blockAt(u, v)), along = (x, z) => 0.6616 * (x + 155.2) + 0.7498 * (z - 170.2), across = (x, z) => 0.7498 * (x + 155.2) - 0.6616 * (z - 170.2);
  const tiles = ([x, , z]) => [across(x, z) / 1.6, along(x, z) / 1.6], wood = { fascia: 0x6d5a4e, timber: 0xc9875c };
  for (const [box, roof, joined] of [[LOW, lowRoof, true], [HIGH, highRoof, false]]) {
    const height = (x, z) => roof(along(x, z));
    roofing([[rect(box.left, RIDGE, box.near, box.far), height, "tiles", 0x6e747a], [rect(RIDGE, box.right, box.near, box.far), height, "tiles", 0x767d84]], tiles, { ...wood, skip: ([x0, , z0], [x1, , z1]) => joined && across((x0 + x1) / 2, (z0 + z1) / 2) > box.far - 0.2 });
    snowStops((v, u, y) => point(u, v, y), (u) => roof(u), RIDGE, [box.near + 0.3, joined ? HIGH.near - 0.1 : box.far - 0.3], [1.5, 3.4, 10.7, 12.6]);
    // Scalloped boards under the verges and the eaves.
    const edge = (from, to, shade) => scalloped((s) => { const u = mix(from[0], to[0], s); return point(u, mix(from[1], to[1], s), roof(u) - 0.02); }, shade), ends = joined ? [box.near + 0.04] : [box.near + 0.04, box.far - 0.04];
    for (const v of ends) for (const [a, b] of [[box.left + 0.02, RIDGE], [RIDGE, box.right - 0.02]]) edge([a, v], [b, v], 0xa58a78);
    for (const u of [box.left + 0.06, box.right - 0.06]) edge([u, box.near + 0.04], [u, joined ? HIGH.near : box.far - 0.04], 0x8d6a56);
    // Purlins out to the verges, rafters between them.
    const runs = joined ? [[box.near, F]] : [[box.near, H], [box.far, B]];
    for (const [out, wall] of runs) {
      const s = Math.sign(wall - out);
      for (const u of [1.75, 3.5, 5.2, RIDGE, 8.85, 10.6, 12.35]) beam("timber", point(u, wall + s * 0.1, roof(u) - 0.37), point(u, out + s * 0.14, roof(u) - 0.37), 0.16, BEAM, false, 0.25);
      for (let v = out + s * 0.42; (wall - v) * s > 0.15; v += s * 0.5) for (const [a, b] of [[box.left + 0.12, RIDGE], [RIDGE, box.right - 0.12]]) beam("timber", point(a, v, roof(a) - 0.17), point(b, v, roof(b) - 0.17), 0.075, color(0xe39a6c).multiplyScalar(1.6), false, 0.1);
    }
  }
  for (const u of [2.25, 12.1]) roofStack(blockAt(u, 6.3), highRoof(u) - 0.4, 6, 0.46, -0.848, 0xdcc9a0);
  // Rain pipes, from the gutter to the corner.
  for (const [u, v, y, wall, foot] of [[LOW.left - 0.02, 1.1, 0.88, L - 0.07, TERRACE], [LOW.right + 0.02, 1.1, 0.82, R + 0.07, TERRACE], [HIGH.left - 0.02, 5.1, 3.48, L - 0.07, null], [HIGH.right + 0.02, 5.1, 3.36, R + 0.07, null]]) {
    const s = Math.sign(wall - u), end = foot === null ? H + 0.14 : F + 0.14, low = foot ?? lowRoof(wall) + 0.05;
    pipe(point(u, v, y), point(u + s * 0.14, v, y - 0.12), point(wall, end, y - 0.95), point(wall, end, low));
  }
}

/** Old wall of rubble beside the yard: gable shape, slates laid on its slopes, a hole that holds firewood. */
function slateWall() {
  const topAt = (x) => { const [a, b, c] = SLATE_WALL; return x < b[0] ? mix(a[2], b[2], (x - a[0]) / (b[0] - a[0])) : mix(b[2], c[2], (x - b[0]) / (c[0] - b[0])); };
  rubbleWall(SLATE_WALL.map(([x, z]) => [x, z]), { width: 0.55, shade: 0xb5b0a3, cap: 0x5b6064, seed: 1041, topAt });
  for (let k = 1; k < SLATE_WALL.length; k++) {
    const [a, b] = [SLATE_WALL[k - 1], SLATE_WALL[k]], e = segment([a[0], a[1]], [b[0], b[1]], -1), n = Math.round(e.len / 0.42), wide = k === 1 ? 1.05 : 0.78;
    for (let i = 0; i < n; i++) {
      const u = (e.len * (i + 0.5)) / n, y = mix(a[2], b[2], u / e.len) + 0.075 + 0.012 * (i % 3), out = 0.03 * Math.sin(i * 2.9);
      plank("paint", e.at(u, y, wide / 2 + out), e.at(u, y, out - wide / 2), 0.5, 0.045, color(0x646a6e).multiplyScalar(0.85 + 0.08 * ((i * 5) % 4)));
    }
  }
}

export function addBlockHouse() {
  terrace(lowPart());
  highPart();
  roofs();
  slateWall();
}
