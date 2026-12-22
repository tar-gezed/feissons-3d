// Rays from the buildings to the sky, on every core of the machine. Only for scripts/bake_wall_shade.py: visitors get
// the stored result (buildings/shadeStore.js).
const LEAF = 4, CHUNK = 1500, BINS = 24;

/** Tree of boxes over triangles (three corners each): a node is followed by its first half and points to the second. */
export function buildTree(corners) {
  const count = corners.length / 9, order = Uint32Array.from({ length: count }, (_, i) => i), middles = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) middles[i * 3 + k] = (corners[i * 9 + k] + corners[i * 9 + 3 + k] + corners[i * 9 + 6 + k]) / 3;
  const boxes = [], links = [];
  const middle = (from, to, axis) => {
    order.subarray(from, to).sort((a, b) => middles[a * 3 + axis] - middles[b * 3 + axis]);
    return (from + to) >> 1;
  };
  // The cut that leaves the smallest boxes for the most triangles: rays then meet few of them.
  const divide = (from, to, low, size) => {
    let best = Infinity, axis = 0, cut = 0;
    for (let k = 0; k < 3; k++) {
      if (size[k] < 1e-4) continue;
      const counts = new Uint32Array(BINS), bounds = Array.from({ length: BINS }, () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
      for (let i = from; i < to; i++) {
        const t = order[i], bin = Math.min(BINS - 1, Math.floor(((middles[t * 3 + k] - low[k]) / size[k]) * BINS)), b = bounds[bin];
        counts[bin]++;
        for (let c = 0; c < 9; c++) {
          const v = corners[t * 9 + c], at = c % 3;
          if (v < b[at]) b[at] = v;
          if (v > b[at + 3]) b[at + 3] = v;
        }
      }
      const sweep = (bins) => {
        const costs = [], b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        let count = 0;
        for (const bin of bins) {
          count += counts[bin];
          for (let at = 0; at < 3; at++) {
            b[at] = Math.min(b[at], bounds[bin][at]);
            b[at + 3] = Math.max(b[at + 3], bounds[bin][at + 3]);
          }
          const [x, y, z] = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
          costs.push(count ? count * (x * y + y * z + z * x) : Infinity);
        }
        return costs;
      };
      const all = counts.map((_, i) => i), before = sweep(all), after = sweep([...all].reverse()).reverse();
      for (let i = 1; i < BINS; i++) if (before[i - 1] + after[i] < best) [best, axis, cut] = [before[i - 1] + after[i], k, i];
    }
    if (best === Infinity) return null;
    let half = from;
    for (let i = from; i < to; i++) {
      const t = order[i];
      if (Math.min(BINS - 1, Math.floor(((middles[t * 3 + axis] - low[axis]) / size[axis]) * BINS)) >= cut) continue;
      order[i] = order[half];
      order[half++] = t;
    }
    return half > from && half < to ? half : null;
  };
  const add = (from, to) => {
    const node = links.length / 2, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], l = [Infinity, Infinity, Infinity], h = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) {
      const t = order[i] * 9 + k, m = middles[order[i] * 3 + k];
      low[k] = Math.min(low[k], corners[t], corners[t + 3], corners[t + 6]);
      high[k] = Math.max(high[k], corners[t], corners[t + 3], corners[t + 6]);
      l[k] = Math.min(l[k], m);
      h[k] = Math.max(h[k], m);
    }
    boxes.push(...low.map((v) => v - 1e-4), ...high.map((v) => v + 1e-4));
    links.push(from, to - from);
    const size = h.map((v, k) => v - l[k]), axis = size.indexOf(Math.max(...size));
    if (to - from <= LEAF || size[axis] < 1e-5) return;
    const half = divide(from, to, l, size) ?? middle(from, to, axis);
    links[node * 2 + 1] = 0;
    add(from, half);
    links[node * 2] = links.length / 2;
    add(half, to);
  };
  add(0, count);
  const triangles = new Float32Array(count * 9);
  order.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const a = corners[t * 9 + k];
      triangles[i * 9 + k] = a;
      triangles[i * 9 + 3 + k] = corners[t * 9 + 3 + k] - a;
      triangles[i * 9 + 6 + k] = corners[t * 9 + 6 + k] - a;
    }
  });
  return { boxes: new Float32Array(boxes), links: new Int32Array(links), triangles };
}

/**
 * `corners`: what hides the sky; `veil`: what only dims it, to the share `through`. `open(points, reach, rays)` gives
 * the share of the half-sphere left open at each point (place and normal, six numbers).
 */
export function createSkyTracer(corners, { veil = null, through = 1, workers = Math.max(2, navigator.hardwareConcurrency - 3) } = {}) {
  const trees = { solid: buildTree(corners), veil: veil && buildTree(veil), through };
  const team = Array.from({ length: workers }, () => new Worker(new URL("./skyTraceWorker.js", import.meta.url), { type: "module" }));
  for (const worker of team) worker.postMessage(trees);
  const open = (points, reach, rays) => new Promise((done, failed) => {
    const count = points.length / 6, shares = new Float32Array(count);
    let next = 0, left = Math.ceil(count / CHUNK);
    if (!left) return done(shares);
    const feed = (worker) => {
      if (next >= count) return;
      const id = next;
      next += CHUNK;
      worker.postMessage({ id, points: points.slice(id * 6, Math.min(count, id + CHUNK) * 6), reach, rays });
    };
    for (const worker of team) {
      worker.onerror = failed;
      worker.onmessage = ({ data }) => {
        shares.set(data.shares, data.id);
        feed(worker);
        if (!--left) done(shares);
      };
      feed(worker);
    }
  });
  return { open, close: () => team.forEach((worker) => worker.terminate()) };
}
