import * as T from "three";
import { cupuleSite } from "../buildings/landmarks/heritage.js";
import { seedRandom } from "../core/utils.js";
import { physical } from "../materials/materials.js";
import { terrainGrids } from "../world/grids.js";
import { loadCard } from "./foliageCards.js";

// Fallen beech leaves around the cupule stone (photograph of valleedebozel.com, autumn): a carpet that hides the earth
// near the stone and thins out towards the edge of the copse. Real leaves, cupped and tilted, in one draw call; their
// images come from tools/foliage/wild_textures.py. `quality.leafLitter`: how many.
const REACH = 11;
const FAR = 90; // hidden beyond, where the ground has their colour
const ALL = 9; // all of them up to this distance, then fewer

/** A leaf of one metre lying along z, its edges and its tip raised. */
function leafGeometry() {
  const position = [], uv = [], index = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const s = i / 2 - 0.5, t = j / 2;
    position.push(s * 0.66, Math.abs(s) * 0.34 + (t - 0.4) ** 2 * 0.35, t - 0.5);
    uv.push(i / 2, t);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const a = j * 3 + i;
    index.push(a, a + 3, a + 4, a, a + 4, a + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export async function createLeafLitter({ geo, quality, anisotropy }) {
  const count = quality.leafLitter ?? 20000;
  const [map, normalMap] = await Promise.all([
    loadCard("assets/textures/leaf_litter.webp", T.SRGBColorSpace, anisotropy(4)),
    loadCard("assets/textures/leaf_litter_normal.webp", T.NoColorSpace, anisotropy(2)),
  ]);
  const material = physical(
    { map, normalMap, roughness: 0.78, alphaTest: 0.45, side: T.DoubleSide },
    {
      key: "leaf litter",
      // Eight leaves in the image, 4 x 2.
      transform: "{vec2 cell=vec2(gl_InstanceID%4,(gl_InstanceID/4)%2);vMapUv=vNormalMapUv=(vMapUv+cell)*vec2(.25,.5);}",
    }
  );
  const mesh = new T.InstancedMesh(leafGeometry(), material, count);
  mesh.name = "leaf litter";
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const { toWorld, forestFloor, onStone } = cupuleSite(geo, terrainGrids.get("stone"));
  const rng = seedRandom(362013);
  const dummy = new T.Object3D(), tone = new T.Color(), up = new T.Vector3(0, 1, 0), slope = new T.Vector3(), lean = new T.Quaternion();
  dummy.rotation.order = "YXZ";
  let n = 0;
  for (let tries = 0; n < count && tries < count * 3; tries++) {
    const angle = rng() * Math.PI * 2, far = REACH * rng() ** 0.7;
    const [x, z] = toWorld(Math.cos(angle) * far, Math.sin(angle) * far);
    // A few leaves have fallen on the slab: its cups hold some, the wind has cleared the rest.
    if (onStone(x, z)) continue;
    const y = forestFloor(x, z), size = 0.058 + rng() * 0.034;
    // Leaves lie on one another: the lowest are flat and dark, the last to fall stand out.
    const layer = rng();
    slope.set(forestFloor(x - 0.2, z) - forestFloor(x + 0.2, z), 0.4, forestFloor(x, z - 0.2) - forestFloor(x, z + 0.2)).normalize();
    dummy.rotation.set((rng() - 0.5) * 1.5 * layer, rng() * Math.PI * 2, (rng() - 0.5) * 1.5 * layer + (rng() < 0.35 ? Math.PI : 0));
    dummy.quaternion.premultiply(lean.setFromUnitVectors(up, slope));
    dummy.position.set(x, y + 0.004 + layer * 0.026, z);
    dummy.scale.set(size * (0.85 + rng() * 0.3), size, size);
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
    const light = (0.42 + 0.62 * layer) * (0.8 + rng() * 0.4);
    mesh.setColorAt(n++, tone.setRGB(light * (0.95 + rng() * 0.1), light, light * (0.88 + rng() * 0.24)));
  }
  const shown = n;
  mesh.count = shown;
  mesh.computeBoundingSphere();
  const middle = mesh.boundingSphere.center;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const distance = camera.position.distanceTo(middle);
    mesh.count = distance > FAR ? 0 : Math.round(shown * Math.min(1, ALL / Math.max(distance - REACH * 0.5, 1)));
  };
  return mesh;
}
