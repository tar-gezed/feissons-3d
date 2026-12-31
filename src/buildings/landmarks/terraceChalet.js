// Chalet beside the gite, their shared terrace over the garage and the landing of the outer stair. Lines solved on the corners
// of the LiDAR roof with 2iQTcb, ldxdWf and psfAJA (October 2024): the three views agree within 10 cm.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { TERRACE } from "../../world/terraceChalet.js";
import { getBuildingContext } from "../context.js";
import { plankGuard } from "../plankGuard.js";
import { beam, facadePanel, fixtureBox, flowerBox, polygonSurface, roofProfileShape, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { roofStack, roofWindow, solarPanels } from "../roofFittings.js";

// u along the front from the ridge side to the terrace, v towards the road.
const plan = (u, v) => [-21.4 + 0.9814 * u + 0.1921 * v, -15.9 - 0.1921 * u + 0.9814 * v];
const WEST = 0.6, EAST = 9.8, FRONT = 8.56, FIRST = 59.5, LOFT = 61.8;
// Frame and slats of the guards: blue paint gone from the lower one, the upper one still under the eaves.
const WORN = [0xa3a8ae, 0xb3b1ae, 0xa88b72, 0x9aa5b2, 0xbdbcba, 0x957d6b, 0x8696a8], BLUE = [0x7f9fb4, 0x8aa8bb, 0x7797ad, 0x93adbc];
const CREAM = 0xd8ccb2, DECK = 0x6e5a4c, WOOD = 0x8a5a40, WHITE = 0xe9e7e0, BLIND = 0x7d6d62, GREY = 0xb2aea4;

/**
 * Wooden guard: posts, a flat handrail, narrow slats between two lower rails (seven in a bay of some 1.4 m). `front`: distance
 * to the wall, closed on its sides. `tones`: the slats in turn, the first one for the frame.
 */
function guard(e, a, b, floor, front, tones) {
  const span = (from, to, side) => {
    const at = side === null ? (t, h) => e.at(mix(from, to, t), h, front) : (t, h) => e.at(side, h, mix(from, to, t)), long = Math.abs(to - from), bays = Math.max(1, Math.round(long / 1.42));
    beam("timber", at(0, floor + 1), at(1, floor + 1), 0.085, tones[0], false, 0.05);
    beam("timber", at(0, floor + 0.82), at(1, floor + 0.82), 0.045, tones[0], false, 0.065);
    beam("timber", at(0, floor + 0.14), at(1, floor + 0.14), 0.045, tones[0], false, 0.075);
    const slats = Math.round((long / bays) / 0.178);
    for (let i = 0; i < bays; i++) for (let k = 1; k < slats; k++) {
      const t = (i + k / slats) / bays, shade = tones[1 + ((i * 3 + k * 5) % (tones.length - 1))];
      beam("timber", at(t, floor + 0.177), at(t, floor + 0.788), side === null ? 0.052 : 0.026, shade, false, side === null ? 0.026 : 0.052);
    }
    // The post of each front corner stands a little above the handrail; those of the sides meet the wall.
    for (let i = side === null ? 0 : 1; i <= bays; i++) {
      const corner = side === null && (i === 0 || i === bays);
      if (side === null || i < bays) beam("timber", at(i / bays, floor), at(i / bays, floor + (corner ? 1.09 : 0.975)), corner ? 0.085 : 0.07, tones[0]);
    }
  };
  span(a, b, null);
  span(0.04, front - 0.043, a);
  span(0.04, front - 0.043, b);
}

/** Roller blind closed in front of a glazed door. */
function blind(e, a, b, low, high) {
  const u = (a + b) / 2, w = b - a;
  fixtureBox(e, "timber", u, (low + high) / 2, 0.03, w + 0.16, high - low + 0.1, 0.08, 0x5b3a29);
  fixtureBox(e, "paint", u, (low + high) / 2, 0.075, w, high - low, 0.03, BLIND);
  const n = Math.round((high - low) / 0.075);
  for (let k = 1; k < n; k++) fixtureBox(e, "paint", u, low + (k * (high - low)) / n, 0.093, w, 0.012, 0.008, 0x5d5049);
}

function chalet() {
  const e = segment(plan(WEST, FRONT), plan(EAST, FRONT), -1), s = (u) => u - WEST;
  const foot = (u) => { const [x, , z] = e.at(s(u), 0, 0.2); return ground(x, z); };
  // Garage with its ribbed door, blue door with a pane.
  const [g0, g1, top] = [2.45, 7.35, 58.95], low = Math.min(foot(g0), foot(g1)), gm = s((g0 + g1) / 2);
  fixtureBox(e, "timber", gm, (low + top) / 2 + 0.05, 0.02, g1 - g0 + 0.24, top - low + 0.12, 0.07, 0x64503f);
  fixtureBox(e, "paint", gm, (low + top) / 2, 0.06, g1 - g0, top - low, 0.05, 0x6b594f);
  for (let k = 1; k < 8; k++) fixtureBox(e, "paint", gm, low + ((top - low) * k) / 8, 0.09, g1 - g0, 0.02, 0.01, 0x4c4039);
  const d = s(8.52), dl = foot(8.52) + 0.02;
  fixtureBox(e, "timber", d, dl + 1.12, 0.03, 1.06, 2.28, 0.08, 0x54443b);
  fixtureBox(e, "paint", d, dl + 1.08, 0.07, 0.9, 2.14, 0.05, 0x55586f);
  fixtureBox(e, "glass", d + 0.04, dl + 1.6, 0.1, 0.42, 0.74, 0.02, 0x39424a);
  // First floor: concrete slab over the garage, its edge painted cream, under a floor of boards; loft: boards on joists, carried by three struts.
  const [a, b, deep] = [2.25, 9.35, 1.45], [c, f, out] = [2.35, 7.6, 1.24];
  fixtureBox(e, "plaster", s((a + b) / 2), FIRST - 0.155, deep / 2, b - a, 0.25, deep, CREAM);
  fixtureBox(e, "timber", s((a + b) / 2), FIRST - 0.015, deep / 2 + 0.015, b - a + 0.05, 0.03, deep + 0.03, DECK);
  guard(e, s(a) + 0.05, s(b) - 0.05, FIRST, deep - 0.05, WORN);
  fixtureBox(e, "timber", s((c + f) / 2), LOFT - 0.015, out / 2 + 0.015, f - c + 0.05, 0.03, out + 0.03, DECK);
  for (const d of [0.09, out / 2, out - 0.05]) fixtureBox(e, "timber", s((c + f) / 2), LOFT - 0.085, d, f - c, 0.11, 0.09, WOOD);
  for (const u of [c + 0.3, (c + f) / 2, f - 0.3]) {
    fixtureBox(e, "timber", s(u), LOFT - 0.21, (out - 0.16) / 2, 0.13, 0.14, out - 0.16, WOOD);
    beam("timber", e.at(s(u), LOFT - 1.35, 0.06), e.at(s(u), LOFT - 0.27, out - 0.3), 0.13, WOOD);
  }
  guard(e, s(c) + 0.05, s(f) - 0.05, LOFT, out - 0.05, BLUE);
  blind(e, s(2.74), s(4.9), FIRST + 0.02, 61.6);
  blind(e, s(5.17), s(7.5), FIRST + 0.02, 61.6);
  blind(e, s(3.1), s(4.85), LOFT + 0.02, 63.55);
  blind(e, s(5.2), s(6.9), LOFT + 0.02, 63.55);
  // Purlins under the deep overhang and the post that carries the middle one.
  const under = (u) => 64.7 - Math.max(0.49 * Math.abs(u - 5.02), 0) - 0.36;
  for (const u of [1.05, 2.9, 5.02, 7.1, 8.95]) beam("timber", e.at(s(u), under(u), -0.05), e.at(s(u), under(u) - 0.03, u === 5.02 ? 0.85 : 1.3), 0.13, 0x7a4c36, true);
  beam("timber", e.at(s(5.02), LOFT, 0.8), e.at(s(5.02), under(5.02) - 0.1, 0.8), 0.11, WOOD);
  signBoard("auFour", e, s(8.72), 61.9, 0.05);
}

function terrace() {
  const { batches } = getBuildingContext(), corner = plan(EAST, FRONT), Z = -9.4, GITE = -5.72, back = -18, white = color(WHITE);
  const door = [-9.3, -6.55], high = 58.98, parapet = TERRACE + 0.75;
  // White wall from the chalet to the garage, then the front of the garage around its door.
  const link = segment(corner, [door[0], Z], -1), front = segment([door[0], Z], [GITE, Z], -1), foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.2); return ground(x, z); };
  const wide = door[1] - door[0];
  facadePanel(link, "plaster", 0, link.len, foot(link, 0) - 0.25, foot(link, link.len) - 0.25, parapet, parapet, white);
  facadePanel(front, "plaster", wide, front.len, foot(front, wide) - 0.25, foot(front, front.len) - 0.25, high, high, white);
  facadePanel(front, "plaster", 0, front.len, high, high, TERRACE, TERRACE, white);
  const low = Math.min(foot(front, 0), foot(front, wide));
  for (let k = 0; k < 18; k++) fixtureBox(front, "timber", (wide * (k + 0.5)) / 18, (low + high) / 2, -0.03, wide / 18 - 0.008, high - low, 0.06, color(0xa8704c).multiplyScalar(0.9 + 0.05 * ((k * 7) % 5)));
  signBoard("noParking", front, wide * 0.55, low + 1.62, 0.02, { scale: 0.62 });
  fixtureBox(front, "timber", wide / 2, high + 0.05, 0.03, wide + 0.16, 0.12, 0.09, 0x5e4433);
  // Inner face and top of the parapet, with its flower box.
  const n = [link.normal[0] * 0.24, link.normal[1] * 0.24], inner = [[link.a[0] - n[0], link.a[1] - n[1]], [link.b[0] - n[0], link.b[1] - n[1]]];
  facadePanel(segment(inner[1], inner[0], -1), "plaster", 0, link.len, TERRACE - 0.05, TERRACE - 0.05, parapet, parapet, white);
  polygonSurface([link.a, link.b, inner[1], inner[0]], batches.plaster, color(0xd2cfc6), () => parapet);
  facadePanel(segment(link.b, inner[1], 1), "plaster", 0, 0.24, TERRACE - 0.05, TERRACE - 0.05, parapet, parapet, white);
  flowerBox(link, link.len / 2, parapet + 0.12, -0.12, Math.min(0.85, link.len), undefined, { box: 0xb58a72, seed: 4 });
  // Paving between both houses, up to the garden wall.
  const side = (z) => { const v = (z + 15.9 + 0.1921 * EAST) / 0.9814; return plan(EAST, v)[0]; };
  polygonSurface([[side(Z), Z], [GITE, Z], [GITE, back], [side(back), back]], batches.pavers ?? batches.plaster, color(0xa89c8c), () => TERRACE);
  const end = segment([side(back), back], [GITE, back], -1), rise = Math.max(TERRACE + 0.5, ground(-8.4, back - 0.4) + 0.12);
  facadePanel(end, "stone", 0, end.len, TERRACE - 0.1, TERRACE - 0.1, rise, rise, color(0xa7a196));
  polygonSurface([[side(back), back], [GITE, back], [GITE, back - 0.35], [side(back - 0.35), back - 0.35]], batches.plaster, color(0xa7a196), () => rise);
  // Concrete landing before the terrace, at the head of the stair along the gite.
  const x0 = -8.3, x1 = -7, z1 = -8.02, slab = [[x0, Z], [x1, Z], [x1, z1], [x0, z1]], grey = color(GREY);
  polygonSurface(slab, batches.plaster, grey, () => TERRACE + 0.004);
  polygonSurface(slab, batches.plaster, grey, () => TERRACE - 0.2, true);
  for (const [p, q, o] of [[slab[3], slab[2], -1], [slab[0], slab[3], -1]]) { const e = segment(p, q, o); facadePanel(e, "plaster", 0, e.len, TERRACE - 0.2, TERRACE - 0.2, TERRACE + 0.004, TERRACE + 0.004, grey); }
  plankGuard([x0, z1], [x1, z1], TERRACE, TERRACE, { orientation: -1, ends: [true, false] });
  plankGuard([x0, Z], [x0, z1], TERRACE, TERRACE, { orientation: -1, ends: [false, false], seed: 3 });
  plankGuard([door[0], Z + 0.05], [x0, Z + 0.05], TERRACE, TERRACE, { orientation: -1, seed: 5 });
  plankGuard([x1, Z + 0.05], [GITE, Z + 0.05], TERRACE, TERRACE, { orientation: -1, seed: 9 });
}

/** Stacks, roof windows and solar panels of both roofs, from the PCRS (plan) and the LiDAR (tops). */
function roofFittings() {
  const { geo } = getBuildingContext();
  const roof = (name) => {
    const { origin: [x0, z0], across: [ax, az], depth: [bx, bz] } = geo.roofProfiles[name], { h, point } = roofProfileShape(geo.roofProfiles[name]);
    const local = (x, z) => [(x - x0) * ax + (z - z0) * az, (x - x0) * bx + (z - z0) * bz], at = (u, v) => { const p = point(u, v); return [p[0], p[2]]; };
    return {
      h,
      local,
      pane: (x, z, along, down, tint) => roofWindow(at, ...local(x, z), h, along, down, tint),
      stack: (x, z, top, width, shade) => roofStack([x, z], h(...local(x, z)) - 0.35, top, width, -Math.atan2(az, ax), shade),
      lifted: (u, v, lift) => { const p = point(u, v); return [p[0], p[1] + lift, p[2]]; },
    };
  };
  const main = roof("yodine"), rear = roof("yodineRear"), next = roof("yodineNeighbor");
  main.stack(0.3, -13.4, 71.95, 0.55, 0xb7a08c);
  main.stack(7.15, -13.95, 72.24, 0.95, 0xb5a794);
  main.pane(1.95, -14.75, 1.05, 1.15);
  main.pane(-1.6, -13.75, 0.95, 0.8, 0x8c7059);
  const [u, v] = main.local(4.75, -10.45);
  // Rows run along the ridge, on the slope that faces east.
  solarPanels((a, b, lift) => main.lifted(u + b, v - a, lift), 2, 4, [1.3, 1.6]);
  rear.stack(-1.7, -24.2, 70.6, 0.45, 0xc3b8a6);
  rear.stack(-0.1, -24.7, 71.12, 0.55, 0xb5a794);
  next.stack(-15.7, -9.55, 65.8, 0.42, 0x34363a);
  for (const [x, z] of [[-20.2, -14.05], [-18.4, -13.6], [-19.5, -12.2], [-13.2, -14.5]]) next.pane(x, z, 0.75, 0.75);
}

export function addTerraceChalet() {
  chalet();
  terrace();
  roofFittings();
}
