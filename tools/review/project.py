"""Project image columns of a pairs.py / compare.py view onto a wall polyline.

  python tools/review/project.py PANO x,y,z HFOV WIDTH "x0,z0;x1,z1;..." COL [COL ...] [--rows ROW,...]

For each image column of the view looking from PANO towards (x, y, z) with horizontal field of view HFOV
(degrees) and image WIDTH (pixels), prints the wall segment hit, the distance along that segment from its
first vertex (u), the hit point and the range. With --rows (same image, height from the 0.7 aspect used by the
sheets unless --height is given) it also converts rows to altitudes at each hit, from the 2.5 m camera mast.
"""
import argparse, math
from sv import index, eye_of

ap = argparse.ArgumentParser()
ap.add_argument("pano"); ap.add_argument("target"); ap.add_argument("hfov", type=float); ap.add_argument("width", type=int)
ap.add_argument("poly"); ap.add_argument("cols", nargs="+", type=float)
ap.add_argument("--rows", default=""); ap.add_argument("--height", type=int, default=0)
a = ap.parse_args()
p = next(q for q in index()["panoramas"] if q["id"].startswith(a.pano))
eye = eye_of(p); t = list(map(float, a.target.split(",")))
poly = [tuple(map(float, v.split(","))) for v in a.poly.split(";")]
f = a.width / 2 / math.tan(math.radians(a.hfov / 2))
height = a.height or round(a.width * .7)
yaw = math.atan2(t[0] - eye[0], t[2] - eye[2])
pitch = math.atan2(t[1] - eye[1], math.hypot(t[0] - eye[0], t[2] - eye[2]))
vx, vz = math.sin(yaw), math.cos(yaw); rx, rz = -vz, vx
rows = [float(r) for r in a.rows.split(",") if r]
for col in a.cols:
    k = (col - a.width / 2) / f
    dx, dz = vx + rx * k, vz + rz * k
    best = None
    for i, (A, B) in enumerate(zip(poly, poly[1:])):
        ex, ez = B[0] - A[0], B[1] - A[1]
        den = dx * ez - dz * ex
        if abs(den) < 1e-9:
            continue
        s = ((A[0] - eye[0]) * ez - (A[1] - eye[2]) * ex) / den
        u = ((A[0] - eye[0]) * dz - (A[1] - eye[2]) * dx) / den
        if s > 0 and 0 <= u <= 1 and (best is None or s < best[0]):
            best = (s, i, u * math.hypot(ex, ez), A[0] + ex * u, A[1] + ez * u)
    if best is None:
        print(col, "no hit"); continue
    s, i, u, x, z = best
    rng = s * math.hypot(dx, dz)
    alts = [round(eye[1] + rng * math.tan(pitch + math.atan((height / 2 - r) / f)), 2) for r in rows]
    print(f"col {col:6.1f} seg {i} u={u:6.2f} at ({x:8.2f},{z:8.2f}) range {rng:5.1f}" + (f" alt {alts}" if rows else ""))
