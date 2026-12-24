/** Chapel of La Salette: plan of its frame and of its painted sheet, for its walls and their material. */
/** u along the front from west to east, v from the back towards the reader, in metres. */
export const salettePlan = (u, v) => [-45.28 + 0.892 * u + 0.453 * v, -525.39 - 0.453 * u + 0.892 * v];
/** The sheet of scripts/bake_salette.py in metres: size, level of its foot, left ends of the front (u) and of the side (v). */
export const PAINTED = { wide: 8.85, high: 4.9, foot: 235.05, front: -1.9, side: [3.85, 0.9] };

const [ORIGIN_X, ORIGIN_Z] = salettePlan(0, 0);
/** Gravel in front of the door [u, v], between the wall, the bank and the log that holds it. */
export const FORECOURT = [
  [-1.96, 5.71], [1.94, 5.71], [2.2, 6.4], [2.45, 7.3], [2.6, 8.4], [2.35, 9.2], [1.9, 9.62], [0.6, 9.95], [-1, 10.16],
  [-2.9, 10.18], [-4.1, 10.3], [-5.2, 10.1], [-5.1, 9.4], [-4.2, 8.75], [-3.1, 8.15], [-2.35, 7.35], [-2.02, 6.5],
];
/** Its level, read on both photographs: 235.50 at the door, 5 cm lower at the edge and at the east corner. */
export const saletteEdits = [
  {
    area: FORECOURT.map((p) => salettePlan(...p)), feather: 0.9,
    level: (x, z) => { const [dx, dz] = [x - ORIGIN_X, z - ORIGIN_Z]; return 235.5 - 0.024 * (0.892 * dx - 0.453 * dz) - 0.014 * (0.453 * dx + 0.892 * dz - 5.73); },
  },
];
/** Finer grid of the forecourt and of the banks around it, on the 1 m cells of the survey of the chapel. */
export const SALETTE_GRID = ["chapelDetail", "chapel", [-55, -531, -29, -508], 0.2];
