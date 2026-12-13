"""Find facade walls whose top (reconstructed wallJoins) rises above every roof next to it.

  python tools/review/audit_walls.py [--slack 0.6]

The wall generator raises each footprint edge to the heights stored in roof.wallJoins. A wall top is
genuine when a roof meets it on one side (its own roof just inside, or a taller neighbour outside).
This samples every span at 5 points, 0.35 m inside and outside the edge, against all reconstructed
roof meshes, and lists spans whose top stands more than --slack metres above both.
"""
import argparse, math
import numpy as np
from common import reconstructed_roofs
from sv import index

ap = argparse.ArgumentParser(); ap.add_argument("--slack", type=float, default=.6)
ap.add_argument("--legacy-html", action="store_true", help="Read frozen Feissons-sur-Salins.html instead of assets/")
a = ap.parse_args()
num = {b["id"]: b["number"] for b in index()["buildings"]}
d = reconstructed_roofs("html" if a.legacy_html else "assets")
T = np.concatenate([np.array(r["mesh"], float).reshape(-1, 3, 3) for r in d["roofs"].values()])
lo = T[:, :, :2].min(1); hi = T[:, :, :2].max(1)


def roof_height(x, z):
    best = None
    for i in np.where((lo[:, 0] <= x) & (hi[:, 0] >= x) & (lo[:, 1] <= z) & (hi[:, 1] >= z))[0]:
        (ax, az, ay), (bx, bz, by), (cx, cz, cy) = T[i]
        den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
        if abs(den) < 1e-12:
            continue
        l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den
        l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den
        if min(l1, l2, 1 - l1 - l2) >= -1e-6:
            y = l1 * ay + l2 * by + (1 - l1 - l2) * cy
            best = y if best is None else max(best, y)
    return best


rows = []
for fid, r in d["roofs"].items():
    for j, (ring, joins) in enumerate(zip(r.get("rings", []), r.get("wallJoins", []))):
        area = sum(ring[k][0] * ring[(k + 1) % len(ring)][1] - ring[(k + 1) % len(ring)][0] * ring[k][1] for k in range(len(ring)))
        for i, spans in enumerate(joins or []):
            if not spans:
                continue
            A, B = ring[i], ring[(i + 1) % len(ring)]
            L = math.hypot(B[0] - A[0], B[1] - A[1])
            if L < .3:
                continue
            ux, uz = (B[0] - A[0]) / L, (B[1] - A[1]) / L
            inx, inz = (-uz, ux) if area > 0 else (uz, -ux)
            for t0, t1, h0, h1 in spans:
                worst = 0
                for f in (.1, .3, .5, .7, .9):
                    t = t0 + (t1 - t0) * f; h = h0 + (h1 - h0) * f
                    x, z = A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t
                    near = [roof_height(x + inx * s, z + inz * s) for s in (.35, -.35)]
                    support = max([v for v in near if v is not None], default=-1e9)
                    worst = max(worst, h - support)
                if worst > a.slack:
                    rows.append((round(worst, 1), num.get(fid, "?"), fid, j, i, round(t0, 2), round(t1, 2), round(max(h0, h1), 1)))
rows.sort(reverse=True)
for row in rows:
    print("excess %5.1f  #%-4s %s ring %d edge %2d t %.2f-%.2f top %.1f" % row)
print(len(rows), "spans above their roofs")
