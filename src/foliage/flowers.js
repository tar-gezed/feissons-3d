import * as T from "three";
import { quality } from "../core/quality.js";
import { physical, waterTime } from "../materials/materials.js";
import { loadCard } from "./foliageCards.js";
import { plantGeometry } from "./plantLoader.js";

// The flowers of the village (buildings/planting.js): geraniums of the balconies, chrysanthemums of the graves, dahlias,
// zinnias, hollyhocks, asters, heather. Real petals, modelled in tools/foliage/flower_models.py, at every distance:
//
//   near   every petal curved (10 to 30 000 triangles), up to `quality.flowers.near` metres, where
//          the curve of a petal gets smaller than a pixel;
//   mid    every petal flat (2 to 9 000), up to `quality.flowers.mid`;
//   far    each head a dome with its picture (100 to 600), beyond.
//
// The three levels hold the same flowers at the same places, and one draw call shows all the plants of a model at a level.
// The light inside the plant is baked (bake_flowers.py): the share of the sky, and the sun that comes past the petals and
// the leaves around for four headings of the plant, as the sun never moves. The shadow maps only bring what other things
// cast: they are read outside the plant, towards the sun. Measured against octahedral impostors: docs/architecture.md.
const LEVELS = ["near", "mid", "far"];
const SMALLEST = 0.0011; // radians: smaller than about a pixel and a half, a plant is not drawn
const BAND = 1.06; // a plant changes level a little later on its way back
const QUARTER = Math.PI / 2;
const DENSE = new Set(["cotoneaster", "russet", "greens", "lavender", "lavenderfall", "lavandin", "lavenderball"]); // no petals to look at, or tiny ones: the curved level stops at half the distance
const SUPPLE = new Set(["lavender", "lavenderfall", "lavandin"]); // thin stems that the wind still moves at the middle level

const declarations = `#define ALPINE_SHADOW_SCATTER (normalize(uSun)*vFlowerFar)
varying vec4 vFlower;varying vec3 vFlowerTint;varying float vFlowerFar;`;

const vertex = `attribute vec4 light,trait,heading;attribute vec4 tintA;attribute vec3 tintB;
varying vec4 vFlower;varying vec3 vFlowerTint;varying float vFlowerFar;
uniform float uFlowerFar,uFlowerTime,uFlowerNear,uFlowerSway;
`;

const transform = `{
  vec3 fA=tintA.rgb*tintA.rgb,fB=tintB*tintB;
  vFlowerTint=mix(fA,fB,smoothstep(.25,.75,trait.z))*(.80+.40*fract(trait.z*7.3));
  // The leaves let through more than the bake counts: the heart of a plant is dark green, not black.
  vFlower=vec4((.2+.8*trait.x)*tintA.a,.07+.93*dot(light,heading),trait.y,trait.z);
  vFlowerFar=uFlowerFar*length(instanceMatrix[1].xyz);
  #ifdef FLOWER_WIND
  // A breath of air on the closest plants, none left where the next level takes over.
  float fSway=trait.w*trait.w*smoothstep(uFlowerNear,uFlowerNear*.5,distance(cameraPosition,instanceMatrix[3].xyz));
  float fPhase=dot(instanceMatrix[3].xz,vec2(.9,1.3))+trait.z*1.7;
  transformed.xz+=fSway*vec2(sin(uFlowerTime*1.1+fPhase)+.4*sin(uFlowerTime*2.7+fPhase*2.),cos(uFlowerTime*.9+fPhase))*uFlowerSway;
  #endif
}`;

const fragment = `{
  vec3 fTexel=sampledDiffuseColor.rgb;
  float fHigh=max(fTexel.r,max(fTexel.g,fTexel.b)),fLow=min(fTexel.r,min(fTexel.g,fTexel.b));
  // Painted in grey: petals, that take the colour of the flower. Green and gold keep their own.
  float fPetal=vFlower.z*(1.-smoothstep(.15,.40,(fHigh-fLow)/max(fHigh,.02)));
  diffuseColor.rgb=mix(fTexel,fTexel*vFlowerTint*1.12,fPetal);
  // Small pieces far away: the picture loses its coverage in the lower mip levels.
  vec2 fStep=fwidth(vMapUv)*vec2(2048.,3072.);
  float fMip=max(0.,log2(max(fStep.x,fStep.y)));
  diffuseColor.a=sampledDiffuseColor.a*(1.+fMip*.14);
}`;

// Light through the petals and the leaves: their own colour, twice filtered.
const lightsEnd = `{
  float fSun=vFlower.y,fSky=vFlower.x;
  vec3 fDeep=diffuseColor.rgb*diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.01);
  float fBehind=saturate(-dot(geometryNormal,directionalLights[0].direction));
  reflectedLight.directDiffuse=reflectedLight.directDiffuse*fSun+directionalLights[0].color*alpineSunShadow*fSun*fBehind*RECIPROCAL_PI*mix(diffuseColor.rgb,fDeep,.65)*.62;
  reflectedLight.directSpecular*=fSun*.7;
  // What the neighbouring petals send back keeps their colour.
  reflectedLight.indirectDiffuse*=fSky*mix(vec3(1.),.65+.7*diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.01),1.-fSky);
  reflectedLight.indirectSpecular*=fSky*fSky;
}`;

const flowerGeometries = ({ levels }) =>
  Object.fromEntries(Object.entries(levels).map(([level, { attributes, index }]) => [level, plantGeometry(new T.BufferGeometry(), attributes, index)]));

export async function loadFlowers({ anisotropy, renderer, plantModels }) {
  const { near, half = false } = quality.flowers, suffix = half ? "_half" : "";
  const [far, close, map, normalMap] = await Promise.all([
    plantModels.flowers,
    plantModels.fullFlowers,
    loadCard(`assets/textures/flowers${suffix}.webp`, T.SRGBColorSpace, anisotropy(4)),
    loadCard(`assets/textures/flowers_normal${suffix}.webp`, T.NoColorSpace, anisotropy(2)),
  ]);
  renderer.initTexture(map);
  renderer.initTexture(normalMap);
  const models = far.map((model, k) => ({ ...model.traits, geometries: { ...flowerGeometries(model), ...(close && flowerGeometries(close[k])) } }));
  const material = (wind) => (model) =>
    physical(
      { map, normalMap, normalScale: new T.Vector2(0.6, 0.6), roughness: 0.62, alphaTest: 0.5, side: T.DoubleSide },
      {
        key: wind ? "flowers wind" : "flowers",
        vertex,
        transform,
        declarations,
        fragment,
        lightsEnd,
        sways: wind,
        defines: wind ? { FLOWER_WIND: "" } : null,
        // Way out of the plant towards the sun, from its middle: where the shadow maps are read.
        uniforms: { uFlowerTime: waterTime, uFlowerNear: { value: SUPPLE.has(model.kind) ? quality.flowers.mid : near }, uFlowerSway: { value: SUPPLE.has(model.kind) ? 0.02 : 0.012 }, uFlowerFar: { value: Math.min(model.reach * 1.45, model.height * 1.1) } },
      }
    );
  for (const model of models) model.materials = { near: material(true)(model), still: material(false)(model) };
  return models;
}

/** Bytes of a colour as the vertex shader reads them: square roots of the linear values. */
function tintBytes(hex) {
  const c = new T.Color(hex);
  return [c.r, c.g, c.b].map((v) => Math.round(Math.sqrt(v) * 255));
}

export function createFlowers({ models, plants, skies }) {
  const group = new T.Group(), casters = new T.Group();
  group.name = "flowers";
  casters.name = "flower shadow casters";
  group.matrixAutoUpdate = casters.matrixAutoUpdate = false;
  const kinds = new Map();
  models.forEach(({ kind }, k) => kinds.set(kind, [...(kinds.get(kind) ?? []), k]));
  const dummy = new T.Object3D(), tilt = new T.Quaternion(), upright = new T.Vector3(0, 1, 0), members = models.map(() => []);
  const all = plants.map(({ kind, x, y, z, size, yaw, tints, seed, up }, i) => {
    const variants = kinds.get(kind);
    if (!variants) throw new Error(`flowers: no model "${kind}"`);
    const model = variants[Math.abs(seed) % variants.length], { scale, height, reach } = models[model];
    dummy.position.set(x, y, z);
    dummy.quaternion.setFromAxisAngle(upright, yaw);
    if (up) dummy.quaternion.premultiply(tilt.setFromUnitVectors(upright, new T.Vector3(...up).normalize()));
    dummy.scale.setScalar(size * scale);
    dummy.updateMatrix();
    // The baked sun of the two quarter turns on either side of its heading.
    const turn = (((yaw / QUARTER) % 4) + 4) % 4, from = Math.floor(turn) % 4, share = turn - Math.floor(turn), heading = [0, 0, 0, 0];
    heading[from] = Math.round((1 - share) * 255);
    heading[(from + 1) % 4] = Math.round(share * 255);
    const plant = {
      model, heading, dense: DENSE.has(kind), matrix: dummy.matrix.toArray(), level: 2,
      tintA: [...tintBytes(tints[0]), Math.round(255 * Math.min(1, skies[i]))], tintB: [...tintBytes(tints[1]), 0],
      centre: new T.Vector3(x, y + height * size * 0.5, z), radius: Math.hypot(reach, height * 0.5) * size,
    };
    members[model].push(plant);
    return plant;
  });

  function meshOf(model, level, material, count) {
    const source = models[model].geometries[level], g = new T.BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) g.setAttribute(name, attribute);
    g.setIndex(source.index);
    g.boundingSphere = source.boundingSphere;
    for (const name of ["heading", "tintA", "tintB"]) g.setAttribute(name, new T.InstancedBufferAttribute(new Uint8Array(count * 4), 4, true).setUsage(T.DynamicDrawUsage));
    const mesh = new T.InstancedMesh(g, material, count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name = `flower ${models[model].kind} ${level}`;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    // After the ground and the buildings: cut-out pieces drawn among them cost fifty times more (1.06 ms against 0.02).
    mesh.renderOrder = 2;
    return mesh;
  }
  function fill(mesh, list) {
    list.forEach((plant, i) => {
      mesh.instanceMatrix.array.set(plant.matrix, 16 * i);
      for (const name of ["heading", "tintA", "tintB"]) mesh.geometry.attributes[name].array.set(plant[name], 4 * i);
    });
    mesh.count = list.length;
    mesh.visible = list.length > 0;
    for (const a of [mesh.instanceMatrix, ...["heading", "tintA", "tintB"].map((name) => mesh.geometry.attributes[name])]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, list.length * a.itemSize);
      a.needsUpdate = true;
    }
  }

  const shown = [];
  models.forEach(({ geometries, materials }, model) => {
    const list = members[model];
    if (!list.length) return;
    LEVELS.forEach((level, k) => {
      if (!geometries[level]) return;
      const mesh = meshOf(model, level, level === "near" || (level === "mid" && SUPPLE.has(models[model].kind)) ? materials.near : materials.still, list.length);
      mesh.castShadow = false;
      mesh.visible = false;
      group.add(mesh);
      shown.push({ mesh, model, level: k, list: [], before: "" });
    });
    // One light caster for every plant, whatever is drawn: the shadows never change with the distance.
    const caster = meshOf(model, "far", materials.still, list.length);
    fill(caster, list);
    caster.castShadow = true;
    casters.add(caster);
  });

  const curved = Boolean(models[0].geometries.near); // a profile chosen later cannot ask for a file that was not loaded
  const frustum = new T.Frustum(), projection = new T.Matrix4(), last = new T.Matrix4(), sphere = new T.Sphere();
  let lastMid = -1;
  /** Chooses the plants to draw and their level; nothing to do as long as the camera stands still. */
  function update(camera) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const { near, mid } = quality.flowers, limits = [curved ? near : 0, mid];
    if (projection.equals(last) && mid === lastMid) return;
    last.copy(projection);
    lastMid = mid;
    frustum.setFromProjectionMatrix(projection, camera.coordinateSystem, camera.reversedDepth);
    const zoom = camera.projectionMatrix.elements[5] / 2.14; // 1 for a view 50 degrees high
    all.forEach((plant, i) => {
      const far = Math.max(0.01, plant.centre.distanceTo(camera.position) - plant.radius) / zoom;
      let level = 0;
      while (level < 2 && far > (plant.dense && !level ? 0.5 : 1) * limits[level] * (plant.level > level ? 1 : BAND)) level++;
      plant.level = level;
      sphere.set(plant.centre, plant.radius);
      plant.seen = (plant.radius * 2) / far > SMALLEST && frustum.intersectsSphere(sphere);
      plant.id = i;
    });
    for (const entry of shown) {
      const list = members[entry.model].filter((plant) => plant.seen && plant.level === entry.level), now = list.map((plant) => plant.id).join();
      if (now === entry.before) continue;
      entry.before = now;
      fill(entry.mesh, list);
    }
  }

  return { group, casters, update, count: all.length };
}

/** One small instanced mesh per program, for the shader warm-up. */
export function flowerWarmup(models) {
  return ["near", "still"].flatMap((key) => {
    const model = models[0], geometry = model.geometries.far.clone();
    for (const name of ["heading", "tintA", "tintB"]) geometry.setAttribute(name, new T.InstancedBufferAttribute(new Uint8Array(4), 4, true));
    const mesh = new T.InstancedMesh(geometry, model.materials[key], 1);
    mesh.receiveShadow = true;
    return mesh;
  });
}
