// Chalet of pale boards at the end of the gravel track, « Montée de la Salette » (BD TOPO 86901, the old shed that it replaced), with its open store and
// its two old sheds; yard and bank of loose stones before it, where a filled cellar and shed 110 stood until 2024. Eight photographs of December 2026
// solved together on the roofs of the LiDAR, 3 to 6 pixels; the slopes that nobody touched keep the ground of the LiDAR.
const A = 0.9608, B = -0.2773;
/** Plan: u along the front towards the east from the ridge, v towards the south from the wall under the gable. */
export const paleAt = (u, v) => [-86.66 + A * u - B * v, -78.2 + B * u + A * v];
/** Floor of the open store, floor of the deck. */
export const STORE = 73.98, DECK = 76.23;
/** Low dry-stone wall that holds the garden behind the track. */
export const GARDEN_WALL = [[-79.5, -79.0], [-76.4, -79.4], [-73, -79.6], [-69.8, -79.4]];
/** Foot of the bank of loose stones and its crest, from the houses to the track. */
export const BANK_FOOT = [[-88.2, -66.9], [-86, -68.2], [-83, -68.9], [-80.4, -68.6], [-78.4, -67.3]], CREST = [[-89.2, -68.8], [-86.6, -70.7], [-83, -71.6], [-80, -71.7], [-77.9, -71.2]];

const between = (line, x) => { let k = 1; while (k < line.length - 1 && x > line[k][0]) k++; const [a, b] = [line[k - 1], line[k]], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
const along = (levels, z) => { let k = 1; while (k < levels.length - 1 && z < levels[k][0]) k++; const [a, b] = [levels[k - 1], levels[k]], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
/** Gravel of the yard, rising from the road to the foot of the bank. */
const yard = (x, z) => 69.55 + 0.072 * (-54 - z) + 0.05 * Math.max(0, -84 - x);
/** Levels of the track on the east side, and of the strip along the houses on the west side. */
const TRACK = [[-54, 69.35], [-58, 69.5], [-61, 69.95], [-64, 70.65], [-67, 71.6], [-70, 72.6], [-72.5, 73.15], [-76, 73.45], [-79, 73.75]], STRIP = [[-54, 70.15], [-58, 70.9], [-62, 71.6], [-66, 72.25], [-70, 72.8], [-73, 73.2]];
const ease = (t) => { const s = Math.max(0, Math.min(1, t)); return s * s * (3 - 2 * s); };
/** Bumps of the loose stones. */
const rough = (x, z) => 0.09 * Math.sin(x * 2.3 + z * 1.1) + 0.07 * Math.sin(x * 4.1 - z * 3.3);
function bank(x, z) {
  const foot = between(BANK_FOOT, x), top = between(CREST, x), t = (foot - z) / (foot - top);
  if (t <= 0) return yard(x, z);
  const s = Math.min(1, t);
  return yard(x, foot) + (73.25 - yard(x, foot)) * s ** 0.8 + rough(x, z) * 4 * s * (1 - s);
}

/** Whole ground before the chalet: strip along the houses, yard, bank and track in one surface. */
function forecourt(x, z) {
  const low = bank(x, z), west = along(STRIP, z), track = along(TRACK, z) - 0.05 * Math.exp(-(((x + 76.6) / 0.35) ** 2)) - 0.05 * Math.exp(-(((x + 74.9) / 0.35) ** 2));
  const inner = low + (west - low) * (1 - ease((x + 89.2) / 2.6));
  return inner + (track - inner) * ease((x + 80) / 2.6);
}

const plan = (points) => points.map(([u, v]) => paleAt(u, v));
export const paleChaletEdits = [
  { area: [[-89, -54.2], [-75.2, -54.2], [-74.8, -64.6], [-72.9, -66.5], [-72.4, -73], [-73, -78.2], [-78.6, -78], [-79, -72.4], [-83, -71.9], [-86.6, -71.2], [-89, -69.6]], level: forecourt, feather: 0.8 },
  { area: plan([[-6.4, -0.3], [6.2, -0.3], [6.2, 1.5], [-6.4, 1.5]]), level: () => STORE - 0.04, feather: 1.4 },
  { area: [[-79.4, -79.3], [-76.4, -79.7], [-73, -79.9], [-69.8, -79.7], [-69.8, -82], [-79, -82]], level: (x) => 74.45 + 0.01 * (x + 79), feather: 0.25 },
  { area: plan([[-3.95, -4.4], [3.95, -4.4], [3.95, 0.4], [-3.95, 0.4]]), level: () => STORE, feather: 0.14 },
];
export const paleChaletPatches = [["paleChalet", [-96, -86, -69, -53], 0.25]];
