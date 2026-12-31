import { compacted, thinGrid } from "./groundThinning.js";
import { carParkEdits } from "./carPark.js";
import { villardYardEdits } from "./villardYard.js";
import { halfHipBarnEdits } from "./halfHipBarn.js";
import { boulderYardEdits, boulderYardPatches } from "./boulderYard.js";
import { peachChaletEdits, peachChaletPatches } from "./peachChalet.js";
import { tulipChaletEdits, tulipChaletPatches } from "./tulipChalet.js";
import { virageYardEdits, virageYardPatches } from "./virageYard.js";
import { barnYardEdits } from "./barnYard.js";
import { bendCornerEdits } from "./bendCorner.js";
import { stepChaletEdits } from "./stepChalet.js";
import { garageTerraceEdits } from "./garageTerrace.js";
import { blockHouseEdits, blockHousePatches } from "./blockHouse.js";
import { balconyFarmEdits, balconyFarmPatches } from "./balconyFarm.js";
import { firChaletEdits, firChaletPatches } from "./firChalet.js";
import { twinGarageEdits, twinGaragePatches } from "./twinGarage.js";
import { lanceChaletEdits, lanceChaletPatches } from "./lanceChalet.js";
import { loggiaTerraceEdits, loggiaTerracePatches } from "./loggiaTerrace.js";
import { yellowHouseEdits, yellowHousePatches } from "./yellowHouse.js";
import { longFarmEdits, longFarmPatches } from "./longFarm.js";
import { chaletDriveEdits, chaletDrivePatches } from "./chaletDrive.js";
import { fireStationEdits } from "./fireStation.js";
import { terraceChaletEdits, terraceChaletPatches } from "./terraceChalet.js";
import { condaminesEdits, condaminesPatches } from "./condamines.js";
import { driveHouseEdits, driveHousePatches } from "./driveHouse.js";
import { drivewayHouseEdits, drivewayHousePatches } from "./drivewayHouse.js";
import { orchardYardEdits, orchardYardPatches } from "./orchardYard.js";
import { irisWallEdits, irisWallPatches } from "./irisWall.js";
import { laneGarageEdits, laneGaragePatches } from "./laneGarage.js";
import { stoneGardenEdits, stoneGardenPatches } from "./stoneGarden.js";
import { limedHouseEdits, limedHousePatches } from "./limedHouse.js";
import { carParkChaletEdits, carParkChaletPatches } from "./carParkChalet.js";
import { loggiaChaletEdits } from "./loggiaChalet.js";
import { solarChaletEdits, solarChaletPatches } from "./solarChalet.js";
import { presbyteryEdits, presbyteryPatches } from "./presbytery.js";
import { roadChaletEdits, roadChaletPatches } from "./roadChalet.js";
import { boardedHouseEdits, boardedHousePatches } from "./boardedHouse.js";
import { latticeHouseEdits, latticeHousePatches } from "./latticeHouse.js";
import { bendFarmEdits, bendFarmPatches } from "./bendFarm.js";
import { diamondEdits, diamondPatches } from "./diamondChalet.js";
import { ironEdits, ironPatches } from "./ironChalet.js";
import { hipBarnEdits, hipBarnPatches } from "./hipBarn.js";
import { carvedChaletEdits, carvedChaletPatches } from "./carvedChalet.js";
import { rustRoofFarmEdits, rustRoofFarmPatches } from "./rustRoofFarm.js";
import { laneBankEdits, laneBankPatches } from "./laneBank.js";
import { rowTerraceEdits, rowTerracePatches } from "./rowTerrace.js";
import { terraceFarmEdits, terraceFarmPatches } from "./terraceFarm.js";
import { basinHouseEdits, basinHousePatches } from "./basinHouse.js";
import { barnRowEdits, barnRowPatches } from "./barnRow.js";
import { lowerLaneEdits, lowerLanePatches } from "./lowerLane.js";
import { paleChaletEdits, paleChaletPatches } from "./paleChalet.js";
import { crossedFarmEdits, crossedFarmPatches } from "./crossedFarm.js";
import { bridgeEdits, bridgePatches } from "./bridgeChalet.js";
import { fretworkEdits, fretworkPatches } from "./fretworkChalet.js";
import { blackGableEdits } from "./blackGableHouse.js";
import { workshopEdits } from "./carpentryWorkshop.js";
import { cinderBarnEdits } from "./cinderBarn.js";
import { oakGarageEdits, oakGarageFloors, oakGaragePatches } from "./oakGarageChalet.js";
import { blockGarageEdits, blockGaragePatches } from "./blockGarage.js";
import { fourBasinsEdits, fourBasinsPatches } from "./fourBasinsGarage.js";
import { laneHutEdits } from "./laneHut.js";
import { laneShedEdits } from "./laneShed.js";
import { longShedEdits } from "./longShed.js";
import { shelterGarageEdits } from "./shelterGarage.js";
import { cossaireEdits, cossairePatches } from "./cossaireGarage.js";
import { heartHouseEdits, heartHousePatches } from "./heartBalconyHouse.js";
import { washHouseEdits } from "./washHouse.js";
import { yellowLaneEdits, yellowLanePatches } from "./yellowLaneHouse.js";
import { villardChapelEdits, villardChapelPatches } from "./villardChapel.js";
import { verandaHouseEdits, verandaHouseFloors, verandaHousePatches } from "./verandaHouse.js";
import { deckChaletEdits, deckChaletPatches } from "./deckChalet.js";
import { pinkHouseEdits, pinkHousePatches } from "./pinkHouse.js";
import { squaredLogEdits } from "./squaredLogChalet.js";
import { driveRockeryEdits, driveRockeryPatches } from "./driveRockery.js";
import { larchChaletEdits, larchChaletPatches } from "./larchChalet.js";
import { larchCubeEdits, larchCubePatches } from "./larchCube.js";
import { redGateEdits, redGatePatches } from "./redGate.js";
import { larchHouseEdits, larchHousePatches } from "./larchHouse.js";
import { saletteRowEdits, saletteRowPatches } from "./saletteRow.js";
import { laneHouseEdits, laneHousePatches } from "./laneHouses.js";
import { churchYardEdits, churchYardPatches } from "./churchYard.js";
import { orangeHouseEdits, orangeHousePatches } from "./orangeHouse.js";
import { schoolStreetEdits, schoolStreetPatches } from "./schoolStreet.js";
import { villageCornerEdits, villageCornerPatches } from "./villageCorner.js";
import { slopeHouseEdits, slopeHousePatches } from "./slopeHouse.js";
import { josephGardenEdits, josephGardenPatches } from "./josephGarden.js";
import { laneRowEdits, laneRowPatches } from "./laneRow.js";
import { gardenHouseEdits, gardenHouseFloors, gardenHousePatches } from "./gardenHouse.js";
import { southRoadEdits, southRoadPatches } from "./southRoad.js";
import { bendHouseEdits, bendHouseFloors, bendHousePatches } from "./bendHouse.js";
import { churchParking, evenGroundPatches, evenGrounds } from "./evenGrounds.js";
import { farmEndEdits, farmEndPatches } from "./farmEnd.js";
import { hayBarnEdits, hayBarnPatches } from "./hayBarn.js";
import { villardGardenEdits, villardGardenPatches } from "./villardGarden.js";
import { couventGardenEdits, couventGardenPatches } from "./couventGarden.js";
import { hallYardEdits } from "./hallYard.js";
import { villageHallEdits } from "./villageHall.js";
import { waysideEdits, waysidePatches } from "./wayside.js";
import { terraceHouseEdits } from "./terraceHouseYard.js";
import { fountainEdits } from "./fountainCorner.js";
import { loftYardEdits } from "./loftYard.js";
import { virageBasinEdits, virageBasinPatches } from "./virageBasin.js";
import { roadFountainEdits } from "./roadFountain.js";
import { logShedEdits } from "./logShedYard.js";
import { busBarnEdits, busBarnPatches } from "./busBarn.js";
import { solarFarmEdits } from "./solarFarm.js";
import { rockWallEdits } from "./rockWall.js";
import { SALETTE_GRID, saletteEdits } from "./salette.js";

export const clamp = (value, lower = 0, upper = 1) => Math.min(upper, Math.max(lower, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function inBox(b, x, z) {
  return x >= b[0] && z >= b[1] && x <= b[2] && z <= b[3];
}

export function edgeDist(b, x, z) {
  return Math.min(x - b[0], b[2] - x, z - b[1], b[3] - z);
}

export const terrainGrids = new Map();

let currentGeo = null;
// Box and spatial grid around the roadside patches: points outside it skip their loop, and points
// inside only check patches overlapping their 16 m cell (preserving exact roadsideTerrain order).
let roadsideBounds = null;
let roadsideGrid = null;
const ROADSIDE_CELL = 16;

export function setGridContext(geo) {
  currentGeo = geo;
  roadsideBounds = null;
  roadsideGrid = null;
}

export function getGridContext() {
  return currentGeo;
}

export function resetRoadsideBounds() {
  roadsideBounds = null;
  roadsideGrid = null;
}

export function decodeGradBytes(bytes, entry) {
  const { w, h } = entry;
  const heights = new Float32Array(w * h);
  const scale = entry.scale || 10;
  const offset = entry.offset ?? 1250;
  if (entry.codec === "grad" || entry.codec == null) {
    // Lossless "grad" codec: each 16-bit sample is predicted by west + north - north-west and the
    // zigzag residual (mod 65536) is stored as a plane of low bytes followed by a plane of high bytes.
    const n = w * h;
    const values = new Int32Array(n);
    for (let j = 0, i = 0; j < h; j++) {
      for (let c = 0; c < w; c++, i++) {
        const z = bytes[i] | (bytes[n + i] << 8);
        const residual = (z >>> 1) ^ -(z & 1);
        const predicted =
          j === 0
            ? c === 0
              ? 0
              : values[i - 1]
            : c === 0
              ? values[i - w]
              : values[i - 1] + values[i - w] - values[i - w - 1];
        const value = (predicted + residual) & 65535;
        values[i] = value;
        heights[i] = value / scale - offset;
      }
    }
  } else {
    const delta = new Uint16Array(bytes.buffer, bytes.byteOffset, w * h);
    for (let row = 0; row < h; row++) {
      let value = 0;
      const start = row * w;
      for (let i = start; i < start + w; i++) {
        value = (value + delta[i]) & 65535;
        heights[i] = value / scale - offset;
      }
    }
  }
  return heights;
}

export function sampleGrid(grid, x, z) {
  const [x0, z0, x1, z1] = grid.box;
  const gx = clamp((x - x0) / (x1 - x0)) * (grid.w - 1);
  const gz = clamp((z - z0) / (z1 - z0)) * (grid.h - 1);
  const i = Math.min(grid.w - 2, Math.floor(gx));
  const j = Math.min(grid.h - 2, Math.floor(gz));
  const k = i + j * grid.w;
  const f = gx - i;
  const g = gz - j;
  return mix(
    mix(grid.heights[k], grid.heights[k + 1], f),
    mix(grid.heights[k + grid.w], grid.heights[k + grid.w + 1], f),
    g
  );
}

export const detailAreas = ["village", "cross", "stone", "chapel"];
/** Areas with a finer grid in their middle, drawn every 20 cm. */
export const nestedGrids = { cross: "crossDetail", chapel: "chapelDetail" };

/** Joins `sample` to the ground around the box `inner`, whose mesh has a point every `spacing` metres: on the border, along its straight edges. */
export function edgeSmoothing(inner, spacing, x, z, sample, outerSample) {
  const edge = edgeDist(inner, x, z);
  if (edge > spacing * 1.4) return sample(x, z);
  const [a, b, c, d] = inner;
  const sides = [Math.abs(x - a), Math.abs(z - b), Math.abs(x - c), Math.abs(z - d)];
  const side = sides.indexOf(Math.min(...sides));
  const along = side % 2 === 0 ? z : x;
  const lo = side % 2 === 0 ? b : a;
  const hi = side % 2 === 0 ? d : c;
  const l = clamp(lo + Math.floor((along - lo) / spacing) * spacing, lo, hi);
  const r = Math.min(l + spacing, hi);
  const f = r > l ? (along - l) / (r - l) : 0;
  const p = side % 2 === 0 ? (side === 0 ? a : c) : side === 1 ? b : d;
  const value =
    side % 2 === 0
      ? mix(outerSample(p, l), outerSample(p, r), f)
      : mix(outerSample(l, p), outerSample(r, p), f);
  const inside = smooth(0, spacing * 1.4, edge), chord = value - (side % 2 === 0 ? outerSample(p, along) : outerSample(along, p));
  return mix(outerSample(x, z), sample(x, z), inside) + chord * (1 - inside);
}

export function villageGround(x, z) {
  const village = terrainGrids.get("village");
  const home = terrainGrids.get("home");
  const broad = (a, b) => sampleGrid(village, a, b);
  if (home && inBox(home.box, x, z)) {
    return edgeSmoothing(home.box, 2, x, z, (a, b) => sampleGrid(home, a, b), broad);
  }
  return broad(x, z);
}

export function roadsideGround(patch, x, z) {
  const [x0, z0, x1, z1] = patch.box;
  const blend = Math.min(7, Math.max(2, 0.25 * Math.min(x1 - x0, z1 - z0)));
  return mix(villageGround(x, z), sampleGrid(patch, x, z), smooth(0, blend, edgeDist(patch.box, x, z)));
}

/** The same as its mesh draws it, on the points of the village mesh along its border. */
const drawnRoadside = (patch, x, z) => edgeSmoothing(patch.box, 2, x, z, (a, b) => roadsideGround(patch, a, b), villageGround);

export const groundFloors = [
  ...verandaHouseFloors,
  ...oakGarageFloors,
  // Lavoir on the D89B: the shelter straddles the southern border of the roadside7 patch (z = 18).
  { a: [-71, 24.25], along: [0.731, -0.682], u: [0.0, 6.15], d: [-3.22, 0.1], level: 54.0, feather: 0.1 },
  // Woodshed 44 next to it, dug into the bank: earth floor of the open bay, floor of the closed bay.
  { a: [-56.55, 262.45], along: [0.9947, -0.1024], u: [-0.45, 3.55], d: [-3.15, 0.05], level: -16.95, feather: 0.15 },
  { a: [-56.55, 262.45], along: [0.9947, -0.1024], u: [3.55, 7.0], d: [-3.15, 0.05], level: -17.35, feather: 0.15 },
  // Bread oven shelter of Le Villard: its floor slab is level; the slope rose 1 m inside it.
  { a: [-47.97, 264.17], along: [0.866, -0.5], u: [0.55, 8.05], d: [-1.85, 1.9], level: -17.98, feather: 0.15 },
  // Garden of 1, under the curved wall that holds the road terrace (161:3).
  { a: [-108.35, 271.85], along: [0.951, 0.309], u: [-0.6, 3.6], d: [0.1, 2.3], level: -16.6, feather: 0.45 },
  { a: [-108.35, 271.85], along: [0.951, 0.309], u: [3.6, 5.2], d: [0.15, 1.6], level: -16.0, feather: 0.45 },
  // Garage 141: the survey kept its roof as a bump in front of its door (141:0, 141:1).
  { a: [131, 5.1], along: [-0.939, -0.344], u: [-0.2, 4.6], d: [-1.7, 5.6], level: 63.3, feather: 0.5 },
  // Log store in front of 3: the survey kept its roof as a mound of earth.
  { a: [-56.8, 290.7], along: [0.906, -0.423], u: [-0.2, 5.9], d: [0, 5.1], level: -24.85, feather: 0.4 },
  // Covered fountain of the lane, dug into the bank.
  { a: [-0.75, 73.79], along: [0.888, 0.459], u: [-0.15, 5.77], d: [-2.0, 0], level: 34.95, feather: 0.1 },
  // Garage of the Yodine: the slope rose 40 cm behind its sliding door.
  { a: [13.4, -9.95], along: [1, 0], u: [0, 5.4], d: [-7.6, 0], level: 56.58, feather: 0.15 },
  ...bendHouseFloors,
  ...gardenHouseFloors,
].map((f) => {
  const n = [f.along[1], -f.along[0]].map((v) => -v);
  const corners = [
    [f.u[0], f.d[0]],
    [f.u[1], f.d[0]],
    [f.u[1], f.d[1]],
    [f.u[0], f.d[1]],
  ].map(([u, d]) => [f.a[0] + f.along[0] * u + n[0] * d, f.a[1] + f.along[1] * u + n[1] * d]);
  const xs = corners.map((p) => p[0]);
  const zs = corners.map((p) => p[1]);
  const r = f.feather;
  return { ...f, n, box: [Math.min(...xs) - r, Math.min(...zs) - r, Math.max(...xs) + r, Math.max(...zs) + r] };
});

/** The floors near each cell of 16 m: most places have none. */
const floorCells = new Map();
const floorKey = (x, z) => Math.floor(x / ROADSIDE_CELL) * 4096 + Math.floor(z / ROADSIDE_CELL);
for (const f of groundFloors) {
  const [x0, z0, x1, z1] = f.box.map((v) => Math.floor(v / ROADSIDE_CELL));
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) floorCells.set(i * 4096 + j, [...(floorCells.get(i * 4096 + j) ?? []), f]);
}

export function ground(x, z) {
  const h = surveyGround(x, z), near = floorCells.get(floorKey(x, z));
  if (!near) return h;
  for (const f of near) {
    if (h <= f.level || !inBox(f.box, x, z)) continue;
    const dx = x - f.a[0];
    const dz = z - f.a[1];
    const u = dx * f.along[0] + dz * f.along[1];
    const d = dx * f.n[0] + dz * f.n[1];
    const out = Math.hypot(Math.max(f.u[0] - u, 0, u - f.u[1]), Math.max(f.d[0] - d, 0, d - f.d[1]));
    if (out < f.feather) return mix(f.level, h, smooth(0, f.feather, out));
  }
  return h;
}

export function surveyGround(x, z) {
  if (!roadsideBounds && currentGeo) {
    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    const patches = [];
    for (const key of currentGeo.roadsideTerrain || []) {
      const patch = terrainGrids.get(key);
      if (!patch) continue;
      const [x0, z0, x1, z1] = patch.box;
      minX = Math.min(minX, x0);
      minZ = Math.min(minZ, z0);
      maxX = Math.max(maxX, x1);
      maxZ = Math.max(maxZ, z1);
      patches.push(patch);
    }
    if (patches.length > 0) {
      roadsideBounds = [minX, minZ, maxX, maxZ];
      const cols = Math.floor((maxX - minX) / ROADSIDE_CELL) + 1;
      const rows = Math.floor((maxZ - minZ) / ROADSIDE_CELL) + 1;
      const cells = new Array(cols * rows);
      for (const patch of patches) {
        const [x0, z0, x1, z1] = patch.box;
        const c0 = Math.max(0, Math.floor((x0 - minX) / ROADSIDE_CELL));
        const c1 = Math.min(cols - 1, Math.floor((x1 - minX) / ROADSIDE_CELL));
        const r0 = Math.max(0, Math.floor((z0 - minZ) / ROADSIDE_CELL));
        const r1 = Math.min(rows - 1, Math.floor((z1 - minZ) / ROADSIDE_CELL));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const idx = r * cols + c;
            if (!cells[idx]) cells[idx] = [patch];
            else cells[idx].push(patch);
          }
        }
      }
      roadsideGrid = { minX, minZ, cols, cells };
    }
  }
  if (roadsideBounds && inBox(roadsideBounds, x, z)) {
    const c = Math.floor((x - roadsideGrid.minX) / ROADSIDE_CELL);
    const r = Math.floor((z - roadsideGrid.minZ) / ROADSIDE_CELL);
    const cell = roadsideGrid.cells[r * roadsideGrid.cols + c];
    if (cell) {
      for (let i = 0; i < cell.length; i++) {
        const patch = cell[i];
        if (inBox(patch.box, x, z)) {
          if (patch.rim) return tileGround(patch, x, z, cell.find((p) => !p.fine && inBox(p.box, x, z)));
          if (patch.fine) {
            const edge = edgeDist(patch.box, x, z);
            if (edge >= 3) return sampleGrid(patch, x, z);
            const broad = cell.find((p) => !p.fine && inBox(p.box, x, z));
            const around = (a, b) => (broad ? drawnRoadside(broad, a, b) : villageGround(a, b));
            const joined = (a, b) => mix(around(a, b), sampleGrid(patch, a, b), smooth(0, 1, edgeDist(patch.box, a, b)));
            // Along the 2 m mesh of the village the border follows its long triangles.
            return broad ? joined(x, z) : edgeSmoothing(patch.box, 2, x, z, joined, villageGround);
          }
          return drawnRoadside(patch, x, z);
        }
      }
    }
  }
  for (const key in nestedGrids) {
    const fine = terrainGrids.get(nestedGrids[key]), broad = terrainGrids.get(key);
    if (fine && broad && inBox(fine.box, x, z)) return mix(sampleGrid(broad, x, z), sampleGrid(fine, x, z), smooth(0, 1.2, edgeDist(fine.box, x, z)));
  }
  const home = terrainGrids.get("home");
  if (home && inBox(home.box, x, z)) return villageGround(x, z);
  for (const key of detailAreas) {
    const patch = terrainGrids.get(key);
    if (patch && inBox(patch.box, x, z)) return sampleGrid(patch, x, z);
  }
  for (const key of ["core", "mid"]) {
    const tile = terrainGrids.get(key);
    if (!tile) continue;
    const dist = edgeDist(tile.box, x, z);
    if (dist >= 0) {
      const outer = terrainGrids.get(key === "core" ? "mid" : "far");
      return mix(sampleGrid(outer, x, z), sampleGrid(tile, x, z), smooth(0, key === "core" ? 25 : 100, dist));
    }
  }
  return sampleGrid(terrainGrids.get("far"), x, z);
}

export const terrainEdits = [
  // Garden before the shed 59: the survey kept its old bushes as a mound.
  { area: [[-73.8, -39], [-66.4, -39], [-66, -32.6], [-74, -32.4]], feather: 0.9, level: (x, z, present) => Math.min(present, 65.28 - 0.15 * (z + 33)) },
  ...saletteEdits,
  ...rockWallEdits,
  ...carParkEdits,
  ...logShedEdits, ...solarFarmEdits, ...busBarnEdits,
  ...fountainEdits,
  ...loftYardEdits,
  ...virageBasinEdits,
  ...basinHouseEdits,
  ...laneHouseEdits,
  ...barnRowEdits,
  ...saletteRowEdits,
  ...paleChaletEdits,
  ...larchHouseEdits,
  ...crossedFarmEdits,
  ...redGateEdits,
  ...fretworkEdits,
  ...bridgeEdits,
  ...larchChaletEdits,
  ...driveRockeryEdits,
  ...larchCubeEdits,
  ...blackGableEdits,
  ...pinkHouseEdits,
  ...deckChaletEdits,
  ...cinderBarnEdits,
  ...verandaHouseEdits,
  ...yellowLaneEdits,
  ...shelterGarageEdits,
  ...cossaireEdits, ...washHouseEdits, ...heartHouseEdits,
  ...blockGarageEdits,
  ...fourBasinsEdits,
  ...laneShedEdits,
  ...laneHutEdits,
  ...longShedEdits,
  ...oakGarageEdits,
  ...workshopEdits,
  ...squaredLogEdits,
  ...lowerLaneEdits,
  ...roadFountainEdits,
  ...terraceHouseEdits,
  ...villardChapelEdits,
  // House 6: the lane runs level into the car port; steps go down to the yard along the porch (landmarks/porchHouse.js).
  { width: 1.7, feather: 0.5, points: [[31.00, 110.33, 32.57], [33.81, 112.07, 32.58], [36.36, 113.64, 32.58], [47.35, 120.21, 32.55]] },
  { width: 1.1, feather: 0.6, points: [[46.04, 120.87, 32.0], [44.01, 124.14, 29.72], [43.83, 124.44, 29.92], [43.07, 125.67, 29.9]] },
  // Garden above the lane beside 78 (landmarks/gardenCorner.js): the earth behind its wall, then the path along the
  // house and the verge at the foot of the wall, both level with the road.
  { width: 0.95, feather: 0.5, points: [[117.64, -3.41, 64.7], [117.41, -1.99, 64.72], [117.85, -0.65, 64.6], [118.58, 0.33, 64.45], [119.96, 1.17, 64.35], [122.84, 1.87, 64.35], [124.91, 2.54, 64.35], [127.05, 3.13, 64.3]] },
  { width: 1.25, feather: 0.7, points: [[117.05, -4.55, 63.75], [117.9, -6.1, 64.05], [119.3, -8.7, 64.6]] },
  { width: 1.3, feather: 0.1, points: [[115.3, -1.4, 63.25], [115.75, -1.95, 63.32], [116.55, -3.6, 63.6], [117.05, -4.55, 63.75]] },
  { width: 1.3, feather: 0.3, points: [[115.7, -1.7, 63.28], [116.1, -0.5, 63.22], [116.7, 0.6, 63.17]] },
  { width: 0.95, feather: 0.04, points: [[116.61, -3.58, 63.5], [116.34, -1.91, 63.3], [116.9, -0.17, 63.2], [117.86, 1.13, 63.15], [119.56, 2.15, 63.2], [122.55, 2.88, 63.3], [124.61, 3.55, 63.3], [126.77, 4.14, 63.3]] },
  // 141: the LiDAR took the shed for ground; the bank only climbs along its east wall (Street View).
  { width: 4.4, feather: 0.9, points: [[132.9, 7.0, 63.35], [133.6, 3.4, 64.05], [134.6, -1.4, 65.1]] },
  // Shed 98: the floor stops at the block walls, the garden behind them leans against their back and west side.
  { area: [[-51.5, -53.36], [-40.52, -53.94], [-40.73, -57.97], [-51.71, -57.38]], feather: 0.08, level: (x) => 68.42 - 0.028 * (x + 52) },
  { width: 1.1, feather: 0.35, points: [[-112.12, -64.1, 71.6], [-111.95, -66.6, 71.6]] },
  { width: 6.4, feather: 0.6, points: [[33.6, 109.4, 32.44], [32.3, 115.6, 32.44]] },
  // Bend of the Route du Couvent over the D89B: the upper road runs level with its kerb (couventKerb.js), the lower
  // strip starts under the wall so that no slope climbs its face.
  {
    width: 1.1,
    feather: 0.12,
    points: [
      [-73.02, 37.13, 52.9], [-72.57, 38.93, 52.75], [-71.69, 41.57, 52.55],
      [-70.17, 44.18, 52.3], [-68.47, 45.87, 52.08], [-66.36, 46.92, 51.92],
      [-63.75, 47.4, 51.78], [-61.05, 47.58, 51.64], [-59.0, 47.42, 51.5],
      [-55.35, 47.03, 51.16], [-51.1, 46.58, 50.78],
    ],
  },
  {
    width: 1.6,
    feather: 0.12,
    points: [
      [-74.27, 37.41, 52.3], [-73.81, 39.27, 51.9], [-72.87, 42.13, 51.25],
      [-71.2, 45.0, 50.55], [-69.22, 46.95, 50.15], [-66.76, 48.18, 49.72],
      [-63.89, 48.7, 49.1], [-61.12, 48.86, 48.5], [-59.07, 48.68, 48.4], [-56.4, 48.4, 48.4],
    ],
  },
  // Foot of the west wall of chalet 4, down the lane.
  { width: 1.5, feather: 0.4, points: [[-59.2, 48.9, 48.4], [-58.95, 50.4, 48.35], [-58.7, 52, 48.05]] },
  ...villardYardEdits,
  ...virageYardEdits, ...peachChaletEdits, ...boulderYardEdits, ...tulipChaletEdits, ...halfHipBarnEdits,
  ...villageHallEdits,
  ...hallYardEdits,
  ...waysideEdits,
  ...barnYardEdits,
  ...couventGardenEdits,
  ...bendCornerEdits,
  ...stepChaletEdits,
  ...garageTerraceEdits,
  ...villardGardenEdits,
  ...hayBarnEdits,
  ...farmEndEdits,
  ...southRoadEdits,
  ...bendHouseEdits,
  ...gardenHouseEdits,
  ...condaminesEdits,
  ...slopeHouseEdits,
  ...driveHouseEdits,
  ...drivewayHouseEdits,
  ...orchardYardEdits,
  ...irisWallEdits,
  ...laneGarageEdits,
  ...stoneGardenEdits,
  ...limedHouseEdits,
  ...roadChaletEdits,
  ...terraceFarmEdits,
  ...rowTerraceEdits,
  ...laneBankEdits,
  ...latticeHouseEdits,
  ...hipBarnEdits,
  ...bendFarmEdits,
  ...diamondEdits,
  ...ironEdits,
  ...carvedChaletEdits,
  ...rustRoofFarmEdits,
  ...boardedHouseEdits,
  churchParking,
  ...churchYardEdits,
  ...schoolStreetEdits,
  ...orangeHouseEdits,
  ...presbyteryEdits,
  ...carParkChaletEdits,
  ...loggiaChaletEdits,
  ...solarChaletEdits,
  ...villageCornerEdits,
  ...josephGardenEdits,
  ...laneRowEdits,
  ...terraceChaletEdits,
  ...chaletDriveEdits,
  ...blockHouseEdits,
  ...longFarmEdits,
  ...balconyFarmEdits, ...firChaletEdits, ...twinGarageEdits, ...lanceChaletEdits, ...loggiaTerraceEdits, ...yellowHouseEdits,
  ...evenGrounds,
  ...fireStationEdits,
  // Chalet at the end of the upper lane: the yard is level up to the wall under the balcony (PCRS).
  { width: 3.6, feather: 0.3, points: [[-242.6, -110.3, 80.68], [-242.6, -102.6, 80.52]] },
];

export function addDerivedTerrainPatches(geo) {
  for (const [key, box] of [["roadsideWoodshed44", [-60, 256, -46, 262]]]) {
    if (terrainGrids.has(key)) continue;
    const w = Math.round((box[2] - box[0]) / 0.5) + 1;
    const h = Math.round((box[3] - box[1]) / 0.5) + 1;
    const heights = new Float32Array(w * h);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        heights[j * w + i] = villageGround(box[0] + i * 0.5, box[1] + j * 0.5);
      }
    }
    terrainGrids.set(key, { box, w, h, heights });
    if (!geo.roadsideTerrain.includes(key)) {
      geo.roadsideTerrain = [...(geo.roadsideTerrain || []), key];
    }
  }
  resetRoadsideBounds();
}

/** Finer grids where walls hold steps that the 50 cm survey cannot follow: box on its 50 cm lines, cell. */
export const finePatches = [
  ...busBarnPatches,
  ...verandaHousePatches,
  ...villardChapelPatches,
  ...yellowLanePatches,
  ...blockGaragePatches,
  ...cossairePatches,
  ...heartHousePatches,
  ["couventFountainFine", [-68, -62, -36, -48], 0.2],
  ...fourBasinsPatches,
  ...oakGaragePatches,
  ["roadsideCarPark", [-58, 28, -26, 42.5], 0.2],
  ["roadsideSchoolBay", [-44, 8, -34, 18], 0.1],
  ["roadsideGardenWall", [113.5, -11, 132, 6], 0.2],
  ["roadsideCouventBend", [-76, 35.5, -50.4, 50.7], 0.2],
  ["roadsideTerraceHouse", [-122, 244, -90, 254], 0.2],
  ["roadsideTerraceHouseWall", [-122, 254, -106, 258], 0.2],
  ["roadsideFountain", [-105, 254, -77, 267], 0.2],
  ["villardSortingPoint", [-77, 256, -69, 266], 0.2],
  ["loftYard", [-96, 0, -84, 14], 0.2],
  ["roadsideLaneFountain", [-4, 70, 8, 78], 0.2],
  ["roadsideWashHouse", [-76, 14, -64, 28], 0.2],
  ["roadsideBreadOven", [-50, 256, -36, 266], 0.2],
  ["roadsideLogShed", [126, 174, 146, 207], 0.2],
  ["roadsideVirageYard", [140, 22, 164, 31], 0.2],
  ["roadsideHallYard", [248, 16, 284, 50.5], 0.125],
  ...waysidePatches,
  ["roadsideCouventGarden", [-110.5, -123, -78, -108], 0.2],
  ["roadsideBendCorner", [0, 160, 26, 180], 0.2],
  ["roadsideGarageTerrace", [-112, 264, -98, 278], 0.2],
  ["roadsideStepChalet", [-32, 168, -4, 190], 0.2],
  ["roadsideBarnYard", [84, 174, 104, 202], 0.2],
  ...villardGardenPatches,
  ...hayBarnPatches,
  ...farmEndPatches,
  ...bendHousePatches,
  ...southRoadPatches,
  ...gardenHousePatches,
  ...condaminesPatches,
  ...slopeHousePatches,
  ...driveHousePatches,
  ...drivewayHousePatches,
  ...orchardYardPatches,
  ...irisWallPatches,
  ...laneGaragePatches,
  ...stoneGardenPatches,
  ...limedHousePatches,
  ...roadChaletPatches,
  ...terraceFarmPatches,
  ...rowTerracePatches,
  ...laneBankPatches,
  ...latticeHousePatches,
  ...hipBarnPatches,
  ...pinkHousePatches, ...deckChaletPatches, ...bendFarmPatches,
  ...diamondPatches,
  ...ironPatches,
  ...carvedChaletPatches,
  ...rustRoofFarmPatches,
  ...boardedHousePatches,
  ...basinHousePatches,
  ...laneHousePatches,
  ...barnRowPatches,
  ...saletteRowPatches,
  ...paleChaletPatches,
  ...larchHousePatches,
  ...crossedFarmPatches,
  ...redGatePatches,
  ...fretworkPatches,
  ...bridgePatches,
  ...larchChaletPatches,
  ...driveRockeryPatches,
  ...larchCubePatches,
  ...lowerLanePatches,
  ...evenGroundPatches, ...couventGardenPatches,
  ...churchYardPatches,
  ...schoolStreetPatches,
  ...orangeHousePatches,
  ...presbyteryPatches,
  ...villageCornerPatches,
  ...josephGardenPatches,
  ...laneRowPatches,
  ...terraceChaletPatches,
  ...chaletDrivePatches,
  ...blockHousePatches,
  ...longFarmPatches,
  ...balconyFarmPatches, ...firChaletPatches, ...twinGaragePatches, ...lanceChaletPatches, ...loggiaTerracePatches, ...yellowHousePatches,
  ...virageBasinPatches, ...virageYardPatches, ...peachChaletPatches, ...boulderYardPatches, ...tulipChaletPatches, ...solarChaletPatches, ...carParkChaletPatches,
  ["roadsideYodineGarage", [12, -20, 20, -8], 0.2],
];

/** Outline of a row of tiles: the parts of their sides with no other tile behind them, as [x0, z0, x1, z1]. */
export function tilesRim(boxes) {
  const rim = [];
  boxes.forEach(([x0, z0, x1, z1], me) => {
    for (const [upright, at, lo, hi, out] of [[true, x0, z0, z1, -1], [true, x1, z0, z1, 1], [false, z0, x0, x1, -1], [false, z1, x0, x1, 1]]) {
      const behind = boxes.filter((b, k) => k !== me && (upright ? b[0] < at + out && b[2] > at + out : b[1] < at + out && b[3] > at + out)).map((b) => (upright ? [b[1], b[3]] : [b[0], b[2]]));
      let open = [[lo, hi]];
      for (const [p, q] of behind) open = open.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(([s, t]) => t > s));
      for (const [a, b] of open) rim.push(upright ? [at, a, at, b] : [a, at, b, at]);
    }
  });
  return rim;
}

/** Ground of the 4 m survey, on which the village and its fine tiles land. */
function coreGround(x, z) {
  const mid = terrainGrids.get("mid"), core = terrainGrids.get("core");
  return mix(sampleGrid(mid, x, z), sampleGrid(core, x, z), smooth(0, 25, edgeDist(core.box, x, z)));
}

/** A fine tile of a row: it joins the ground around it along the outline of the row, not along the sides that two tiles share. */
function tileGround(patch, x, z, broad) {
  const village = terrainGrids.get("village").box, last = edgeDist(village, x, z) < 9;
  // Within reach of the border of the village survey, the tile lands on the next one like the mesh of the village.
  const landing = (sample) => (last ? (a, b) => edgeSmoothing(village, 5, a, b, sample, coreGround) : sample);
  const inner = landing((a, b) => sampleGrid(patch, a, b)), outer = landing(villageGround);
  let best = Infinity, near = null;
  for (const line of patch.rim) {
    const px = clamp(x, line[0], line[2]), pz = clamp(z, line[1], line[3]), d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; near = [line, px, pz]; }
  }
  if (best >= 3) return inner(x, z);
  const [line, px, pz] = near, upright = line[0] === line[2];
  const joined = mix(broad ? drawnRoadside(broad, x, z) : outer(x, z), inner(x, z), smooth(0, 1, best));
  if (broad) return joined;
  // Along the 2 m mesh of the village the border follows its long triangles.
  const start = upright ? line[1] : line[0], along = (upright ? pz : px) - start, l = start + Math.floor(along / 2) * 2, f = (along + start - l) / 2;
  const value = upright ? mix(outer(px, l), outer(px, l + 2), f) : mix(outer(l, pz), outer(l + 2, pz), f);
  return joined + (value - outer(px, pz)) * (1 - smooth(0, 2.8, best));
}

/** Fills the finer grids from the survey; call before applyTerrainEdits(), which then draws the steps on them. */
export function addFineTerrainPatches(geo) {
  const added = [];
  const village = terrainGrids.get("village");
  const home = terrainGrids.get("home");
  const rows = new Map();
  for (const [key, area, cell, row] of finePatches) {
    if (terrainGrids.has(key)) continue;
    // On the 2 m lines of the village mesh, which it replaces: elsewhere its border left that mesh by a few centimetres.
    const inHome = home && inBox(home.box, (area[0] + area[2]) / 2, (area[1] + area[3]) / 2);
    const box = village && !inHome ? coverBox(area, village, 2) : area;
    const w = Math.round((box[2] - box[0]) / cell) + 1;
    const h = Math.round((box[3] - box[1]) / cell) + 1;
    const heights = new Float32Array(w * h);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        heights[j * w + i] = surveyGround(mix(box[0], box[2], i / (w - 1)), mix(box[1], box[3], j / (h - 1)));
      }
    }
    added.push([key, { box, w, h, heights, fine: cell }]);
    if (row) rows.set(row, [...(rows.get(row) ?? []), added.at(-1)[1]]);
  }
  for (const tiles of rows.values()) {
    // Not the border of the village survey, where tileGround() lands on the next one.
    const rim = tilesRim(tiles.map((t) => t.box)).filter(([x0, z0, x1, z1]) => edgeDist(village.box, (x0 + x1) / 2, (z0 + z1) / 2) > 0.01);
    for (const tile of tiles) tile.rim = rim.filter(([x0, z0, x1, z1]) => x0 < tile.box[2] + 3 && x1 > tile.box[0] - 3 && z0 < tile.box[3] + 3 && z1 > tile.box[1] - 3);
  }
  for (const [key, grid] of added) terrainGrids.set(key, grid);
  const [name, around, [x0, z0, x1, z1], cell] = SALETTE_GRID, w = Math.round((x1 - x0) / cell) + 1, h = Math.round((z1 - z0) / cell) + 1;
  const broad = terrainGrids.get(around);
  if (broad && !terrainGrids.has(name)) {
    const heights = Float32Array.from({ length: w * h }, (_, k) => sampleGrid(broad, x0 + (k % w) * cell, z0 + Math.floor(k / w) * cell));
    terrainGrids.set(name, { box: [x0, z0, x1, z1], w, h, heights });
  }
  // First in the list: they win over the grid around them.
  geo.roadsideTerrain = [...added.map(([key]) => key), ...(geo.roadsideTerrain || [])];
  setGridContext(geo);
}

/** Distance beyond an edit and, along `points`, its height there. Inside a polygon `area` the level is a function of the place, asked only where it counts. */
function editAt({ width, points, area }, x, z, out) {
  let best = Infinity, height = 0, inside = false;
  const line = points ?? area, n = line.length;
  for (let k = points ? 1 : 0; k < n; k++) {
    const p = line[k ? k - 1 : n - 1], q = line[k], px = p[0], pz = p[1], dx = q[0] - px, dz = q[1] - pz;
    let t = ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz);
    t = t > 0 ? (t < 1 ? t : 1) : 0;
    const rx = x - px - dx * t, rz = z - pz - dz * t, d = rx * rx + rz * rz;
    if (d < best) { best = d; if (points) height = p[2] + (q[2] - p[2]) * t; }
    if (area && pz > z !== q[1] > z && x < (dx * (z - pz)) / dz + px) inside = !inside;
  }
  best = Math.sqrt(best);
  out[0] = points ? Math.max(0, best - width / 2) : inside ? 0 : best;
  out[1] = height;
}

export function applyTerrainEdits() {
  const at = [0, 0];
  for (const edit of terrainEdits) {
    const points = edit.points ?? edit.area, { feather } = edit;
    const reach = (edit.width ?? 0) / 2 + feather;
    const xs = points.map((p) => p[0]);
    const zs = points.map((p) => p[1]);
    const box = [Math.min(...xs) - reach, Math.min(...zs) - reach, Math.max(...xs) + reach, Math.max(...zs) + reach];
    for (const grid of terrainGrids.values()) {
      const [x0, z0, x1, z1] = grid.box;
      const cx = (x1 - x0) / (grid.w - 1);
      const cz = (z1 - z0) / (grid.h - 1);
      if (cx > 1.01 || box[0] > x1 || box[2] < x0 || box[1] > z1 || box[3] < z0) continue;
      const i0 = Math.max(0, Math.floor((box[0] - x0) / cx));
      const i1 = Math.min(grid.w - 1, Math.ceil((box[2] - x0) / cx));
      const j0 = Math.max(0, Math.floor((box[1] - z0) / cz));
      const j1 = Math.min(grid.h - 1, Math.ceil((box[3] - z0) / cz));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = x0 + i * cx;
          const z = z0 + j * cz;
          const k = j * grid.w + i, present = grid.heights[k];
          editAt(edit, x, z, at);
          if (at[0] < feather) {
            const level = edit.area ? edit.level(x, z, present) : at[1];
            grid.heights[k] = mix(present, level, 1 - smooth(0, feather, at[0]));
          }
        }
      }
    }
  }
}

export function cutBox(b, grid, s) {
  const lo = (v, o) => o + s * Math.ceil((v - o - s / 2) / s);
  const hi = (v, o) => o + s + s * Math.floor((v - o - s / 2) / s);
  return [lo(b[0], grid.box[0]), lo(b[1], grid.box[1]), hi(b[2], grid.box[0]), hi(b[3], grid.box[1])];
}

/** Cells of `grid` (step s) that the box b touches: a finer mesh drawn there leaves neither gap nor overlap. */
export function coverBox(b, grid, s) {
  const lo = (v, o) => o + s * Math.floor((v - o) / s + 1e-6);
  const hi = (v, o) => o + s * Math.ceil((v - o) / s - 1e-6);
  return [lo(b[0], grid.box[0]), lo(b[1], grid.box[1]), hi(b[2], grid.box[0]), hi(b[3], grid.box[1])];
}

export function resolveTerrainSampler(samplerSpec) {
  if (typeof samplerSpec === "function") return samplerSpec;
  if (samplerSpec === "far") {
    const far = terrainGrids.get("far");
    return (x, z) => sampleGrid(far, x, z);
  }
  if (samplerSpec === "midRing") {
    const far = terrainGrids.get("far");
    const mid = terrainGrids.get("mid");
    const midG = (x, z) => mix(sampleGrid(far, x, z), sampleGrid(mid, x, z), smooth(0, 100, edgeDist(mid.box, x, z)));
    return (x, z) => edgeSmoothing(mid.box, 90, x, z, midG, (a, b) => sampleGrid(far, a, b));
  }
  if (samplerSpec === "coreRing") {
    const far = terrainGrids.get("far");
    const mid = terrainGrids.get("mid");
    const core = terrainGrids.get("core");
    const midG = (x, z) => mix(sampleGrid(far, x, z), sampleGrid(mid, x, z), smooth(0, 100, edgeDist(mid.box, x, z)));
    const coreG = (x, z) => mix(sampleGrid(mid, x, z), sampleGrid(core, x, z), smooth(0, 25, edgeDist(core.box, x, z)));
    return (x, z) => edgeSmoothing(core.box, 14, x, z, coreG, midG);
  }
  if (samplerSpec && typeof samplerSpec === "object" && samplerSpec.kind === "detail") {
    const p = terrainGrids.get(samplerSpec.key);
    return (x, z) => edgeSmoothing(p.box, 5, x, z, (a, b) => sampleGrid(p, a, b), coreGround);
  }
  return ground;
}

export function terrainChunksRaw(pos, nor, w, h, cells) {
  const chunks = [];
  for (let cj = 0; cj < h - 1; cj += cells) {
    for (let ci = 0; ci < w - 1; ci += cells) {
      const i1 = Math.min(ci + cells, w - 1);
      const j1 = Math.min(cj + cells, h - 1);
      const cw = i1 - ci + 1;
      const ch = j1 - cj + 1;
      const p = new Float32Array(cw * ch * 3);
      const n = new Float32Array(cw * ch * 3);
      for (let j = 0; j < ch; j++) {
        const from = ((cj + j) * w + ci) * 3;
        p.set(pos.subarray(from, from + cw * 3), j * cw * 3);
        n.set(nor.subarray(from, from + cw * 3), j * cw * 3);
      }
      const idx =
        cw * ch < 65536
          ? new Uint16Array((cw - 1) * (ch - 1) * 6)
          : new Uint32Array((cw - 1) * (ch - 1) * 6);
      let face = 0;
      for (let j = 0; j < ch - 1; j++) {
        for (let i = 0; i < cw - 1; i++) {
          const a = j * cw + i;
          const b = a + cw;
          if (Math.abs(p[a * 3 + 1] - p[(b + 1) * 3 + 1]) < Math.abs(p[b * 3 + 1] - p[(a + 1) * 3 + 1])) {
            idx[face++] = a;
            idx[face++] = b;
            idx[face++] = b + 1;
            idx[face++] = a;
            idx[face++] = b + 1;
            idx[face++] = a + 1;
          } else {
            idx[face++] = a;
            idx[face++] = b;
            idx[face++] = a + 1;
            idx[face++] = a + 1;
            idx[face++] = b;
            idx[face++] = b + 1;
          }
        }
      }
      chunks.push({ positions: p, normals: n, indices: idx });
    }
  }
  return chunks;
}

export function mergedTerrainRaw(geometries) {
  const count = geometries.reduce((s, g) => s + g.positions.length / 3, 0);
  const faces = geometries.reduce((s, g) => s + g.indices.length, 0);
  const p = new Float32Array(count * 3);
  const n = new Float32Array(count * 3);
  const idx = count < 65536 ? new Uint16Array(faces) : new Uint32Array(faces);
  let vertex = 0;
  let face = 0;
  for (const g of geometries) {
    p.set(g.positions, vertex * 3);
    n.set(g.normals, vertex * 3);
    const source = g.indices;
    for (let i = 0; i < source.length; i++) idx[face + i] = source[i] + vertex;
    vertex += g.positions.length / 3;
    face += source.length;
  }
  return { positions: p, normals: n, indices: idx };
}

/**
 * Sets the border of a fine grid on the straight sides of the coarser mesh drawn beside it: between two points of that
 * mesh, the ground itself is higher or lower, and the sky showed through the slit. `beside`: [box, step] of the meshes
 * around, the one that is drawn on top first.
 */
function layOnNeighbours(pos, [x0, z0, x1, z1], w, h, beside, terrain) {
  const lay = (v, along, out) => {
    const p = [pos[v * 3], pos[v * 3 + 2]], q = [p[0], p[1]];
    q[1 - along] += out * 0.01;
    q[along] += p[along] === [x0, z0][along] ? 0.01 : p[along] === [x1, z1][along] ? -0.01 : 0;
    const found = beside.find(([b]) => inBox(b, ...q));
    if (!found) return;
    const [b, step] = found, lines = [0, 1].map((k) => { const long = b[k + 2] - b[k], n = Math.ceil(long / step); return { lo: b[k], cell: long / n, n }; });
    const side = (p[1 - along] - lines[1 - along].lo) / lines[1 - along].cell;
    if (step <= [x1 - x0, z1 - z0][along] / ([w, h][along] - 1) + 1e-6 || Math.abs(side - Math.round(side)) > 1e-3) return;
    const { lo, cell, n } = lines[along], k = clamp(Math.floor((p[along] - lo) / cell + 1e-4), 0, n - 1);
    const height = (s) => (along ? terrain(p[0], s) : terrain(s, p[1]));
    pos[v * 3 + 1] = mix(height(lo + k * cell), height(lo + (k + 1) * cell), clamp((p[along] - lo) / cell - k, 0, 1));
  };
  for (let i = 0; i < w; i++) { lay(i, 0, -1); lay((h - 1) * w + i, 0, 1); }
  for (let j = 1; j < h - 1; j++) { lay(j * w, 1, -1); lay(j * w + w - 1, 1, 1); }
}

export function terrainMeshRaw(box, steps, terrain, holes = [], options = {}) {
  const [x0, z0, x1, z1] = box;
  const w = Math.ceil((x1 - x0) / steps) + 1;
  const h = Math.ceil((z1 - z0) / steps) + 1;
  if (w < 2 || h < 2) return [];
  const pos = new Float32Array(w * h * 3);
  const cells = new Uint8Array((w - 1) * (h - 1));
  const flips = new Uint8Array(cells.length);
  let index = 0;
  // `around`: step of the mesh around this one. The border has a point on each of its corners, or a slit would open between the two.
  const { around } = options;
  const knot = (v, lo, hi) => {
    if (!around) return v;
    const next = lo + Math.ceil((v - lo) / around - 1e-6) * around;
    return v > lo && next < hi && next - v < steps * 0.75 ? next : v;
  };
  for (let j = 0; j < h; j++) {
    const z = mix(z0, z1, j / (h - 1));
    for (let i = 0; i < w; i++) {
      const x = mix(x0, x1, i / (w - 1));
      const px = j === 0 || j === h - 1 ? knot(x, x0, x1) : x, pz = i === 0 || i === w - 1 ? knot(z, z0, z1) : z;
      pos[index++] = px;
      pos[index++] = terrain(px, pz);
      pos[index++] = pz;
    }
  }
  if (options.beside) layOnNeighbours(pos, box, w, h, options.beside, terrain);
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      const x = mix(x0, x1, i / (w - 1));
      const z = mix(z0, z1, j / (h - 1));
      if (holes.some((b) => inBox(b, x + ((x1 - x0) / (w - 1)) * 0.5, z + ((z1 - z0) / (h - 1)) * 0.5))) {
        continue;
      }
      const a = j * w + i;
      const b = a + w;
      const cell = j * (w - 1) + i;
      cells[cell] = 1;
      // Cut along the diagonal that climbs least.
      flips[cell] = Math.abs(pos[a * 3 + 1] - pos[(b + 1) * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[(a + 1) * 3 + 1]) ? 0 : 1;
    }
  }
  const nor = new Float32Array(pos.length);
  const dx = (x1 - x0) / (w - 1);
  const dz = (z1 - z0) / (h - 1);
  const kx = Math.max(1, Math.round(Math.max(2, steps) / dx));
  const kz = Math.max(1, Math.round(Math.max(2, steps) / dz));
  const Y = (i, j) =>
    i >= 0 && i < w && j >= 0 && j < h ? pos[(j * w + i) * 3 + 1] : terrain(x0 + i * dx, z0 + j * dz);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const gx = (Y(i + kx, j) - Y(i - kx, j)) / (2 * kx * dx);
      const gz = (Y(i, j + kz) - Y(i, j - kz)) / (2 * kz * dz);
      const l = Math.hypot(gx, 1, gz);
      const v = (j * w + i) * 3;
      nor[v] = -gx / l;
      nor[v + 1] = 1 / l;
      nor[v + 2] = -gz / l;
    }
  }
  if (options.chunk) {
    return terrainChunksRaw(pos, nor, w, h, options.chunk).map((chunk) => ({ ...chunk, receiveShadow: steps <= 12, castShadow: steps <= 5 }));
  }
  const finalIdx = thinGrid(pos, nor, w, h, cells, flips, steps);
  let allPos = pos;
  let allNor = nor;
  if (options.skirt) {
    const ring = [];
    for (let i = 0; i < w; i++) ring.push(i);
    for (let j = 1; j < h; j++) ring.push(j * w + w - 1);
    for (let i = w - 2; i >= 0; i--) ring.push((h - 1) * w + i);
    for (let j = h - 2; j > 0; j--) ring.push(j * w);
    const base = w * h;
    allPos = new Float32Array((base + ring.length) * 3);
    const face = finalIdx.length;
    allNor = new Float32Array(allPos.length);
    allPos.set(pos);
    allNor.set(nor);
    for (let k = 0; k < ring.length; k++) {
      const v = ring[k];
      allPos[(base + k) * 3] = pos[v * 3];
      allPos[(base + k) * 3 + 1] = pos[v * 3 + 1] - options.skirt;
      allPos[(base + k) * 3 + 2] = pos[v * 3 + 2];
      for (let c = 0; c < 3; c++) allNor[(base + k) * 3 + c] = nor[v * 3 + c];
    }
    let f = face;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k];
      const b = ring[(k + 1) % ring.length];
      // No skirt along a cell left to a finer mesh: it would stand out of the ground wherever that one dips.
      const i = Math.min(a % w, b % w, w - 2), j = Math.min(Math.floor(a / w), Math.floor(b / w), h - 2);
      if (!cells[j * (w - 1) + i]) continue;
      const c = base + k;
      const d = base + ((k + 1) % ring.length);
      // Turned outwards: it is seen from the ground beside it, where that one is lower.
      finalIdx[f++] = a;
      finalIdx[f++] = b;
      finalIdx[f++] = c;
      finalIdx[f++] = b;
      finalIdx[f++] = d;
      finalIdx[f++] = c;
    }
  }
  const mesh = compacted({ positions: allPos, normals: allNor, indices: finalIdx });
  return options.detached ? mesh : [{ ...mesh, receiveShadow: steps <= 12, castShadow: steps <= 5 }];
}
