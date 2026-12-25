// Meadow below the lance chalet: low shed of dark boards, piles of firewood under their sheets, kitchen garden, hydrant in its concrete niche at
// the bend of the D89B (panoramas NzDP1L, Kj05x7 and MZWWl0 of October 2024; plan of the Savoie PCRS, heights of the IGN LiDAR).
import * as T from "three";
import { mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { NICHE, NICHE_FLOOR } from "../../world/lanceChalet.js";
import { all, houseKit } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, object, paneWindow, sawnBoard, segment, setDoor } from "../primitives.js";
import { castSlab } from "../trough.js";
import { vegetableRow } from "./kitchenGardens.js";
import { corrugated } from "./logShelters.js";
import { hydrant } from "./virageBasin.js";

const BOARDS = 0x64483f, SHEET = 0x8d9a92, OLD = 0x6f7a72, STAKE = 0x9a8c78;

/** Frame of the shed: `u` down the slope from the ridge, `v` from the back to the door. */
const shedAt = (u, v) => [184.7 + 0.4313 * u - 0.9022 * v, 232.8 + 0.9022 * u + 0.4313 * v];
function shed() {
  const [N, S, BACK, FRONT] = [-3.4, 3.9, -4.3, -0.35], roof = (u) => 41 + (u < 0 ? 0.4 : -0.44) * u, under = (u) => roof(u) - 0.02;
  const kit = houseKit(shedAt), p = (u, v, y) => { const [x, z] = shedAt(u, v); return [x, y, z]; }, skin = (base) => all([base, "plaster", 0xa29f96], [99, "timber", BOARDS]);
  const f = kit.wall([N, FRONT], [S, FRONT], -1, under, skin(38.1), { ridge: 0 });
  kit.wall([N, BACK], [S, BACK], 1, under, skin(38.7), { ridge: 0 });
  kit.wall([N, BACK], [N, FRONT], -1, under, skin(38.3));
  kit.wall([S, BACK], [S, FRONT], 1, under, skin(37.6));
  const [x, , z] = f.at(3.05, 0, 0.3);
  setDoor(f, 3.05, ground(x, z) + 0.06, 0.8, 1.8, 0xc2a273);
  paneWindow(f, 3.3, 40.3, 0.34, 0.34, { columns: 1, frame: 0x8b6b55, pane: 0x4b555c });
  for (const [from, to, shade, seed] of [[-3.75, 0, OLD, 3], [4.45, 0, SHEET, 8]]) corrugated([p(from, 0, roof(from) + 0.05), p(from, -4.7, roof(from) + 0.05), p(to, -4.7, 41.05), p(to, 0, 41.05)], shade, { rust: 0.12, seed });
  for (const u of [N, -1.7, 0, 2, S]) for (const [a, b] of [[FRONT - 0.05, -0.04], [BACK + 0.05, -4.64]]) beam("timber", p(u, a, roof(u) - 0.09), p(u, b, roof(u) - 0.09), 0.09, 0x6d4e42, false, 0.12);
}

/** Two rows of logs back to back from `a` to `b` under a sheet: `high`, its height over the ground at both ends. */
function pile(a, b, wide, high, tone, seed, rust = 0.1) {
  const top = [ground(...a) + high, ground(...b) + high], e = [1, -1].map((orient) => segment(a, b, orient)), level = (u) => mix(top[0], top[1], u / e[0].len), foot = (u) => ground(...[e[0].at(u, 0)].map(([x, , z]) => [x, z])[0]) + 0.02;
  for (const [k, side] of e.entries()) logPile(side, 0, side.len, foot, (u) => level(u) - 0.06, wide / 2, seed + k, 0xa8937a, wide / 2);
  const cover = (u, d, lift) => e[0].at(u, level(u) + lift, d), over = wide / 2 + 0.14, len = e[0].len;
  corrugated([cover(-0.15, -over, 0.02), cover(len + 0.15, -over, 0.02), cover(len + 0.15, over, 0.1), cover(-0.15, over, 0.1)], tone, { rust, seed });
}

function garden() {
  for (const [k, crop] of ["leek", "cabbage", "leek", "beet", "tuft", "cabbage"].entries()) vegetableRow(crop, [171.9 + k * 0.62, 240.2 + k * 0.1], [174.6 + k * 0.62, 244.6 + k * 0.1 - k * 0.35], 880 + k, 0.35);
  for (const [k, [x, z]] of [[171, 240.2], [172.9, 238.6], [175.2, 240.7], [177.4, 238.6], [180.2, 243.1], [177.6, 244.8], [175, 246.3], [173.1, 243.4], [178.9, 240.8]].entries()) { const y = ground(x, z); beam("timber", [x, y - 0.1, z], [x + 0.03, y + 0.95 + 0.12 * (k % 4), z - 0.02], 0.035, STAKE, true); }
}

/** Moulded concrete niche open to the road, its cheeks cut back towards the foot. */
function niche() {
  const [x, z] = NICHE, yaw = 0.86, c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v, h) => [x + c * u - s * v, h, z + s * u + c * v], base = NICHE_FLOOR, tone = 0xc9c5ba;
  castSlab(at, [[-0.72, -0.42], [0.72, -0.42], [0.72, 0.6], [-0.72, 0.6]], () => base, base - 0.5, tone);
  castSlab(at, [[-0.72, -0.52], [0.72, -0.52], [0.72, -0.42], [-0.72, -0.42]], () => base + 1, base - 0.5, tone);
  const cheek = sawnBoard(new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, -0.44], [0.18, -0.2], [0.02, 0], [-0.04, 0.44], [-0.07, 0.5], [-0.5, 0.5]].map((q) => new T.Vector2(...q))));
  for (const u of [-0.67, 0.67]) { const [cx, , cz] = at(u, 0.08, 0); object(cheek, "plaster", cx, base + 0.5, cz, 1, 1, 0.1, -yaw - Math.PI / 2, tone); }
  const [hx, , hz] = at(0.08, 0.02, 0);
  hydrant(hx, hz, yaw, base - 0.24);
}

export function addMeadowShed() {
  shed();
  pile([177.9, 235.9], [183.6, 233.75], 1, 1.3, 0xa9aeac, 891);
  pile([178.9, 237.75], [183.2, 235.6], 0.85, 1.15, 0x8d9693, 894, 0.3);
  pile([180.4, 240.8], [185, 238.4], 0.85, 0.95, 0xb9bdba, 897);
  pile([168.8, 243.5], [171.7, 247.7], 1.3, 1.05, 0xa4aaa8, 900, 0.2);
  garden();
  niche();
}
