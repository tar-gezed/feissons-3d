// Terrace of the red garage door above the garden of house 1, at the top of the old street of Le Villard: level with
// the road up to its retaining wall, the garden 2 m lower (panoramas iWeUCX and 6ZpM35, PCRS).
/** Retaining wall from the house to the road: [x, z, top of the terrace, garden at its foot]. */
export const TERRACE_WALL = [[-108.35, 271.75, -14.45, -16.6], [-107.2, 271.95, -14.55, -16.6], [-106.2, 272.15, -14.62, -16.6], [-105.2, 272.7, -14.72, -16.5], [-104.2, 273.3, -14.85, -16.1], [-102.9, 273.5, -15.05, -15.6]];

/** The line of the wall moved sideways by `d` metres, positive towards the garden. */
const aside = (d, level) => TERRACE_WALL.map((p, i) => {
  const a = TERRACE_WALL[Math.max(0, i - 1)], b = TERRACE_WALL[Math.min(TERRACE_WALL.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / long) * d, p[1] + ((b[0] - a[0]) / long) * d, p[level]];
});

export const garageTerraceEdits = [
  { width: 1.9, feather: 0.5, points: aside(1.15, 3) },
  { width: 1, feather: 0.12, points: aside(-0.56, 2) },
];
