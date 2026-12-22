// "Les Hirondelles": carved sign of the Maison du Villard, from the close photo of the owner. A slice of trunk with its
// bark on top, swallowtail ends, hung from two chains under a fir garland.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { ball, beam } from "../primitives.js";

/** Outline of the board, from its lower left corner, in thousandths of its width. */
const lower = (x) => 12 * Math.sin((x / 1000) * Math.PI) * (x > 270 && x < 880 ? 1 : 0.5);
const CREST = [[-24, 203], [84, 226], [257, 243], [400, 237], [564, 228], [688, 212], [803, 190], [880, 182], [1000, 180]];
const upper = (x) => { const i = Math.max(1, CREST.findIndex((c) => c[0] >= x)), [a, b] = [CREST[i - 1], CREST[i]]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
const LEFT = [[0, 0], [22, 50], [26, 92], [18, 138], [-20, 200]], RIGHT = [[992, 179], [967, 122], [961, 84], [975, 42], [1000, 0]];

/**
 * Strokes of the name, redrawn over the photo: points of the middle of each groove, joined by a smooth curve. x and y in
 * thousandths of the board, y up. The capital opens with a long tail, turns down through a wide bowl, climbs back into
 * the tall loop and ends in the lying loop of its foot.
 */
const STROKES = [
  // L, whose foot runs into the e
  [[310.2, 166], [298.3, 166.4], [282.5, 162.5], [264.6, 154.3], [250.7, 142.1], [244.7, 130.1], [245.7, 121.8], [251.7, 115.3], [262.6, 112.2], [278.5, 113.2], [294.4, 116.1], [312.2, 122.4], [330.1, 133.6], [344, 147.8], [353.9, 158.9], [355.3, 165.8], [349.6, 169.3], [338, 166.5], [326.1, 157.4], [314.2, 144.3], [304.3, 130.2], [296.4, 116.1], [289.4, 103.1], [280.9, 92], [272.1, 86.1], [259.6, 85.1], [242.8, 85.4], [229.9, 83.2], [224.5, 78.9], [227.3, 75.2], [238.8, 75.4], [252.7, 79.2], [266.6, 82.1], [280.5, 80.9], [294.4, 81.8], [306.3, 85.6], [314.2, 89.7], [325.1, 96.2], [334.5, 104.3], [337.6, 109.1], [334.1, 110.9], [327.1, 106.4], [320.6, 97.7], [317.6, 89.3], [321.6, 84.8], [330.1, 87], [342, 96.1], [351.9, 107.2], [358.9, 116.3], [361.1, 119.5]],
  // s
  [[361.1, 119.5], [361.5, 110.4], [362.7, 100.9], [357.5, 92.8], [348.8, 89.3], [342.4, 90.8], [340.8, 94.5]],
  // h
  [[404.6, 92], [418.3, 110.1], [434.3, 132.1], [450.9, 151.6], [466.6, 161.5], [476.2, 158.1], [470.4, 146.2], [453.5, 133.1], [434.3, 119.4], [418.3, 104.4]],
  [[410.4, 93.4], [424.7, 107.7], [437.5, 118.1], [445.5, 119.6], [443.9, 110.6], [437.8, 100.9], [438.5, 93.5], [446.1, 94.6], [457.7, 106], [468.5, 121.2]],
  // i, r
  [[468.5, 121.2], [461.5, 109.3], [455.4, 96.7], [460.5, 92], [471.7, 98.3], [481.3, 111.9], [484.5, 121.5]],
  [[480.7, 122.7], [487.7, 119.7], [494.4, 121.1], [487.7, 109.8], [479.7, 97.2], [483.2, 92.8], [493.4, 98], [504.6, 109.1]],
  // o, n
  [[524.8, 120], [512, 113.7], [503.7, 102.1], [507.5, 94.8], [519, 97.5], [528.6, 108.3], [529.9, 117.2], [524.8, 120]],
  [[528.6, 112.1], [536.6, 114.8], [543, 120], [544.6, 116.2], [538.2, 105.9], [531.2, 95.2]],
  [[533.4, 99.4], [546.2, 113.7], [559, 121.9], [565, 117.9], [559.9, 106.9], [555.4, 98.5], [561.2, 95.8], [572.7, 103.9], [579.7, 111.4]],
  // d
  [[601.5, 113.4], [590.9, 118.3], [577.2, 109.8], [571.4, 98.8], [577.8, 94.1], [591.2, 100.1], [607.2, 116.1], [624.5, 133], [640.5, 142.9], [654.5, 147]],
  [[654.5, 147], [637.3, 131.6], [620.3, 112.2], [611.1, 98.2], [615.5, 92.6], [626.1, 99.2]],
  // e, l, l, e, s
  [[626.1, 99.2], [638.9, 108.3], [644.9, 115.5], [639.2, 117.6], [629.6, 109.1], [626.1, 97.9], [632.5, 92.9], [645.3, 98.2], [660.3, 111.3]],
  [[660.3, 111.3], [680.4, 125.4], [698, 138.2], [704.7, 146.3], [696.4, 147.7], [682.6, 137.2], [667.6, 117.2], [658, 98.5], [661.9, 90.2], [673.1, 95.8]],
  [[673.1, 95.8], [698, 115.8], [722, 131.6], [738.3, 142.1], [733.1, 145.5], [717.2, 137.2], [698, 116.8], [681.4, 96.3], [677.5, 87.9], [683.9, 85.5], [698, 94.1]],
  [[698, 94.1], [710.1, 101.9], [715.9, 107.2], [709.5, 108.3], [699.9, 99.2], [698, 88], [704.4, 83], [717.2, 89], [729.9, 101], [738.3, 108.8]],
  [[738.3, 108.8], [737, 98.3], [733.1, 88.6], [722, 82.7], [714, 84.8], [714.6, 89.6]],
];

/** `X`, `Y`: from thousandths of the board to pixels. */
function paint(ctx, X, Y, s) {
  const p = (x, y) => [X(x), Y(y)], size = (v) => v * s;
  // Pale planed wood: long growth lines that follow the top of the board, a warm heart, dark bark along the edge.
  ctx.fillStyle = "#8f6431";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let k = 0; k < 90; k++) {
    const t = k / 90, tone = noise(k * 3.7);
    ctx.strokeStyle = `rgba(${tone > 0.5 ? "182,138,78" : "104,64,30"},${0.1 + 0.2 * noise(k * 9.1)})`;
    ctx.lineWidth = size(1 + 3.4 * noise(k * 5.3));
    ctx.beginPath();
    for (let x = -20; x <= 1020; x += 20) ctx.lineTo(...p(x, mix(-6, upper(x), t) + 5 * Math.sin(x * 0.007 + k * 0.4)));
    ctx.stroke();
  }
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = ["#4d3a27", "#6d5438", "#8d6d45"][k];
    ctx.lineWidth = size([13, 7, 3][k]);
    ctx.beginPath();
    for (let x = -20; x <= 1020; x += 8) ctx.lineTo(...p(x, upper(x) - [0, 7, 12][k] - 5 * noise(x * 0.13 + k * 7)));
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(92,66,40,.75)";
  ctx.beginPath();
  for (const q of [[-10, 226], [98, 238], [84, 196], [40, 184], [18, 192]]) ctx.lineTo(...p(...q));
  ctx.fill();
  ctx.lineCap = ctx.lineJoin = "round";
  // The name: a groove painted grey-white, its dark hollow in the middle.
  const smoothLine = (points, dx) => {
    ctx.beginPath();
    ctx.moveTo(...p(points[0][0] + dx, points[0][1] - dx));
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
      ctx.bezierCurveTo(...p(b[0] + (c[0] - a[0]) / 6 + dx, b[1] + (c[1] - a[1]) / 6 - dx), ...p(c[0] - (d[0] - b[0]) / 6 + dx, c[1] - (d[1] - b[1]) / 6 - dx), ...p(c[0] + dx, c[1] - dx));
    }
    ctx.stroke();
  };
  for (const [style, width, dx] of [["rgba(58,36,18,.85)", 8.6, 0.8], ["#a3a58f", 6.4, 0], ["#20242e", 2.9, 0]]) {
    ctx.strokeStyle = ctx.fillStyle = style;
    ctx.lineWidth = size(width);
    for (const stroke of STROKES) smoothLine(stroke, dx);
    ctx.beginPath();
    ctx.arc(...p(476.8, 130.3), size(width * 0.5), 0, 7);
    ctx.fill();
  }
  const blob = (x, y, rx, ry, turn, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(...p(x, y), size(rx), size(ry), turn, 0, 7); ctx.fill(); };
  // Garland under the name: leaves, edelweiss and buds on a curved stem.
  ctx.strokeStyle = "#5b4a2c";
  ctx.lineWidth = size(2.4);
  ctx.beginPath();
  for (let x = 236; x <= 752; x += 12) ctx.lineTo(...p(x, 62 + 3 * Math.sin(x * 0.03)));
  ctx.stroke();
  for (let k = 0; k < 44; k++) {
    const x = 246 + k * 10.8, y = 62 + 3 * Math.sin(x * 0.03), side = k % 2 ? 1 : -1;
    blob(x + 5, y + side * (8 + 3 * noise(k * 3.1)), 12.5, 4.2, -side * (0.45 + 0.4 * noise(k * 7.7)), ["#23503f", "#2f6a50", "#456f48"][k % 3]);
  }
  for (const [k, x] of [269, 386, 479, 545, 575, 621, 706].entries()) {
    const y = 63 + 3 * Math.sin(x * 0.03);
    for (let n = 0; n < 6; n++) blob(x + 7.5 * Math.cos(n * 1.047), y + 7.5 * Math.sin(n * 1.047), 7, 3.6, -n * 1.047, k === 4 ? "#d99a86" : "#d6d0ba");
    blob(x, y, 3.6, 3.6, 0, "#c9a03c");
  }
  // The big swallow flies in from the left.
  const fill = (points, style) => { ctx.fillStyle = style; ctx.beginPath(); for (const q of points) ctx.lineTo(...p(...q)); ctx.closePath(); ctx.fill(); };
  ctx.strokeStyle = "#3b3126";
  ctx.lineWidth = size(3);
  ctx.beginPath(); ctx.moveTo(...p(48, 92)); ctx.lineTo(...p(126, 88)); ctx.stroke();
  fill([[62, 146], [104, 122], [150, 96], [140, 84], [100, 100]], "#3d444c");
  fill([[134, 186], [168, 158], [200, 112], [186, 84], [152, 92], [158, 128]], "#5d676c");
  fill([[106, 26], [142, 44], [176, 82], [160, 96], [138, 76]], "#4f5960");
  fill([[116, 104], [150, 108], [192, 98], [214, 84], [190, 74], [150, 80]], "#2e353e");
  fill([[150, 92], [188, 90], [200, 82], [178, 76], [152, 82]], "#cfc6ae");
  blob(203, 85, 9, 6.5, 0, "#2a3038");
  blob(207, 80, 4.6, 3, 0, "#a5523a");
  for (let k = 0; k < 6; k++) {
    ctx.strokeStyle = "rgba(52,58,64,.7)";
    ctx.lineWidth = size(1.4);
    ctx.beginPath(); ctx.moveTo(...p(142 + k * 7, 176 - k * 11)); ctx.lineTo(...p(158 + k * 5, 112 - k * 3)); ctx.stroke();
  }
  // Three of them on a wire.
  ctx.strokeStyle = "#3b3126";
  ctx.lineWidth = size(2.6);
  ctx.beginPath(); ctx.moveTo(...p(752, 72)); ctx.lineTo(...p(900, 62)); ctx.lineTo(...p(944, 50)); ctx.stroke();
  for (const [x, lean] of [[822, 0], [862, 0.1], [908, 0.42]]) {
    const q = (a, b) => [x + a * Math.cos(lean) + b * Math.sin(lean), 66 + b * Math.cos(lean) - a * Math.sin(lean)];
    fill([q(-9, 8), q(-10, 34), q(-4, 44), q(6, 43), q(11, 30), q(8, 6)], "#3f4b63");
    fill([q(-4, 6), q(-6, 28), q(2, 34), q(6, 24), q(5, 6)], "#e6e0cf");
    fill([q(-7, 8), q(-5, -40), q(0, -10), q(5, -42), q(6, 8)], "#39414e");
    blob(...q(1, 42), 8, 6.5, 0, "#38435b");
    blob(...q(3, 38), 4, 3, 0, "#a5523a");
  }
}

/** Board hung on the edge `e`: `u` its middle, `y` its lower edge, `width` in metres. */
export function addHirondelles(e, u, y, width) {
  const { architecture, batches, anisotropy, physical } = getBuildingContext(), k = width / 1000, front = 0.1, back = 0.06;
  const bottom = [], top = [];
  for (let x = 40; x <= 960; x += 40) { bottom.push([x, lower(x)]); top.push([x, upper(x) + 3 * noise(x * 0.31)]); }
  const outline = [...bottom, ...RIGHT.toReversed(), ...top.toReversed(), ...LEFT.toReversed()];
  const canvas = document.createElement("canvas"), W = 1024, H = 288, s = W / 1024;
  canvas.width = W;
  canvas.height = H;
  paint(canvas.getContext("2d"), (x) => (x + 12) * s, (v) => H - (v + 14) * s, s);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = anisotropy(8);
  // Which way u runs, seen from outside.
  const mirrored = e.along[0] * e.normal[1] - e.along[1] * e.normal[0] > 0 ? 1 : -1;
  const at = ([x, h], d) => e.at(u + mirrored * (x - 500) * k, y + h * k, d);
  const position = [], uv = [], triangles = T.ShapeUtils.triangulateShape(outline.map(([x, h]) => new T.Vector2(x, h)), []);
  for (const triangle of triangles) for (const i of triangle) { position.push(...at(outline[i], front)); uv.push(((outline[i][0] + 12) * s) / W, ((outline[i][1] + 14) * s) / H); }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const { array } = geometry.attributes.normal;
  if (array[0] * e.normal[0] + array[2] * e.normal[1] < 0) {
    for (let i = 0; i < position.length; i += 9) for (let c = 0; c < 3; c++) [position[i + 3 + c], position[i + 6 + c]] = [position[i + 6 + c], position[i + 3 + c]];
    for (let i = 0; i < uv.length; i += 6) for (let c = 0; c < 2; c++) [uv[i + 2 + c], uv[i + 4 + c]] = [uv[i + 4 + c], uv[i + 2 + c]];
    geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
  }
  const mesh = new T.Mesh(geometry, physical({ map: texture, roughness: 0.62 }));
  mesh.receiveShadow = true;
  architecture.add(mesh);
  // Its edge, bark on top.
  const middle = [500, 100];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length], bark = a[1] > 150 && b[1] > 150, quad = [at(a, front), at(b, front), at(b, back), at(a, back)];
    const out = [(a[0] + b[0]) / 2 - middle[0], (a[1] + b[1]) / 2 - middle[1]], n = [b[1] - a[1], a[0] - b[0]], turned = (n[0] * out[0] + n[1] * out[1] > 0) === mirrored > 0;
    batches.timber.quad(...(turned ? quad : quad.toReversed()), color(bark ? 0x54412f : 0xb48a56), [[0, 0], [0.1, 0], [0.1, 0.02], [0, 0.02]]);
  });
  // Chains up to the garland.
  const links = 11;
  for (const [x, h, tx] of [[186, 236, 318], [806, 188, 636]]) {
    for (let i = 0; i < links; i++) {
      const p = (t) => at([mix(x, tx, t), mix(h, 356, t)], front - 0.015 + (i % 2) * 0.008);
      beam("iron", p((i + 0.06) / links), p((i + 0.94) / links), i % 2 ? 0.006 : 0.011, 0x3a2c22, false, i % 2 ? 0.011 : 0.006);
    }
  }
  // Fir garland: two bunches of branches, each with its needles, berries, white flowers and frosted twigs.
  for (const [cx, cy, seed] of [[388, 392, 0], [612, 396, 40]]) {
    for (let b = 0; b < 13; b++) {
      const k = b + seed, turn = b * 0.483 + 0.35 * noise(k * 3.1), reach = (b % 13 === 4 ? 128 : 86) * (0.75 + 0.4 * noise(k * 5.7)), wide = 1.35;
      const tip = [cx + Math.cos(turn) * reach * wide, cy + Math.sin(turn) * reach * 0.8 - 12 * noise(k)], from = [cx, cy, front - 0.02], out = front + 0.012 + 0.055 * noise(k * 9.3);
      const on = (t) => [mix(from[0], tip[0], t), mix(from[1], tip[1], t) - 10 * t * t], deep = (t) => mix(from[2], out, t);
      beam("hedge", at(on(0), deep(0)), at(on(1), deep(1)), 0.005, 0x3d3524);
      for (let n = 0; n < 15; n++) {
        const t = 0.14 + (0.86 * n) / 14, side = n % 2 ? 1 : -1, a = Math.atan2(tip[1] - cy, tip[0] - cx) + side * (0.75 + 0.3 * noise(n * 3.3 + k)), len = 26 * (1.15 - 0.5 * t), q = on(t);
        beam("hedge", at(q, deep(t)), at([q[0] + Math.cos(a) * len, q[1] + Math.sin(a) * len], deep(t) + 0.012), 0.009, [0x4a6d5c, 0x5b8270, 0x3e6050][(n + b) % 3], false, 0.004);
      }
      if (b % 4 === 1) {
        const a = turn + 0.4, twig = (r, o, d) => at([cx + Math.cos(a) * r - Math.sin(a) * o, cy + Math.sin(a) * r * 0.7 + Math.cos(a) * o], front + d);
        beam("paint", twig(34, 0, 0.05), twig(88, 5, 0.062), 0.0022, 0x9a9c92, true);
        for (const [r, o] of [[50, 13], [60, -12], [72, 14]]) beam("paint", twig(r, 1, 0.055), twig(r + 14, o, 0.064), 0.0018, 0x9a9c92, true);
      }
      if (b % 2 === 0) for (let n = 0; n < 3; n++) ball("paint", ...at([cx + Math.cos(turn) * (46 + 11 * n), cy + Math.sin(turn) * 34 - 9 * (n % 2)], front + 0.058), 0.0085, 0.0085, 0.0085, 0, 0xa8301a);
    }
  }
  for (const [x, h] of [[352, 398], [424, 390], [628, 400]]) for (let n = 0; n < 7; n++) ball("paint", ...at([x + 10 * Math.cos(n * 1.05) * (n < 6), h + 10 * Math.sin(n * 1.05) * (n < 6)], front + 0.062), 0.011, 0.011, 0.006, 0, 0xc9c4b0);
}
