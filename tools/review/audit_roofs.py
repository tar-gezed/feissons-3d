"""List suspicious roof geometry: steep triangles (>65 deg) and tall step faces, per building.

  python tools/review/audit_roofs.py [--min-area 0.4] [--min-step 2.5]
Covers the reconstructed roofs and the LiDAR roof scans (scan.mesh + fill).
"""
import argparse, math
import numpy as np
from common import geography, reconstructed_roofs
from sv import index

ap = argparse.ArgumentParser(); ap.add_argument("--min-area", type=float, default=.4); ap.add_argument("--min-step", type=float, default=2.5)
ap.add_argument("--legacy-html", action="store_true", help="Read frozen Feissons-sur-Salins.html instead of assets/")
a = ap.parse_args()
src = "html" if a.legacy_html else "assets"
g = geography(src); idx = index()
num = {b["id"]: b["number"] for b in idx["buildings"]}
d = reconstructed_roofs(src)

def steep(mesh):
    T = np.array(mesh, float).reshape(-1, 3, 3)          # x, z, y
    P = T[:, :, [0, 2, 1]]                                # x, y, z
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    area = np.linalg.norm(n, axis=1) / 2
    cosv = np.abs(n[:, 1]) / (2 * area + 1e-12)
    bad = (cosv < math.cos(math.radians(65))) & (area > a.min_area)
    return int(bad.sum()), float(area[bad].sum()), [(round(float(T[i,:,0].mean()),1), round(float(T[i,:,1].mean()),1)) for i in np.where(bad)[0][:3]]

rows = []
for fid, r in d["roofs"].items():
    n, ar, where = steep(r["mesh"])
    tall = [max(p[2] for p in s) - min(p[2] for p in s) for s in r.get("steps", [])]
    big = [t for t in tall if t > a.min_step]
    if n or big:
        rows.append((ar + sum(big), num.get(fid, "?"), fid, "recon", n, round(ar, 1), len(big), round(max(big) if big else 0, 1), where))
for fid, s in g["roofScans"].items():
    if fid in d["roofs"]:
        continue
    mesh = s["mesh"] + s.get("fill", [])
    n, ar, where = steep(mesh)
    if n:
        rows.append((ar, num.get(fid, "?"), fid, "scan", n, round(ar, 1), 0, 0, where))
rows.sort(reverse=True)
for r in rows:
    print(f"{str(r[1]):>4} {r[2]} {r[3]:5} steep={r[4]:3d} area={r[5]:6.1f} tallSteps={r[6]:2d} max={r[7]:4.1f} at {r[8]}")
