// Trees and shrubs that the scene plants in the village, read by survey_canopy.py.
//   node tools/foliage/planted_trees.mjs OUT.json
// Rows [x, z, height, crown, source, type]; source: 0 survey, 1 low canopy, 2 garden tree, 3 shrub, -1 struck off by hand.
import fs from "node:fs";
import zlib from "node:zlib";
import { GARDEN_TREES, SHRUBS, recognizedTree } from "../../src/foliage/gardenShrubs.js";
import { decodeTreesAndCanopy } from "../../src/workers/forestWorker.js";

const data = new URL("../../assets/data/", import.meta.url);
const unpack = (name) => {
  const b = zlib.gunzipSync(fs.readFileSync(new URL(name, data)));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const meta = JSON.parse(fs.readFileSync(new URL("metadata.json", data), "utf8"));
const survey = decodeTreesAndCanopy(unpack("trees.bin.gz"), meta.treesHeader, unpack("tree-canopy.bin.gz"), meta.treeCanopyHeader);
const records = [...survey.sort((a, b) => b[2] - a[2]), ...meta.lowCanopy];
const [rockX, rockZ] = meta.landmarks.cupules;
const taken = new Set();
const rows = [];
records.forEach(([x, z, h, type, major = 0, minor = 0], i) => {
  const low = i >= survey.length;
  if (Math.abs(x) > 340 || z < -260 || z > 350 || Math.hypot(x - rockX, z - rockZ) < 2.3) return;
  const cell = low ? 2.8 : 3.6; // same thinning as buildSurveyed in workers/forestWorker.js
  const key = `${cell}:${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  if (taken.has(key)) return;
  taken.add(key);
  const known = recognizedTree(x, z);
  if (known?.type < 0) rows.push([x, z, h, 0, -1, type]);
  else rows.push([x, z, h, known?.crown ?? (major ? (major + (minor || major)) / 2 : h * 0.62), low ? 1 : 0, known?.type ?? type]);
});
for (const [x, z, h, crown] of GARDEN_TREES) rows.push([x, z, h, crown, 2, 1]);
for (const [x, z, radius, h] of SHRUBS) rows.push([x, z, h, radius * 2, 3, 1]);
fs.writeFileSync(process.argv[2], JSON.stringify(rows));
