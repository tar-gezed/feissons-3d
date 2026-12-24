// Town hall (64). The roof is the hipped one of the LiDAR with level eaves; its outline then falls to the pixel on
// the Savoie PCRS, 1.4 m west of the cadastre. The front was measured on Street View LqfyHs (2024), whose camera was
// fitted on the four corners of the wall and the two ends of the gutter (residual under 10 cm). u runs from the west
// corner of the front, heights are in metres.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { pierceWall, wallQuad } from "../openings.js";
import { signBoard } from "../signBoards.js";
import { beam, box, chimneyHead, facadePanel, fixtureBox, pottedFlowers, segment, topTri } from "../primitives.js";

const EAVE = 62.87, WALL_TOP = 62.5, OVERHANG = 0.8;
const RENDER = 0xf9d8b2, GREY = 0xc9cfd6, REVEAL = 0xd6dad9, WOOD = 0xb8764a, SHUTTER = 0xb0714e;

/** Two branches of laurel tied at the foot, around (x, y). */
function laurel(g, x, y, r, leaf, tint) {
  g.fillStyle = tint;
  for (const s of [-1, 1]) for (let k = 0; k < 15; k++) {
    const a = Math.PI * 0.5 + s * (0.18 + k * 0.155);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(x + Math.cos(a) * (r + side * leaf * 0.48), y + Math.sin(a) * (r + side * leaf * 0.48));
      g.rotate(a + s * (Math.PI / 2 - side * 0.5));
      g.beginPath();
      g.ellipse(0, 0, leaf, leaf * 0.35, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
}

/** Painted board or slab cut to `outline` [u, y], its picture drawn on a canvas that covers its bounding box. */
function drawnPanel(edge, outline, depth, rim, draw, size = 512) {
  const { architecture, anisotropy, physical } = getBuildingContext();
  const us = outline.map(([u]) => u), ys = outline.map(([, y]) => y);
  const u0 = Math.min(...us), u1 = Math.max(...us), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = Math.round((size * (y1 - y0)) / (u1 - u0));
  // Seen from the street, u runs to the left.
  const ctx = canvas.getContext("2d"), scale = size / (u1 - u0);
  draw(ctx, canvas.width, canvas.height, scale);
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
  const mesh = new T.Mesh(geometry, physical({ map, roughness: 0.7, side: T.DoubleSide }));
  mesh.receiveShadow = true;
  architecture.add(mesh);
  const middle = [(u0 + u1) / 2, (y0 + y1) / 2];
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length], out = [p[0] * 2 - middle[0] + (q[0] - p[0]), p[1] * 2 - middle[1] + (q[1] - p[1])];
    wallQuad(edge, "paint", [[...p, 0], [...q, 0], [...q, depth], [...p, depth]], [...out, depth / 2], color(rim));
  });
}

/** Two-leaved casement standing at the back of its opening. */
function casement(edge, u0, u1, y0, y1, depth, { transom = 0, wood = WOOD, rail = 0.055 } = {}) {
  const u = (u0 + u1) / 2, y = (y0 + y1) / 2, w = u1 - u0, h = y1 - y0;
  facadePanel(edge, "glass", u0, u1, y0, y0, y1, y1, color(0x5f676b), -depth - 0.02);
  for (const s of [-1, 1]) {
    fixtureBox(edge, "timber", u + (s * (w - rail)) / 2, y, -depth, rail, h, 0.06, wood);
    fixtureBox(edge, "timber", u, y + (s * (h - rail)) / 2, -depth, w - rail * 2, rail, 0.06, wood);
    fixtureBox(edge, "timber", u + s * 0.037, y, -depth + 0.006, 0.062, h - rail * 2, 0.07, wood);
  }
  if (transom) for (const s of [-1, 1]) fixtureBox(edge, "timber", u + (s * w) / 4 + s * 0.02, y0 + h * transom, -depth, w / 2 - 0.12, 0.03, 0.045, wood);
}

/** Louvred shutter fastened open against the wall, between u0 and u1. */
function shutter(edge, u0, u1, y0, y1) {
  const u = (u0 + u1) / 2, w = u1 - u0, h = y1 - y0, lock = y0 + h * 0.46;
  for (const x of [u0 + 0.035, u1 - 0.035]) fixtureBox(edge, "timber", x, y0 + h / 2, 0.05, 0.07, h, 0.036, SHUTTER);
  for (const [y, t] of [[y0 + 0.05, 0.1], [lock, 0.12], [y1 - 0.045, 0.09]]) fixtureBox(edge, "timber", u, y, 0.05, w - 0.14, t, 0.034, SHUTTER);
  fixtureBox(edge, "timber", u, y0 + h / 2, 0.036, w - 0.14, h - 0.1, 0.008, 0x6a3d29);
  for (const [a, b] of [[y0 + 0.1, lock - 0.06], [lock + 0.06, y1 - 0.09]]) {
    const n = Math.round((b - a) / 0.062);
    for (let k = 0; k < n; k++) fixtureBox(edge, "timber", u, a + ((b - a) * (k + 0.5)) / n, 0.052, w - 0.14, 0.036, 0.024, k % 2 ? 0xbb7b57 : 0xa86a49);
  }
  fixtureBox(edge, "iron", u, lock, 0.071, 0.14, 0.022, 0.01, 0x2c2320);
}

/** Glazed case of the notices, its papers in the sheet of the signs. */
function noticeBoard(edge, u0, u1, y0, y1, doors, name) {
  const frame = 0xc9cdcd;
  for (const y of [y0 + 0.02, y1 - 0.02]) fixtureBox(edge, "zinc", (u0 + u1) / 2, y, 0.035, u1 - u0, 0.04, 0.07, frame);
  for (let k = 0; k <= doors; k++) fixtureBox(edge, "zinc", mix(u0 + 0.02, u1 - 0.02, k / doors), (y0 + y1) / 2, 0.035, k && k < doors ? 0.055 : 0.04, y1 - y0 - 0.08, 0.07, frame);
  signBoard(name, edge, (u0 + u1) / 2, (y0 + y1) / 2, 0.034);
}

/** Flag hanging still from a leaning pole: bands along the fly, narrow and folded. */
export function flag(edge, foot, head, bands, stars) {
  beam("timber", edge.at(...foot), edge.at(...head), 0.013, 0xb08d5c, true);
  const at = (s, t) => {
    const p = mix(0.4, 0.97, s), hoist = foot.map((v, k) => mix(v, head[k], p));
    const gather = Math.min(1, t * 2.2), width = mix(0.3, 0.21, gather) + 0.05 * t;
    const u = mix(hoist[0], mix(foot[0], head[0], 0.75) + (s - 0.5) * width, gather);
    return [u, hoist[1] - t * (0.62 + 0.24 * s), mix(hoist[2], head[2] - 0.08, gather) + Math.sin(s * 10 + t * 2.4) * 0.04 * gather];
  };
  const N = 18, M = 9, both = (p, shade) => { for (const side of [1, -1]) wallQuad(edge, "paint", p, [p[0][0], p[0][1], p[0][2] + side], shade); };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    // The hollows of the folds are darker.
    const fold = 0.86 + 0.14 * Math.sin(((i + 0.5) / N) * 10 + ((j + 0.5) / M) * 2.4) * Math.min(1, ((j + 0.5) / M) * 2.2);
    both([at(i / N, j / M), at((i + 1) / N, j / M), at((i + 1) / N, (j + 1) / M), at(i / N, (j + 1) / M)], color(bands[Math.floor((j / M) * bands.length)]).multiplyScalar(fold));
  }
  if (!stars) return;
  // Circle of twelve stars, each two crossed lozenges just off the cloth on both sides.
  for (let k = 0; k < 12; k++) {
    const s = 0.5 + 0.34 * Math.cos((k * Math.PI) / 6), t = 0.5 + 0.27 * Math.sin((k * Math.PI) / 6);
    for (const lift of [0.005, -0.005]) for (const [a, b] of [[0.07, 0.018], [0.025, 0.05]]) {
      const p = [[-a, 0], [0, -b], [a, 0], [0, b]].map(([x, y]) => { const q = at(s + x, t + y); return [q[0], q[1], q[2] + lift]; });
      wallQuad(edge, "paint", p, [p[0][0], p[0][1], p[0][2] + Math.sign(lift)], color(0xe6bd2c));
    }
  }
}

function streetFront(front, low, floor) {
  const windows = [2.18, 5.3, 8.27, 11.31], w = 0.54, sill = 59.86, head = 61.92;
  const doorway = { u0: 1.52, u1: 2.94, y0: floor, y1: 58.12, arch: true, band: 0.12, depth: 0.24, solid: true };
  const blindWindow = { u0: 4.71, u1: 5.91, y0: 56.25, y1: 58.17, band: 0.14, depth: 0.12 };
  const office = { u0: 7.63, u1: 8.76, y0: 56.25, y1: 58.17, band: 0.14, depth: 0.22 };
  const blindArch = { u0: 10.56, u1: 11.8, y0: 56.32, y1: 58.28, arch: true, band: 0.14, depth: 0.16 };
  const paint = { reveal: color(GREY) };
  pierceWall(front, "plaster", {
    low,
    high: WALL_TOP,
    shade: color(RENDER),
    openings: [
      ...windows.map((u) => ({ u0: u - w, u1: u + w, y0: sill, y1: head, band: 0.05, depth: 0.27, reveal: color(REVEAL) })),
      ...[doorway, blindWindow, office, blindArch].map((o) => ({ ...o, ...paint })),
    ],
  });
  const ledge = (u0, u1, y, shade) => fixtureBox(front, "plaster", (u0 + u1) / 2, y - 0.055, 0.04, u1 - u0, 0.11, 0.08, shade);
  for (const u of windows) {
    casement(front, u - w, u + w, sill, head, 0.24, { transom: 0.7 });
    ledge(u - w - 0.07, u + w + 0.07, sill, 0xd0cfc9);
    shutter(front, u + w + 0.01, u + w + 0.51, sill + 0.01, head - 0.03);
    shutter(front, u - w - 0.51, u - w - 0.01, sill + 0.01, head - 0.03);
    // Low iron rail, with the holder of the flower boxes.
    for (const [y, r] of [[0.27, 0.016], [0.13, 0.01]]) beam("iron", front.at(u - w, sill + y, -0.06), front.at(u + w, sill + y, -0.06), r, 0x2f2a27, true);
    for (const x of [-0.38, -0.13, 0.13, 0.38]) beam("iron", front.at(u + x, sill, -0.06), front.at(u + x, sill + 0.27, -0.06), 0.009, 0x2f2a27, true);
  }
  // Ground floor: two openings walled up behind grey panels, the window of the office.
  facadePanel(front, "paint", blindWindow.u0, blindWindow.u1, blindWindow.y0, blindWindow.y0, blindWindow.y1, blindWindow.y1, color(0xb0b0ac), -blindWindow.depth);
  ledge(blindWindow.u0 - 0.2, blindWindow.u1 + 0.2, blindWindow.y0, GREY);
  casement(front, office.u0, office.u1, office.y0, office.y1, office.depth - 0.03, { wood: 0xc07a4a, rail: 0.075 });
  ledge(office.u0 - 0.2, office.u1 + 0.2, office.y0, GREY);
  const c = (blindArch.u0 + blindArch.u1) / 2, r = (blindArch.u1 - blindArch.u0) / 2, spring = blindArch.y1 - r;
  const back = [[blindArch.u0, blindArch.y0], [blindArch.u1, blindArch.y0]];
  for (let k = 0; k <= 14; k++) back.push([c + r * Math.cos((Math.PI * k) / 14), spring + r * Math.sin((Math.PI * k) / 14)]);
  for (let k = 2; k < back.length; k++) wallQuad(front, "paint", [back[0], back[k - 1], back[k], back[k]].map((p) => [...p, -blindArch.depth]), [c, spring, 1], color(0xb0b0ac));
  fixtureBox(front, "plaster", c, spring - 0.04, -0.09, r * 2, 0.07, 0.14, GREY);
  ledge(blindArch.u0 - 0.16, blindArch.u1 + 0.16, blindArch.y0, GREY);
  entrance(front, doorway);
  noticeBoard(front, 3.09, 4.51, 56.48, 57.48, 2, "noticesDoor");
  noticeBoard(front, 8.94, 10.4, 56.46, 57.54, 2, "noticesOffice");
  noticeBoard(front, 12.33, 13.08, 56.64, 57.62, 1, "noticesCorner");
  memorial(front);
  nameBoard(front);
  // Shield and three flags over the name board.
  const shield = [[1.94, 59.42], [2.38, 59.42], [2.38, 59.1], [2.3, 59.0], [2.16, 58.93], [2.02, 59.0], [1.94, 59.1]];
  drawnPanel(front, shield, 0.03, 0xe8e6dc, (g, W, H) => {
    for (const [k, tint] of ["#26407c", "#eeeeea", "#eeeeea"].entries()) {
      g.fillStyle = tint;
      g.fillRect((W * k) / 3, 0, W / 3 + 1, H);
    }
    g.fillStyle = "#b8362f";
    g.fillRect(W * 0.9, 0, W * 0.1, H);
    laurel(g, W * 0.5, H * 0.5, W * 0.29, W * 0.07, "#8d8436");
    g.fillStyle = "#3a3a30";
    g.font = `700 ${W * 0.3}px Georgia, serif`;
    g.textAlign = "center";
    g.fillText("RF", W * 0.5, H * 0.6);
  }, 256);
  fixtureBox(front, "iron", 2.16, 59.36, 0.07, 0.2, 0.05, 0.08, 0x4b4a44);
  const french = [0x2b4389, 0xecece8, 0xc0342f];
  flag(front, [2.22, 59.36, 0.1], [2.4, 60.42, 0.42], french);
  flag(front, [2.16, 59.36, 0.12], [2.15, 60.48, 0.5], [0x27449a], true);
  flag(front, [2.1, 59.36, 0.1], [1.9, 60.4, 0.42], french);
}

function entrance(front, { u0, u1, y0: floor, y1, depth }) {
  const c = (u0 + u1) / 2, r = (u1 - u0) / 2, spring = y1 - r, d = -depth + 0.04, wood = 0xa2643e;
  // Fanlight.
  const arc = Array.from({ length: 15 }, (_, k) => [c + r * Math.cos((Math.PI * k) / 14), spring + r * Math.sin((Math.PI * k) / 14)]);
  for (let k = 1; k < arc.length; k++) {
    wallQuad(front, "glass", [[c, spring], arc[k - 1], arc[k], arc[k]].map((p) => [...p, d - 0.02]), [c, spring, 1], color(0x5f676b));
    beam("timber", front.at(...arc[k - 1], d + 0.02), front.at(...arc[k], d + 0.02), 0.07, 0xb0714a);
  }
  for (let k = 1; k <= 6; k++) {
    const a = (Math.PI * k) / 7;
    beam("timber", front.at(c + 0.17 * Math.cos(a), spring + 0.17 * Math.sin(a), d + 0.01), front.at(c + (r - 0.03) * Math.cos(a), spring + (r - 0.03) * Math.sin(a), d + 0.01), 0.032, 0xc88a58);
  }
  for (let k = 0; k < 8; k++) {
    const p = (Math.PI * k) / 8, q = (Math.PI * (k + 1)) / 8;
    beam("timber", front.at(c + 0.16 * Math.cos(p), spring + 0.16 * Math.sin(p), d + 0.01), front.at(c + 0.16 * Math.cos(q), spring + 0.16 * Math.sin(q), d + 0.01), 0.04, 0xc88a58);
  }
  fixtureBox(front, "timber", c, spring - 0.02, d + 0.035, r * 2, 0.13, 0.13, wood);
  fixtureBox(front, "paint", c, spring - 0.01, d + 0.104, 0.17, 0.1, 0.008, 0xc88a58);
  // Two leaves: the narrow one on the left when facing the door, glazed over horizontal boards.
  const top = spring - 0.085, split = u0 + (u1 - u0) * 0.645, y = (floor + top) / 2, h = top - floor;
  for (const [a, b] of [[u0, split - 0.004], [split + 0.004, u1]]) {
    const m = (a + b) / 2, w = b - a, sash = 0.105, glass = floor + 0.93;
    for (const x of [a + sash / 2, b - sash / 2]) fixtureBox(front, "timber", x, y, d, sash, h, 0.07, wood);
    for (const [at, t] of [[floor + 0.08, 0.16], [glass - 0.05, 0.1], [top - 0.06, 0.12]]) fixtureBox(front, "timber", m, at, d, w - sash * 2, t, 0.065, wood);
    facadePanel(front, "glass", a + sash, b - sash, glass, glass, top - 0.12, top - 0.12, color(0x59626a), d);
    for (let k = 0; k < 6; k++) fixtureBox(front, "timber", m, floor + 0.16 + ((glass - 0.26 - floor) * (k + 0.5)) / 6, d - 0.005, w - sash * 2, (glass - 0.26 - floor) / 6 - 0.008, 0.045, k % 2 ? 0xac6b43 : 0x9d603b);
  }
  fixtureBox(front, "zinc", split - 0.055, floor + 1.04, d + 0.05, 0.035, 0.22, 0.03, 0xc9cbc8);
  fixtureBox(front, "zinc", split - 0.1, floor + 1.09, d + 0.08, 0.12, 0.022, 0.022, 0xc9cbc8);
  const wide = (u0 + split) / 2;
  fixtureBox(front, "paint", wide + 0.12, floor + 1.4, d + 0.004, 0.19, 0.27, 0.004, 0xf2ecb8);
  fixtureBox(front, "paint", wide - 0.11, floor + 1.39, d + 0.004, 0.2, 0.28, 0.004, 0xf4f4f0);
  // Rubber mat on the pavement.
  const { ground, batches } = getBuildingContext(), mat = [[u0, 0.05], [u1, 0.05], [u1, 0.95], [u0, 0.95]].map(([u, v]) => {
    const [x, , z] = front.at(u, 0, v);
    return [x, ground(x, z) + 0.03, z];
  });
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) topTri(batches.paint, mat[i], mat[j], mat[k], color(0x1b1b1c), [[0, 0], [1, 0], [1, 1]]);
}

/** 1914-1918 memorial: white slab with its wreath, sword and columns of names, over a flower box on brackets. */
function memorial(front) {
  const c = 6.79, half = 0.62, foot = 58.19, shoulder = 59.52, crown = 60.08;
  const right = [[0.62, foot], [0.62, foot + 0.17], [0.55, foot + 0.24], [0.55, shoulder - 0.12], [0.62, shoulder - 0.06], [0.62, shoulder + 0.03], [0.51, shoulder + 0.09]];
  const arc = Array.from({ length: 11 }, (_, k) => [0.46 * Math.cos((Math.PI * k) / 10), shoulder + 0.12 + (crown - shoulder - 0.12) * Math.sin((Math.PI * k) / 10)]);
  const outline = [...right, ...arc, ...right.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => [c + x, y]);
  drawnPanel(front, outline, 0.045, 0xf0f0ea, (g, W, H) => {
    g.fillStyle = "#eef0ea";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#dfe4dd";
    g.fillRect(W * 0.13, H * 0.36, W * 0.74, H * 0.54);
    const ink = "#565c54", dark = "#2b3029";
    g.fillStyle = ink;
    g.textAlign = "center";
    // Heading on an arc.
    const text = "A LA MEMOIRE DES ENFANTS DE FEISSONS SUR SALINS";
    g.font = `600 ${W * 0.034}px Georgia, serif`;
    for (let k = 0; k < text.length; k++) {
      const a = Math.PI * (1.06 + (0.88 * k) / (text.length - 1));
      g.save();
      g.translate(W / 2 + Math.cos(a) * W * 0.32, H * 0.255 + Math.sin(a) * W * 0.32);
      g.rotate(a + Math.PI / 2);
      g.fillText(text[k], 0, 0);
      g.restore();
    }
    g.font = `600 ${W * 0.05}px Georgia, serif`;
    g.fillText("1914", W * 0.17, H * 0.35);
    g.fillText("1918", W * 0.83, H * 0.35);
    g.font = `600 ${W * 0.04}px Georgia, serif`;
    g.fillText("MORTS POUR LA FRANCE", W / 2, H * 0.44);
    // Wreath of two laurel branches with the helmet at its foot.
    laurel(g, W / 2, H * 0.27, W * 0.13, W * 0.027, dark);
    g.beginPath();
    g.ellipse(W / 2, H * 0.345, W * 0.055, W * 0.035, 0, 0, Math.PI * 2);
    g.fill();
    // Sword.
    g.fillRect(W * 0.488, H * 0.52, W * 0.024, H * 0.33);
    g.fillRect(W * 0.44, H * 0.56, W * 0.12, H * 0.009);
    g.beginPath();
    g.arc(W / 2, H * 0.512, W * 0.018, 0, Math.PI * 2);
    g.fill();
    // Names, too small to be read from the street.
    g.fillStyle = "#a3a99f";
    for (const [x, start] of [[0.16, 0.53], [0.57, 0.515]]) for (let k = 0; k < 9; k++) {
      const wide = 0.2 + 0.07 * (((k * 7 + x * 50) % 5) / 4);
      if (k % 4 === 0) g.fillRect(W * (x + 0.09), H * (start + k * 0.036), W * 0.07, H * 0.008);
      else g.fillRect(W * x, H * (start + k * 0.036), W * wide, H * 0.0075);
    }
    g.strokeStyle = "#c9cfc7";
    g.lineWidth = W * 0.008;
    g.strokeRect(W * 0.13, H * 0.36, W * 0.74, H * 0.54);
  }, 640);
  const box0 = 57.46;
  fixtureBox(front, "plaster", c, box0 + 0.255, 0.19, 1.29, 0.09, 0.38, 0xbfbeb8);
  fixtureBox(front, "plaster", c, box0 + 0.155, 0.17, 1.22, 0.11, 0.34, GREY);
  fixtureBox(front, "plaster", c, box0 + 0.06, 0.15, 1.12, 0.08, 0.3, GREY);
  for (const s of [-1, 1]) {
    fixtureBox(front, "plaster", c + s * 0.4, box0 - 0.02, 0.12, 0.15, 0.08, 0.24, GREY);
    fixtureBox(front, "plaster", c + s * 0.4, box0 - 0.09, 0.08, 0.13, 0.06, 0.16, GREY);
  }
  for (let k = 0; k < 6; k++) {
    const [x, y, z] = front.at(c - 0.42 + k * 0.17, box0 + 0.29, 0.19 + (k % 2) * 0.03);
    pottedFlowers(x, y, z, k % 2 ? 0.1 : 0.13, [0x9a3a4a, 0xb86a62], { kind: k % 2 ? "heather" : "dry" });
  }
  return half;
}

/** Carved board with its blue, white and red letters. */
function nameBoard(front) {
  const c = 2.235, half = 0.73, outline = [];
  for (let k = 0; k <= 8; k++) outline.push([c + half * Math.cos(-Math.PI / 2 + (Math.PI * k) / 8) * 0.14 + half * 0.86, 58.55 + 0.165 * Math.sin(-Math.PI / 2 + (Math.PI * k) / 8)]);
  for (let k = 1; k < 8; k++) outline.push([c + half * 0.86 * (1 - k / 4), 58.715 + 0.055 * Math.sin((Math.PI * k) / 8)]);
  for (let k = 0; k <= 8; k++) outline.push([c - half * Math.cos(Math.PI / 2 - (Math.PI * k) / 8) * 0.14 - half * 0.86, 58.55 + 0.165 * Math.sin(Math.PI / 2 - (Math.PI * k) / 8)]);
  for (let k = 1; k < 8; k++) outline.push([c - half * 0.86 * (1 - k / 4), 58.385 + 0.055 * Math.sin((Math.PI * k) / 8)]);
  drawnPanel(front, outline, 0.045, 0x5a2f1b, (g, W, H) => {
    g.fillStyle = "#9a5834";
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 42; k++) {
      g.fillStyle = k % 3 ? "rgba(60,26,12,.16)" : "rgba(190,120,78,.16)";
      g.fillRect(0, (H * k) / 42 + Math.sin(k * 2.3) * 2, W, 1 + (k % 4));
    }
    g.font = `900 ${H * 0.62}px "Trebuchet MS", Arial, sans-serif`;
    g.textBaseline = "middle";
    g.textAlign = "center";
    const letters = [["M", 0.235, "#5b82ea"], ["A", 0.37, "#5b82ea"], ["I", 0.47, "#ffffff"], ["R", 0.56, "#ffffff"], ["I", 0.655, "#e2703f"], ["E", 0.745, "#e2703f"]];
    for (const [letter, x, tint] of letters) {
      const y = H * (0.44 + 0.9 * (x - 0.49) ** 2);
      g.fillStyle = "#3d1f10";
      g.fillText(letter, W * x + 4, y + 5);
      g.fillStyle = tint;
      g.fillText(letter, W * x, y);
    }
    g.strokeStyle = "#4a2413";
    g.lineWidth = 5;
    for (const s of [-1, 1]) for (const lean of [-0.12, 0, 0.12]) {
      g.beginPath();
      g.moveTo(W * (0.5 + s * 0.345), H * 0.55);
      g.lineTo(W * (0.5 + s * 0.44), H * (0.55 + lean * 1.4));
      g.stroke();
    }
  }, 1024);
}

/** Folded snow stops, one every other sheet and row, as on the PCRS and on V0HAc4. */
function snowStops([h, v, u0, u1, sl, sr, sw, se], rim, at) {
  const { batches } = getBuildingContext(), y = (a, b) => Math.min(h - sl * (v - b), h - sr * (b - v), h - sw * (u0 - a), h - se * (a - u1));
  const pitch = 0.42, gap = 0.52, half = 0.15, dark = [color(0x46504c), color(0x3b423f), color(0x4d4a46)];
  const sides = [[rim[0], [1, 0], [0, 1]], [rim[1], [0, 1], [-1, 0]], [rim[2], [-1, 0], [0, -1]], [rim[3], [0, -1], [1, 0]]];
  sides.forEach(([origin, along, inward], side) => {
    const next = rim[(side + 1) % 4], length = Math.abs(next[0] - origin[0]) + Math.abs(next[1] - origin[1]);
    for (let row = 0; row < 12; row++) for (let k = 0; k * pitch * 2 < length; k++) {
      const s = 0.35 + (k + (row % 2) / 2) * pitch * 2, d = 0.22 + row * gap;
      const place = (q, w) => [origin[0] + along[0] * q + inward[0] * w, origin[1] + along[1] * q + inward[1] * w];
      // Both ends on this slope, clear of the hips.
      const slope = [sl, se, sr, sw][side], own = (q, w) => Math.abs(y(...place(q, w)) - (EAVE + slope * w)) < 0.004;
      if (!own(s - half - 0.14, d + 0.12) || !own(s + half + 0.14, d + 0.12)) continue;
      const point = (q, w, lift) => {
        const [a, b] = place(q, w), [x, z] = at(a, b);
        return [x, EAVE + slope * w + lift, z];
      };
      const foot = [point(s - half, d, 0.004), point(s + half, d, 0.004)], top = [point(s - half, d + 0.035, 0.075), point(s + half, d + 0.035, 0.075)], back = [point(s - half, d + 0.11, 0.006), point(s + half, d + 0.11, 0.006)];
      const shade = dark[(row * 5 + k * 3 + side) % 7 === 0 ? 2 : (row + k) % 2];
      for (const [p, q, r, t] of [[foot[0], foot[1], top[1], top[0]], [top[0], top[1], back[1], back[0]]]) {
        topTri(batches.iron, p, q, r, shade, [[0, 0], [1, 0], [1, 1]]);
        topTri(batches.iron, p, r, t, shade, [[0, 0], [1, 1], [0, 1]]);
      }
    }
  });
}

/** Hipped roof with level eaves, boarded soffit, gutters; returns the walls' corners. */
function hippedRoof(survey, at) {
  const { batches } = getBuildingContext();
  const [h, v, u0, u1, sl, sr, sw, se] = survey.hip, fall = h - EAVE;
  const rim = [[u0 - fall / sw, v - fall / sl], [u1 + fall / se, v - fall / sl], [u1 + fall / se, v + fall / sr], [u0 - fall / sw, v + fall / sr]];
  const inset = (d) => rim.map(([a, b], i) => [a + (i === 0 || i === 3 ? d : -d), b + (i < 2 ? d : -d)]);
  const point = ([a, b], y) => {
    const [x, z] = at(a, b);
    return [x, y, z];
  };
  const ridge = [point([u0, v], h), point([u1, v], h)], eave = rim.map((p) => point(p, EAVE));
  const sheet = color(0xc0cac5), uv = ([x, , z]) => [x * 0.37, z * 0.33];
  for (const slope of [[eave[0], eave[1], ridge[1], ridge[0]], [eave[1], eave[2], ridge[1]], [eave[2], eave[3], ridge[0], ridge[1]], [eave[3], eave[0], ridge[0]]]) {
    for (let k = 2; k < slope.length; k++) topTri(batches.zinc, slope[0], slope[k - 1], slope[k], sheet, [uv(slope[0]), uv(slope[k - 1]), uv(slope[k])]);
  }
  for (const [a, b] of [[eave[0], ridge[0]], [eave[3], ridge[0]], [eave[1], ridge[1]], [eave[2], ridge[1]], [ridge[0], ridge[1]]]) beam("zinc", a, b, 0.13, 0xb3bcb8, false, 0.035);
  snowStops(survey.hip, rim, at);
  // Soffit of six boards along each side, mitred at the corners.
  const boards = 6, lip = 0.03;
  const line = (k) => inset(mix(OVERHANG, lip, k / boards)).map((p) => point(p, mix(WALL_TOP - 0.01, EAVE - 0.21, k / boards)));
  for (let k = 0; k < boards; k++) {
    const inner = line(k ? k + 0.03 : -0.4), outer = line(k + 0.97);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, shade = color(0xd2875c).multiplyScalar(0.88 + 0.24 * (((k * 5 + i * 3) % 7) / 6));
      const quad = [inner[i], inner[j], outer[j], outer[i]];
      // Seen from below: the normal looks down.
      const n = (quad[1][2] - quad[0][2]) * (quad[2][0] - quad[0][0]) - (quad[1][0] - quad[0][0]) * (quad[2][2] - quad[0][2]);
      batches.timber.quad(...(n > 0 ? quad.reverse() : quad), shade, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = rim[i], b = rim[(i + 1) % 4], out = i % 2 ? [i === 1 ? 1 : -1, 0] : [0, i === 0 ? -1 : 1];
    const shift = (p, d, along) => [p[0] + out[0] * d + along[0], p[1] + out[1] * d + along[1]];
    const run = [Math.sign(Math.round(b[0] - a[0])), Math.sign(Math.round(b[1] - a[1]))];
    const ends = (d, more) => [shift(a, d, run.map((r) => -r * more)), shift(b, d, run.map((r) => r * more))];
    const [p, q] = ends(-0.012, -0.012), [s, t] = ends(0.075, 0.12);
    beam("timber", point(p, EAVE - 0.108), point(q, EAVE - 0.108), 0.022, 0x96583a, false, 0.21);
    beam("zinc", point(s, EAVE - 0.1), point(t, EAVE - 0.1), 0.068, 0x8b938f, true);
  }
  return inset(OVERHANG);
}

/** Draws the town hall; `at(u, v)` is the frame of the survey. Returns its four corners, from the north-west one. */
export function addTownHall(survey, at) {
  const { ground } = getBuildingContext();
  const corners = hippedRoof(survey, at).map((p) => at(...p));
  const [front, east, south, west] = corners.map((p, i) => segment(p, corners[(i + 1) % 4], 1));
  const low = (edge) => (u) => {
    const [x, , z] = edge.at(u, 0, 0.05), [i, , k] = edge.at(u, 0, -0.15);
    return Math.min(ground(x, z), ground(i, k)) - 0.2;
  };
  const threshold = front.at(2.23, 0, 0.2);
  streetFront(front, low(front), ground(threshold[0], threshold[2]) + 0.035);

  // East gable (2iQTcb, V0HAc4): blank but for a window and a tiny one near the eaves, white surrounds.
  const white = color(0xdfe3e2), render = color(RENDER);
  const pair = { u0: 0.71, u1: 1.67, y0: 60.66, y1: 61.83, band: 0.13, depth: 0.2, reveal: white };
  const tiny = { u0: 3.68, u1: 4.03, y0: 61.4, y1: 61.8, band: 0.12, depth: 0.22, reveal: white };
  pierceWall(east, "plaster", { low: low(east), high: WALL_TOP, shade: render, openings: [pair, tiny] });
  casement(east, pair.u0, pair.u1, pair.y0, pair.y1, 0.17, { rail: 0.07 });
  casement(east, tiny.u0, tiny.u1, tiny.y0, tiny.y1, 0.19, { rail: 0.03 });
  fixtureBox(east, "plaster", 1.19, pair.y0 - 0.06, 0.04, 1.3, 0.12, 0.08, 0xdfe3e2);
  fixtureBox(east, "plaster", 3.855, tiny.y0 - 0.05, 0.015, 0.59, 0.1, 0.03, 0xdfe3e2);
  // Painted conduit and its box at the street corner, downpipe with its swan neck at the other end.
  beam("paint", east.at(0.16, 58.6, 0.03), east.at(0.16, WALL_TOP, 0.03), 0.018, RENDER, true);
  fixtureBox(east, "paint", 0.16, 58.55, 0.05, 0.13, 0.17, 0.09, 0xd9d5bd);
  downpipe(east, east.len - 0.4, 0x7c8a84);

  // Valley side (baU4kl, 50X9Ev, 2024): white render, a window and three glazed doors on a long balcony, two windows
  // and two vents over the terrace. `v` runs from the school.
  const v = (x) => south.len - x, floor = 59.32, plain = color(0xf1efe8);
  const room = { u0: v(2.12), u1: v(0.98), y0: 60.28, y1: 61.6, depth: 0.2, reveal: plain, band: 0.07, bandShade: color(0x8f8f8a) };
  const doors = [[3.45, 4.7], [6.2, 7.45], [8.85, 9.95]].map(([a, b]) => ({ u0: v(b), u1: v(a), y0: floor + 0.04, y1: 61.55, depth: 0.2, reveal: plain, band: 0.07, bandShade: color(0x8f8f8a) }));
  const cellar = [[3.65, 4.75], [9.05, 10.15]].map(([a, b]) => ({ u0: v(b), u1: v(a), y0: 57.2, y1: 58.25, depth: 0.2, reveal: plain, band: 0.07, bandShade: color(0x8f8f8a) }));
  pierceWall(south, "plaster", { low: low(south), high: WALL_TOP, shade: plain, openings: [room, ...doors, ...cellar] });
  for (const o of [room, ...doors, ...cellar]) casement(south, o.u0, o.u1, o.y0, o.y1, 0.16, { wood: 0x7d5238, transom: doors.includes(o) ? 0.32 : 0 });
  for (const o of [room, ...cellar]) fixtureBox(south, "plaster", (o.u0 + o.u1) / 2, o.y0 - 0.05, 0.04, o.u1 - o.u0 + 0.2, 0.09, 0.09, 0xdedcd4);
  for (const { u0, u1, y0, y1 } of [room, ...doors]) {
    if (u1 < room.u0) shutter(south, u0 - 0.62, u0 - 0.09, y0, y1);
    shutter(south, u1 + 0.09, u1 + 0.62, y0, y1);
  }
  for (const a of [1.05, 6.35]) fixtureBox(south, "iron", v(a + 0.55), 57.6, 0.01, 1.1, 0.13, 0.03, 0x4c4d4b);
  // Balcony: a slab with its terracotta edge, thin iron guard.
  const [b0, b1] = [v(10.25), v(0.25)], out = 0.98, iron = 0x5f6662;
  box("plaster", ...south.at((b0 + b1) / 2, floor - 0.13, out / 2), b1 - b0, 0.2, out, south.yaw, 0xc67d55);
  box("aged", ...south.at((b0 + b1) / 2, floor - 0.01, out / 2 + 0.02), b1 - b0 + 0.05, 0.05, out + 0.04, south.yaw, 0xc9c6bc);
  const guard = [[b0 + 0.04, 0.05], [b0 + 0.04, out - 0.04], [b1 - 0.04, out - 0.04], [b1 - 0.04, 0.05]];
  for (let k = 1; k < guard.length; k++) {
    const [p, q] = [guard[k - 1], guard[k]], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 0.125);
    const point = (t, h) => south.at(mix(p[0], q[0], t), floor + h, mix(p[1], q[1], t));
    for (const [h, r] of [[0.1, 0.02], [0.8, 0.02], [0.95, 0.04]]) beam("iron", point(0, h), point(1, h), r, iron);
    for (let i = 0; i <= n; i++) beam("iron", point(i / n, i % 12 && i < n ? 0.1 : 0), point(i / n, i % 12 && i < n ? 0.8 : 0.95), i % 12 && i < n ? 0.013 : 0.03, iron);
  }
  fixtureBox(south, "paint", v(6.0), 58.45, 0.09, 0.16, 0.2, 0.16, 0x55483c);

  // Blank west gable over the school wing (UvUQ2P, 2024), with its downpipe and a painted conduit.
  pierceWall(west, "plaster", { low: low(west), high: WALL_TOP, shade: render });
  downpipe(west, 0.45, 0x8b938f, 59.35);
  beam("paint", west.at(west.len - 0.3, 58.9, 0.03), west.at(west.len - 0.3, WALL_TOP, 0.03), 0.018, RENDER, true);

  // Chimney on the front slope, by the west end of the ridge: grey rendered block, slab, clay pot and cowl, aerial.
  const [cx, cz] = at(2.12, 2.49), yaw = front.yaw, top = 66.42;
  box("plaster", cx, (64.3 + top) / 2, cz, 0.72, top - 64.3, 1.12, yaw, 0x97938c);
  box("plaster", cx, top + 0.04, cz, 0.86, 0.08, 1.26, yaw, 0x8c8881);
  const over = (a, b, y) => {
    const [x, z] = at(2.12 + a, 2.49 + b);
    return [x, y, z];
  };
  beam("tiles", over(0, -0.32, top + 0.08), over(0, -0.32, top + 0.42), 0.13, 0xa9583c, true);
  const hood = over(0, 0.24, 0);
  chimneyHead(hood[0], top + 0.1, hood[2], 0.5, yaw, 0xb3aea4);
  beam("zinc", over(0.42, 0.3, 65.7), over(0.42, 0.3, 68.0), 0.018, 0x7d8482, true);
  for (const [y, half] of [[67.9, 0.42], [67.45, 0.3]]) {
    beam("zinc", over(0.42 - half, 0.3, y), over(0.42 + half, 0.3, y), 0.009, 0x8b918f, true);
    for (let k = -3; k <= 3; k++) beam("zinc", over(0.42 + (half * k) / 3, 0.12, y), over(0.42 + (half * k) / 3, 0.48, y), 0.005, 0x8b918f, true);
  }
  return corners;
}

function downpipe(edge, u, shade, foot = null) {
  const { ground } = getBuildingContext(), [x, , z] = edge.at(u, 0, 0.09);
  const path = [[u, EAVE - 0.17, OVERHANG + 0.06], [u, WALL_TOP - 0.02, OVERHANG - 0.1], [u, WALL_TOP - 0.28, 0.16], [u, WALL_TOP - 0.42, 0.09], [u, (foot ?? ground(x, z)) + 0.02, 0.09]];
  for (let k = 1; k < path.length; k++) beam("zinc", edge.at(...path[k - 1]), edge.at(...path[k]), 0.045, shade, true);
  for (let y = WALL_TOP - 1; y > path[4][1] + 0.4; y -= 1.9) fixtureBox(edge, "zinc", u, y, 0.06, 0.12, 0.03, 0.12, shade);
}
