import { foliageDither } from "./dither.js";
import * as T from "three";
import { foliageCard, orchardMaps } from "./foliageCards.js";
import { loadTextureArray } from "../core/textureArray.js";
import { lambert } from "../materials/materials.js";
import { assetUrl, fetchArrayBuffer, sunDirection, terrainGrids } from "../world/grids.js";
import { INSTANCE_BYTES, SPECIES_STEP, TREE_SPECIES, TREE_TILE } from "./forestLayout.js";
import skyHorizonGLSL from "../shaders/skyHorizon.glsl?raw";
import hazeGLSL from "../shaders/haze.glsl?raw";
import bakedTreeGLSL from "../shaders/bakedTree.glsl?raw";
import impostorVertexGLSL from "../shaders/impostor.vert.glsl?raw";
import impostorFragmentGLSL from "../shaders/impostor.frag.glsl?raw";
import treeMeshGLSL from "../shaders/treeMesh.vert.glsl?raw";

// Trees modelled and path-traced offline (tools/foliage/). `quality.bakedTrees` tells how far each level reaches.
//
//  - Beyond quality.bakedTrees.mid metres, a tree is an impostor: one quad showing the three
//    pre-rendered views (of 144) closest to the camera's direction, already lit by the scene's fixed
//    sun and sky. A 920 m "mega" tile is one draw call of two triangles per tree, which is what
//    allows a real forest density.
//  - Closer trees are real-time meshes (leaf cards on a skeleton) lit by the scene's sun, its shadow
//    maps and a baked sky visibility. The trees around the camera are picked every frame.
//  - Shadows: an impostor seen from the sun has the exact outline of its tree, so the fixed cascades,
//    the mid clipmap level and the ground bake draw quads. The near and fine clipmap levels draw
//    light meshes, for the shade inside the crowns.
//
// The order of the instances never changes: per-tree data is explained in forestLayout.js.

const KINDS = ["conifer", "larch", "ash", "birch", "maple", "cherry", "apple", "willow", "pine", "beech"];
// Trees grown year by year, with leaves and a bark of their own (tools/foliage/orchard_models.py, wild_models.py).
// `shoot`: colour of the last shoots; `grey`, `limb`: what the bark of the trunk becomes on the limbs (LIMB of bake_trees.py).
const FRUIT = { grey: ".55", limb: "vec3(2.75,2.78,2.86)" };
const GROWN = {
  ash: { shoot: "vec3(.150,.130,.095)", grey: ".40", limb: "vec3(1.25,1.24,1.18)" },
  birch: { shoot: "vec3(.085,.048,.036)", grey: ".40", limb: "vec3(.62,.56,.50)" },
  maple: { shoot: "vec3(.150,.105,.070)", grey: ".35", limb: "vec3(1.10,1.08,1.04)" },
  cherry: { shoot: "vec3(.165,.068,.044)", ...FRUIT },
  apple: { shoot: "vec3(.135,.082,.055)", ...FRUIT },
  willow: { shoot: "vec3(.230,.190,.060)", grey: ".30", limb: "vec3(1.35,1.32,1.20)" },
  pine: { shoot: "vec3(.170,.110,.055)", grey: ".45", limb: "vec3(2.70,1.72,1.10)" },
  beech: { shoot: "vec3(.110,.072,.052)", grey: ".30", limb: "vec3(1.15,1.15,1.13)" },
};
// Written by tools/foliage/pack_trees.py: repeats of the bark in one unit of uv, radius of the wood at 255.
const BARK_REPEAT = 16;
const WOOD_MAX = 0.06;
// Wood that covers less than this share of a pixel is not drawn; from there to twice as much it fades in.
const WOOD_LOST = 0.07;
const UNIT = 1.25 / 32767; // positions of the models: heights of the tree in one step

// Columns stored one after the other, as the steps from one value to the next (steps() of pack_trees.py). The sums wrap round.
function readSteps(Type, buffer, at, count, size) {
  const from = new Type(buffer.slice(at, at + count * size * Type.BYTES_PER_ELEMENT));
  const to = new Type(count * size);
  for (let c = 0, i = 0; c < size; c++) for (let k = c, last = 0; k < to.length; k += size) to[k] = last += from[i++];
  return to;
}

// Smooth normals of a grown tree, not worth their download: the mean of the faces around each vertex. `round`: share of the
// roundness of the crown in the normals of its sprays, as in blades() of orchard_models.py.
function surfaceNormals(position, index, color, round = 0) {
  const sum = new Float32Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const ux = position[b] - position[a],
      uy = position[b + 1] - position[a + 1],
      uz = position[b + 2] - position[a + 2];
    const vx = position[c] - position[a],
      vy = position[c + 1] - position[a + 1],
      vz = position[c + 2] - position[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      sum[k] += x;
      sum[k + 1] += y;
      sum[k + 2] += z;
    }
  }
  // The rings of the thick wood end where they start, on a second vertex: one normal for both, or the bark shows a seam.
  for (let k = 15; k < position.length; k += 3) {
    for (let s = 15; s <= 42 && s <= k; s += 3) {
      const j = k - s;
      if (position[k] !== position[j] || position[k + 1] !== position[j + 1] || position[k + 2] !== position[j + 2]) continue;
      for (let c = 0; c < 3; c++) sum[k + c] = sum[j + c] += sum[k + c];
      break;
    }
  }
  const normal = new Int8Array(position.length);
  for (let k = 0; k < normal.length; k += 3) {
    const long = Math.hypot(sum[k], sum[k + 1], sum[k + 2]);
    // A vertex whose faces have no area still needs a direction.
    if (!long) normal[k + 1] = 127;
    else if (round && color[(k / 3) * 4 + 2] < 230) {
      const out = [position[k] * UNIT, (position[k + 1] * UNIT - 0.45) * 0.8, position[k + 2] * UNIT];
      const far = Math.hypot(...out) || 1;
      const own = ((sum[k] * out[0] + sum[k + 1] * out[1] + sum[k + 2] * out[2] < 0 ? -1 : 1) * (1 - round)) / long;
      const n = out.map((v, c) => sum[k + c] * own + (v / far) * round);
      const size = Math.hypot(...n) || 1;
      for (let c = 0; c < 3; c++) normal[k + c] = Math.round((n[c] * 127) / size);
    } else for (let c = 0; c < 3; c++) normal[k + c] = Math.round((sum[k + c] * 127) / long);
  }
  return normal;
}

// Puts the leaves first, then the wood from the thickest to the thinnest, so that a draw can stop before the twigs that
// cover next to nothing of a pixel. Returns, for each stored radius (a byte), the indices to draw to keep the wood from it up.
function sortWood(index, color, wood) {
  const count = new Uint32Array(258);
  const classOf = (i) => {
    const a = index[i];
    return color[a * 4 + 2] < 230 ? 0 : 256 - (Math.max(wood[a], wood[index[i + 1]], wood[index[i + 2]]) & 252);
  };
  for (let i = 0; i < index.length; i += 3) count[classOf(i) + 1] += 3;
  for (let c = 0; c < 257; c++) count[c + 1] += count[c];
  const ends = count.slice(1), from = index.slice();
  const keys = new Uint16Array(index.length / 3);
  for (let i = 0; i < index.length; i += 3) keys[i / 3] = classOf(i);
  for (let i = 0; i < from.length; i += 3) {
    const to = count[keys[i / 3]];
    count[keys[i / 3]] += 3;
    index[to] = from[i];
    index[to + 1] = from[i + 1];
    index[to + 2] = from[i + 2];
  }
  return (radius) => ends[256 - (radius & 252)];
}

// tree-models*.bin (tools/foliage/model_files.py): a JSON header (offsets, counts) and the vertex data of every model and level.
function readModels(buffer, levels) {
  const length = new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
  const base = 4 + length;
  return head.species.map((species) =>
    Object.fromEntries(
      levels.map((level) => {
        const m = species[level];
        const g = new T.InstancedBufferGeometry();
        const attribute = (Type, at, count, size) =>
          new T.BufferAttribute(readSteps(Type, buffer, base + at, count, size), size, true);
        g.setAttribute("position", attribute(Int16Array, m.position, m.vertices, 3));
        g.setAttribute("uv", attribute(Uint16Array, m.uv, m.vertices, 2));
        g.setAttribute("color", attribute(Uint8Array, m.color, m.vertices, m.wide ? 4 : 3));
        if (m.wide) g.setAttribute("treeWood", attribute(Uint8Array, m.wood, m.vertices, 1));
        const index = attribute(m.wide ? Uint32Array : Uint16Array, m.index, m.indices, 1);
        index.normalized = false;
        g.setAttribute(
          "normal",
          m.wide
            ? new T.BufferAttribute(surfaceNormals(g.attributes.position.array, index.array, g.attributes.color.array, species.round), 3, true)
            : attribute(Int8Array, m.normal, m.vertices, 3)
        );
        g.setIndex(index);
        if (m.wide) g.userData.wood = sortWood(index.array, g.attributes.color.array, g.attributes.treeWood.array);
        g.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
        g.userData.unit = head.scale;
        return [level, g];
      })
    )
  );
}

function instanceAttributes(geometry, place, traits, usage = T.StaticDrawUsage) {
  const a = new T.InstancedBufferAttribute(place, 4);
  const b = new T.InstancedInterleavedBuffer(traits, INSTANCE_BYTES);
  a.setUsage(usage);
  b.setUsage(usage);
  geometry.setAttribute("aPlace", a);
  geometry.setAttribute("aTraitA", new T.InterleavedBufferAttribute(b, 4, 0, true));
  geometry.setAttribute("aTraitB", new T.InterleavedBufferAttribute(b, 4, 4, true));
  return { place: a, traits: b };
}

// Trees picked on the CPU, one instance list per species.
function createSelection(models, level, makeMesh) {
  const lists = [];
  // Trees of one species at about the same distance, in their own height: `near` is the closest of them.
  const add = (s, band) => {
    const g = new T.InstancedBufferGeometry();
    const model = models[s][level];
    for (const name of Object.keys(model.attributes)) g.setAttribute(name, model.attributes[name]);
    g.setIndex(model.index);
    g.boundingSphere = model.boundingSphere;
    const list = { geometry: g, count: 0, capacity: 0, buffers: null, mesh: null, near: Infinity };
    list.reserve = (n) => {
      if (n <= list.capacity) return;
      const capacity = Math.max(256, Math.ceil(n * 1.5));
      const place = new Float32Array(capacity * 4);
      const traits = new Uint8Array(capacity * INSTANCE_BYTES);
      if (list.buffers) {
        place.set(list.buffers.place.array.subarray(0, list.count * 4));
        traits.set(list.buffers.traits.array.subarray(0, list.count * INSTANCE_BYTES));
        // New attributes need a new geometry: three.js never resizes a buffer.
        const next = g.clone();
        for (const name of Object.keys(model.attributes)) next.setAttribute(name, g.attributes[name]);
        next.setIndex(g.index);
        next.boundingSphere = g.boundingSphere;
        list.retired = list.geometry;
        list.geometry = next;
        list.mesh.geometry = next;
      }
      list.capacity = capacity;
      list.buffers = instanceAttributes(list.geometry, place, traits, T.DynamicDrawUsage);
    };
    list.push = (mega, i) => {
      list.reserve(list.count + 1);
      const k = list.count++;
      const p = list.buffers.place.array;
      p[k * 4] = mega.place[i * 4] + mega.x;
      p[k * 4 + 1] = mega.place[i * 4 + 1];
      p[k * 4 + 2] = mega.place[i * 4 + 2] + mega.z;
      p[k * 4 + 3] = mega.place[i * 4 + 3];
      const t = list.buffers.traits.array;
      for (let b = 0; b < INSTANCE_BYTES; b++) t[k * INSTANCE_BYTES + b] = mega.traits[i * INSTANCE_BYTES + b];
    };
    list.commit = (pixel = 0) => {
      list.geometry.instanceCount = list.count;
      if (model.userData.wood && list.count) {
        const thinnest = Math.sqrt((list.near * pixel * WOOD_LOST) / WOOD_MAX) * 255;
        list.geometry.setDrawRange(0, model.userData.wood(Math.min(255, Math.floor(thinnest))));
      }
      list.near = Infinity;
      list.mesh.visible = list.count > 0;
      if (!list.count) return;
      const { place, traits } = list.buffers;
      place.clearUpdateRanges();
      place.addUpdateRange(0, list.count * 4);
      place.needsUpdate = true;
      traits.clearUpdateRanges();
      traits.addUpdateRange(0, list.count * INSTANCE_BYTES);
      traits.needsUpdate = true;
    };
    list.mesh = makeMesh(g, s);
    list.mesh.frustumCulled = false;
    list.mesh.matrixAutoUpdate = false;
    list.mesh.visible = false;
    list.reserve(band ? 16 : 256);
    g.instanceCount = 0;
    lists.push(list);
    return list;
  };
  const table = TREE_SPECIES.map((_, s) => [add(s, 0)]);
  return {
    push(s, mega, i, away = 0) {
      // Bands of half an octave.
      const band = away && models[s][level].userData.wood ? Math.max(0, Math.min(12, Math.floor(Math.log2(away) * 2))) : 0;
      const list = (table[s][band] ??= add(s, band));
      if (away < list.near) list.near = away;
      list.push(mega, i);
    },
    clear() { for (const list of lists) list.count = 0; },
    commit(pixel) { for (const list of lists) list.commit(pixel); },
    each(visit) { lists.forEach(visit); },
    first: (s) => table[s][0],
  };
}

// Nothing under the stage moves: matrices computed once, instead of 4-5 ms of each frame on a mid-range phone.
export function freezeMatrices(root) {
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
}

export function createBakedTreeSystem({
  quality,
  anisotropy,
  foliage,
  renderer,
  terrainUniforms,
  surveyedPromise,
}) {
  const settings = () => quality.bakedTrees;
  // Images of half the size (tools/foliage/half_sheets.py), chosen once: the files stay when the profile changes.
  const half = settings().half ? 1 : 0;
  const suffix = half ? "_half" : "";
  // `near: 0`: the light meshes come up to the camera, the full ones are not downloaded.
  const withFull = settings().near > 0;
  const nearReach = (profile) => (withFull ? Math.max(profile.bakedTrees.near, 0.01) : 0.01);
  const lightReach = (profile) => profile.bakedTrees.light ?? profile.bakedTrees.mid;
  const farBox = terrainGrids.get("far").box;
  const uniforms = {
    uSun: { value: sunDirection },
    uTreeSpecies: { value: TREE_SPECIES.map((s) => new T.Vector3(s.width, s.gain ?? 1, 0)) },
    uTreeLod: { value: new T.Vector4(nearReach(quality), settings().mid, ...quality.treeFade) },
    uTreeLight: { value: lightReach(quality) },
    uTreeEye: { value: new T.Vector3() },
    uTreeTime: { value: 0 },
    uPixelAngle: { value: 0.001 },
    uDither: foliageDither,
    uA2c: { value: 0 },
    uImpostor: { value: null },
    uSheetLod: { value: half },
    uImpostorSky: { value: null },
    uAlpineCore: terrainUniforms.uAlpineCore,
    uAlpineMid: terrainUniforms.uAlpineMid,
    uAlpineFar: terrainUniforms.uAlpineFar,
    uBox0: terrainUniforms.uBox0,
    uBox1: terrainUniforms.uBox1,
    uBoxFar: { value: new T.Vector4(...farBox) },
  };
  let alphaToCoverage = quality.aaMode === "msaa4" && renderer.capabilities.maxSamples >= 2;
  uniforms.uA2c.value = alphaToCoverage ? 1 : 0;

  const quad = new T.BufferGeometry();
  quad.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);

  const impostorMaterial = new T.ShaderMaterial({
    name: "tree impostors",
    glslVersion: T.GLSL3,
    uniforms,
    vertexShader: bakedTreeGLSL + impostorVertexGLSL,
    fragmentShader: "precision highp sampler2DArray;\nout highp vec4 treeColor;\n#define gl_FragColor treeColor\n" + skyHorizonGLSL + "\n" + hazeGLSL + "\n" + impostorFragmentGLSL,
    side: T.DoubleSide,
    alphaToCoverage,
  });
  const impostorShadowMaterial = new T.ShaderMaterial({
    name: "tree impostor shadows",
    glslVersion: T.GLSL3,
    uniforms,
    defines: { TREE_SHADOW: 1 },
    vertexShader: bakedTreeGLSL + impostorVertexGLSL,
    fragmentShader: "out highp vec4 treeColor;\n#define gl_FragColor treeColor\n" + impostorFragmentGLSL,
    side: T.DoubleSide,
  });

  let meshMaterials = null; // [kind][near | mid]
  let meshShadowMaterials = null; // [kind]
  let near = null;
  let mid = null;
  let light = null;
  let casters = null;
  const megas = [];
  const shadowCasters = new T.Group();
  shadowCasters.name = "tree shadow casters";
  shadowCasters.matrixAutoUpdate = false;

  const meshVertex =
    "#define TREE_MESH\n" + bakedTreeGLSL + "attribute vec4 color;\nuniform float uTreeTime;\nvarying vec2 vTreeUv;\nvarying vec3 vTreeLeaf;\n#define TREE_UNIT 1.25\n";
  // Reach of each level (TREE_FROM, TREE_TO, TREE_LEAVE of treeMesh.vert.glsl); the impostors take over from the last one.
  const reach = {
    near: "#define TREE_FROM 0.\n#define TREE_TO uTreeLod.x\n#define TREE_LEAVE .86\n",
    mid: "#define TREE_FROM uTreeLod.x\n#define TREE_TO uTreeLight\n#define TREE_LEAVE .86\n",
    light: "#define TREE_FROM uTreeLight\n#define TREE_TO uTreeLod.y\n#define TREE_LEAVE .88\n",
  };
  const orchardVertex = `#define TREE_ORCHARD\n#define TREE_WOOD_MAX ${WOOD_MAX}\n#define TREE_WOOD_LOST ${WOOD_LOST}\nattribute float treeWood;\nuniform float uPixelAngle;\nvarying vec2 vTreeWood;\n`;
  function makeMeshMaterial(maps, level, kind) {
    const orchard = GROWN[kind];
    const material = lambert(
      { normalMap: maps.normal, side: T.DoubleSide, alphaTest: 0.4, alphaToCoverage },
      {
        key: `baked tree ${level} ${kind}`,
        uniforms: {
          ...uniforms,
          uTreeCard: { value: maps.albedo },
          ...(orchard && { uTreeBark: { value: maps.bark }, uTreeBarkNormal: { value: maps.barkNormal } }),
        },
        vertex: (orchard ? orchardVertex : "") + reach[level] + meshVertex,
        transform: treeMeshGLSL,
        declarations: [
          "#define ALPINE_SHADOW_HARD",
          // The wood only steps out of its own shadow.
          ...(orchard ? ["#define ALPINE_SHADOW_SCATTER treeScatter(gl_FragCoord.xy)*(vTreeLeaf.y>.9?.10:.35)"] : []),
          ...(orchard ? ["uniform sampler2D uTreeBark,uTreeBarkNormal;", "varying vec2 vTreeWood;"] : []),
          "uniform sampler2D uTreeCard;",
          "uniform float uA2c, uDither;",
          "const float tMipCover=.09;",
          // Close to the tone of the impostors that take over further away.
          `const vec3 tNearTone=${orchard ? "vec3(1.)" : kind === "conifer" ? "vec3(.72,.76,.60)" : "vec3(.86,.72,.42)"};`,
          // Same coordinates as those of the normal map: sent once.
          "#define vTreeUv vNormalMapUv",
          "varying vec3 vTreeLeaf;", // baked visibility, part of the tree (wood over .9), height
          "flat varying uvec3 vTreeWhole;",
          "vec4 treeUnpack(uint v){return vec4(v&255u,v>>8&255u,v>>16&255u,v>>24)/255.;}",
          "vec3 treeScatter(vec2 p){vec3 r=fract(52.9829189*fract(vec3(dot(p,vec2(.06711056,.00583715)),dot(p,vec2(.00583715,.06711056)),dot(p,vec2(.0431,.0717)))+uDither*vec3(.618,.755,.570)));return (r-.5)*.9+normalize(uSun)*.45;}",
          "float treeDither(vec2 p){return fract(52.9829189*fract(dot(p+uDither*5.588238,vec2(.06711056,.00583715))));}",
        ].join("\n"),
        fragment: [
          "float tNoise=treeDither(gl_FragCoord.xy);",
          "vec4 tTint=treeUnpack(vTreeWhole.x)*vec4(2.,2.,2.,1.2),tLight=treeUnpack(vTreeWhole.y)*vec4(1.,1.,1.2,2.);",
          // One level melts into the next, pixel by pixel, over a seventh of its reach.
          "vec4 tFade=treeUnpack(vTreeWhole.z);",
          "if(tNoise>=tFade.x||tNoise<tFade.y)discard;",
          "vec4 tCard=texture2D(uTreeCard,vTreeUv);",
          "bool tBark=vTreeLeaf.y>.9;",
          // Mip levels average the leaves with the gaps: keep the cover of the card.
          `vec2 tTexel=fwidth(vTreeUv)*${(orchard ? 1024 : 2048) >> half}.;`,
          "float tMip=max(0.,log2(max(tTexel.x,tTexel.y)));",
          "if(tBark)tCard.a=1.;else tCard.a*=1.+tMip*tMipCover;",
          // Bark: dark on the trunk, bleached on top of the limbs, red-brown on the last shoots (bake_trees.py, orchard_material).
          orchard
            ? [
                `vec3 tWood=texture2D(uTreeBark,vTreeUv*${BARK_REPEAT}.).rgb;`,
                "if(tBark){",
                `tWood=mix(tWood,mix(tWood,vec3(dot(tWood,vec3(.2126,.7152,.0722))),${orchard.grey})*${orchard.limb},vTreeWood.x);`,
                `tCard=vec4(mix(tWood,${orchard.shoot},saturate((1.-vTreeLeaf.y)*11.1)),1.);`,
                "if(vTreeWood.y<fract(tNoise*5.17+.21))discard;",
                "}else tCard.rgb*=(.72+1.24*(vTreeLeaf.y-.02))*vec3(1.02,1.,.92);",
              ].join("\n")
            : "",
          // Once the gaps between the leaves are smaller than a pixel, their share is drawn at random:
          // a fixed threshold would close them and turn each card into one giant leaf.
          "float tLoose=tBark?0.:smoothstep(.6,2.2,tMip);",
          orchard ? "diffuseColor=vec4(tCard.rgb*(tBark?vec3(tLight.w):tTint.rgb),tCard.a);" : "diffuseColor=vec4(tCard.rgb*(tBark?vec3(1.):tTint.rgb*tNearTone*mix(vec3(1.08,.93,.88),vec3(.98,1.17,1.10),vTreeLeaf.y*2.)),tCard.a);",
        ].join("\n"),
        alphaTestChunk: [
          "if(uA2c>.5){diffuseColor.a=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);diffuseColor.a=mix(diffuseColor.a,saturate(tCard.a),tLoose);if(diffuseColor.a<=0.)discard;}",
          "else if(diffuseColor.a<mix(alphaTest,.06+.88*fract(tNoise*7.31+.37),tLoose))discard;",
        ].join("\n"),
        // The leaf's own relief over the roundness of the crown. The lights chunk then gets the sun's
        // direction as normal, so that every leaf looks its shadow up, those seen from behind too.
        normalMaps: [
          orchard ? `if(tBark)mapN=texture2D(uTreeBarkNormal,vTreeUv*${BARK_REPEAT}.).xyz*2.-1.;` : "",
          "vec3 tLeaf=normalize(vNormal+(tbn[0]*mapN.x+tbn[1]*mapN.y)*1.15);",
          "normal=directionalLights[0].direction;",
        ].join("\n"),
        lightsEnd: [
          "vec3 tSunDir=directionalLights[0].direction;",
          "float tHeight=vTreeLeaf.z,tVis=vTreeLeaf.x;",
          "float tNeighbours=smoothstep(-.10,.12,tHeight-tLight.z);",
          "float tSun=mix(tNeighbours*tLight.x*mix(.55,1.,tVis),alpineSunShadow,alpineShadowCover);",
          "float tNl=dot(tLeaf,tSunDir);",
          "vec3 tAlb=diffuseColor.rgb;",
          // Light reflected by the lit side, light seen through the leaf from the other.
          "float tThrough=tBark?0.:.30*saturate(.35-tNl*.65)+.55*pow(saturate(dot(-geometryViewDir,tSunDir)),3.)*(1.-abs(tNl)*.4);",
          "vec3 tDirect=tAlb*saturate((tNl+.22)/1.22)+tAlb*vec3(1.15,1.14,.52)*tThrough;",
          "vec3 tHalf=normalize(tSunDir+geometryViewDir);",
          "tDirect+=(tBark?0.:.045)*pow(saturate(dot(tLeaf,tHalf)),14.)*vec3(1.);",
          "reflectedLight.directDiffuse=directionalLights[0].color*RECIPROCAL_PI*tDirect*tSun;",
          "float tUp=dot(tLeaf,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)*.5+.5;",
          "float tOpen=mix(.34,1.,smoothstep(-.62,.12,tHeight-tTint.w))*mix(.55,1.,smoothstep(.45,.90,tLight.y));",
          "vec3 tSky=mix(vec3(.105,.120,.060),vec3(.250,.330,.480),tUp);",
          "reflectedLight.indirectDiffuse=tAlb*tSky*1.25*tOpen*mix(vec3(.40,.47,.60),vec3(1.),tLight.x)*mix(.24,1.2,tVis);",
        ].join("\n"),
      }
    );
    return material;
  }
  function makeMeshShadowMaterial(maps, k) {
    const orchard = GROWN[KINDS[k]];
    return new T.ShaderMaterial({
      name: "tree mesh shadows",
      uniforms: { ...uniforms, uTreeCard: { value: maps.albedo } },
      defines: { TREE_SHADOW: 1 },
      vertexShader: (orchard ? orchardVertex : "") + meshVertex + "void main(){\nvec3 transformed;\n" + treeMeshGLSL + "\ngl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}",
      fragmentShader:
        // Where a texel of the shadow map spans several leaves, their share is drawn at random: a fixed threshold
        // turned the cards of the sparse trees into leaves half a metre wide.
        `uniform sampler2D uTreeCard;varying vec2 vTreeUv;varying vec3 vTreeLeaf;
        void main(){
          gl_FragColor=vec4(1.);
          vec2 tTexel=fwidth(vTreeUv)*${(orchard ? 1024 : 2048) >> half}.;
          float tMip=max(0.,log2(max(tTexel.x,tTexel.y))),tCover=texture2D(uTreeCard,vTreeUv).a;
          float tDraw=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(vTreeLeaf.y<.9&&tCover<mix(.4,.05+.9*tDraw,smoothstep(.6,2.2,tMip)))discard;
        }`,
      side: T.DoubleSide,
    });
  }

  let assetsPromise = null;
  function ensureFoliageAssets() {
    return (assetsPromise ??= (async () => {
      const [impostor, sky, modelBuffer, nearBuffer, ...cards] = await Promise.all([
        loadTextureArray(renderer, TREE_SPECIES.map((_, i) => `assets/textures/tree_impostor_${i}${suffix}.webp`), {
          colorSpace: T.SRGBColorSpace,
          size: 2048 >> half,
        }),
        loadTextureArray(renderer, Array.from({ length: Math.ceil(TREE_SPECIES.length / 3) }, (_, i) => `assets/textures/tree_impostor_sky_${i}${suffix}.webp`), {
          colorSpace: T.NoColorSpace,
          size: 1024 >> half,
        }),
        fetchArrayBuffer(assetUrl("assets/data/tree-models.bin.gz")),
        withFull ? fetchArrayBuffer(assetUrl("assets/data/tree-models-near.bin.gz")) : null,
        ...KINDS.map((kind) => (GROWN[kind] ? orchardMaps : foliageCard)(kind, anisotropy, renderer, suffix)),
      ]);
      uniforms.uImpostor.value = impostor;
      uniforms.uImpostorSky.value = sky;
      const models = readModels(modelBuffer, ["mid", "cast"]);
      const full = nearBuffer ? readModels(nearBuffer, ["near"]) : null;
      meshMaterials = cards.map((maps, k) => Object.fromEntries(["near", "mid", "light"].map((level) => [level, makeMeshMaterial(maps, level, KINDS[k])])));
      meshShadowMaterials = cards.map(makeMeshShadowMaterial);
      const kindOf = (s) => KINDS.indexOf(TREE_SPECIES[s].kind);
      const shown = (level) => (g, s) => {
        const mesh = new T.Mesh(g, meshMaterials[kindOf(s)][level]);
        mesh.name = `tree ${level} ${s}`;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        foliage.add(mesh);
        return mesh;
      };
      near = full ? createSelection(full, "near", shown("near")) : null;
      mid = createSelection(models, "mid", shown("mid"));
      light = createSelection(models, "cast", shown("light"));
      casters = createSelection(models, "cast", (g, s) => {
        const mesh = new T.Mesh(g, meshMaterials[kindOf(s)].mid);
        mesh.name = `tree caster ${s}`;
        mesh.customDepthMaterial = meshShadowMaterials[kindOf(s)];
        mesh.castShadow = true;
        shadowCasters.add(mesh);
        return mesh;
      });
    })());
  }

  function ingest(list) {
    for (const mega of list) {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute("position", quad.attributes.position);
      g.setIndex(quad.index);
      instanceAttributes(g, mega.place, mega.traits);
      g.instanceCount = mega.count;
      const reach = (TREE_TILE * 4 * Math.SQRT2) / 2 + 15;
      const half = (mega.maxY - mega.minY) / 2;
      g.boundingSphere = new T.Sphere(new T.Vector3(0, (mega.minY + mega.maxY) / 2, 0), Math.hypot(reach, half));
      const mesh = new T.Mesh(g, impostorMaterial);
      mesh.name = "tree impostors";
      mesh.position.set(mega.x, 0, mega.z);
      // After the ground and the buildings: they hide most of the forest behind them.
      mesh.renderOrder = 2;
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      foliage.add(mesh);
      mesh.updateMatrixWorld(true);
      const reachXZ = Math.max(...mega.tiles.map((t) => Math.hypot(t.cx - mega.x, t.cz - mega.z)));
      megas.push({ ...mega, reach: reachXZ, mesh, group: { children: [mesh] }, caster: null });
    }
  }

  // Quads turned to the sun, for the shadow maps where a texel is a few centimetres or more.
  function ensureShadowCasters({ minX, maxX, minZ, maxZ }, set, layer) {
    if (set === "detailed") return pickCasters({ minX, maxX, minZ, maxZ }, layer);
    let built = 0;
    const half = TREE_TILE * 2;
    for (const mega of megas) {
      if (mega.caster || mega.x + half < minX || mega.x - half > maxX || mega.z + half < minZ || mega.z - half > maxZ) continue;
      const mesh = new T.Mesh(mega.mesh.geometry, impostorMaterial);
      mesh.name = "tree impostor caster";
      mesh.position.copy(mega.mesh.position);
      mesh.customDepthMaterial = impostorShadowMaterial;
      mesh.castShadow = true;
      mesh.layers.set(layer);
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      shadowCasters.add(mesh);
      mesh.updateMatrixWorld(true);
      mega.caster = mesh;
      built++;
    }
    return built;
  }

  function forEachTree(minX, maxX, minZ, maxZ, visit, visibleTile = null) {
    const half = TREE_TILE / 2;
    for (const mega of megas) {
      const m = half * 4 + 12;
      if (mega.x + m < minX || mega.x - m > maxX || mega.z + m < minZ || mega.z - m > maxZ) continue;
      for (const tile of mega.tiles) {
        if (tile.cx + half < minX || tile.cx - half > maxX || tile.cz + half < minZ || tile.cz - half > maxZ) continue;
        if (visibleTile && !visibleTile(tile)) continue;
        for (let i = tile.start; i < tile.start + tile.count; i++) visit(mega, i);
      }
    }
  }

  let picked = null;
  function pickCasters(region, layer) {
    if (!casters) return 0;
    if (picked && region.minX >= picked.minX && region.maxX <= picked.maxX && region.minZ >= picked.minZ && region.maxZ <= picked.maxZ) return 0;
    picked = { ...region };
    casters.clear();
    forEachTree(region.minX, region.maxX, region.minZ, region.maxZ, (mega, i) => {
      const x = mega.place[i * 4] + mega.x;
      const z = mega.place[i * 4 + 2] + mega.z;
      if (x < region.minX || x > region.maxX || z < region.minZ || z > region.maxZ) return;
      casters.push((mega.traits[i * INSTANCE_BYTES] / SPECIES_STEP) | 0, mega, i);
    });
    casters.each((list) => list.mesh.layers.set(layer));
    casters.commit();
    return 1;
  }

  const frustum = new T.Frustum();
  const viewProjection = new T.Matrix4();
  const sphere = new T.Sphere();
  const drawingSize = new T.Vector2();
  function updateTreeLevels(camera) {
    if (!mid) return;
    const eye = uniforms.uTreeEye.value.copy(camera.position);
    renderer.getDrawingBufferSize(drawingSize);
    uniforms.uPixelAngle.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, drawingSize.y);
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProjection, camera.coordinateSystem, camera.reversedDepth);
    const [nearRange, midRange] = [uniforms.uTreeLod.value.x, uniforms.uTreeLod.value.y];
    const limit = quality.treeFar;
    for (const mega of megas) mega.mesh.visible = Math.hypot(eye.x - mega.x, eye.z - mega.z) - mega.reach < limit;
    const lightRange = uniforms.uTreeLight.value;
    const levels = [near, mid, light].filter(Boolean);
    for (const level of levels) level.clear();
    const R = midRange * 1.12;
    const inView = (tile) => {
      sphere.center.set(tile.cx, (tile.minY + tile.maxY) / 2, tile.cz);
      sphere.radius = Math.hypot(TREE_TILE * 0.72, (tile.maxY - tile.minY) / 2) + 8;
      return frustum.intersectsSphere(sphere);
    };
    forEachTree(eye.x - R, eye.x + R, eye.z - R, eye.z + R, (mega, i) => {
      const h = mega.place[i * 4 + 3];
      const dx = mega.place[i * 4] + mega.x - eye.x;
      const dy = mega.place[i * 4 + 1] + h / 2 - eye.y;
      const dz = mega.place[i * 4 + 2] + mega.z - eye.z;
      const d = Math.hypot(dx, dy, dz);
      const size = Math.min(1.12, Math.max(0.3, h * 0.055 + 0.12));
      if (d > midRange * size) return;
      sphere.center.set(dx + eye.x, dy + eye.y, dz + eye.z);
      sphere.radius = h * 0.75;
      if (!frustum.intersectsSphere(sphere)) return;
      const s = (mega.traits[i * INSTANCE_BYTES] / SPECIES_STEP) | 0;
      const away = d / h;
      if (near && d < nearRange * size) near.push(s, mega, i, away);
      if (d > nearRange * size * 0.86 && d < lightRange * size) mid.push(s, mega, i, away);
      if (d > lightRange * size * 0.86) light.push(s, mega, i, away);
    }, inView);
    for (const level of levels) level.commit(uniforms.uPixelAngle.value / 2);
  }

  async function addTrees() {
    const [, result] = await Promise.all([ensureFoliageAssets(), surveyedPromise]);
    ingest(result.megas);
  }

  let forestReady = false;
  let forestInFlight = null;
  function addMaskedForestStage2(forest) {
    if (forestReady) return Promise.resolve();
    return (forestInFlight ??= (async () => {
      await ensureFoliageAssets();
      const result = await forest;
      ingest(result.megas);
      picked = null;
      forestReady = true;
    })().finally(() => {
      forestInFlight = null;
    }));
  }

  function setAlphaToCoverage(enabled) {
    const next = Boolean(enabled);
    if (next === alphaToCoverage) return;
    alphaToCoverage = next;
    uniforms.uA2c.value = next ? 1 : 0;
    impostorMaterial.alphaToCoverage = next;
    for (const pair of meshMaterials ?? []) for (const material of Object.values(pair)) material.alphaToCoverage = next;
  }

  function syncQuality(next = quality) {
    uniforms.uTreeLight.value = lightReach(next);
    uniforms.uTreeLod.value.set(nearReach(next), next.bakedTrees.mid, ...next.treeFade);
    setAlphaToCoverage(next.aaMode === "msaa4" && renderer.capabilities.maxSamples >= 2);
  }

  return {
    uniforms,
    ensureFoliageAssets,
    // Meshes that compile every program during the loading screen.
    // Another dither pattern each frame, averaged by the temporal anti-aliasing.
    setDither: (index) => {
      uniforms.uDither.value = index % 32;
    },
    warmupMeshes: () => {
      const make = (material, model) => {
        const g = new T.InstancedBufferGeometry();
        for (const name of Object.keys(model.attributes)) if (!name.startsWith("a")) g.setAttribute(name, model.attributes[name]);
        g.setIndex(model.index);
        instanceAttributes(g, new Float32Array([0, -1e5, 0, 1]), new Uint8Array(INSTANCE_BYTES));
        g.instanceCount = 1;
        const mesh = new T.Mesh(g, material);
        mesh.receiveShadow = true;
        return mesh;
      };
      return [
        make(impostorMaterial, quad),
        ...meshMaterials.flatMap((pair, k) => {
          const s = TREE_SPECIES.findIndex((species) => species.kind === KINDS[k]);
          return Object.entries({ near, mid, light }).flatMap(([level, lists]) => (lists ? [make(pair[level], lists.first(s).geometry)] : []));
        }),
      ];
    },
    setAlphaToCoverage,
    syncQuality,
    addTrees,
    addMaskedForestStage2,
    updateTreeLevels,
    treeMegas: megas,
    ensureShadowCasters,
    shadowCasters,
    getTreeInstanceCount: () => megas.reduce((n, m) => n + m.count, 0),
  };
}
