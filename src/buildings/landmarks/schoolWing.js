// School wing of the town hall and its timber terrace, rebuilt from the panoramas of October 2024: baU4kl, NUKbr1,
// ivCDTt, 50X9Ev, C3051e, qFhOdK (valley side), UvUQ2P, n21lfl (street side), and the PCRS orthophoto for the plan.
import { color, mix } from "../../core/utils.js";
import { paintedWheelchair } from "./hallYard.js";
import { letterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { BAY_WALL } from "../../world/carPark.js";
import { pierceWall, wallQuad } from "../openings.js";
import { flag } from "./townHallSigns.js";
import { beam, box, facadePanel, fixtureBox, polygonSurface, roofSurface, segment } from "../primitives.js";
import { pinned, signBoard } from "../signBoards.js";

const DECK = 55.5, LARCH = color(0xd08636).multiplyScalar(2.2), WEATHERED = 0x9c9385, GALVANISED = 0xb4babb, CONCRETE = 0xcac7bd;
/** Valley edge of the terrace, from the school to the east corner. */
const EDGE = [[-34.15, 23.8], [-10.1, 18.35]];
/** Along that edge: the four round posts of the porch, the open part under the deck, the lattice of the cellar. */
const POSTS = [1.55, 5.0, 7.1, 10.4], OPEN_END = 10.95, LATTICE_END = 20.9;

const flat = (p) => [p[0], p[2]];

/** Guard of galvanised posts and wire mesh, `height` over the deck; the posts are bolted on the edge beam. */
function meshGuard(e, u0, u1, height = 1.55) {
  const n = Math.max(1, Math.round((u1 - u0) / 1.65)), d = 0.03;
  for (let i = 0; i <= n; i++) {
    const u = mix(u0, u1, i / n);
    beam("zinc", e.at(u, DECK - 0.36, d), e.at(u, DECK + height, d), 0.045, GALVANISED);
  }
  for (const h of [0.08, height]) beam("zinc", e.at(u0, DECK + h, d), e.at(u1, DECK + h, d), h > 1 ? 0.045 : 0.014, GALVANISED);
  const run = (height - 0.08) * 0.62, step = 0.15;
  for (let u = u0 - run; u < u1; u += step) {
    // Each wire is cut where it meets the end posts.
    const a = Math.max(0, (u0 - u) / run), b = Math.min(1, (u1 - u) / run);
    if (b - a < 0.02) continue;
    for (const flip of [false, true]) {
      const y = (t) => DECK + mix(0.08, height, flip ? 1 - t : t);
      beam("zinc", e.at(u + run * a, y(a), d), e.at(u + run * b, y(b), d), 0.007, 0x9ca3a4);
    }
  }
}

/** Glazing in its opening: `leaves` sashes with grey-brown frames. */
function glazing(e, { u0, u1, y0, y1 }, leaves, depth = 0.14, frame = 0x6f6458) {
  const w = (u1 - u0) / leaves, y = (y0 + y1) / 2, h = y1 - y0;
  facadePanel(e, "glass", u0, u1, y0, y0, y1, y1, color(0x5f676b), -depth - 0.03);
  for (const s of [y0 + 0.04, y1 - 0.04]) fixtureBox(e, "timber", (u0 + u1) / 2, s, -depth, u1 - u0, 0.08, 0.07, frame);
  for (let i = 0; i <= leaves; i++) fixtureBox(e, "timber", Math.min(u1 - 0.04, Math.max(u0 + 0.04, u0 + w * i)), y, -depth, i % leaves ? 0.12 : 0.08, h - 0.16, 0.07, frame);
}

/** Terrace on posts: planks, edge beam, guard, main beams, lattice and concrete wall of the cellar. */
function terrace(hall, foot, front) {
  const { batches, ground } = getBuildingContext();
  const e = segment(...EDGE, -1);
  const north = [-36.05, 14.45], wall = segment(foot, front, -1);
  const planks = [EDGE[0], EDGE[1], hall[2], hall[3], front, foot, flat(wall.at(0, 0, 0)), north];
  const beside = segment(north, EDGE[0], -1), east = segment(EDGE[1], hall[2], -1);
  // The strip along the west wall narrows down to the parking.
  const strip = [-35.38, 14.3];
  planks.splice(6, 1, strip);
  polygonSurface(planks, batches.timber, color(WEATHERED), () => DECK);
  polygonSurface([EDGE[0], flat(e.at(OPEN_END + 0.2, 0, 0)), front, foot, strip, north], batches.timber, color(0x6f6357), () => DECK - 0.05, true);
  for (const s of [e, beside, east]) facadePanel(s, "timber", 0, s.len, DECK - 0.27, DECK - 0.27, DECK + 0.005, DECK + 0.005, color(0xb0a898), 0.02, true);
  const inner = segment(EDGE[1], EDGE[0], -1);
  facadePanel(inner, "timber", inner.len - OPEN_END, inner.len, DECK - 0.27, DECK - 0.27, DECK - 0.05, DECK - 0.05, color(0x85796a), 0.05, true);
  meshGuard(e, 0.03, e.len - 0.03);
  meshGuard(east, 0.03, east.len - 0.1);
  meshGuard(beside, 0.1, beside.len - 0.03, 1.02);

  // Pairs of beams from the wall to the edge, each on its square post.
  for (const u of POSTS) {
    for (const s of [-0.13, 0.13]) beam("timber", e.at(u + s, DECK - 0.4, -2.6), e.at(u + s, DECK - 0.4, 0.16), 0.12, 0x8d8172, false, 0.25);
    const [x, , z] = e.at(u, 0, -0.7), y = ground(x, z) - 0.2;
    box("timber", x, (y + DECK - 0.53) / 2, z, 0.2, DECK - 0.53 - y, 0.2, e.yaw, 0x857a6c);
  }
  for (const d of [-0.9, -1.75]) beam("timber", e.at(0.1, DECK - 0.16, d), e.at(OPEN_END, DECK - 0.16, d), 0.1, 0x7a6e60, false, 0.2);

  // Concrete wall of the cellar: low under the lattice, up to the deck at its east end.
  const low = (s) => (u) => {
    const [x, , z] = s.at(u, 0, 0.15);
    return ground(x, z) - 0.25;
  };
  const tone = color(CONCRETE), sill = 54.45;
  pierceWall(e, "aged", { from: OPEN_END, to: LATTICE_END, low: low(e), high: sill, shade: tone });
  pierceWall(e, "aged", { from: LATTICE_END, low: low(e), high: DECK - 0.27, shade: tone });
  pierceWall(east, "aged", { low: low(east), high: DECK - 0.27, shade: tone });
  const back = segment(front, flat(e.at(OPEN_END, 0, 0)), -1);
  pierceWall(back, "aged", { low: low(back), high: DECK - 0.27, shade: tone });
  fixtureBox(e, "aged", (OPEN_END + LATTICE_END) / 2, sill - 0.02, -0.2, LATTICE_END - OPEN_END, 0.13, 0.58, 0xd9d6cb);
  // Dark cellar behind the slats.
  const cellar = segment(flat(e.at(OPEN_END, 0, -0.5)), flat(e.at(LATTICE_END, 0, -0.5)), -1);
  facadePanel(cellar, "timber", 0, cellar.len, sill, sill, DECK - 0.05, DECK - 0.05, color(0xb87a3c).multiplyScalar(2.2));
  const floor = sill + 0.05, head = DECK - 0.29, h = head - floor;
  for (let i = 0; i <= 3; i++) {
    const u = mix(OPEN_END + 0.12, LATTICE_END - 0.1, i / 3);
    fixtureBox(e, "timber", u, (floor + head) / 2 + 0.01, -0.06, 0.2, h + 0.02, 0.2, 0x8a7e6f);
    if (i === 3) break;
    const a = u + 0.1, b = mix(OPEN_END + 0.12, LATTICE_END - 0.1, (i + 1) / 3) - 0.1;
    for (const y of [floor + 0.03, head - 0.03]) fixtureBox(e, "timber", (a + b) / 2, y, -0.05, b - a, 0.06, 0.05, 0x9a8d7c);
    for (let v = a - h; v < b; v += 0.175) {
      const p = Math.max(0, (a - v) / h), q = Math.min(1, (b - v) / h);
      if (q - p < 0.06) continue;
      for (const [flip, d] of [[false, -0.045], [true, -0.057]]) {
        const y = (t) => mix(floor, head, flip ? 1 - t : t);
        beam("timber", e.at(v + h * p, y(p), d), e.at(v + h * q, y(q), d), 0.044, 0xcfc6b6, false, 0.012);
      }
    }
  }
  return e;
}

/** Bay reserved beside the school: pickets on its walls, wheelchair painted on the asphalt, no-parking sign. */
function reservedBay() {
  for (let i = 1; i < BAY_WALL.length; i++) {
    const [a, b] = [BAY_WALL[i - 1], BAY_WALL[i]], e = segment(a, b, -1), d = -0.16, n = Math.round(e.len / 0.17);
    const top = (u) => mix(a[2], b[2], u / e.len);
    for (const h of [0.22, 0.74]) beam("timber", e.at(0, a[2] + h, d - 0.04), e.at(e.len, b[2] + h, d - 0.04), 0.045, 0x6f675c);
    for (let k = 0; k < n; k++) {
      const u = (e.len * (k + 0.5)) / n, r = (k * 7 + i) % 5;
      fixtureBox(e, "timber", u, top(u) + 0.5 + r * 0.008, d, 0.095, 0.96, 0.025, [0x8f877b, 0x837b6f, 0x978f83, 0x7c7468, 0x8a8276][r]);
    }
  }
  const post = segment(BAY_WALL[1], BAY_WALL[2], 1), u = post.len * 0.45, y = 56.95;
  beam("zinc", post.at(u, 55.5, 0.27), post.at(u, y + 0.28, 0.27), 0.022, GALVANISED, true);
  signBoard("noParking", post, u, y, 0.3, { scale: 0.77, rear: 0x8f9596 });
  signBoard("saufPmr", post, u, y - 0.36, 0.3, { rear: 0x8f9596 });
  // Wheelchair, painted flat; the driver reads it from the street.
  paintedWheelchair([-39.75, 11.55], 0.86, 0.5);
}

export function addSchoolWing(roof, hall) {
  const { ground } = getBuildingContext();
  const [sx, sz, px, pz, sy] = roof;
  const height = (x, z) => sy + px * (x - sx) + pz * (z - sz), under = (x, z) => height(x, z) - 0.117;
  // The wing and its roof stop at the west wall of the town hall (PCRS).
  const [corner0, , , corner3] = hall;
  const party = (d) => [mix(corner0[0], corner3[0], d), mix(corner0[1], corner3[1], d)];
  // Porch in front of the glazed wall: the roof goes on 2.6 m over the terrace.
  const northWest = [-36.55, 9.06], southWest = [-33.95, 21.05], southEast = [-23.95, 18.62];
  const eave = [[-36.93, 8.8], party(-0.045), corner3, [-23.3, 21.35], [-33.62, 23.88]];
  roofSurface(eave, height, "slate", color(0x747a7a));
  roofSurface(eave, under, "timber", color(LARCH), true);
  // Folded metal edge on the three free sides, closed on the porch side too.
  for (const [a, b] of [[2, 3], [3, 4], [4, 0], [0, 1]]) {
    const [p, q] = [eave[a], eave[b]], out = segment(p, q, -1), inside = segment(q, p, -1);
    const top = (c) => height(...c) + 0.03;
    facadePanel(out, "paint", 0, out.len, top(p) - 0.42, top(q) - 0.42, top(p), top(q), color(0x5f635d), 0.03);
    facadePanel(inside, "paint", 0, inside.len, top(q) - 0.42, top(p) - 0.42, top(q) - 0.12, top(p) - 0.12, color(0x4d514b), 0);
  }

  // Half-round gutter on the street with its hooks, downpipe at the corner of the town hall.
  const lip = segment(eave[0], eave[1], 1), drop = (u) => height(...flat(lip.at(u, 0, 0))) - 0.1, steel = 0x8f9591;
  beam("zinc", lip.at(-0.04, drop(0), 0.1), lip.at(lip.len, drop(lip.len), 0.1), 0.068, steel, true);
  for (let u = 0.25; u < lip.len; u += 0.6) beam("zinc", lip.at(u, drop(u) + 0.075, 0.03), lip.at(u, drop(u) + 0.075, 0.17), 0.012, steel, false, 0.02);
  const pipe = [[lip.len - 0.12, drop(lip.len) - 0.05, 0.1], [lip.len - 0.14, drop(lip.len) - 0.3, 0.06], [lip.len - 0.18, drop(lip.len) - 0.55, -0.2], [lip.len - 0.18, 55.34, -0.2]];
  for (let k = 1; k < pipe.length; k++) beam("zinc", lip.at(...pipe[k - 1]), lip.at(...pipe[k]), 0.045, steel, true);

  // Street side: a porch of corrugated sheet comes out to the eave, its door on the west flank; red-brown boards set
  // back on a corrugated skirt before it, open bay of the bicycles after it.
  const street = segment(northWest, corner0, 1), bay = 7.6, recess = 1.55, setback = 0.9, base = 55.0, skirt = 56.2;
  const corner = (u, d) => flat(street.at(u, 0, d));
  const depth = Math.hypot(corner3[0] - corner0[0], corner3[1] - corner0[1]);
  const top = (e) => (u) => under(...flat(e.at(u, 0, 0)));
  const strips = (e, mat, u0, u1, low, shade, shift = 0, flatBoards = false) => {
    const n = Math.max(1, Math.ceil((u1 - u0) / 1.2)), high = top(e);
    for (let k = 0; k < n; k++) {
      const p = mix(u0, u1, k / n), q = mix(u0, u1, (k + 1) / n);
      facadePanel(e, mat, p, q, low, low, high(p), high(q), shade, shift, flatBoards);
    }
  };
  const corrugated = (e, u0, u1, low, high, shift = 0.02) => {
    // Galvanised waves of 9 cm, eight faces each.
    const n = Math.max(1, Math.round((u1 - u0) / 0.09)), steps = 6, tone = color(0xa9b0ae), d = (k) => shift + 0.011 * (1 + Math.cos((2 * Math.PI * k) / steps));
    for (let k = 0; k < n * steps; k++) {
      const [a, b] = [mix(u0, u1, k / (n * steps)), mix(u0, u1, (k + 1) / (n * steps))];
      wallQuad(e, "paint", [[a, low, d(k)], [b, low, d(k + 1)], [b, high, d(k + 1)], [a, high, d(k)]], [(a + b) / 2, (low + high) / 2, 5], tone);
    }
  };
  const boards = color(0xc87c34).multiplyScalar(2.4);
  const entry = segment(corner(0.13, -setback), corner(4.0, -setback), 1), flankWest = segment(corner(4.0, -setback), corner(4.0, 0), 1);
  strips(entry, "timber", 0, entry.len, skirt, boards, 0, true);
  strips(street, "timber", 4.0, bay, 58.2, boards);
  corrugated(entry, 0, entry.len, base, skirt);
  corrugated(street, 4.0, bay, base, 58.25, 0.01);
  strips(flankWest, "timber", 0, flankWest.len, base, color(0x3f4038));
  fixtureBox(flankWest, "timber", 0.45, 56.62, 0.03, 0.8, 2.1, 0.05, 0x4c4a3c);
  fixtureBox(flankWest, "glass", 0.45, 57.0, 0.058, 0.36, 0.42, 0.01, 0x4d5a5e);
  fixtureBox(flankWest, "iron", 0.12, 56.6, 0.08, 0.03, 0.16, 0.05, 0xa7adab);
  const u0 = 0.13, pane = { u0: 2.68, u1: 3.22, y0: 56.95, y1: 57.95 };
  fixtureBox(entry, "glass", 2.95 - u0, 57.45, 0.012, 0.44, 0.9, 0.02, 0x59626a);
  for (const s of [-1, 1]) {
    fixtureBox(entry, "timber", 2.95 - u0 + s * 0.255, 57.45, 0.03, 0.07, 1.04, 0.07, 0x4a3a30);
    fixtureBox(entry, "timber", 2.95 - u0, s > 0 ? pane.y1 : pane.y0, 0.03, 0.58, 0.07, 0.07, 0x4a3a30);
  }
  fixtureBox(entry, "paint", 1.65, 57.0, 0.035, 0.86, 0.62, 0.05, 0xd8b98a);
  for (const [k, [u, y]] of [[1.4, 57.1], [1.65, 57.12], [1.9, 57.08]].entries()) pinned(k + 2, entry, u, y, 0.061, 0.19);
  fixtureBox(entry, "iron", 2.1, 58.1, 0.1, 0.22, 0.1, 0.12, 0x2f3130);
  // Walls of the open bay.
  const reveal = segment(corner(bay, 0), corner(bay, -recess), 1), rear = segment(corner(bay, -recess), party(recess / depth), 1);
  strips(rear, "timber", 0, rear.len, base, color(0xbc7838).multiplyScalar(2));
  const L = street.len, back = street;
  {
    // Horizontal boards with round black portholes, the book cupboard, the green defibrillator box, two bicycles.
    const x0 = bay + 0.05, x1 = L - 0.05, d = -recess + 0.05;
    const [gx, , gz] = back.at((x0 + x1) / 2, 0, 0.1), floor = ground(gx, gz) + 0.04;
    fixtureBox(back, "plaster", (x0 + x1) / 2, floor - 0.2, -recess / 2 + 0.05, x1 - x0 + 0.3, 0.4, recess + 0.1, 0x8f8e8a);
    const rows = Math.ceil((58.2 - floor - 0.3) / 0.16);
    for (let k = 0; k < rows; k++) fixtureBox(back, "timber", (x0 + x1) / 2, floor + 0.38 + k * 0.16, d, x1 - x0, 0.15, 0.03, color(0xd48c48).multiplyScalar(0.85 + 0.25 * (((k * 7) % 5) / 4)));
    corrugated(back, x0, x1, floor, floor + 0.3, d + 0.01);
    for (const [u, y] of [[8.2, floor + 1.95], [8.75, floor + 1.0], [9.5, floor + 1.25]]) {
      for (const [r, off, tint] of [[0.29, 0.04, 0x3a3936], [0.235, 0.055, 0x15171a]]) beam("iron", back.at(u, y, d), back.at(u, y, d + off), r, tint, true);
    }
    fixtureBox(back, "timber", 9.05, floor + 1.85, d + 0.13, 0.5, 0.85, 0.24, 0xa5683f);
    for (const s of [-1, 1]) fixtureBox(back, "glass", 9.05 + s * 0.12, floor + 1.88, d + 0.26, 0.16, 0.62, 0.02, 0x5d6a6e);
    fixtureBox(back, "paint", 7.98, floor + 1.35, d + 0.1, 0.42, 0.42, 0.16, 0x2f8f57);
    // Its window over the case, the handle and the hinge of the lid.
    fixtureBox(back, "paint", 7.98, floor + 1.38, d + 0.184, 0.27, 0.23, 0.008, 0x1d2a24);
    fixtureBox(back, "paint", 7.98, floor + 1.37, d + 0.19, 0.2, 0.15, 0.006, 0xb9c2ba);
    fixtureBox(back, "paint", 7.98, floor + 1.2, d + 0.19, 0.12, 0.03, 0.02, 0xe4e6e0);
    fixtureBox(back, "paint", 7.98, floor + 1.565, d + 0.105, 0.44, 0.018, 0.18, 0x25784a);
    for (const [u, tint, off] of [[8.3, 0xc98aa0, 0.75], [9.4, 0x3b4a3e, 0.95]]) {
      const z = d + off, P = (a, h) => back.at(u + a, floor + h, z);
      for (const w of [-0.48, 0.48]) {
        for (let k = 0; k < 14; k++) {
          const t = (k / 14) * Math.PI * 2, s = ((k + 1) / 14) * Math.PI * 2;
          beam("iron", P(w + Math.cos(t) * 0.3, 0.32 + Math.sin(t) * 0.3), P(w + Math.cos(s) * 0.3, 0.32 + Math.sin(s) * 0.3), 0.035, 0x26282a, true);
        }
        for (let k = 0; k < 4; k++) beam("iron", P(w - Math.cos(k * 0.785) * 0.29, 0.32 - Math.sin(k * 0.785) * 0.29), P(w + Math.cos(k * 0.785) * 0.29, 0.32 + Math.sin(k * 0.785) * 0.29), 0.008, 0x9da1a3, true);
      }
      for (const [a, h, b, g] of [[-0.48, 0.32, -0.2, 0.74], [-0.2, 0.74, 0.33, 0.78], [-0.2, 0.74, -0.02, 0.3], [-0.02, 0.3, 0.33, 0.78], [-0.48, 0.32, -0.02, 0.3], [0.48, 0.32, 0.3, 0.95]]) beam("paint", P(a, h), P(b, g), 0.036, tint, true);
      fixtureBox(back, "iron", u - 0.24, floor + 0.86, z, 0.24, 0.05, 0.1, 0x222325);
      fixtureBox(back, "iron", u + 0.28, floor + 0.98, z, 0.04, 0.03, 0.5, 0x33363a);
    }
    for (const s of [-1, 1]) facadePanel(segment(corner(bay + 0.03, 0.02), corner(bay + 0.03, -recess), s), "zinc", 0, recess, floor, floor, 58.24, 58.24, color(0x9aa09f), 0.004);
    // Yellow letterbox, then the yellow and green one, on the return wall of the town hall.
    const flank = segment(corner0, corner3, -1), post = 55.4;
    letterBox(flank, 0.3, post + 1.4, 0, { wide: 0.36, high: 0.52, deep: 0.3, shade: 0xd8c583 });
    fixtureBox(flank, "paint", 0.82, post + 1.52, 0.15, 0.42, 0.3, 0.3, 0xd8c583);
    fixtureBox(flank, "paint", 0.82, post + 1.23, 0.15, 0.42, 0.28, 0.3, 0x2c5a44);
    fixtureBox(flank, "paint", 0.82, post + 1.68, 0.16, 0.45, 0.02, 0.33, 0xe0cf90);
    fixtureBox(flank, "paint", 0.82, post + 1.58, 0.302, 0.28, 0.05, 0.006, 0x2a2822);
    fixtureBox(flank, "paint", 0.82, post + 1.59, 0.31, 0.27, 0.036, 0.01, 0xc9b469);
    fixtureBox(flank, "paint", 0.82, post + 1.45, 0.303, 0.3, 0.12, 0.006, 0xefece0);
  }
  fixtureBox(back, "iron", 2.1, 58.1, 0.1, 0.22, 0.1, 0.12, 0x2f3130);
  strips(reveal, "timber", 0, reveal.len, 58.2, boards);
  // Picket fence along the parking, on its kerb.
  const pickets = 60;
  for (let k = 0; k <= pickets; k++) {
    const [x, , z] = street.at(0.5 + (8.8 * k) / pickets, 0, 1.45);
    box("timber", x, ground(x, z) + 0.5 + (k % 2) * 0.04, z, 0.09, 1.0 + (k % 2) * 0.08, 0.025, street.yaw, 0x8c8172);
  }
  for (const h of [0.3, 0.8]) {
    const at = (u) => {
      const [x, , z] = street.at(u, 0, 1.47);
      return [x, ground(x, z) + h, z];
    };
    beam("timber", at(0.5), at(9.3), 0.04, 0x7a6f60);
  }
  for (let k = 0; k < 8; k++) {
    const [a, b] = [0.4 + 1.125 * k, 0.4 + 1.125 * (k + 1)].map((u) => { const [x, , z] = street.at(u, 0, 1.47); return [x, ground(x, z) + 0.02, z]; });
    beam("aged", a, b, 0.16, 0xaeaca4, false, 0.12);
  }

  // West side: rough slabs of trunk over the skirt, two windows and a narrow door on the terrace.
  const west = segment(southWest, corner(0.13, -setback), 1), W = west.len, from = (v) => W - v, high = top(west);
  strips(west, "timber", 0, W, skirt - 0.05, color(0xb87230).multiplyScalar(2.1), -0.07, true);
  pierceWall(west, "aged", { to: from(4.6), low: (u) => ground(...flat(west.at(u, 0, 0.2))) - 0.25, high: DECK - 0.04, shade: color(0x9a978f) });
  corrugated(west, 0, W, DECK - 0.04, skirt - 0.05);
  corrugated(west, from(4.6), W, base, DECK - 0.04);
  const holes = [[1.6, 2.25, 57.1, 58.0], [4.0, 4.75, 57.6, 58.02], [6.6, 7.35, 56.25, 58.25]];
  for (let row = 0; skirt - 0.05 + row * 0.2 < high(0) - 0.05; row++) {
    const y = skirt + 0.06 + row * 0.2;
    // The top rows stop where the roof comes down on them.
    let end = W;
    while (end > 0 && high(end) < y + 0.1) end -= 0.25;
    let cuts = [[0, end]];
    for (const [v0, v1, y0, y1] of holes) {
      if (y + 0.1 < y0 || y - 0.1 > y1) continue;
      cuts = cuts.flatMap(([a, b]) => [[a, Math.min(b, from(v1))], [Math.max(a, from(v0)), b]]).filter(([a, b]) => b - a > 0.05);
    }
    for (const [a, b] of cuts) {
      const n = Math.max(1, Math.round((b - a) / 3.1));
      for (let k = 0; k < n; k++) {
        const r = (row * 37 + k * 53 + Math.round(a * 7)) % 11, p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n);
        box("timber", ...west.at((p + q) / 2, y + (r % 3) * 0.006, 0.015 + r * 0.0025), q - p - 0.012, 0.178 + (r % 4) * 0.007, 0.07, west.yaw, color(0x96643f).multiplyScalar(0.78 + 0.04 * r));
      }
    }
  }
  for (const [v0, v1, y0, y1] of holes) {
    const u = from((v0 + v1) / 2), y = (y0 + y1) / 2, w = v1 - v0, h = y1 - y0, door = h > 1.5;
    fixtureBox(west, door ? "timber" : "glass", u, y, -0.02, w, h, 0.02, door ? 0x6b4630 : 0x59626a);
    for (const s of [-1, 1]) {
      fixtureBox(west, "timber", u + (s * w) / 2, y, 0.05, 0.08, h + 0.08, 0.1, 0x4a3528);
      fixtureBox(west, "timber", u, y + (s * h) / 2, 0.05, w, 0.08, 0.1, 0x4a3528);
    }
  }

  // School shield and its two flags.
  const shield = from(2.75);
  signBoard("ecole", west, shield, 57.3, 0.075);
  flag(west, [shield + 0.04, 57.4, 0.09], [shield + 0.16, 58.22, 0.27], [0x2b459a, 0xe8e6df, 0xc23a3a], false);
  flag(west, [shield - 0.04, 57.4, 0.09], [shield - 0.14, 58.24, 0.27], [0x27449a], true);
  reservedBay();

  // East side over the terrace.
  const side = segment(corner3, southEast, 1);
  strips(side, "timber", 0, side.len, DECK - 0.27, boards, 0, true);

  // Glazed wall under the porch, boarded garages below.
  const south = segment(southWest, southEast, -1), ceiling = 59.2, y0 = DECK + 0.08, y1 = DECK + 2.12;
  const bays = [[0.45, 4.25, 4], [4.75, 6.2, 2], [6.95, 9.85, 3]].map(([u0, u1, n]) => ({ u0, u1, y0, y1, n, depth: 0.16, reveal: color(0x8a5a40) }));
  pierceWall(south, "timber", { low: () => DECK - 0.05, high: ceiling, shade: color(0xc87a50), openings: bays });
  for (const b of bays) glazing(south, b, b.n);
  const doors = [[1.15, 4.0, 2], [4.75, 5.6, 1], [6.6, 9.1, 2]], lintel = 54.55, orange = color(0xd39152);
  const yard = (u) => ground(...flat(south.at(u, 0, 0.3)));
  pierceWall(south, "timber", {
    low: (u) => yard(u) - 0.25, high: DECK - 0.05, shade: orange,
    openings: doors.map(([u0, u1]) => ({ u0, u1, y0: yard((u0 + u1) / 2) + 0.03, y1: lintel, depth: 0.09, reveal: color(0x8b5633), solid: true })),
  });
  for (const [u0, u1, leaves] of doors) {
    const foot = Math.min(yard(u0), yard(u1)) - 0.05;
    for (let i = 0; i < leaves; i++) facadePanel(south, "timber", mix(u0, u1, i / leaves) + 0.012, mix(u0, u1, (i + 1) / leaves) - 0.012, foot, foot, lintel, lintel, color(i ? 0xcb8848 : 0xd08e4e), -0.08);
    facadePanel(south, "timber", u0, u1, foot, foot, lintel, lintel, color(0x3b2519), -0.1);
  }
  for (const u of [0.32, 4.4, 6.1, 9.65]) {
    const y = yard(u) - 0.2;
    fixtureBox(south, "aged", u, (y + DECK - 0.27) / 2, 0.03, 0.3, DECK - 0.27 - y, 0.12, 0xaaa79e);
  }

  const edge = terrace(hall, southWest, southEast);
  for (const u of POSTS) {
    const [x, , z] = edge.at(u, 0, -0.32);
    beam("timber", [x, DECK, z], [x, under(x, z) - 0.2, z], 0.13, 0xc07c54, true);
  }
  const plate = (u) => {
    const [x, , z] = edge.at(u, 0, -0.32);
    return [x, under(x, z) - 0.11, z];
  };
  beam("timber", plate(0.7), plate(10.75), 0.13, LARCH, false, 0.21);

  // Insect house and bicycle rack in the grass under the deck.
  const [hx, , hz] = edge.at(7.3, 0, 0.35), g = ground(hx, hz);
  for (const s of [-1, 1]) {
    const [x, , z] = edge.at(7.3 + s * 0.24, 0, 0.35);
    box("timber", x, g + 0.55, z, 0.04, 1.2, 0.22, edge.yaw, 0x9a6a48);
    beam("timber", edge.at(7.3, g + 1.42, 0.35), edge.at(7.3 + s * 0.36, g + 1.1, 0.35), 0.03, 0x6d6257, false, 0.32);
  }
  for (const h of [0.2, 0.5, 0.8, 1.1]) box("timber", hx, g + h, hz, 0.48, 0.03, 0.22, edge.yaw, 0x9a6a48);
  for (const h of [0.35, 0.65, 0.95]) box("timber", hx, g + h, hz, 0.46, 0.26, 0.14, edge.yaw, h > 0.6 ? 0x7a5236 : 0x5d4a38);
  for (const u of [8.6, 9.5]) {
    const f = (v, h) => {
      const [x, , z] = edge.at(v, 0, -0.1);
      return [x, ground(x, z) + h, z];
    };
    for (const [a, b] of [[f(u, -0.05), f(u, 0.62)], [f(u + 0.8, -0.05), f(u + 0.8, 0.62)], [f(u, 0.62), f(u + 0.8, 0.62)]]) beam("paint", a, b, 0.045, 0xc98580, true);
  }
}
