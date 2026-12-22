// Shade of the buildings on themselves, computed offline (scripts/bake_wall_shade.py) and only applied at load:
// how the large walls are divided and one byte per vertex. Two files, for the two sets of materials of the profiles.
//
// The file says what buildings and what ground it was made from. When they no longer match, it is left aside and
// everything is computed on the spot (architectureAO.js), a few seconds longer: never a stale shade.
import { BufferAttribute } from "three";
import { frameOf, normalOf, rebuild, surfaceOf } from "./wallPanels.js";

const VERSION = 1, BLOCK = 8192, GROUND_STEP = 64, TOLERANCE = 0.05, PLACES = 4096, LEVELS = 127, FIELDS = 7;

/** Share of the light, 0 to 1, as stored. */
export const skyByte = (share) => Math.round(Math.min(1, Math.max(0, share)) * LEVELS);

export const shadeFile = (rich) => `assets/data/wall-shade-${rich ? "rich" : "light"}.bin.gz`;

/** Sums over blocks of vertices, of their places and of the ground under them: enough to tell a moved piece. */
function sumsOf(geometry, ground) {
  const pos = geometry.attributes.position.array, count = geometry.attributes.position.count, sums = [];
  for (let from = 0; from < count; from += BLOCK) {
    const to = Math.min(count, from + BLOCK);
    let place = 0, level = 0;
    for (let v = from; v < to; v++) place += (pos[v * 3] + pos[v * 3 + 1] * 1.7 + pos[v * 3 + 2] * 2.3) * (1 + (v & 3));
    for (let v = from; v < to; v += GROUND_STEP) level += ground(pos[v * 3], pos[v * 3 + 2]);
    sums.push(+place.toFixed(3), +level.toFixed(3));
  }
  return sums;
}

export function signatureOf(entries, ground) {
  return entries.map(({ key, geometry }) => ({ key, vertices: geometry.attributes.position.count, indices: geometry.index.array.length, sums: sumsOf(geometry, ground) }));
}

const same = (a, b) => a.length === b.length && a.every((one, i) => {
  const other = b[i];
  return one.key === other.key && one.vertices === other.vertices && one.indices === other.indices && one.sums.length === other.sums.length &&
    one.sums.every((sum, k) => Math.abs(sum - other.sums[k]) < TOLERANCE);
});

/** Numbers as steps from the one `stride` before, low bytes together and high bytes together: far smaller once packed. */
function toPlanes(values, stride, size) {
  const count = values.length, bytes = new Uint8Array(count * size);
  for (let i = 0; i < count; i++) {
    const step = stride ? values[i] - (i < stride ? 0 : values[i - stride]) : values[i];
    for (let k = 0; k < size; k++) bytes[k * count + i] = step >> (8 * k);
  }
  return bytes;
}

function fromPlanes(bytes, stride, size) {
  const count = bytes.length / size, values = new Int32Array(count), unused = 32 - 8 * size;
  for (let i = 0; i < count; i++) {
    let step = 0;
    for (let k = 0; k < size; k++) step |= bytes[k * count + i] << (8 * k);
    values[i] = ((step << unused) >> unused) + (stride && i >= stride ? values[i - stride] : 0);
  }
  return values;
}

/** Keeps the share of the sky light beside the colour of each vertex: the materials apply it to that light alone. */
export function setSky(geometry, shade) {
  const { color } = geometry.attributes, from = color.array, array = new Float32Array(shade.length * 4);
  for (let v = 0; v < shade.length; v++) {
    array[v * 4] = from[v * 3];
    array[v * 4 + 1] = from[v * 3 + 1];
    array[v * 4 + 2] = from[v * 3 + 2];
    array[v * 4 + 3] = shade[v] / LEVELS;
  }
  geometry.setAttribute("color", new BufferAttribute(array, 4));
}

/** File content for a signature, the divided walls of each entry (`rebuild` edits) and the shade of its vertices. */
export function packShade(signature, editsOf, shadeOf, options = {}) {
  const walls = [], points = [], triangles = [], shades = [];
  const entries = signature.map((entry, i) => {
    const edits = editsOf[i] ?? [], shade = shadeOf[i];
    for (const { wall, points: places, triangles: ids } of edits) {
      walls.push(wall.first, wall.count, wall.corners[0] / 3, (wall.corners[1] - wall.corners[0]) / 3, (wall.corners[2] - wall.corners[0]) / 3, places.length, ids.length);
      for (const [x, y] of places) points.push(Math.round(x * PLACES), Math.round(y * PLACES));
      for (const id of ids) triangles.push(id);
    }
    if (shade) shades.push(shade);
    return { ...entry, edits: edits.length, shade: shade?.length ?? 0 };
  });
  const head = new TextEncoder().encode(JSON.stringify({ version: VERSION, ...options, entries, walls: walls.length, points: points.length, triangles: triangles.length }));
  const parts = [toPlanes(walls, FIELDS, 4), toPlanes(points, 0, 4), toPlanes(triangles, 1, 2), ...shades];
  const file = new Uint8Array(4 + head.length + parts.reduce((sum, part) => sum + part.length, 0));
  new DataView(file.buffer).setUint32(0, head.length, true);
  file.set(head, 4);
  let at = 4 + head.length;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
}

/** Applies a stored shade to the geometries; false, and nothing touched, when it was made from something else. */
export function applyShade(buffer, entries, ground) {
  if (!buffer) return false;
  const length = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
  if (head.version !== VERSION || !same(head.entries, signatureOf(entries, ground))) return false;
  let at = 4 + length;
  const take = (count) => new Uint8Array(buffer, (at += count) - count, count);
  const walls = fromPlanes(take(head.walls * 4), FIELDS, 4), points = fromPlanes(take(head.points * 4), 0, 4), triangles = fromPlanes(take(head.triangles * 2), 1, 2);
  let w = 0, p = 0, t = 0;
  head.entries.forEach((entry, i) => {
    const { geometry } = entries[i], pos = geometry.attributes.position.array, edits = [];
    for (let k = 0; k < entry.edits; k++, w += FIELDS) {
      const corners = [walls[w + 2] * 3, (walls[w + 2] + walls[w + 3]) * 3, (walls[w + 2] + walls[w + 4]) * 3], wall = { geometry, first: walls[w], count: walls[w + 1], corners, n: normalOf(pos, ...corners) };
      const { outline } = frameOf(wall);
      // The corners of the wall itself keep their exact place: the next wall starts there.
      const places = Array.from({ length: walls[w + 5] }, (_, j) => {
        const x = points[p + 2 * j] / PLACES, y = points[p + 2 * j + 1] / PLACES;
        return outline.find((corner) => Math.abs(corner[0] - x) < 1 / PLACES && Math.abs(corner[1] - y) < 1 / PLACES) ?? [x, y];
      });
      edits.push({ wall, surface: surfaceOf(wall, outline), points: places, triangles: triangles.subarray(t, t + walls[w + 6]) });
      p += 2 * places.length;
      t += walls[w + 6];
    }
    if (edits.length) rebuild(geometry, edits);
    if (!entry.shade) return;
    const shade = take(entry.shade), color = geometry.attributes.color.array;
    if (head.sky) {
      setSky(geometry, shade);
      return;
    }
    for (let v = 0; v < shade.length; v++) {
      if (shade[v] === LEVELS) continue;
      const share = shade[v] / LEVELS;
      color[v * 3] *= share;
      color[v * 3 + 1] *= share;
      color[v * 3 + 2] *= share;
    }
  });
  return true;
}
