"""Colour and kind of the surveyed trees, read on the owner's drone photograph DJI_0118 (village seen from the south, October).

  python tools/foliage/photo_trees.py [--preview OUT.jpg]

The survey tells a height and a crown, never a species. Each crown is projected on the photograph, the lit half of its
pixels averaged: bare grey wood, green, yellow-green or golden leaves, dark conifer. The pose of the camera was solved on
the roofs; WARP, a cubic of the picture, takes up the lens and was fitted on 344 crowns (dark crown, light hay around).
Only ratios and one level are kept, no picture. Writes src/foliage/photographedTrees.js; trees that recognizedTree() of
gardenShrubs.js names keep what the panoramas say.
"""
import argparse
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "tools/review"))
from common import external_data_dir, ground  # noqa: E402

PHOTO = external_data_dir("drone-feissons-et-maison") / "DJI_0118.jpg"
OUT = REPO / "src/foliage/photographedTrees.js"
EYE, YAW, PITCH, ROLL, FOCAL = np.array([-59.15299, 149.56653, 582.20236]), 0.12416, -0.36028, -0.01231, 2841.06
WARP = np.array([[22.5, -42.7, 39.5, -27.0, -51.3, 10.0, -2.8, -53.3], [-11.7, 5.1, -71.0, 4.1, -27.2, -80.2, 6.4, 13.3]])
WHITE = 0.955, 0.96  # pink cast of the photograph, read on the asphalt
LUMA = np.array([0.30, 0.59, 0.11], np.float32)
CONIFER, BROADLEAF, BARE, FIELD = 0, 1, 3, 11  # types of forestLayout.js

F = np.array([math.sin(YAW) * math.cos(PITCH), math.sin(PITCH), -math.cos(YAW) * math.cos(PITCH)])
X = np.cross(F, [0, 1, 0])
X /= np.linalg.norm(X)
U = np.cross(X, F)
X, U = X * math.cos(ROLL) + U * math.sin(ROLL), U * math.cos(ROLL) - X * math.sin(ROLL)


def project(p):
    """Pixel of a point of the scene, and pixels per metre there."""
    d = np.asarray(p, float) - EYE
    w = d @ F
    u, v = 2000 + FOCAL * (d @ X) / w, 1500 - FOCAL * (d @ U) / w
    x, y = (u - 2000) / 2000, (v - 1500) / 1500
    du, dv = WARP @ np.array([1, x, y, x * x, x * y, y * y, x**3, x * y * y])
    return u + du, v + dv, FOCAL / w


def kind(red, blue, level, conifer):
    """Type and hue from the ratios to green: [type, hue] or None when the photograph says nothing sure."""
    red, blue = red * WHITE[0], blue * WHITE[1]
    # The hues whose crowns come out with that ratio in the page, same camera.
    hue = float(np.interp(red, [0.92, 1.02, 1.07, 1.12, 1.16], [0.06, 0.30, 0.50, 0.70, 0.84]))
    if red > 1.10 and blue > 0.77:
        return BARE, max(hue, 0.7)
    if conifer and level < 85 and blue > 0.63:
        return CONIFER, 0.3
    return BROADLEAF, hue


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--preview")
    args = args.parse_args()
    with tempfile.TemporaryDirectory() as d:
        rows = Path(d) / "rows.json"
        subprocess.run(["node", str(REPO / "tools/foliage/planted_trees.mjs"), str(rows)], check=True)
        rows = json.loads(rows.read_text())
    photo = Image.open(PHOTO).convert("RGB")
    pixels = np.asarray(photo).astype(np.float32)
    pixels = np.stack([nd.gaussian_filter(pixels[..., c], 4) for c in range(3)], -1)
    crowny = 1 / (1 + np.exp((pixels @ LUMA - 112) / 8))  # the hay is lighter than any crown
    b, a = np.mgrid[-1:1:21j, -1:1:21j]
    disc = a * a + b * b < 0.62
    a, b = a[disc], b[disc]
    found, draw = [], ImageDraw.Draw(photo)
    for x, z, h, crown, source, kept in rows:
        if source not in (0, 1) or h < 4.5 or z > 420:
            continue
        u, v, scale = project([x, ground(x, z) + h * 0.54, z])
        r, up = crown / 2 * scale, h / 2 * scale
        if not (20 < u < 3980 and 20 < v < 2980) or min(r, up) < 5:
            continue
        at = np.clip((v + b * up).astype(int), 0, 2999), np.clip((u + a * r).astype(int), 0, 3999)
        inside = crowny[at]
        c = pixels[at][inside > 0.4]
        if inside.mean() < 0.5 or len(c) < 12:  # hidden by a roof, or gone
            continue
        level = c @ LUMA
        c = c[level >= np.median(level)].mean(0)
        level = float(c @ LUMA)
        type_, hue = kind(c[0] / c[1], c[2] / c[1], level, kept in (0, 2))
        # Never pruned, in the light on every side: domes down to the hay, even in a row.
        if type_ == BROADLEAF and h > 6.5:
            type_ = FIELD
        bright = float(np.interp(level, [50, 115], [0.35, 0.95]))
        found.append([round(x * 10), round(z * 10), type_, round(hue * 100), round(bright * 100)])
        draw.ellipse((u - r, v - up, u + r, v + up), outline={0: "cyan", 3: "white", 11: "lime"}.get(type_, "yellow"), width=2)
    found.sort()
    lines, line = [], ""
    for row in found:
        s = ",".join(map(str, row)) + ", "
        if len(line) + len(s) > 158:
            lines.append(line.rstrip())
            line = ""
        line += s
    lines.append(line.rstrip())
    OUT.write_text(
        "// Written by tools/foliage/photo_trees.py from a drone photograph of the owner: do not edit.\n"
        "// Surveyed trees: x and z (decimetres), type (forestLayout.js), hue and brightness (hundredths).\n"
        "export const PHOTOGRAPHED_TREES = [\n  " + "\n  ".join(lines) + "\n];\n", encoding="utf-8", newline="\n")
    print(len(found), "trees:", {n: sum(r[2] == k for r in found) for k, n in ((0, "conifers"), (1, "broadleaves"), (3, "bare"), (11, "field"))})
    if args.preview:
        photo.save(args.preview, quality=85)


if __name__ == "__main__":
    main()
