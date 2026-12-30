// Every sign, plate and notice of the village: boards cut in one sheet painted offline (scripts/build_signs.py), one mesh.
import * as T from "three";
import { loadBitmap } from "../core/textureArray.js";
import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import plan from "./signSheet.json" with { type: "json" };

// Boards that are not rectangles, on a square from -1 to 1.
const disc = Array.from({ length: 28 }, (_v, k) => [0.985 * Math.cos((k * Math.PI) / 14), 0.985 * Math.sin((k * Math.PI) / 14)]);
const OUTLINES = { arrowHamlets: [[-1, 0], [-0.652, -1], [1, -1], [1, 1], [-0.652, 1]], yodineArrow: [[-1, 0], [-0.854, -1], [1, -1], [1, 1], [-0.854, 1]], arrowHall: [[-1, -1], [0.895, -1], [1, 0], [0.895, 1], [-1, 1]], boardHamlets: [[-1, -1], [0.77, -1], [1, 0], [0.77, 1], [-1, 1]], chefLieu: [[-0.3077, 0.458], [-1, 0.458], [-1, -1], [1, -1], [1, 0.458], [0.269, 0.458], [0.269, 1], [-0.3077, 1]], noParking: disc, fadedNoParking: disc, noEntry: disc, noEntryRoad: disc, roofForbidden: disc, recyclingDisc: disc, villardPlate: disc, auFour: [[-1, -0.55], [-0.72, -0.86], [0.1, -0.93], [0.9, -0.72], [0.97, 0.2], [0.84, 0.93], [0.2, 0.8], [-0.5, 0.95], [-0.93, 0.7]], children: [[-0.88, -0.93], [0.88, -0.93], [0.93, -0.84], [0.04, 0.9], [-0.04, 0.9], [-0.93, -0.84]] };

let sheet = null, parts = { position: [], normal: [], uv: [] };

/** The painted sheet, `width` pixels wide at most. */
export async function loadSignSheet(width) {
  const bitmap = await loadBitmap("assets/textures/signs.webp", width < plan.size[0] ? { resizeWidth: width, resizeQuality: "high" } : {});
  sheet = new T.Texture(bitmap);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.flipY = false;
  sheet.needsUpdate = true;
}

function quad(points, normal, spots) {
  for (const k of [0, 1, 2, 0, 2, 3]) {
    parts.position.push(...points[k]);
    parts.normal.push(...normal);
    parts.uv.push(spots[k][0] / plan.size[0], spots[k][1] / plan.size[1]);
  }
}

/** Board drawn between four corners: lower left, lower right, upper right and upper left of the reader. */
export function signFace(name, corners) {
  const [x, y, w, h] = plan.boards[name], [a, b, , d] = corners.map((p) => new T.Vector3(...p));
  const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize().toArray();
  quad(corners, normal, [[x, y + h], [x + w, y + h], [x + w, y], [x, y]]);
}

/**
 * Board on an edge: `u` along it, `y` the level of its centre, `depth` its painted face, `thick` its body behind that face.
 * The text always reads from the side the edge looks at. `scale`: size against the painted one. `rear`: colour of the other side
 * of a board that stands clear of any wall, cut to its shape.
 */
export function signBoard(name, e, u, y, depth, { thick = 0, scale = 1, rear = null } = {}) {
  const [x0, y0, , , wide, high] = plan.boards[name], [nx, nz] = e.normal, side = Math.sign(nz * e.along[0] - nx * e.along[1]) || 1;
  const reach = (wide * scale) / 2, rise = (high * scale) / 2;
  const at = (s, t, d) => e.at(u + side * s * reach, y + t * rise, d), back = depth - thick;
  signFace(name, [at(-1, -1, depth), at(1, -1, depth), at(1, 1, depth), at(-1, 1, depth)]);
  if (rear !== null) {
    const cut = OUTLINES[name] ?? [[-1, -1], [1, -1], [1, 1], [-1, 1]], { batches } = getBuildingContext(), behind = back - 0.002;
    for (let k = 1; k < cut.length - 1; k++) batches.paint.tri(...[cut[0], cut[k + 1], cut[k]].map(([s, t]) => at(s, t, behind)), color(rear), [[0, 0], [1, 0], [1, 1]]);
  }
  if (!thick) return;
  // The four edges take the tint of the corner of the board.
  const spot = [x0 + 2, y0 + 2], blank = [spot, spot, spot, spot], right = [nz, 0, -nx], left = [-nz, 0, nx];
  quad([at(-1, 1, depth), at(1, 1, depth), at(1, 1, back), at(-1, 1, back)], [0, 1, 0], blank);
  quad([at(-1, -1, back), at(1, -1, back), at(1, -1, depth), at(-1, -1, depth)], [0, -1, 0], blank);
  quad([at(1, -1, depth), at(1, -1, back), at(1, 1, back), at(1, 1, depth)], right, blank);
  quad([at(-1, -1, back), at(-1, -1, depth), at(-1, 1, depth), at(-1, 1, back)], left, blank);
}

/** Sheet number `kind` pinned on a board, `wide` metres wide (A4: 0.21), a few millimetres off its wood. */
export function pinned(kind, e, u, y, depth, wide = 0.21) {
  signBoard(`paper${kind % 5}`, e, u, y, depth + 0.004, { scale: wide / 0.21 });
}

/** One mesh for all the boards laid so far. */
export function commitSigns() {
  const { architecture, anisotropy, physical } = getBuildingContext(), geometry = new T.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) geometry.setAttribute(name, new T.Float32BufferAttribute(parts[name], size));
  parts = { position: [], normal: [], uv: [] };
  sheet.anisotropy = anisotropy(8);
  const mesh = new T.Mesh(geometry, physical({ map: sheet, roughness: 0.6, alphaTest: 0.5 }));
  mesh.name = "signs";
  mesh.castShadow = mesh.receiveShadow = true;
  architecture.add(mesh);
}
