// The light of the sky on the buildings, traced once and for all (scripts/bake_wall_shade.py, `?debug&shade=live`).
//
// Each vertex keeps the share of the sky it sees past the eaves, the balconies and the houses around, plus what those
// send back. The large walls are divided until that share is straight along the sides of their triangles
// (architectureAO.js, `refine`), so that no piece of a wall differs from the next one.
import { contactShade, groundLine, refine, SHADED, SPLIT_KEYS } from "../buildings/architectureAO.js";
import { setSky, skyByte } from "../buildings/shadeStore.js";
import { area2, clip, frameOf, meshOf, readPanels, rebuild, sharedOutlines, surfaceOf } from "../buildings/wallPanels.js";
import { createSkyTracer } from "./skyTrace.js";

const REACH = 30, RETURNED = 0.36; // metres; light sent back by what hides the sky
const LIFT = 0.012; // the rays leave a little in front of the face
const WALL_RAYS = 128, SMALL_RAYS = 40, FEW_RAYS = 10;
const HIDDEN = 0.01; // less sky than this: the point is inside another piece, behind a lintel or in a joint
const SMALLEST = 0.16; // thinner pieces cast no shade worth a ray
const ROUND = [0.05, 0.1, 0.2, 0.4]; // metres: circles of eight places on which a hidden one looks for light
const FINEST = { error: 0.022, cell: 0.3, depth: 7, relative: true };
const CLEAR = new Set(["leafCards", "standingGrass", "hedge", "moss", "glass", "homeGlass", "iron", "paintThin", "balustradeGlass"]);

function occluders(entries) {
  const corners = [];
  for (const { key, geometry } of entries) {
    if (!SHADED(key) || CLEAR.has(key)) continue;
    const pos = geometry.attributes.position.array, ix = geometry.index.array;
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
      const size = [0, 1, 2].map((k) => Math.max(pos[a + k], pos[b + k], pos[c + k]) - Math.min(pos[a + k], pos[b + k], pos[c + k])).sort((p, q) => q - p);
      if (size[0] < SMALLEST) continue;
      for (const v of [a, b, c]) corners.push(pos[v], pos[v + 1], pos[v + 2]);
    }
  }
  return new Float32Array(corners);
}

/** Eight places on a circle about each of the `chosen` points, on the plane of its face. */
function circles(points, chosen, radius) {
  const places = new Float32Array(chosen.length * 8 * 6);
  let at = 0;
  chosen.forEach((i, h) => {
    const p = 6 * i, r = radius[h] ?? radius, nx = points[p + 3], ny = points[p + 4], nz = points[p + 5], l = Math.hypot(nx, nz), flat = l < 0.01;
    const across = flat ? [1, 0, 0] : [nz / l, 0, -nx / l], up = flat ? [0, 0, 1] : [ny * across[2], nz * across[0] - nx * across[2], -ny * across[0]];
    for (let k = 0; k < 8; k++) {
      const c = Math.cos((k * Math.PI) / 4) * r, s = Math.sin((k * Math.PI) / 4) * r;
      for (let m = 0; m < 3; m++) places[at++] = points[p + m] + across[m] * c + up[m] * s;
      for (let m = 3; m < 6; m++) places[at++] = points[p + m];
    }
  });
  return places;
}

/**
 * Gives the places hidden inside another piece (behind a lintel, in a joint) the light found round them on the plane of
 * their face, the nearest first. Black there, they would darken the part of the face that is seen. The answer depends on
 * the place alone: two pieces that meet there agree. A few rays find the circle, only that one is traced in full.
 */
async function lookRound(points, open, rays, trace) {
  const found = [], radii = [];
  let hidden = [];
  open.forEach((share, i) => share < HIDDEN && hidden.push(i));
  for (const radius of ROUND) {
    if (!hidden.length) break;
    const shares = await trace(circles(points, hidden, radius), FEW_RAYS);
    hidden = hidden.filter((i, h) => {
      if (!shares.subarray(8 * h, 8 * h + 8).some((share) => share >= HIDDEN)) return true;
      found.push(i);
      radii.push(radius);
      return false;
    });
  }
  if (!found.length) return;
  const shares = await trace(circles(points, found, radii), rays);
  found.forEach((i, h) => {
    const seen = shares.subarray(8 * h, 8 * h + 8).filter((share) => share >= HIDDEN);
    if (seen.length) open[i] = seen.reduce((sum, share) => sum + share, 0) / seen.length;
  });
}

/** Traces everything and leaves it in the geometries; returns the triangles in the way, for the ground. */
export async function recordShade(entries, ground) {
  const solid = occluders(entries), tracer = createSkyTracer(solid);
  console.info(`[sky] ${solid.length / 9} triangles in the way`);
  const lit = async (points, rays) => {
    const started = performance.now(), trace = (at, count) => tracer.open(at, REACH, count), open = await trace(points, rays);
    await lookRound(points, open, rays, trace);
    console.info(`[sky] ${open.length} points, ${Math.round(performance.now() - started)} ms`);
    // The foot of a wall is a little darker; a floor laid on the ground is not.
    return open.map((share, i) => (share + (1 - share) * RETURNED) * (Math.abs(points[i * 6 + 4]) > 0.7 ? 1 : contactShade(points[i * 6 + 1] - ground(points[i * 6], points[i * 6 + 2]))));
  };

  const panels = [], edits = new Map();
  for (const { key, geometry } of entries) if (SPLIT_KEYS.has(key)) readPanels(key, geometry, panels, 0.005);
  const outlineOf = sharedOutlines(panels);
  let waiting = panels.map((panel) => ({ panel, known: new Map() }));
  // Each round asks for the places it lacks; a panel is done when it lacks none.
  while (waiting.length) {
    const asked = [], owners = [], later = [];
    for (const task of waiting) {
      const { panel, known } = task, frame = (task.frame ??= frameOf(panel)), { outline } = frame;
      let missing = false;
      const shade = (x, y) => {
        const key = Math.round(x * 500) * 4194304 + Math.round(y * 500), value = known.get(key);
        if (value === undefined) {
          const place = frame.place(x, y);
          asked.push(place[0] + panel.n[0] * LIFT, place[1] + panel.n[1] * LIFT, place[2] + panel.n[2] * LIFT, panel.n[0], panel.n[1], panel.n[2]);
          owners.push(known, key);
          known.set(key, NaN);
        }
        missing ||= !(value >= 0);
        return value ?? NaN;
      };
      if (!task.cut) {
        task.cut = [outlineOf(panel, frame)];
        const line = groundLine(frame, outline, ground);
        const divide = (a, b) => (task.cut = task.cut.flatMap((piece) => [clip(piece, a, b, 1), clip(piece, a, b, -1)].filter((part) => part.length >= 3 && area2(part) > 1e-4)));
        if (line) {
          const [x0, y0, x1, y1] = line;
          divide([x0, y0 + 0.5], [x1, y1 + 0.5]);
          divide([x0, y0], [x1, y1]);
        }
      }
      const pieces = refine(task.cut, shade, FINEST);
      if (missing) later.push(task);
      else if (pieces.length > 1) {
        const surface = surfaceOf(panel, outline);
        if (surface) {
          if (!edits.has(panel.geometry)) edits.set(panel.geometry, []);
          edits.get(panel.geometry).push({ wall: panel, surface, ...meshOf(pieces) });
        } else if (panel.count === 6) {
          // Colours or texture that do not follow a plane: each triangle by itself.
          const [a, b, c, d] = panel.corners;
          [[a, b, d], [b, c, d]].forEach((corners, k) => later.push({ panel: { ...panel, corners, first: panel.first + 3 * k, count: 3, area: panel.area / 2 }, known: new Map() }));
        }
      }
    }
    const values = await lit(new Float32Array(asked), WALL_RAYS);
    for (let i = 0; i < values.length; i++) owners[2 * i].set(owners[2 * i + 1], values[i]);
    waiting = later;
  }
  for (const [geometry, list] of edits) rebuild(geometry, list);

  for (const { key, geometry } of entries) {
    if (!SHADED(key)) continue;
    const pos = geometry.attributes.position.array, nor = geometry.attributes.normal.array, count = geometry.attributes.position.count, points = new Float32Array(count * 6);
    for (let v = 0; v < count; v++) for (let k = 0; k < 3; k++) {
      points[v * 6 + k] = pos[v * 3 + k] + nor[v * 3 + k] * LIFT;
      points[v * 6 + 3 + k] = nor[v * 3 + k];
    }
    setSky(geometry, Uint8Array.from(await lit(points, SPLIT_KEYS.has(key) ? WALL_RAYS : SMALL_RAYS), skyByte));
  }
  tracer.close();
  return solid;
}
