// Rays from the buildings to the sky, on the graphics card with WebGPU (skyTrace.wgsl). Only for
// scripts/bake_wall_shade.py: visitors get the stored result (buildings/shadeStore.js).
import source from "./skyTrace.wgsl?raw";

const LEAF = 4, BINS = 24;
const BATCH = 65536, RAYS_AT_ONCE = 6e6; // short enough for the watchdog of the driver
const { STORAGE, UNIFORM, COPY_SRC, COPY_DST, MAP_READ } = globalThis.GPUBufferUsage ?? {};

/**
 * Tree of boxes over triangles (three corners each): a node is followed by its first half and points to the second.
 * Each cut leaves the smallest boxes for the most triangles, so that rays meet few of them.
 */
export function buildTree(corners) {
  const count = corners.length / 9, order = new Uint32Array(count), middles = new Float32Array(count * 3), bounds = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    order[i] = i;
    for (let k = 0; k < 3; k++) {
      const a = corners[i * 9 + k], b = corners[i * 9 + 3 + k], c = corners[i * 9 + 6 + k];
      middles[i * 3 + k] = (a + b + c) / 3;
      bounds[i * 6 + k] = Math.min(a, b, c);
      bounds[i * 6 + 3 + k] = Math.max(a, b, c);
    }
  }
  const boxes = new Float32Array(Math.max(1, count * 2) * 6), links = new Int32Array(Math.max(1, count * 2) * 2);
  const bins = new Float32Array(BINS * 6), counts = new Uint32Array(BINS), before = new Float64Array(BINS), box = new Float32Array(6), low = new Float32Array(3), size = new Float32Array(3);
  let nodes = 0;
  const clear = (list) => {
    for (let i = 0; i < list.length; i++) list[i] = i % 6 < 3 ? Infinity : -Infinity;
  };
  const grow = (list, at, from, source) => {
    for (let k = 0; k < 3; k++) {
      if (source[from + k] < list[at + k]) list[at + k] = source[from + k];
      if (source[from + 3 + k] > list[at + 3 + k]) list[at + 3 + k] = source[from + 3 + k];
    }
  };
  /** Half the surface of `box`, times the number of triangles in it. */
  const cost = (inside) => {
    const x = box[3] - box[0], y = box[4] - box[1], z = box[5] - box[2];
    return inside ? inside * (x * y + y * z + z * x) : Infinity;
  };
  const binOf = (t, k, scale) => Math.min(BINS - 1, Math.floor((middles[t * 3 + k] - low[k]) * scale));
  const divide = (from, to) => {
    let best = Infinity, axis = 0, cut = 0;
    for (let k = 0; k < 3; k++) {
      if (size[k] < 1e-4) continue;
      const scale = BINS / size[k];
      clear(bins);
      counts.fill(0);
      for (let i = from; i < to; i++) {
        const t = order[i], bin = binOf(t, k, scale);
        counts[bin]++;
        grow(bins, bin * 6, t * 6, bounds);
      }
      clear(box);
      for (let bin = 0, inside = 0; bin < BINS; bin++) {
        grow(box, 0, bin * 6, bins);
        before[bin] = cost((inside += counts[bin]));
      }
      clear(box);
      for (let bin = BINS - 1, inside = 0; bin > 0; bin--) {
        grow(box, 0, bin * 6, bins);
        const both = before[bin - 1] + cost((inside += counts[bin]));
        if (both < best) [best, axis, cut] = [both, k, bin];
      }
    }
    if (best === Infinity) return (from + to) >> 1; // all at one place
    let half = from;
    for (let i = from, scale = BINS / size[axis]; i < to; i++) {
      const t = order[i];
      if (binOf(t, axis, scale) >= cut) continue;
      order[i] = order[half];
      order[half++] = t;
    }
    return half;
  };
  const add = (from, to) => {
    const node = nodes++, at = node * 6;
    let [lx, ly, lz, hx, hy, hz] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 6; k++) boxes[at + k] = k < 3 ? Infinity : -Infinity;
    for (let i = from; i < to; i++) {
      const t = order[i], x = middles[t * 3], y = middles[t * 3 + 1], z = middles[t * 3 + 2];
      grow(boxes, at, t * 6, bounds);
      if (x < lx) lx = x;
      if (x > hx) hx = x;
      if (y < ly) ly = y;
      if (y > hy) hy = y;
      if (z < lz) lz = z;
      if (z > hz) hz = z;
    }
    for (let k = 0; k < 6; k++) boxes[at + k] += k < 3 ? -1e-4 : 1e-4;
    links[node * 2] = from;
    links[node * 2 + 1] = to - from;
    low.set([lx, ly, lz]);
    size.set([hx - lx, hy - ly, hz - lz]);
    if (to - from <= LEAF || Math.max(size[0], size[1], size[2]) < 1e-5) return;
    const half = divide(from, to);
    links[node * 2 + 1] = 0;
    add(from, half);
    links[node * 2] = nodes;
    add(half, to);
  };
  add(0, count);
  const triangles = new Float32Array(count * 9);
  for (let i = 0; i < count; i++) for (let k = 0, t = order[i] * 9; k < 3; k++) {
    const a = corners[t + k];
    triangles[i * 9 + k] = a;
    triangles[i * 9 + 3 + k] = corners[t + 3 + k] - a;
    triangles[i * 9 + 6 + k] = corners[t + 6 + k] - a;
  }
  return { boxes: boxes.subarray(0, nodes * 6), links: links.subarray(0, nodes * 2), triangles };
}

/** Boxes and links side by side, triangles padded to four numbers a corner. */
function packTree({ boxes, links, triangles }) {
  const count = links.length / 2, nodes = new Float32Array(count * 8), ids = new Uint32Array(nodes.buffer), faces = new Float32Array((triangles.length / 9) * 12);
  for (let n = 0; n < count; n++) {
    for (let k = 0; k < 3; k++) {
      nodes[n * 8 + k] = boxes[n * 6 + k];
      nodes[n * 8 + 4 + k] = boxes[n * 6 + 3 + k];
    }
    ids[n * 8 + 3] = links[n * 2];
    nodes[n * 8 + 7] = links[n * 2 + 1];
  }
  for (let i = 0; i < triangles.length; i++) faces[((i / 3) | 0) * 4 + (i % 3)] = triangles[i];
  return [nodes, faces];
}

const start = source.indexOf("fn WALK("), end = source.indexOf("// END OF WALK");
const walkIn = (name, nodes, triangles) => source.slice(start, end).replace("WALK", name).replaceAll("NODES", nodes).replaceAll("TRIANGLES", triangles);
const code = source.slice(0, start) + walkIn("walk", "nodes", "triangles") + walkIn("walkVeil", "veilNodes", "veilTriangles") + source.slice(end);

const packed = new WeakMap();
/** The buildings serve twice, for themselves and for the ground: one tree. */
function treeOf(corners) {
  if (!packed.has(corners)) packed.set(corners, packTree(buildTree(corners)));
  return packed.get(corners);
}

async function prepare(corners, veil) {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error("The light of the sky is traced with WebGPU, which this browser does not offer.");
  const { maxStorageBufferBindingSize, maxBufferSize } = adapter.limits, device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize, maxBufferSize } });
  device.lost.then((info) => info.reason !== "destroyed" && console.error(`[sky] ${info.message}`));
  const pipeline = await device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code }), entryPoint: "open" } });
  const empty = (size, usage = STORAGE) => device.createBuffer({ size: Math.max(48, size), usage: usage | COPY_DST });
  const filled = (data) => {
    const made = empty(data.byteLength);
    device.queue.writeBuffer(made, 0, data);
    return made;
  };
  const trees = [...treeOf(corners).map(filled), ...(veil ? treeOf(veil).map(filled) : [empty(0), empty(0)])];
  // Two batches in flight: one is traced while the other is read.
  const lanes = [0, 1].map(() => {
    const params = empty(32, UNIFORM), places = empty(BATCH * 24), shares = empty(BATCH * 4, STORAGE | COPY_SRC), back = device.createBuffer({ size: BATCH * 4, usage: MAP_READ | COPY_DST });
    const bound = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [params, ...trees, places, shares].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    return { params, places, shares, back, bound };
  });
  return { device, pipeline, lanes };
}

/**
 * `corners`: what hides the sky; `veil`: what only dims it, to the share `through`. `open(points, reach, rays)` gives
 * the share of the half-sphere left open at each point (place and normal, six numbers).
 */
export function createSkyTracer(corners, { veil = null, through = 1 } = {}) {
  const ready = prepare(corners, veil);
  async function open(points, reach, rays) {
    const { device, pipeline, lanes } = await ready, count = points.length / 6, out = new Float32Array(count), size = Math.min(BATCH, Math.floor(RAYS_AT_ONCE / rays));
    let next = 0;
    await Promise.all(lanes.map(async ({ params, places, shares, back, bound }) => {
      while (next < count) {
        const from = next, part = Math.min(size, count - from), head = new ArrayBuffer(32);
        next += part;
        new Uint32Array(head).set([part, rays, 0, 0, veil ? 1 : 0]);
        new Float32Array(head).set([reach, through], 2);
        device.queue.writeBuffer(params, 0, head);
        device.queue.writeBuffer(places, 0, points, from * 6, part * 6);
        const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass();
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bound);
        pass.dispatchWorkgroups(Math.ceil(part / 64));
        pass.end();
        encoder.copyBufferToBuffer(shares, 0, back, 0, part * 4);
        device.queue.submit([encoder.finish()]);
        await back.mapAsync(globalThis.GPUMapMode.READ, 0, part * 4);
        out.set(new Float32Array(back.getMappedRange(0, part * 4)), from);
        back.unmap();
      }
    }));
    return out;
  }
  return { open, close: () => ready.then(({ device }) => device.destroy()) };
}
