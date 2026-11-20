"""Rebuild a broken reconstructed roof from clean planes fitted to the LiDAR building returns.

  python tools/review/rebuild_roof.py spec.json [--dry] [--plot out.png]

spec.json:
  {"fid": "BATIMENT...", "overhang": 0.4, "note": "...",
   "pieces": [{"name": "north-west", "poly": [[x, z], ...], "plane": "fit" | [a, bx, bz],
               "trim": 0.6}, ...]}

Each piece is a polygon in scene metres; pieces listed later lose the area they share with earlier
ones. Gable halves share a "group" (and may give the same polygon: the second one reuses the first's area);
"fitPoly" restricts the returns used for a piece's fit, e.g. to one side of the ridge. With "plane": "fit" the plane h = a + bx*(x - x0) + bz*(z - z0) is a least-squares fit to the
LiDAR returns inside the piece shrunk by "trim" metres (x0, z0 = piece centroid); otherwise the given
coefficients are used with the same origin. The roof is the union of the pieces clipped to the
footprint grown by "overhang". The script writes, for that building, in the embedded
reconstructed-roofs data:
  - mesh: constrained Delaunay triangles of every piece, [x, z, y] per vertex;
  - eaves: the outer boundary edges, for the fascia;
  - steps: vertical faces wherever two neighbouring pieces meet at different heights;
  - wallJoins: for every footprint edge, the roof height along it (so the walls meet the roof);
  - stats.rebuilt: the plane coefficients and fit residuals.
Other keys (material, colour, references, residual statistics of the original survey) are kept.
"""
import argparse, base64, gzip, json, math
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import Polygon, LineString, MultiLineString
from common import HTML, geography, html_block, write_html
from lidar import points_in

ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("--dry", action="store_true")
ap.add_argument("--plot")
a = ap.parse_args()
spec = json.loads(Path(a.spec).read_text(encoding="utf8"))
fid = spec["fid"]
g = geography()
ring = [b for b in g["buildings"] if b[8] == fid][0][0][0]
foot = Polygon([(p[0], p[1]) for p in ring]).buffer(0)
outline = foot.buffer(spec.get("overhang", .4), join_style="mitre", mitre_limit=2.5)

pieces, taken = [], None
group_poly = {}
for p in spec["pieces"]:
    poly = Polygon(p["poly"]).buffer(0)
    if p.get("group") in group_poly:
        # second half of a gable: same area as its mate, split later along the ridge
        poly = group_poly[p["group"]]
    else:
        if taken is not None:
            poly = poly.difference(taken)
        if p.get("group"):
            group_poly[p["group"]] = poly
    taken = poly if taken is None else taken.union(poly)
    c = poly.centroid
    if p.get("plane", "fit") == "fit":
        area = Polygon(p["fitPoly"]).buffer(0) if p.get("fitPoly") else poly
        shrunk = area.intersection(foot).buffer(-p.get("trim", .6))
        b = shrunk.bounds
        pts = points_in([b[0], b[1], b[2], b[3]])
        inside = shapely.contains_xy(shrunk, pts[:, 0], pts[:, 1])
        q = pts[inside]
        if len(q) < 12:
            raise SystemExit(f"{p['name']}: only {len(q)} returns")
        A = np.c_[np.ones(len(q)), q[:, 0] - c.x, q[:, 1] - c.y]
        coef, *_ = np.linalg.lstsq(A, q[:, 2], rcond=None)
        res = A @ coef - q[:, 2]
        # one robust pass: drop returns more than 0.25 m off (chimneys, dormers, walls)
        keep = np.abs(res) < .25
        coef, *_ = np.linalg.lstsq(A[keep], q[keep, 2], rcond=None)
        res = A[keep] @ coef - q[keep, 2]
        fit = {"n": int(keep.sum()), "median": float(np.median(np.abs(res))), "p90": float(np.percentile(np.abs(res), 90))}
    else:
        coef, fit = np.array(p["plane"], float), None
    pieces.append({"name": p["name"], "poly": poly.intersection(outline), "coef": coef, "c": (c.x, c.y), "fit": fit})

# Pieces sharing a "group" form one gable: their union is split along the line where their two
# planes meet (the ridge), and each side keeps the lower plane, so the ridge is exact and seamless.
groups = {}
for p, pc in zip(spec["pieces"], pieces):
    if p.get("group"):
        groups.setdefault(p["group"], []).append(pc)
for members in groups.values():
    if len(members) != 2:
        raise SystemExit("a group needs exactly two pieces")
    A, B = members
    def plane_abs(pc):
        a0, bx, bz = pc["coef"]; cx, cz = pc["c"]
        return a0 - bx * cx - bz * cz, bx, bz
    (a1, x1, z1), (a2, x2, z2) = plane_abs(A), plane_abs(B)
    da, dx, dz = a1 - a2, x1 - x2, z1 - z2          # da + dx*x + dz*z = 0
    U = A["poly"].union(B["poly"]); bx0, bz0, bx1, bz1 = U.bounds; R = 4 * (bx1 - bx0 + bz1 - bz0)
    cx, cz = U.centroid.x, U.centroid.y
    t = (-(da + dx * cx + dz * cz)) / (dx * dx + dz * dz)
    px, pz = cx + dx * t, cz + dz * t                 # foot of the centroid on the ridge line
    ux, uz = -dz, dx; L = math.hypot(ux, uz); ux, uz = ux / L, uz / L
    side = Polygon([(px - ux * R, pz - uz * R), (px + ux * R, pz + uz * R),
                    (px + ux * R + dx / math.hypot(dx, dz) * R, pz + uz * R + dz / math.hypot(dx, dz) * R),
                    (px - ux * R + dx / math.hypot(dx, dz) * R, pz - uz * R + dz / math.hypot(dx, dz) * R)])
    one, two = U.intersection(side), U.difference(side)
    # on the side where (A - B) > 0, B is lower
    s = one.representative_point()
    lowA_on_one = (da + dx * s.x + dz * s.y) < 0
    A["poly"], B["poly"] = (one, two) if lowA_on_one else (two, one)
    print("ridge", A["name"], "/", B["name"], f"through ({px:.2f},{pz:.2f}) dir ({ux:.3f},{uz:.3f})")

def height(pc, x, z):
    a0, bx, bz = pc["coef"]
    return float(a0 + bx * (x - pc["c"][0]) + bz * (z - pc["c"][1]))

def roof_at(x, z):
    """Height of the piece covering (x, z); nearest piece when on a boundary."""
    best, dist = None, 1e9
    pt = shapely.Point(x, z)
    for pc in pieces:
        d = pc["poly"].distance(pt)
        if d < dist - 1e-9:
            best, dist = pc, d
    return height(best, x, z)

mesh, eaves, steps = [], [], []
for pc in pieces:
    for tri in shapely.constrained_delaunay_triangles(pc["poly"]).geoms:
        cs = list(tri.exterior.coords)[:3]
        # counter-clockwise seen from above (x right, z down) like the surveyed meshes
        area = (cs[1][0] - cs[0][0]) * (cs[2][1] - cs[0][1]) - (cs[2][0] - cs[0][0]) * (cs[1][1] - cs[0][1])
        if area > 0:
            cs = [cs[0], cs[2], cs[1]]
        for x, z in cs:
            mesh += [round(x, 4), round(z, 4), round(height(pc, x, z), 4)]

union = shapely.union_all([pc["poly"] for pc in pieces])
for geom in getattr(union, "geoms", [union]):
    for line in [geom.exterior, *geom.interiors]:
        cs = list(line.coords)
        for (x0, z0), (x1, z1) in zip(cs, cs[1:]):
            n = max(1, math.ceil(math.hypot(x1 - x0, z1 - z0) / 1.5))
            for k in range(n):
                xa, za = x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n
                xb, zb = x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n
                xm, zm = (xa + xb) / 2, (za + zb) / 2
                eaves += [round(xa, 4), round(za, 4), round(roof_at(xa, za) if True else 0, 4),
                          round(xb, 4), round(zb, 4), round(roof_at(xb, zb), 4)]

for i, p in enumerate(pieces):
    for q in pieces[i + 1:]:
        shared = p["poly"].boundary.intersection(q["poly"].boundary)
        lines = [l for l in getattr(shared, "geoms", [shared]) if isinstance(l, LineString) and l.length > .05]
        for l in lines:
            cs = list(l.coords)
            for (x0, z0), (x1, z1) in zip(cs, cs[1:]):
                n = max(1, math.ceil(math.hypot(x1 - x0, z1 - z0) / .75))
                for k in range(n):
                    xa, za = x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n
                    xb, zb = x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n
                    ha, hb = (height(p, xa, za), height(q, xa, za)), (height(p, xb, zb), height(q, xb, zb))
                    if max(abs(ha[0] - ha[1]), abs(hb[0] - hb[1])) < .06:
                        continue
                    steps.append([[round(xa, 4), round(za, 4), round(min(ha), 4)], [round(xb, 4), round(zb, 4), round(min(hb), 4)],
                                  [round(xb, 4), round(zb, 4), round(max(hb), 4)], [round(xa, 4), round(za, 4), round(max(ha), 4)]])

def simplify(samples, tol=.03):
    """Keep the breakpoints of a sampled height profile [(t, h)]."""
    keep = [0, len(samples) - 1]
    def rec(i, j):
        if j <= i + 1:
            return
        (t0, h0), (t1, h1) = samples[i], samples[j]
        worst, k = 0, None
        for m in range(i + 1, j):
            t, h = samples[m]
            e = abs(h - (h0 + (h1 - h0) * (t - t0) / (t1 - t0)))
            if e > worst:
                worst, k = e, m
        if worst > tol:
            keep.append(k); rec(i, k); rec(k, j)
    rec(0, len(samples) - 1)
    return [samples[k] for k in sorted(keep)]

joins = []
n = len(ring)
for i in range(n):
    p, q = ring[i], ring[(i + 1) % n]
    L = math.hypot(q[0] - p[0], q[1] - p[1])
    m = max(2, math.ceil(L / .1))
    samples = [(k / m, roof_at(p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m) - .06) for k in range(m + 1)]
    pts = simplify(samples)
    joins.append([[round(t0, 4), round(t1, 4), round(h0, 4), round(h1, 4)] for (t0, h0), (t1, h1) in zip(pts, pts[1:])])

text = HTML.read_bytes().decode("utf8")
blob = html_block(text.encode("utf8"), "reconstructed-roofs").decode("utf8")
data = json.loads(gzip.decompress(base64.b64decode(json.loads(blob))))
roof = data["roofs"].get(fid, {})
before = len(roof.get("mesh", [])) // 9
roof.update({"mesh": mesh, "eaves": eaves, "steps": steps, "wallJoins": [joins]})
hs = mesh[2::3]
if not before:   # a roof that had no survey: give the wall generator its height range
    roof["minHeight"], roof["maxHeight"] = round(min(hs), 3), round(max(hs), 3)
for key in ("material", "color"):
    if key in spec:
        roof[key] = spec[key]
roof.pop("materialRuns", None)
roof.setdefault("stats", {})
roof["rebuilt"] = {"note": spec.get("note", ""), "pieces": [
    {"name": pc["name"], "plane": [round(float(v), 5) for v in pc["coef"]], "origin": [round(v, 3) for v in pc["c"]], "fit": pc["fit"]}
    for pc in pieces]}
data["roofs"][fid] = roof
for pc in pieces:
    print(pc["name"], [round(float(v), 4) for v in pc["coef"]], pc["fit"])
print(f"{fid}: {before} -> {len(mesh)//9} triangles, {len(eaves)//6} eave edges, {len(steps)} step faces")
if a.plot:
    from PIL import Image, ImageDraw
    b = outline.bounds; S = 30
    im = Image.new("RGB", (int((b[2] - b[0]) * S) + 20, int((b[3] - b[1]) * S) + 20), "white"); d = ImageDraw.Draw(im)
    P = lambda x, z: ((x - b[0]) * S + 10, (z - b[1]) * S + 10)
    hs = mesh[2::3]; lo, hi = min(hs), max(hs)
    for i in range(0, len(mesh), 9):
        t = [(mesh[i + 3 * k], mesh[i + 3 * k + 1], mesh[i + 3 * k + 2]) for k in range(3)]
        v = int(230 * (sum(p[2] for p in t) / 3 - lo) / (hi - lo + 1e-9))
        d.polygon([P(x, z) for x, z, _ in t], fill=(v, 90, 230 - v), outline="black")
    for s in steps:
        d.line([P(s[0][0], s[0][1]), P(s[1][0], s[1][1])], fill=(0, 220, 0), width=3)
    d.line([P(x, z) for x, z in foot.exterior.coords], fill="orange", width=2)
    im.save(a.plot)
if a.dry:
    raise SystemExit
packed = json.dumps(base64.b64encode(gzip.compress(json.dumps(data, separators=(",", ":")).encode(), 9)).decode())
start = text.find('id="reconstructed-roofs"'); start = text.find(">", start) + 1; end = text.find("</script>", start)
write_html((text[:start] + packed + text[end:]).encode("utf8"))
print("embedded")
