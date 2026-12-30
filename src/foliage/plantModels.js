// The models of the trees and of the flowers, from their files to vertex data ready for the GPU. No three.js here: it runs
// in a worker (workers/plantWorker.js), so that opening some 80 MB of vertices does not hold up the building of the village.

const UNIT = 1.25 / 32767; // positions of the trees: heights of the tree in one step

/**
 * Columns stored one after the other, as the steps from one value to the next (steps() of pack_trees.py and
 * pack_flowers.py): each one starts from zero and wraps round with its type. `stride`: values kept per vertex; Direct3D
 * has no format for three small integers and would convert them again.
 */
export function readSteps(Type, buffer, at, count, size, stride = size) {
  const from = new Type(buffer.slice(at, at + count * size * Type.BYTES_PER_ELEMENT));
  const to = new Type(count * stride);
  for (let c = 0, i = 0; c < size; c++) for (let k = c, last = 0; k < to.length; k += stride) to[k] = last += from[i++];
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
// cover next to nothing of a pixel. Returned as `ends`: for each stored radius (a byte), the indices to draw to keep the wood from it up
// are ends[256 - (radius & 252)].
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
  return ends;
}

// Both files open with a JSON header: offsets and counts of the vertex data of every model and level.
function open(buffer) {
  const length = new DataView(buffer).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))), base: 4 + length };
}

// tree-models*.bin (tools/foliage/model_files.py)
function trees(buffer, levels) {
  const { head, base } = open(buffer);
  const read = (Type, at, count, size) => readSteps(Type, buffer, base + at, count, size);
  return head.species.map((species) => {
    const of = {};
    for (const level of levels) {
      const m = species[level];
      const position = read(Int16Array, m.position, m.vertices, 3);
      const color = read(Uint8Array, m.color, m.vertices, m.wide ? 4 : 3);
      const index = read(m.wide ? Uint32Array : Uint16Array, m.index, m.indices, 1);
      const attributes = { position: [position, 3], uv: [read(Uint16Array, m.uv, m.vertices, 2), 2], color: [color, m.wide ? 4 : 3] };
      attributes.normal = [m.wide ? surfaceNormals(position, index, color, species.round) : read(Int8Array, m.normal, m.vertices, 3), 3];
      let wood = null;
      if (m.wide) {
        const radius = read(Uint8Array, m.wood, m.vertices, 1);
        attributes.treeWood = [radius, 1];
        wood = sortWood(index, color, radius);
      }
      of[level] = { attributes, index, wood };
    }
    return { traits: { unit: head.scale }, levels: of };
  });
}

// flower-models*.bin (tools/foliage/pack_flowers.py)
function flowers(buffer, levels) {
  const { head, base } = open(buffer);
  return head.models.map((traits) => {
    const of = {};
    for (const level of levels) {
      const m = traits[level];
      const read = (name, Type, size, stride = size) => [readSteps(Type, buffer, base + m[name], m.vertices, size, stride), stride];
      of[level] = {
        attributes: {
          position: read("position", Int16Array, 3, 4),
          normal: read("normal", Int8Array, 3, 4),
          uv: read("uv", Uint16Array, 2),
          light: read("light", Uint8Array, 4),
          trait: read("trait", Uint8Array, 4),
        },
        index: readSteps(Uint16Array, buffer, base + m.index, m.indices, 1),
        wood: null,
      };
    }
    return { traits, levels: of };
  });
}

export const readPlantModels = (kind, buffer, levels) => (kind === "trees" ? trees : flowers)(buffer, levels);

/** The arrays of the models, to hand over without a copy. */
export const plantBuffers = (models) =>
  models.flatMap(({ levels }) =>
    Object.values(levels).flatMap(({ attributes, index, wood }) => [index, ...(wood ? [wood] : []), ...Object.values(attributes).map(([array]) => array)].map((array) => array.buffer))
  );
