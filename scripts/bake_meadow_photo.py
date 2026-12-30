"""Tone of the village meadows (assets/textures/meadowTone.webp), read on the drone photograph DJI_0118.

  python scripts/bake_meadow_photo.py

Red: brightness of the sward; green: dryness; blue: share of the photograph in both. Where the photograph does not see the
ground (behind a house, under a tree, out of the picture), the tone read on the old orthophoto stays: BASE. The camera is
that of tools/foliage/photo_trees.py; what hides the ground is found by a march through the LiDAR surface model. Only two
smoothed ratios are kept, no picture. `BOX` also stands in texturesBox.meadowTone of metadata.json.
"""
import io
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

REPO = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(REPO / "tools/review"), str(REPO / "tools/foliage")]
import photo_trees as photo  # noqa: E402
from common import external_data_dir, ground  # noqa: E402

BASE = "01be277:assets/textures/meadowTone.webp", (-480, -360, 410, 260)
BOX = (-480, -360, 410, 450)
W, H = 1024, 932
OUT = REPO / "assets/textures/meadowTone.webp"
# Ratio red / green of the photograph, cast removed, and the dryness that gives it in the page (same camera).
DRY = [0.90, 0.96, 1.02, 1.08, 1.14], [0.00, 0.25, 0.50, 0.75, 1.00]

# Level of the page for each dryness when red is 0.5.
LEVEL = [0.0, 0.25, 0.50, 0.75, 1.00], [144, 136, 136, 150, 160]


def sampler(values, box):
    """Bilinear reader of a grid whose rows run from north to south."""
    h, w = values.shape
    return lambda x, z, fill=0.0: nd.map_coordinates(
        values, [(z - box[1]) / (box[3] - box[1]) * h - 0.5, (x - box[0]) / (box[2] - box[0]) * w - 0.5], order=1, mode="constant", cval=fill)


def main():
    x = BOX[0] + (np.arange(W) + 0.5) / W * (BOX[2] - BOX[0])
    z = BOX[1] + (np.arange(H) + 0.5) / H * (BOX[3] - BOX[1])
    X, Z = np.meshgrid(x, z)
    step = 4
    gx, gz = np.arange(BOX[0] - 8, BOX[2] + 9, step), np.arange(BOX[1] - 8, BOX[3] + 9, step)
    coarse = np.array([[ground(a, b) for a in gx] for b in gz])
    land = lambda a, b: nd.map_coordinates(coarse, [(b - gz[0]) / step, (a - gx[0]) / step], order=1, mode="nearest")
    Y = land(X, Z)
    # What stands on the ground: houses, trees.
    tall = sampler(np.load(external_data_dir("lidar-hd") / "mnh-land-village.npy").clip(0, 40).astype(float), (-600, -420, 550, 450))
    d = np.stack([photo.EYE[0] - X, photo.EYE[1] - Y, photo.EYE[2] - Z], -1)
    flat = np.hypot(d[..., 0], d[..., 2])[..., None]
    d /= flat
    seen = nd.maximum_filter(tall(X, Z), 3) < 0.6
    for s in np.arange(1.0, 60, 0.8):
        a, b = X + d[..., 0] * s, Z + d[..., 2] * s
        seen &= Y + d[..., 1] * s > land(a, b) + tall(a, b) - 0.3
    u, v, _ = project(X, Y, Z)
    seen &= (u > 12) & (u < 3987) & (v > 12) & (v < 2987)
    pixels = np.asarray(Image.open(photo.PHOTO).convert("RGB")).astype(np.float32)
    pixels = np.stack([nd.gaussian_filter(pixels[..., c], 1.5) for c in range(3)], -1)
    c = np.stack([nd.map_coordinates(pixels[..., k], [v, u], order=1, mode="nearest") for k in range(3)], -1)
    red, blue, level = c[..., 0] / c[..., 1] * photo.WHITE[0], c[..., 2] / c[..., 1] * photo.WHITE[1], c @ photo.LUMA
    # Grass only: no shadow, no road, no gravel, no roof.
    seen &= (level > 96) & (level < 205) & (blue > 0.48) & (blue < 0.86) & (red < 1.28)
    seen = nd.binary_erosion(seen, iterations=1).astype(float)

    def spread(value, sigma):
        weight = nd.gaussian_filter(seen, sigma)
        return nd.gaussian_filter(value * seen, sigma) / np.maximum(weight, 1e-4), weight

    # Sharp where the photograph is sure, from further away in the small gaps.
    red_, trust = spread(red, 0.9)
    level_, _ = spread(level, 0.9)
    for sigma in (3, 8):
        r, w = spread(red, sigma)
        l, _ = spread(level, sigma)
        k = np.clip(trust / 0.35, 0, 1)
        red_, level_, trust = red_ * k + r * (1 - k), level_ * k + l * (1 - k), np.maximum(trust, w * 0.8)
    share = np.clip((trust - 0.06) / 0.30, 0, 1)
    far = np.clip(1.6 - np.hypot(X + 59, Z - 582) / 560, 0, 1)  # haze and small pixels at the back of the picture
    share *= nd.gaussian_filter(np.minimum(1, far * 2), 3)
    dry = np.interp(red_, *DRY)
    bright = 0.5 + ((level_ / np.interp(dry, LEVEL[0], LEVEL[1])) ** 2.2 - 1) / 0.55
    name, box = BASE
    raw = subprocess.run(["git", "show", name], cwd=REPO, capture_output=True, check=True).stdout
    old = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB")).astype(float) / 255
    old = [sampler(old[..., k], box)(X, Z, 0.5) for k in (0, 1)]
    # The orthophoto is of a dry summer: brought to the October of the photograph by what both of them see, and, near the
    # photographed meadows, by the tone of those (no edge where the picture stops).
    both = share > 0.7
    slope, mean = 0.45 * dry[both].std() / old[1][both].std(), dry[both].mean()
    old[1] = np.clip(mean + slope * (old[1] - old[1][both].mean()), 0, 1)
    old[0] = 0.5 + 0.6 * (old[0] - old[0][both].mean())
    near = nd.gaussian_filter(share, 28)
    pull = np.clip(near / 0.12, 0, 1)
    for k, value in ((0, np.clip(bright, 0, 1)), (1, dry)):
        around = nd.gaussian_filter(value * share, 28) / np.maximum(near, 1e-4)
        old[k] += pull * (around - nd.gaussian_filter(old[k], 28))
    # In the gaps, the shader trusts that tone as much as the photograph.
    trust = np.maximum(share, 0.9 * pull * (np.hypot(X + 59, Z - 582) < 620))
    print(f"orthophoto to photograph: {slope:.2f} x + {mean:.2f}")
    # Below the south road the sun is lower on the slope and reddens the straw of the page: greener there, as photographed.
    south = np.clip((Z - 325) / 40, 0, 1)
    dry, old[1] = dry * (1 - 0.30 * south), old[1] * (1 - 0.30 * south)
    out = np.stack([old[0] * (1 - share) + np.clip(bright, 0, 1) * share, old[1] * (1 - share) + dry * share, trust], -1)
    Image.fromarray(np.uint8(np.clip(out, 0, 1) * 255 + 0.5)).save(OUT, "WEBP", quality=88, method=6)
    meta = REPO / "assets/data/metadata.json"
    data = json.loads(meta.read_text(encoding="utf8"))
    assert data["texturesBox"].get("meadowTone") == list(BOX), "texturesBox.meadowTone of metadata.json"
    print(f"{OUT.name}: {OUT.stat().st_size // 1024} KB, photographed {100 * (share > 0.5).mean():.0f} % of the box")


def project(X, Y, Z):
    d = np.stack([X - photo.EYE[0], Y - photo.EYE[1], Z - photo.EYE[2]], -1)
    w = d @ photo.F
    u, v = 2000 + photo.FOCAL * (d @ photo.X) / w, 1500 - photo.FOCAL * (d @ photo.U) / w
    x, y = (u - 2000) / 2000, (v - 1500) / 1500
    b = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x**3, x * y * y], -1)
    return u + b @ photo.WARP[0], v + b @ photo.WARP[1], photo.FOCAL / w


if __name__ == "__main__":
    main()
