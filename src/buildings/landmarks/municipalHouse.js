import { color } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { boardWall, closedShutters, plankGuard } from "../facades/helpers.js";
import { ball, beam, box, fixtureBox, openGlazing, panelDoor, pottedFlowers, segment, setDoor, sign, windowFrame } from "../primitives.js";
import { roofHeightAt } from "../roofs.js";

const HOUSE = "BATIMENT0000000216583896";
const DOOR_FACE = -0.118; // boards of a door set back in a rendered wall
let ground;
const at = (u, e, d = 0.3) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
const xz = (p) => [p[0], p[2]];

/** Boards nailed on a wall, stopped around its windows [u, y, w, h]. */
function boardsAround(e, from, to, low, high, shade, windows, options) {
  const cuts = [from, ...windows.flatMap(([u, , w]) => [u - w / 2, u + w / 2]), to];
  for (let i = 1; i < cuts.length; i++) {
    const hole = i % 2 === 0 && windows[i / 2 - 1], seeded = { ...options, seed: (options.seed ?? 0) + i * 3 };
    if (!hole) boardWall(e, cuts[i - 1], cuts[i], low, high, shade, seeded);
    else {
      boardWall(e, cuts[i - 1], cuts[i], low, () => hole[1] - hole[3] / 2, shade, seeded);
      boardWall(e, cuts[i - 1], cuts[i], () => hole[1] + hole[3] / 2, high, shade, seeded);
    }
  }
}

/** Valley side: the same render, two concrete balconies behind dark planks. */
function southFront() {
  // South front measured on qFhOdK7N (Oct. 2024): the same render, two concrete balconies with dark plank guards,
  // glazed doors to the garden, small windows in the boards of the gable.
  const south=segment([-50.7,31.4],[-38.1,24.2],-1),frame=0x5f4334,plank=0x7b6452;
  const xz=p=>[p[0],p[2]],lawn=u=>{const [x,,z]=south.at(u,0,.2);return ground(x,z)+.08;};
  for(const [u0,u1,floor] of [[2.2,13.4,58.7],[3.2,13.2,56.0]]){
    const middle=(u0+u1)/2,span=u1-u0;
    fixtureBox(south,"plaster",middle,floor-.11,.55,span,.22,1.1,0xcdc6b7);
    plankGuard(south,u0,u1,floor,1.075,plank);
    for(const u of [u0,u1])plankGuard(segment(xz(south.at(u,0,0)),xz(south.at(u,0,1.08)),u<middle?-1:1),0,1.06,floor,.03,plank,{seed:3});
  }
  for(const [a,b] of [[3.45,4.69],[7.0,8.15],[9.2,10.37],[11.53,12.68]])openGlazing(south,(a+b)/2,57.12,b-a,2.2,frame,true);
  for(const [a,b] of [[3.54,4.49],[6.94,8.18],[11.53,12.57]])openGlazing(south,(a+b)/2,59.85,b-a,2.25,frame,true);
  panelDoor(south,3.14,lawn(3.14)+.02,1.6,2.12,0x7a5644);
  panelDoor(south,12.05,lawn(12.05)+.02,1.14,2.12,frame);
  for(const [u,y,ww,hh] of [[8.35,54.68,.55,.75],[2.0,57.88,.62,.74],[2.7,60.85,.5,.6],[7.56,63.15,.95,1.0],[10.82,63.0,.62,.95]])windowFrame(south,u,y,ww,hh,color(frame),false);
  closedShutters(south,4.22,63.2,.8,1.05,0x74503c,{leaves:1});
  for(let i=0;i<6;i++)fixtureBox(south,"timber",7.34,64.5+i*.09,.09,.4,.05,.03,0x8f8073);
  fixtureBox(south,"timber",1.47,56.55,.04,.82,.28,.05,0x7b4a35);
  // Boxes of the roller shutters over the glazed doors, lamp by the entrance.
  for (const [a, b] of [[3.45, 4.69], [7.0, 8.15], [9.2, 10.37], [11.53, 12.68]]) fixtureBox(south, "paint", (a + b) / 2, 58.31, 0.09, b - a + 0.12, 0.17, 0.18, 0x54443b);
  for (const [a, b] of [[3.54, 4.49], [6.94, 8.18], [11.53, 12.57]]) fixtureBox(south, "paint", (a + b) / 2, 61.06, 0.09, b - a + 0.12, 0.17, 0.18, 0x54443b);
  const [x, y, z] = south.at(4.15, 55.5, 0.12);
  ball("glass", x, y, z, 0.12, 0.12, 0.12, 0, 0xe9e6dc);
}

/** Yard side: door of the municipal garage, dark boards with two zinc strips, low door of the cellar. */
function westWall() {
  // West wall (l5l04WEE, MKbOq9u8): door of the municipal garage in the lean-to, dark boards with two zinc strips
  // and small windows, low door and window of the cellar.
  const lane=segment([-57.4,20.6],[-50.7,31.4],-1),dark=0x4f382c,yard=u=>{const [x,,z]=lane.at(u,0,.3);return ground(x,z);};
  const sill1=yard(1.7);
  setDoor(lane,1.7,sill1,2.46,2.85,color(dark));
  for(const y of [58.6,61.0])fixtureBox(lane,"zinc",5.4,y,.02,4,.035,.05,0xb9bfc2);
  windowFrame(lane,5.65,57.82,.6,.88,color(0x6a4630),false);
  windowFrame(lane,5.4,60.18,.56,.82,color(0x6a4630),false);
  windowFrame(lane,9.15,57.88,.52,.74,color(0x6a4630),false);
  windowFrame(lane,7.1,55.3,.38,.62,color(0x4a3a30),false);
  setDoor(lane,6.1,yard(6.1),.8,1.85,color(0x5b5147));
  // Painted by hand on the boards of the door (l5l04WEE).
  sign(lane, 1.7, sill1 + 1.62, DOOR_FACE, 1.5, 0.62, (ctx, W, H) => {
    ctx.fillStyle = "#e6e0d4";
    ctx.textAlign = "center";
    ctx.font = "500 50px Arial";
    ctx.fillText("GARAGE COMMUNAL", W * 0.5, H * 0.3, W * 0.82);
    ctx.fillText("STATIONNEMENT INTERDIT", W * 0.5, H * 0.82, W * 0.96);
  }, true);
}

/** Lane side (MRh4PN, b4DaA_LM): boards under the ridge, windows, board of the parking, number. */
function northWall() {
  const north = segment([-57.4, 20.6], [-44.9, 11.6], 1), eave = (u) => 62.51 - 0.475 * Math.abs(u - 7.95), frame = 0x5e4334;
  const loft = [7.6, 60.28, 0.56, 0.72];
  boardsAround(north, 6.8, 12.2, () => 57.45, eave, 0x7a4d38, [[loft[0], loft[1], loft[2] + 0.06, loft[3] + 0.06]], { width: 0.15, depth: 0.045, seed: 4, spread: 0.55, back: null });
  windowFrame(north, ...loft, color(frame), false);
  for (const [u0, u1] of [[6.8, 7.2], [8.0, 12.2]]) beam("zinc", north.at(u0, 59.92, 0.1), north.at(u1, 59.92, 0.1), 0.04, 0xb9bfc2);
  fixtureBox(north, "timber", 9.05, 58.55, 0.09, 0.34, 0.34, 0.03, 0xa08a6c);
  for (let r = 0; r < 5; r++) fixtureBox(north, "timber", 9.05, 58.43 + r * 0.06, 0.115, 0.27, 0.025, 0.025, 0x7d6a52);
  for (const u of [5.2, 2.95]) openGlazing(north, u, 58.02, 1.04, 0.72, frame);
  windowFrame(north, 5.4, 60.15, 0.62, 0.86, color(frame), false);
  windowFrame(north, 13.65, 58.02, 0.46, 0.74, color(frame), false);
  sign(north, 9.95, 57.22, 0.035, 0.34, 0.42, (ctx, W, H) => {
    ctx.fillStyle = "#a9663f";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#4a2718";
    ctx.textAlign = "center";
    ctx.font = "600 50px Arial";
    ["PARKING", "RÉSERVÉ", "AUX", "GÎTES"].forEach((line, i) => ctx.fillText(line, W / 2, 60 + i * 60, W - 40));
  });
  sign(north, 15.12, 58.02, 0.03, 0.17, 0.13, (ctx, W, H) => {
    ctx.fillStyle = "#6b3a2a";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#f1ece2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 170px Arial";
    ctx.fillText("28", W / 2, H / 2 + 10);
  });
  // Windows of the tall volume above that roof.
  const upper = segment([-56.4, 23.74], [-42.22, 15.62], 1);
  windowFrame(upper, 5.0, 63.0, 0.8, 1.1, color(frame), false);
  for (const [u, y] of [[6.9, 64.6], [8.75, 64.9], [10.4, 63.15], [11.4, 62.95]]) windowFrame(upper, u, y, 0.42, 0.56, color(frame), false);
}

/** Entrance on the school side (UvUQ2P, n21lfl): landing with gratings under the roof, double door, plank guard. */
function porch(mesh) {
  const wall = segment([-44.9, 11.6], [-42.8, 15.2], 1), wood = 0x5c4032, level = 55.95, end = 3.95, out = 1.42, post = 1.38;
  const grating = (u, y, w, d, depth) => {
    fixtureBox(wall, "stone", u, y - 0.09, d, w, 0.13, depth, 0xa29c90);
    fixtureBox(wall, "iron", u, y - 0.0125, d, w - 0.03, 0.025, depth - 0.04, 0x3a3c3d);
    // Bars of the grating, over the dark of its holes.
    const n = Math.round(w / 0.066), inside = w - 0.05;
    for (let i = 0; i < n; i++) fixtureBox(wall, "zinc", u - inside / 2 + (inside * (i + 0.5)) / n, y + 0.004, d, 0.022, 0.012, depth - 0.06, 0x5c6063);
    for (const s of [-0.33, 0, 0.33]) fixtureBox(wall, "zinc", u, y + 0.003, d + s * depth, inside, 0.012, 0.022, 0x5c6063);
  };
  for (let u = 0; u < end - 0.1; u += end / 5) grating(u + end / 10, level, end / 5, out / 2, out);
  fixtureBox(wall, "zinc", 0.03, level + 0.004, out / 2, 0.05, 0.012, out, 0xc4c8c9);
  for (const k of [1, 2]) {
    const u = -0.36 * (k - 0.5), y = level - 0.2 * k, foot = Math.min(at(u, wall), at(u, wall, out)) - 0.15;
    fixtureBox(wall, "stone", u, (y - 0.155 + foot) / 2, out / 2, 0.36, y - 0.155 - foot, out, 0x9a948a);
    grating(u, y, 0.36, out / 2, out);
  }
  // Masonry under both ends of the landing; it is open between them.
  for (const u of [0.12, end - 0.12]) {
    const foot = Math.min(at(u, wall), at(u, wall, out)) - 0.2;
    fixtureBox(wall, "stone", u, (level - 0.155 + foot) / 2, out / 2, 0.24, level - 0.155 - foot, out - 0.02, 0x9a948a);
  }
  panelDoor(wall, 2.0, level + 0.05, 1.3, 2.2, 0x5a3c2c);
  fixtureBox(wall, "stone", 2.0, level + 0.02, 0.05, 1.5, 0.06, 0.34, 0xb5aea0);
  const beamY = roofHeightAt(mesh, ...xz(wall.at(2, 0, post))) - 0.35;
  for (const u of [0.35, 3.6]) {
    const foot = at(u, wall, post) - 0.15;
    fixtureBox(wall, "timber", u, (foot + beamY) / 2, post, 0.17, beamY - foot, 0.17, wood);
    for (const s of [-1, 1]) if (u + s * 0.75 > 0 && u + s * 0.75 < end) beam("timber", wall.at(u, beamY - 0.72, post), wall.at(u + s * 0.72, beamY - 0.05, post), 0.1, wood);
    beam("timber", wall.at(u, beamY + 0.02, 0), wall.at(u, beamY + 0.02, post), 0.13, wood, false, 0.16);
  }
  beam("timber", wall.at(-0.45, beamY + 0.02, post), wall.at(end + 0.1, beamY + 0.02, post), 0.16, wood, false, 0.19);
  plankGuard(wall, 0.44, end, level + 0.06, out + 0.02, 0x6b4c3c, { height: 0.98, seed: 2 });
  plankGuard(segment(xz(wall.at(end, 0, 0)), xz(wall.at(end, 0, out)), 1), 0.02, out, level + 0.06, 0, 0x6b4c3c, { height: 0.98, seed: 5 });
  for (const [u, w] of [[0.95, 0.34], [2.6, 0.55]]) {
    fixtureBox(wall, "stone", u, level + 0.9, out + 0.16, w, 0.17, 0.19, 0xb4694a);
    const [x, y, z] = wall.at(u, level + 1.04, out + 0.16);
    pottedFlowers(x, y, z, 0.2, [0xd9c9b8, 0xc9707a]);
  }
  fixtureBox(wall, "iron", 1.1, level + 2.35, 0.06, 0.16, 0.16, 0.06, 0x8c8a84);
  const lamp = wall.at(1.1, level + 2.35, 0.16);
  box("glass", lamp[0], lamp[1], lamp[2], 0.15, 0.17, 0.15, 0, 0xe2dfd2);
}

/** School side of the tall volume: windows in its boards, downpipe at its corner. */
function eastWall() {
  const east = segment([-42.8, 15.2], [-39.98, 20.59], 1), frame = color(0x5e4334);
  windowFrame(east, 3.3, 57.97, 0.74, 1.05, frame, false);
  windowFrame(east, 3.6, 61.4, 0.56, 0.5, frame, false);
  beam("zinc", east.at(0.02, 58.87, 0.06), east.at(5.53, 58.87, 0.06), 0.04, 0xb9bfc2);
  beam("paint", east.at(0.78, at(0.78, east) - 0.05, 0.12), east.at(0.78, 62.0, 0.12), 0.05, 0x54402f, true);
}

/** Tubes that hold the snow, on brackets screwed to the sheets (PCRS: two lines on each slope). */
function snowGuards(mesh) {
  for (const [p, q] of [
    [[-41.7, 16.3], [-37.6, 23.5]], [[-44.5, 17.7], [-40.4, 24.9]], [[-55.6, 23.9], [-51.5, 30.9]], [[-52.9, 22.3], [-48.8, 29.3]],
    [[-45.1, 11.0], [-42.6, 15.35]], [[-47.6, 12.8], [-45.2, 17.0]], [[-57.9, 20.5], [-56.6, 22.8]], [[-55.0, 18.4], [-53.7, 20.7]],
  ]) {
    const y = ([x, z]) => roofHeightAt(mesh, x, z) + 0.13, length = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(length / 1.6));
    beam("zinc", [p[0], y(p), p[1]], [q[0], y(q), q[1]], 0.018, 0xa9aeb0, true);
    for (let i = 0; i <= n; i++) {
      const t = 0.03 + (0.94 * i) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, foot = roofHeightAt(mesh, x, z);
      beam("zinc", [x, foot - 0.01, z], [x, foot + 0.17, z], 0.03, 0x6d7174);
    }
  }
}

/** Painted board of the school children at the end of the fence of the bay (UvUQ2P). */
function slowDownSign() {
  const x = -42.35, z = 9.55, foot = ground(x, z), panel = segment([x + 0.12, z - 0.36], [x - 0.12, z + 0.36], 1);
  const face = panel.normal[0] < 0 ? 1 : -1;
  beam("zinc", [x, foot - 0.1, z], [x, foot + 2.86, z], 0.025, 0xb4b8ba, true);
  fixtureBox(panel, "paint", panel.len / 2, foot + 2.4, face * 0.04, 0.76, 0.96, 0.02, 0xd8d8d4);
  const turned = face > 0 ? panel : segment([x - 0.12, z + 0.36], [x + 0.12, z - 0.36], 1);
  sign(turned, turned.len / 2, foot + 2.4, 0.058, 0.76, 0.96, (ctx, W, H) => {
    ctx.fillStyle = "#f1efe8";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#b5402f";
    ctx.lineWidth = 9;
    ctx.strokeRect(6, 5, W - 12, H - 10);
    ctx.fillStyle = "#2b2b2d";
    ctx.textAlign = "center";
    ctx.font = "600 34px Arial";
    ctx.fillText("ROULEZ GENTIMENT", W / 2, 44, W - 60);
    ctx.fillText("POUR LES PETITS", W / 2, 236, W - 60);
    ["#c8372d", "#e0a526", "#4f8a3c", "#2f6fa8", "#d9772c"].forEach((tint, i) => {
      const cx = 90 + i * 84, cy = 96 + (i % 2) * 22;
      ctx.fillStyle = tint;
      ctx.fillRect(cx - 20, cy + 12, 40, 44);
      ctx.fillStyle = "#e8b99a";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 20, 12, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#3a3f58";
      ctx.fillRect(cx - 17, cy + 56, 12, 26);
      ctx.fillRect(cx + 5, cy + 56, 12, 26);
    });
  });
}

/** 129: the old presbytery, now flats, the municipal garage and the lodgings. */
export function addMunicipalHouse(ctx = null) {
  const context = getBuildingContext(ctx);
  ground = context.ground;
  const { mesh } = context.geo.reconstructedRoofs[HOUSE];
  southFront();
  westWall();
  northWall();
  eastWall();
  porch(mesh);
  snowGuards(mesh);
  slowDownSign();
}
