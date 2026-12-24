// The finished walls, computed offline (scripts/bake_wall_shade.py) and only applied at load. Between the drawing of
// the houses and the screen, the walls are carried down to the ground, cut under it, at the roofs, behind the panels
// that cover them and round their windows, then shaded and divided where the shade ends. All of it only does four
// things: vertices move, triangles go, vertices appear between three others, and each vertex takes a shade. The file holds
// the outcome of those, not the steps: one pass over the arrays. Two files, for the two sets of materials of the profiles.
//
// The file says what buildings and what ground it was made from. When they no longer match, it is left aside and
// everything is computed on the spot (main.js), some seconds longer: never a stale wall.
import { BufferAttribute } from "three";

export const VERSION = 3, CORRECTION = 0.00001; // metres in one step of a correction
const BLOCK = 8192, GROUND_STEP = 64, TOLERANCE = 0.05, LEVELS = 127;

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

export const signatureOf = (entries, ground) => entries.map(({ key, geometry }) => ({ key, vertices: geometry.attributes.position.count, indices: geometry.index.array.length, sums: sumsOf(geometry, ground) }));

const same = (a, b) => a.length === b.length && a.every((one, i) => {
  const other = b[i];
  return one.key === other.key && one.vertices === other.vertices && one.indices === other.indices && one.sums.length === other.sums.length &&
    one.sums.every((sum, k) => Math.abs(sum - other.sums[k]) < TOLERANCE);
});

/** Numbers written by toPlanes() (bake/recordWalls.js). */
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

/** Tells the record, if there is one, that the next new vertex of a geometry lies between a, b and c. */
export function noteVertex(geometry, a, b, c, weights) {
  geometry.record?.parents.push(a, b, c, weights[1], weights[2]);
}

/** Finishes the walls from the stored file; false, and nothing touched, when it was made from something else. */
export function applyShade(buffer, entries, ground) {
  if (!buffer) return false;
  const length = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
  if (head.version !== VERSION || !same(head.entries, signatureOf(entries, ground))) return false;
  let at = 4 + length;
  const total = (name) => head.entries.reduce((sum, entry) => sum + entry[name], 0);
  const take = (count) => new Uint8Array(buffer, (at += count) - count, count), read = (name, stride) => fromPlanes(take(total(name) * 4), stride, 4);
  const moved = read("moved", 0), moves = new Float32Array(read("moves", 0).buffer), gone = read("gone", 0), from = read("from", 4), weights = new Float32Array(read("weights", 0).buffer), corrected = read("corrected", 0), corrections = read("corrections", 0), triangles = read("triangles", 1);
  let m = 0, g = 0, f = 0, w = 0, d = 0, t = 0;
  head.entries.forEach((entry, i) => {
    const { geometry } = entries[i], { vertices: count, made } = entry, shade = entry.shade ? take(entry.shade) : null;
    const { position, uv, color } = geometry.attributes;
    for (let k = 0, v = 0; k < entry.moved; k++, m++) {
      v += moved[m];
      position.array[v * 3 + 1] += moves[m * 3];
      uv.array[v * 2] += moves[m * 3 + 1];
      uv.array[v * 2 + 1] += moves[m * 3 + 2];
    }
    const size = head.sky && shade ? 4 : 3, tints = made || size === 4 ? new Float32Array((count + made) * size) : color.array;
    if (size === 4) for (let v = 0; v < count; v++) for (let k = 0; k < 3; k++) tints[v * 4 + k] = color.array[v * 3 + k];
    else if (made) tints.set(color.array);
    if (made) {
      const plain = [position, uv, geometry.attributes.normal].map((attribute) => {
        const array = new Float32Array((count + made) * attribute.itemSize);
        array.set(attribute.array);
        attribute.array = array;
        attribute.count = count + made;
        return [array, attribute.itemSize, attribute.itemSize];
      });
      plain.push([tints, size, 3]);
      const last = f + entry.from, stop = d + entry.corrected;
      let next = count + (d < stop ? corrected[d] : made);
      for (let v = count; f < last; f += 4) {
        const a = from[f], b = a + from[f + 1], c = a + from[f + 2];
        for (const end = v + from[f + 3]; v < end; v++) {
          const q = weights[w++], r = weights[w++], p = 1 - q - r;
          for (const [array, step, used] of plain) for (let k = 0; k < used; k++) array[v * step + k] = p * array[a * step + k] + q * array[b * step + k] + r * array[c * step + k];
          if (v !== next) continue;
          for (let k = 0; k < 3; k++) position.array[v * 3 + k] += corrections[d * 3 + k] * CORRECTION;
          next += ++d < stop ? corrected[d] : made;
        }
      }
    }
    if (entry.gone || entry.triangles) {
      const old = geometry.index.array, index = new Uint32Array(old.length + entry.triangles);
      let kept = 0, done = 0;
      const keep = (to) => {
        index.set(old.subarray(done, to), kept);
        kept += Math.max(0, to - done);
      };
      for (let k = 0; k < entry.gone; k += 2, g += 2) {
        const start = done + gone[g] * 3;
        keep(start);
        done = start + gone[g + 1] * 3;
      }
      keep(old.length);
      for (let k = 0; k < entry.triangles; k++) index[kept++] = count + triangles[t++];
      geometry.index.array = index.slice(0, kept);
      geometry.index.count = kept;
    }
    if (!shade) color.array = tints;
    else if (size === 4) {
      for (let v = 0; v < shade.length; v++) tints[v * 4 + 3] = shade[v] / LEVELS;
      geometry.setAttribute("color", new BufferAttribute(tints, 4));
      return;
    } else {
      for (let v = 0; v < shade.length; v++) if (shade[v] !== LEVELS) for (let k = 0; k < 3; k++) tints[v * 3 + k] *= shade[v] / LEVELS;
      color.array = tints;
    }
    color.count = count + made;
  });
  return true;
}
