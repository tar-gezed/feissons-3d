"""Bakes the colours of the mountains from the IGN aerial photographs (scripts/fetch_ortho.py, Licence Ouverte 2.0).

  python scripts/bake_ortho.py

assets/textures/ortho_{mid,far}.webp   4096 x 4096, sRGB albedo over the boxes of fetch_ortho.py. The photographs were taken on
    a summer morning; the scene is a late afternoon in October: the light of their sun is divided out with the slopes of the
    relief, then the high meadows turn tan and the broadleaved woods russet and yellow, as the panoramas show them.
assets/textures/ortho_{mid,far}_light.webp   1024 x 1024 for the light profiles, which have no relief maps (bake_relief.py): the light
    of the sun on the crests and gullies the meshes round off is painted in.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as ba  # noqa: E402
from bake_relief import spectral  # noqa: E402
from fetch_ortho import BOXES, SIZE, STORE  # noqa: E402

ba._ensure_heavy_deps()


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def linear(s):
    return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)


def encoded(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def carved(name, normal):
    """Light of the sun of the scene on the real slope, over the light on the slope of the mesh."""
    grid = ba._load_terrain_grid(json.loads((ba.DATA_DIR / "metadata.json").read_text(encoding="utf-8"))["terrain"], name)
    (x0, z0, x1, _), (gx0, gz0, gx1, _) = BOXES[name], grid["box"]
    cell = (x1 - x0) / SIZE
    pitch = (gx1 - gx0) / (grid["w"] - 1)
    x, z = np.meshgrid(x0 + (np.arange(SIZE) + 0.5) * cell, z0 + (np.arange(SIZE) + 0.5) * cell)
    mesh = cv2.remap(grid["heights"].astype(np.float32), ((x - gx0) / pitch).astype(np.float32), ((z - gz0) / pitch).astype(np.float32), cv2.INTER_LINEAR)
    gz, gx = np.gradient(cv2.GaussianBlur(mesh, (0, 0), pitch / cell * 0.45), cell)
    sun = np.float32(ba.SUN_DIRECTION) / np.linalg.norm(ba.SUN_DIRECTION)
    smooth = np.dstack([-gx, np.ones_like(gx), -gz])
    smooth /= np.linalg.norm(smooth, axis=2, keepdims=True)
    return (0.22 + np.clip(normal @ sun, 0, 1)) / (0.22 + np.clip(smooth @ sun, 0, 1))


def bake(name):
    box, metres = BOXES[name], (BOXES[name][2] - BOXES[name][0]) / SIZE
    photo = linear(np.asarray(Image.open(STORE / f"{name}.png").convert("RGB")).astype(np.float32) / 255)
    level = cv2.GaussianBlur(np.load(STORE / f"{name}-heights.npy"), (0, 0), 12 / metres)
    gx, gz = cv2.Sobel(level, cv2.CV_32F, 1, 0, ksize=3) / 8 / metres, cv2.Sobel(level, cv2.CV_32F, 0, 1, ksize=3) / 8 / metres
    up = 1 / np.sqrt(1 + gx * gx + gz * gz)
    normal = np.dstack([-gx * up, up, -gz * up])
    light = photo @ np.float32([0.25, 0.62, 0.13])
    # Light of the photograph: luminance of the woods against their slope, a plane in the normal.
    broad = cv2.GaussianBlur(light, (0, 0), 30 / metres)
    woods = (broad < np.percentile(broad, 45)) & (level < 1900)
    pick = np.flatnonzero(woods.ravel())[:: max(1, int(woods.sum() // 200000))]
    plane, *_ = np.linalg.lstsq(normal.reshape(-1, 3)[pick], broad.ravel()[pick], rcond=None)
    lit = np.clip(normal @ plane, 0.25 * plane[1], None) / plane[1]
    print(f"  {name}: light of the photograph {np.round(plane / np.linalg.norm(plane), 2)}", flush=True)
    photo = photo / np.clip(lit, 0.5, 1.6)[..., None]

    r, g, b = np.moveaxis(photo, 2, 0)
    light = photo @ np.float32([0.25, 0.62, 0.13])
    smooth = cv2.GaussianBlur(light, (0, 0), max(0.7, 7 / metres))
    dark = 1 - step(0.055, 0.105, smooth)  # woods
    green = step(0.98, 1.12, cv2.GaussianBlur(g, (0, 0), 6 / metres) / (cv2.GaussianBlur(r, (0, 0), 6 / metres) + 1e-4))
    patch, fine = (cv2.resize(spectral(1024, k, 3, 400, 700 + i), (SIZE, SIZE), interpolation=cv2.INTER_CUBIC) for i, k in enumerate((1.5, 0.9)))
    # Broadleaved woods: the lighter greens below the conifers, russet, yellow and still green by turns.
    leafy = dark * step(0.6, 1.25, smooth / np.median(smooth[woods]) + 0.30 * patch + 0.12 * fine) * (1 - step(1000, 1550, level + 150 * patch))
    turn = 0.9 * patch + 0.7 * fine
    tones = np.float32([[0.150, 0.112, 0.036], [0.128, 0.070, 0.034], [0.098, 0.098, 0.034]])
    pick = np.dstack([step(-0.2, 0.7, turn), step(-0.3, 0.6, -turn), np.full_like(turn, 0.35)])
    autumn = (pick / pick.sum(2, keepdims=True)) @ tones
    photo = photo * (1 - 0.55 * leafy[..., None]) + autumn * (light / 0.055).clip(0.35, 1.7)[..., None] * 0.55 * leafy[..., None]
    # Meadows: green in the valley, tan above the woods, where the bilberry heaths turn red.
    meadow = (1 - dark) * (0.35 + 0.65 * green)
    tan = np.maximum(meadow * step(1250, 1900, level + 160 * patch), 0.5 * dark * step(1700, 2050, level + 160 * patch)) * (1 - 0.6 * step(2500, 2900, level))
    photo = photo * (1 + tan[..., None] * (np.dstack([1.50 + 0.25 * step(0, 1.5, patch), np.full_like(patch, 1.0), np.full_like(patch, 0.72)]) - 1))
    # The crowns seen from the side are darker and greener than their sunlit tops.
    grey = (photo @ np.float32([0.25, 0.62, 0.13]))[..., None]
    photo = photo * (1 - dark[..., None]) + np.clip(grey + (photo - grey) * 1.35, 0, None) * 0.74 * dark[..., None]
    # The haze of the air under the plane: a little blue in the dark tones.
    photo = np.clip(photo - np.float32([0.004, 0.006, 0.011]), 0.004, None)
    photo = photo * np.float32([0.80, 0.74, 0.58])
    small = cv2.resize((photo * carved(name, normal)[..., None].clip(0.4, 1.7)).astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA)
    path = ba.TEX_DIR / f"ortho_{name}_light.webp"
    Image.fromarray(np.rint(encoded(small) * 255).astype(np.uint8)).save(path, "WEBP", quality=82, method=6)
    print(f"  {path.name}: {path.stat().st_size / 1024:.0f} KB", flush=True)
    path = ba.TEX_DIR / f"ortho_{name}.webp"
    Image.fromarray(np.rint(encoded(photo) * 255).astype(np.uint8)).save(path, "WEBP", quality=80, method=6)
    print(f"  {path.name}: {path.stat().st_size / 1024:.0f} KB, mean albedo {photo.mean((0, 1)).round(3)}", flush=True)


if __name__ == "__main__":
    for each in sys.argv[1:] or BOXES:
        bake(each)
