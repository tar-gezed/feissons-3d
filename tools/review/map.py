"""Draw a plan of the audited buildings, roads and panorama stations.

Usage: python tools/review/map.py OUT.jpg [xmin zmin xmax zmax] [scale px/m]
"""
import sys
from PIL import Image, ImageDraw, ImageFont
from common import geography, load_index, ground

out = sys.argv[1]
idx = load_index()
box = list(map(float, sys.argv[2:6])) if len(sys.argv) >= 6 else None
if not box:
    xs = [b["center"][0] for b in idx["buildings"]]; zs = [b["center"][1] for b in idx["buildings"]]
    box = [min(xs) - 30, min(zs) - 30, max(xs) + 30, max(zs) + 30]
scale = float(sys.argv[6]) if len(sys.argv) > 6 else 2.2
W, H = int((box[2] - box[0]) * scale), int((box[3] - box[1]) * scale)
im = Image.new("RGB", (W, H), "#e9e6dc"); d = ImageDraw.Draw(im)
P = lambda x, z: ((x - box[0]) * scale, (z - box[1]) * scale)
font = ImageFont.truetype("arialbd.ttf", max(10, int(5.2 * scale)))
small = ImageFont.truetype("arial.ttf", max(9, int(4 * scale)))
g = geography()
for kind, width, pts, name in g["roads"]:
    line = [P(p[0], p[1]) for p in pts]
    if any(0 <= x <= W and 0 <= y <= H for x, y in line):
        d.line(line, fill="#8d8d8d" if kind == 1 else "#b9a98a", width=max(1, int(width * scale)))
numbered = {b["id"]: b for b in idx["buildings"]}
for rings, roof, base, rgb, style, near, landmark, axis, fid in g["buildings"]:
    ring = [P(p[0], p[1]) for p in rings[0]]
    if not any(-50 <= x <= W + 50 and -50 <= y <= H + 50 for x, y in ring):
        continue
    d.polygon(ring, fill="#c9b8a2" if fid in numbered else "#d8d2c6", outline="#5b4a3a")
for p in idx["panoramas"]:
    x, y = P(*p["xz"]); d.ellipse([x - 2.5, y - 2.5, x + 2.5, y + 2.5], fill="#1c6fd1")
for b in idx["buildings"]:
    x, y = P(*b["center"])
    t = str(b["number"]); w = d.textlength(t, font=font)
    d.text((x - w / 2, y - 7), t, fill="#a01010", font=font)
# altitude ticks every 40 m of plan
for gx in range(int(box[0] // 50 * 50), int(box[2]), 50):
    for gz in range(int(box[1] // 50 * 50), int(box[3]), 50):
        try:
            x, y = P(gx, gz); d.text((x, y), f"{ground(gx, gz) + 1200:.0f}", fill="#4a7a4a", font=small)
        except Exception:
            pass
im.save(out, quality=88)
print(out, im.size, box)
