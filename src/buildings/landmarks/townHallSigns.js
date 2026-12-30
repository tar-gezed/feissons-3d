// What hangs on the street front of the town hall: war memorial over its flower box, carved name board, shield and flags. Measured on
// four photographs of December 2025, set on the plane of the wall by the corners of the windows (residual 3 cm). Frame of the edge:
// u runs from the west corner, so what stands on the left of a photograph has the larger u.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { wallQuad } from "../openings.js";
import { plantFlower } from "../planting.js";
import { ball, beam, fixtureBox } from "../primitives.js";

const PAINT = 0xb3c0c8, WHITE = 0xdfe4e6, BRONZE = 0x5b4d42;

/** Slab cut to `outline` [u, y] between the depths `base` and `depth`, its picture drawn on a canvas that covers its bounding box. */
function drawnPanel(edge, outline, [base, depth], rim, draw, size = 512) {
  const { architecture, anisotropy, physical } = getBuildingContext();
  const us = outline.map(([u]) => u), ys = outline.map(([, y]) => y);
  const u0 = Math.min(...us), u1 = Math.max(...us), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = Math.round((size * (y1 - y0)) / (u1 - u0));
  const scale = size / (u1 - u0), g = canvas.getContext("2d");
  // Drawn in metres from the middle of the slab, x to the right of the reader and y upwards.
  draw(g, (x) => (x + (u1 - u0) / 2) * scale, (y) => (y1 - y) * scale, scale);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = anisotropy(8);
  const flip = edge.along[1] * edge.normal[0] - edge.along[0] * edge.normal[1] > 0;
  const triangles = T.ShapeUtils.triangulateShape(outline.map((p) => new T.Vector2(...p)), []);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(outline.flatMap(([u, y]) => edge.at(u, y, depth)), 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(outline.flatMap(([u, y]) => [flip ? (u1 - u) / (u1 - u0) : (u - u0) / (u1 - u0), (y - y0) / (y1 - y0)]), 2));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(outline.flatMap(() => [edge.normal[0], 0, edge.normal[1]]), 3));
  const area = T.ShapeUtils.area(outline.map((p) => new T.Vector2(...p)));
  geometry.setIndex(triangles.flatMap(([a, b, c]) => (area > 0 === flip ? [a, c, b] : [a, b, c])));
  const mesh = new T.Mesh(geometry, physical({ map, roughness: 0.62, side: T.DoubleSide }));
  mesh.receiveShadow = true;
  architecture.add(mesh);
  rimOf(edge, "paint", outline, base, depth, rim);
}

/** Edge of a slab. */
function rimOf(edge, material, outline, base, depth, rim) {
  const sign = Math.sign(T.ShapeUtils.area(outline.map((p) => new T.Vector2(...p))));
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length], out = [(p[0] + q[0]) / 2 + sign * (q[1] - p[1]), (p[1] + q[1]) / 2 - sign * (q[0] - p[0]), (base + depth) / 2];
    wallQuad(edge, material, [[...p, base], [...q, base], [...q, depth], [...p, depth]], out, color(rim));
  });
}

/** Plain slab of one colour. */
function plainPanel(edge, material, outline, [base, depth], shade) {
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline.map((p) => new T.Vector2(...p)), []))
    wallQuad(edge, material, [a, b, c, c].map((k) => [...outline[k], depth]), [...outline[a], depth + 1], color(shade));
  rimOf(edge, material, outline, base, depth, shade);
}

/** Letters set one by one round a circle, their feet towards its centre or away from it. */
function arcText(g, text, x, y, radius, from, to, inside = false) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  const widths = [...text].map((c) => g.measureText(c).width), total = widths.reduce((a, b) => a + b, 0), gap = (Math.abs(to - from) * radius - total) / (text.length - 1);
  let run = 0;
  [...text].forEach((c, k) => {
    const a = from + (Math.sign(to - from) * (run + widths[k] / 2)) / radius;
    run += widths[k] + gap;
    g.save();
    g.translate(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    g.rotate(a + (inside ? -1 : 1) * (Math.PI / 2));
    g.fillText(c, 0, 0);
    g.restore();
  });
}

// ---- War memorial

/** The photograph brought back on the wall, 500 pixels per metre: dx from the axis, Y downwards from 60.5 m. */
const AXIS = 6.794, wallPoint = (dx, Y) => [AXIS - dx / 500, 60.5 - Y / 500];
const mirrored = (half) => [...half, ...half.map(([x, y]) => [-x, y]).reverse()].map((p) => wallPoint(...p));
const dome = (half, spring, crown, n = 14) => Array.from({ length: n }, (_, k) => {
  const a = (Math.PI / 2) * (k / n);
  return [half * Math.cos(a), spring - (spring - crown) * Math.sin(a)];
});

const NAMES = [
  [-121, ["1914"], ["CONTAMINE", "Felix"], ["LOYET", "Amedee"], ["CHEVALLIER-CURT", "Pierre"], ["DUNAND", "Camille"], ["EYNARD", "Jean"], ["DUNAND", "Jules"]],
  [124, ["1915"], ["JACQUIER", "Joseph"], ["DUNAND", "Georges"], ["1916"], ["JACQUIER", "Alphonse"], ["1918"], ["CONTAMINE", "Ferdinand"]],
];

function marblePicture(g, X, Y, scale) {
  const { width: W, height: H } = g.canvas, px = scale / 500, at = (dx, y) => [X(dx / 500), Y(60.5 - y / 500)];
  g.fillStyle = "#d9dad4";
  g.fillRect(0, 0, W, H);
  // Clouds and thin grey veins of the marble.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 70; k++) {
    const x = random() * W, y = random() * H, r = (0.05 + random() * 0.16) * W, tint = g.createRadialGradient(x, y, 0, x, y, r);
    tint.addColorStop(0, k % 3 ? "rgba(176,180,182,.24)" : "rgba(255,253,246,.22)");
    tint.addColorStop(1, "rgba(200,200,200,0)");
    g.fillStyle = tint;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let k = 0; k < 26; k++) {
    let x = random() * W, y = random() * H, a = 0.7 + random() * 0.7;
    g.beginPath();
    g.moveTo(x, y);
    for (let i = 0; i < 9; i++) {
      a += (random() - 0.5) * 0.7;
      x += Math.cos(a) * W * 0.035;
      y += Math.sin(a) * W * 0.035;
      g.lineTo(x, y);
    }
    g.strokeStyle = `rgba(150,154,158,${0.2 + random() * 0.2})`;
    g.lineWidth = (0.6 + random() * 1.4) * px;
    g.stroke();
  }
  // Verdigris washed down from the bronze.
  for (const [dx, wide, top, foot, force] of [[-42, 24, 600, 1065, 0.17], [46, 22, 600, 1065, 0.2], [4, 12, 985, 1065, 0.22], [-28, 9, 640, 900, 0.1]]) {
    const [x, y] = at(dx, top), [, end] = at(dx, foot), fade = g.createLinearGradient(0, y, 0, end);
    fade.addColorStop(0, `rgba(92,168,158,${force})`);
    fade.addColorStop(0.45, `rgba(110,180,168,${force * 0.75})`);
    fade.addColorStop(1, `rgba(120,184,172,${force * 0.45})`);
    g.fillStyle = fade;
    for (let k = 0; k < 5; k++) g.fillRect(x + (k - 2.5) * wide * 0.17 * px, y, wide * (0.34 + 0.1 * (k % 3)) * px, end - y);
  }
  g.fillStyle = "#26304a";
  const [cx, cy] = at(0, 458);
  g.font = `600 ${21 * px}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
  arcText(g, "A LA MEMOIRE DES ENFANTS DE FEISSONS SUR SALINS", cx, cy, 163 * px, -Math.PI - 0.2, 0.2);
  g.font = `600 ${23 * px}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
  arcText(g, "MORTS POUR LA FRANCE", ...at(0, 467), 188 * px, Math.PI / 2 + 0.71, Math.PI / 2 - 0.71, true);
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = `600 ${32 * px}px Georgia, "Noto Serif", serif`;
  g.fillText("1914", ...at(-187, 557));
  g.fillText("1918", ...at(185, 557));
  // Surnames in capitals, first names in small capitals.
  const big = `500 ${15.5 * px}px Georgia, "Noto Serif", serif`, small = `500 ${14 * px}px Georgia, "Noto Serif", serif`, tiny = `500 ${11.5 * px}px Georgia, "Noto Serif", serif`;
  g.textAlign = "left";
  for (const [dx, ...rows] of NAMES) rows.forEach(([name, first], row) => {
    const pieces = [...name].map((c) => [c, big]);
    if (first) pieces.push([" ", big], [first[0], small], ...[...first.slice(1).toUpperCase()].map((c) => [c, tiny]));
    const spaced = pieces.map(([c, font]) => { g.font = font; return [c, font, g.measureText(c).width + (name.length > 12 ? 0.9 : 1.6) * px]; });
    let x = at(dx, 0)[0] - spaced.reduce((sum, [, , w]) => sum + w, 0) / 2;
    const y = at(dx, 714 + 41 * row)[1];
    g.textBaseline = "alphabetic";
    for (const [c, font, w] of spaced) { g.font = font; g.fillText(c, x, y + 6 * px); x += w; }
  });
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `500 ${16 * px}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
  g.fillText("ALGERIE JACQUIER MARCEL", ...at(141, 986));
  g.fillText("4/8/1957", ...at(141, 1009));
  g.font = `italic 500 ${19 * px}px Georgia, "Noto Serif", serif`;
  g.fillText("La commune reconnaissante", ...at(3, 1030));
}

/** Bronze leaf with its rib: foot, direction (0 = to the right of the reader, turning upwards), length and width in centimetres of the wall. */
function leaf(edge, dx, Y, d, angle, length, width, lobes) {
  const c = Math.cos(angle), s = -Math.sin(angle), place = (a, b, lift) => [...wallPoint(dx + c * a - s * b, Y + s * a + c * b), d + lift];
  const outline = lobes ? [[0.12, 0.2], [0.3, 0.95], [0.42, 0.55], [0.6, 1], [0.72, 0.6], [0.88, 0.6]] : [[0.3, 0.9], [0.62, 0.75]];
  const shade = color(BRONZE).multiplyScalar(0.85 + 0.4 * Math.abs(Math.sin(dx * 3.1 + Y)));
  for (const side of [-1, 1]) {
    const ring = [[0, 0], ...outline, [1, 0]].map(([a, b]) => place(a * length, (side * b * width) / 2, 0.003 + (1 - b) * 0.009));
    for (let k = 1; k < ring.length; k++) {
      const t0 = [0, ...outline.map(([a]) => a), 1][k - 1], t1 = [0, ...outline.map(([a]) => a), 1][k];
      wallQuad(edge, "paint", [place(t0 * length, 0, 0.012), ring[k - 1], ring[k], place(t1 * length, 0, 0.012)], [...wallPoint(dx, Y), 1], shade);
    }
  }
}

function branch(edge, spine, d, lobes) {
  const curve = new T.CatmullRomCurve3(spine.map(([x, y]) => new T.Vector3(x, y, 0))), n = 11;
  for (let k = 1; k < 20; k++) {
    const a = curve.getPoint((k - 1) / 19), b = curve.getPoint(k / 19);
    beam("paint", edge.at(...wallPoint(a.x, a.y), d + 0.006), edge.at(...wallPoint(b.x, b.y), d + 0.006), 0.0045, BRONZE, true);
  }
  for (let k = 0; k <= n; k++) {
    const t = 0.1 + (0.9 * k) / n, p = curve.getPoint(t), q = curve.getTangent(Math.min(t, 0.999)), along = Math.atan2(-q.y, q.x), size = mix(1.05, 0.85, t);
    for (const side of k < n ? [-1, 1] : [0]) leaf(edge, p.x, p.y, d + (side > 0 ? 0.004 : 0), along + side * (lobes ? 0.75 : 0.5), (lobes ? 35 : 45) * size, (lobes ? 26 : 16) * size, lobes);
  }
}

/** 1914-1918 memorial: marble slab bolted on a white painted frame, wreath, helmet and sword of bronze, above a moulded flower box. */
export function memorial(front) {
  const surround = mirrored([[97, 1110], [97, 1173], [321, 1173], [321, 988], [316, 970], [303, 957], [289, 948], [285, 662], [292, 645], [304, 634], [317, 628], [317, 464], [243, 438], ...dome(240, 438, 218)]);
  plainPanel(front, "paint", surround, [0, 0.018], WHITE);
  const marble = mirrored([[127, 1066], [137, 1066], [137, 1098], [270, 1098], [270, 988], [262, 968], [246, 955], [240, 946], [236, 658], [246, 652], [252, 632], [262, 620], [272, 616], [272, 486], [206, 463], ...dome(197, 458, 253)]);
  drawnPanel(front, marble, [0.018, 0.045], 0xdadad2, marblePicture, 1024);
  // Row of points under each foot of the slab.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = s * 202 + (k - 1.5) * 31, tip = [...wallPoint(x, 1102), 0.022], a = [...wallPoint(x - 14, 1128), 0.022], b = [...wallPoint(x + 14, 1128), 0.022], top = [...wallPoint(x, 1122), 0.04];
      for (const [p, q] of [[tip, a], [a, b], [b, tip]]) wallQuad(front, "paint", [p, q, top, top], [...wallPoint(x, 1115), 1], color(0xe6e6de));
    }
    fixtureBox(front, "paint", ...wallPoint(s * 202, 1100), 0.03, 0.262, 0.008, 0.028, 0xdfdfd7);
    fixtureBox(front, "paint", ...wallPoint(s * 202, 1131), 0.03, 0.25, 0.008, 0.028, 0xdfdfd7);
    for (const [dx, Y, r] of [[197, 456, 0.014], [221, 525, 0.012], [220, 1045, 0.012], [124, 1066, 0.016]]) ball("paint", ...front.at(...wallPoint(s * dx, Y), 0.048), r, r, r, 0, 0x3a3532);
  }
  // Laurel on the left, oak on the right, the helmet of 1915 between them and the war cross under the knot.
  const d = 0.047;
  branch(front, [[24, 580], [-42, 556], [-72, 505], [-82, 445], [-62, 398], [-22, 368]], d, false);
  branch(front, [[-24, 580], [44, 556], [70, 508], [78, 462], [58, 412]], d, true);
  for (const s of [-1, 1]) beam("paint", front.at(...wallPoint(s * -20, 578), d + 0.006), front.at(...wallPoint(s * 48, 607), d + 0.004), 0.005, BRONZE, true);
  ball("paint", ...front.at(...wallPoint(4, 522), d + 0.012), 0.066, 0.05, 0.03, front.yaw, 0x66574b);
  fixtureBox(front, "paint", ...wallPoint(4, 541), d + 0.022, 0.16, 0.012, 0.04, 0x574a40);
  fixtureBox(front, "paint", ...wallPoint(4, 503), d + 0.022, 0.012, 0.03, 0.03, 0x574a40);
  for (const [w, h] of [[0.046, 0.013], [0.013, 0.046]]) fixtureBox(front, "paint", ...wallPoint(0, 606), d + 0.004, w, h, 0.008, BRONZE);
  // Sword, point downwards.
  ball("paint", ...front.at(...wallPoint(2, 703), d + 0.008), 0.018, 0.013, 0.012, front.yaw, BRONZE);
  for (let k = 0; k < 8; k++) ball("paint", ...front.at(...wallPoint(2, 714 + k * 5.6), d + 0.008), 0.0145, 0.0085, 0.011, front.yaw, k % 2 ? 0x4a3f37 : BRONZE);
  for (const s of [-1, 1]) {
    const wing = [[0, 757], [s * 22, 760], [s * 38, 754], [s * 31, 766], [s * 25, 774], [s * 10, 779], [0, 781]].map((p) => [...wallPoint(p[0] + 2, p[1]), d + 0.008]);
    for (let k = 2; k < wing.length; k++) wallQuad(front, "paint", [wing[0], wing[k - 1], wing[k], wing[k]], [...wallPoint(s * 10, 765), 1], color(BRONZE));
    const blade = [[0, 779, 0.013], [s * 9, 779, 0.003], [s * 5.5, 985, 0.003], [0, 1001, 0.004]].map(([x, y, lift]) => [...wallPoint(x + 3, y), d + lift]);
    wallQuad(front, "paint", blade, [...wallPoint(s * 40, 880), 1], color(0x4b443e).multiplyScalar(s > 0 ? 1 : 1.2));
  }
  ball("paint", ...front.at(...wallPoint(2, 768), d + 0.012), 0.017, 0.015, 0.012, front.yaw, 0x66574b);
  flowerTrough(front);
}

/** Moulded box with splayed ends: three boards lapping one over the other, on two stepped brackets. */
function flowerTrough(front) {
  const top = 57.73, shade = color(PAINT);
  // Plan of the box at `inset` from its outer face: wall, front, front, wall.
  const plan = (inset) => [[-0.625 + inset, 0], [-0.505 + inset * 0.6, 0.35 - inset], [0.505 - inset * 0.6, 0.35 - inset], [0.625 - inset, 0]].map(([x, d]) => [AXIS + x, d]);
  const rings = [[top, 0], [top - 0.1, 0], [top - 0.1, 0.02], [top - 0.21, 0.02], [top - 0.21, 0.04], [top - 0.31, 0.045]];
  for (let k = 1; k < rings.length; k++) {
    const [ya, a] = rings[k - 1], [yb, b] = rings[k], p = plan(a), q = plan(b);
    for (let i = 1; i < 4; i++) wallQuad(front, "paint", [[p[i - 1][0], ya, p[i - 1][1]], [p[i][0], ya, p[i][1]], [q[i][0], yb, q[i][1]], [q[i - 1][0], yb, q[i - 1][1]]], ya === yb ? [AXIS, ya - 1, 0.2] : [AXIS + (i - 2) * 3, ya, 3], shade);
  }
  const under = plan(0.045), rim = plan(0), inner = plan(0.045);
  wallQuad(front, "paint", under.map(([u, d]) => [u, top - 0.31, d]), [AXIS, top - 2, 0.2], shade);
  for (let i = 1; i < 4; i++) {
    wallQuad(front, "paint", [[rim[i - 1][0], top, rim[i - 1][1]], [rim[i][0], top, rim[i][1]], [inner[i][0], top, inner[i][1]], [inner[i - 1][0], top, inner[i - 1][1]]], [AXIS, top + 1, 0.2], shade);
    wallQuad(front, "paint", [[inner[i - 1][0], top, inner[i - 1][1]], [inner[i][0], top, inner[i][1]], [inner[i][0], top - 0.06, inner[i][1]], [inner[i - 1][0], top - 0.06, inner[i - 1][1]]], [AXIS, top, 0.02], shade);
  }
  wallQuad(front, "dirt", inner.map(([u, d]) => [u, top - 0.06, d]), [AXIS, top + 1, 0.2], color(0x5a4636));
  for (const s of [-1, 1]) for (const [k, reach] of [0.27, 0.215, 0.155].entries()) fixtureBox(front, "paint", AXIS + s * 0.365, top - 0.334 - k * 0.048, reach / 2, 0.15 - k * 0.006, 0.048, reach, PAINT);
  // White and wine-red heathers between two evergreen shrubs.
  const plants = [
    ["lavender", 0.36, 0.22, 0.2, [0xb04a68, 0x8e3350]], ["heather", 0.27, 0.19, 0.2, [0xf2efe6, 0xdcdcc8]], ["lavender", 0.16, 0.2, 0.25, [0xa83a5c, 0x7e2a44]], ["heather", 0.05, 0.19, 0.2, [0xa03048, 0x8c2438]],
    ["lavender", -0.06, 0.21, 0.22, [0xb0405e, 0x8a2f4a]], ["heather", -0.2, 0.19, 0.2, [0xf0ede2, 0xd8d9c6]], ["lavender", -0.33, 0.21, 0.2, [0xa84460, 0x86304c]],
    ["oleander", 0.44, 0.13, 0.2, [0x7d9a5c, 0x5f7f45]], ["oleander", -0.12, 0.1, 0.3, [0x86a06a, 0x68864c]], ["oleander", -0.42, 0.12, 0.26, [0x7a985a, 0x5d7c44]],
  ];
  for (const [k, [kind, across, out, high, tints]] of plants.entries()) {
    const [x, y, z] = front.at(AXIS + across, top - 0.05, out);
    plantFlower(kind, x, y, z, { size: high * (kind === "oleander" ? 0.75 : 1), yaw: k * 1.7, tints, seed: 11 + k * 7, high });
  }
}

// ---- Name board, shield, flags

/** Photograph of the board: 587 pixels per metre, X from its axis, Y downwards. */
const BOARD = 2.235, boardPoint = (x, y) => [BOARD - x / 587, 58.77 - (y - 343) / 587];

/** Board bent like a yoke, its letters carved with a router and painted blue, white and red. */
export function nameBoard(front) {
  const half = [];
  for (let k = 0; k <= 8; k++) half.push([370 * (k / 8), 343 + 42 * (k / 8) ** 2]);
  half.push([398, 394], [417, 413], [427, 440], [429, 470], [425, 498], [413, 524], [394, 546], [372, 558], [350, 560]);
  for (let k = 7; k >= 0; k--) half.push([335 * (k / 8), 515 + 42 * (k / 8) ** 2]);
  const outline = [...half, ...half.slice(1, -1).map(([x, y]) => [-x, y]).reverse()].map((p) => boardPoint(...p));
  drawnPanel(front, outline, [0, 0.045], 0x6b3524, (g, X, Y, scale) => {
    const { width: W, height: H } = g.canvas, px = scale / 587, at = (x, y) => [X(x / 587), Y(boardPoint(0, y)[1])];
    g.fillStyle = "#8c4a33";
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 120; k++) {
      const y = (H * k) / 120, bend = Math.sin(k * 1.7) * 3;
      g.strokeStyle = k % 4 ? `rgba(58,22,12,${0.05 + 0.1 * ((k * 7) % 5) / 5})` : "rgba(196,120,84,.16)";
      g.lineWidth = 1 + ((k * 3) % 4);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + bend * 3, W * 0.65, y - bend * 3, W, y + bend);
      g.stroke();
    }
    g.lineCap = g.lineJoin = "round";
    const path = (points, dx = 0, dy = 0) => {
      g.beginPath();
      points.forEach(([x, y], k) => { const [a, b] = at(x - 1971 + dx, y + dy); k ? g.lineTo(a, b) : g.moveTo(a, b); });
      g.stroke();
    };
    const blue = "#3f8fe6", white = "#f4f2ec", red = "#e0693a";
    const letters = [
      [blue, [[[1704, 508], [1705, 397], [1756, 441], [1796, 382], [1809, 495]]]],
      [blue, [[[1838, 488], [1851, 392], [1862, 378], [1892, 376], [1903, 387], [1922, 484]], [[1846, 446], [1914, 444]]]],
      [white, [[[1958, 372], [2004, 370]], [[1981, 371], [1985, 481]], [[1963, 483], [2008, 481]]]],
      [white, [[[2027, 486], [2028, 372], [2094, 373], [2110, 384], [2111, 420], [2098, 434], [2030, 436]], [[2076, 436], [2115, 489]]]],
      [red, [[[2156, 380], [2200, 383]], [[2178, 382], [2171, 498]], [[2148, 497], [2194, 501]]]],
      [red, [[[2304, 396], [2226, 389], [2215, 510], [2301, 518]], [[2221, 447], [2284, 451]]]],
    ];
    // Groove: dark lip on the side of the light, bright one opposite, colour at the bottom.
    for (const [tint, strokes] of letters) {
      for (const stroke of strokes) { g.strokeStyle = "#35160d"; g.lineWidth = 17 * px; path(stroke, -0.6, -1.4); }
      for (const stroke of strokes) { g.strokeStyle = "#b87a5c"; g.lineWidth = 15 * px; path(stroke, 0.8, 1.6); }
      for (const stroke of strokes) { g.strokeStyle = tint; g.lineWidth = 14 * px; path(stroke); }
    }
    const petal = (x, y, a, r) => {
      const [cx, cy] = at(x - 1971, y);
      g.save();
      g.translate(cx, cy);
      g.rotate(a);
      for (const [tint, wide, shift] of [["#b47656", 9, 1.5], ["#3a180e", 8, 0]]) {
        g.fillStyle = tint;
        g.beginPath();
        g.moveTo(4 * px, shift * px);
        g.quadraticCurveTo(r * 0.55 * px, (wide + shift) * px, r * px, shift * px);
        g.quadraticCurveTo(r * 0.55 * px, (shift - wide) * px, 4 * px, shift * px);
        g.fill();
      }
      g.strokeStyle = "#8c4a33";
      g.lineWidth = 2.2 * px;
      g.beginPath();
      g.moveTo(8 * px, 0);
      g.lineTo((r - 6) * px, 0);
      g.stroke();
      g.restore();
    };
    for (let k = 0; k < 6; k++) petal(1615, 465, (k * Math.PI) / 3 + 0.5, 50);
    for (let k = 0; k < 5; k++) petal(2318, 471, (k - 2) * 0.42, 64);
    for (const [x, y] of [[1592, 405], [2343, 399], [1608, 531], [2327, 527]]) {
      const [a, b] = at(x - 1971, y);
      for (const [tint, r] of [["#2c1a14", 6], ["#c9cbc9", 4.6]]) { g.fillStyle = tint; g.beginPath(); g.arc(a, b, r * px, 0, Math.PI * 2); g.fill(); }
    }
  }, 1024);
}

/** Leaves of the shield, drawn flat with their black line. */
function drawnBranch(g, spine, px, lobes, tint) {
  const curve = new T.CatmullRomCurve3(spine.map(([x, y]) => new T.Vector3(x, y, 0)));
  g.lineJoin = "round";
  g.strokeStyle = "#1f1d1a";
  g.lineWidth = 2.2 * px;
  g.beginPath();
  for (let k = 0; k <= 20; k++) { const p = curve.getPoint(k / 20); k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
  g.stroke();
  for (let k = 0; k <= 6; k++) {
    const t = 0.12 + (0.88 * k) / 6, p = curve.getPoint(t), q = curve.getTangent(Math.min(t, 0.999)), along = Math.atan2(q.y, q.x);
    for (const side of k < 6 ? [-1, 1] : [0]) {
      const length = (lobes ? 23 : 25) * px, wide = (lobes ? 8 : 6.5) * px;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(along + side * 0.8);
      g.beginPath();
      g.moveTo(0, 0);
      if (lobes) for (const s of [1, -1]) {
        const stops = s > 0 ? [0.22, 0.42, 0.62, 0.84] : [0.84, 0.62, 0.42, 0.22];
        for (const a of stops) g.quadraticCurveTo(length * (a - s * 0.02), s * wide * 1.35, length * (a + s * 0.09), s * wide * 0.45);
        if (s > 0) g.quadraticCurveTo(length * 1.08, wide * 0.4, length, 0);
      } else {
        g.quadraticCurveTo(length * 0.5, wide * 1.5, length, 0);
        g.quadraticCurveTo(length * 0.5, -wide * 1.5, 0, 0);
      }
      g.closePath();
      g.fillStyle = tint;
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(length * 0.8, 0);
      g.stroke();
      g.restore();
    }
  }
}

/** Enamelled shield of the Republic and its three flags. */
export function shieldAndFlags(front) {
  const top = 59.37, half = [[0.1, 0], [0.197, 0], [0.197, -0.33], [0.186, -0.352], [0.165, -0.368], [0.1, -0.392], [0.045, -0.413]];
  const outline = [[0, 0], ...half, [0, -0.437], ...half.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => [BOARD - x, top + y]);
  drawnPanel(front, outline, [0, 0.03], 0x8d8d8a, (g, X, Y, scale) => {
    // Photograph of the shield: 580 pixels per metre.
    const { width: W, height: H } = g.canvas, px = scale / 580, at = (x, y) => [X(x / 580), Y(top - y / 580)];
    for (const [tint, a, b] of [["#1f2f96", 0, 0.29], ["#f1f2f4", 0.29, 0.67], ["#e08b95", 0.67, 1]]) { g.fillStyle = tint; g.fillRect(W * a, 0, W * (b - a) + 1, H); }
    drawnBranch(g, [[2, 198], [-48, 176], [-80, 128], [-78, 80], [-60, 44]].map((p) => at(...p)), px, true, "#8b8664");
    drawnBranch(g, [[-2, 198], [48, 176], [78, 130], [80, 88], [74, 54]].map((p) => at(...p)), px, false, "#8b8664");
    g.fillStyle = "#1f1d1a";
    g.fillRect(at(-9, 0)[0], at(0, 184)[1], 18 * px, 10 * px);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    // The two letters laced together, with their black shadow.
    for (const [letter, size, x, y] of [["F", 112, -20, 150], ["R", 96, 16, 128]]) {
      g.font = `700 ${size * px}px "Times New Roman", "Noto Serif", serif`;
      g.fillStyle = "#1b1a1a";
      g.fillText(letter, ...at(x + 4, y + 3));
      g.fillStyle = "#8d8a78";
      g.fillText(letter, ...at(x, y));
    }
    g.fillStyle = "#6d6d6d";
    for (const [x, y] of [[-100, 50], [100, 60], [-100, 165], [98, 158], [-60, 214], [60, 212]]) { g.beginPath(); g.arc(...at(x, y), 2.6 * px, 0, Math.PI * 2); g.fill(); }
  }, 384);
  fixtureBox(front, "iron", BOARD, top - 0.02, 0.055, 0.2, 0.05, 0.05, 0x4b4a44);
  const french = [0x22387f, 0xf0f0ec, 0xc8303c];
  flag(front, [BOARD + 0.05, top - 0.03, 0.08], [BOARD + 0.18, 60.14, 0.42], french);
  flag(front, [BOARD, top - 0.03, 0.09], [BOARD - 0.01, 60.17, 0.48], [0x22429e], true);
  flag(front, [BOARD - 0.05, top - 0.03, 0.08], [BOARD - 0.2, 60.14, 0.42], french);
}

/** Flag hanging still from a leaning pole with its gilt spearhead: bands along the fly, narrow and folded. */
export function flag(edge, foot, head, bands, stars) {
  beam("paint", edge.at(...foot), edge.at(...head), 0.009, 0x4d7f92, true);
  // Spearhead: a flat lozenge crossed by a thinner one, on a small ring.
  const pole = foot.map((v, k) => head[k] - v), length = Math.hypot(...pole), up = pole.map((v) => v / length), gilt = color(0xb79a5a);
  const tip = (t, w, out = 0) => head.map((v, k) => v + up[k] * t + (k === 0 ? w : 0) + (k === 2 ? out : 0));
  ball("paint", ...edge.at(...tip(0.008, 0)), 0.014, 0.012, 0.014, edge.yaw, 0xa88c50);
  for (const [w, out] of [[0.02, 0], [0, 0.011]]) for (const side of [-1, 1]) {
    const lozenge = [tip(0.015, 0), tip(0.05, w, out), tip(0.12, 0), tip(0.05, -w, -out)];
    wallQuad(edge, "paint", lozenge, [head[0] + (w ? 0 : side), head[1], head[2] + (w ? side : 0)], gilt);
  }
  const at = (s, t) => {
    const p = mix(0.36, 0.97, s), hoist = foot.map((v, k) => mix(v, head[k], p));
    const gather = Math.min(1, t * 2.2), width = mix(0.3, 0.19, gather) + 0.06 * t;
    const u = mix(hoist[0], mix(foot[0], head[0], 0.75) + (s - 0.5) * width, gather);
    return [u, hoist[1] - t * (0.6 + 0.24 * s), mix(hoist[2], head[2] - 0.08, gather) + Math.sin(s * 10 + t * 2.4) * 0.04 * gather];
  };
  const N = 18, M = 9, both = (p, shade) => { for (const side of [1, -1]) wallQuad(edge, "paint", p, [p[0][0], p[0][1], p[0][2] + side], shade); };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    // The hollows of the folds are darker.
    const fold = 0.86 + 0.14 * Math.sin(((i + 0.5) / N) * 10 + ((j + 0.5) / M) * 2.4) * Math.min(1, ((j + 0.5) / M) * 2.2);
    both([at(i / N, j / M), at((i + 1) / N, j / M), at((i + 1) / N, (j + 1) / M), at(i / N, (j + 1) / M)], color(bands[Math.floor((j / M) * bands.length)]).multiplyScalar(fold));
  }
  if (!stars) return;
  // Circle of twelve five-pointed stars just off the cloth on both sides.
  for (let k = 0; k < 12; k++) {
    const s = 0.5 + 0.34 * Math.cos((k * Math.PI) / 6), t = 0.5 + 0.27 * Math.sin((k * Math.PI) / 6);
    for (const lift of [0.005, -0.005]) {
      const ring = Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.4 : 1, q = at(s + 0.075 * r * Math.cos(a), t - 0.05 * r * Math.sin(a));
        return [q[0], q[1], q[2] + lift];
      }), c = at(s, t);
      for (let i = 0; i < 10; i += 2) wallQuad(edge, "paint", [[c[0], c[1], c[2] + lift], ring[(i + 9) % 10], ring[i], ring[i + 1]], [c[0], c[1], c[2] + Math.sign(lift)], color(0xf0cf2e));
    }
  }
}
