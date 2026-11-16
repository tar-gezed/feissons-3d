"""Print the footprint, edges and roof survey of a building and draw it over the embedded orthophoto.

  python tools/review/inspect_building.py 56 --out DIR [--margin 14] [--scale 24]
Edge i runs from ring[i] to ring[i+1]; the printed normal is the outward one used by segment().
"""
import argparse, base64, io, json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from common import HTML, geography, html_block, ground
from sv import index

ap = argparse.ArgumentParser(); ap.add_argument("number", type=int); ap.add_argument("--out", default=".")
ap.add_argument("--margin", type=float, default=14); ap.add_argument("--scale", type=float, default=24)
a = ap.parse_args()
idx = index(); b = idx["by_number"][a.number]; g = geography()
rec = next(r for r in g["buildings"] if r[8] == b["id"])
rings, roof, base, rgb, style, near, landmark, axis, fid = rec
scan = g["roofScans"].get(fid)
ring = scan["wallRing"] if scan and scan.get("wallRing") else rings[0]
area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:] + ring[:1])) / 2
o = 1 if area > 0 else -1
print(f"building {a.number} {fid} base={base} axis={axis} near={near} style={style} landmark={landmark!r}")
print("palette:", g["residentialPalette"].get(fid))
if scan:
    print("roofScan keys:", {k: (len(v) if hasattr(v, '__len__') else v) for k, v in scan.items()})
print("notes+:", *b["confirmed"], sep="\n  ")
print("notes?:", *b["uncertain"], sep="\n  ")
for i, p in enumerate(ring):
    q = ring[(i + 1) % len(ring)]
    dx, dz = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dz)
    if L < 1e-6: continue
    n = (dz / L * o, -dx / L * o)
    try: gy = ground((p[0] + q[0]) / 2 + n[0] * .6, (p[1] + q[1]) / 2 + n[1] * .6)
    except Exception: gy = float("nan")
    print(f" edge {i:2d} a=({p[0]:8.2f},{p[1]:8.2f}) top={p[2]:7.2f} len={L:5.2f} normal=({n[0]:5.2f},{n[1]:5.2f}) ground~{gy:7.2f}")
xs = [p[0] for p in ring]; zs = [p[1] for p in ring]
box = [min(xs) - a.margin, min(zs) - a.margin, max(xs) + a.margin, max(zs) + a.margin]
from ortho import ortho_crop
photo, source = ortho_crop(box, a.scale)
d = ImageDraw.Draw(photo); font = ImageFont.truetype("arialbd.ttf", 14)
P = lambda x, z: ((x - box[0]) * a.scale, (z - box[1]) * a.scale)
for rec2 in g["buildings"]:
    r2 = rec2[0][0]
    if any(box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3] for p in r2):
        d.line([P(p[0], p[1]) for p in r2] + [P(r2[0][0], r2[0][1])], fill="#ffd040" if rec2[8] == fid else "#40d0ff", width=2)
for i, p in enumerate(ring):
    x, y = P(p[0], p[1]); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill="red"); d.text((x + 4, y - 8), str(i), fill="yellow", font=font)
for p in idx["panoramas"]:
    if box[0] <= p["xz"][0] <= box[2] and box[1] <= p["xz"][1] <= box[3]:
        x, y = P(*p["xz"]); d.ellipse([x - 4, y - 4, x + 4, y + 4], fill="#2060ff"); d.text((x + 5, y - 6), p["id"][:6], fill="white", font=font)
for gx in range(math.ceil(box[0] / 5) * 5, int(box[2]) + 1, 5):
    x, _ = P(gx, 0); d.line([(x, 0), (x, 8)], fill="white"); d.text((x + 2, 8), str(gx), fill="white", font=font)
for gz in range(math.ceil(box[1] / 5) * 5, int(box[3]) + 1, 5):
    _, y = P(0, gz); d.line([(0, y), (8, y)], fill="white"); d.text((10, y - 7), str(gz), fill="white", font=font)
from lidar import height_image
heights, grid = height_image(box, a.scale)
hd = ImageDraw.Draw(heights)
hd.line([P(p[0], p[1]) for p in ring] + [P(ring[0][0], ring[0][1])], fill="white", width=1)
import numpy as np
step = 2 if box[2] - box[0] < 60 else 4
for gx in np.arange(math.ceil(box[0] / step) * step, box[2], step):
    for gz in np.arange(math.ceil(box[1] / step) * step, box[3], step):
        x, y = P(gx, gz); v = grid[min(grid.shape[0] - 1, int(y)), min(grid.shape[1] - 1, int(x))]
        if not np.isnan(v):
            hd.text((x - 14, y - 6), f"{v:.1f}", fill="white", font=ImageFont.truetype("arial.ttf", 12), stroke_width=1, stroke_fill="black")
both = Image.new("RGB", (photo.width * 2 + 6, photo.height)); both.paste(photo, (0, 0)); both.paste(heights, (photo.width + 6, 0))
path = Path(a.out) / f"ortho-{a.number}.jpg"; both.save(path, quality=90)
print(path, "box", [round(v, 1) for v in box], "ortho:", source)
