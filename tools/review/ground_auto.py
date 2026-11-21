"""Detect unmapped paved and gravel ground around the buildings on the Savoie PCRS 5 cm.

  python tools/review/ground_auto.py [--radius 14] [--min-area 4]   writes tools/review/surfaces_auto.json

Same classification as ground_check.py (low-saturation grey/beige, not green, not in deep shadow, outside
every footprint grown by 0.4 m), restricted to rings of --radius metres around the audited buildings and
to pixels the current mask leaves as grass. The binary image is cleaned (opening 0.5 m, closing 0.75 m),
blobs smaller than --min-area m2 are dropped (cars, sheds missing from BD TOPO, roof edges), and each
blob becomes a polygon simplified to 0.15 m. Its kind is asphalt when the median PCRS value is below 125
and the pixels are neutral grey, concrete above 185, gravel otherwise. surfaces.py paints these polygons
before the hand-traced ones, so hand tracing (including "grass" erasers) always wins.
"""
import argparse, json, numpy as np, shapely, cv2
from shapely.geometry import Polygon
from common import HERE, geography
from sv import index
from pcrs import pcrs_crop
import surfaces as s

ap = argparse.ArgumentParser(); ap.add_argument("--radius", type=float, default=14); ap.add_argument("--min-area", type=float, default=4)
a = ap.parse_args()
g = geography(); idx = index()
mask, mbox = s.current_mask(); M = np.asarray(mask)
foots = [Polygon([(p[0], p[1]) for p in b[0][0]]).buffer(.4) for b in g["buildings"]]
tree = shapely.STRtree(foots)
S = 4
H, W = M.shape[:2]
hit = np.zeros((H, W), np.uint8)
rgb = np.zeros((H, W, 3), np.uint8)
for b in idx["buildings"]:
    rec = next(x for x in g["buildings"] if x[8] == b["id"])
    ring = Polygon([(p[0], p[1]) for p in rec[0][0]]).buffer(a.radius)
    x0, z0, x1, z1 = [round(v * S) / S for v in ring.bounds]
    if x0 < mbox[0] or z0 < mbox[1] or x1 > mbox[2] or z1 > mbox[3]: continue
    try: im = np.asarray(pcrs_crop([x0, z0, x1, z1], S)).astype(float)
    except SystemExit: continue
    h, w = im.shape[:2]
    X, Z = np.meshgrid(x0 + (np.arange(w) + .5) / S, z0 + (np.arange(h) + .5) / S)
    ok = shapely.contains_xy(ring, X, Z)
    for f in (foots[i] for i in tree.query(ring)): ok &= ~shapely.contains_xy(f, X, Z)
    r, gg, bl = im[..., 0], im[..., 1], im[..., 2]; mx, mn = im.max(-1), im.min(-1)
    mineral = ((mx - mn) / (mx + 1) < .16) & (mx > 95) & ~((gg > r + 6) & (gg > bl + 6)) & ok
    j0, i0 = round((z0 - mbox[1]) * S), round((x0 - mbox[0]) * S)
    hh, ww = min(h, H - j0), min(w, W - i0)
    sub = M[j0:j0 + hh, i0:i0 + ww, 3] <= 100
    m = mineral[:hh, :ww] & sub
    hit[j0:j0 + hh, i0:i0 + ww] |= m.astype(np.uint8)
    rgb[j0:j0 + hh, i0:i0 + ww][m] = im[:hh, :ww][m].astype(np.uint8)
hit = cv2.morphologyEx(hit, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
hit = cv2.morphologyEx(hit, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
n, lab, stats, _ = cv2.connectedComponentsWithStats(hit, 8)
out, kinds = [], {}
for k in range(1, n):
    if stats[k, cv2.CC_STAT_AREA] / S / S < a.min_area: continue
    blob = (lab == k).astype(np.uint8)
    cs, _ = cv2.findContours(blob, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    px = rgb[lab == k].astype(float)
    val = float(np.median(px.max(-1))); sat = float(np.median((px.max(-1) - px.min(-1)) / (px.max(-1) + 1)))
    kind = "asphalt" if val < 125 and sat < .1 else "concrete" if val > 185 else "gravel"
    for c in cs:
        if cv2.contourArea(c) / S / S < a.min_area: continue
        poly = Polygon([(mbox[0] + (p[0][0] + .5) / S, mbox[1] + (p[0][1] + .5) / S) for p in c]).buffer(0).simplify(.15)
        if poly.is_empty or poly.geom_type != "Polygon": continue
        out.append({"kind": kind, "note": f"auto PCRS 5 cm (ground_auto.py), {poly.area:.1f} m2, median value {val:.0f}",
                    "points": [[round(x, 2), round(z, 2)] for x, z in list(poly.exterior.coords)[:-1]]})
        kinds[kind] = kinds.get(kind, 0) + poly.area
(HERE / "surfaces_auto.json").write_text(json.dumps({"frame": "scene metres", "surfaces": out}, separators=(",", ":")), encoding="utf8")
print(len(out), "polygons", {k: round(v) for k, v in kinds.items()}, "m2")
