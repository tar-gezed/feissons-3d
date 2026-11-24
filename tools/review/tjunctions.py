"""Find (and with --fix, split away) T-junctions in the reconstructed roof meshes.

  python tools/review/tjunctions.py [--fix] [--tol 0.01]

A T-junction is a vertex of one triangle lying inside an edge of another triangle of the same roof.
The rasterised edges then do not meet exactly and the roof shows a dashed crack (the dark underside
seen through it). --fix splits every such triangle at the vertices lying on its edges (fan from the
opposite corner), which leaves the surface unchanged and closes the cracks.
"""
import argparse, base64, gzip, json
import numpy as np
from common import HTML, html_block, write_html
from sv import index

ap = argparse.ArgumentParser(); ap.add_argument("--fix", action="store_true"); ap.add_argument("--tol", type=float, default=.01)
a = ap.parse_args()
num = {b["id"]: b["number"] for b in index()["buildings"]}
text = HTML.read_bytes().decode("utf8")
raw = html_block(text.encode("utf8"), "reconstructed-roofs").decode("utf8")
data = json.loads(gzip.decompress(base64.b64decode(json.loads(raw))))


def on_edge(p, a_, b_, tol):
    ab = b_ - a_; L2 = ab @ ab
    if L2 < 1e-10: return None
    t = (p - a_) @ ab / L2
    if t <= 1e-4 or t >= 1 - 1e-4: return None
    return t if np.linalg.norm(a_ + ab * t - p) < tol else None


total = 0
for fid, roof in data["roofs"].items():
    T = np.array(roof["mesh"], float).reshape(-1, 3, 3)  # [x, z, y]
    verts = np.unique(np.round(T.reshape(-1, 3), 4), axis=0)
    out, hits = [], 0
    runs = roof.get("materialRuns") or []
    new_index = []  # triangle index map for materialRuns
    for ti, tri in enumerate(T):
        splits = {}
        for e in range(3):
            A, B = tri[e], tri[(e + 1) % 3]
            lo = np.minimum(A, B) - a.tol; hi = np.maximum(A, B) + a.tol
            cand = verts[np.all((verts >= lo) & (verts <= hi), axis=1)]
            ts = sorted((t, tuple(v)) for v in cand if (t := on_edge(v, A, B, a.tol)) is not None)
            if ts: splits[e] = [np.array(v) for _, v in ts]
        new_index.append(len(out))
        if not splits:
            out.append(tri); continue
        hits += sum(len(v) for v in splits.values())
        # polygon around the triangle with the extra vertices, then fan from its centroid-free corner
        ring = []
        for e in range(3):
            ring.append(tri[e]); ring += splits.get(e, [])
        c = tri.mean(0)  # a centre fan keeps every new triangle non-degenerate
        for k in range(len(ring)):
            out.append(np.array([ring[k], ring[(k + 1) % len(ring)], c]))
    if hits:
        total += hits
        print("#%-4s %s %d T-junction vertices" % (num.get(fid, "?"), fid, hits))
        if a.fix:
            roof["mesh"] = [round(float(v), 4) for t in out for p in t for v in p]
            if runs:
                roof["materialRuns"] = [[new_index[r[0]] if r[0] < len(new_index) else len(out)] + list(r[1:]) for r in runs]
print(total, "T-junction vertices")
if a.fix and total:
    packed = json.dumps(base64.b64encode(gzip.compress(json.dumps(data, separators=(",", ":")).encode())).decode())
    write_html(text.replace(raw, packed, 1).encode("utf8")); print("embedded")
