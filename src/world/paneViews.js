// What the window panes and the basins of the village mirror: small views taken in front of them once and for all
// (src/bake/recordViews.js, scripts/bake_pane_views.py), side by side in one texture. Red, green, blue: the light
// received; alpha: how far it comes from, so that the image slides over the pane as one walks past.
import * as T from "three";
import { assetUrl, fetchJson } from "./grids.js";
import { loadDecodedTexture } from "../core/textureArray.js";

export const VIEW_TILE = [128, 64];
export const VIEW_COLUMNS = 22;
/** Size of a texel of the smoothed distances (pane_depths.webp), in texels of the views. */
const DEPTH_STEP = 8;
/** Large panes and basins have a view twice as wide and high, as four tiles: they come first, two rows of tiles at a time. */
const WIDE_CODE = 4096;
/** Directions that a view covers, along the pane and up it, as sines. */
export const viewRange = (level, wide) => (level ? [[-0.985, -0.985], [0.985, 0.985]] : wide ? [[-0.985, -0.93], [0.985, 0.93]] : [[-0.985, -0.6], [0.985, 0.8]]);
const wideRows = (views) => 2 * Math.ceil(views.filter((v) => v[6]).length / (VIEW_COLUMNS / 2));
export const viewRows = (views) => wideRows(views) + Math.ceil(views.filter((v) => !v[6]).length / VIEW_COLUMNS);
/** Place of each view in the image: its number among the large ones, or its tile. */
export function viewCells(views) {
  const first = wideRows(views) * VIEW_COLUMNS, count = [0, 0];
  return views.map((v) => (v[6] ? { wide: true, cell: count[1]++ } : { wide: false, cell: first + count[0]++ }));
}
const REACH = 6, OFF_PLANE = 0.6;
export const MIRRORS = ["glass", "homeGlass", "basin"];

export const viewUniforms = { uViews: { value: null }, uViewDepths: { value: null }, uViewGrid: { value: new T.Vector2(1, 1) } };
export const viewVertex = "attribute vec4 aView;varying vec4 vView;\n";
export const viewTransform = "vView=aView;";

const glsl = (pair) => `vec2(${pair.map((v) => v.toFixed(3)).join()})`;
/** `viewSeen(R, N)`: light and closeness seen from this point of the pane in the direction R. */
export const viewGLSL = `
uniform sampler2D uViews,uViewDepths;uniform vec2 uViewGrid;varying vec4 vView;
const vec2 vTile=vec2(${VIEW_TILE.map((v) => v.toFixed(1)).join()});
vec2 viewPlace(vec3 L,bool level,float step){
  float i=floor(-vView.w-.5);bool wide=i>${WIDE_CODE - 1}.5;
  vec2 grid=uViewGrid,low=${glsl(viewRange(false, false)[0])},high=${glsl(viewRange(false, false)[1])},texel=.5*step/vTile;
  if(wide){i-=${WIDE_CODE}.;grid*=.5;texel*=.5;low=${glsl(viewRange(false, true)[0])};high=${glsl(viewRange(false, true)[1])};}
  if(level){low=${glsl(viewRange(true)[0])};high=${glsl(viewRange(true)[1])};}
  vec2 q=clamp((L.xy-low)/(high-low),texel,1.-texel);
  return (vec2(mod(i,grid.x),floor(i/grid.x))+q)/grid;
}
vec4 viewSeen(vec3 R,vec3 N){
  bool level=N.y>.7;
  vec3 X=level?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x)),Y=level?vec3(0.,0.,-1.):cross(N,X);
  // Where the ray meets what the view shows at that distance, seen again from the centre of the view.
  float a=texture2D(uViewDepths,viewPlace(vec3(dot(R,X),dot(R,Y),0.),level,${DEPTH_STEP}.)).r,s=clamp((a-.25)/.75,0.,.995),d=6.*s/(1.-s);
  float along=dot(vView.xyz,R);
  vec3 to=normalize(vView.xyz+R*(sqrt(max(along*along-dot(vView.xyz,vView.xyz)+d*d,0.))-along));
  vec4 seen=texture2D(uViews,viewPlace(vec3(dot(to,X),dot(to,Y),0.),level,1.));
  vec3 c=seen.rgb*seen.rgb;
  return vec4(c/max(1.-c,vec3(.08)),seen.a);
}`;

export async function loadPaneViews() {
  try {
    const [views, ...images] = await Promise.all([fetchJson(assetUrl("assets/data/pane-views.json")), ...["views", "depths"].map((name) => loadDecodedTexture(`assets/textures/pane_${name}.webp`, { flipY: false }))]);
    for (const tex of images) {
      tex.premultiplyAlpha = false;
      tex.colorSpace = T.NoColorSpace;
      tex.minFilter = tex.magFilter = T.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
    }
    [viewUniforms.uViews.value, viewUniforms.uViewDepths.value] = images;
    viewUniforms.uViewGrid.value.set(VIEW_COLUMNS, viewRows(views));
    return views;
  } catch {
    return null; // the panes go on mirroring the sky and the mountains
  }
}

/** Tint of a pane that must have its net curtain drawn across it, whatever the draw. */
export const NET_PANE = new T.Color().setRGB(0.04, 0.045, 0.155);
/** The shade of the walls has darkened the tint by then: only its hue tells. */
const isNet = (r, g, b) => Math.abs(g / r - NET_PANE.g / NET_PANE.r) < 0.04 && Math.abs(b / r - NET_PANE.b / NET_PANE.r) < 0.12;
const SEEDS = 32, LEVELS = SEEDS * 4, NETS = [11, 12, 14]; // draws of a closed curtain, in openwork on the low windows
/** GLSL: draw of the window (`gR`, 0 to 1) and part of this pane in it (`gPart`: 0 alone, 1 left leaf, 2 right leaf, 3 between two others); -1 without them. */
export const paneDrawGLSL = `float gCode=floor((vView.w<0.?fract(-vView.w):vView.w-1.)*${(LEVELS / 0.45).toFixed(3)});gPart=floor(gCode/${SEEDS}.);if(gCode>=0.&&vView.w!=1.)gR=(mod(gCode,${SEEDS}.)+.5)/${SEEDS}.;else gPart=0.;`;

/** The leaves of one window share one draw, so that its curtains go together: for each vertex, what `paneDrawGLSL` reads, 0 where there is none. */
function drawCurtains({ position, normal, uv, color }, index) {
  const p = position.array, n = normal.array, t = uv.array, drawn = new Float32Array(position.count), leaves = [];
  for (let i = 0; i + 5 < index.length; i += 6) {
    const corners = [...new Set(index.subarray(i, i + 6))];
    if (corners.length !== 4) continue;
    const [o, a, b] = [[0, 0], [1, 0], [0, 1]].map(([u, v]) => corners.find((c) => Math.abs(t[c * 2] - u) < 0.01 && Math.abs(t[c * 2 + 1] - v) < 0.01));
    if (o === undefined || a === undefined || b === undefined || Math.abs(n[o * 3 + 1]) > 0.3) continue;
    const at = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], O = at(o), A = at(a), B = at(b), along = A.map((v, k) => v - O[k]), wide = Math.hypot(...along);
    if (wide < 0.2 || Math.hypot(...B.map((v, k) => v - O[k])) < 0.3) continue;
    const way = along.map((v) => v / wide), net = color && isNet(color.getComponent(o, 0), color.getComponent(o, 1), color.getComponent(o, 2));
    leaves.push({ corners, way, wide, net, from: way.reduce((s, v, k) => s + v * O[k], 0), off: O[0] * n[o * 3] + O[2] * n[o * 3 + 2], foot: Math.min(O[1], B[1]), x: O[0], z: O[2] });
  }
  leaves.sort((a, b) => a.way[0] - b.way[0] || a.from - b.from);
  const taken = new Set();
  leaves.forEach((first, i) => {
    if (taken.has(first)) return;
    const row = [first];
    for (let k = i + 1; k < leaves.length && leaves[k].way[0] - first.way[0] < 0.002; k++) {
      const leaf = leaves[k], last = row.at(-1);
      if (taken.has(leaf) || leaf.way[2] * first.way[2] < -0.5 || Math.abs(leaf.foot - last.foot) > 0.03 || Math.abs(leaf.off - last.off) > 0.06) continue;
      const gap = leaf.from - last.from - last.wide;
      if (gap > -0.1 && gap < 0.22 && Math.abs(leaf.wide - last.wide) < 0.1) { row.push(leaf); taken.add(leaf); }
    }
    const chance = Math.sin(Math.round(first.x * 4) * 12.9898 + Math.round(first.foot * 4) * 78.233 + Math.round(first.z * 4) * 37.719) * 43758.5453, seed = first.net ? NETS[i % NETS.length] : Math.floor((chance - Math.floor(chance)) * SEEDS);
    row.forEach(({ corners }, k) => {
      const part = row.length === 1 ? 0 : k === 0 ? 1 : k === row.length - 1 ? 2 : 3;
      for (const v of corners) drawn[v] = ((part * SEEDS + seed + 0.5) / LEVELS) * 0.45;
    });
  });
  return drawn;
}

/** Gives each face of the panes the view taken in front of it: offset from its centre, and -1 - its place in the image. */
export function assignPaneViews(entries, views) {
  if (!views) return 0;
  let count = 0;
  const code = viewCells(views).map(({ wide, cell }) => -1 - cell - (wide ? WIDE_CODE : 0));
  for (const { key, geometry } of entries) {
    if (!MIRRORS.includes(key)) continue;
    const p = geometry.attributes.position.array, n = geometry.attributes.normal.array, ix = geometry.index.array;
    const mark = new Float32Array((p.length / 3) * 4).fill(1), chosen = new Int32Array(p.length / 3).fill(-2);
    const drawn = key === "basin" ? new Float32Array(chosen.length) : drawCurtains(geometry.attributes, ix);
    drawn.forEach((f, v) => (mark[v * 4 + 3] += f));
    for (let i = 0; i < ix.length; i += 3) {
      const corners = [ix[i], ix[i + 1], ix[i + 2]];
      let best = corners.map((v) => chosen[v]).find((v) => v > -2) ?? -2;
      if (best === -2) {
        const [x, y, z] = [0, 1, 2].map((k) => (p[corners[0] * 3 + k] + p[corners[1] * 3 + k] + p[corners[2] * 3 + k]) / 3), o = corners[0] * 3;
        let near = REACH;
        best = -1;
        for (let k = 0; k < views.length; k++) {
          const [a, b, c, nx, ny, nz] = views[k];
          if (Math.abs(x - a) > near || Math.abs(z - c) > near || (ny > 0.7) !== (key === "basin")) continue;
          // The water that falls into a basin goes with it.
          if (ny < 0.7 && (n[o] * nx + n[o + 1] * ny + n[o + 2] * nz < 0.985 || Math.abs((x - a) * nx + (y - b) * ny + (z - c) * nz) > OFF_PLANE)) continue;
          const d = Math.hypot(x - a, y - b, z - c);
          if (d < near) [near, best] = [d, k];
        }
        if (best >= 0) count++;
      }
      for (const v of corners) {
        if (chosen[v] > -2) continue;
        chosen[v] = best;
        if (best >= 0) mark.set([p[v * 3] - views[best][0], p[v * 3 + 1] - views[best][1], p[v * 3 + 2] - views[best][2], code[best] - drawn[v]], v * 4);
      }
    }
    geometry.setAttribute("aView", new T.BufferAttribute(mark, 4));
  }
  return count;
}
