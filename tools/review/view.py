"""Render the scene from free poses and stack the frames in one sheet.

  python tools/review/view.py OUT.jpg --pose ex,ey,ez,tx,ty,tz[,hfov] [--pose ...] [--size 900x600]
"""
import argparse, math
from pathlib import Path
from PIL import Image
from shoot import shoot

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("--pose", action="append", required=True); ap.add_argument("--size", default="900x600")
a = ap.parse_args()
size = tuple(map(int, a.size.split("x")))
poses = []
for i, text in enumerate(a.pose):
    v = list(map(float, text.split(",")))
    hfov = v[6] if len(v) > 6 else 70
    poses.append({"name": f"view-{i}", "eye": v[:3], "target": v[3:6],
                  "fov": math.degrees(2 * math.atan(math.tan(math.radians(hfov / 2)) * size[1] / size[0]))})
out = Path(a.out)
files, errors, _ = shoot(poses, out.parent / "_views", size)
sheet = Image.new("RGB", (size[0], size[1] * len(files)))
for i, f in enumerate(files):
    sheet.paste(Image.open(f), (0, i * size[1]))
sheet.save(out, quality=90)
print(out)
