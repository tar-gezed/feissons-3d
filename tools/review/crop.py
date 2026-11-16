"""Cut one or several rectilinear views from a panorama.

  python tools/review/crop.py PANO_ID --target x,y,z [--target ...] [--hfov 60] [--size 1200x800] --out FILE.jpg
PANO_ID may be a unique prefix. Several targets are stacked vertically.
"""
import argparse
from PIL import Image
from sv import index, view

ap = argparse.ArgumentParser(); ap.add_argument("pano"); ap.add_argument("--target", action="append", required=True)
ap.add_argument("--hfov", type=float, default=60); ap.add_argument("--size", default="1200x800"); ap.add_argument("--out", required=True)
ap.add_argument("--reduce", type=int, default=1)
a = ap.parse_args()
idx = index()
pano = next(p for p in idx["panoramas"] if p["id"].startswith(a.pano))
size = tuple(map(int, a.size.split("x")))
tiles = []
for t in a.target:
    im, eye = view(pano, list(map(float, t.split(","))), size, a.hfov, a.reduce)
    tiles.append(im)
out = Image.new("RGB", (size[0], size[1] * len(tiles)))
for i, im in enumerate(tiles):
    out.paste(im, (0, i * size[1]))
out.save(a.out, quality=90)
print(a.out, "eye", [round(v, 2) for v in eye])
