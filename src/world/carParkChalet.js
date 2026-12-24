// Chalet 31, in the meadow below the car park of the church. Plan from the PCRS orthophoto, which shows its whole roof, and from the panoramas
// 8mpWlK and BGK_W6 (October 2024), solved on the corners of that roof. `u` runs along the front of the drive from west to east, `v` uphill.
const C = 0.9096, S = 0.4155;
/** Plan of the scene from the frame of the chalet, whose origin is the north-west corner of the roof. */
export const carParkChaletAt = (u, v) => [194 + C * u + S * v, 120.1 - S * u + C * v];
/** Step of the entrance, on the drive. */
export const ENTRANCE = 51.02;
export const carParkChaletEdits = [
  // The drive is level before the entrance; the LiDAR lets the meadow run down against the wall.
  { area: [[1.9, -0.75], [4.7, -0.75], [4.7, 1.0], [1.9, 1.0]].map(([u, v]) => carParkChaletAt(u, v)), level: () => ENTRANCE - 0.06, feather: 0.9 },
];
