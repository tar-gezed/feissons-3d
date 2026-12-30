import * as T from "three";
import { seedRandom } from "../core/utils.js";
import { physical } from "../materials/materials.js";
import { SCREE, VERGE } from "./southRoad.js";

// Broken stone above the boulder wall of the south road (panoramas xgnfkM, WWUuCk, nbk61Q): slate, grey-green gneiss and fewer white ones, 6 to 20 cm, blunt corners.
// Real stones in four draw calls, over the gravel of the ground. `quality.scree`: how many.
const PARTS = 4;
const ALL = 32; // all of them up to this distance, then fewer: they are smaller than a pixel and the gravel has their colour
const FAR = 320;

/** Colour of the bed between the stones: broken stones of the same tones drawn on the ground, their mean where they are smaller than a pixel. */
const bed = () => physical({ color: 0xffffff, roughness: 0.96 }, {
  key: "scree bed",
  declarations: `vec2 bLean=vec2(0.);float bNear=0.;
  vec3 bHash(vec2 c){vec3 q=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}`,
  fragment: `vec2 bAt=vec2(vWorld.x+vWorld.z*.5,vWorld.z-vWorld.y*.8)*vec2(9.5,8.5);vec3 bCover=vec3(.205,.226,.218);
  bNear=1.-smoothstep(.30,.95,max(length(dFdx(bAt)),length(dFdy(bAt))));
  if(bNear>0.){
    vec2 cell=floor(bAt),f=bAt-cell;float first=9.,second=9.;vec3 kept=vec3(0.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec3 h=bHash(cell+vec2(i,j));vec2 d=vec2(i,j)+h.xy-f;float r=dot(d,d)*(.55+1.1*h.z);
      if(r<first){second=first;first=r;kept=h;}else second=min(second,r);
    }
    float kind=fract(kept.z*17.3),light=kind<.40?.07+.07*kept.x:kind<.78?.165+.14*kept.x:.40+.28*kept.x;
    bCover=mix(bCover,.62*light*vec3(.88,1.,.98)*(.25+.75*smoothstep(.02,.24,sqrt(second)-sqrt(first))),bNear);
    bLean=(kept.xy-.5)*1.3*bNear;
  }
  diffuseColor.rgb*=bCover;`,
  normalMaps: "normal=normalize(normal+(viewMatrix*vec4(bLean.x,0.,bLean.y,0.)).xyz);",
});

/** A crushed block of about one metre: twenty flat faces, no two corners alike, wider than high. */
function stoneGeometry() {
  const g = new T.IcosahedronGeometry(0.47, 0), p = g.attributes.position, moved = new Map(), rng = seedRandom(77);
  g.deleteAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
    if (!moved.has(key)) moved.set(key, [0, 1, 2].map((k) => [1.1, 0.7, 0.85][k] * (0.66 + 0.62 * rng())));
    const [sx, sy, sz] = moved.get(key);
    p.setXYZ(i, p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz);
  }
  g.computeVertexNormals();
  return g;
}

const inside = (ring, x, z) => {
  let odd = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const a = ring[k], b = ring[i];
    if (a[1] > z !== b[1] > z && x < a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd;
  }
  return odd;
};

export function createScree({ ground, quality }) {
  const total = quality.scree ?? 9000, group = new T.Group(), rng = seedRandom(9071);
  const geometry = stoneGeometry(), material = physical({ color: 0xffffff, roughness: 0.94, flatShading: true }, { key: "scree" });
  const xs = SCREE.map((p) => p[0]), zs = SCREE.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  // One place per cell of a grid, off its middle: no bare patch, no heap. Shuffled, so that the first ones cover everything too.
  const area = SCREE.reduce((sum, [ax, az], i) => { const [bx, bz] = SCREE[(i + 1) % SCREE.length]; return sum + (ax * bz - bx * az) / 2; }, 0), step = Math.sqrt(Math.abs(area) / total);
  const parts = Array.from({ length: PARTS }, () => []);
  for (let gx = x0; gx < x1; gx += step) for (let gz = z0; gz < z1; gz += step) {
    const x = gx + rng() * step, z = gz + rng() * step;
    // Small ones, scattered, on the verge.
    const verge = inside(VERGE, x, z);
    if (verge ? rng() < 0.3 : inside(SCREE, x, z)) parts[Math.min(PARTS - 1, Math.floor(((x - x0) / (x1 - x0)) * PARTS))].push([rng(), x, z, verge]);
  }
  // The bed: cells of 35 cm that follow the ground.
  const CELL = 0.35, corners = [], rise = (x, z) => ground(x, z) + 0.035;
  for (let x = x0; x < x1; x += CELL) for (let z = z0; z < z1; z += CELL) {
    if (!inside(SCREE, x + CELL / 2, z + CELL / 2)) continue;
    const [a, b, c, d] = [[x, z], [x, z + CELL], [x + CELL, z + CELL], [x + CELL, z]].map(([px, pz]) => [px, rise(px, pz), pz]);
    corners.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const cover = new T.BufferGeometry();
  cover.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
  cover.computeVertexNormals();
  const floor = new T.Mesh(cover, bed());
  floor.name = "scree bed";
  floor.receiveShadow = true;
  group.add(floor);
  const dummy = new T.Object3D(), tone = new T.Color();
  for (const places of parts) {
    const mesh = new T.InstancedMesh(geometry, material, places.length);
    mesh.name = "scree";
    mesh.receiveShadow = true;
    places.sort((a, b) => a[0] - b[0]);
    places.forEach(([, x, z, verge], i) => {
      const size = verge ? 0.05 + 0.09 * rng() : Math.min(step * 1.45, 0.14) * (0.65 + 0.75 * rng() ** 2.6);
      dummy.position.set(x, ground(x, z) + (verge ? 0 : 0.03) + size * (0.2 + 0.24 * rng()), z);
      dummy.rotation.set((rng() - 0.5) * 2.2, rng() * Math.PI * 2, (rng() - 0.5) * 2.2);
      dummy.scale.set(size * (0.8 + rng() * 0.6), size * (0.55 + rng() * 0.5), size * (0.8 + rng() * 0.6));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      // Slate, grey-green gneiss, white quartz, now and then a rusty one.
      const kind = rng(), light = kind < 0.4 ? 0.07 + 0.07 * rng() : kind < 0.78 ? 0.165 + 0.14 * rng() : 0.4 + 0.3 * rng(), rust = rng() < 0.02;
      mesh.setColorAt(i, rust ? tone.setRGB(0.17, 0.125, 0.085) : tone.setRGB(light * (0.82 + 0.1 * rng()), light, light * (0.91 + 0.1 * rng())));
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
