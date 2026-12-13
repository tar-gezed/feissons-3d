"""Find roof step faces that stand above every roof: walls drawn up into the sky.

  python tools/review/audit_steps.py [--slack 0.4]

A reconstructed roof stores vertical "step" faces that close the height change between two roof
pieces. The top edge of a genuine step lies on the higher roof. For each step face this samples the
roofs (all reconstructed meshes) 0.25 m on both sides of the middle of its top edge; when neither
side carries a roof within --slack metres of that edge, the face rises above the roofs and is listed.
"""
import argparse, math
import numpy as np
from common import reconstructed_roofs
from sv import index

ap = argparse.ArgumentParser(); ap.add_argument("--slack", type=float, default=.4)
ap.add_argument("--legacy-html", action="store_true", help="Read frozen Feissons-sur-Salins.html instead of assets/")
a = ap.parse_args()
num = {b["id"]: b["number"] for b in index()["buildings"]}
d = reconstructed_roofs("html" if a.legacy_html else "assets")

tris = []
for fid, r in d["roofs"].items():
    T = np.array(r["mesh"], float).reshape(-1, 3, 3)
    tris.append(T)
T = np.concatenate(tris)
A, B, C = T[:, 0], T[:, 1], T[:, 2]
lo = np.minimum(np.minimum(A[:, :2], B[:, :2]), C[:, :2]); hi = np.maximum(np.maximum(A[:, :2], B[:, :2]), C[:, :2])


def roof_height(x, z):
    m = (lo[:, 0] <= x) & (hi[:, 0] >= x) & (lo[:, 1] <= z) & (hi[:, 1] >= z)
    best = None
    for i in np.where(m)[0]:
        (ax, az, ay), (bx, bz, by), (cx, cz, cy) = T[i]
        den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
        if abs(den) < 1e-12:
            continue
        l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den
        l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den
        l3 = 1 - l1 - l2
        if min(l1, l2, l3) >= -1e-6:
            y = l1 * ay + l2 * by + l3 * cy
            best = y if best is None else max(best, y)
    return best


rows = []
for fid, r in d["roofs"].items():
    for k, face in enumerate(r.get("steps", [])):
        P = sorted(face, key=lambda p: -p[2])
        top = P[:2]
        height = P[0][2] - P[-1][2]
        if height < .6:
            continue
        mx, mz, my = (top[0][0] + top[1][0]) / 2, (top[0][1] + top[1][1]) / 2, (top[0][2] + top[1][2]) / 2
        ex, ez = top[1][0] - top[0][0], top[1][1] - top[0][1]
        L = math.hypot(ex, ez)
        if L < .2:
            continue
        nx, nz = -ez / L, ex / L
        sides = [roof_height(mx + nx * s, mz + nz * s) for s in (.25, -.25)]
        support = max([h for h in sides if h is not None], default=None)
        if support is None or support < my - a.slack:
            rows.append((round(height, 1), num.get(fid, "?"), fid, k, round(mx, 1), round(mz, 1), round(my, 1),
                         None if support is None else round(support, 1)))
rows.sort(reverse=True)
for row in rows:
    print("h=%4.1f  #%-4s %s step %3d at (%7.1f, %7.1f) top %6.1f roof %s" % row)
print(len(rows), "unsupported step faces")
