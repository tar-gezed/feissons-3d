import { color, mix, seedRandom } from "../../core/utils.js";
import { archFace, beam, box, facadePanel, fittedBalcony, fixtureBox, openGlazing, segment, windowFrame } from "../primitives.js";
import { planesHeightAt } from "../roofs.js";
import { addJosephGarden } from "./josephSurroundings.js";
import { addBendCorner } from "./bendCorner.js";
import { addCouventGarden } from "./couventGarden.js";
import { addTunnelYard } from "./tunnelYard.js";
import { addChaletDrive } from "./chaletDrive.js";
import { addWoodYard } from "./woodYard.js";
import { addKitchenGardens } from "./kitchenGardens.js";
import { LEAN_TO_DROP, addJosephRoofs, josephRoofHeights } from "./josephRoofs.js";
import { boardWall } from "../facades/helpers.js";
import { bindBuildings, getBuildingContext } from "../context.js";

// Position along (east) and across (south) the walls of the building, as in josephRoofs.js.
const frameOf = (x, z) => [0.992 * (x + 90) + 0.1263 * (z - 225), 0.992 * (z - 225) - 0.1263 * (x + 90)];

/** Wall of old level planks, each with its own grey or brown and a little proud of its neighbours, cut by the slopes. */
function oldPlanks(e, low, high, seed) {
  const chance = (k) => Math.abs(Math.sin((k + seed) * 127.1) * 4375.85) % 1;
  const foot = Math.min(low(0), low(e.len)), head = Math.max(high(0), high(e.len));
  for (let y = foot, k = 0; y < head; k++) {
    const next = y + 0.15 + 0.09 * chance(k), d = 0.02 * chance(k + 50), tone = color([0xa99b88, 0x9c7a5e, 0x8f8474, 0xb0a08a][Math.floor(chance(k + 9) * 4)]).multiplyScalar(0.8 + 0.35 * chance(k + 31));
    // Where the plank meets the slope of the roof, it is sawn along it.
    const cuts = [0, e.len];
    for (const level of [y, next]) { const t = (level - high(0)) / (high(e.len) - high(0) || 1); if (t > 0 && t < 1) cuts.push(t * e.len); }
    cuts.sort((p, q) => p - q);
    for (let j = 1; j < cuts.length; j++) {
      const [a, b] = [cuts[j - 1], cuts[j]], [ha, hb] = [Math.min(next, high(a)), Math.min(next, high(b))];
      if (b - a > 0.01 && (ha > y + 0.005 || hb > y + 0.005)) facadePanel(e, "timber", a, b, y, y, Math.max(y, ha), Math.max(y, hb), tone, d, true);
    }
    y = next;
  }
}

export function addJosephBarn(ctx = null) {
  const { geo, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  const { planes, walls } = geo.josephBarn;
  const heights = josephRoofHeights();
  addJosephRoofs();
  for (const [x, z, foot, top] of [
    [-93.1, 220.3, 5.55, 7.69],
    [-87.25, 221.25, 6.02, 7.92],
  ]) {
    box("plaster", x, (foot + top) * 0.5, z, 0.52, top - foot, 0.47, -0.127, 0xbdb4a3);
    for (const h of [top, top + 0.145]) {
      box("stone", x, h, z, 0.64, 0.076, 0.59, -0.127, 0x9a8e79);
    }
    for (const [dx, dz] of [
      [-0.18, -0.15],
      [-0.18, 0.15],
      [0.18, -0.15],
      [0.18, 0.15],
    ]) {
      box("stone", x + dx, top + 0.073, z + dz, 0.071, 0.15, 0.068, -0.127, 0x9a8e79);
    }
  }

  // The survey also stores the faces between a tall piece and the lower roof beside it (geo.josephBarn.steps).
  // They repeat walls that are drawn below from the photographs; only the south wall of the east house, above the
  // roof of the barn, exists nowhere else.
  const eastHouse = segment([-80.956, 226.615], [-85.723, 226.008], 1);
  facadePanel(eastHouse, "plaster", 0, eastHouse.len, 0.203, 2.181, 2.563 - 0.08, 4.887 - 0.08, color(0xe6e2d6));
  addSouthFront(heights);
  for (const [from, to, surveyed] of walls) {
    let [a, b] = [from, to];
    if (surveyed === 5) continue;
    const [across, down] = frameOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    // Drawn by addSouthFront: the whole south front of the barn, one wall from corner to corner.
    const front = (surveyed === 2 || surveyed === 3) && down > 7.5;
    // The west wall of the lean-to runs up to that front; the survey gave its last metre to the barn.
    const k = front && across < -3.5 && Math.abs(b[1] - a[1]) > 0.1 ? 4 : surveyed;
    if (front && k !== 4) continue;
    if (front) [a, b] = [a, b].map(([x, z]) => [x, z, heights[4](x, z)]);
    // Sides of the lean-to against the barn and the chapel: their walls stand there.
    if (k === 4 && across > -2.5 && down < 12) continue;
    let e = segment(a, b, 1);
    if (e.len < 0.06) continue;
    const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
    let flip = false;
    for (const dist of [0.9, 1.8, 0.35]) {
      const hP = planesHeightAt(planes, mx + e.normal[0] * dist, mz + e.normal[1] * dist);
      const hM = planesHeightAt(planes, mx - e.normal[0] * dist, mz - e.normal[1] * dist);
      if ((hP !== null) !== (hM !== null)) { flip = hP !== null; break; }
      if (hP !== null && hM !== null && Math.abs(hP - hM) > 0.08) { flip = hP > hM; break; }
    }
    if (flip) e = segment(a, b, -1);
    // The roof of the north barn and the lean-to are lower than the surveyed planes (josephRoofs.js).
    const north = Math.min(a[1], b[1]) - 225 < -0.1273 * (90 + a[0]) - 10.5;
    const under = 0.08 + (k === 4 ? LEAN_TO_DROP : north && k < 2 ? 0.13 : 0);
    const [ha, hb] = [a[2] - under, b[2] - under];
    const y0 = Math.min(ha - 0.2, ground(a[0], a[1]) - 0.28);
    const y1 = Math.min(hb - 0.2, ground(b[0], b[1]) - 0.28);
    const frontal = e.normal[0] * -0.1263 + e.normal[1] * 0.992;
    const lowWing = k >= 4;
    const northGable = k < 2 && frontal < -0.66;
    const eastHouse = k === 1 && e.normal[0] > 0.79 && Math.min(a[1], b[1]) >= 216.18;
    if (northGable || eastHouse) {
      facadePanel(e, northGable ? "timber" : "plaster", 0, e.len, y0, y1, ha, hb, color(northGable ? 0x8d8173 : 0xe6e2d6));
      if (northGable) beam("timber", e.at(0, ha - 0.1, 0.15), e.at(e.len, hb - 0.1, 0.15), 0.119, 0x6d6254);
      continue;
    }
    const opening = k === 6 && frontal > 0.38 && e.len > 1.65;
    if (opening) {
      const foot = Math.max(y0, y1) + 0.07;
      const head = Math.min(ha, hb) - 0.14;
      facadePanel(e, "timber", 0, 0.21, y0, y0, ha, ha, color(0x62554a));
      facadePanel(e, "timber", e.len - 0.18, e.len, y1, y1, hb, hb, color(0x62554a));
      facadePanel(e, "timber", 0.2, e.len - 0.18, head, head, ha, hb, color(0x62554a));
      facadePanel(e, "paint", 0.18, e.len - 0.17, foot, foot, head, head, color(0x3e3329), -0.48);
      beam("timber", e.at(0.14, head, 0.075), e.at(e.len - 0.12, head, 0.075), 0.115, 0x68564a);
      const rnd = seedRandom(6293 + Math.round(a[0] * 113));
      for (let row = 0; row < 9; row++) {
        for (let j = 0.28; j < e.len - 0.2; ) {
          const r = 0.047 + rnd() * 0.065;
          const y = foot + 0.11 + row * 0.141 + (rnd() - 0.5) * 0.04;
          if (y + r < head) beam("timber", e.at(j, y, -0.43), e.at(j, y, -0.04 + rnd() * 0.055), r, 0x9e825f, true);
          j += r * 1.98;
        }
      }
      continue;
    }
    // Oct. 2024 Street View K6VuW5 (the owner's photo of 45 ruelle de la Chapelle), -q5yMr, J2ej4F
    // and _gWUoN: white render on the tall west house (piece 0); grey roughcast on the lower walls of
    // the middle block (piece 2) under exposed rubble and a boarded gable above the eaves (0.66 m);
    // weathered vertical boards over a rubble base on the south-east barn (piece 3).
    const band = (lo, hi, mat, shade) => {
      const ba = Math.max(y0, lo);
      const bb = Math.max(y1, lo);
      const ta = Math.min(ha, hi);
      const tb = Math.min(hb, hi);
      if (ta <= ba + 0.01 && tb <= bb + 0.01) return;
      facadePanel(e, mat, 0, e.len, ba, bb, Math.max(ta, ba), Math.max(tb, bb), color(shade));
    };
    if (k === 0 && frontal > 0.9) {
      band(-99, 2.0, "plaster", 0xe4e0d5);
      band(2.0, 99, "timber", color(0x7e4630).multiplyScalar(1.4));
    } else if (k === 0) facadePanel(e, "plaster", 0, e.len, y0, y1, ha, hb, color(0xe4e0d5));
    else if (k === 2) {
      // Roughcast up to the eaves (-q5yMr).
      band(-99, 0.66, "aged", 0xa9a79f);
      band(0.66, 99, "timber", color(0x7a6450).multiplyScalar(1.5));
    } else if (k === 3) {
      // Old lime render to 2.3 m, then rubble at the south corner, boards elsewhere
      // (Street View of the ruelle de la Chapelle, Oct. 2024).
      const split = Math.max(y0, y1) + 2.3;
      const corner = Math.min(e.len, 1.15);
      const atEnd = e.at(e.len, 0)[2] > e.at(0, 0)[2];
      band(-99, split, "aged", 0xdad5c6);
      if (Math.max(a[1], b[1]) < 231.5) band(split, 99, "timber", color(0x8e5e3a).multiplyScalar(1.75));
      else {
        const cut = atEnd ? e.len - corner : corner;
        const eave = (u) => mix(ha, hb, u / e.len);
        const panel = (u0, u1, mat, shade) => {
          if (u1 <= u0 + 0.01) return;
          facadePanel(e, mat, u0, u1, split, split, eave(u0), eave(u1), color(mat === "timber" ? 0x3a2a20 : shade));
          // Old boards nailed one by one, their feet broken off at different heights (57:1).
          if (mat === "timber") boardWall(e, u0, u1, (u) => split - 0.12 + 0.3 * Math.abs(Math.sin(u * 3.7)), (u) => eave(u) - 0.02, color(0x8e5c38).multiplyScalar(1.8), { width: 0.21, depth: 0.03, seed: 11, spread: 0.6, back: null });
        };
        panel(0, cut, atEnd ? "timber" : "stone", atEnd ? 0x8f6a52 : 0xb3ad9f);
        panel(cut, e.len, atEnd ? "stone" : "timber", atEnd ? 0xb3ad9f : 0x8f6a52);
      }
    } else if (lowWing) oldPlanks(e, (u) => mix(y0, y1, u / e.len), (u) => mix(ha, hb, u / e.len), Math.round(a[0] * 7));
    else facadePanel(e, "stone", 0, e.len, y0, y1, ha, hb, color(0xc4c5bf));
    // The grey cement band at the wall foot was a guess and read as a separate beige plinth; the
    // photographs show the rubble down to the ground, with the lime-washed chapel next to it.
  }
  const barn = segment([-95.0, 210.5], [-84.0, 211.9], 1);
  const grade = (e, u) => {
    const [x, , z] = e.at(u, 0, 0.14);
    return ground(x, z);
  };
  // West face of the middle block (-q5yMr, K6VuW5): an arched plank door on the ground storey and
  // a balcony with a metal railing across the first floor.
  {
    const w2 = segment([-95.9, 232.7], [-95.3, 226.5], 1);
    archFace(w2, 5.0, grade(w2, 5.0), 1.45, 2.35, "timber", 0x84868a, 0.19, "plaster");
    // Balcony on the south half of that front, at the arch springing level (-q5yMr) and seen from
    // the lane in K6VuW5: slab on brackets, dark slatted railing, glazed door behind.
    const deck = -3.9;
    const a = 0.25;
    const b = 3.85;
    const depth = 1.05;
    const rail = color(0x8c867a).multiplyScalar(1.45);
    fixtureBox(w2, "plaster", (a + b) / 2, deck - 0.08, depth / 2, b - a, 0.16, depth, 0xb9b5aa);
    for (const h of [0.1, 0.95]) fixtureBox(w2, "timber", (a + b) / 2, deck + h, depth - 0.03, b - a, 0.06, 0.06, rail);
    for (const u of [a, b]) for (const h of [0.1, 0.95]) fixtureBox(w2, "timber", u, deck + h, depth / 2, 0.06, 0.06, depth, rail);
    for (let u = a + 0.06; u <= b - 0.05; u += 0.12) fixtureBox(w2, "timber", u, deck + 0.52, depth - 0.03, 0.075, 0.84, 0.022, rail);
    for (const u of [a, b]) for (let d = 0.08; d < depth - 0.08; d += 0.12) fixtureBox(w2, "timber", u, deck + 0.52, d, 0.022, 0.84, 0.075, rail);
    for (const u of [a + 0.3, (a + b) / 2, b - 0.3]) fixtureBox(w2, "timber", u, deck - 0.26, depth * 0.45, 0.12, 0.22, depth * 0.9, 0x4f4237);
    openGlazing(w2, 2.05, deck + 1.02, 0.82, 1.95, 0x6b5444, true);
    // White house, south front on the lane (K6VuW5): a terrace on a rubble wall with a slatted
    // railing, an entrance door and a shuttered window on the ground floor, a first-floor balcony
    // across the front, a shuttered window under the boarded gable.
    {
      const S0 = segment([-98.6, 224.2], [-95.1, 224.5], -1);
      const L = S0.len;
      const floor = -4.55;
      const wood = color(0x7f7064).multiplyScalar(1.3);
      const shut = color(0x9a5c36).multiplyScalar(1.35);
      const td = 2.0;
      const lane = Math.min(grade(S0, 0.3), grade(S0, L - 0.3)) - 0.15;
      const tw = segment(
        S0.at(-0.15, 0, 0).filter((_, i) => i !== 1),
        S0.at(-0.15, 0, td).filter((_, i) => i !== 1),
        1
      );
      fixtureBox(S0, "stone", L / 2 - 0.075, (floor + lane - 0.3) / 2, td - 0.15, L + 0.15, floor - lane + 0.3, 0.3, 0xa9a295);
      fixtureBox(tw, "stone", td / 2, (floor + lane - 0.3) / 2, -0.15, td, floor - lane + 0.3, 0.3, 0xa9a295);
      fixtureBox(S0, "plaster", L / 2, floor - 0.05, td / 2, L, 0.1, td, 0xa8a49b);
      const slats = (e, u0, u1, d, h0) => {
        for (const h of [h0 + 0.08, h0 + 0.92]) fixtureBox(e, "timber", (u0 + u1) / 2, h, d, u1 - u0, 0.07, 0.07, wood);
        for (let u = u0 + 0.05; u <= u1 - 0.04; u += 0.11) fixtureBox(e, "timber", u, h0 + 0.5, d, 0.08, 0.86, 0.025, wood);
      };
      slats(S0, 0, L, td - 0.1, floor);
      slats(tw, 0.05, td, 0.12, floor);
      fixtureBox(S0, "timber", L * 0.68, floor + 1.01, 0.06, 0.9, 2.02, 0.14, 0x6b4630);
      fixtureBox(S0, "iron", L * 0.68 + 0.29, floor + 0.99, 0.145, 0.06, 0.11, 0.04, 0x625951);
      windowFrame(S0, L * 0.24, floor + 1.45, 0.62, 0.85, color(shut), true);
      fittedBalcony(S0, L / 2, floor + 2.75, L - 0.2, 0.95, wood);
      openGlazing(S0, L * 0.66, floor + 2.75 + 0.98, 0.78, 1.85, 0x6b4630, true);
      windowFrame(S0, L * 0.24, floor + 2.75 + 1.15, 0.6, 0.9, color(shut), true);
      windowFrame(S0, L * 0.5, 1.25, 0.62, 0.82, color(shut), true);
    }
    // White house, south end of its west front (-q5yMr): a high and a low shuttered window.
    {
      const ws = segment([-98.6, 224.2], [-98.2, 221.05], 1);
      const L = ws.len;
      windowFrame(ws, L * 0.55, 1.0, 0.66, 0.95, color(0x5c4a3c), true);
      windowFrame(ws, L * 0.5, -2.0, 0.7, 1.0, color(0x3d3a36), true);
    }
    // Front lean-to (piece 4) on the lane, K6VuW5: a weathered plank door in its log wall with a
    // small white notice beside it.
    const w4 = segment([-94.6, 236.9], [-95.05, 233.75], 1);
    const g4 = grade(w4, 1.35);
    fixtureBox(w4, "timber", 1.35, g4 + 0.95, 0.06, 0.95, 1.9, 0.07, 0x6a5c4c);
    for (let k = 0; k < 6; k++) fixtureBox(w4, "timber", 1.35 - 0.4 + k * 0.16, g4 + 0.95, 0.1, 0.012, 1.86, 0.015, 0x4a3f34);
    for (const h of [0.35, 1.55]) fixtureBox(w4, "timber", 1.35, g4 + h, 0.105, 0.9, 0.12, 0.03, 0x5e5244);
    fixtureBox(w4, "paint", 2.15, g4 + 1.5, 0.07, 0.3, 0.24, 0.015, 0xeeebe3);
    // Tall west house: shuttered windows on its rendered west front.
    const w0 = segment([-98.2, 221.05], [-97.63, 216.58], 1);
    for (const f of [0.28, 0.72]) windowFrame(w0, w0.len * f, 0.15, 0.66, 1.02, color(0x7a6250), true);
    windowFrame(w0, w0.len * 0.5, -2.35, 0.55, 0.62, color(0x7a6250), false);
  }
  const head = 3.54;
  const infill = (a, b, material, shade, offset) => {
    facadePanel(barn, material, a, b, grade(barn, a) - 0.11, grade(barn, b) - 0.11, head, head, color(shade), offset);
  };
  infill(5.85, 10.25, "block", 0xcbc5b5, 0.083);
  infill(3.08, 5.84, "timber", 0x8e8174, 0.081);
  for (const u of [0.44, 3.08, 5.85, 10.25]) {
    beam("timber", barn.at(u, grade(barn, u) - 0.09, 0.118), barn.at(u, head + 0.065, 0.118), 0.165, 0x655648);
  }
  beam("timber", barn.at(0.42, head, 0.105), barn.at(10.27, head, 0.105), 0.137, 0x706052);
  beam("timber", barn.at(3.17, grade(barn, 3.17) + 0.22, 0.12), barn.at(5.76, head - 0.21, 0.12), 0.1, 0x7a6c5e);
  fixtureBox(barn, "paint", 1.82, head - 0.55, 0.151, 1.61, 0.94, 0.063, 0x9ba6a7);
  fixtureBox(barn, "timber", 1.82, head - 1.055, 0.166, 1.76, 0.105, 0.077, 0x75695e);
  fixtureBox(barn, "paint", 2.14, head - 1.56, 0.139, 0.41, 0.7, 0.052, 0x739482);
  for (const u of [1.5, 4.42, 7.65, 10.1]) {
    const y = u < 6.0 ? 4.18 + u * 0.508 : 7.15 - (u - 6) * 0.5;
    beam("timber", barn.at(u, y - 0.12, -0.06), barn.at(u, y - 0.16, 0.32), 0.106, 0x726457);
  }
  const facade = segment([-80.0, 216.3], [-81.154, 226.59], 1);
  const deck = 0.13;
  const from = 1.45;
  const end = 9.47;
  const depth = 0.94;
  fixtureBox(facade, "plaster", (from + end) * 0.5, deck - 0.081, depth * 0.5, end - from, 0.16, depth, 0xcac0ac);
  for (const lift of [0.22, 0.5, 0.81]) {
    fixtureBox(facade, "iron", (from + end) * 0.5, deck + lift, depth - 0.03, end - from, 0.034, 0.036, 0xa8ada0);
  }
  for (let u = from; u <= end + 0.01; u += (end - from) / 7) {
    fixtureBox(facade, "iron", u, deck + 0.43, depth - 0.03, 0.041, 0.87, 0.042, 0x989e91);
  }
  for (const u of [from, end]) {
    fixtureBox(facade, "iron", u, deck + 0.81, depth * 0.49, 0.04, 0.034, depth, 0xa8ada0);
    fixtureBox(facade, "iron", u, deck + 0.42, 0.055, 0.04, 0.841, 0.04, 0xa8ada0);
  }
  for (const [u, span] of [
    [2.89, 1.36],
    [7.59, 1.28],
  ]) {
    windowFrame(facade, u, deck + 1.44, span, 1.23, color(0x81634c), true);
  }
  openGlazing(facade, 5.17, deck + 1.03, 0.75, 1.88, 0x87684d, true);
  for (const u of [5.61, 7.97]) {
    const base = grade(facade, u);
    if (base < deck - 1.63) openGlazing(facade, u, deck - 1.03, 0.71, 1.61, 0x846952, true);
  }
  for (const u of [from + 0.06, 4.69, 9.35]) {
    beam("iron", facade.at(u, deck - 0.63, 0.045), facade.at(u, deck - 0.15, depth * 0.79), 0.071, 0x8b877d);
  }
  addJosephGarden();
  addKitchenGardens();
  addCouventGarden();
  addTunnelYard();
  addBendCorner();
  addWoodYard();
  addChaletDrive();
  addSaintJosephBarnFront(ctx);
}

/**
 * South front of the lower barn, over the lean-to and the chapel (K6VuW5, okPx8e, Oct. 2024): one flat wall from the
 * downpipe to the east corner. Lime render below, rubble above it, planks in the middle, boarded gable. The zones meet
 * edge to edge: nothing is laid over anything else.
 */
function addSouthFront(heights) {
  const { ground } = getBuildingContext();
  const e = segment([-95.9, 232.7], [-83.3, 234.3], -1);
  const SILL = 0.2, PEAK = 6.61;
  const roof = (u) => {
    const [x, , z] = e.at(u, 0);
    return Math.min(heights[2](x, z), heights[3](x, z)) - 0.06;
  };
  const foot = (u) => {
    const [x, , z] = e.at(u, 0, 0.1);
    return ground(x, z) - 0.28;
  };
  // The render ends in a broken line where it fell off the stones.
  const broken = (u) => -1.95 + 0.16 * Math.sin(u * 1.3 + 0.4) + 0.07 * Math.sin(u * 4.1) + 0.05 * Math.sin(u * 11.3 + 1);
  const zones = [
    // from, to, lower edge, material, tint
    [0, 5.7, broken, "stone", 0xb3ad9f],
    [5.7, 10.05, () => -2.2, "timber", 0x8e5236],
    [10.05, 11, () => -1.15, "timber", 0x5a4136],
    [11, e.len, (u) => broken(u) - 0.9, "stone", 0xb3ad9f],
  ];
  for (const [from, to, edge, material, tint] of zones) {
    const n = material === "stone" ? Math.round((to - from) / 0.14) : 1;
    for (let i = 0; i < n; i++) {
      const a = mix(from, to, i / n), b = mix(from, to, (i + 1) / n);
      facadePanel(e, "aged", a, b, foot(a), foot(b), edge(a), edge(b), color(0xd2cdbf));
      if (material === "stone") facadePanel(e, material, a, b, edge(a), edge(b), SILL, SILL, color(tint));
    }
    if (material !== "stone") facadePanel(e, material, from, to, edge(from), edge(to), SILL, SILL, color(tint));
  }
  facadePanel(e, "timber", 0, PEAK, SILL, SILL, roof(0), roof(PEAK), color(0x7e5238).multiplyScalar(1.35));
  facadePanel(e, "timber", PEAK, e.len, SILL, SILL, roof(PEAK), roof(e.len), color(0x7e5238).multiplyScalar(1.35));
  beam("timber", e.at(0, SILL, 0.05), e.at(e.len, SILL, 0.05), 0.1, 0x5e4838, false, 0.13);
  windowFrame(e, 5.2, 1.22, 0.62, 1.0, color(0x8a7560), false);
  windowFrame(e, 6.15, -1.4, 0.6, 0.85, color(0x76624f), false);
  windowFrame(e, 8.05, -1.72, 0.56, 0.7, color(0x76624f), false);
  windowFrame(e, 2.4, -4.45, 0.55, 0.8, color(0x76624f), false);
}

export function addSaintJosephBarnFront(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  // South-facing gable of the upper barn, behind the lower lean-to roofs.
  const at = (u, v) => [-90 + 0.992 * u - 0.1263 * v, 225 + 0.1263 * u + 0.992 * v];
  const e = segment(at(-8.22, 0.48), at(8.51, 0.48), -1);
  // Gable top and verge follow the LiDAR roof planes of geo.josephBarn sampled on the gable line: the
  // former analytic slope stood up to 0.4 m above the real planes, so the gable boards rose out of the
  // east slope and the verge rafters showed as blocks on the roof (owner's review, 22 Nov 2026).
  const heights = josephRoofHeights();
  const roof = (u) => {
    const [x, , z] = e.at(u + 8.22, 0, 0.06);
    return Math.min(heights[0](x, z), heights[1](x, z)) - 0.07;
  };
  const balcony = segment(at(-8.65, -7.12), at(-8.65, -0.56), -1);
  // Only the north part of the west front carries this balcony (-q5yMr shows bare render with two
  // windows and a small metal balcony on its south part).
  fittedBalcony(balcony, balcony.len * 0.24, 0.88, balcony.len * 0.4, 0.72, 0x8c8271);
  // Downpipe: K6VuW5 shows it down the north-west corner of the tall rubble block (piece 2), not at
  // the white house, where it stood detached from the wall.
  const corner = [-95.72, 232.8];
  beam("zinc", [corner[0], ground(...corner) + 0.05, corner[1]], [corner[0], 0.52, corner[1]], 0.062, 0x929b96, true);
  const gable = (lo, hi, base, mat, shade, depth = 0) => {
    const cuts = [lo, ...(-0.75 > lo && -0.75 < hi ? [-0.75] : []), hi];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1];
      const b = cuts[i];
      facadePanel(e, mat, a + 8.22, b + 8.22, base, base, roof(a), roof(b), color(shade), depth);
    }
  };
  // The left rubble panel started at u = -8.22 (x = -98.2), over the white rendered house (piece 0):
  // it stops at its east wall now (x = -95.0).
  // The upper barn gable starts at the east wall of the white house (u = -5.37, x = -95.33): it
  // used to run on over the white house and stood above its roof.
  // The gable stops at u = 4.46 (x = -85.6): east of it the white east house runs on 1.1 m further
  // south under the same roof, so a gable there stood inside its roof slope (owner's review). The
  // house's own south wall above the barn roof is the plaster step face of geo.josephBarn.
  facadePanel(e, "stone", -5.37 + 8.22, -2.35 + 8.22, 0.86, 0.86, 4.28, 4.28, color(0x989084));
  facadePanel(e, "timber", 5.87, 12.68, 1.36, 1.36, 4.28, 4.28, color(0x523e34));
  gable(-5.37, 4.46, 4.28, "timber", 0x4d3930);

  for (const [u, y, w, h] of [
    [-1.23, 2.53, 1.45, 1.56],
    [1.0, 2.55, 1.72, 1.46],
    [1.45, 5.16, 0.76, 1.14],
  ]) {
    windowFrame(e, u + 8.22, y, w, h, color(0x715748), false);
  }
  for (const u of [-2.25, -0.12, 2.18, 3.1, 4.33]) {
    fixtureBox(e, "timber", u + 8.22, 3.49, 0.19, 0.17, 1.6, 0.19, 0x695041);
  }
  beam("timber", e.at(5.9, 3.52, 0.19), e.at(12.68, 3.52, 0.19), 0.19, 0x795b44);
}
