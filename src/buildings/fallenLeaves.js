// Leaves fallen on hard ground, each one a real curled leaf in the batch "standingGrass": nothing to swap or to fade with the distance.
import { color, mix, seedRandom } from "../core/utils.js";

const FRESH = [0xe0aa3c, 0xd29a34, 0xc98a2c, 0xd8a840, 0xb98a30, 0xc9702c, 0xb0a044], OLD = [0x8a5c30, 0x6e4727, 0x9c6e3a, 0x573a24, 0x7d5a36];

/**
 * `count` leaves; `spot(random)` returns [x, y, z, heap] or null: the foot of a leaf and how deep the others lie under it (0 to 1). Pointed ovals folded
 * along their midrib and curled as they dry. The first ones, at the bottom, are old, brown and flat; the last ones lie on them, tilted every way.
 */
export function fallenLeaves(batch, count, spot, { seed = 1, size = 0.066, old = 0.4 } = {}) {
  const random = seedRandom(seed);
  for (let i = 0; i < count; i++) {
    const place = spot(random), share = i / count, turn = random() * Math.PI * 2, brown = random() < mix(1, old * 0.55, Math.min(1, share * 1.8));
    const long = size * mix(0.66, 1.2, random()), wide = long * mix(0.24, 0.32, random()), fold = mix(0.05, 0.75, random() ** 1.4) * (random() < 0.8 ? 1 : -0.6), curl = mix(-0.25, 0.7, random()), pitch = (random() - 0.5) * mix(0.15, 0.9, share), roll = (random() - 0.5) * mix(0.15, 1.1, share), light = mix(0.36, 0.82, random()) * mix(0.6, 1, Math.min(1, share * 2)), pick = random();
    if (!place) continue;
    const [x, y, z, heap] = place, [c, s] = [Math.cos(turn), Math.sin(turn)], tone = color(brown ? OLD[Math.floor(pick * OLD.length)] : FRESH[Math.floor(pick * FRESH.length)]).multiplyScalar(light), base = y + 0.004 + 0.03 * heap * share;
    const point = (t, w) => {
      const a = (t - 0.5) * long, b = w * wide, up = Math.abs(w) * wide * fold + long * curl * (t - 0.45) ** 2 * 1.5 + a * pitch + b * roll;
      return [x + c * a - s * b, base + Math.max(0, up + 0.5 * long * Math.abs(pitch) + wide * Math.abs(roll) * 0.6), z + s * a + c * b];
    };
    // Rib paler than the blade, edges browned.
    const rib = tone.clone().multiplyScalar(1.08), rim = tone.clone().lerp(color(OLD[1]), brown ? 0.25 : 0.3 * pick);
    const line = [0, 0.32, 0.68, 1].map((t) => point(t, 0));
    for (const w of [-1, 1]) {
      const a = point(0.27, w * 0.92), b = point(0.62, w), order = (list) => (w < 0 ? list : [...list].reverse()), put = (points, tones) => batch.blend(order(points), order(tones), points.map(() => [0.5, 0.8]));
      put([line[0], line[1], a], [rib, rib, rim]);
      put([line[1], line[2], b, a], [rib, rib, rim, rim]);
      put([line[2], line[3], b], [rib, rim, rim]);
    }
  }
}
