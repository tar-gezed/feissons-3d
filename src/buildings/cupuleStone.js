import * as T from "three";
import { clamp, mix, noise, seedRandom, smooth } from "../core/utils.js";
import { loadDecodedTexture } from "../core/textureArray.js";
import { physical } from "../materials/materials.js";
import { assetUrl, fetchArrayBuffer } from "../world/grids.js";

// The stone with cupules of La Charpine and the mossy blocks around it. Its outline, its cups and its lichens were measured
// on a photograph; scripts/bake_cupules.py made its relief (heights for the mesh, normals for the rest) and its surface.
const RINGS = 90, SIDES = 260;
const HALF = [1.024, 0.768]; // metres on either side of the middle covered by the images (HALF of the script)
const MOSS_TILE = 0.3; // metres
const THETA = -0.79; // the stone lies across the north-east
// Mossy blocks: where on the frame of the stone, half sizes, turn.
const BLOCKS = [
  [-0.12, -1.02, 0.27, 0.21, 0.21, 0.5],
  [1.22, -0.98, 0.2, 0.15, 0.17, 2.1],
  [-1.42, -0.52, 0.25, 0.17, 0.19, 1.4],
  [1.3, 0.72, 0.16, 0.1, 0.13, 0.3],
];

/** Frame of the stone: its place in the world and the ground under its beeches. */
export function cupuleSite(geo, grid) {
  const [cx, cz] = geo.landmarks.cupules, c = Math.cos(THETA), s = Math.sin(THETA);
  const toWorld = (u, v) => [cx + c * u - s * v, cz + s * u + c * v];
  const toStone = (x, z) => [c * (x - cx) + s * (z - cz), c * (z - cz) - s * (x - cx)];
  function forestFloor(x, z) {
    // The same half-metre triangles as the terrain mesh of the Charpine.
    const [ax, az] = grid.box;
    const i = Math.floor((x - ax) * 2), j = Math.floor((z - az) * 2);
    const f = (x - ax) * 2 - i, g = (z - az) * 2 - j, k = i + j * grid.w;
    const h = grid.heights, w = grid.w;
    const a = h[k], b = h[k + 1], d = h[k + w], e = h[k + w + 1];
    if (Math.abs(a - e) < Math.abs(d - b)) return f < g ? a + g * (d - a) + f * (e - d) : a + f * (b - a) + g * (e - b);
    return f + g < 1 ? a + f * (b - a) + g * (d - a) : e + (1 - f) * (d - e) + (1 - g) * (b - e);
  }
  return { theta: THETA, toWorld, toStone, forestFloor };
}

/** The measured slab: outline, and height of its face above the leaning plane it lies in. */
function readSurvey(buffer) {
  const [count, w, h] = new Uint16Array(buffer, 0, 4), values = new Int16Array(buffer, 8);
  const outline = Array.from({ length: count }, (_, k) => [values[k * 2] / 10000, values[k * 2 + 1] / 10000]);
  const heights = values.subarray(count * 2);
  const relief = (u, v) => {
    const x = clamp((u + HALF[0]) / (2 * HALF[0])) * (w - 1), y = clamp((v + HALF[1]) / (2 * HALF[1])) * (h - 1);
    const i = Math.min(Math.floor(x), w - 2), j = Math.min(Math.floor(y), h - 2), f = x - i, g = y - j, k = i + j * w;
    return mix(mix(heights[k], heights[k + 1], f), mix(heights[k + w], heights[k + w + 1], f), g) / 10000;
  };
  return { outline, relief };
}

/** Closed curve through the points, cut in `count`. */
function rounded(points, count) {
  const n = points.length;
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * n, k = Math.floor(a), t = a - k;
    const [p, q, r, s] = [-1, 0, 1, 2].map((o) => points[(k + o + n) % n]);
    return [0, 1].map((d) => 0.5 * (2 * q[d] + (r[d] - p[d]) * t + (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t * t + (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t * t * t));
  });
}

function stoneGeometry(survey, site, level) {
  const position = [], uv = [], color = [], index = [];
  const rim = rounded(survey.outline, SIDES);
  const add = (u, v, y, tu, tv, shade) => {
    const [x, z] = site.toWorld(u, v);
    position.push(x, y, z);
    uv.push(0.5 + tu / (2 * HALF[0]), 0.5 - tv / (2 * HALF[1]));
    color.push(shade, shade, shade);
  };
  const top = (u, v) => level(u, v) + survey.relief(u, v);
  for (let j = 0; j <= RINGS; j++) for (const [u, v] of rim) add((u * j) / RINGS, (v * j) / RINGS, top((u * j) / RINGS, (v * j) / RINGS), (u * j) / RINGS, (v * j) / RINGS, 1);
  // The broken edge: a ledge or two, then it draws back under the slab and into the leaves.
  const down = [[0.10, 0.003], [0.3, 0.006], [0.52, -0.004], [0.76, -0.02], [1, -0.05]];
  for (const [t, out] of down) {
    rim.forEach(([u, v], i) => {
      const long = Math.hypot(u, v), rough = (noise(i * 0.37 + t * 11) - 0.5) * 0.022 * t;
      const reach = 1 + (out + rough) / long, [x, z] = site.toWorld(u * reach, v * reach);
      const foot = Math.min(site.forestFloor(x, z) - 0.05, top(u, v) - 0.05), y = mix(top(u, v), foot, t);
      // The images go on beyond the outline: the edge reads them outwards, as if the face were folded down.
      const fold = 1 + (top(u, v) - y) / long;
      add(u * reach, v * reach, y, u * fold, v * fold, 1 - 0.62 * smooth(0, 0.9, t));
    });
  }
  for (let j = 0; j < RINGS + down.length; j++) for (let i = 0; i < SIDES; i++) {
    const k = (i + 1) % SIDES, a = j * SIDES + i, b = a + SIDES, c = (j + 1) * SIDES + k, d = j * SIDES + k;
    index.push(a, c, b);
    if (j) index.push(a, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j), h = smooth(0, 1, z - k);
  const n = (a, b, c) => noise((i + a) * 31.7 + (j + b) * 81.17 + (k + c) * 57.3);
  const row = (b, c) => mix(n(0, b, c), n(1, b, c), f);
  return mix(mix(row(0, 0), row(1, 0), g), mix(row(0, 1), row(1, 1), g), h);
}

/** Blocks fallen from the slope: broken faces, cushions of moss on top, and the shoots that stand out of them. */
function blockGeometry(site) {
  const position = [], normal = [], color = [], moss = [], index = [], random = seedRandom(4471);
  const put = (p, n, shade, green) => {
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    color.push(shade[0], shade[1], shade[2]);
    moss.push(green);
    return moss.length - 1;
  };
  BLOCKS.forEach(([u, v, sx, sy, sz, yaw], block) => {
    const [x, z] = site.toWorld(u, v), floor = site.forestFloor(x, z);
    const faces = Array.from({ length: 11 }, () => new T.Vector3(random() * 2 - 1, random() * 1.6 - 0.6, random() * 2 - 1).normalize()).map((n) => [n, 0.74 + 0.22 * random()]);
    const ball = new T.IcosahedronGeometry(1, 22), from = ball.attributes.position, at = new Map(), points = [], ids = [];
    for (let i = 0; i < from.count; i++) {
      const key = [from.getX(i), from.getY(i), from.getZ(i)].map((a) => Math.round(a * 1e4)).join();
      if (!at.has(key)) {
        at.set(key, points.length);
        const d = new T.Vector3().fromBufferAttribute(from, i).normalize();
        // A ball cut by planes, its corners worn.
        let r = 0;
        for (const [n, far] of faces) r += Math.max(0, d.dot(n) / far) ** 9;
        r = Math.min(1.05, (r + 0.35) ** (-1 / 9));
        const cushion = smooth(-0.15, 0.35, d.y + noise3(d.x * 3 + block * 7, d.y * 3, d.z * 3) - 0.5);
        const lump = noise3(d.x * 7 + block, d.y * 7, d.z * 7) * 0.6 + noise3(d.x * 16, d.y * 16 + block, d.z * 16) * 0.4;
        r += (lump - 0.5) * (0.06 + 0.13 * cushion) + 0.05 * cushion;
        const px = d.x * r * sx, pz = d.z * r * sz, c = Math.cos(yaw), s = Math.sin(yaw);
        points.push({ p: new T.Vector3(x + c * px + s * pz, floor + sy * 0.32 + d.y * r * sy, z - s * px + c * pz), n: new T.Vector3(), cushion, lump, d });
      }
      ids.push(at.get(key));
    }
    const e = new T.Vector3(), f = new T.Vector3();
    for (let i = 0; i < ids.length; i += 3) {
      const [a, b, c] = [points[ids[i]], points[ids[i + 1]], points[ids[i + 2]]];
      e.subVectors(b.p, a.p).cross(f.subVectors(c.p, a.p));
      for (const q of [a, b, c]) q.n.add(e);
    }
    const first = moss.length;
    for (const { p, n, cushion, lump, d } of points) {
      const open = (0.45 + 0.75 * lump) * mix(0.4, 1, smooth(-0.35, 0.35, d.y));
      put(p, n.normalize(), [open, open, open], cushion);
    }
    for (const i of ids) index.push(first + i);
    const lift = new T.Vector3(), side = new T.Vector3(), tip = new T.Vector3();
    for (let k = 0; k < 5200 * (sx / 0.27) ** 2; k++) {
      const { p, n, cushion, lump } = points[Math.floor(random() * points.length)];
      if (cushion < 0.5 || n.y < -0.2) continue;
      const wander = 0.02;
      const root = p.clone().add(e.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(wander));
      root.addScaledVector(n, -e.dot(n) - 0.002);
      lift.copy(n).add(f.set(random() - 0.5, random() * 0.7 - 0.2, random() - 0.5).multiplyScalar(1.5)).normalize();
      side.crossVectors(lift, f.set(random() - 0.5, random() - 0.5, random() - 0.5)).normalize();
      const long = 0.006 + 0.010 * random(), wide = 0.0012 + 0.0012 * random(), light = (0.5 + 0.8 * lump) * (0.75 + 0.6 * random());
      const pale = [light * 1.15, light * 1.1, light * 0.95], deep = pale.map((a) => a * 0.45);
      tip.copy(root).addScaledVector(lift, long);
      const a = put(root.clone().addScaledVector(side, -wide), n, deep, 1), b = put(root.clone().addScaledVector(side, wide), n, deep, 1), c = put(tip.clone(), n, pale, 1);
      index.push(a, b, c);
    }
    ball.dispose();
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setAttribute("moss", new T.Float32BufferAttribute(moss, 1));
  g.setIndex(index);
  return g;
}

const stoneMaterial = (map, normalMap) =>
  physical(
    { map, normalMap, normalScale: new T.Vector2(1, 1), roughness: 0.86, vertexColors: true },
    {
      key: "cupule stone",
      // Alpha of the image: 1 dry, 0.3 where rain water stands.
      normalMaps: "roughnessFactor=mix(.05,roughnessFactor,smoothstep(.32,.95,sampledDiffuseColor.a));",
    }
  );

const blockMaterial = (moss, rock) =>
  physical(
    { roughness: 0.94, vertexColors: true, side: T.DoubleSide },
    {
      key: "mossy block",
      vertex: "attribute float moss;varying float vMoss;varying vec3 vOut;\n",
      transform: "vMoss=moss;vOut=normal;",
      declarations: "uniform sampler2D uMoss,uRock;varying float vMoss;varying vec3 vOut;",
      fragment: `{
  vec3 mWeight=pow(abs(vOut),vec3(4.));mWeight/=mWeight.x+mWeight.y+mWeight.z;
  vec3 mAt=vWorld/${MOSS_TILE.toFixed(2)},rAt=vWorld*.55+.31;
  vec3 mGreen=texture2D(uMoss,mAt.zy).rgb*mWeight.x+texture2D(uMoss,mAt.xz).rgb*mWeight.y+texture2D(uMoss,mAt.xy).rgb*mWeight.z;
  vec3 mStone=texture2D(uRock,fract(rAt.zy)*.12+vec2(.02,.03)).rgb*mWeight.x+texture2D(uRock,fract(rAt.xz)*.12+vec2(.02,.03)).rgb*mWeight.y+texture2D(uRock,fract(rAt.xy)*.12+vec2(.02,.03)).rgb*mWeight.z;
  float mCover=smoothstep(.35,.6,vMoss+.5*(dot(mGreen,vec3(3.))-.35));
  diffuseColor.rgb=mix(mStone*.62,mGreen*1.25,mCover);
}`,
      uniforms: { uMoss: { value: moss }, uRock: { value: rock } },
    }
  );

/** The stone, its blocks, and where a fallen leaf would lie on them (foliage/leafLitter.js). */
export async function createCupuleStone({ geo, grid, quality, anisotropy }) {
  // Images of half the size on the light profiles.
  const size = quality.groundLayers ? {} : { resizeWidth: 1024, resizeHeight: 768 };
  const [buffer, albedo, normal, moss] = await Promise.all([
    fetchArrayBuffer(assetUrl("assets/data/cupules.bin.gz")),
    ...["cupules_albedo", "cupules_normal"].map((name) => loadDecodedTexture(`assets/textures/${name}.webp`, size)),
    loadDecodedTexture("assets/textures/moss_albedo.webp"),
  ]);
  for (const map of [albedo, normal, moss]) map.anisotropy = anisotropy(8);
  albedo.colorSpace = moss.colorSpace = T.SRGBColorSpace;
  moss.wrapS = moss.wrapT = T.RepeatWrapping;
  const site = cupuleSite(geo, grid), survey = readSurvey(buffer), datum = site.forestFloor(...geo.landmarks.cupules);
  const level = (u, v) => {
    const [x, z] = site.toWorld(u, v);
    return Math.max(datum + 0.11 + 0.05 * u + 0.12 * v, site.forestFloor(x, z) + 0.055);
  };
  const group = new T.Group();
  group.name = "cupule stone";
  for (const [geometry, material] of [[stoneGeometry(survey, site, level), stoneMaterial(albedo, normal)], [blockGeometry(site), blockMaterial(moss, albedo)]]) {
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const edge = survey.outline;
  /** Height of the slab at a place of the world, null beside it. */
  const onStone = (x, z) => {
    const [u, v] = site.toStone(x, z);
    let inside = false;
    for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
      const [ax, az] = edge[i], [bx, bz] = edge[j];
      if (az > v !== bz > v && u < ((bx - ax) * (v - az)) / (bz - az) + ax) inside = !inside;
    }
    return inside ? level(u, v) + survey.relief(u, v) : null;
  };
  return { group, onStone, ...site };
}
