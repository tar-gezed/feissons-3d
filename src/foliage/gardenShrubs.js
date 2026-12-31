// Shrubs of the gardens and banks, placed from the street panoramas of October 2024. Drawn as small
// path-traced trees (workers/forestWorker.js).
import { BANK_SHRUBS } from "../world/laneBank.js";

const EVERGREEN = 0x4b6433;
const BOXY = 0x5b7038;
const AUTUMN = 0x7b6b43;
const FRESH = 0x6d8a3f;
const GOLD = 0x7b7742;
const RED = 0x6e5641;
const BURGUNDY = 0x64403a, PLUM = 0x43262c, THICKET = 0x5a5236;

// x, z, radius, height, colour
export const SHRUBS = [
  [134.5, 198.4, 1.0, 3.1, AUTUMN], // tall shrub beside the letter box of 135 (rOtLvX)
  // Round the sheds below the car park of the hamlet: hazels at the west end, small elder between two sheets (PCRS, sDH9N, V9nlIK).
  [-94.3, -102.2, 1.7, 3.2, THICKET], [-93.0, -101.2, 1.1, 2.6, GOLD], [-96.2, -100.6, 1.3, 2.4, FRESH], [-98.1, -100.3, 0.9, 1.8, THICKET], [-87.9, -103.0, 0.75, 1.5, FRESH],
  // House 34: spindle tree and hazel beside the terrace, dark evergreen behind it (XBkEpvUT, fstc6S1Q).
  [47.6, 64.0, 1.05, 2.7, FRESH], [48.5, 63.4, 0.75, 2.1, AUTUMN], [46.9, 65.0, 0.6, 1.5, RED], [50.9, 61.3, 0.95, 3.3, FRESH], [51.6, 61.9, 0.75, 2.4, FRESH], [56.4, 52.8, 0.95, 2.3, EVERGREEN], [57.5, 51.9, 0.85, 1.9, EVERGREEN],
  [43.9, -7.1, 0.75, 1.5, BOXY], [42.6, -7.5, 0.6, 1.1, GOLD], [45.3, -6.8, 0.45, 0.8, FRESH], [43.1, -10.4, 0.5, 0.9, BOXY], // beside the iron shelter (KS8TqF)
  // Thicket at the top of the bank of the lower hairpin (NEwsx0); below it the old fruit trees of GARDEN_TREES.
  [-200.5, 90, 1.5, 2.7, THICKET], [-198.6, 88.7, 1.5, 2.8, THICKET], [-201.4, 91.6, 0.8, 1.5, THICKET], [-198.8, 92.2, 1.9, 3.6, THICKET], [-196.9, 90.9, 1.7, 2.8, THICKET],
  // Wild hedge along the wire of the kitchen garden between the fire station and the parish room (hBUe91, p-w0as, qesK60).
  [64.3, -6.6, 0.7, 0.95, BOXY], [65, -5.3, 0.75, 1.1, BOXY], [65.9, -4.1, 0.7, 0.9, FRESH], [67.2, -3.2, 0.75, 1.05, BOXY], [68.6, -2.75, 0.65, 0.85, FRESH], [70, -2.45, 0.75, 1.0, FRESH], [71.5, -2.35, 0.7, 0.9, FRESH], [73, -2.5, 0.8, 1.15, BOXY], [74.5, -2.9, 0.75, 1.0, FRESH], [75.8, -3.7, 0.8, 1.25, FRESH], [76.6, -4.9, 0.7, 1.1, BOXY], [77.1, -6.3, 0.75, 1.3, FRESH], [64.1, -8.2, 0.6, 0.8, FRESH],
  // Garden left to itself south of garage 92, green to the last days of October (_jaqCO, umPUok).
  [90.5, -38.7, 0.95, 1.75, FRESH], [89.4, -39.7, 1.05, 1.5, FRESH], [90.3, -40.7, 0.8, 1.35, FRESH], [88.2, -38.6, 1.1, 1.6, FRESH], [87.1, -40.0, 1.15, 1.35, GOLD], [88.6, -41.1, 0.85, 1.15, FRESH],
  [89.2, -37.4, 0.9, 1.55, FRESH], [90.6, -37.3, 0.6, 1.3, AUTUMN], [91.3, -39.4, 0.45, 1.1, AUTUMN], [92.2, -41.5, 0.42, 0.95, FRESH], [85.9, -41.2, 0.9, 1.1, FRESH],
  // Spreading junipers and cotoneaster on the bank beside the log steps of 147 (Qy_pkqWA, eoeyeBpZ).
  [-151.98, -89.87, 1.1, 1.2, EVERGREEN], [-153.26, -90.86, 1.3, 1.2, BOXY], [-154.84, -91.52, 1.2, 0.95, EVERGREEN], [-156.29, -92.25, 0.9, 0.7, BOXY], [-152.21, -87.96, 0.75, 0.85, EVERGREEN], [-153.23, -88.77, 0.9, 0.75, AUTUMN], [-154.56, -89.57, 0.8, 0.6, EVERGREEN],
  // Raspberry canes along the car port of 6 (V49zEd, PrlOW2).
  [30.1, 110.4, 0.5, 0.95, BOXY], [29.3, 111.6, 0.45, 1.0, GOLD], [28.6, 112.8, 0.45, 0.9, BOXY],
  // Border above the yard of garage 58: photinia, yew and low conifers (LazO7PyS, KVqp8KBO); nettles of the bank under its front.
  [-78.3, 0.9, 1.25, 3.2, BOXY], [-77.3, 1.3, 0.7, 2.3, BURGUNDY], [-81.0, -0.35, 0.7, 2.2, EVERGREEN], [-80.1, 0.75, 0.45, 1.0, EVERGREEN],
  [-65.4, 9.1, 0.6, 0.4, BOXY], [-64.7, 9.6, 0.65, 0.45, BOXY], [-65.7, 10.0, 0.5, 0.35, BOXY], [-64.5, 10.5, 0.5, 0.4, BOXY],
  // Hedge of the garden of garage 4, against the court of 169 and above barn 136 (Savoie PCRS 5 cm).
  [-45.5, 54.4, 0.75, 1.5, BOXY], [-45.3, 55.8, 0.9, 1.8, BOXY], [-45.0, 57.1, 0.85, 1.6, BOXY], [-44.8, 58.4, 0.9, 1.8, BOXY],
  [-46.4, 60.1, 0.6, 1.1, BOXY], [-47.9, 60.6, 0.6, 1.2, BOXY], [-49.4, 60.95, 0.6, 1.0, BOXY], [-50.9, 61.25, 0.55, 1.1, BOXY],
  [-50.4, -82.7, 0.75, 1.05, BURGUNDY], [-50.4, -81.1, 1.05, 1.3, EVERGREEN], [-51.3, -79.4, 1.7, 1.9, EVERGREEN], [-41.4, -90.7, 0.8, 1.3, GOLD], [-41.3, -92.1, 0.7, 1.0, BOXY], // on the dry wall of 97 and beside its thujas (lVZC)
  // Chalet 24: mixed shrubs between its lawn and the drive, larger ones at the corner of the awning (NcGh, PCRS).
  [-238.4, -101.5, 0.8, 1.2, AUTUMN], [-236.2, -101.8, 0.6, 0.9, RED], [-233.6, -100.9, 0.8, 1.1, BOXY], [-231.1, -101.0, 1.1, 1.7, AUTUMN], [-228.6, -101.6, 0.8, 1.2, GOLD], [-226.2, -99.8, 1.0, 1.4, BOXY], [-223.2, -101.0, 0.9, 1.5, RED], [-220.9, -100.6, 0.7, 1.0, AUTUMN], [-204.3, -101.6, 0.8, 1.2, RED],
  [-193.3, -96.75, 0.2, 1.45, BOXY], // dwarf spruce in the planter of the red gate
  [-101.6, 67.7, 1.1, 2, AUTUMN], // between the lane and its wall, farm 126
  [63.4, -48.3, 1.35, 2.3, PLUM], [65.6, -49.6, 1.2, 1.9, PLUM], [62.2, -50.4, 0.9, 1.7, RED], [85.5, -55, 0.9, 2.1, PLUM], [72.6, -61.6, 0.6, 1.7, GOLD], [79.4, -58.4, 0.5, 1.4, BOXY], // garden of chalet 73
  // Chalet 74: red dogwood of the lawn, clipped cone and burgundy shrub before the wall of its valley garden (oqpeEL, UlsyIO).
  [122.87, 128.3, 0.34, 1.05, RED], [141.05, 137.9, 0.4, 1.2, BOXY], [140.4, 137.4, 0.85, 2.1, BURGUNDY],
  // House 130 at Le Villard: clipped cone before the barn (7DNfy9, fabnS8).
  [-47.85, 247.25, 0.46, 1.6, BOXY],
  // House 134 on the lane above the garden of 128 (R4YwA-, J7e8LR, 8oNLYp, iupHTK, PCRS): yews and laurels of the west bank, climbing rose at the corner, hedge along the garage.
  [-39.1, 150.2, 0.75, 0.95, GOLD], [-35.0, 144.7, 1.1, 2.4, BOXY],
  [-60.6, 133.0, 1.1, 2.2, BOXY], [-61.6, 131.4, 0.6, 1.2, GOLD], [-58.6, 138.9, 0.5, 0.9, GOLD],
  [-57.0, 138.7, 0.5, 0.6, EVERGREEN], [-55.8, 138.5, 0.45, 0.5, BOXY], [-47.6, 137.9, 0.65, 1.9, AUTUMN], [-48.9, 138.3, 0.55, 0.9, GOLD], [-50.1, 138.5, 0.5, 0.6, BOXY],
  [-36.9, 130.6, 0.75, 1.8, BOXY], [-36.8, 131.8, 0.78, 1.9, GOLD], [-36.8, 133.0, 0.75, 1.85, BOXY], [-36.85, 134.2, 0.78, 1.9, GOLD], [-36.9, 135.4, 0.75, 1.8, BOXY], [-37.0, 136.6, 0.72, 1.75, GOLD], [-37.1, 137.7, 0.65, 1.6, BOXY],
  [-43.7, 126.0, 1.5, 3.0, BURGUNDY],
  // Nettles on the bank of the road before the car park, dry weeds along the fences of the garden (jtmMMu, q8Vq25).
  [12.6, -0.6, 0.5, 0.5, EVERGREEN], [13.9, -0.3, 0.52, 0.45, EVERGREEN], [15.3, -0.6, 0.5, 0.5, EVERGREEN], [16.6, -0.4, 0.53, 0.45, EVERGREEN], [18.0, -0.5, 0.5, 0.5, EVERGREEN], [11.2, 0.4, 0.5, 0.45, EVERGREEN],
  [12.0, 3.0, 0.4, 0.7, AUTUMN], [11.5, 4.9, 0.45, 0.8, AUTUMN], [11.3, 6.4, 0.5, 1.2, BOXY], [18.4, 6.8, 0.4, 0.75, AUTUMN], [17.6, 9.9, 0.4, 0.8, AUTUMN], [22.4, 1.7, 0.4, 0.6, AUTUMN], [25.6, 1.8, 0.4, 0.6, BOXY],
  [-23.7, -36.9, 1.5, 3.0, BOXY], [-31.6, -37.4, 1.1, 2.0, GOLD], // before the balconies of 154 (LqfyHs)
  // Great lilac in front of 149, four stools grown into one (UvUQ2P, n21lfl, PCRS).
  [-43.0, -4.2, 2.1, 5.0, BOXY], [-41.7, -3.6, 1.9, 4.8, GOLD], [-43.7, -3.2, 1.6, 4.3, GOLD],
  // Ivy and nettles on the bank behind the hydrant (UvUQ2P).
  [-39.4, -0.6, 0.9, 0.8, EVERGREEN], [-38.5, -0.3, 0.85, 0.75, EVERGREEN], [-37.7, -0.6, 0.8, 0.8, EVERGREEN], [-40.5, -0.3, 0.7, 0.7, EVERGREEN],
  // Nettles over the crest of the wall in front of the town hall (LqfyHs).
  [-24.3, -3.4, 0.42, 0.55, EVERGREEN], [-23.7, -3.65, 0.46, 0.62, EVERGREEN], [-23, -3.95, 0.36, 0.45, BOXY],
  // Presbytery: clipped firs of the bank, hydrangea; dwarf fir on the lawn of the church (drone panorama).
  [280.5, 111.5, 0.95, 1.5, EVERGREEN], [283.0, 115.5, 1.0, 1.6, EVERGREEN], [278.5, 107.5, 0.65, 0.95, BURGUNDY], [271.3, 86.5, 0.5, 0.75, EVERGREEN],
  // Crossroads below the church: nettles and brambles of the banks, bush beside the garden house (IHmXat, 6ysgMG).
  [223.0, 27.2, 0.75, 0.8, BOXY], [224.4, 26.3, 0.8, 0.9, BOXY], [225.9, 25.3, 0.75, 0.8, BOXY], [227.4, 24.4, 0.65, 0.7, BOXY], [227.7, 34.4, 0.7, 0.75, EVERGREEN], [228.6, 32.2, 0.8, 0.85, EVERGREEN], [228.6, 30.0, 0.7, 0.7, BOXY], [222.0, 27.9, 0.7, 0.75, BOXY], [223.6, 27.0, 0.75, 0.95, EVERGREEN], [225.1, 26.1, 0.8, 1.0, EVERGREEN], [226.6, 24.9, 0.7, 0.85, EVERGREEN], [228.4, 18.0, 0.9, 1.6, GOLD],
  // Thicket in the garden of the bassin du virage, above its wall (OwuV7a, qK-6YK, C7anFV): lilac, laurel, hazel, brambles.
  [76.6, -37.8, 0.76, 1.82, EVERGREEN], [77.3, -37.2, 0.81, 1.84, EVERGREEN], [77.9, -36.5, 0.77, 1.93, EVERGREEN], [78.6, -36.0, 0.71, 1.91, GOLD], [79.3, -35.5, 0.75, 1.7, EVERGREEN], [80.0, -35.0, 0.79, 1.59, EVERGREEN], [80.8, -34.9, 0.83, 1.84, EVERGREEN], [81.7, -35.1, 0.8, 1.35, GOLD], [82.5, -35.0, 0.65, 1.3, EVERGREEN], [83.1, -34.5, 0.67, 1.45, EVERGREEN], [83.7, -34.0, 0.82, 1.5, EVERGREEN], [84.4, -33.4, 0.74, 1.77, EVERGREEN], [85.0, -32.8, 0.66, 1.98, EVERGREEN], [85.6, -32.3, 0.84, 1.93, EVERGREEN], [86.4, -31.8, 0.62, 1.59, EVERGREEN], [87.1, -31.8, 0.68, 0.92, EVERGREEN], [87.5, -32.5, 0.76, 1.08, EVERGREEN], [87.9, -33.2, 0.69, 1.12, EVERGREEN], [88.2, -34.0, 0.78, 0.86, GOLD], [88.5, -34.8, 0.78, 0.8, EVERGREEN], [88.8, -35.7, 0.84, 0.93, GOLD], [89.1, -36.6, 0.62, 1.11, EVERGREEN], [89.4, -37.2, 0.71, 1.13, EVERGREEN], [77.6, -38.9, 0.78, 2.38, EVERGREEN], [78.3, -38.3, 0.8, 2.45, AUTUMN], [79.0, -37.6, 0.85, 2.55, GOLD], [79.6, -37.1, 0.95, 2.31, GOLD], [80.5, -36.5, 0.97, 2.24, EVERGREEN], [80.3, -36.3, 0.82, 2.71, EVERGREEN], [81.1, -36.5, 0.98, 2.54, EVERGREEN], [83.5, -36.2, 0.84, 2.52, EVERGREEN], [84.2, -35.5, 0.95, 2.83, GOLD], [85.0, -34.8, 1.0, 2.36, EVERGREEN], [85.9, -34.1, 0.79, 2.8, AUTUMN], [86.6, -33.5, 0.78, 2.94, GOLD], [86.6, -33.3, 0.96, 2.66, AUTUMN], [85.9, -32.8, 0.8, 1.91, EVERGREEN], [86.4, -33.6, 0.95, 1.52, EVERGREEN], [86.7, -34.3, 0.8, 1.76, EVERGREEN], [87.0, -35.2, 0.91, 1.79, EVERGREEN], [87.4, -36.2, 0.81, 1.54, EVERGREEN], [87.7, -37.1, 0.96, 1.5, AUTUMN], [81.25, -32.45, 0.22, 0.4, EVERGREEN], [87.6, -30.5, 0.2, 0.32, EVERGREEN], [88.35, -31.7, 0.22, 0.35, EVERGREEN],
  // Church: laurels of the cemetery wall, thuja and rosemary among the graves, small fir in a pot, nettles and brambles of the bank (8mpWlK, BGK_W6, PCRS).
  [260.35, 53.6, 0.55, 0.85, BOXY], [262.6, 52.8, 0.95, 1.9, EVERGREEN], [264.35, 52.0, 0.9, 1.5, GOLD], [265.95, 51.45, 0.95, 1.8, RED], [267.7, 51.15, 0.6, 1.9, EVERGREEN],
  [246.4, 91.3, 1.7, 2.6, GOLD], [239.4, 91.6, 1.5, 2.2, BOXY], [255.45, 72.45, 0.5, 3.0, EVERGREEN], [255.6, 72.6, 0.54, 2.2, EVERGREEN], [252.75, 69.25, 0.75, 1.2, BOXY], [271, 86.5, 0.34, 1.2, EVERGREEN],
  [239.0, 59.4, 0.8, 0.75, EVERGREEN], [240.1, 60.6, 0.95, 0.85, EVERGREEN], [241.1, 61.9, 0.8, 0.7, BOXY], [238.1, 60.6, 0.85, 0.7, EVERGREEN], [239.4, 61.9, 0.9, 0.8, EVERGREEN], [237.4, 58.9, 0.7, 0.6, BOXY], [241.4, 63.4, 0.7, 0.6, EVERGREEN], [240.3, 63.6, 0.8, 0.7, EVERGREEN],
  // Overgrown hedge between the information boards and the garden of the spruce.
  [89.7, -0.5, 1.01, 1.95, EVERGREEN], [90.6, 0.05, 1.08, 2.21, EVERGREEN], [92.9, 0.75, 1.15, 2.47, EVERGREEN], [94.7, 0.95, 1.08, 2.21, EVERGREEN], [95.8, 0.8, 1.08, 2.34, EVERGREEN], [97.1, 0.75, 1.01, 2.08, EVERGREEN], [98.5, 1, 1.08, 2.08, EVERGREEN], [99.9, 1.3, 1.08, 1.95, EVERGREEN],
  [100.9, -0.9, 0.9, 1.4, EVERGREEN], [101.6, -2.4, 0.9, 1.3, BOXY], [100.4, -3.6, 0.8, 1.2, EVERGREEN],
  [39, 5.3, 0.75, 1.7, GOLD], [38.7, 3.3, 0.55, 1.4, GOLD], // forsythias below the forecourt of 133
  [-39.2, -48.3, 1.3, 2.2, EVERGREEN], [-42.6, -48.2, 1.1, 2, BOXY], [-46.6, -48.3, 1.3, 2.4, GOLD], [-37.6, -45.4, 1.3, 2.6, EVERGREEN], // thicket of 154
  // Overgrown bank of the hay barn 9 (2SNm3K, pA-qMT): elder, ash shoots and brambles between the wire fence and the road.
  [-41, 72.25, 0.75, 1.3, EVERGREEN], [-39.7, 72.7, 0.6, 1.7, BOXY], [-38.3, 73, 0.8, 1.2, EVERGREEN], [-36.6, 73.15, 0.7, 1, GOLD], [-34.9, 73.2, 0.8, 1.15, EVERGREEN], [-33.2, 73.3, 0.65, 0.9, BOXY], [-31, 73.4, 0.8, 1.1, GOLD],
  [-28.6, 73.5, 0.8, 1.2, EVERGREEN], [-42.6, 68.9, 0.45, 0.8, BOXY], [-39.6, 68.4, 0.5, 1, EVERGREEN],
  // Laurel at the corner of the shed by the bus stop (Le Villard), red hedge above the road at the end of the Couvent lane.
  [-141.8, 230.4, 1.7, 3, EVERGREEN], [-143.6, 231.6, 1.3, 2.3, EVERGREEN],
  [8.4, -56.8, 1.5, 3.1, BURGUNDY], [6.2, -57, 1.4, 2.8, BOXY], [4.2, -57.2, 1.5, 3.2, BURGUNDY], [2.2, -57.8, 1.3, 2.6, BOXY],
  ...BANK_SHRUBS.map(([x, z, r, h, fresh]) => [x, z, r, h, fresh ? FRESH : THICKET]), // brambles and hazel on the bank of the lane below the covered fountain
  // Gardens of house 41: vine by the loft, roses along the reed fence, dogwood and quince at the foot of the chalet.
  [-77.5, 309.9, 1.2, 2.3, GOLD], [-78.35, 307.1, 1, 1.9, FRESH], [-75.4, 313.2, 1.5, 2.1, BOXY], [-74.2, 311.4, 1.1, 1.7, GOLD], [-73.6, 318.2, 0.8, 1.5, EVERGREEN], [-72.4, 317, 0.75, 1.3, BOXY], [-68.2, 306.6, 0.9, 1.3, GOLD], [-66.9, 304.2, 1, 1.5, BOXY], [-65.2, 301.6, 1.1, 1.6, EVERGREEN], [-64.6, 298.6, 1, 1.4, BOXY],
  [-89.8, 332.3, 0.8, 2.3, RED], [-87.6, 331.7, 0.7, 1.9, RED], [-80.6, 329.3, 0.9, 2.3, AUTUMN], [-78.6, 328.6, 0.6, 1.3, AUTUMN],
  // Kitchen garden above the road at the bottom of Le Villard: elder, vine and tall weeds on its edge (OsHs3A, WOFY45).
  [-104.7, 334.1, 1.1, 2.5, EVERGREEN], [-106.0, 333.3, 1.25, 2.9, BOXY], [-107.6, 333.9, 1.0, 2.1, GOLD], [-108.9, 333.2, 1.3, 2.7, BOXY], [-110.5, 333.7, 0.9, 1.6, EVERGREEN], [-111.7, 333.1, 1.15, 2.4, GOLD],
  [-113.4, 333.3, 0.8, 1.3, BOXY], [-104.9, 332.3, 0.9, 1.8, BOXY], [-115.2, 332.9, 0.7, 1.1, AUTUMN], [-117.5, 322.4, 1.1, 1.9, BOXY], [-115.9, 321.9, 0.9, 1.5, EVERGREEN], [-120.6, 320.8, 1.0, 1.6, BOXY],
  // Village hall: tall bush at the end of the wing wall (8mpWlK).
  [97.3, 199.3, 1.35, 2.9, GOLD], [277.4, 49.0, 1.2, 2.9, EVERGREEN], [276.3, 49.4, 0.8, 1.7, BOXY],
  // Maison du Villard: holly and bushes of the meadow, bank under the hedge. The lavenders of its bank are in landmarks/villardSteps.js.
  [-45.37, 194.83, 0.98, 4, EVERGREEN], [-45.16, 191.7, 0.95, 1.4, EVERGREEN],
  [-62.89, 206.08, 0.75, 1.3, EVERGREEN], [-75.5, 193.21, 0.55, 0.7, BOXY], [-76.08, 193.97, 0.6, 0.7, EVERGREEN], [-74.24, 192.89, 0.5, 0.6, BOXY], [-76.86, 193.55, 0.5, 0.6, BOXY], [-71.86, 192.57, 0.45, 0.5, BOXY],
  [-70.88, 192.35, 0.4, 0.5, BOXY], [-72.95, 192.71, 0.4, 0.5, BOXY], [-69.58, 192.22, 0.35, 0.4, BOXY], [-68.66, 192.26, 0.4, 0.45, EVERGREEN], [-70.14, 193.08, 0.25, 0.25, BOXY], [-73.53, 193.44, 0.28, 0.28, BOXY],
  [-69.05, 192.92, 0.22, 0.22, BOXY],
  [-51.9, 214.8, 1.45, 2.3, EVERGREEN],
  // Garden of 153, along the Route du Couvent.
  [25.4, -61.9, 1.65, 2.9, EVERGREEN], [27.0, -62.7, 1.2, 2.3, EVERGREEN], [18.2, -61.9, 1.25, 2.8, AUTUMN],
  [16.6, -62.2, 1.1, 2.5, RED], [20.7, -62.9, 0.85, 1.9, GOLD], [22.4, -63.2, 1.0, 1.7, BOXY], [29.6, -62.9, 1.0, 2.2, BOXY],
  // Garden above the lane, left of shed 141.
  [127.2, 1.5, 1.5, 2.9, AUTUMN], [127.5, 0.2, 1.1, 2.3, RED], // tall bush with red berries against the garage of the four basins (AyVlo4kY, PCRS)
  [126.4, 1.8, 1.2, 1.7, AUTUMN], [125, 1.2, 1.2, 1.5, BOXY], [123.4, 0.7, 1.2, 1.4, GOLD], [121.7, 0.1, 1.3, 1.7, BOXY], [119.8, -0.9, 1.4, 1.9, BOXY], [118.4, -1.9, 1.2, 1.6, GOLD],
  // Roses against 78, on the lane.
  [113.6, -1.6, 0.7, 2.1, EVERGREEN], [115.0, -2.2, 0.35, 0.6, GOLD], [107.4, -8.0, 0.95, 2.7, EVERGREEN],
  [125.8, 3.1, 0.8, 0.5, BOXY], [124.3, 2.6, 0.9, 0.55, AUTUMN], [122.6, 2.1, 0.9, 0.5, BOXY], [120.8, 1.7, 0.9, 0.5, EVERGREEN], [119.2, 0.9, 0.8, 0.5, BOXY], [117.9, -0.5, 0.7, 0.6, AUTUMN], [117.5, -2.6, 0.7, 0.9, BOXY],
  // Tufts over its wall, and the big dark hazel behind the signpost.
  [117.6, -0.75, 0.5, 0.75, AUTUMN], [118.2, 0.25, 0.55, 0.7, GOLD], [118.9, 0.75, 0.5, 0.65, AUTUMN], [119.7, 1.25, 0.6, 0.75, BOXY], [120.5, 1.5, 0.5, 0.6, AUTUMN], [121.3, 1.72, 0.6, 0.75, GOLD], [122.2, 1.95, 0.5, 0.65, AUTUMN], [123.3, 2.25, 0.6, 0.7, BOXY], [124.4, 2.6, 0.5, 0.6, AUTUMN], [125.6, 2.95, 0.55, 0.7, EVERGREEN], [126.95, 2.3, 1.35, 2.8, BOXY],
  [119.6, 0.0, 1.35, 1.9, EVERGREEN], [118.5, -0.9, 0.9, 1.5, AUTUMN], [122.2, 0.6, 1.1, 1.5, EVERGREEN], [124.2, 1.3, 1.0, 1.4, GOLD],
  // Yard of 170: euphorbia and lavender on the wall, elder behind the house.
  [-102.3, -31.4, 0.75, 0.8, BOXY], [-103.7, -31.2, 0.85, 0.95, EVERGREEN], [-100.9, -31.0, 0.6, 0.6, GOLD], [-105.4, -31.4, 0.8, 1.2, GOLD],
  [-95.6, -15.4, 0.55, 0.6, BOXY], [-96.6, -13, 0.7, 0.7, GOLD],
  // Ash suckers in front of 103.
  [-151.2, 209.5, 0.6, 2.2, BOXY], [-150.0, 210.3, 0.45, 1.6, BOXY],
  // Garden of 128: roses at the end of its wood stack; its flowers are in landmarks/roadChalet.js.
  [-49.0, 166.1, 0.5, 1.6, EVERGREEN], [-48.4, 165.1, 0.75, 1.3, GOLD], [-47.6, 163.4, 0.6, 1.0, BOXY],
  [-34.6, 165.6, 0.6, 1.0, BOXY], [-33.2, 165.2, 0.65, 1.1, BOXY], [-31.8, 164.6, 0.6, 1.0, EVERGREEN], [-36.4, 164.9, 0.5, 0.8, BOXY],
  // Garden of 51 (Z48HXH, cNxKTe): phlox at the fence (its flowers are in landmarks/couventGarden.js), ivy behind the lean-to,
  // climbing roses along the concrete court, spindle trees to the east; laurel by the car port.
  [-95.4, -114.6, 0.6, 0.7, EVERGREEN], [-101.0, -113.1, 0.6, 0.7, EVERGREEN], [-99.8, -113.1, 0.5, 0.6, BOXY], [-98.4, -113.5, 0.5, 0.6, GOLD], [-95.6, -116.6, 0.6, 0.6, BOXY], [-102.4, -114.1, 0.7, 0.8, BOXY],
  [-102.6, -112.6, 0.6, 0.9, BOXY], [-101.6, -112.9, 0.5, 0.8, GOLD], [-103.9, -112.0, 1.0, 3.2, GOLD], [-105.65, -111.75, 1.05, 3.6, GOLD], [-103.3, -112.4, 0.8, 2.4, AUTUMN],
  [-91.6, -121.4, 0.8, 1.9, EVERGREEN], [-90.4, -121.6, 0.85, 2.0, EVERGREEN], [-89.2, -121.9, 0.8, 1.9, EVERGREEN], [-88.0, -122.1, 0.8, 1.7, BOXY], [-86.8, -122.0, 0.75, 1.5, AUTUMN],
  [-92.0, -123.4, 0.7, 2.7, EVERGREEN], [-88.6, -120.9, 0.6, 1.2, BOXY], [-86.6, -120.9, 0.6, 1.1, GOLD],
  [-84.6, -117.2, 0.5, 1.0, GOLD], [-84.7, -118.6, 0.55, 1.2, RED], [-84.4, -120.2, 0.9, 1.9, AUTUMN], [-83.2, -121.6, 1.1, 2.1, RED], [-82.6, -119.6, 0.9, 1.5, AUTUMN],
  [-93.2, -112.95, 0.45, 0.55, BOXY],
  // Planter before the veranda of 119: broom, lavender, sage.
  [262.3, 8.05, 0.5, 0.9, GOLD], [260.4, 8.6, 0.8, 1.5, AUTUMN], [259.4, 9.45, 0.55, 0.9, GOLD], [258.4, 9.5, 0.5, 0.75, EVERGREEN], [257.3, 9.55, 0.5, 0.7, AUTUMN], [256.3, 9.6, 0.45, 0.6, BOXY],
  // Bank before 2: hazel and spirea over the low wall.
  [247.4, 9.5, 1.1, 2.1, AUTUMN], [248.7, 9.9, 0.7, 1.2, GOLD], [246.4, 10.3, 0.8, 1.2, AUTUMN], [248.4, 10.9, 0.7, 0.9, BOXY],
  // Currant bushes and nettles of the bank of the red gate.
  [232.6, 19.2, 0.65, 0.85, FRESH], [235.7, 17.6, 0.5, 0.6, FRESH], [239.6, 16.4, 0.45, 0.5, FRESH], [241.3, 14.9, 0.5, 0.6, FRESH], [250.9, 7.4, 1.1, 1.8, BOXY],
  // Before 59: spruce sapling, lilac and tufts on the bank.
  [-61.2, -35.4, 0.9, 1.3, GOLD], [-59.4, -36.4, 0.8, 0.9, BOXY], [-62.6, -31.4, 1.1, 2.3, AUTUMN], [-72.6, -40.2, 0.7, 0.8, BOXY], [-73.6, -42, 0.6, 0.8, EVERGREEN], [-75.9, -40.4, 1.4, 3.4, GOLD],
  // Garden of 18: hornbeam hedge under the large panes (vhLdBV).
  [-85.83, -42.94, 0.75, 2.3, GOLD], [-85.4, -42.03, 0.85, 2.5, AUTUMN], [-85.21, -41.04, 0.8, 2.3, GOLD], [-84.78, -40.13, 0.85, 2.4, AUTUMN], [-84.58, -39.14, 0.8, 2.2, GOLD], [-84.16, -38.23, 0.8, 2.1, AUTUMN], [-83.96, -37.24, 0.75, 2.0, GOLD], [-83.54, -36.33, 0.7, 1.8, AUTUMN],
  // Yard of 49: geranium pots left out; vines and shrubs on the bank in front of its cellars, spruce and red shrubs of the border.
  [-78.6, -11.6, 0.6, 1.5, BOXY], [-77.4, -11.8, 0.65, 1.7, GOLD], [-76.2, -12.0, 0.6, 1.4, BOXY], [-75.1, -12.2, 0.55, 1.3, GOLD], [-79.3, -0.6, 0.9, 2.2, EVERGREEN], [-76.3, -0.8, 0.9, 2.3, EVERGREEN],
  // Garden of 57: holly by the post, currant bushes and weeds along the wire.
  // Chalet 105: russet shrubs before its small chalet, thicket of the bank along the lane.
  [-125.1, 200.4, 1.3, 2.7, RED], [-126.3, 202.3, 1.0, 1.9, RED], [-123.4, 201.3, 1.4, 3.4, AUTUMN], [-122.6, 199.4, 1.1, 2.6, GOLD],
  [-140.4, 197.9, 0.8, 1.3, AUTUMN], [-138.4, 199.9, 0.6, 1, GOLD], [-141.4, 197.4, 0.7, 1.1, GOLD],
  // Kitchen garden of 125 and garage 114 (WMmd_q, egeor5): raspberry canes, evergreen at the corner of the garage.
  [7.7, 82.2, 0.6, 1.3, AUTUMN], [7.9, 83.6, 0.65, 1.4, GOLD], [6.4, 81.5, 0.6, 1.2, AUTUMN], [0.9, 84.6, 0.7, 1.4, AUTUMN], [0.8, 87.2, 0.8, 1.5, EVERGREEN], [9.35, 93.35, 0.42, 1.6, EVERGREEN],
  [-5.5, 77.65, 0.35, 0.5, BOXY], [-4.7, 77.5, 0.35, 0.45, BOXY], [2.9, 94.7, 0.7, 1.4, GOLD], [2.3, 96.5, 0.8, 1.5, AUTUMN], [-1.2, 94.6, 0.6, 1.2, GOLD],
  [-124.3, 232.9, 1.2, 2.3, GOLD], [-122.6, 231.2, 1.3, 2.6, AUTUMN], [-125.2, 235.3, 1.1, 1.7, GOLD], [-120.4, 229.6, 1.3, 1.9, GOLD], [-120.2, 232.4, 1.2, 1.8, BOXY], [-122.4, 237.6, 1.1, 1.5, AUTUMN], // plum thicket of 160
  [-117.4, 247.9, 1.15, 1.8, GOLD], [-113.9, 251.4, 1.45, 2.4, BOXY], [-119.3, 245.6, 0.9, 1.2, AUTUMN], [-119.7, 247.1, 0.45, 0.8, AUTUMN], [-120.4, 244.7, 0.9, 1.0, BOXY], [-121.9, 242.9, 1.0, 1.2, AUTUMN], [-123.3, 241.1, 1.1, 1.5, BOXY], [-124.8, 239.3, 1.2, 1.7, BOXY], [-120.3, 242.7, 1.1, 1.3, BOXY], [-123.6, 238.0, 1.3, 1.6, AUTUMN], [-117.6, 241.6, 1.0, 1.2, BOXY], [-121.2, 243.8, 1.0, 1.3, BOXY], [-122.6, 242.0, 1.2, 1.6, BOXY], [-124.0, 240.2, 1.3, 1.9, GOLD], [-125.6, 238.3, 1.3, 2.1, GOLD], [-121.0, 241.6, 1.1, 1.4, AUTUMN], [-119.2, 243.3, 0.9, 1.1, BOXY], [-122.2, 239.6, 1.2, 1.5, BOXY], [-127.4, 236.2, 1.1, 1.6, BOXY], [-112.6, 252.7, 0.5, 0.9, GOLD], [-111.4, 253.3, 0.45, 0.7, RED], // garden of 159
  // Garden of 60, along the lane (PCRS, CWw02z).
  [-86.0, 40.3, 1.6, 2.7, BOXY], [-83.0, 41.0, 1.0, 1.5, BOXY], [-81.6, 39.7, 0.85, 1.3, AUTUMN], [-88.2, 41.9, 0.9, 1.4, BOXY], [-90.4, 41.7, 1.4, 2.0, AUTUMN], [-93.4, 42.4, 1.1, 1.6, BOXY], [-96.4, 42.9, 1.1, 1.7, BURGUNDY],
  [-98.6, 262.5, 0.55, 0.65, BOXY], [-99.9, 262.3, 0.45, 0.5, GOLD], [-94.9, 263.9, 0.4, 0.45, EVERGREEN], [-100.6, 263.35, 0.4, 0.5, GOLD],
  [-99.1, 263.75, 0.38, 0.5, EVERGREEN], [-97.9, 264.0, 0.42, 0.55, GOLD], [-96.6, 264.15, 0.36, 0.45, EVERGREEN], [-95.6, 264.3, 0.4, 0.5, GOLD], // bank of the fountain, Le Villard
  [-105.9, 221.2, 0.7, 1.1, BOXY], [-103.4, 230.2, 0.7, 0.9, BOXY], [-105.7, 228.4, 0.6, 0.8, GOLD],
  // Weeds inside the mesh of 16.
  [-115.6, -132.2, 0.7, 0.9, GOLD], [-117.4, -133.6, 0.8, 1.2, AUTUMN], [-119.6, -133.8, 0.8, 1.0, BOXY], [-116.4, -130.6, 0.6, 0.8, EVERGREEN],
  // Rust-leaved bush before house 172, brambles at the foot of shed 173.
  [97.3, -30.9, 1.3, 2.3, GOLD], [98.3, -30.4, 1.0, 1.7, AUTUMN], [92.6, -25.3, 0.5, 0.5, EVERGREEN], [93.4, -26.4, 0.55, 0.55, EVERGREEN],
  // Around garage 174: hedge behind the parking, shrubs of the bank up to 153.
  [-8.1, -55.6, 0.9, 1.5, EVERGREEN], [-11.4, -55.7, 1.0, 1.6, EVERGREEN], [-10.1, -55.2, 0.9, 1.4, EVERGREEN], [-12.4, -57.4, 1.0, 1.7, EVERGREEN],
  [-1.2, -62.6, 1.2, 1.9, EVERGREEN], [0.9, -62.4, 1.3, 2.0, BOXY], [3.0, -62.2, 1.3, 1.9, EVERGREEN], [5.1, -61.9, 1.3, 2.0, BOXY], [7.2, -61.5, 1.2, 1.8, EVERGREEN], [9.2, -61.2, 1.2, 1.8, BOXY],
  [3.4, -58.2, 1.1, 2.2, AUTUMN], [6.4, -57.6, 1.3, 2.8, RED], [13.2, -57.1, 1.3, 2.4, EVERGREEN], [15.4, -57.4, 1.0, 1.8, GOLD], [20.6, -57.3, 1.1, 1.7, BOXY], [24.2, -57.6, 1.2, 1.6, EVERGREEN], [27.6, -57.5, 1.2, 1.8, BOXY], [31.2, -57.3, 1.1, 1.6, GOLD],
  [-6.2, -45.6, 1.2, 2.2, BOXY], [-4.4, -44.4, 1.1, 1.9, AUTUMN], [-10.6, -46.6, 1.1, 2.3, GOLD],
  // House 3: thuja at the head of the lawn, bed along the road, red shrub beside the steps of the court.
  [-57.2, 271.8, 0.62, 0.95, BOXY], [-56.4, 271.8, 0.7, 1.1, EVERGREEN], [-55.6, 271.4, 0.55, 0.8, AUTUMN], [-54.9, 271.4, 0.62, 1, BOXY], [-54.1, 271.0, 0.7, 0.95, RED], [-53.3, 271.1, 0.55, 1.1, EVERGREEN], [-52.5, 270.6, 0.62, 0.8, BOXY], [-51.7, 270.7, 0.7, 1, AUTUMN], [-51.0, 270.2, 0.55, 0.95, GOLD],
  [-43.4, 271, 0.5, 0.8, RED], [-41.6, 272.5, 0.45, 0.7, AUTUMN], [-40.2, 284, 0.65, 1.3, RED], [-39.6, 281.4, 0.6, 1, BOXY],
  // Low grey cushions behind the white blocks of the drive opposite farm 22 (CGH9qL).
  [54.3, -55.05, 0.6, 0.55, BOXY], [55.9, -54.4, 0.65, 0.6, EVERGREEN], [57.4, -53.85, 0.6, 0.5, BOXY], [58.9, -53.35, 0.65, 0.6, EVERGREEN],
  // House 81: two russet shrubs above its drive.
  [-21.6, 137.4, 1.05, 1.45, AUTUMN], [-22.6, 139.3, 0.85, 1.05, AUTUMN],
  // Corner of the drive wall of 88, seen on the PCRS.
  [158.4, 187.1, 1.1, 1.5, GOLD], [159.8, 187.3, 0.9, 1.2, AUTUMN], // garden of chalet 135 (PCRS)
  [143.1, 203.5, 1.25, 2.7, BOXY], [151.7, 215.4, 0.75, 1.9, BOXY], [152.2, 216.3, 0.6, 1.5, GOLD], [157.5, 213.6, 0.6, 1.5, AUTUMN], [149, 218.3, 0.9, 2.7, BURGUNDY], // chalet 88 (NzDP1L, ddJnDV)
  // La Croix: young sallow and brambles below the guard, in front of the cross (photographs of 2018).
  [-486.7, -684.3, 0.8, 2.3, BOXY], [-485.4, -683.6, 0.5, 1.1, EVERGREEN], [-490.2, -681.4, 0.6, 1.0, BOXY], [-490.0, -679.2, 0.5, 0.8, GOLD],
  [-39.2, 165.2, 0.45, 0.55, BOXY], [-40.4, 165.6, 0.45, 0.5, EVERGREEN], [-38.0, 164.6, 0.45, 0.55, BOXY],
];

/** Hue byte of the baked foliage (0 green, 0.6 yellow-green, 0.8-0.98 orange, 1 dark red) and brightness of a shrub. */
export const shrubTone = (shade) =>
  ({ [EVERGREEN]: [0.02, 0.15], [BOXY]: [0.3, 0.45], [AUTUMN]: [0.86, 0.35], [FRESH]: [0.32, 1.35], [GOLD]: [0.68, 0.7], [RED]: [0.97, 0.12], [BURGUNDY]: [1, 0.2], [PLUM]: [1, 0.05], [THICKET]: [0.66, 0.02] })[shade];

// Surveyed trees recognised on the panoramas: x, z, type (0 conifer, 1 broadleaf, 3 almost leafless,
// 4 weeping willow, 5 cherry and 6 apple tree nearly bare, -1 none), hue, brightness, crown if the survey is wrong, height of the trunk without a branch.
const RECOGNIZED = [
  [-71.4, 260.6, -1, 0, 0], // stands on the crown of the bank, see GARDEN_TREES (Wg7TZo, VDHGHQ)
  // Electricity and telephone poles that the LiDAR took for slim trees: seen as such on the panoramas and the PCRS.
  [-6.6, 31.4, -1, 0, 0], [110.6, 133.4, -1, 0, 0], [73.4, 98.6, -1, 0, 0], [141.8, 246.8, -1, 0, 0], [-191.8, -122.8, -1, 0, 0], [-263.4, -142.6, -1, 0, 0], [-314.6, -0.6, -1, 0, 0], [-414.6, 183.4, -1, 0, 0],
  [46.6, -52.6, 3, 0.7, 0.6, 3.6], // young tree already bare above the boulders of the drive (xyOp_p)
  [-79.5, -103.1, 10, 0.6, 1.0], // ash at the end of the sheds below the car park, no fir (V9nlIK)
  [-92.8, -89.2, -1, 0, 0], [-94.8, -90.2, -1, 0, 0], [-97.2, -98.8, -1, 0, 0], [-89.4, -93.4, -1, 0, 0], // roof of the grey shed taken for bushes, tree 2 m off: see GARDEN_TREES
  // Fruit tree beside the cypress of the oak garage (G5ee0bgW), apple trees before the house of the bend (DhIYWcqh).
  [119.6, 102.3, 5, 0.86, 0.9], [-61.8, 223.2, 6, 0.8, 1.2], [-66.6, 225.4, 6, 0.62, 1.2], [-70.8, 224.7, 6, 0.7, 1.1],
  // Mound before the workshop of the yellow house: dead grass, no bush (fjIb4oYf).
  [-99.8, -136.8, -1, 0, 0], [-100.2, -137.8, -1, 0, 0], [-100.8, -139.2, -1, 0, 0], [-103.2, -139.2, -1, 0, 0],
  // Golden row below the Villard, round its big walnut (Upavv7).
  [-97.8, 197.2, -1, 0, 0], [-97.8, 201.2, -1, 0, 0], [-97.8, 203.2, -1, 0, 0], [-100.8, 205.8, -1, 0, 0], [-106.6, 198.6, 10, 0.75, 1.5], // see GARDEN_TREES
  [-98.8, 206.2, 1, 0.74, 1.3], [-100.8, 207.8, 10, 0.3, 1.2], [-105.9, 213.4, 1, 0.76, 1.3], [-104.9, 210, 1, 0.72, 1.3], [-102.7, 219.6, 6, 0.8, 1.2],
  [-119.6, 201.6, 3, 0.7, 1.1], [-115.9, 200.7, 10, 0.2, 1],
  [60.6, -45.4, 3, 0.7, 0.6, 3.4], // bare ash at the end of the dry-stone wall of the lane (lALM4H, CGH9qL)
  [-35.4, -66.6, 3, 0.8, 0.5, 7.5], [-125.4, -137.4, 0, 0.4, 0.5, 9], // tall ash already bare over the lane of 97 (oIJib9, rIJnm9); big spruce behind 16 (PCRS)
  [12.6, 83.4, -1, 0, 0], [-6.6, 73.4, -1, 0, 0], [132.6, 172.6, -1, 0, 0], // see GARDEN_TREES
  [16.6, 104.6, 6, 0.4, 0.9], [9.7, -27.8, -1, 0, 0], // tall tree already bare over the lane of 125, old cherry by its log shed (egeor5, kfnzgX)
  [-142.6, 145, -1, 0, 0], [-138.6, 146.6, -1, 0, 0], [-137.8, 140.2, -1, 0, 0], [-134.8, 141.8, -1, 0, 0], [-134.2, 142.8, -1, 0, 0], // one old apple tree, see GARDEN_TREES
  [-139.4, -6.6, 10, 0.72, 1.5], [-144.6, 3.4, 10, 0.68, 1.3], [-135.4, 5.4, 10, 0.74, 1.5], [-143.9, -24.1, 10, 0.72, 1.4], [-128.7, -10.6, 10, 0.68, 1.4], // golden ashes below shed 48 (yUX9ug, MMMds5)
  [49.4, 124.6, 10, 0.34, 0.6, 5.5], // garden of 6
  [91, -39.3, 6, 0.75, 0.75, 3.4], // gnarled apple tree at the corner of garage 92 (_jaqCO)
  [-119, 226.9, 6, 0.55, 1.25, 7], // fruit tree before the barn of 160, yellow and airy (duNlDw)
  [-153.8, -91.2, -1], [-154.8, -91.8, -1], [-156.2, -91.2, -1], // lawn west of 147 (VGW7u47o)
  [-51.8, 33.8, -1], // birch at the foot of the stair of 7, on no panorama
  [-69.8, -36.8, -1], [-66.2, -37.2, -1], // before the shed 59, whose garden is open
  // Only meadow stands along the east wall of garage 141.
  [134.8, 1.2, -1], [134.2, 2.2, -1],
  [105.8, 39.8, -1, 0, 0, 0], // on the felt of the garage of chalet 72
  [-30.2, 67.8, -1, 0, 0], [-29.2, 68.8, -1, 0, 0], // birches before the hay barn 9, on no panorama
  [-161.2, 207.2, -1, 0, 0], // before the south side of garage 26, on no photograph
  [-52.6, 62.6, -1, 0, 0], [-44.8, 58.2, -1, 0, 0], [-45.2, 56.8, -1, 0, 0], [-45.8, 55.8, -1, 0, 0], [-48.2, 61.2, -1, 0, 0], // garden of garage 4: thuja and hedge drawn from the panoramas
  [-103, 133.8, -1, 0, 0], // spruce before the barn of cinder blocks, on no photograph
  [-159.4, -67.4, -1, 0, 0], [-152.6, -70.6, -1, 0, 0], [-144.7, -68.2, -1, 0, 0], [-147.2, -68.2, -1, 0, 0], // round the deck chalet: its blue spruce and its cherry stand elsewhere (0NAm4D, CdxSmu)
  [-194.8, -70.4, -1, 0, 0], // before the solar collector of house 93, on no photograph
  // Red gate: shrubs that stood on the place of the chalet and of its court, leafless ash and birch of December on the slope, see GARDEN_TREES.
  [-193.2, -98.2, -1, 0, 0], [-195.8, -101.8, -1, 0, 0], [-198.2, -101.8, -1, 0, 0], [-202.2, -89.8, -1, 0, 0], [-206.1, -91.4, -1, 0, 0], [-197.5, -90.1, -1, 0, 0], [-214.6, -92.6, 3, 0.5, 0.6, 5], [-222.8, -115.1, 3, 0.6, 0.6, 5], [-211, -121.4, -1, 0, 0], [-205.2, -122.8, -1, 0, 0],
  // Around the farm with crossed balconies: broad leafy crowns where the photographs of December 2026 show old pruned fruit trees and a walnut, see GARDEN_TREES.
  [51.8, -25.3, -1, 0, 0], [56.9, -21.5, -1, 0, 0], [46.4, -24, -1, 0, 0], [77.2, -20.3, -1, 0, 0], [65.2, -15.8, -1, 0, 0], [40.6, -22.4, 6, 0.55, 0.5, 4.2], [64.2, -13.8, -1, 0, 0], [73.4, -11.4, -1, 0, 0], [66.8, -9.2, -1, 0, 0], [50.1, -10.7, -1, 0, 0],
  // Around house 80: large maples and a hazel where the photographs of December 2026 show old fruit trees and one thin shrub, see GARDEN_TREES.
  [0.6, 60.2, -1, 0, 0], [5.6, 71.4, -1, 0, 0], [-10.6, 60.6, -1, 0, 0], [-4.8, 48.8, -1, 0, 0], [-15.8, 53.8, -1, 0, 0], [-17.8, 53.2, -1, 0, 0], [19.4, 58.6, 6, 0.5, 0.55], [17.4, 64.6, 6, 0.55, 0.5],
  [-67.6, -68.5, -1, 0, 0], // ash in the shed of house 96: see GARDEN_TREES
  [143.5, 92.1, 6, 0.5, 0.8, 4.8], [148.8, 96.8, -1, 0, 0], // chalet 164: old apple tree in its ring of stones
  // Chalet 72: old apple trees of its drive and of the orchard to the west; a parasol, a felled tree and the last bushes of a meadow mown since then.
  [125.8, 68.8, 6, 0.5, 0.8, 5.2], [75.4, 69.4, 6, 0.5, 0.8, 7], [81.2, 68.2, 6, 0.55, 0.75, 5.6], [79.4, 81.4, 6, 0.5, 0.8, 7], [92.6, 82.6, 6, 0.5, 0.85, 6], [78.6, 60.6, 6, 0.5, 0.8, 7.5], [83.4, 38.6, 6, 0.5, 0.8, 7],
  [87.4, 13.4, -1, 0, 0], [85.8, 16.8, -1, 0, 0], [93.8, 19.2, -1, 0, 0], [95.8, 17.8, -1, 0, 0], [102.2, 21.2, -1, 0, 0], [96.8, 23.8, -1, 0, 0], [107.2, 18.2, -1, 0, 0], [106.2, 18.8, -1, 0, 0], // cables and kitchen garden below the road
  [130.2, 70.2, -1, 0, 0], [119.4, 76.6, -1, 0, 0], [54.6, 42.6, -1, 0, 0], [64.6, 58.6, 6, 0.5, 0.8, 7], [60.6, 45.4, 6, 0.5, 0.8, 7], [90.8, 38.2, -1, 0, 0], [118.2, 47.8, -1, 0, 0], [119.2, 46.8, -1, 0, 0], [120.2, 45.8, -1, 0, 0],
  // House 71: pieces of crowns, woodpiles and parked things that the LiDAR took for bushes; its real trees are in GARDEN_TREES.
  [171.8, 54.2, -1, 0, 0], [173.2, 56.8, -1, 0, 0], [173.8, 54.8, -1, 0, 0], [169.2, 53.8, -1, 0, 0], [169.8, 52.2, -1, 0, 0], [171.2, 51.8, -1, 0, 0], [174.2, 53.8, -1, 0, 0], [171.8, 56.2, -1, 0, 0], [170.2, 55.8, -1, 0, 0], [173.2, 52.8, -1, 0, 0], [175.8, 52.8, -1, 0, 0],
  [152.8, 46.2, -1, 0, 0], [158.8, 50.8, -1, 0, 0], [149.8, 47.2, -1, 0, 0], [154.2, 46.8, -1, 0, 0], [157.2, 48.8, -1, 0, 0], [148.2, 49.2, -1, 0, 0], [156.2, 48.2, -1, 0, 0], [155.2, 47.8, -1, 0, 0], [148.8, 44.2, -1, 0, 0], [148.8, 43.2, -1, 0, 0], [152.6, 52.6, -1, 0, 0], [157, 77.4, -1, 0, 0], [159.2, 70.8, -1, 0, 0], [158.2, 70.2, -1, 0, 0], [173.8, 68.8, -1, 0, 0], [175.8, 66.2, -1, 0, 0], [179.8, 63.2, -1, 0, 0], [169.4, 67.4, -1, 0, 0], [175.2, 68.2, -1, 0, 0], [175.4, 71.2, -1, 0, 0],
  [160.2, 41.2, -1, 0, 0], [163.2, 35.8, -1, 0, 0], [162.2, 35.2, -1, 0, 0],
  [176.5, 32.5, -1, 0, 0], [181, 35, -1, 0, 0], [-102.8, 206.8, -1, 0, 0], [80.8, 67.2, -1, 0, 0], // old apple trees of its yard and two others, drawn once: see GARDEN_TREES
  [123.3, 12.3, -1, 0, 0], // lawn beside the chalet at the bend
  [132.6, 52.6, 6, 0.45, 0.85, 5.6], [123.4, 50.6, 6, 0.5, 0.8, 7.6], // old apple trees of the meadow below it (photographs of December 2026)
  [146.8, 164.2, -1, 0, 0], [145.2, 163.2, -1, 0, 0], [150.2, 163.2, -1, 0, 0], [149.8, 162.2, -1, 0, 0], // orchard of chalet 135: apple trees, not bushes
  [182.4, 131.9, -1, 0, 0], [200.6, 143.4, 4, 0.8, 0.9, 7.5], // chalet 31: the birches are planted below, weeping birch behind it
  [188, 93.2, -1, 0, 0], [169.8, 102.2, -1, 0, 0], [170.8, 101.2, -1, 0, 0], [195.3, 112.8, 6, 0.5, 0.85, 5.4], [191.8, 113, 6, 0.45, 0.85, 5.8], // chalet 121: nothing before its north side, old apple trees beside its terrace (photographs of December 2026)
  [168.6, 143.4, -1, 0, 0], // roof of the log cabin beside n° 40, taken for a tree by the LiDAR
  [157.4, 160.6, -1, 0, 0], [157.8, 153.8, -1, 0, 0], [156.2, 153.8, -1, 0, 0], [153.8, 154.8, -1, 0, 0], [161.8, 155.8, -1, 0, 0], // felled before the house with the iron balconies (December 2026)
  [168.6, 173.4, 3, 0.85, 0.9, 3.6], [168.6, 182.6, 3, 0.8, 0.9, 6], // nearly bare on the slope behind them
  [150.3, 136.3, 3, 0.5, 0.6, 2.2], // thin bare shrub under the lane of house n° 40 (photograph of December 2026)
  [67.9, -74.6, -1, 0, 0], [68.8, -67.2, -1, 0, 0], [65.3, -65.8, -1, 0, 0], [72.6, -61.6, -1, 0, 0], // garden west of the larch chalet: its two pines are in GARDEN_TREES
  [-47.2, -99.7, -1, 0, 0], [-41.2, -99.8, -1, 0, 0], [-63.7, -94.9, 2, 0.4, 0.8, 4], [-41.8, -87.2, -1, 0, 0], [-53.8, -80.2, -1, 0, 0], // house 97: larches behind it, spruce at the corner of the meadow, thujas on the east
  [-75.4, -140.2, -1, 0, 0], [-72.2, -128.2, -1, 0, 0], [-66.6, -128.6, 6, 0.7, 0.85, 1.9], [-69.2, -144.2, 6, 0.7, 0.85, 1.9], [-58.5, -129.7, -1, 0, 0], [-60.2, -125.2, -1, 0, 0], [-60.8, -136.8, -1, 0, 0], [-57.2, -135.2, -1, 0, 0], [-58.8, -124.2, -1, 0, 0], [-61.2, -132.8, -1, 0, 0], [-56.2, -133.2, -1, 0, 0], [-58.8, -135.2, -1, 0, 0], [-62.2, -123.2, -1, 0, 0], [-62.2, -125.2, -1, 0, 0], [-69.2, -108.2, -1, 0, 0], // meadow side of the big yellow house: two pollards, nothing before the steps
  [120.6, -26.6, -1, 0, 0], [124.8, -32.8, -1, 0, 0], [125.2, -33.8, -1, 0, 0], [116.9, -34.4, -1, 0, 0], [122.3, -39.7, -1, 0, 0], [111.2, -31.8, -1, 0, 0], [125.8, -36.8, -1, 0, 0], [124.6, -46.6, 10, 0.75, 0.9, 3.3], // barn 77: trees felled (MOIe4V, October 2024), open west side, ash before it
  [57.2, -69.8, -1, 0, 0], [57.8, -71.2, -1, 0, 0], [56.4, -80.8, -1, 0, 0], // house 54: gallery free of trees; its ash is in GARDEN_TREES
  [-102.6, 54.6, -1, 0, 0], [-106.2, 67.8, -1, 0, 0], // farm 126: tree set beside its pool in GARDEN_TREES, rail of the lane taken for a shrub
  // Chalet 73: a great ash, not a bush, before the south front; car, trampoline and long shed taken for shrubs.
  [75.4, -54.6, -1, 0, 0], [84.8, -49.7, -1, 0, 0], [67.3, -72.5, -1, 0, 0], [92.8, -61.8, -1, 0, 0], [94.2, -67.2, -1, 0, 0], [96.2, -67.2, -1, 0, 0], [85.8, -54.2, -1, 0, 0], [90.8, -55.2, -1, 0, 0], [63.8, -48.2, -1, 0, 0], [65.2, -51.2, -1, 0, 0],
  // Chalet 74 (n35vUb, Pus67R): low fruit tree nearly bare below the drive, dogwood in SHRUBS; cars and a wood store taken for shrubs.
  [121.2, 146.2, 6, 0.1, 0.85, 3], [122.8, 128.8, -1, 0, 0], [141.2, 137.8, -1, 0, 0], [127.8, 147.2, -1, 0, 0], [127.2, 146.2, -1, 0, 0], [140.8, 124.8, -1, 0, 0], [141.8, 123.2, -1, 0, 0],
  [-140.8, 166.1, -1, 0, 0], // ash on the footbridge of house 103: see GARDEN_TREES
  [-41.4, 98.6, -1, 0, 0], [-44.8, 86.5, -1, 0, 0], // larch and young tree above the yard of house 8: see GARDEN_TREES
  [-77.8, 300.2, -1, 0, 0], [-77.2, 301.2, -1, 0, 0], // read on the roofs of 41, where its garden half stands
  [-47.8, 247.2, -1, 0, 0], [-65.8, 289.2, -1, 0, 0], // clipped cone of house 130: see SHRUBS; shrub under a roof below 42
  // Orchard below barn 13 (pnQHj0, 0NAm4D, g8488f): old cherry tree nearly bare, golden fruit trees along the drive.
  [-86.7, -59.2, -1, 0, 0], [-79.9, -79.4, -1, 0, 0], [-82, -76.4, -1, 0, 0], [-73.9, -67.9, -1, 0, 0], // yard and track before the pale chalet
  [-135.4, -74.6, -1, 0, 0], [-121.4, -77.4, 1, 0.5, 1, 6], [-126.8, -73.2, -1, 0, 0], [-126.8, -74.8, -1, 0, 0], [-125.2, -71.8, -1, 0, 0], [-124.8, -72.8, -1, 0, 0],
  [-136.2, -34.2, -1, 0, 0], [-133.8, -33.2, -1, 0, 0], [-134.8, -28.2, -1, 0, 0], [-129.8, -23.8, -1, 0, 0], [-128.8, -23.2, -1, 0, 0], [-130.8, -24.8, -1, 0, 0], [-137.2, -41.2, -1, 0, 0], // plots and shed below 46, open ground (PCRS, DJI_0114)
  [-106.2, -16.8, -1, 0, 0], [-109.8, -14.8, -1, 0, 0], [-106.8, -17.8, -1, 0, 0], // foot of the stair of 170, open ground (KVqp8K)
  [195.3, 112.8, 1, 0.84, 0.9], [191.8, 113, 1, 0.8, 0.85], [184.6, 128.6, -1, 0, 0], // orange cherries before the terrace of 121, golden ash on the drive of 31 (BGK_W6, PCRS): see GARDEN_TREES
  [240.6, 97.4, -1, 0, 0], [241.8, 102.8, -1, 0, 0], [246.6, 108.6, -1, 0, 0], [250.6, 98.6, 1, 0.56, 0.95, 6], // end of the car park of the church (8mpWlK, PCRS): see GARDEN_TREES
  [-29.4, -3.4, -1, 0, 0], [-28.6, -11.4, 1, 0.6, 0.9, 5.4], [7.4, 11.4, -1, 0, 0], // golden cherry on the wall before the town hall, thicket of ashes below its car park: see GARDEN_TREES
  // Garden east of the car park (jtmMMu): golden apple tree, one with russet leaves, round evergreen by the fence.
  [22.2, 3.8, -1, 0, 0], [22.2, 6.2, -1, 0, 0], // rows of the kitchen garden, taken for bushes by the survey
  [13.0, 17.4, 1, 0.78, 1.0, 5.8], [8.2, 18.3, 1, 0.92, 0.7, 4.6], [18.7, 12.0, 1, 0.25, 0.75, 4.2],
  // Orchard between the town hall and 154 (LqfyHs, n21lfl, PCRS): old apple trees turning gold; no birch in it nor in the garden.
  [-33.4, -34.6, 1, 0.66, 0.9, 6], [-33.4, -27.4, 1, 0.68, 0.95, 6], [-28.8, -23.4, 1, 0.7, 0.95, 5.4], [-27.8, -19.8, -1, 0, 0], [-27.8, -33.6, -1, 0, 0], [-22.8, -34.9, -1, 0, 0],
  [-18.2, -34.8, -1, 0, 0], [-17.2, -32.8, -1, 0, 0], [-13.2, -30.2, -1, 0, 0], [-24.8, -15.2, -1, 0, 0], [-17.8, -37.2, -1, 0, 0], [-11.8, -29.8, -1, 0, 0], [-7.8, -30.2, -1, 0, 0],
  [-41.4, -1.4, -1, 0, 0], // great lilac in front of 149, no tree: see SHRUBS
  [-36.75, -55.75, -1, 0, 0], // on the gravel in front of the block shed, Route du Couvent
  [-122.2, 235.2, 1, 0.66, 0.85, 5.2], // plum thicket beside the yard of the barn 160
  [-136.6, 245.4, -1, 0, 0], // the thujas of the barn 117: see GARDEN_TREES
  [-147.2, 231.8, 10, 0.62, 0.9], [-145.2, 234.2, 10, 0.6, 0.95], [-146.2, 233.2, 10, 0.66, 0.9], [-145.2, 228.2, -1, 0, 0], [-144.2, 227.8, -1, 0, 0], [-143.2, 227.2, -1, 0, 0], // young ashes below the street (iW2WS_80)
  [-143.4, 230.6, -1, 0, 0], // a tall laurel, no tree: see SHRUBS
  [-71.9, 298.7, 9, 0.5, 1, 6.5], [-68.6, 293.4, 1, 0.3, 0.75, 4.6], [-74.6, 295.4, 1, 0.42, 0.8, 5.5], [-73.2, 298.6, -1, 0, 0], // terrace of farm 42: golden cherry and two greener trees (rkezi0, PCRS)
  [-63.4, 304.6, 6, 0.62, 0.55, 5.6], [-70.6, 300.6, -1, 0, 0], // apple tree above the reed fence of 41; the cherry stood in the roof of the shelter: see GARDEN_TREES
  [133.4, 199.4, -1, 0, 0], // grew through the woodshed
  [15.2, 168.8, -1, 0, 0], // stood against the wall of the bend: the thicket begins 4 m lower
  [70.6, 209.4, -1, 0, 0], [74.6, 211.4, -1, 0, 0], // behind the tunnel below 84: see GARDEN_TREES
  [-46.6, 204.6, 5, 0.62, 0.3, 9.6], // old cherry tree below the Maison du Villard, almost bare
  [-104.6, 229.4, -1, 0, 0], // read in the middle of the lane, 79:2
  [-101, 261, -1, 0, 0], // a concrete post that the survey took for a tree, corner of 1
  [-123, 263, 5, 0.95, 0.5], // old cherry tree over the wood heap of 1
  [137, -5, 0, 0.3, 0.4, 8.5], // tall spruce above garage 141
  [273.4, 13.4, 3, 0.75, 0.5], // ash by the workshop of 119
  [238.8, 63.8, -1, 0, 0], [272.8, 59.2, 0, 0.35, 0.6], // not a tree but a lamp on the church bank; fir of the cemetery
  [233, 19.7, -1, 0, 0], [230, 21.7, -1, 0, 0], [236.6, 12.6, -1, 0, 0], // bank of the red gate: see GARDEN_TREES
  [248.6, 10.6, -1, 0, 0], // spruce below 119, 2 m off: see GARDEN_TREES
  [117.3, 181.8, -1], [117.2, 167.2, -1], [118.2, 178.2, -1], // the firewood along the farm track, taken for bushes by the survey
  [217.4, 28.6, -1], [212, 29.2, -1], [225.75, 33.75, -1], [231, 41, 12, 0.76, 1.3, 7.5], [233, 47, 12, 0.72, 1.3, 7], [239, 51, 12, 0.78, 1.35, 7], // birches of the chapel bend
  [144.8, 171.8, -1, 0, 0], [145.8, 170.8, -1, 0, 0], [137.8, 164.2, -1, 0, 0], [137.8, 166.2, -1, 0, 0], // lawn of 135
  [143, 203.4, -1, 0, 0], [156.6, 230.6, 7, 0.42, 0.75, 9], [163.4, 231.4, 7, 0.5, 0.95, 7.5], [171.4, 222.6, 0, 0.4, 0.75, 6], [184.6, 228.6, -1, 0, 0],
  [193.4, 234.6, -1, 0, 0], [203.4, 242.6, -1, 0, 0], [200.6, 256.6, -1, 0, 0], [209.5, 251.3, -1, 0, 0], [213.4, 285.4, -1, 0, 0], [165.3, 246.8, -1, 0, 0], [157.6, 233.6, -1, 0, 0], // felled since 2024 (photographs of Christmas 2026)
  [214.6, 280.6, 3, 0.5, 0.9, 8], [161.4, 264.6, 10, 0.6, 0.85], [192, 296.7, 10, 0.55, 0.8], [171.2, 247.8, -1, 0, 0], [195.8, 285.2, -1, 0, 0], [172.2, 258.8, -1, 0, 0], // bare ash before farm 101, ashes below the road, two stacks of firewood
  [182.2, 236.2, -1, 0, 0], [179.8, 236.8, -1, 0, 0], [183.2, 237.8, -1, 0, 0], [178.8, 233.8, -1, 0, 0], [177.8, 234.8, -1, 0, 0], [183.8, 234.2, -1, 0, 0], // piles of firewood, not shrubs: see meadowShed.js
  [16.6, 157.4, -1, 0, 0], // a clump in GARDEN_TREES
  [142.2, 215.3, 3, 0.55, 0.6], [155.4, 216.6, 3, 0.9, 0.2], // garden of 88
  [50.8, 61.3, -1, 0, 0], [46.2, 65.2, -1, 0, 0], [36.3, 48.6, -1, 0, 0], [34.5, 52.6, -1, 0, 0], // shrubs of 34: see GARDEN_TREES
  [31.4, 56.6, -1, 0, 0], // over the drive of 124, a row of low maples: see GARDEN_TREES
  [-78.6, -117.4, -1, 0, 0], [-105.4, -111.4, -1, 0, 0], [-107.4, -151.4, -1, 0, 0], [-123.4, -148.6, -1, 0, 0], [-106.5, -142.5, -1, 0, 0], // around 51; two clumps of ash with several stems: see GARDEN_TREES
  // Road of the Villard: bare clumps where the survey made one round crown, dark on the drone photograph (mx39Ie, MeJbSR, rLwbxr, hYf_ws).
  [-180.6, 155.4, -1, 0, 0], [-185.4, 145.4, -1, 0, 0], [-177.4, 112.6, -1, 0, 0], [-198.6, 98.6, -1, 0, 0], [-205.8, 123.3, 5, 0.9, 0.8], [-218.6, 119.4, 3, 0.7, 0.8], [-212, 125.3, 3, 0.75, 0.75],
  [-202.6, 169.4, 10, 0.42, 1.0], [-212.6, 173.4, 10, 0.38, 0.9], [-211.4, 179.4, 10, 0.5, 1.0], [-195.4, 170.6, 3, 0.6, 0.9], [-185.4, 180.6, 10, 0.56, 1.0], [-204.6, 192.6, 10, 0.46, 0.95],
  [-167, -75, 5, 0.2, 0.3], // cherry tree beside 70
  [91, 221, 5, 0.2, 0.3], [65.3, 213.3, -1, 0, 0], [61.8, 217.2, -1, 0, 0], [81.2, 214.2, 3, 0.85, 0.45], [91, 237, 3, 0.7, 0.6], [75, 211, 1, 0.8, 0.8], [71.2, 209, 1, 0.5, 0.6], // gardens of 84
  [37, 219, 3, 0.6, 0.4], [31, 211, 3, 0.4, 0.4], [53, 195, 3, 0.4, 0.6], [21, 189, 3, 0.45, 0.6], [19, 197, 1, 0.45, 0.6],
  [-77, -45, 1, 0.84, 0.8], [-57, -33, 0, 0.3, 0.4], // above 59
  [199, 57, -1, 0, 0], [198.9, 63.4, 12, 0.6, 0.85, 6.5], // birches behind 83 (8mpWlK), see GARDEN_TREES
  [191.9, 53, 10, 0.42, 0.95], // ashes in several stems behind cabin 45
  [192.6, 68.6, 5, 0.2, 0.3], [178.6, 81.4, 6, 0.2, 0.3], [179.8, 78, -1, 0, 0], [186.7, 64.2, 3, 0.7, 0.6], // old fruit trees and thin wood below the balcony of 120
  [41.4, 81.4, 5, 0.42, 0.5, 6], [45.8, 86.8, 3, 0.45, 0.5, 3], [34.6, 76.6, 6, 0.42, 0.7, 7], // old cherry and apple trees above the road (FCRIUO, ZxNboC, PCRS)
  [-161.4, 152.6, 3, 0.5, 0.5, 9], [-151.4, 159.4, 3, 0.5, 0.6, 4], // bare ash below the road of the Villard (5wmX4b)
  [83.4, -36.6, 5, 0.8, 0.9, 6.5], // cherry above the lane, a few golden leaves left (lALM4H)
  [-0.2, 139.8, 10, 0.78, 1.2, 9], [0.8, 137.2, -1, 0, 0], // golden ash over the gravel lane beside 81 (J7e8L2, PCRS)
  [54.6, -11, -1, 0, 0], [34.6, -33.4, 10, 0.86, 1.1], [41.8, -39.2, -1, 0, 0], [40.8, -40.2, -1, 0, 0], [39.2, -41.8, -1, 0, 0], [43.2, -38.2, -1, 0, 0], [35.8, -43.2, 10, 0.86, 1], [33.2, -42.8, -1, 0, 0], [31.2, -42.2, -1, 0, 0], [37.8, -42.8, -1, 0, 0], // hazels of the garden beside the rescue centre, coppery clump above (KS8TqF, 1pC0OY): see GARDEN_TREES
  [-125.4, 178.6, -1, 0, 0], [-139.5, 168.2, 3, 0.5, 0.7], // old ash at the edge of the road, nearly bare (hfUy0L): see GARDEN_TREES
  [-185.4, 112.6, -1, 0, 0], [-177.4, 112.6, 3, 0.72, 0.4, 7], [-192.6, 104.6, -1, 0, 0], [-198.6, 98.6, 3, 0.7, 0.35, 6], // bare thicket at the top of the bank (NEwsx0)
  [-215, -117, 3, 0.3, 0.6], [-193, -117, 6, 0.6, 0.35], [-225.4, -128.6, 3, 0.8, 0.8], // hill of 109
  [-190.6, -142.6, 1, 0.62, 1], [-192.6, -152.6, 1, 0.64, 0.95], // golden ash of 109
  [73.8, 179.8, -1, 0, 0], // nothing in front of 82
  [10.6, -55.4, -1, 0, 0], [-11.4, -44.6, -1, 0, 0], [-14.6, -34.6, -1, 0, 0], // around garage 174: see GARDEN_TREES
  [41.25, 4.25, -1, 0, 0], // a young pine beside the forecourt of 133: see GARDEN_TREES
  [95.4, -7.4, 0, 0.3, 0.35, 4.6], // spruce behind the information boards
  [26.6, -17.4, -1, 0, 0], [33.2, -14.6, -1, 0, 0], // small red fruit tree and a post above the containers: see GARDEN_TREES
  [39.4, -14.6, 3, 0.72, 0.6, 4.2], // thin tree behind the arched shelter
  [5.4, 141.4, -1, 0, 0], [-1.8, 143.2, -1, 0, 0], // in the gravel lane beside 81: see GARDEN_TREES; no second bush on its lawn
  [-44.6, 163.4, 1, 0.45, 0.62, 6.2], // apple tree of 128
  [-31.4, 145.4, -1, 0, 0], [-75.4, 136.6, 3, 0.5, 0.8, 8], [-77.4, 126.6, 3, 0.55, 0.8, 6], // the dead spruce above the drive of 81 was felled; old bare trees behind 134 (photograph 4 of Christmas 2026)
  [-122.4, -94.2, -1, 0, 0], [-118.9, -91.8, -1, 0, 0], // the creeper of the garden fence behind barn 13, see doubleBarn.js
  [180.6, 34.6, -1, 0, 0], // the apple tree of 122, 4 m off: see GARDEN_TREES
  // South road: tall ashes and lime below the lane, half gold; a red cherry in its bend (28ns-g, 8BRO0G, SiJxNk).
  [-42.6, 319.4, 10, 0.44, 0.62, 11], [-38.6, 330.6, 10, 0.56, 0.75, 10], [-39.7, 336.7, 10, 0.36, 0.55, 11], [-38.6, 340.6, 10, 0.5, 0.65, 10], [-47.8, 306.2, 5, 0.98, 0.6, 5],
  [-38.2, 306.2, 9, 0.98, 0.55, 3.6], [-26.8, 335.2, 10, 0.75, 1, 3.4], [-27.8, 334.2, 10, 0.7, 0.95, 3.4], [-28.8, 333.2, 10, 0.66, 0.9, 3.8], [-33.4, 360.6, 10, 0.6, 0.85],
  // Slender birches and ashes under the parapet, nearly bare; round ashes on the slope above, turning gold (RHSLML, xgnfkM, WWUuCk, nbk61Q).
  [28.6, 341.4, 10, 0.78, 1, 3.6], [33.4, 351.4, 10, 0.7, 0.9, 4], [46.6, 347.4, 3, 0.8, 0.9, 5], [50.6, 353.4, 3, 0.8, 0.8, 5.6], [55.4, 352.6, 3, 0.86, 0.9, 5], [52.6, 358.6, 10, 0.8, 0.9, 6],
  [47.4, 364.6, 10, 0.74, 0.9, 6.4], [87.4, 347.4, 10, 0.44, 0.62, 11], [82.6, 335.4, 10, 0.54, 0.7, 11], [67.6, 337.7, 10, 0.68, 0.9, 6.6], [63.7, 337.2, 3, 0.6, 0.6, 6.4], [66.6, 303.4, 10, 0.72, 0.95],
  [74.6, 304.6, 10, 0.76, 0.95], [19.4, 315.4, 3, 0.4, 0.8, 4.4], [83.4, 372.6, 3, 0.8, 0.9, 5.6], [80.6, 365.4, 10, 0.82, 0.95, 6.4], [92.6, 377.4, 10, 0.8, 0.9, 4.6], [112.3, 326.3, 10, 0.6, 0.8],
];
// Thickets that the survey cut into bushes, drawn again in GARDEN_TREES: x and z from, x and z to.
const THICKETS = [[-200, 93, -183.5, 108.2]]; // thorns and old fruit trees over the bend of the road (MeJbSR, kDzd7j)
export function recognizedTree(x, z) {
  if (THICKETS.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) return { type: -1 };
  const found = RECOGNIZED.find((t) => Math.hypot(t[0] - x, t[1] - z) < 1.2);
  return found && { type: found[2], hue: found[3], bright: found[4], crown: found[5], bole: found[6] };
}

// Trees of the panoramas that the survey missed: x, z, height, crown, hue, brightness, type (1 if missing), height of the trunk without a branch.
export const GARDEN_TREES = [
  // Old field tree on the crown of the bank above the sunk containers of Le Villard (Wg7TZo, VDHGHQ).
  [-69.6, 259.2, 6.2, 5.2, 0.5, 0.85, 11],
  // Two ashes with several stems over the fork of the tracks above the convent, the first nearly bare (vVhsOc, S1Rk1U, PCRS).
  [-107.6, -153.4, 13.5, 9.5, 0.62, 0.70, 3], [-107.0, -153.1, 12.0, 8.5, 0.66, 0.75, 3], [-108.1, -152.9, 12.6, 8.5, 0.50, 0.95, 3], [-107.4, -154.1, 11.6, 8.0, 0.58, 0.70, 3], [-108.3, -153.7, 10.8, 8.0, 0.56, 0.75, 3], [-106.5, -153.8, 10.6, 8.4, 0.46, 1.05, 10],
  [-121.6, -150.2, 12.0, 10.0, 0.66, 1.15, 10], [-121.0, -149.8, 11.0, 8.6, 0.70, 1.10, 3], [-122.1, -149.7, 10.6, 8.4, 0.64, 0.95, 3],
  // Road of the Villard: bare clumps below it, thicket over its bend (see RECOGNIZED).
  [-181.0, 155.0, 9.4, 6.6, 0.66, 0.80, 3], [-180.4, 154.4, 9.2, 6.0, 0.70, 0.80, 3], [-179.8, 153.5, 8.6, 6.4, 0.44, 1.05, 10], [-181.8, 155.7, 8.0, 5.8, 0.80, 0.80, 3], [-182.8, 156.9, 5.2, 5.0, 0.85, 0.70, 5],
  [-185.6, 145.4, 9.8, 6.4, 0.44, 1.05, 3], [-185.0, 146.2, 9.0, 6.0, 0.50, 1.00, 3], [-186.2, 144.4, 9.4, 6.2, 0.40, 1.05, 10], [-184.4, 147.6, 8.0, 5.4, 0.55, 0.90, 3],
  [-189.0, 105.0, 8.2, 6.6, 0.92, 0.70, 5], [-191.2, 102.2, 7.4, 6.0, 0.90, 0.62, 5], [-193.6, 99.0, 6.6, 5.4, 0.95, 0.60, 5], [-196.0, 96.4, 5.8, 4.8, 0.90, 0.62, 5], [-189.6, 98.8, 7.6, 5.8, 0.80, 0.62, 6], [-185.6, 102.4, 7.4, 6.0, 0.88, 0.62, 5], [-192.8, 95.8, 5.6, 4.6, 0.80, 0.70, 3], [-189.6, 87.9, 8.4, 6.8, 0.60, 0.75, 6],
  [-88.7, -95, 5.3, 4.8, 0.52, 0.95, 10], // lawn below the sheds of the car park (PCRS)
  [50.0, -12.5, 5.6, 4.6, 0.5, 0.8, 11], [54.1, -12.9, 4.8, 3.6, 0.46, 0.75, 10], [56.2, -12.2, 4.4, 3.2, 0.52, 0.8, 10], // garden beside the rescue centre (KS8TqF, PCRS)
  [39.6, -41, 11, 6, 0.88, 1, 10], [41.7, -39.2, 10.4, 5.4, 0.84, 1.05, 10], [43.4, -37, 9.6, 5, 0.9, 1, 10], // coppery clump below house 129 (1pC0OY)
  [198.2, 54.2, 16.5, 5.6, 0.6, 0.95, 12], [201.8, 56.4, 19, 6.4, 0.64, 1, 12], [198.4, 58.4, 17.5, 5.6, 0.56, 0.95, 12], // clump of birches behind 83 (8mpWlK)
  [-122.2, 177.1, 12, 10, 0.72, 0.9, 3], // old ash above the hairpin (hfUy0L)
  // Le Villard, beside shed 111: old golden cherry, golden maples, the round walnut behind them (Upavv7, rDE76t, p7W26U).
  [-101.4, 198.6, 8.2, 6.6, 0.6, 1.0, 10], [-99.4, 206.2, 7, 5, 0.5, 1.2, 10], [-103.4, 207, 14, 9.5, 0.56, 0.75, 11],
  [56.0, -82.0, 9.4, 5.5, 0.5, 0.8, 3], // ash with several stems north of house 54 (photographs 105 and 122 of Christmas 2026)
  [-145.2, 228.2, 4.4, 2.8, 0.45, 0.95, 10], [-143.4, 227.2, 3.9, 2.6, 0.5, 0.9, 10], [-135.1, 243.7, 8.4, 4.4, 0.82, 1.6, 0], [-132.8, 245.3, 7.6, 4.2, 0.86, 1.5, 0], [-137.2, 246.6, 9, 4.4, 0.8, 1.6, 0], [-131.2, 243.2, 4.4, 3.4, 0.84, 1.6, 0], [-134.3, 247.4, 10.5, 5.2, 0.55, 1, 10], // great thujas grown together below barn 117, an ash above them (L4sGqdo5)
  [167.4, 231.6, 13.5, 6.4, 0.5, 1, 2], [171.8, 259.6, 6.4, 3.4, 0.5, 0.9, 3], [174.2, 262.4, 5.4, 2.8, 0.45, 0.85, 3], // larch beside the great pine of the bend
  [-163.8, -68.5, 11, 4.4, 0.05, 1.1, 0], [-152.2, -71.1, 9, 6.8, 0.74, 1.2, 10], // blue spruce before the deck chalet, golden cherry of its drive (0NAm4D, CdxSmu)
  [-48.3, -99.5, 8.3, 4.6, 0.4, 0.75, 2], [-41.5, -100.4, 6.9, 5.0, 0.55, 0.7, 0], [68.7, -68.3, 7.7, 3.7, 0.55, 0.5, 7], [64.6, -66.2, 6.6, 3.2, 0.6, 0.5, 7], // pines between house 54 and the larch chalet (December 2026)
  // Red gate: spruce of the bed on the road, blue spruce and a slimmer one by the drive, bare shrub at the rail fence.
  [-193.92, -99.3, 5.4, 3.5, 0.5, 0.42, 0], [-202.2, -90.4, 6.4, 3.3, 0.1, 0.6, 0], [-206.8, -91.9, 5.0, 1.9, 0.25, 0.42, 0], [-198.4, -90.6, 2.3, 1.7, 0.6, 0.55, 3],
  // Old pruned fruit trees before the farm with crossed balconies and its workshop, walnut at the corner of its parking.
  [61.7, -22.6, 5.2, 4.2, 0.5, 0.55, 6], [53.8, -27.3, 4.4, 3.0, 0.55, 0.5, 6], [51.8, -28.3, 3.8, 2.8, 0.5, 0.55, 6], [54.9, -23.1, 3.6, 3.0, 0.5, 0.55, 6], [41.7, -28.2, 5.4, 4.2, 0.52, 0.5, 6], [45.0, -26.9, 3.8, 3.0, 0.52, 0.5, 6], [37.8, -29.6, 5.0, 3.8, 0.52, 0.5, 5], [69.6, -17.6, 4.6, 4.4, 0.5, 0.55, 6], [63.4, -12.6, 4.2, 3.4, 0.5, 0.55, 6], [74.9, -24.4, 12.2, 8.2, 0.72, 0.6, 3],
  // Old pruned fruit trees below house 80, thin shrub above its concrete wall.
  [4.2, 61.0, 3.4, 2.6, 0.5, 0.55, 6], [7.4, 63.2, 3.2, 2.8, 0.55, 0.5, 6], [6.1, 70.8, 4.6, 3.6, 0.5, 0.55, 6], [-10.6, 61.4, 7.6, 5.6, 0.6, 0.5, 5], [-2.9, 49.15, 2.3, 1.1, 0.6, 0.6, 3],
  [-67.3, -72.2, 6.2, 3.2, 0.8, 0.7, 3], // ash behind the shed of house 96
  [-80.13, -78.28, 6.6, 6.4, 0.45, 0.8, 6], // old apple tree before the pale chalet (photographs of December 2026)
  [148.6, 94.7, 3.3, 2.6, 0.85, 0.85, 3], [147.4, 95.3, 2.6, 1.8, 0.85, 0.8, 3], // bare shoots round the hearth of chalet 164
  // Old apple and plum trees round house 71 (photographs of December 2026, PCRS), ash beside the lane.
  [153, 50.3, 6.4, 9.2, 0.45, 0.85, 6], [158.3, 76.9, 5, 5.2, 0.45, 0.8, 6], [169.7, 56.2, 4.2, 4.2, 0.45, 0.95, 6], [172.7, 56, 3.4, 2.6, 0.45, 0.9, 6], [175.9, 55.4, 4.6, 4.2, 0.45, 0.95, 6], [178, 57.6, 4.4, 4, 0.45, 0.9, 6], [179.8, 78, 8.2, 4.8, 0.6, 1, 1],
  [146, 163.9, 3.7, 4.3, 0.5, 0.9, 6], [146.9, 165.1, 3.4, 3.2, 0.5, 0.85, 6], [150.4, 162.7, 2.4, 1.8, 0.5, 0.8, 6], // below the north side of chalet 135 (photograph of December 2026)
  [147.4, 130.7, 2.1, 1.7, 0, 0.8, 7], [149.1, 132.4, 1.25, 1.5, 0, 0.8, 7], // two mountain pines under the rockery of house n° 40
  // Before the house with the iron balconies: pine, birches of the hollow, sparse shrub above the garden (photographs of December 2026).
  [182.2, 128.1, 9.2, 3.8, 0.8, 1, 12], [182.9, 127.4, 8.4, 3.2, 0.8, 1, 12], [181.7, 128.9, 7.8, 3.2, 0.76, 1, 12], // clump of birches before chalet 31, golden on BGK_W6 (photographs of December 2026, PCRS)
  [172.4, 98.9, 3.3, 3.2, 0.85, 0.9, 3], [174.3, 99.3, 3, 2.8, 0.8, 0.9, 3], // bare shrubs of the kitchen garden of chalet 121
  [163.3, 161.6, 3.3, 2.5, 0, 0.9, 7], [154.3, 141.7, 4.6, 4.2, 0.75, 0.7, 6],
  [-102.9, 56.1, 5.6, 4.2, 0.3, 0.9, 1], // beside the pool of 126 (PCRS, DJI_0118)
  [76, -55.5, 8.6, 7.2, 0.35, 0.95, 10], [84.5, -50.5, 2.9, 2.4, 0.4, 0.8, 1], [67.9, -74.6, 4.6, 2.6, 0.5, 1, 7], [70.2, -47.6, 4.2, 2.6, 0.6, 1, 6], // garden of chalet 73 (OwuV7a, CGH9qL, lALM4H, cxYDtN)
  [146.2, 170.4, 4.7, 4.2, 0.45, 0.95, 9], [143.9, 171, 3.6, 3, 0.55, 0.9, 6], [138, 165.4, 4.4, 4, 0.55, 1, 5], // lawn of 135 (ukx_m7, Pus67R)
  [184, 226.8, 7, 5.6, 0.75, 0.9, 5], // meadow of 88 (NzDP1L, Kj05x7, PCRS)
  [-140.2, 143.2, 7.4, 9.4, 0.3, 0.9, 5], // old apple tree already bare on the meadow under the houses 115 (_2NmiT9)
  [-139.5, 168.2, 4.4, 2, 0.6, 0.8, 10], // young ash behind house 103 (dzDnfx, nmGYeJ)
  [-42, 94.2, 12.7, 8.4, 0.75, 0.75, 2], [-35.8, 95.9, 6, 3.3, 0.45, 0.95], // golden larch and young tree below house 61 (DJI_0118, PCRS)
  [-133.4, -77.6, 9.4, 7.4, 0.95, 0.5, 5], [-124.3, -78.6, 5, 3.6, 0.55, 0.95], [-127.9, -78.4, 4.4, 3.4, 0.68, 1], // fruit trees before the white shed of barn 13, see RECOGNIZED
  [-107.95, -17.75, 2.6, 1.5, 0.05, 0.35, 0], // clipped fir at the corner of 170 (MMMds5, KVqp8K)
  [15.7, 156.7, 6.2, 4.6, 0.52, 0.95, 1], [16.1, 156.3, 6.9, 5, 0.56, 0.95, 1], [16.4, 156.8, 5.7, 4.4, 0.5, 0.95, 1], // maple above the stop of Rue Prairie
  [-28.4, -27.4, 8, 5.4, 0.7, 0.95], [-29.5, -29.8, 7.4, 5, 0.66, 0.9], [-31, -33, 6.6, 4.6, 0.7, 0.9], // orchard below 154, see RECOGNIZED
  [-30.4, -4.3, 9.4, 8.2, 0.6, 0.9, 9], // golden cherry on the wall before the town hall (LqfyHs, 2iQTcb, V0HAc4)
  // Thicket of young ashes below the car park, small apple tree in the garden behind it (jtmMMu, XFRXG_, PCRS).
  [10.0, 6.2, 7.2, 3.8, 0.7, 0.95, 10], [8.8, 6.7, 6.6, 3.2, 0.62, 0.9, 10], [7.1, 7.1, 7.0, 3.6, 0.74, 0.95, 10], [5.8, 7.6, 6.0, 3.0, 0.66, 0.9, 10], [4.6, 8.7, 5.0, 3.0, 0.72, 0.9, 10], [15.0, 15.6, 3.3, 2.3, 0.74, 0.95],
  [243, 95, 10, 9, 0.62, 1], [247, 107.4, 6.4, 6, 0.52, 0.85], [253.4, 108, 6.6, 5.6, 0.68, 0.85], // ashes and elder below the presbytery
  [217.5, 26.4, 16.9, 8.4, 0.33, 0.62, 0, 2.4], [222.1, 26.1, 12.6, 7.2, 0.33, 0.6, 0, 3.8], // two spruces above the stone wall of the crossroads, trunks bare over the lane (wpDFqY, Z56dnu, PCRS)
  [9.6, 140.2, 15.5, 11, 0.62, 0.8], // great ash east of the gravel lane beside 81 (qzf7yZ)
  [26.2, -20.3, 4.6, 3.6, 0.92, 0.45], [37.2, -18.4, 7.4, 4.2, 0.74, 0.6, 3], [35.6, -17, 4.2, 2.8, 0.88, 0.5], // garden above the containers (KS8TqF)
  [-137.4, 200.9, 7.4, 1.8, 0.48, 0.9, 3], [-139.4, 199.2, 6.2, 1.6, 0.6, 0.9, 3], // young ashes above the lane of 160
  [-80.2, 0.3, 4.3, 2.2, 0.25, 0.5, 0], // young spruce in the border of the yard of 49 (LazO7P)
  [41.2, 3.1, 4.7, 2.8, 0.4, 0.6, 7], // young pine beside the forecourt of 133
  [-3.5, 77.1, 7.2, 3.6, 0.6, 1, 12], // birch at the foot of the shed 36
  [7.3, 85.3, 4.8, 4.4, 0.5, 1.05], [2.4, 88.4, 4, 3, 0.52, 1], // kitchen garden of 125
  [12.4, 78.3, 8.4, 3.8, 0.5, 0.6, 10], [14.9, 79.2, 10, 4.6, 0.62, 0.7, 10], [14.5, 77.2, 7.6, 3.4, 0.46, 0.6, 10], [10.1, 75.6, 6.6, 4, 0.55, 0.65, 10], [16.4, 83.8, 9, 4.4, 0.68, 0.75, 10], // ashes on the crest of the bank (WMmd_q)
  [16.8, 81, 14, 8.4, 0.7, 0.8, 3], // tall tree already bare above the lane of 125 (kfnzgX, PCRS)
  [-6.3, 70.6, 14, 8, 0.45, 1.05, 10], // ash up the bank of the lane fountain (VnzVAU)
  [132.6, 172.6, 5.6, 4.6, 0.25, 0.5, 11], // apple tree still green before chalet 135 (UlsyIO)
  [10.2, -24.4, 4.8, 5, 0.98, 1.15, 1], // red shrub behind the Yodine (KS8TqF, Sc-tHg)
  [-6.3, 100, 4.6, 3.6, 0.36, 0.5], [-3.5, 99.6, 4.8, 3.4, 0.42, 0.5], // orchard below 125
  [-27.2, 66.9, 5.6, 4.4, 0.62, 0.7], // ash against the east end of the hay barn 9
  // Thicket west of house 154, Route du Couvent (rIJnm9, oIJib9): lilac, ash and plum grown together.
  [-37.6, -47.4, 6.6, 5.2, 0.52, 0.45], [-41, -47.2, 7.2, 5, 0.42, 0.6], [-44.6, -47.3, 7.8, 5.4, 0.6, 0.4], [-38.2, -43.2, 7, 5.4, 0.46, 0.5],
  [-44.8, -43, 8.2, 6, 0.5, 0.45], [-38.6, -38.6, 6.4, 5.2, 0.4, 0.4], [-43.4, -38.4, 7.4, 6, 0.56, 0.5],
  [-74.4, 308.4, 7.2, 4.2, 0.55, 0.7, 0], [-73.2, 298.6, 5.6, 5.4, 0.85, 0.7], // cypress and maple in the upper garden of 41
  [17.2, 173.6, 6, 5, 0.45, 0.5, 3], [22.5, 179.5, 8.5, 7.5, 0.5, 0.5], [27.5, 181.5, 8, 7, 0.56, 0.5], // thicket under the bend of the D89B
  // Fruit trees before the west wall of 84, on the photograph of Christmas 2026.
  [66.5, 211.6, 5, 4.4, 0.2, 0.3, 6], [64.3, 212.7, 3.6, 3.4, 0.2, 0.35, 6], [64.5, 204.8, 2.8, 2.6, 0.2, 0.3, 6],
  // Behind the tunnel and the log store below 84: thuja, two apple trees in yellow leaf.
  [72.7, 207.6, 5, 4.6, 0.6, 0.75], [76.3, 212.3, 5.4, 5.4, 0.68, 0.85],
  [-56.4, 206.3, 4.4, 5, 0.6, 0.3, 5], [-46.5, 199.1, 4.6, 5.6, 0.55, 0.4, 5], // cherry trees below the Maison du Villard
  [31.2, 56.9, 3.4, 3.6, 0.92, 0.15], [33.4, 54.4, 3, 3.2, 0.92, 0.2], // drive of 34
  [36.2, 48.2, 4.2, 3.4, 0.62, 0.85], [35.3, 51, 2.8, 2.8, 0.95, 0.1],
  // Bank below 88 (88:0, 88:1): hazel at the corner, two sumacs, a rowan and an old bare plum tree.
  [134, 205.8, 4.2, 3.8, 0.42, 0.6], [144.1, 216.4, 3.1, 2.8, 0.99, 0], [147.6, 220, 3.4, 2.8, 0.99, 0], [150.5, 219.1, 5.2, 4.2, 0.6, 0.5, 3],
  // Behind the log shed 155: walnut over the second pile, plum trees, young spruce.
  [139.4, 180.8, 8.6, 8.8, 0.74, 0.75], [143.6, 184.2, 6, 5, 0.5, 0.35], [147.5, 187.6, 9, 4.2, 0.1, 0.4, 0],
  [-102.7, 219.6, 5.2, 4.6, 0.72, 0.4], [-105.9, 213.4, 4.6, 4.2, 0.6, 0.45], [-109.9, 215.2, 6.2, 5.2, 0.18, 0.3], // orchard above the garden of 57
  [-102.4, 227.5, 2.8, 2.3, 0.05, 0.15, 1], [-107.9, 219.9, 2.2, 1.9, 0.2, 0.3, 1], // holly and laurel of the same garden
  [-100.7, 239.8, 6.2, 4.4, 0.62, 0.7, 3], // young ash of 79:2
  [-122.7, 256.8, 7.2, 5, 0.12, 0.5, 0], [-124.8, 254.6, 6.6, 4.4, 0.36, 0.6], // thuja and ash by the rail before 1
  // Overgrown garden between 78 and garage 141: spindle tree, elder, old apple trees.
  [122.8, -0.9, 3.3, 3.4, 0.66, 0.6], [119.4, -1.9, 4.4, 3.8, 0.6, 0.8], [131.6, -5.6, 6.4, 6, 0.74, 0.8],
  [-46.25, 276.4, 3.3, 1.7, 0.1, 0.45, 0], // thuja on the lawn of 3
  [-55.2, 256.2, 9.5, 8.4, 0.66, 0.35], // walnut over the shed 44 (VDHGHQ, PCRS)
  [-64.1, 321.2, 10, 9.8, 0.8, 0.12, 3], // old pear tree over the lane below 41 (z9s3lG)
  [72.6, -13.6, 10.4, 8.4, 0.62, 1.15, 10], [76.2, -12.2, 7.6, 5.6, 0.66, 1.1, 10], // the walnut trees west of barn 53, golden in October (hBUe91, WLxfRa, LiDAR)
  [48.6, 120.8, 7.6, 6, 0.2, 0.9, 5], // old cherry tree at the corner of 6, a few green leaves left (CTnuSr)
  // Around 2 and 119: apple tree at the corner of the house, spruce behind, golden cherry over the steps.
  [251.3, 9.7, 5.4, 5.8, 0.72, 0.6, 6], [249.5, 8.4, 14, 5.6, 0.1, 0.4, 0], [246.9, 9.6, 5.2, 4.2, 0.82, 0.75],
  // Row of old fruit trees on the bank of the red gate, yellow in October; ash trees of the meadow behind them (F1sfrJ, i7LLT1, 6ysgMG).
  [230.7, 18.9, 5.6, 4.4, 0.7, 1.35, 11, 1.2], [233.8, 18.2, 6, 4.8, 0.72, 1.4, 11, 1.4], [237.5, 16.45, 6.2, 4.6, 0.75, 1.35, 10, 1.6], [237.75, 15.6, 5.8, 3.6, 0.72, 1.2, 3], [238.8, 15.5, 6, 3.8, 0.78, 1.4, 11, 1.7], [240.9, 13.95, 5.2, 3.6, 0.7, 1.2, 3], [242.05, 14.15, 5.6, 4.4, 0.76, 1.35, 11, 1.4],
  [235.9, 9.4, 10.5, 8.5, 0.56, 1.05, 10], [232.4, 10.6, 9, 6.6, 0.6, 1, 10],
  [176.5, 32.5, 5.6, 6.2, 0.34, 0.7, 6], [181, 35, 6, 7.2, 0.34, 0.6, 6], // old apple trees in the yard of 122
  [187.7, 35.9, 7.2, 6, 0.7, 1.05, 10], [191.3, 47.2, 13.5, 8, 0.62, 0.55, 0], // old golden pear tree in front of cabin 45, spruce behind it (OA9K5Q, OAoi3F, GlJtp4)
  // Weeping willow over the fountain.
  [261.4, 16.4, 11.6, 11.6, 0.18, 1.12, 4],
  [-104.75, -113.05, 11.5, 3.6, 0.2, 0.5, 0], // spruce at the head of the garden of 51
  // Route du Couvent before 154 and 174: birch, ash in several stems, weeping willow; sumac and hazel by the parking.
  [-12.8, -47, 10.6, 7.4, 0.72, 1, 12], [-9.2, -44.3, 9.6, 7, 0.55, 0.5, 3], [-8.6, -44.8, 8.2, 5.2, 0.56, 0.6], [-7.2, -45.4, 7.4, 5, 0.66, 0.5, 3],
  [-11.3, -55.2, 4, 3.4, 0.05, 0.2], [-9.4, -54.6, 3.3, 2.8, 0.03, 0.12], [-11.8, -58.6, 3.2, 3, 0.06, 0.2], // lilac at the corner of 174
  [-12, -36.4, 9.4, 8.8, 0.4, 1, 4],
  [-71.9, 298.7, 6.3, 4.6, 0.7, 0.8, 5], // cherry tree beside the shelter of 41
  // Croix de Feissons (valleedebozel.com): two Scots pines whose limbs reach the fence, spruces against them.
  [-492.2, -672.9, 10.3, 5.6, 0.45, 0.8, 7], [-484.7, -672.4, 9.4, 4.4, 0.3, 0.5, 0], [-484.2, -682.9, 8.8, 5.6, 0.55, 0.7, 7], [-484.2, -679.2, 6.5, 3.2, 0.2, 0.6, 0],
  // Beech copse around the cupule stone: poles behind its sign, taller trees around.
  [-1258.5, -374.8, 6.7, 3.2, 0.67, 0.64, 8], [-1258.5, -368.7, 10.4, 4.7, 0.84, 0.94, 8], [-1265.4, -366.0, 15.2, 8.3, 0.46, 0.90, 8], [-1261.3, -371.2, 9.7, 4.8, 0.48, 0.82, 8],
  [-1262.3, -370.3, 8.1, 3.5, 0.67, 0.56, 8], [-1263.5, -369.5, 8.5, 4.5, 0.27, 0.41, 8], [-1256.9, -372.0, 7.0, 3.5, 0.40, 0.55, 8], [-1263.0, -367.4, 14.3, 7.9, 0.33, 0.65, 8],
  [-1255.4, -371.9, 10.0, 5.1, 0.34, 0.68, 8], [-1265.3, -367.7, 8.4, 3.7, 0.41, 0.58, 8], [-1262.0, -364.5, 9.7, 4.5, 0.61, 0.98, 8], [-1257.2, -370.4, 10.2, 4.8, 0.57, 0.59, 8],
  [-1255.7, -375.1, 14.1, 6.9, 0.71, 0.96, 8], [-1259.3, -372.6, 7.7, 3.2, 0.46, 0.43, 8], [-1263.5, -364.7, 6.6, 3.5, 0.23, 0.83, 8], [-1256.5, -368.8, 7.9, 4.4, 0.75, 0.44, 8],
  [-1259.8, -366.6, 7.3, 4.0, 0.58, 0.65, 8], [-1250.5, -361.6, 15.6, 8.3, 0.49, 0.68, 8], [-1245.6, -369.6, 12.9, 6.1, 0.25, 0.78, 8], [-1255.0, -360.3, 14.9, 6.6, 0.59, 0.46, 8],
  [-1244.5, -364.5, 12.9, 6.6, 0.47, 0.94, 8], [-1247.8, -363.4, 15.0, 7.8, 0.24, 0.90, 8], [-1246.9, -373.0, 12.8, 6.5, 0.79, 0.94, 8],
];
