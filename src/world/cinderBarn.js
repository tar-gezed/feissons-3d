// Barn and house of cinder blocks above the south road (BD TOPO 216583831 and 3830): u along the valley front to the south-east, v towards the valley, from the
// north corner of the roof of the house on the orthophotograph.
export const cinderAt = (u, v) => [-120.3 + 0.777 * u - 0.63 * v, 106 + 0.63 * u + 0.777 * v];
/** Upper yard at the east end of the barn, on which its great door opens. */
export const UPPER_YARD = 20.75;
const place = (points) => points.map(([u, v]) => cinderAt(u, v));
export const cinderBarnEdits = [
  // The LiDAR took the low roofs along the slope for soil: ground under them, bank behind them.
  { area: place([[1.6, -1], [10.7, -1], [10.7, 5], [1.6, 5]]), level: () => 22.5, feather: 0.5 },
  { area: place([[10.7, -1], [28.3, -1], [28.3, 4.4], [10.7, 4.4]]), level: () => 23.1, feather: 0.5 },
  { area: place([[27.4, 1.2], [33.5, 1.2], [32.5, 10.6], [27.4, 10.6]]), level: () => UPPER_YARD, feather: 1.4 },
];
