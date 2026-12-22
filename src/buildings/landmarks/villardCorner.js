// Corner of the car park at Le Villard: house 40 and the recess of its east front, cart shed 42 with its two bays, and
// the end of house 41 between them. Panoramas DcE6HI, Wg7TZo and iWeUCX (October 2024) matched together to 0.6 degrees.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, sheet } from "../facades/helpers.js";
import { beam, facadePanel, fixtureBox, object, openGlazing, panelDoor, segment, setDoor, shapedBaluster, sign, windowFrame } from "../primitives.js";

const RENDER = 0xd0c7ba, ROUGH = 0xc8beb0, CREAM = 0xcfc8b8, OAK = 0x8a5f48, SHUTTER = 0xa8754e, CEMENT = 0x9b968a, STONE = 0xa59a87;
const flat = (p) => [p[0], p[2]];

/** Guard along world points [x, floor, z]: square bars, or carved planks. */
export function guard(points, shade, { carved = false, spacing = 0.15, height = 1 } = {}) {
  const plank = carved ? shapedBaluster() : null;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], [dx, dy, dz] = a.map((v, k) => b[k] - v), long = Math.hypot(dx, dz), n = Math.round(long / spacing);
    const p = (t, h) => [a[0] + dx * t, a[1] + dy * t + h, a[2] + dz * t];
    beam("timber", p(0, height), p(1, height), 0.09, shade, false, 0.07);
    beam("timber", p(0, 0.13), p(1, 0.13), 0.06, shade, false, 0.06);
    for (let k = 0; k < n; k++) {
      const tone = color(shade).multiplyScalar(0.88 + 0.24 * noise(k * 3.9 + a[0])), t = (k + 0.5) / n;
      if (plank) object(plank, "timber", ...p(t, 0.57), spacing * 0.76, 0.84, 0.03, Math.atan2(-dz, dx), tone);
      else beam("timber", p(t, 0.13), p(t, height - 0.03), 0.04, tone);
    }
    for (const t of i > 1 ? [1] : [0, 1]) beam("timber", p(t, -0.15), p(t, height + 0.06), 0.09, shade);
  }
  plank?.dispose();
}

// ---- House 40 -------------------------------------------------------------------------------------------------------
const NORTH = [-91.4, 274.3], NOOK = [-91, 277.4], NOSE = [-89.7, 277.2], SOUTHEAST = [-89.1, 281.1];
const TERRACE = -15.12, BALCONY = -12.93;

/** The render of the lane wall was done again up to the first floor. */
export const cornerHouseWalls = (e) => (e.normal[1] < -0.95 && e.a[0] < -91.2 && e.b[1] < 275 ? [{ to: 99, bands: [[-12.6, "plaster", RENDER], [99, "plaster", ROUGH]] }] : null);

/** East front: door and balcony in the recess under the eave, and the windows of the part that stands forward. */
export function addCornerHouse() {
  const recess = segment(NORTH, NOOK, 1), nook = segment(NOOK, NOSE, 1), nose = segment(NOSE, SOUTHEAST, 1), lane = segment([-98.1, 274.9], NORTH, 1);
  const w = recess.len, out = 1.6;

  setDoor(nook, 0.44, TERRACE, 0.74, 1.7, CREAM);
  setDoor(nook, 0.44, BALCONY, 0.74, 1.72, CREAM);
  panelDoor(recess, 2.15, TERRACE, 0.72, 1.7, CREAM);
  setDoor(recess, 2.24, BALCONY, 0.76, 1.72, CREAM);
  openGlazing(recess, 0.97, -13.62, 0.38, 0.44, 0x5e4a3c);
  for (const s of [-0.1, 0, 0.1]) fixtureBox(recess, "paint", 0.97 + s, -13.62, 0.05, 0.02, 0.44, 0.02, 0x2f2c2a);

  // Terrace: a slab level with the lane, its cellar open below the southern half.
  fixtureBox(recess, "plaster", (w - 0.02) / 2, TERRACE - 0.09, out / 2, w - 0.02, 0.18, out, CEMENT);
  const front = segment(flat(recess.at(0, 0, out - 0.06)), flat(recess.at(1.75, 0, out - 0.06)), 1), low = (u) => { const [x, , z] = front.at(u, 0, 0.05); return ground(x, z) - 0.3; };
  facadePanel(front, "plaster", 0, front.len, low(0), low(front.len), TERRACE - 0.17, TERRACE - 0.17, color(RENDER));
  const side = segment(NORTH, flat(recess.at(0, 0, out - 0.06)), 1), foot = (u) => { const [x, , z] = side.at(u, 0, 0.05); return ground(x, z) - 0.3; };
  facadePanel(side, "plaster", 0, side.len, foot(0), foot(side.len), TERRACE - 0.17, TERRACE - 0.17, color(RENDER));
  guard([recess.at(0.04, TERRACE, 1), recess.at(0.04, TERRACE, out - 0.07), recess.at(w - 0.05, TERRACE, out - 0.07)], OAK, { height: 1.02 });

  // Balcony over it.
  fixtureBox(recess, "timber", (w - 0.02) / 2, BALCONY - 0.04, out / 2, w - 0.04, 0.08, out, OAK);
  for (const u of [0.12, w / 2, w - 0.16]) fixtureBox(recess, "paint", u, BALCONY - 0.17, out / 2, 0.14, 0.18, out + 0.04, 0x6a3630);
  guard([recess.at(0.05, BALCONY, 0.03), recess.at(0.05, BALCONY, out - 0.06), recess.at(w - 0.05, BALCONY, out - 0.06)], OAK);
  beam("timber", recess.at(0.1, -11.45, 0.05), recess.at(0.35, -9.75, 1.3), 0.13, 0x7a563f);
  beam("timber", nook.at(nook.len - 0.1, -11.45, 0.05), nook.at(nook.len - 0.05, -9.95, 1.15), 0.13, 0x7a563f);

  // Part that stands forward: one window a storey, its single shutter open to the north.
  for (const [y, h] of [[-11.42, 1.02], [-13.95, 1.2]]) {
    openGlazing(nose, 1.74, y, 0.64, h, CREAM);
    closedShutters(nose, 1.08, y, 0.6, h + 0.06, SHUTTER, { leaves: 1 });
  }

  // Lane wall: one low window, a no-parking disc on its eastern shutter, the number of the house.
  windowFrame(lane, 3.57, -13.6, 1.26, 0.58, color(SHUTTER), true);
  sign(lane, 4.55, -13.6, 0.155, 0.3, 0.3, (ctx, W, H) => {
    ctx.fillStyle = "#8a6a4c";
    ctx.fillRect(0, 0, W, H);
    const r = H * 0.46;
    for (const [shade, part] of [["#c8232c", 1], ["#1f4ea3", 0.78]]) {
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, r * part, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#c8232c";
    ctx.lineWidth = r * 0.24;
    ctx.beginPath();
    ctx.moveTo(W / 2 - r * 0.55, H / 2 - r * 0.55);
    ctx.lineTo(W / 2 + r * 0.55, H / 2 + r * 0.55);
    ctx.stroke();
  });
  sign(lane, 6.45, -13.67, 0.03, 0.22, 0.14, (ctx, W, H) => {
    ctx.fillStyle = "#4a2c20";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#d8cfc0";
    ctx.font = `bold ${H * 0.62}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("470", W / 2, H / 2);
  });
  fixtureBox(lane, "paint", 1.6, -13.15, 0.015, 0.17, 0.12, 0.02, 0x2a2624);
}

// ---- Cart shed 42 ---------------------------------------------------------------------------------------------------
const SHED = [[-86.2, 274.8], [-75.9, 272.6]], POST = [4.72, 5.54];

/** Road front: masonry at both ends, two open bays between them. `e` is one of its two edges. */
export function cartShedWalls(e, i) {
  if (i > 1) return null;
  const stone = [[99, "stone", STONE]], open = [[99, null]];
  return i === 0 ? [{ to: 0.98, bands: stone }, { to: 99, bands: open }] : [{ to: 9.62 - 5.01, bands: open }, { to: 99, bands: stone }];
}

export function addCartShed() {
  const front = segment(...SHED, 1), lintel = -13.2, back = segment([-85.61, 277.51], [-75.3, 275.31], 1), mid = (POST[0] + POST[1]) / 2;
  const level = (u, d) => { const [x, , z] = front.at(u, 0, d); return ground(x, z); };
  facadePanel(back, "stone", 0.05, back.len - 0.05, -16.7, -16.4, -12.45, -12.37, color(0x8d8577));
  // Two concrete posts with a gap, at the end of the block wall between the bays.
  for (const u of [POST[0] + 0.14, POST[1] - 0.14]) fixtureBox(front, "plaster", u, (lintel + level(u, 0)) / 2 - 0.2, -0.16, 0.26, lintel - level(u, 0) + 0.4, 0.26, 0xa9a297);
  fixtureBox(front, "block", mid, (lintel + level(mid, -1.4)) / 2 - 0.2, -1.52, 0.2, lintel - level(mid, -1.4) + 0.4, 2.4, 0x9a8f86);
  // Lintels, and the ends of the masonry seen from inside the bays.
  beam("timber", front.at(0.7, lintel - 0.02, -0.17), front.at(10, lintel + 0.12, -0.17), 0.19, 0x7c5a46);
  for (const [u, s] of [[0.98, 1], [9.62, -1]]) fixtureBox(front, "stone", u - s * 0.2, (lintel + level(u, 0)) / 2 - 0.2, -0.25, 0.42, lintel - level(u, 0) + 0.38, 0.52, STONE);

  // West wall: two arched shutters over a tiled canopy.
  const west = segment([-84.7, 280.1], [-81.52, 287.56], -1), at = (u) => (west.a[1] < west.b[1] ? u : west.len - u);
  for (const u of [1.1, 2.7]) {
    closedShutters(west, at(u), -13.05, 0.9, 1.1, 0x7d5945);
    for (let k = 0; k < 6; k++) fixtureBox(west, "timber", at(u) + (k - 2.5) * 0.15, -12.5 + 0.06 - 0.02 * (k - 2.5) ** 2, 0.05, 0.142, 0.2, 0.05, 0x7d5945);
    fixtureBox(west, "paint", at(u), -13.65, 0.06, 1.1, 0.08, 0.16, 0xc9c1b2);
  }
  const { batches } = getBuildingContext(), p = (u, d) => west.at(at(u), -14.75 - d * 0.62, d), c = [p(0.1, 0.02), p(1.9, 0.02), p(1.9, 1), p(0.1, 1)];
  sheet(batches, "tiles", ...(west.a[1] < west.b[1] ? c : [c[1], c[0], c[3], c[2]]), 0xa8927e, "double");
  for (const u of [0.3, 1.7]) {
    beam("timber", west.at(at(u), -14.82, 0.03), west.at(at(u), -15.4, 0.95), 0.09, 0x6e5443);
    beam("timber", west.at(at(u), -15.75, 0.03), west.at(at(u), -15.28, 0.72), 0.09, 0x6e5443);
  }
}

// ---- End of house 41 ------------------------------------------------------------------------------------------------
const CORNER = [-86.9, 283], LANDING = -15.95, BOARDS = -13.45;

/** Render on the two lower storeys, boards above. */
export const rowEndWalls = (e) => (e.a[1] < 289.5 && e.b[1] < 289.5 && e.a[0] < -85 && e.normal[0] > -0.5 ? [{ to: 99, bands: [[BOARDS, "plaster", 0xc4b8ad], [99, "timber", 0x6b4a3b]] }] : null);

export function addRowEnd() {
  const e = segment(CORNER, [-85.6, 289], 1), out = 1, end = 2.5;
  // Landing with carved planks in front of the upper door, and its stair along the wall.
  fixtureBox(e, "timber", end / 2 + 0.05, LANDING - 0.06, out / 2, end - 0.1, 0.12, out, 0x8a5f48);
  const p = (u, y, d = out - 0.05) => e.at(u, y, d), foot = (() => { const [x, , z] = e.at(end + 2.6, 0, 0.5); return ground(x, z); })();
  const count = Math.max(3, Math.round((LANDING - foot) / 0.19)), rise = (LANDING - foot) / count, run = 0.25;
  guard([p(0.1, LANDING, 0.03), p(0.1, LANDING), p(end, LANDING), p(end + (count - 1) * run, foot + rise)], 0x4f3a31, { carved: true, spacing: 0.17 });
  for (let k = 1; k < count; k++) fixtureBox(e, "timber", end + (k - 0.5) * run, LANDING - k * rise - 0.025, out / 2, run + 0.03, 0.05, out - 0.06, 0x85604a);
  for (const d of [0.05, out - 0.05]) beam("timber", p(end, LANDING - 0.16, d), p(end + count * run, foot, d), 0.05, 0x5d4437, false, 0.2);
  for (const u of [0.2, end - 0.1]) { const [x, , z] = p(u, 0); beam("timber", [x, ground(x, z) - 0.2, z], p(u, LANDING - 0.1), 0.11, 0x5d4437); }
  setDoor(e, 1.35, LANDING, 0.85, 1.98, 0x7c563f);
  closedShutters(e, 4.3, -14.55, 0.8, 1.05, 0x7c563f);
  fixtureBox(e, "timber", 1, -17.25, 0.05, 0.8, 1.75, 0.08, 0x6e4e3c);
}
