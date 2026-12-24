// La Croix de Feissons: the wooden cross in its steel foot, the orientation table and the guard over the cliff. Measured on
// two photographs of 2018 set back in the relief by their skyline (valleedebozel.com).
import * as T from "three";
import { loadDecodedTexture } from "../../core/textureArray.js";
import { clamp, color, mix, noise, seedRandom, vector } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { plantFlower } from "../planting.js";
import { ball, beam, box, groundPolygon } from "../primitives.js";
import { wireMesh } from "../wireMesh.js";

const WEST = [[-489.08, -671.15], [-489.05, -673.85], [-488.72, -676.5], [-488.97, -678.85], [-489.2, -680.45], [-489.11, -681.9], [-488.68, -682.82]];
const TIP = [[-488.14, -683.36], [-487.39, -683.55], [-486.75, -683.25]];
const EAST = [[-486.2, -682.8], [-485.75, -682.05], [-485.66, -680.72], [-485.7, -678.6], [-485.51, -676.16], [-485.35, -673.72], [-485.18, -670.8]];
const OUTLINE = [...WEST, ...TIP, ...EAST];
const RAIL = 1.02; // top of the guard over the ground
const RUST = 0x5a4034, STEEL = 0x686d71, OAK = 0x5b4f45;

let enamel = null;
/** Picture of the orientation table (scripts/bake_orientation_table.py). */
export async function loadOrientationTable({ quality, anisotropy }) {
  enamel = await loadDecodedTexture("assets/textures/orientation_table.webp", quality.groundLayers ? {} : { resizeWidth: 1024, resizeHeight: 590 });
  enamel.colorSpace = T.SRGBColorSpace;
  enamel.anisotropy = anisotropy(16);
}

/** Points every `step` metres on the smooth curve through `line`. */
function curve(line, step) {
  const path = new T.CatmullRomCurve3(line.map(([x, z]) => new T.Vector3(x, 0, z)), false, "centripetal");
  return path.getSpacedPoints(Math.round(path.getLength() / step)).map(({ x, z }) => [x, z]);
}

/** Bent tubes on angle irons, mesh of crimped wire. */
function guard() {
  const { ground } = getBuildingContext(), line = curve(OUTLINE, 0.125), every = 12; // a post each metre and a half
  // The rails follow the ground in long bends, whatever its bumps.
  const level = line.map(([x, z]) => ground(x, z));
  for (let pass = 0; pass < 60; pass++) for (let i = 1; i < level.length - 1; i++) level[i] = (level[i - 1] + 2 * level[i] + level[i + 1]) / 4;
  const at = (i, h) => [line[i][0], level[i] + h, line[i][1]];
  for (let i = 0; i < line.length; i += every) {
    const k = Math.min(i, line.length - 1), [x, , z] = at(k, 0), [ax, , az] = at(Math.max(0, k - 1), 0), [bx, , bz] = at(Math.min(line.length - 1, k + 1), 0);
    const yaw = -Math.atan2(bz - az, bx - ax), n = [Math.sin(yaw) * 0.02, Math.cos(yaw) * 0.02], foot = Math.min(ground(x, z), level[k]) - 0.25;
    for (const [w, d, out] of [[0.04, 0.006, 1], [0.006, 0.04, 2]]) {
      for (const [y0, y1, tint] of [[foot, level[k] + 0.5, 0x6d6a66], [level[k] + 0.5, level[k] + RAIL + 0.02, 0x3f3a38]]) box("paint", x + n[0] * out, (y0 + y1) / 2, z + n[1] * out, w, y1 - y0, d, yaw, tint);
    }
  }
  for (const [h, r] of [[0.29, 0.0125], [0.74, 0.0125], [RAIL, 0.0165]]) {
    for (let i = 1; i < line.length; i++) beam("paint", at(i - 1, h), at(i, h), r, color(0x77736e).lerp(color(RUST), h < 1 ? clamp(noise(i * 0.31 + h * 9) * 1.5 - 0.2) : 0.35 * noise(i * 0.4)), true);
  }
  wireMesh(line.map(([x, z], i) => [x, Math.min(level[i], ground(x, z)) - 0.03, level[i] + RAIL, z]));
}

/** `bearing` in degrees from the north: axes along the arm (its far end) and to its right. */
function axes(bearing) {
  const a = T.MathUtils.degToRad(bearing);
  return { along: [Math.sin(a), -Math.cos(a)], right: [Math.cos(a), Math.sin(a)], yaw: Math.PI / 2 - a };
}

function cross([x, z], y) {
  const { batches } = getBuildingContext(), HIGH = 4.69, ARM = 3.32, REACH = 1.12, POST = 0.194, BAR = 0.21;
  const { along, right, yaw } = axes(34.7);
  const at = (a, r, h) => [x + along[0] * a + right[0] * r, y + h, z + along[1] * a + right[1] * r];
  const block = (material, a, r, h, sa, sh, sr, tint) => { const p = at(a, r, h); box(material, ...p, sa, sh, sr, yaw, tint); };
  // The post, grey and washed at its foot, stands off the ground between two steel channels.
  block("timber", 0, 0, 0.5, POST, 0.84, POST, 0x8a7a69);
  block("timber", 0, 0, (0.92 + HIGH) / 2, POST, HIGH - 0.92, POST, OAK);
  block("timber", 0, 0, ARM, REACH * 2, BAR, BAR, 0x4d443d);
  // Ends of the arm, cut to a flat point.
  for (const s of [-1, 1]) {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([r, h]) => at(s * REACH, (r * BAR) / 2, ARM + (h * BAR) / 2)), tip = at(s * (REACH + 0.035), 0, ARM);
    for (let k = 0; k < 4; k++) batches.timber.tri(...(s > 0 ? [c[(k + 1) % 4], c[k], tip] : [c[k], c[(k + 1) % 4], tip]), color(0x6a5346), [[0, 0], [0.09, 0], [0.045, 0.045]]);
  }
  // Metal sheet nailed over the head: all of the weather side down to the arm, a hand's width of the others.
  const low = ARM + BAR / 2 + 0.01, sheet = 0xb9bfc4, out = POST / 2 + 0.003;
  block("zinc", -out, 0, (low + HIGH) / 2, 0.004, HIGH - low, POST + 0.01, sheet);
  for (const [a, r] of [[out, 0], [0, out], [0, -out]]) block("zinc", a, r, HIGH - 0.17, a ? 0.004 : POST + 0.01, 0.34, a ? POST + 0.01 : 0.004, 0x6d7468);
  const e = POST / 2 + 0.006, ring = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([a, r]) => at(a, r, HIGH)), peak = at(0, 0, HIGH + 0.05);
  for (let k = 0; k < 4; k++) batches.zinc.tri(ring[k], ring[(k + 1) % 4], peak, color(sheet), [[0, 0], [0.2, 0], [0.1, 0.1]]);
  for (let h = low + 0.03; h < HIGH; h += (HIGH - low - 0.06) / 4) for (const r of [-0.085, 0.085]) ball("paint", ...at(-out - 0.003, r, h), 0.006, 0.006, 0.006, 0, 0x6b4a38);
  // Steel foot: channels on both sides, straps with rounded ears, bolts.
  for (const s of [-1, 1]) {
    block("paint", 0, s * (POST / 2 + 0.007), 0.4, POST + 0.05, 0.92, 0.01, STEEL);
    for (const a of [-1, 1]) block("paint", a * (POST / 2 + 0.021), s * (POST / 2 + 0.027), 0.4, 0.008, 0.92, 0.05, STEEL);
    for (const [h, tall] of [[0.78, 0.105], [0.135, 0.075]]) {
      for (const a of [-1, 1]) {
        const d = a * (POST / 2 + 0.032), ear = s * (POST / 2 + 0.062);
        beam("paint", at(d - 0.008, ear, h), at(d + 0.008, ear, h), tall / 2, STEEL, true);
        beam("paint", at(d - 0.018, ear, h), at(d + 0.018, ear, h), 0.013, RUST, true);
      }
    }
  }
  for (const a of [-1, 1]) {
    block("paint", a * (POST / 2 + 0.032), 0, 0.78, 0.014, 0.105, POST + 0.125, STEEL);
    beam("paint", at(a * (POST / 2 + 0.03), -0.15, 0.135), at(a * (POST / 2 + 0.03), 0.15, 0.135), 0.011, RUST, true);
  }
  // Footing of the first cross, flush with the gravel.
  block("aged", 0.16, 0.3, 0.008, 0.3, 0.05, 0.36, 0x8f8b82);
}

/** A field stone, worn round at its corners, one metre each way. */
function fieldStone(seed) {
  const g = new T.IcosahedronGeometry(1, 4), { position, uv } = g.attributes, normals = new Map(), keys = [];
  const wave = (d, k) => Math.sin(d.x * 3.1 * k + seed * 1.7) * Math.sin(d.y * 2.7 * k + seed * 2.9 + d.x) * Math.sin(d.z * 3.3 * k + seed);
  const d = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    d.fromBufferAttribute(position, i).normalize();
    keys.push([d.x, d.y, d.z].map((v) => Math.round(v * 1e4)).join());
    const r = (0.5 + 0.05 * wave(d, 1) + 0.03 * wave(d, 2.7)) / (Math.abs(d.x) ** 9 + Math.abs(d.y) ** 9 + Math.abs(d.z) ** 9) ** (1 / 9);
    position.setXYZ(i, d.x * r, d.y * r, d.z * r);
    uv.setXY(i, (d.x + d.z * 0.6) * 0.4 + seed * 0.37, d.y * 0.4 + seed * 0.21);
  }
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    b.cross(c);
    for (let k = 0; k < 3; k++) normals.set(keys[i + k], (normals.get(keys[i + k]) ?? new T.Vector3()).add(b));
  }
  keys.forEach((key, i) => g.attributes.normal.setXYZ(i, ...normals.get(key).clone().normalize().toArray()));
  return g;
}

// Plate: an ellipse of half axes HALF and RISE, its middle MIDDLE behind the straight edge that cuts it.
const HALF = 0.52, RISE = 0.364, MIDDLE = 0.235;

function table() {
  const { batches, architecture, physical, ground } = getBuildingContext();
  const [x, z] = [-488.279, -680.906], y = ground(x, z), TOP = 0.835, { along, right, yaw } = axes(55.4);
  // u along the straight edge, v behind it.
  const at = (u, v, h) => [x + along[0] * u - right[0] * v, h, z + along[1] * u - right[1] * v];
  const start = -Math.asin(MIDDLE / RISE), arc = Array.from({ length: 41 }, (_, i) => { const t = mix(start, Math.PI - start, i / 40); return [HALF * Math.cos(t), MIDDLE + RISE * Math.sin(t)]; });
  /** The plate made larger by `out` metres all around. */
  const wider = (out) => arc.map(([u, v]) => { const n = Math.hypot(u / HALF, (v - MIDDLE) / RISE), r = 1 + out / (n * 0.44); return [u * r, v < 0.01 ? -out : MIDDLE + (v - MIDDLE) * r]; });
  const ringOf = (points, h) => points.map(([u, v]) => at(u, v, h));
  const band = (material, low, high, shade, uvs = 0.4) => {
    let run = 0;
    low.forEach((p, i) => {
      const j = (i + 1) % low.length, q = low[j], next = run + Math.hypot(q[0] - p[0], q[2] - p[2]);
      batches[material].quad(p, q, high[j], high[i], color(shade), [[run * uvs, p[1] * uvs], [next * uvs, p[1] * uvs], [next * uvs, high[i][1] * uvs], [run * uvs, high[i][1] * uvs]]);
      run = next;
    });
  };
  const lid = (material, ring, shade) => {
    const middle = at(0, MIDDLE, ring[0][1]);
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; batches[material].tri(p, q, middle, color(shade), [p, q, middle].map((c) => [c[0] * 0.5, c[2] * 0.5])); });
  };
  const top = y + TOP, slab = top - 0.022;
  // Core of mortar, then the bevelled concrete slab.
  band("aged", ringOf(wider(0.002), y - 0.2), ringOf(wider(0.002), slab - 0.1), 0xa8987c);
  band("aged", ringOf(wider(0.03), slab - 0.1), ringOf(wider(0.034), slab - 0.055), 0xb0a48f);
  band("aged", ringOf(wider(0.034), slab - 0.055), ringOf(wider(0.004), slab), 0xb0a48f);
  lid("aged", ringOf(wider(0.004), slab), 0xb0a48f);
  // The stones, course after course: ochre and white quartz among the green and grey schists.
  const shapes = Array.from({ length: 7 }, (_, k) => fieldStone(k + 1)), random = seedRandom(1970), place = new T.Matrix4(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const TINTS = [0xcfa36a, 0x808a82, 0xaba79d, 0xddcdb0, 0x8f8b81, 0xc0925f, 0x727d77, 0xb9ab95, 0xa0968a, 0xe2cda6];
  const wall = [...wider(0), [-0.4, 0]].map(([u, v]) => [u, Math.max(v, 0)]), lengths = [0];
  for (let i = 1; i <= wall.length; i++) { const p = wall[i - 1], q = wall[i % wall.length]; lengths.push(lengths.at(-1) + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const whole = lengths.at(-1), spot = (s) => {
    const r = ((s % whole) + whole) % whole, i = Math.max(1, lengths.findIndex((l) => l >= r)), p = wall[i - 1], q = wall[i % wall.length], t = (r - lengths[i - 1]) / Math.max(1e-6, lengths[i] - lengths[i - 1]);
    return [mix(p[0], q[0], t), mix(p[1], q[1], t)];
  };
  for (let low = -0.06; low < TOP - 0.15;) {
    const high = Math.min(0.075 + 0.065 * random(), TOP - 0.122 - low), offset = random() * whole;
    let widths = [];
    for (let sum = 0; sum < whole;) { const w = high * (1.1 + 1.6 * random()); widths.push(w); sum += w; }
    const stretch = whole / widths.reduce((s, w) => s + w, 0);
    let s = offset;
    for (const w of widths.map((v) => v * stretch)) {
      const [a, b, m] = [spot(s + 0.01), spot(s + w - 0.01), spot(s + w / 2)], heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
      s += w;
      const stands = 0.006 + 0.012 * random(), p = at(m[0], m[1], y + low + high / 2), tall = high * (0.88 + 0.1 * random());
      turn.setFromAxisAngle(up, yaw + heading).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, 0.12 * (random() - 0.5))));
      place.compose(vector(...p), turn, vector(w * 0.95, tall, 0.1 + 2 * stands));
      batches.rock.geometry(shapes[Math.floor(random() * shapes.length)], place, color(TINTS[Math.floor(random() ** 1.2 * TINTS.length)]).multiplyScalar(0.85 + 0.3 * random()));
    }
    low += high;
  }
  // Small iron frame sealed in the front, its thermometer long gone.
  const front = (u, h, d, su, sh, sd, tint, material = "paint") => { const p = at(u, -d, y + h); box(material, ...p, su, sh, sd, yaw, tint); };
  for (const u of [-0.026, 0.026]) front(u + 0.06, 0.56, 0.045, 0.01, 0.2, 0.014, 0x3a3431);
  for (const h of [0.465, 0.56, 0.655]) front(0.06, h, 0.045, 0.06, 0.01, 0.014, 0x3a3431);
  // The enamelled plate, its red edge.
  band("paint", ringOf(arc, slab), ringOf(arc, top), 0x651f20);
  const position = [], uv = [], middle = [0, MIDDLE];
  arc.forEach((p, i) => { for (const c of [p, arc[(i + 1) % arc.length], middle]) { position.push(...at(c[0], c[1], top)); uv.push(0.5 + c[0] / (2 * HALF), c[1] / (MIDDLE + RISE)); } });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const plate = new T.Mesh(g, physical({ map: enamel, color: 0xc4c3bd, roughness: 0.22 }));
  plate.name = "orientation table";
  plate.receiveShadow = true;
  architecture.add(plate);
}

export function addBelvedere() {
  const { geo, batches, ground } = getBuildingContext(), [x, z] = geo.landmarks.cross;
  // Trodden sand: it stops before the guard, where the grass begins.
  const edge = curve(OUTLINE, 0.15), middle = [-487.35, -677];
  const pad = edge.map(([px, pz], i) => {
    const away = 0.37 + 0.11 * Math.sin(i * 0.19) + 0.07 * Math.sin(i * 0.47 + 1) + 0.025 * Math.sin(i * 1.3), nearest = Math.hypot(px - middle[0], pz - clamp(pz, -681.6, -670)), t = 1 - away / nearest;
    return [mix(middle[0], px, t), mix(clamp(pz, -681.6, -670), pz, t)];
  });
  groundPolygon(pad, batches.sandGround, color(0xd8c3a2), 0.036, 0.23);
  cross([x, z], ground(x, z));
  table();
  guard();
  // Knapweed and hawkbit along the guard.
  edge.forEach(([px, pz], i) => {
    if (i % 2 || noise(i * 2.3) < 0.45) return;
    const t = 1 - (0.12 + 0.2 * noise(i * 3.1)) / 1.6, fx = mix(middle[0], px, t), fz = mix(clamp(pz, -681.6, -670), pz, t);
    plantFlower("aster", fx, ground(fx, fz) - 0.02, fz, { size: 0.3 + 0.16 * noise(i * 5.3), yaw: i * 2.4, tints: i % 4 ? [0xb0508a, 0xc77aa6] : [0xd9b02c, 0xe6c648], seed: i });
  });
  // Rough barrier at the head of the path.
  for (const [px, pz] of [[-485.11, -669.88], [-485.5, -671.26]]) box("timber", px, ground(px, pz) + 0.4, pz, 0.113, 0.92, 0.105, 0.29, 0x9f8b71);
  for (const h of [0.29, 0.53, 0.77]) beam("timber", [-485.11, ground(-485.11, -669.88) + h, -669.88], [-485.5, ground(-485.5, -671.26) + h, -671.26], 0.072, 0xa9977d);
}
