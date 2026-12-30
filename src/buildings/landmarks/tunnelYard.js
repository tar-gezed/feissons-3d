// Verge of the D89B south of barn 84, from the panoramas pnulw5, sPvjbZ, spsYL- and EuafQw (October 2024) and the
// Savoie PCRS: metal tunnel with its two-leaf door, open log store beside it.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { logPile } from "../logPile.js";
import { beam, facadePanel, fixtureBox, segment } from "../primitives.js";
import { rock } from "../stonework.js";
import { crib, sheets } from "./logShelters.js";
import { thuja } from "../thuja.js";

const WIDTH = 2.3, UPRIGHT = 1.12, RADIUS = WIDTH / 2, STEEL = 0x8f9a9d, DOOR = 0x76858a, FRAME = 0x87949a;

/** Height of the tunnel at `s` metres from its axis. */
const arch = (s, inset = 0) => UPRIGHT + Math.sqrt(Math.max(0, (RADIUS - inset) ** 2 - s * s));

function tunnel() {
  const { paint } = getBuildingContext().batches;
  const door = segment([69.92, 193.98], [67.78, 194.86], -1), LONG = 4.25, FLOOR = 21.8, DEEP = FLOOR - 0.55;
  // Profile from one foot to the other: upright sides, then the half circle.
  const profile = [[0, DEEP], [0, FLOOR + UPRIGHT]];
  for (let k = 1; k < 18; k++) profile.push([RADIUS - RADIUS * Math.cos((k / 18) * Math.PI), FLOOR + UPRIGHT + RADIUS * Math.sin((k / 18) * Math.PI)]);
  profile.push([WIDTH, FLOOR + UPRIGHT], [WIDTH, DEEP]);
  const waves = Math.round(LONG / 0.076), n = waves * 4, tone = color(STEEL), low = color(0x7d837c);
  const point = ([u, y], i) => {
    const out = 0.012 * Math.sin((i / 4) * Math.PI * 2), s = (u - RADIUS) / RADIUS, up = Math.max(0, y - FLOOR - UPRIGHT) / RADIUS;
    return door.at(u + s * out, y + up * out, -(i / n) * LONG);
  };
  for (let i = 0; i < n; i++) for (let k = 0; k + 1 < profile.length; k++) {
    const hollow = 0.76 + 0.3 * (0.5 + 0.5 * Math.sin(((i + 0.5) / 4) * Math.PI * 2)), shade = (p) => tone.clone().multiplyScalar(hollow).lerp(low, Math.max(0, 1 - (p[1] - FLOOR) / 0.5) * 0.5 * (0.7 + 0.6 * noise(i * 0.05)));
    const corners = [point(profile[k], i), point(profile[k + 1], i), point(profile[k + 1], i + 1), point(profile[k], i + 1)];
    const tones = [shade(profile[k]), shade(profile[k + 1]), shade(profile[k + 1]), shade(profile[k])];
    const uv = [[(i / n) * LONG, k * 0.2], [(i / n) * LONG, k * 0.2 + 0.2], [((i + 1) / n) * LONG, k * 0.2 + 0.2], [((i + 1) / n) * LONG, k * 0.2]];
    paint.blend(corners, tones, uv);
  }
  // Ends: columns of sheet under the arch. The door leaves stop 7 cm inside it and stand 2 cm proud of the frame.
  const far = segment([door.at(WIDTH, 0, -LONG)[0], door.at(WIDTH, 0, -LONG)[2]], [door.at(0, 0, -LONG)[0], door.at(0, 0, -LONG)[2]], -1);
  for (const [e, leaves] of [[door, true], [far, false]]) {
    for (let k = 0; k < 20; k++) {
      const [a, b] = [k, k + 1].map((i) => RADIUS - RADIUS * Math.cos((i / 20) * Math.PI)), [ya, yb] = [a, b].map((u) => FLOOR + arch(u - RADIUS));
      if (!leaves) facadePanel(e, "paint", a, b, DEEP, DEEP, ya, yb, color(DOOR));
      else {
        const [ia, ib] = [a, b].map((u) => FLOOR + (Math.abs(u - RADIUS) > RADIUS - 0.07 ? UPRIGHT * 0 - 0.55 : arch(u - RADIUS, 0.07)));
        facadePanel(e, "paint", a, b, ia, ib, ya, yb, color(FRAME));
      }
    }
    if (!leaves) continue;
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
      const [p, q] = [k, k + 1].map((i) => s * (0.012 + (RADIUS - 0.082) * Math.sin((i / 9) * Math.PI / 2))), [a, b] = p < q ? [p, q] : [q, p];
      facadePanel(e, "paint", RADIUS + a, RADIUS + b, DEEP, DEEP, FLOOR + arch(a, 0.07), FLOOR + arch(b, 0.07), color(DOOR), 0.02);
    }
    // Folded ribs of the upper panels, rail at mid height, hasp and lock.
    for (const s of [-1, 1]) {
      for (let k = 1; k < 6; k++) {
        const u = s * k * 0.175, top = FLOOR + arch(u, 0.16);
        fixtureBox(e, "paint", RADIUS + u, (FLOOR + 1.2 + top) / 2, 0.026, 0.02, top - FLOOR - 1.2, 0.012, 0x7f8e93);
      }
      fixtureBox(e, "paint", RADIUS + s * 0.545, FLOOR + 1.08, 0.035, 1.04, 0.09, 0.03, 0x84939a);
      fixtureBox(e, "paint", RADIUS + s * 0.035, FLOOR + 0.95, 0.034, 0.045, 2.05, 0.028, 0x84939a);
      for (const h of [0.35, 1.5]) fixtureBox(e, "paint", RADIUS + s * (RADIUS - 0.06 - (h > 1.2 ? 0.07 : 0)), FLOOR + h, 0.035, 0.05, 0.12, 0.03, 0x6a767b);
    }
    fixtureBox(e, "paint", RADIUS, FLOOR + 1.08, 0.065, 0.2, 0.05, 0.03, 0x4b3f37);
    fixtureBox(e, "paint", RADIUS + 0.02, FLOOR + 0.99, 0.075, 0.06, 0.08, 0.035, 0x3a3634);
  }
}

function logStore() {
  // Open side to the road, u from the south-east.
  const e = segment([79.5, 201.2], [74.35, 197.45], -1), w = e.len, DEPTH = 2.7;
  const foot = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
  const roof = (u, d) => mix(24.98, 24.62, u / w) - 0.07 * Math.sin((u / w) * Math.PI) + (d + 1.3) * 0.05;
  for (const [u, lean] of [[0.14, 0.02], [2.95, 0.05], [w - 1.5, 0.16], [w - 0.12, -0.05]]) {
    beam("timber", e.at(u + lean, foot(u, -0.12) - 0.3, -0.12), e.at(u, roof(u, -0.12) - 0.17, -0.12), 0.06, 0x8d8069, true);
  }
  for (const u of [0.14, w / 2, w - 0.12]) beam("timber", e.at(u, foot(u, -DEPTH + 0.1) - 0.3, -DEPTH + 0.1), e.at(u, roof(u, -DEPTH + 0.1) - 0.17, -DEPTH + 0.1), 0.06, 0x7c705c, true);
  // Poles along the store, in two lengths that follow the sag of the roof.
  for (const d of [-0.12, -1.35, -DEPTH + 0.1]) for (const [a, b] of [[-0.25, w / 2 + 0.1], [w / 2 - 0.1, w + 0.25]]) {
    beam("timber", e.at(a, roof(a, d) - 0.09, d), e.at(b, roof(b, d) - 0.09, d), 0.055, 0x8a7c67, true);
  }
  sheets(e, -0.35, w + 0.35, 0.28, -DEPTH - 0.2, roof, [[0xa7adab, 0.35], [0xb5b8b4, 0.2], [0x8e9694, 0.5], [0x6f8c7a, 0.3]], 72);
  for (const [u, d, s] of [[0.5, -0.3, 0.3], [1.9, -0.5, 0.34], [2.7, -1.7, 0.36], [3.9, -0.35, 0.3], [4.8, -1.2, 0.34], [5.9, -0.5, 0.32], [1.1, -2.2, 0.33], [5.2, -2.4, 0.3]]) {
    const [x, , z] = e.at(u, 0, d);
    rock(x, roof(u, d) + 0.015 + s * 0.2, z, s, s * 0.5, s * 0.8, u * 2.7, 0xa9a59b);
  }
  // Split beech behind the posts, held by crossed logs at both ends.
  const FRONT = -0.75, base = (u) => foot(u, FRONT - 0.2) + 0.03, top = (u) => base(u) + mix(1.62, 1.78, u / w) + 0.05 * Math.sin(u * 2.1);
  crib(e, 0.5, base(0.5), top(0.5), FRONT, 1.0, 741);
  crib(e, w - 0.42, base(w), top(w), FRONT, 1.0, 742);
  logPile(e, 0.82, w - 0.74, base, top, FRONT, 743, 0xa8957c, 1.0, true);
}

export function addTunnelYard() {
  thuja([69.7, 208], 10.8, 1.85, { seed: 84, tip: 0.72, wild: 0.3, tones: [0x33481f, 0x2e421c, 0x384e22, 0x30451e] }); // c1SbMG, spsYLz
  tunnel();
  logStore();
}
