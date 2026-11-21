"""Compare the village surface mask with the paved/gravel ground seen on the Savoie PCRS 5 cm.

  python tools/review/ground_check.py [--radius 14] [--out sheet_dir]

For each audited building, in a ring of --radius metres around its footprint (footprints of all buildings
excluded), PCRS pixels are classified as "mineral" (grey or beige, low saturation, not green, not in
deep shadow) or vegetation; the share of mineral pixels the mask leaves as grass is reported in m2.

  --show N [N ...] --out DIR writes ground-N.jpg: PCRS with unmapped mineral pixels in magenta, mask in blue.
"""
import argparse, numpy as np, shapely
from shapely.geometry import Polygon
from common import geography
from sv import index
from pcrs import pcrs_crop
import surfaces as s

ap = argparse.ArgumentParser(); ap.add_argument("--radius", type=float, default=14); ap.add_argument("--show", type=int, nargs="*", default=[])
ap.add_argument("--out", default="."); a = ap.parse_args()
g = geography(); idx = index()
mask, mbox = s.current_mask()
M = np.asarray(mask)
foots = [Polygon([(p[0], p[1]) for p in b[0][0]]).buffer(.4) for b in g["buildings"]]
tree = shapely.STRtree(foots)
S = 4
rows = []
for b in [x for x in idx["buildings"] if not a.show or x["number"] in a.show]:
    rec = next(x for x in g["buildings"] if x[8] == b["id"])
    poly = Polygon([(p[0], p[1]) for p in rec[0][0]])
    ring = poly.buffer(a.radius)
    x0, z0, x1, z1 = ring.bounds
    try: im = np.asarray(pcrs_crop([x0, z0, x1, z1], S)).astype(float)
    except SystemExit: continue
    h, w = im.shape[:2]
    X, Z = np.meshgrid(x0 + (np.arange(w) + .5) / S, z0 + (np.arange(h) + .5) / S)
    inside = shapely.contains_xy(ring, X, Z)
    near = [foots[i] for i in tree.query(ring)]
    for f in near: inside &= ~shapely.contains_xy(f, X, Z)
    r, gg, bl = im[..., 0], im[..., 1], im[..., 2]
    mx, mn = im.max(-1), im.min(-1)
    sat = (mx - mn) / (mx + 1)
    mineral = (sat < .16) & (mx > 95) & ~((gg > r + 6) & (gg > bl + 6))
    mi = ((X - mbox[0]) * 4).astype(int).clip(0, M.shape[1] - 1); mj = ((Z - mbox[1]) * 4).astype(int).clip(0, M.shape[0] - 1)
    cover = M[mj, mi, 3] > 100
    missing = mineral & ~cover & inside
    extra = ~mineral & cover & inside & ((gg > r + 8) & (gg > bl + 8))
    rows.append((missing.sum() / S / S, extra.sum() / S / S, b["number"]))
    if a.show:
        from PIL import Image
        vis = im.copy(); vis[missing] = vis[missing] * .35 + np.array([255, 0, 255]) * .65
        vis[cover & inside] = vis[cover & inside] * .7 + np.array([0, 120, 255]) * .3
        Image.fromarray(vis.astype("uint8")).save(f"{a.out}/ground-{b['number']}.jpg", quality=85)
rows.sort(reverse=True)
for m, e, n in rows[:40]:
    print(f"{n:>4} missing mineral {m:6.1f} m2   green under mask {e:6.1f} m2")
