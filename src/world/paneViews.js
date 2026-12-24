// What the window panes and the basins of the village mirror: small views taken in front of them once and for all
// (src/bake/recordViews.js, scripts/bake_pane_views.py), side by side in one texture. Red, green, blue: the light
// received; alpha: how far it comes from, so that the image slides over the pane as one walks past.
import * as T from "three";
import { assetUrl, fetchJson } from "./grids.js";
import { loadImage } from "./fetchBinary.js";

export const VIEW_TILE = [128, 64];
export const VIEW_COLUMNS = 22;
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

export const viewUniforms = { uViews: { value: null }, uViewGrid: { value: new T.Vector2(1, 1) } };
export const viewVertex = "attribute vec4 aView;varying vec4 vView;\n";
export const viewTransform = "vView=aView;";

const glsl = (pair) => `vec2(${pair.map((v) => v.toFixed(3)).join()})`;
/** `viewSeen(R, N)`: light and closeness seen from this point of the pane in the direction R. */
export const viewGLSL = `
uniform sampler2D uViews;uniform vec2 uViewGrid;varying vec4 vView;
const vec2 vTile=vec2(${VIEW_TILE.map((v) => v.toFixed(1)).join()});
vec4 viewAt(vec3 L,bool level){
  float i=floor(-vView.w-.5);bool wide=i>${WIDE_CODE - 1}.5;
  vec2 grid=uViewGrid,low=${glsl(viewRange(false, false)[0])},high=${glsl(viewRange(false, false)[1])},texel=.5/vTile;
  if(wide){i-=${WIDE_CODE}.;grid*=.5;texel*=.5;low=${glsl(viewRange(false, true)[0])};high=${glsl(viewRange(false, true)[1])};}
  if(level){low=${glsl(viewRange(true)[0])};high=${glsl(viewRange(true)[1])};}
  vec2 q=clamp((L.xy-low)/(high-low),texel,1.-texel);
  return texture2D(uViews,(vec2(mod(i,grid.x),floor(i/grid.x))+q)/grid);
}
vec4 viewSeen(vec3 R,vec3 N){
  bool level=N.y>.7;
  vec3 X=level?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x)),Y=level?vec3(0.,0.,-1.):cross(N,X);
  // Where the ray meets what the view shows at that distance, seen again from the centre of the view.
  float a=viewAt(vec3(dot(R,X),dot(R,Y),0.),level).a,s=clamp((a-.25)/.75,0.,.995),d=6.*s/(1.-s);
  float along=dot(vView.xyz,R);
  vec3 to=normalize(vView.xyz+R*(sqrt(max(along*along-dot(vView.xyz,vView.xyz)+d*d,0.))-along));
  vec4 seen=viewAt(vec3(dot(to,X),dot(to,Y),0.),level);
  vec3 c=seen.rgb*seen.rgb;
  return vec4(c/max(1.-c,vec3(.08)),seen.a);
}`;

export async function loadPaneViews() {
  try {
    const [views, image] = await Promise.all([fetchJson(assetUrl("assets/data/pane-views.json")), loadImage(assetUrl("assets/textures/pane_views.webp"))]);
    const tex = new T.Texture(image);
    tex.flipY = false;
    tex.premultiplyAlpha = false;
    tex.colorSpace = T.NoColorSpace;
    tex.minFilter = tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    viewUniforms.uViews.value = tex;
    viewUniforms.uViewGrid.value.set(VIEW_COLUMNS, viewRows(views));
    return views;
  } catch {
    return null; // the panes go on mirroring the sky and the mountains
  }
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
        if (best >= 0) mark.set([p[v * 3] - views[best][0], p[v * 3 + 1] - views[best][1], p[v * 3 + 2] - views[best][2], code[best]], v * 4);
      }
    }
    geometry.setAttribute("aView", new T.BufferAttribute(mark, 4));
  }
  return count;
}
