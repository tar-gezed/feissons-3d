// Lane below the row 60 (panoramas MKbOq9, CWw02z, l5l04W and jbYfT3, October 2024): ramp of the arched door, bank held by
// its low wall, forecourt of the garage under the balcony. The LiDAR, blind under the eaves, made one slope of it.
export const laneRowEdits = [
  // Bank under the balcony, from the lane down to the garage.
  { width: 1.7, feather: 0.5, points: [[-78.95, 20.1, 57.0], [-79.1, 22, 56.2], [-79.0, 23.6, 55.6]] },
  // Lane in front of the open end of the balcony and of the double door.
  { width: 1.5, feather: 0.6, points: [[-79.0, 19.2, 57.2], [-79.7, 18.2, 57.22]] },
  { width: 1.0, feather: 0.6, points: [[-80.1, 17.5, 57.35], [-81.7, 14.2, 58.3]] },
  // Bank between the garage and the arched door.
  { width: 1.6, feather: 0.6, points: [[-78.5, 28.9, 54.9], [-78.1, 31, 54.72], [-77.9, 33.0, 54.5]] },
  { width: 3.7, feather: 0.3, points: [[-80.6, 26.1, 54.9], [-76.9, 26.0, 54.68]] },
  // Floor of the bay, up to its jamb: the bank stays outside.
  { width: 0.5, feather: 0.12, points: [[-80.5, 24.45, 54.9], [-79.72, 24.5, 54.88]] },
  // Ramp of the arched door.
  { width: 0.8, feather: 1.35, points: [[-78.4, 33.8, 53.74], [-78.4, 35.2, 53.7]] },
];
export const laneRowPatches = [["roadsideLaneRow", [-84, 16, -74, 38], 0.2]];
