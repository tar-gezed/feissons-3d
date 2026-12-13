"""Find walls of roof-scan buildings (geo.roofScans with a wall ring) whose top rises above the scan roof.

  python tools/review/audit_scan_walls.py [--slack 0.5]

Only buildings the page draws from their scan (no reconstructed roof, or streetModel). The page raises the walls of a scanned building to scan.wall[i] at each vertex of scan.wallRing (or the
footprint ring). A wall top is genuine when the roof mesh is within --slack of it just inside the wall.
Samples 5 points per edge, 0.35 m inside, against the scan mesh ([x, z, y] triangles).
"""
import argparse, math
import numpy as np
from common import geography, reconstructed_roofs
from sv import index

ap = argparse.ArgumentParser(); ap.add_argument("--slack", type=float, default=.5)
ap.add_argument("--legacy-html", action="store_true", help="Read frozen Feissons-sur-Salins.html instead of assets/")
a = ap.parse_args()
src = "html" if a.legacy_html else "assets"
recon = reconstructed_roofs(src)["roofs"]
g = geography(src); num = {b["id"]: b["number"] for b in index()["buildings"]}
rings = {b[8]: b[0][0] for b in g["buildings"]}
for fid, s in g["roofScans"].items():
    if "mesh" not in s or "wall" not in s: continue
    if fid in recon and not s.get("streetModel"): continue  # drawn from the reconstructed roof instead
    ring = s.get("wallRing") or rings.get(fid)
    if not ring or len(ring) != len(s["wall"]): continue
    T = np.array(s["mesh"], float).reshape(-1, 3, 3)
    lo = T[:, :, :2].min(1); hi = T[:, :, :2].max(1)
    def h(x, z):
        best = None
        for i in np.where((lo[:, 0] <= x) & (hi[:, 0] >= x) & (lo[:, 1] <= z) & (hi[:, 1] >= z))[0]:
            (ax, az, ay), (bx, bz, by), (cx, cz, cy) = T[i]
            den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
            if abs(den) < 1e-12: continue
            l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den; l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den
            if min(l1, l2, 1 - l1 - l2) >= -1e-6:
                y = l1 * ay + l2 * by + (1 - l1 - l2) * cy; best = y if best is None else max(best, y)
        return best
    area = sum(ring[k][0] * ring[(k + 1) % len(ring)][1] - ring[(k + 1) % len(ring)][0] * ring[k][1] for k in range(len(ring)))
    for i in range(len(ring)):
        A, B = ring[i], ring[(i + 1) % len(ring)]; L = math.hypot(B[0] - A[0], B[1] - A[1])
        if L < .5: continue
        ux, uz = (B[0] - A[0]) / L, (B[1] - A[1]) / L; nx, nz = (-uz, ux) if area > 0 else (uz, -ux)
        worst = 0
        for f in (.1, .3, .5, .7, .9):
            x, z = A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f
            y = s["wall"][i] + (s["wall"][(i + 1) % len(ring)] - s["wall"][i]) * f
            r = h(x + nx * .35, z + nz * .35)
            if r is not None: worst = max(worst, y - r)
        if worst > a.slack: print("excess %4.1f  #%-4s %s edge %2d len %.1f" % (worst, num.get(fid, "?"), fid, i, L))
