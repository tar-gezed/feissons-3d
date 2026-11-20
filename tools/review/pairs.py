"""Street View / 3D sheet for explicit (panorama, target) pairs, rendered in one browser session.

  python tools/review/pairs.py OUT.jpg --pair PANO_ID,x,y,z[,hfov] [--pair ...] [--size 700x480]
  python tools/review/pairs.py OUT.jpg --along x0,z0,x1,z1,y --side -1 --hfov 80

--pair  looks from the panorama towards the scene point (x, y, z); PANO_ID may be a unique prefix.
--along picks every panorama within --reach metres of the wall line (x0,z0)-(x1,z1) and aims each one
        at the foot of its perpendicular on that line, at height y; handy for elevation-by-elevation
        reviews of a lane frontage.
"""
import argparse, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from sv import index, view, vfov
from shoot import shoot

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--pair", action="append", default=[])
ap.add_argument("--along")
ap.add_argument("--reach", type=float, default=9)
ap.add_argument("--hfov", type=float, default=80)
ap.add_argument("--size", default="700x480")
ap.add_argument("--only", choices=["street", "scene"])
a = ap.parse_args()
idx = index()
size = tuple(map(int, a.size.split("x")))


def pano(prefix):
    hits = [p for p in idx["panoramas"] if p["id"].startswith(prefix)]
    if len(hits) != 1:
        raise SystemExit(f"{prefix}: {len(hits)} matches")
    return hits[0]


pairs = []
for text in a.pair:
    pid, *v = text.split(",")
    v = list(map(float, v))
    pairs.append((pano(pid), v[:3], v[3] if len(v) > 3 else a.hfov))
if a.along:
    x0, z0, x1, z1, y = map(float, a.along.split(","))
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    for p in idx["panoramas"]:
        px, pz = p["xz"]
        t = ((px - x0) * dx + (pz - z0) * dz) / L ** 2
        d = abs((px - x0) * dz - (pz - z0) * dx) / L
        if -.1 <= t <= 1.1 and d <= a.reach:
            pairs.append((p, [x0 + dx * t, y, z0 + dz * t], a.hfov))
    pairs.sort(key=lambda q: q[1][2] * dz + q[1][0] * dx)
font = ImageFont.truetype("arialbd.ttf", 14)
refs, poses = [], []
for k, (p, target, hfov) in enumerate(pairs):
    im, eye = view(p, target, size, hfov, 2)
    refs.append(im)
    poses.append({"name": f"pair-{k}", "eye": eye, "target": target, "fov": vfov(hfov, size)})
    print(k, p["id"], str(p["date"])[9:13], "eye", [round(c, 2) for c in eye], "target", [round(c, 2) for c in target], flush=True)
out = Path(a.out)
import tempfile
files = [] if a.only == "street" else shoot(poses, Path(tempfile.gettempdir()) / "feissons-pairs", size)[0]
cols = (0 if a.only == "scene" else 1) + (1 if files else 0)
sheet = Image.new("RGB", (size[0] * cols, (size[1] + 22) * len(pairs)), "#162127"); d = ImageDraw.Draw(sheet)
for k, (p, target, _) in enumerate(pairs):
    y = k * (size[1] + 22)
    row = ([refs[k]] if a.only != "scene" else []) + ([Image.open(files[k])] if files else [])
    for j, im in enumerate(row):
        sheet.paste(im, (j * size[0], y + 22))
    d.text((4, y + 3), f"{p['id'][:10]}  target ({target[0]:.1f}, {target[1]:.1f}, {target[2]:.1f})", fill="white", font=font)
sheet.save(out, quality=88)
print(out)
