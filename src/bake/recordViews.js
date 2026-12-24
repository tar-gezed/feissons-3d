// The views that the panes and the basins of the village mirror (world/paneViews.js), taken by the page itself once
// everything stands: five square images around each group of panes, laid out again in one tile. The trees, the grass and
// the shadows are set for the pane before each image, exactly as for the camera of a visitor who would stand there.
import * as T from "three";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";
import { MIRRORS, VIEW_COLUMNS, VIEW_TILE, viewCells, viewRange, viewRows } from "../world/paneViews.js";

const VILLAGE = 450, FACE = 1024, TAPS = 3, TOGETHER = 4, SMALLEST = 0.12, WIDE = 2, AHEAD = 6;
const OUT = 0.25; // the views are taken a little in front of the pane, past its frame

/** Faces of the panes, gathered by wall: centre, normal and area of each group. */
export function paneGroups(entries) {
  const faces = [];
  for (const { key, geometry } of entries) {
    if (!MIRRORS.includes(key)) continue;
    const p = geometry.attributes.position.array, ix = geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]].map((v) => new T.Vector3().fromArray(p, v * 3));
      const at = a.clone().add(b).add(c).divideScalar(3), normal = b.clone().sub(a).cross(c.clone().sub(a)), area = normal.length() / 2;
      normal.normalize();
      if (area < 0.02 || Math.hypot(at.x, at.z) > VILLAGE || (key === "basin" ? normal.y < 0.95 : Math.abs(normal.y) > 0.2)) continue;
      if (key === "basin") normal.set(0, 1, 0);
      faces.push({ at, normal, area });
    }
  }
  faces.sort((a, b) => b.area - a.area);
  const groups = [];
  for (const f of faces) {
    const g = groups.find((o) => o.normal.dot(f.normal) > 0.999 && o.first.distanceTo(f.at) < TOGETHER && Math.abs(f.at.clone().sub(o.first).dot(o.normal)) < 0.4);
    if (g) {
      g.sum.addScaledVector(f.at, f.area);
      g.area += f.area;
    } else groups.push({ first: f.at, normal: f.normal, area: f.area, sum: f.at.clone().multiplyScalar(f.area) });
  }
  return groups.filter((g) => g.area > SMALLEST).map((g) => ({ normal: g.normal, wide: g.area > WIDE, at: g.sum.divideScalar(g.area).addScaledVector(g.normal, OUT) })).sort((a, b) => b.wide - a.wide);
}

const gather = () => new T.RawShaderMaterial({
  glslVersion: T.GLSL3,
  depthTest: false,
  depthWrite: false,
  uniforms: { tColor: { value: null }, tDepth: { value: null }, uF: { value: new T.Vector3() }, uR: { value: new T.Vector3() }, uU: { value: new T.Vector3() }, uW: { value: new T.Vector2() }, uLow: { value: new T.Vector2() }, uHigh: { value: new T.Vector2() }, uStep: { value: new T.Vector2() }, uReversed: { value: true } },
  vertexShader: "in vec3 position;out vec2 vQ;void main(){vQ=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: `precision highp float;in vec2 vQ;out vec4 o;
  uniform sampler2D tColor,tDepth;uniform vec3 uF,uR,uU;uniform vec2 uW,uLow,uHigh,uStep;uniform bool uReversed;
  void main(){
    vec3 sum=vec3(0.);float far=0.,n=0.;
    for(int j=-${TAPS};j<=${TAPS};j++)for(int i=-${TAPS};i<=${TAPS};i++){
      vec2 a=mix(uLow,uHigh,vQ+vec2(i,j)*uStep);
      vec3 L=normalize(vec3(a,sqrt(max(0.,1.-dot(a,a)))));
      float f=dot(L,uF);vec2 s=vec2(dot(L,uR),dot(L,uU));
      if(f<=0.||max(abs(s.x),abs(s.y))>f*1.0001)continue;
      s/=f;vec2 uv=clamp(s*.5+.5,0.,1.);
      vec3 c=clamp(textureLod(tColor,uv,0.).rgb,0.,11.);
      float z=textureLod(tDepth,uv,0.).r;if(!uReversed)z=z*2.-1.;
      float d=min(6e4,abs(uW.y/(z+uW.x))*sqrt(1.+dot(s,s)));
      sum+=c/(1.+c);far+=d/(d+6.);n+=1.;
    }
    if(n<.5)discard;
    o=vec4(sqrt(sum/n),.25+.75*far/n)*(n/${(2 * TAPS + 1) ** 2}.);
  }`,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneFactor,
});

/** Takes the views; returns the places [x, y, z, nx, ny, nz] and the image, rows from the bottom one. */
export async function recordViews({ entries, renderer, scene, sky, lighting, trees, grass }) {
  const groups = paneGroups(entries), reversed = isReversedDepth(renderer);
  const face = new T.WebGLRenderTarget(FACE, FACE, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(FACE, FACE, reversed ? T.FloatType : T.UnsignedIntType) });
  const targets = [1, 2].map((k) => new T.WebGLRenderTarget(VIEW_TILE[0] * k, VIEW_TILE[1] * k, { type: T.FloatType, depthBuffer: false }));
  const camera = new T.PerspectiveCamera(90, 1, 0.05, 120000), quad = new T.Mesh(new T.PlaneGeometry(2, 2), gather()), flat = new T.Scene(), u = quad.material.uniforms;
  quad.frustumCulled = false;
  flat.add(quad);
  camera.matrixAutoUpdate = false;
  enableCameraReversedDepth(camera, reversed);
  // Read back while the next views are drawn: the card never waits for the processor.
  const reading = [], tone = renderer.toneMapping, clear = renderer.autoClear;
  renderer.toneMapping = T.NoToneMapping;
  const F = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], U = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];
  for (const [k, { at, normal, wide }] of groups.entries()) {
    const tile = targets[+wide], { width: w, height: h } = tile, level = normal.y > 0.7, range = viewRange(level, wide), X = level ? new T.Vector3(1, 0, 0) : new T.Vector3(normal.z, 0, -normal.x).normalize(), Y = new T.Vector3().crossVectors(normal, X);
    const world = ([a, b, c]) => new T.Vector3().addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(normal, c);
    renderer.setRenderTarget(tile);
    renderer.setClearColor(0, 0);
    renderer.clear();
    u.uLow.value.fromArray(range[0]);
    u.uHigh.value.fromArray(range[1]);
    u.uStep.value.set(1 / w, 1 / h).divideScalar(2 * TAPS + 1);
    for (let i = 0; i < 5; i++) {
      const f = new T.Vector3(...F[i]), up = new T.Vector3(...U[i]), r = new T.Vector3().crossVectors(f, up);
      camera.matrix.makeBasis(world(r.toArray()), world(up.toArray()), world(f.toArray()).negate()).setPosition(at);
      camera.matrix.decompose(camera.position, camera.quaternion, camera.scale);
      camera.matrixWorldNeedsUpdate = true;
      camera.updateMatrixWorld(true);
      if (i === 0) lighting.updateShadows(camera, null, { moving: false });
      trees.updateTreeLevels(camera);
      trees.uniforms.uPixelAngle.value = 2 / FACE;
      grass.update(camera, 0);
      sky.position.copy(at);
      renderer.autoClear = true;
      renderer.setRenderTarget(face);
      renderer.render(scene, camera);
      u.tColor.value = face.texture;
      u.tDepth.value = face.depthTexture;
      u.uF.value.copy(f);
      u.uR.value.copy(r);
      u.uU.value.copy(up);
      u.uW.value.set(camera.projectionMatrix.elements[10], camera.projectionMatrix.elements[14]);
      u.uReversed.value = reversed;
      renderer.autoClear = false;
      renderer.setRenderTarget(tile);
      renderer.render(flat, camera);
    }
    reading.push(renderer.readRenderTargetPixelsAsync(tile, 0, 0, w, h, new Float32Array(w * h * 4)).then((floats) => {
      let open = 0;
      // The inner side of a pane: nothing is seen beyond the room.
      for (let i = 3; i < floats.length; i += 4) if (floats[i] > 0.25 + (0.75 * 25) / 31) open++;
      return open > w * h * 0.004 ? Uint8Array.from(floats, (v) => Math.round(Math.min(1, v) * 255)) : null;
    }));
    if (k >= AHEAD) await reading[k - AHEAD];
  }
  const kept = [], tiles = [];
  for (const [k, data] of (await Promise.all(reading)).entries()) {
    if (!data) continue;
    const { at, normal, wide } = groups[k];
    kept.push([...[...at.toArray(), ...normal.toArray()].map((v) => +v.toFixed(3)), ...(wide ? [1] : [])]);
    tiles.push(data);
  }
  renderer.autoClear = clear;
  renderer.toneMapping = tone;
  renderer.setRenderTarget(null);
  const cells = viewCells(kept), width = VIEW_COLUMNS * VIEW_TILE[0], height = viewRows(kept) * VIEW_TILE[1], pixels = new Uint8Array(width * height * 4);
  tiles.forEach((data, i) => {
    const { wide, cell } = cells[i], columns = VIEW_COLUMNS / (wide ? 2 : 1), [w, h] = VIEW_TILE.map((v) => v * (wide ? 2 : 1));
    const left = (cell % columns) * w, first = Math.floor(cell / columns) * h;
    for (let y = 0; y < h; y++) pixels.set(data.subarray(y * w * 4, (y + 1) * w * 4), ((first + y) * width + left) * 4);
  });
  return { views: kept, groups: groups.length, width, height, wide: cells.filter((c) => c.wide).length, pixels };
}
