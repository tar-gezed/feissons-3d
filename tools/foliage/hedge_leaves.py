"""Leaves of the clipped hedges, bushes and creepers (src/foliage/leafCover.js), painted here: no outside picture.

  python tools/foliage/hedge_leaves.py [OUT_DIR]     (default: assets/textures)

hedge_leaves.webp: sixteen tufts of six to nine hornbeam leaves in 4 x 4 cells of 17 cm. It holds data, not a colour, so
that one sheet serves every hedge: red = light of the leaf (0.5 is its mean), green = how far this leaf has turned
towards autumn, blue = wood of the twigs, alpha = outline. The page mixes them with the hue of the hedge.
hedge_leaves_normal.webp: relief, each leaf with its own lean.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from orchard_textures import bleed, save
from wild_textures import Sheet, leaf, ovate

CELL, SIDE, WIDE = 384, 4, 0.17


class Tuft(Sheet):
    def lay(self, c, a, n, shade=0.40):
        # Only the light is shaded by the leaf above, not the data of the other channels.
        if shade:
            s = np.roll(cv2.GaussianBlur(a, (0, 0), 0.0028 * self.ppm) * shade, int(0.0022 * self.ppm), 0)
            self.c[..., 0] *= 1 - s * (1 - a)
        super().lay(c, a, n, 0)


def tuft(k):
    rng = np.random.default_rng(4100 + k)
    s = Tuft(WIDE, WIDE, 3600)
    mid = WIDE / 2
    leaves = []
    for _ in range(3):
        way, off = rng.uniform(0, 2 * np.pi), rng.normal(size=2) * 0.022
        d = np.array([np.sin(way), np.cos(way)])
        a, b = mid + off - d * 0.052, mid + off + d * 0.040
        bend = np.array([d[1], -d[0]]) * rng.normal(0, 0.008)
        pts = [a, (a + b) / 2 + bend, b]
        s.line(pts, 0.0011, 0.0006, (0.36, 0.5, 1.0), 0.2)
        for i, t in enumerate(np.linspace(0.12, 1.0, rng.integers(4, 6))):
            p = (1 - t) ** 2 * a + 2 * t * (1 - t) * (mid + off + bend * 2) + t * t * b
            turn = way + (rng.normal(0, 0.2) if t == 1 else (1 if i % 2 else -1) * np.radians(rng.normal(55, 13)))
            leaves.append((p, turn))
    for i in rng.permutation(len(leaves)):
        p, turn = leaves[i]
        long = rng.uniform(0.042, 0.060)
        tip = p + np.array([np.sin(turn), np.cos(turn)]) * long
        over = np.maximum(0, np.abs(tip - mid) - (mid - 0.010)) * np.sign(tip - mid)
        foot = np.clip(p - over, 0.012, WIDE - 0.012)
        light, ripe = np.clip(rng.normal(132, 24), 80, 190), rng.uniform(8, 200)
        pic = leaf(rng, ovate, 9, 0.22, (light, ripe, 0), (light * 0.84, min(250, ripe + 70), 0), 0.24, (light * 1.22, ripe * 0.9, 20), wavy=0.02)
        s.blade(pic, foot, turn, long, long * 0.60 * rng.uniform(0.60, 1.0), 1.0, rng.normal(size=2) * 0.42)
    s.a[:6] = s.a[-6:] = s.a[:, :6] = s.a[:, -6:] = 0
    f = lambda i: cv2.resize(i, (CELL, CELL), interpolation=cv2.INTER_AREA)
    a = f(s.a)
    c, n = f(s.c * s.a[..., None]) / np.maximum(a, 1e-3)[..., None], f(s.n)
    n = np.dstack([n, np.ones_like(a)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return np.dstack([bleed(np.clip(c, 0, 1), a), a]), n * 0.5 + 0.5


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "assets/textures"
    n = CELL * SIDE
    alb, nor = np.zeros((n, n, 4)), np.zeros((n, n, 3))
    for k in range(SIDE * SIDE):
        y, x = k // SIDE * CELL, k % SIDE * CELL
        alb[y:y + CELL, x:x + CELL], nor[y:y + CELL, x:x + CELL] = tuft(k)
    print("alpha", (alb[..., 3] > 0.5).mean().round(3), "light", alb[..., 0][alb[..., 3] > 0.5].mean().round(3))
    save(out / "hedge_leaves.webp", alb, 84)
    save(out / "hedge_leaves_normal.webp", cv2.resize(nor.astype(np.float32), (n // 2, n // 2), interpolation=cv2.INTER_AREA), 80)
