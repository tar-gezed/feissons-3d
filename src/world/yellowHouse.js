// Big yellow house of Le Couvent (landmarks/yellowHouse.js): garage dug into the bank on its west side, under a concrete slab level with the yard of the
// workshop. The survey ran the ground over the slab (panoramas rqsbWm, S1Rk1U and lXp490, October 2024; plan from the PCRS orthophoto).

/** Slab over the garage: front corners on the drive, then the back ones; levels. */
export const SLAB = [[-97.75, -134.7], [-91.95, -135.35], [-92.75, -141.75], [-98.85, -142.1]], SLAB_TOP = 87.02, DRIVE = 84.05;

export const yellowHouseEdits = [
  { area: [[-98.8, -142.3], [-93, -141.95], [-93.2, -145.6], [-95.3, -145.6], [-97, -142.9]], feather: 0.8, level: () => SLAB_TOP - 0.04 },
  { area: [[-97.2, -131], [-97.45, -135.2], [-91, -135.2], [-91, -131]], feather: 0.5, level: (x, z) => DRIVE - 0.05 * (z + 135) },
  { area: [[-97.85, -134.95], [-98.72, -141.92], [-91.6, -141.6], [-90.8, -134]], feather: 0.1, level: () => DRIVE },
];
export const yellowHousePatches = [["yellowHouse", [-102, -148, -90, -130], 0.2]];
