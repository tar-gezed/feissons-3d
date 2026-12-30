// Writes down what happens to the walls between their drawing and the screen, for the file that
// buildings/shadeStore.js applies. Only for scripts/bake_wall_shade.py and the tests: visitors never load it.
import { CORRECTION, signatureOf, skyByte, VERSION } from "../buildings/shadeStore.js";

// Metres. Two pieces of a wall meet along a line, and the background shows through the thinnest gap. A vertex placed
// from a sliver of a triangle carries the rounding of its corners hundreds of times over (up to 13 mm): past OFF, about
// what the format of the positions itself can tell apart, a vertex takes a correction.
const FINE = 0.00003, OFF = 0.00004;

/** Numbers as steps from the one `stride` before, low bytes together and high bytes together: far smaller once packed. */
function toPlanes(values, stride, size) {
  const count = values.length, bytes = new Uint8Array(count * size);
  for (let i = 0; i < count; i++) {
    const step = stride ? values[i] - (i < stride ? 0 : values[i - stride]) : values[i];
    for (let k = 0; k < size; k++) bytes[k * count + i] = step >> (8 * k);
  }
  return bytes;
}

/**
 * Follows the walls from now on: call it on the geometries as drawn, then pack() once they are finished. `sky`: the shade
 * is beside the colours (setSky), otherwise in an attribute `share` that the bake leaves (architectureAO.js).
 */
export function recordWalls(entries, ground) {
  const signature = signatureOf(entries, ground);
  for (const { geometry } of entries) {
    const { position, uv } = geometry.attributes;
    geometry.record = { index: geometry.index.array, position: position.array.slice(), uv: uv.array.slice(), count: position.count, parents: [] };
  }
  return { pack: (sky) => pack(signature, entries, sky) };
}

/** Round step of the weights between three corners, a power of two worth FINE metres: fewer bits to store. */
function stepOf(p, a, b, c) {
  const size = Math.max(Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), Math.hypot(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]));
  return 2 ** Math.floor(Math.log2(FINE / Math.max(size, FINE)));
}

function pack(signature, entries, sky) {
  const lists = { moved: [], moves: [], gone: [], from: [], weights: [], corrected: [], corrections: [], triangles: [] }, shades = [];
  const described = entries.map(({ geometry }, e) => {
    const { index: raw, position, uv, count, parents } = geometry.record, ix = geometry.index.array, now = geometry.attributes.position.array, tex = geometry.attributes.uv.array;
    delete geometry.record;
    const before = Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, list.length]));
    let last = 0;
    for (let v = 0; v < count; v++) {
      const by = [now[v * 3 + 1] - position[v * 3 + 1], tex[v * 2] - uv[v * 2], tex[v * 2 + 1] - uv[v * 2 + 1]];
      if (!by.some(Boolean)) continue;
      lists.moved.push(v - last);
      lists.moves.push(...by);
      last = v;
    }
    // The triangles that are left come first, in their order; the new ones follow.
    let read = 0, start = 0, open = false;
    last = 0;
    const close = (t) => {
      lists.gone.push(start - last, t - start);
      last = t;
    };
    for (let t = 0; t < raw.length; t += 3) {
      const kept = ix[read] === raw[t] && ix[read + 1] === raw[t + 1] && ix[read + 2] === raw[t + 2];
      if (kept) read += 3;
      if (kept === open) {
        if (open) close(t / 3);
        else start = t / 3;
        open = !open;
      }
    }
    if (open) close(raw.length / 3);
    // Vertices of triangles that were cut again are left out, unless others lie between them.
    const made = parents.length / 5, used = new Uint8Array(made), place = new Int32Array(made);
    for (let i = read; i < ix.length; i++) {
      if (ix[i] < count) throw new Error(`${signature[e].key}: a new triangle on a corner of the old ones`);
      used[ix[i] - count] = 1;
    }
    for (let v = made - 1; v >= 0; v--) if (used[v]) for (let k = 0; k < 3; k++) if (parents[v * 5 + k] >= count) used[parents[v * 5 + k] - count] = 1;
    const order = [];
    for (let v = 0; v < count; v++) order.push(v);
    const here = (v) => (v < count ? v : count + place[v - count]);
    const rebuilt = new Float32Array(now.length);
    rebuilt.set(now.subarray(0, count * 3));
    let group = null, corrected = 0;
    for (let v = 0, n = 0; v < made; v++) {
      if (!used[v]) continue;
      place[v] = n++;
      order.push(count + v);
      const [a, b, c, j, k] = parents.slice(v * 5, v * 5 + 5), corners = [here(a), here(b), here(c)];
      const step = stepOf(now, a * 3, b * 3, c * 3);
      if (group && corners.every((q, i) => q === group[i])) lists.from[lists.from.length - 1]++;
      else lists.from.push(corners[0], corners[1] - corners[0], corners[2] - corners[0], 1);
      group = corners;
      const q = Math.fround(Math.round(j / step) * step), r = Math.fround(Math.round(k / step) * step);
      lists.weights.push(q, r);
      // The same sum as at load, to know where this vertex will stand.
      const at = (count + v) * 3;
      for (let i = 0; i < 3; i++) rebuilt[at + i] = (1 - q - r) * rebuilt[a * 3 + i] + q * rebuilt[b * 3 + i] + r * rebuilt[c * 3 + i];
      const lack = [0, 1, 2].map((i) => Math.round((now[at + i] - rebuilt[at + i]) / CORRECTION));
      if (lack.some((steps) => Math.abs(steps) * CORRECTION > OFF)) {
        lists.corrected.push(place[v] - corrected);
        lists.corrections.push(...lack);
        corrected = place[v];
        for (let i = 0; i < 3; i++) rebuilt[at + i] += lack[i] * CORRECTION;
      }
    }
    for (let i = read; i < ix.length; i++) lists.triangles.push(place[ix[i] - count]);
    const { share, color } = geometry.attributes, shade = sky ? color.itemSize === 4 && ((v) => color.array[v * 4 + 3]) : share && ((v) => share.array[v]);
    if (share) geometry.deleteAttribute("share");
    if (shade) {
      // A corner that no triangle uses any more repeats the one before.
      const seen = new Uint8Array(now.length / 3);
      for (const v of ix) seen[v] = 1;
      let byte = 0;
      shades.push(Uint8Array.from(order, (v) => (byte = seen[v] ? skyByte(shade(v)) : byte)));
    }
    return { ...signature[e], ...Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, list.length - before[name]])), made: order.length - count, shade: shade ? order.length : 0 };
  });
  const head = new TextEncoder().encode(JSON.stringify({ version: VERSION, sky, entries: described }));
  const parts = [toPlanes(lists.moved, 0, 4), planesOf(new Float32Array(lists.moves)), toPlanes(lists.gone, 0, 4), toPlanes(lists.from, 4, 4), planesOf(new Float32Array(lists.weights)), toPlanes(lists.corrected, 0, 4), toPlanes(lists.corrections, 0, 4), toPlanes(lists.triangles, 1, 4), ...shades];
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

const planesOf = (floats) => toPlanes(new Int32Array(floats.buffer), 0, 4);
