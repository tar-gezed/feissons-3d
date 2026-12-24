/**
 * Crossroads below the church: oratory in the bank, garden house behind its gate, stone wall under the two spruces.
 * Plans from the PCRS and the LiDAR surface, details from the panoramas IHmXat, 6ysgMG, wpDFqY and Z56dnu.
 */
/** Oratory: `a` from its niche into the bank, `b` towards the south. */
export const oratoryAt = (a, b) => [226.25 + 0.949 * a + 0.316 * b, 32.54 - 0.316 * a + 0.949 * b];
/** Garden house: `u` along its front from the west edge of the roof, `v` from the front edge into the bank. */
export const hutAt = (u, v) => [222 + 0.9 * u + 0.436 * v, 18.2 + 0.436 * u - 0.9 * v];
export const HUT_FLOOR = 67.55;
/** Stone wall along the lane: x, z, top. */
export const LANE_STONES = [[207.2, 31.95, 62.95], [210.5, 31.3, 63.72], [214, 30.5, 64.4], [216.5, 29.85, 64.86], [218.6, 29.3, 65.15], [220.7, 28.6, 65.5]];

const beside = (offset, levels, width) => ({
  width, feather: 0.1,
  points: LANE_STONES.map(([x, z], k) => {
    const p = LANE_STONES[Math.max(0, k - 1)], q = LANE_STONES[Math.min(LANE_STONES.length - 1, k + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [x - ((q[1] - p[1]) / l) * offset, z + ((q[0] - p[0]) / l) * offset, levels[k]];
  }),
});

export const waysideEdits = [
  { area: [hutAt(0.6, 0.85), hutAt(0.3, -2.2), hutAt(5.2, -3.2), hutAt(6.2, 0.6), hutAt(5.05, 1.2), hutAt(4.7, 0.85)], level: () => HUT_FLOOR, feather: 0.5 },
  { area: [[-1.55, -0.95], [-1.55, 0.9], [-1.02, 0.9], [-1.02, -0.95]].map((p) => oratoryAt(...p)), level: () => 65.55, feather: 0.4 },
  beside(-0.55, LANE_STONES.map((p) => p[2] - 0.08), 0.8),
  beside(0.52, [62.7, 62.93, 63.42, 63.8, 64.15, 64.62], 0.7),
];
export const waysidePatches = [["wayside", [204, 14, 234, 38], 0.2]];
