// Information boards of the crossroads of the Rue de l'Ancien Four: the covered frame bent in two bays, the board of the
// Jovet paths, the concrete trough. Solved on 2OGQcn, qesK60, hBUe91, hrP3-g, MX71NB and the PCRS 5 cm.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { beam, box, facadePanel, fixtureBox, plank, polygonSurface, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { roofing } from "../houseKit.js";

const WOOD = 0x86604a, DARK = 0x6a4a39;

export function addNoticeBoards() {
  pathsBoard();
  coveredFrame();
  trough();
}

/** Two posts, one sheet, a small roof of bitumen shingles. */
function pathsBoard() {
  const a = [94.4, 2.42], b = [96.15, 2.46], e = segment(a, b, -1), foot = Math.min(ground(...a), ground(...b)), low = foot + 0.62, m = e.len / 2;
  for (const p of [a, b]) box("timber", p[0], (ground(...p) - 0.2 + low + 1.32) / 2, p[1], 0.11, low + 1.32 - ground(...p) + 0.2, 0.11, 0, WOOD);
  fixtureBox(e, "timber", m, low + 0.525, 0, e.len - 0.1, 1.13, 0.03, 0x6f5342);
  signBoard("trailsJovet", e, m, low + 0.545, 0.022);
  for (const y of [-0.02, 1.1]) fixtureBox(e, "timber", m, low + y, 0.01, e.len + 0.1, 0.07, 0.08, DARK);
  const eave = low + 1.17, ridge = eave + 0.36, half = 0.42, [x0, x1] = [a[0] - 0.3, b[0] + 0.3], z = (a[1] + b[1]) / 2, height = (_x, q) => ridge - ((ridge - eave) * Math.abs(q - z)) / half;
  roofing([
    [[[x0, z], [x0, z + half], [x1, z + half], [x1, z]], height, "plaster", 0x666a69],
    [[[x1, z], [x1, z - half], [x0, z - half], [x0, z]], height, "plaster", 0x666a69],
  ], ([x, , q]) => [x * 0.3, q * 0.3], { fascia: 0x8a6853, timber: 0x86604a, overhang: false });
}

/** Heavy frame of three posts on stone blocks; two panels, flower boxes, a roof of stone slabs that turns with it. */
function coveredFrame() {
  const posts = [[96.82, 2.45], [98.9, 2.78], [100.28, 3.9]], sill = 62.3, head = 63.58, thick = 0.17;
  for (const [x, z] of posts) {
    const y = ground(x, z);
    box("rock", x, y + 0.06, z, 0.4, 0.42, 0.4, 0.4, 0x8f8f88);
    box("timber", x, (y + 0.22 + head + 0.42) / 2, z, thick, head + 0.42 - y - 0.22, thick, -Math.atan2(posts[1][1] - posts[0][1], posts[1][0] - posts[0][0]) * (x < 98 ? 1 : 2.4), WOOD);
  }
  const spans = [[posts[0], posts[1], "infoVillage"], [posts[1], posts[2], "infoTrails"]];
  for (const [a, b, name] of spans) {
    const e = segment(a, b, -1), m = e.len / 2, first = a === posts[0], from = first ? -0.42 : 0, to = first ? e.len : e.len + 0.42;
    fixtureBox(e, "timber", m, (sill + head) / 2, -0.03, e.len - thick + 0.02, head - sill + 0.02, 0.03, 0x6b4a39);
    signBoard(name, e, m, (sill + head) / 2, -0.012);
    for (const [y, h, d] of [[sill - 0.1, 0.19, 0.15], [head + 0.1, 0.2, 0.16]]) beam("timber", e.at(from, y, 0), e.at(to, y, 0), h, WOOD, false, d);
    // Rounded ends of the two beams beyond the outer post.
    const end = first ? from : to;
    for (const y of [sill - 0.1, head + 0.1]) beam("timber", e.at(end, y, -0.075), e.at(end, y, 0.075), 0.095, DARK, true);
    // Flower box with its two pots.
    const y = sill - 0.13;
    fixtureBox(e, "timber", m, y, 0.24, 0.96, 0.2, 0.025, 0x8d6048);
    for (const s of [-0.48, 0.48]) fixtureBox(e, "timber", m + s, y, 0.16, 0.025, 0.2, 0.18, 0x7d543f);
    fixtureBox(e, "timber", m, y - 0.09, 0.16, 0.94, 0.02, 0.16, 0x6d4a38);
    fixtureBox(e, "paint", m - 0.1, y + 0.05, 0.16, 0.56, 0.15, 0.13, 0xa3603f);
    fixtureBox(e, "paint", m - 0.1, y + 0.118, 0.16, 0.5, 0.02, 0.1, 0x3b2d22);
    // Struts down to the bank behind.
    for (const u of [0.35, e.len - 0.35]) { const [x, , z] = e.at(u, 0, -0.95); beam("timber", e.at(u, sill - 0.05, -0.06), [x, ground(x, z) - 0.1, z], 0.1, DARK); }
  }
  slabRoof(posts, head);
}

function slabRoof(posts, head) {
  const eave = head + 0.42, ridge = eave + 0.44, half = 0.74, normal = ([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const n = [normal([posts[0], posts[1]]), normal([posts[1], posts[2]])], t = n.map(([x, z]) => [z, -x]), sum = [n[0][0] + n[1][0], n[0][1] + n[1][1]], k = 2 / (sum[0] ** 2 + sum[1] ** 2), knee = [sum[0] * k, sum[1] * k];
  // Ridge points and the way out to the road at the two ends and at the bend.
  const ends = [[posts[0].map((v, i) => v - 0.42 * t[0][i]), n[0]], [posts[1], knee], [posts[2].map((v, i) => v + 0.42 * t[1][i]), n[1]]];
  const point = (bay, s, d, lift = 0) => { const [[p, o], [q, r]] = [ends[bay], ends[bay + 1]], c = (i) => mix(p[i] + o[i] * half * d, q[i] + r[i] * half * d, s); return [c(0), mix(ridge, eave, Math.abs(d)) + lift, c(1)]; };
  const { batches } = getBuildingContext();
  for (const bay of [0, 1]) for (const side of [-1, 1]) {
    // Boards under the slabs, seen from below.
    const deck = [[0, 0], [1, 0], [1, side], [0, side]].map(([s, d]) => { const [x, , z] = point(bay, s, d); return [x, z, Math.abs(d)]; });
    polygonSurface(deck.map(([x, z]) => [x, z]), batches.timber, color(0x7d5a47), (x, z) => mix(ridge, eave, deck.reduce((best, p) => { const far = Math.hypot(p[0] - x, p[1] - z); return far < best[0] ? [far, p[2]] : best; }, [9, 0])[1]) - 0.02, true);
    // Courses of slabs, each one lapping the course below it.
    for (let course = 0; course < 4; course++) {
      const count = (bay ? 5 : 6) + (course % 2), far = (4 - course) / 4;
      for (let j = 0; j < count; j++) {
        const wobble = (q) => 0.5 + 0.5 * Math.sin(q * 12.9 + course * 7.3 + bay * 3.1 + side), s = (j + 0.5) / count, d1 = far + 0.05 + 0.03 * wobble(j), d0 = Math.max(0.0, far - 0.31);
        const lift = 0.012 + course * 0.004, a = point(bay, s, side * d0, lift + 0.032), b = point(bay, s, side * d1, lift + 0.012), left = point(bay, s - 0.5 / count, side * (d0 + d1) / 2), right = point(bay, s + 0.5 / count, side * (d0 + d1) / 2);
        plank("stone", a, b, Math.hypot(right[0] - left[0], right[2] - left[2]) * (0.94 + 0.05 * wobble(j + 4)), 0.032 + 0.012 * wobble(j + 9), color(0x74756f).multiplyScalar(0.78 + 0.34 * wobble(j * 2.7 + 1)));
      }
    }
  }
  // Ridge slabs, purlins and rafters of the ends with their curved braces.
  for (const bay of [0, 1]) {
    for (let j = 0; j < 4; j++) plank("stone", point(bay, j / 4 + 0.01, 0, 0.055 + 0.01 * (j % 2)), point(bay, (j + 1) / 4 + 0.02, 0, 0.055 + 0.01 * (j % 2)), 0.3, 0.035, [0x6b6c66, 0x7a7b74, 0x63645f][(j + bay) % 3]);
    for (const d of [-0.86, 0, 0.86]) beam("timber", point(bay, 0, d, -0.09), point(bay, 1, d, -0.09), 0.11, DARK, false, 0.11);
  }
  for (const [bay, s] of [[0, 0.03], [1, 0.97]]) for (const side of [-1, 1]) {
    // Barge boards sawn in an arch, hollow under the ridge and deep at the foot.
    const steps = 10, face = bay ? 1 : -1, deep = (d) => 0.13 + 0.17 * Math.sin(Math.PI * Math.min(1, d * 1.12)) ** 2 * (d > 0.45 ? 1 : 0.75);
    const p = (d, off, drop) => { const [x, y, z] = point(bay, s, side * d, -0.01 - drop); return [x + t[bay][0] * off, y, z + t[bay][1] * off]; };
    for (let k = 0; k < steps; k++) {
      const [d0, d1] = [(k / steps) * 1.02, ((k + 1) / steps) * 1.02];
      for (const shift of [-0.035, 0.035]) {
        const q = [p(d0, shift, deep(d0)), p(d1, shift, deep(d1)), p(d1, shift, 0), p(d0, shift, 0)], out = Math.sign(shift) === face;
        batches.timber.quad(...((side > 0) === (face > 0) === out ? q : q.reverse()), color(WOOD));
      }
      const u = [p(d0, -0.035, deep(d0)), p(d1, -0.035, deep(d1)), p(d1, 0.035, deep(d1)), p(d0, 0.035, deep(d0))];
      batches.timber.quad(...(side > 0 ? u : u.reverse()), color(DARK));
    }
    if (side < 0) continue;
    // Tie beam across the head of the post, both ends rounded.
    const post = posts[bay ? 2 : 0], way = n[bay], tie = (d, off = 0) => [post[0] + way[0] * d + t[bay][0] * off, head + 0.33, post[1] + way[1] * d + t[bay][1] * off];
    beam("timber", tie(-0.62), tie(0.62), 0.17, WOOD, false, 0.13);
    for (const d of [-0.62, 0.62]) beam("timber", tie(d, -0.062), tie(d, 0.062), 0.084, DARK, true);
  }
}

/** Long concrete trough, filled in, on the grass beside the boards. */
function trough() {
  const [a, b] = [[90.2, 1.0], [92.95, 1.85]], e = segment(a, b, -1), half = 0.47, y = Math.max(ground(...a), ground(...b)) + 0.46, wall = 0.11, shade = 0xaaa79b, low = Math.min(ground(...a), ground(...b)) - 0.3;
  const { batches } = getBuildingContext(), corner = (u, d) => { const [x, , z] = e.at(u, 0, d); return [x, z]; };
  const outer = [[0, half], [e.len, half], [e.len, -half], [0, -half]], inner = [[wall, half - wall], [e.len - wall, half - wall], [e.len - wall, wall - half], [wall, wall - half]];
  for (let k = 0; k < 4; k++) {
    const [p, q, r, s] = [outer[k], outer[(k + 1) % 4], inner[(k + 1) % 4], inner[k]], o = segment(corner(...p), corner(...q), -1), i = segment(corner(...s), corner(...r), 1);
    facadePanel(o, "plaster", 0, o.len, low, low, y, y, color(shade));
    facadePanel(i, "plaster", 0, i.len, y - 0.12, y - 0.12, y, y, color(shade));
    polygonSurface([p, q, r, s].map((c) => corner(...c)), batches.plaster, color(0xb9b6aa), () => y);
  }
  polygonSurface(inner.map((c) => corner(...c)), batches.stone, color(0x857a66), () => y - 0.06);
}
