// Farm 101 at the end of the D89B: its plan frame and the ground before its doors. Frame of the Savoie PCRS, levels of the IGN LiDAR HD and of the photograph
// taken from the bend at Christmas 2026. Drawn by buildings/landmarks/solarFarm.js.

/** `u` along the ridges, from the end on the bend to the far yard, `v` down the slope towards the yard. */
export const solarFarmAt = (u, v) => [255.4 + 0.5522 * u - 0.8337 * v, 344.5 + 0.8337 * u + 0.5522 * v];
const across = (x, z) => (z - 344.5) * 0.5522 - (x - 255.4) * 0.8337;

/** Level of the hard ground before the doors: flat at the garage, then down beside the sliding door. */
export const doorstep = (v) => 36.98 - 0.42 * Math.min(1, Math.max(0, (v + 2.2) / 4.6));

export const solarFarmEdits = [
  { area: [[-51.5, -6.6], [-44.6, -6.6], [-44.6, 2.9], [-51.5, 2.9]].map(([u, v]) => solarFarmAt(u, v)), level: (x, z) => doorstep(across(x, z)), feather: 1.4 },
];
