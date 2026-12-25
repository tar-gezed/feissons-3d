import * as T from "three";
import { seedRandom } from "../core/utils.js";
import { physical } from "../materials/materials.js";
import { SCREE } from "./southRoad.js";

// Broken stone above the boulder wall of the south road (panoramas xgnfkM, WWUuCk, nbk61Q): grey and white, 6 to 30 cm, sharp edges.
// Real stones in four draw calls, over the gravel of the ground. `quality.scree`: how many.
const PARTS = 4;
const ALL = 45; // all of them up to this distance, then fewer: they are smaller than a pixel and the gravel has their colour
const FAR = 320;

/** A block of about one metre with flat faces, wider than high. */
function stoneGeometry() {
  const g = new T.IcosahedronGeometry(0.5, 0), p = g.attributes.position, moved = new Map(), rng = seedRandom(77);
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
    if (!moved.has(key)) moved.set(key, [0, 1, 2].map((k) => [1, 0.66, 0.82][k] * (0.72 + 0.56 * rng())));
    const [sx, sy, sz] = moved.get(key);
    p.setXYZ(i, p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz);
  }
  g.computeVertexNormals();
  return g;
}

const inside = (x, z) => SCREE.reduce((odd, [ax, az], i) => {
  const [bx, bz] = SCREE[(i + 1) % SCREE.length];
  return az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax) ? !odd : odd;
}, false);

export function createScree({ ground, quality }) {
  const total = quality.scree ?? 5000, group = new T.Group(), rng = seedRandom(9071);
  const geometry = stoneGeometry(), material = physical({ color: 0xffffff, roughness: 0.94, flatShading: true }, { key: "scree" });
  const xs = SCREE.map((p) => p[0]), zs = SCREE.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  // One place per cell of a grid, off its middle: no bare patch, no heap. Shuffled, so that the first ones cover everything too.
  const area = SCREE.reduce((sum, [ax, az], i) => { const [bx, bz] = SCREE[(i + 1) % SCREE.length]; return sum + (ax * bz - bx * az) / 2; }, 0), step = Math.sqrt(Math.abs(area) / total);
  const parts = Array.from({ length: PARTS }, () => []);
  for (let gx = x0; gx < x1; gx += step) for (let gz = z0; gz < z1; gz += step) {
    const x = gx + rng() * step, z = gz + rng() * step;
    if (inside(x, z)) parts[Math.min(PARTS - 1, Math.floor(((x - x0) / (x1 - x0)) * PARTS))].push([rng(), x, z]);
  }
  const dummy = new T.Object3D(), tone = new T.Color();
  for (const places of parts) {
    const mesh = new T.InstancedMesh(geometry, material, places.length);
    mesh.name = "scree";
    mesh.receiveShadow = true;
    places.sort((a, b) => a[0] - b[0]);
    places.forEach(([, x, z], i) => {
      const size = step * (1.3 + 1.1 * rng() ** 2.4);
      dummy.position.set(x, ground(x, z) + size * (0.2 + 0.2 * rng()), z);
      dummy.rotation.set((rng() - 0.5) * 1.5, rng() * Math.PI * 2, (rng() - 0.5) * 1.5);
      dummy.scale.set(size * (0.8 + rng() * 0.5), size, size * (0.8 + rng() * 0.5));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      // Dark schist, grey gneiss and white quartz.
      const kind = rng(), light = kind < 0.42 ? 0.055 + 0.07 * rng() : kind < 0.78 ? 0.14 + 0.1 * rng() : 0.3 + 0.16 * rng();
      mesh.setColorAt(i, tone.setRGB(light * (0.97 + 0.07 * rng()), light, light * (0.97 + 0.12 * rng())));
    });
    mesh.computeBoundingSphere();
    const { center, radius } = mesh.boundingSphere;
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const distance = camera.position.distanceTo(center) - radius;
      mesh.count = distance > FAR ? 1 : Math.max(1, Math.round(places.length * Math.min(1, ALL / Math.max(distance, 1))));
    };
    group.add(mesh);
  }
  return group;
}
