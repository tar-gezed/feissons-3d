import { describe, expect, it } from "vitest";
import { DRAINS, GULLIES, IRON_GAP, ROUND_COVERS, SQUARE_COVERS } from "../../src/world/roadIron.js";

const pieces = [
  ...Object.entries(DRAINS),
  ...ROUND_COVERS.map(([x, z]) => [`round cover ${x}, ${z}`, [[x, z]]]),
  ...GULLIES.map(([x, z]) => [`gully ${x}, ${z}`, [[x, z]]]),
  ...SQUARE_COVERS.map(([x, z]) => [`square cover ${x}, ${z}`, [[x, z]]]),
];

// Points every few centimetres along a channel.
const points = ([a, b = a]) => Array.from({ length: 81 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / 80, a[1] + ((b[1] - a[1]) * k) / 80]);

describe("iron of the roads", () => {
  it("never overlaps and never crowds: IRON_GAP metres between any two pieces", () => {
    const close = [];
    pieces.forEach(([name, line], i) => {
      for (const [other, far] of pieces.slice(i + 1)) {
        const gap = Math.min(...points(line).flatMap(([x, z]) => points(far).map(([u, v]) => Math.hypot(x - u, z - v))));
        if (gap < IRON_GAP) close.push(`${name} / ${other}: ${gap.toFixed(1)} m`);
      }
    });
    expect(close).toEqual([]);
  });

  it("stays rare: at most a dozen covers and gullies in the whole village", () => {
    expect(ROUND_COVERS.length + GULLIES.length + SQUARE_COVERS.length).toBeLessThanOrEqual(12);
  });
});
