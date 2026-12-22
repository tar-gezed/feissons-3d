// South-east corner of 78: thick cement wall of the ground storey with its deep doorway, garden gate, rubble wall
// of the garden and signpost, from the panoramas VlOQLu and ANC0ER (October 2024; camera of the second one placed
// again from the corner of the house and the middle of the road).
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { pierceWall, wallQuad } from "../openings.js";
import { ball, beam, box, fixtureBox, segment, sign, signedArea, windowFrame } from "../primitives.js";
import { rubbleWall } from "../stonework.js";

const THICK = 0.35, LEDGE = 66.16, UNDER_BALCONY = 66.8, RECESS_END = 2.8;
const CEMENT = 0x777a7b, IRON = 0x2f3331, SIGN_WOOD = 0x6a3d27;

/** Garden side of the wall line: the gate post, the corner at the road, then along the lane. */
const GARDEN_WALL = [[117.1, -3.5], [116.85, -1.95], [117.35, -0.4], [118.2, 0.75], [119.75, 1.68], [122.69, 2.4], [124.75, 3.07], [126.9, 3.66]];

const footOf = (e, u, d = 0.05) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

function lettering(lines, { size, back = null, weight = 600 } = {}) {
  return (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#4a2a1c";
    if (back) back(ctx, W, H);
    else ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#cfc8b9";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${weight} ${size}px Arial`;
    lines.forEach((text, i) => ctx.fillText(text, W * (back ? 0.55 : 0.5), (H * (i + 0.5)) / lines.length, W * 0.84));
  };
}

/** The ground storey of the east house stands 35 cm in front of the upper wall, with a ledge along its top. */
export function addGardenCorner(site) {
  const { edges, ring } = site, turn = Math.sign(signedArea(ring));
  const upper = segment(edges[5].a, edges[9].b, turn), shift = (p) => [p[0] + upper.normal[0] * THICK, p[1] + upper.normal[1] * THICK];
  const front = segment(shift(upper.a), shift(edges[9].b), turn), l = front.len, shade = color(CEMENT);
  const low = (u) => footOf(front, u) - 0.25;
  const doorway = { u0: 4.97, u1: 6.03, y0: footOf(front, 5.5) - 0.2, y1: 65.86, depth: THICK + 0.02, reveal: color(0x6d6f6e), solid: true };
  const niche = { u0: 1.33, u1: 1.88, y0: 64.95, y1: 65.8, depth: 0.28, reveal: color(0x6d6f6e) };
  pierceWall(front, "plaster", { from: 0, to: RECESS_END, low, high: UNDER_BALCONY, openings: [niche], shade });
  pierceWall(front, "plaster", { from: RECESS_END, to: l, low, high: LEDGE, openings: [doorway], shade });
  const over = [l / 2, 70, 0.2];
  const cap = (u0, u1, y) => wallQuad(front, "plaster", [[u0, y, 0], [u1, y, 0], [u1, y, -THICK], [u0, y, -THICK]], over, shade);
  cap(0, RECESS_END, UNDER_BALCONY);
  cap(RECESS_END, l, LEDGE);
  const side = (u, y0, y1, eye) => wallQuad(front, "plaster", [[u, y0, 0], [u, y0, -THICK], [u, y1, -THICK], [u, y1, 0]], [eye, 65, 0], shade);
  side(0, low(0), UNDER_BALCONY, -5);
  side(RECESS_END, LEDGE, UNDER_BALCONY, l);
  side(l, low(l), LEDGE, l + 5);

  // Old plank door at the back of the recess, with its lock and letter slot.
  const sill = footOf(front, 5.5) - 0.05, high = 65.86 - sill, boards = 7;
  for (let k = 0; k < boards; k++) {
    const w = 1.06 / boards, tone = color(0x6b4326).multiplyScalar(0.86 + 0.28 * (((k * 5) % 7) / 6));
    fixtureBox(upper, "timber", 4.97 + w * (k + 0.5), sill + high / 2, 0.02 + 0.004 * (k % 2), w - 0.008, high, 0.05, tone);
  }
  for (const u of [5.0, 6.0]) fixtureBox(upper, "timber", u, sill + high / 2, 0.06, 0.07, high, 0.05, 0x5c3a22);
  fixtureBox(upper, "timber", 5.5, 65.82, 0.06, 1.06, 0.08, 0.05, 0x5c3a22);
  fixtureBox(upper, "iron", 5.5, 65.42, 0.055, 0.24, 0.06, 0.02, 0x4a4d4b);
  fixtureBox(upper, "iron", 5.88, 65.0, 0.055, 0.04, 0.16, 0.03, 0x4a4540);
  windowFrame(front, 7.2, 65.6, 0.4, 0.5, color(0x5e4632), false);
  // Letterbox in the niche, before a closed shutter.
  fixtureBox(front, "paint", 1.6, 65.37, -0.3, 0.6, 0.9, 0.03, 0x55585a);
  fixtureBox(front, "timber", 1.76, 65.45, -0.26, 0.2, 0.68, 0.03, 0x6d4028);
  fixtureBox(front, "paint", 1.6, 65.13, -0.1, 0.42, 0.33, 0.34, 0x123b30);
  fixtureBox(front, "paint", 1.6, 65.2, 0.075, 0.26, 0.035, 0.012, 0x6d7672);
  sign(front, 2.4, 66.02, 0.012, 0.44, 0.35, lettering(["Rue du", "Carroz"], { size: 74 }));

  const garden = edges[4], at = (s) => garden.len - s;
  sign(garden, at(0.42), 65.55, 0.012, 0.16, 0.15, lettering(["2"], { size: 150 }));
  // Rain pipe at the corner, pale at the foot, and the red hose hung on it.
  const pipe = (y) => garden.at(at(0.1), y, 0.08);
  beam("zinc", pipe(65.2), pipe(72.0), 0.045, 0x8f8a80, true);
  beam("paint", pipe(footOf(garden, at(0.1)) - 0.1), pipe(65.25), 0.052, 0xa59c8c, true);
  for (const y of [64.3, 67.4, 69.9]) beam("zinc", pipe(y - 0.02), pipe(y + 0.02), 0.06, 0x7c7f7e, true);
  const loop = (k, c, r) => garden.at(at(0.1) - c + r * Math.cos((k * Math.PI) / 7), 64.15 + r * 1.1 * Math.sin((k * Math.PI) / 7), 0.15 + k * 0.002);
  for (const [c, r] of [[0.02, 0.27], [-0.05, 0.21]]) for (let k = 0; k < 14; k++) beam("paint", loop(k, c, r), loop(k + 1, c, r), 0.016, 0x8c1d1c, true);

  // Late roses, cream and pale pink, on the bush of the corner.
  const [bx, , bz] = front.at(0.62, 0, 0.42);
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4, s = 0.16 + 0.07 * (k % 3), x = bx + s * Math.cos(a), z = bz + s * Math.sin(a);
    const y = ground(x, z) + 0.75 + 0.95 * ((k * 0.618) % 1), r = 0.026 + 0.01 * (k % 3);
    ball("paint", x, y, z, r, r * 0.8, r, a, [0x8f7650, 0x93635f, 0x978a72][k % 3]);
  }
  // Sawn log for a seat.
  const [sx, , sz] = front.at(2.0, 0, 0.42), sy = ground(sx, sz);
  for (let k = 0; k < 11; k++) {
    const a = (k * 2 * Math.PI) / 11, r = 0.225 + 0.012 * ((k * 5) % 3);
    box("timber", sx + r * Math.sin(a), sy + 0.2, sz + r * Math.cos(a), 0.15, 0.52, 0.05, a, color(0x94866f).multiplyScalar(0.85 + 0.1 * ((k * 4) % 4)));
  }
  beam("paint", [sx, sy + 0.3, sz], [sx, sy + 0.45, sz], 0.225, 0x8c7a5e, true);

  gate(garden.at(at(1.29), 0, 0.06));
}

/** Iron garden gate between the house and the end of the garden wall, hung on the house. */
function gate(hinge) {
  const post = [116.93, -3.44], g = segment([hinge[0], hinge[2]], post, 1), l = g.len;
  const base = Math.max(footOf(g, 0.1), footOf(g, l - 0.1)) + 0.05, top = base + 1.82;
  for (const u of [0, l]) beam("paint", g.at(u, base - 0.3, 0), g.at(u, top + (u ? 0.22 : 0.02), 0), 0.022, IRON, true);
  for (const y of [base + 0.05, base + 0.92, top - 0.12]) fixtureBox(g, "paint", l / 2, y, 0, l, 0.035, 0.02, IRON);
  const n = 9;
  for (let k = 1; k < n; k++) beam("paint", g.at((l * k) / n, base + 0.05, 0), g.at((l * k) / n, top, 0), 0.008, IRON, true);
  for (let k = 0; k < n; k++) beam("paint", g.at((l * (k + 0.5)) / n, base + 0.05, 0), g.at((l * (k + 0.5)) / n, base + 0.92, 0), 0.006, IRON, true);
  for (let k = 0; k < 4; k++) for (const s of [0, 1]) beam("paint", g.at((l * (k + s)) / 4, top - 0.12, 0), g.at((l * (k + 0.5)) / 4, top + 0.1, 0), 0.008, IRON, true);
  fixtureBox(g, "paint", l - 0.07, base + 1.0, 0.02, 0.05, 0.14, 0.03, 0x1f2221);
}

/** Rubble wall that holds the garden above the lane, and the signpost at its foot. */
export function addGardenWall() {
  rubbleWall(GARDEN_WALL, { width: 0.44, shade: 0x7e8284, cap: 0x969488, seed: 31, topAt: (x) => (x < 117.4 ? 64.95 : x < 119.75 ? 64.95 - (x - 117.4) * 0.2 : 64.48) });

  const [px, pz] = [117.92, 0.98], y = ground(px, pz), e = segment([px - 1, pz], [px + 1, pz], -1);
  const plate = e.normal[1] > 0 ? e : segment([px - 1, pz], [px + 1, pz], 1);
  beam("zinc", [px, y - 0.2, pz], [px, y + 2.3, pz], 0.03, 0x8d9294, true);
  const arrow = (ctx, W, H) => {
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    for (const [u, v] of [[0.16, 0], [1, 0], [1, 1], [0.16, 1]]) ctx.lineTo(W * u, H * v);
    ctx.closePath();
    ctx.fill();
  };
  sign(plate, 1.0, y + 2.08, 0.05, 0.62, 0.36, lettering(["CROIX DE FEISSONS", "PRÉ BENOÎT", "GRAND PRÉ", "MONTJOVET"], { size: 50, back: arrow }), true);
  fixtureBox(plate, "timber", 1.06, y + 2.08, 0.037, 0.46, 0.34, 0.018, SIGN_WOOD);
  fixtureBox(plate, "timber", 1.03, y + 1.75, 0.037, 1.24, 0.19, 0.022, SIGN_WOOD);
  sign(plate, 1.03, y + 1.75, 0.05, 1.24, 0.19, lettering(["SALLE POLYVALENTE – ÉGLISE"], { size: 120 }));
  fixtureBox(plate, "paint", 0.98, y + 1.27, 0.036, 0.2, 0.2, 0.012, 0x9a1f22);
  sign(plate, 0.98, y + 1.27, 0.044, 0.2, 0.2, (ctx, W, H) => {
    ctx.fillStyle = "#86181c";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#d8d3ca";
    ctx.beginPath();
    for (const [u, v] of [[0.18, 0.5], [0.8, 0.22], [0.62, 0.5], [0.8, 0.78]]) ctx.lineTo(W * u, H * v);
    ctx.closePath();
    ctx.fill();
  });
  // Drain grate at the edge of the road.
  const [gx, gz] = [112.83, -0.43], gy = ground(gx, gz);
  box("iron", gx, gy + 0.004, gz, 0.5, 0.012, 0.34, 0.72, 0x101010);
  for (let k = 0; k < 7; k++) {
    const d = (k - 3) * 0.07;
    box("zinc", gx + d * Math.cos(0.72), gy + 0.012, gz - d * Math.sin(0.72), 0.03, 0.014, 0.34, 0.72, 0x55585a);
  }
}
