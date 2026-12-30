// Barn 77: u along its north gable to the east, v towards the valley, from the north-west corner of its roof on the orthophotograph.
export const halfHipAt = (u, v) => [132.2 + 0.8387 * u - 0.5446 * v, -41.3 + 0.5446 * u + 0.8387 * v];

// Heaps of rubble and weeds that the LiDAR took for the meadow before the west side.
export const halfHipBarnEdits = [{ area: [[116.5, -43], [120, -45], [127.5, -44.6], [130, -42.3], [129.6, -39], [127.4, -36], [124, -35], [119.5, -35.6], [116.8, -38]], feather: 1.6, level: (_x, z, present) => Math.min(present, 71.35 + 0.11 * Math.max(-8, Math.min(0, -(z + 43)))) }];
