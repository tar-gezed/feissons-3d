"""The cupule stone of La Charpine: its relief and its surface, drawn from the measures of cupules-survey.json.

    python scripts/bake_cupules.py [preview directory]

Writes assets/data/cupules.bin.gz (outline and heights, for the mesh of buildings/cupuleStone.js) and
assets/textures/cupules_{albedo,normal}.webp and moss_albedo.webp. No photograph goes into them: the cups, the
lichens and the wet hollows are placed where the photograph shows them and painted here.
"""

import gzip
import json
import struct
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SURVEY = json.loads((ROOT / "scripts/cupules-survey.json").read_text(encoding="utf8"))
HALF = (1.024, 0.768)  # metres on either side of the middle covered by the images
SIZE = (2048, 1536)
CELL = HALF[0] * 2 / SIZE[0]
GRID = (257, 193)  # heights for the mesh, 8 mm apart
rng = np.random.default_rng(1780)
xs = (np.arange(SIZE[0]) + 0.5) * CELL - HALF[0]
zs = (np.arange(SIZE[1]) + 0.5) * CELL - HALF[1]
X, Z = np.meshgrid(xs.astype("f4"), zs.astype("f4"))


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(size, x=None, z=None):
    """Smooth noise of variance one, features of `size` metres, read at (x, z)."""
    n = 4 + int(4 * HALF[0] / size) * 2
    field = cv2.GaussianBlur(rng.standard_normal((n, n)).astype("f4"), (0, 0), 0.8)
    field /= field.std()
    x, z = X if x is None else x, Z if z is None else z
    return cv2.remap(field, (x / size + n / 2).astype("f4"), (z / size + n / 2).astype("f4"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)


def turned(angle, stretch):
    c, s = np.cos(angle), np.sin(angle)
    return ((X * c + Z * s) / stretch).astype("f4"), (Z * c - X * s).astype("f4")


def blur(a, metres):
    return cv2.GaussianBlur(a.astype("f4"), (0, 0), metres / CELL)


def outline_distance():
    points = ((np.array(SURVEY["outline"]) + HALF) / CELL).round().astype(int)
    inside = np.zeros(SIZE[::-1], np.uint8)
    cv2.fillPoly(inside, [points], 1)
    return cv2.distanceTransform(inside, cv2.DIST_L2, 5) * CELL - cv2.distanceTransform(1 - inside, cv2.DIST_L2, 5) * CELL


def stone():
    edge = outline_distance()
    # Beds of the rock cut by the surface: thin steps that run across the slab, crumbled along the edges.
    u, v = turned(0.62, 3.2)
    beds = noise(0.055, u, v) + 0.5 * noise(0.02, u, v)
    flakes = sum(step(level, level + 0.05, beds) for level in (-1.5, -0.6, 0.35, 1.3))
    crumbled = np.exp(-np.abs(edge) / 0.055)
    height = 0.0045 * noise(0.30) + 0.0021 * noise(0.09) + 0.0008 * noise(0.03) + 0.0009 * flakes * (0.35 + 2.4 * crumbled)
    # The rim, worn round and chipped.
    chipped = np.clip(edge + 0.006 * noise(0.035) + 0.002 * noise(0.009), 0, 0.034)
    height -= 0.017 * (1 - chipped / 0.034) ** 2
    # Cups pecked into the rock: soft lips, a rounded bottom, never quite a circle.
    wobble = 1 + 0.13 * noise(0.035) + 0.07 * noise(0.013) + 0.03 * noise(0.005)
    pecked, wet, damp = np.zeros_like(height), np.zeros_like(height), np.zeros_like(height)
    for x, z, r, depth, water in SURVEY["cups"]:
        far = np.hypot(X - x, Z - z) * wobble / r
        pecked = np.maximum(pecked, (0.013 + 0.030 * depth * water + 0.006 * depth) * (0.35 + 0.65 * depth) * (1 - step(0.15, 1.25, far)))
        damp = np.maximum(damp, depth * (1 - step(0.45, 1.15, far)))
        if water:
            wet = np.maximum(wet, 1 - step(1.32, 1.52, far * (1 + 0.22 * noise(0.06)) + 0.07 * noise(0.008)))
    height -= pecked
    # Cracks: a few hair lines along the beds.
    cracks = np.zeros_like(height)
    for x, z, angle, length in ((0.52, -0.02, 1.0, 0.13), (0.62, 0.30, 0.9, 0.12), (0.15, -0.05, 0.45, 0.11), (0.30, 0.02, 1.1, 0.22), (0.05, 0.02, 1.2, 0.30), (-0.86, -0.18, 0.5, 0.16), (-0.02, 0.36, 1.25, 0.16)):
        c, s = np.cos(angle), np.sin(angle)
        along, across = (X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s
        line = np.exp(-(((across + 0.006 * noise(0.04)) / 0.0011) ** 2)) * (1 - step(0.35 * length, 0.5 * length, np.abs(along)))
        cracks = np.maximum(cracks, line)
    height -= 0.0022 * cracks
    grain = noise(0.0042) * 0.5 + noise(0.0023) * 0.6 + rng.standard_normal(X.shape).astype("f4") * 0.5
    pores = step(1.5, 2.6, noise(0.0031) + 0.4 * noise(0.03))
    fine = height + 0.00016 * grain + 0.00030 * noise(0.012) + 0.00022 * noise(0.006) - 0.0006 * pores

    # Lichens: crusts eaten away in the middle, their edge a lace of grains.
    lace = 0.50 * noise(0.011) + 0.42 * noise(0.0048) + 0.34 * noise(0.0024) + 0.22 * noise(0.0013)
    crust, pale = np.full_like(height, -9.0), np.zeros_like(height)
    for x, z, r, white in SURVEY["lichens"]:
        near = 1 - np.hypot(X - x, Z - z) / (r * 1.25)
        pale = np.where(near > crust, white, pale)
        crust = np.maximum(crust, near)
    lichen = step(0.0, 0.16, crust + 0.52 * lace - 0.16)
    dust = step(0.9, 2.1, noise(0.05) + 0.7 * noise(0.012)) * 0.42  # thin old crusts, hardly lighter than the rock
    fine += 0.0006 * lichen * (0.6 + 0.4 * lace)

    # Rock: blue grey, mottled, browned by the leaves; light where feet and rain have worn the high places.
    relief = blur(fine, 0.012) - blur(fine, 0.045)
    tone = 0.100 * np.exp(0.13 * noise(0.16) + 0.11 * noise(0.05) + 0.13 * noise(0.016) + 0.13 * noise(0.006) + 0.17 * grain - 0.5 * pores + 34 * np.clip(relief, -0.008, 0.004))
    rgb = tone[..., None] * np.array([0.965, 1.0, 1.045])
    brown = step(0.2, 1.8, noise(0.07) + 0.4 * noise(0.02))[..., None] * 0.55
    rgb = rgb * (1 - brown) + brown * tone[..., None] * np.array([1.12, 1.0, 0.82])
    soil = (damp * step(-0.6, 1.0, noise(0.02)))[..., None] * 0.6
    rgb = rgb * (1 - soil) + soil * np.array([0.070, 0.052, 0.034])
    rgb *= (1 - 0.45 * damp)[..., None] * (1 - 0.72 * cracks)[..., None]
    scratches = step(1.9, 2.6, noise(0.0022, *turned(1.05, 60)) + 0.5 * noise(0.05))[..., None] * 0.18
    rgb = rgb * (1 - scratches) + scratches * 0.24
    rgb = rgb * (1 - dust[..., None]) + dust[..., None] * np.array([0.185, 0.175, 0.145])
    white = np.array([0.50, 0.51, 0.48]) * pale[..., None] + np.array([0.30, 0.30, 0.25]) * (1 - pale[..., None])
    rgb = rgb * (1 - lichen[..., None]) + lichen[..., None] * white * (1 + 0.16 * lace)[..., None]
    # Rain water in the deep cups, and the dark ring it leaves around them.
    level = np.zeros_like(height)
    for x, z, r, depth, water in SURVEY["cups"]:
        if water and depth > 0.6:
            level = np.maximum(level, 1 - step(0.52, 0.58, np.hypot(X - x, Z - z) * wobble / r))
    fine = fine * (1 - level) + level * blur(height, 0.02)
    rgb *= (1 - 0.66 * wet)[..., None]
    shiny = np.maximum(0.55 * wet, level)
    # Sky seen from the hollows.
    sky = np.exp(-np.clip(blur(height, 0.022) - height, 0, None) * 62) * np.exp(-np.clip(blur(fine, 0.004) - fine, 0, None) * 420)
    rgb *= sky[..., None]
    return edge, height, fine, np.clip(rgb, 0.004, 1), shiny


def normals(height, cell):
    pad = np.pad(height, 1, mode="edge")
    dx = (pad[1:-1, 2:] - pad[1:-1, :-2]) / (2 * cell)
    dz = (pad[2:, 1:-1] - pad[:-2, 1:-1]) / (2 * cell)
    n = np.dstack([-dx, dz, np.ones_like(dx)])  # green up the image
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def moss(size=1024, metres=0.30):
    """A tile of moss: feathery shoots over one another, the lowest in the dark."""
    colour = np.zeros((size, size, 3), "f4")
    scale = size / metres
    shoots = 15000
    for k in range(shoots):
        layer = k / shoots
        x, y, angle, length = *rng.uniform(0, size, 2), rng.uniform(0, 2 * np.pi), rng.uniform(0.006, 0.013) * scale
        bend = rng.uniform(-0.7, 0.7)
        base = np.array([0.095, 0.150, 0.022]) * rng.uniform(0.75, 1.25) + np.array([0.035, 0.025, 0.0]) * rng.random()
        shade = base * (0.16 + 1.0 * layer**1.5)
        for wx in (0, -size, size) if x < 40 or x > size - 40 else (0,):
            for wy in (0, -size, size) if y < 40 or y > size - 40 else (0,):
                for i in range(9):
                    t = i / 8
                    a = angle + bend * t
                    px, py = x + wx + np.cos(a) * length * t, y + wy + np.sin(a) * length * t
                    arm = length * 0.24 * (1.05 - t) + 1
                    tip = shade * (0.7 + 0.7 * t)
                    for side in (-1, 1):
                        b = a + side * 0.95
                        to = (int(px + np.cos(b) * arm), int(py + np.sin(b) * arm))
                        cv2.line(colour, (int(px), int(py)), to, tuple(float(v) for v in tip), 1, cv2.LINE_AA)
    return np.clip(colour, 0.004, 1)


def srgb(c):
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0.0031308, None) ** (1 / 2.4) - 0.055)


def save(name, rgb, alpha=None, quality=88):
    image = np.clip(np.round(rgb * 255), 0, 255).astype(np.uint8)
    if alpha is not None:
        image = np.dstack([image, np.clip(np.round(alpha * 255), 0, 255).astype(np.uint8)])
    path = ROOT / f"assets/textures/{name}.webp"
    Image.fromarray(image).save(path, quality=quality, method=6, exact=True)
    print(name, image.shape, path.stat().st_size // 1024, "KB")
    if len(sys.argv) > 1:
        Image.fromarray(image[..., :3]).save(Path(sys.argv[1]) / f"{name}.jpg", quality=92)


def main():
    edge, height, fine, rgb, shiny = stone()
    # Alpha: 1 dry, 0.3 under water (never 0, so that the colours stay exact).
    save("cupules_albedo", srgb(rgb), 1 - 0.7 * shiny, 90)
    save("cupules_normal", normals(fine, CELL) * 0.5 + 0.5, quality=90)
    save("moss_albedo", srgb(moss()), quality=84)
    gx, gz = np.linspace(-HALF[0], HALF[0], GRID[0]), np.linspace(-HALF[1], HALF[1], GRID[1])
    mx, mz = np.meshgrid((gx + HALF[0]) / CELL - 0.5, (gz + HALF[1]) / CELL - 0.5)
    coarse = cv2.remap(blur(height, 0.0025), mx.astype("f4"), mz.astype("f4"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # Tenths of a millimetre.
    outline = np.round(np.array(SURVEY["outline"]) * 10000).astype("<i2")
    data = struct.pack("<4H", len(outline), *GRID, 0) + outline.tobytes() + np.round(coarse * 10000).astype("<i2").tobytes()
    (ROOT / "assets/data/cupules.bin.gz").write_bytes(gzip.compress(data, 9, mtime=0))
    print("heights", float(coarse.min()), float(coarse.max()), len(gzip.compress(data)) // 1024, "KB")


if __name__ == "__main__":
    main()
