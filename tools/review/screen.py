"""Triage sheet: for each building, its two nearest panoramas next to the matching 3D renders.

  python tools/review/screen.py OUT.jpg 26 139 138 159 ... [--size 320x220] [--views 0,1]

One row per building: Street View A | 3D A | Street View B | 3D B, all rendered in one browser session.
Used to pick, along the bottom-up pass, the buildings whose model is furthest from the photographs.
"""
import argparse, math
from pathlib import Path
import tempfile
from PIL import Image, ImageDraw, ImageFont
from sv import index, view, vfov, eye_of
from shoot import shoot

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("numbers", nargs="+", type=int)
ap.add_argument("--size", default="320x220"); ap.add_argument("--views", default="0,1")
a = ap.parse_args()
idx = index(); size = tuple(map(int, a.size.split("x")))
picks = [int(v) for v in a.views.split(",")]
rows, poses = [], []
for n in a.numbers:
    b = idx["by_number"][n]
    target = [b["center"][0], max(b["base"] + 1.6, (b["base"] + b["top"]) / 2), b["center"][1]]
    row = []
    for k in picks:
        if k >= len(b["views"]):
            continue
        p = idx["by_id"][b["views"][k]["id"]]
        eye = eye_of(p)
        dist = math.hypot(eye[0] - target[0], eye[2] - target[2])
        hfov = 86 if dist < 13 else 74 if dist < 22 else 60 if dist < 35 else 46
        im, eye = view(p, target, size, hfov, 4)
        name = f"screen-{n}-{k}"
        poses.append({"name": name, "eye": eye, "target": target, "fov": vfov(hfov, size)})
        row.append((p["id"], im, name))
    rows.append((n, row))
files = {f.stem: f for f in shoot(poses, Path(tempfile.gettempdir()) / "feissons-screen", size)[0]}
font = ImageFont.truetype("arialbd.ttf", 13)
sheet = Image.new("RGB", (size[0] * 2 * len(picks), (size[1] + 18) * len(rows)), "#162127"); d = ImageDraw.Draw(sheet)
for r, (n, row) in enumerate(rows):
    y = r * (size[1] + 18)
    for k, (pid, im, name) in enumerate(row):
        sheet.paste(im, (2 * k * size[0], y + 18)); sheet.paste(Image.open(files[name]), ((2 * k + 1) * size[0], y + 18))
        d.text((2 * k * size[0] + 4, y + 2), f"{n}  {pid[:8]}", fill="white", font=font)
sheet.save(a.out, quality=85)
print(a.out)
