"""Procedural alpine trees (numpy only), shared by the path-traced impostors and the real-time meshes.

Every tree is normalised: trunk base at the origin, y up, height 1, crown diameter close to `width`.
Frame: x east, y up, z south, as in the scene; Blender conversion happens in bake_trees.py.
"""
import numpy as np

SPECIES = [
    # layer, kind, seed, crown width, first branch height
    dict(name="spruce_a", kind="conifer", seed=11, width=0.48, base=0.04),
    dict(name="spruce_b", kind="conifer", seed=23, width=0.41, base=0.07),
    dict(name="spruce_c", kind="conifer", seed=37, width=0.56, base=0.02),
    # Broadleaves of the lanes, wild_models.py: painted yellow-green, the page tints their leaves.
    dict(name="ash", kind="ash"),
    dict(name="birch", kind="birch"),
    dict(name="walnut", kind="ash"),
    dict(name="maple", kind="maple"),
    dict(name="larch_a", kind="larch", seed=53, width=0.44, base=0.08),
    dict(name="larch_b", kind="larch", seed=67, width=0.50, base=0.05),
    dict(name="hazel", kind="maple"),  # garden shrubs, leafy down to the grass
    dict(name="ash_late", kind="ash"),  # late October: a few leaves left on fine twigs
    dict(name="willow", kind="willow"),  # wild_models.py
    # Fruit trees grown by orchard_models.py: `width` is the one their meshes are stored with.
    dict(name="cherry_a", kind="cherry"),
    dict(name="cherry_b", kind="cherry"),
    dict(name="apple_a", kind="apple"),
    dict(name="apple_b", kind="apple"),
    # Trees of sprays, wild_models.py.
    dict(name="pine_a", kind="pine"),
    dict(name="pine_b", kind="pine"),
    dict(name="beech_a", kind="beech"),
    dict(name="beech_b", kind="beech"),
]
# Kinds grown by orchard_models.py and wild_models.py, with a bark and leaves of their own.
GROWN = ("ash", "birch", "maple", "cherry", "apple", "willow", "pine", "beech")


def norm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- conifers
def conifer_branches(sp):
    """Branch placements: origin, azimuth, pitch at the trunk, length, prototype (0 low 1 mid 2 top)."""
    rng = np.random.default_rng(sp["seed"])
    larch = sp["kind"] == "larch"
    base, half = sp["base"], sp["width"] / 2
    out = []
    y = base
    k = 0
    while y < 0.975:
        t = (y - base) / (1 - base)
        # Slightly convex cone, irregular: some whorls shorter, gaps in the lower crown.
        prof = (1 - t) ** (0.66 if not larch else 0.80) * (0.80 + 0.20 * min(1, t / 0.10))
        n = 6 if t < 0.55 else 5 if t < 0.85 else 4
        whorl = rng.uniform(0.84, 1.08)
        for j in range(n):
            L = half * prof * whorl * rng.uniform(0.74, 1.13)
            if rng.random() < (0.10 if not larch else 0.17) * (1 - t):
                L *= rng.uniform(0.35, 0.65)
            L = max(L, 0.026)
            az = k * 2.39996 * 0.5 + j * 2 * np.pi / n + rng.normal() * 0.16
            pitch = np.interp(t, [0, 0.35, 0.75, 1], [-0.30, -0.12, 0.22, 0.72] if not larch else [-0.12, 0.02, 0.24, 0.7])
            proto = 0 if t < 0.36 else 1 if t < 0.74 else 2
            out.append((y + rng.normal() * 0.004, az, pitch + rng.normal() * 0.07, L, proto * 2 + int(rng.random() < 0.5)))
        y += (0.0215 if not larch else 0.0290) * (0.75 + 0.45 * (1 - t))
        k += 1
    return out


def branch_droop(t, proto):
    """Height of the branch axis along its length (unit length): sag, then the tip turns up."""
    sag = (0.20, 0.13, 0.05)[proto // 2]
    return -sag * np.sin(np.pi * np.clip(t, 0, 1) * 0.86) + 0.10 * sag * 5 * np.clip(t - 0.72, 0, 1) ** 1.5


def branch_proto(proto, larch, seed=0):
    """Unit branch along +x (z lateral, y up): (needle quads centre/axis/normal/length/width, twig segments)."""
    rng = np.random.default_rng(900 + proto * 7 + seed + (50 if larch else 0))
    seg = []
    needles = []

    def twig(a, b, r):
        seg.append((a, b, r))

    axis = lambda t: np.array([t, branch_droop(t, proto), 0.0])
    ts = np.linspace(0, 1, 14)
    for a, b in zip(ts[:-1], ts[1:]):
        twig(axis(a), axis(b), 0.0085 * (1 - 0.8 * a))
    side = 1
    t = 0.10
    twigs = []
    while t < 0.985:
        side = -side
        L2 = (0.36 * (1 - t) ** 0.72 * min(1, (t + 0.10) / 0.28) + 0.050) * rng.uniform(0.72, 1.18)
        ang = np.radians(rng.uniform(46, 62)) * (1 - 0.35 * t)
        hang = -rng.uniform(0.10, 0.42) * (1 if proto < 4 else 0.35) * (0.6 if larch else 1)
        d = norm(np.array([np.cos(ang), hang, side * np.sin(ang)]))
        twigs.append((axis(t), d, L2))
        t += 0.0185 if not larch else 0.030
    twigs.append((axis(0.9), norm(np.array([1.0, 0.12, 0.0])), 0.13))
    fine = []
    for o, d, L2 in twigs:
        n = max(2, int(L2 / 0.05))
        pts = [o + d * L2 * s + np.array([0, -0.10 * L2 * s * s, 0]) for s in np.linspace(0, 1, n + 1)]
        for a, b in zip(pts[:-1], pts[1:]):
            twig(a, b, 0.0016)
            fine.append((a, b))
        # Third order on the long side twigs.
        s = 0.22
        sd = 1
        while L2 > 0.085 and s < 0.93:
            sd = -sd
            l3 = (0.30 * L2 * (1 - s) + 0.018) * rng.uniform(0.7, 1.2)
            lat = norm(np.cross(d, [0, 1, 0]))
            e = norm(d * 0.72 + lat * sd * 0.62 + np.array([0, rng.uniform(-0.25, 0.05), 0]))
            a = o + d * L2 * s + np.array([0, -0.10 * L2 * s * s, 0])
            twig(a, a + e * l3, 0.0008)
            fine.append((a, a + e * l3))
            s += 0.030 / L2 if not larch else 0.045 / L2
    fine += [(axis(a), axis(b)) for a, b in zip(ts[3:-1], ts[4:])]
    for a, b in fine:
        L = np.linalg.norm(b - a)
        d = (b - a) / max(L, 1e-6)
        if larch:
            m = max(1, int(L / 0.0105))
            for i in range(m):
                c = a + d * L * (i + rng.random()) / m
                v = norm(rng.normal(size=(9, 3)) + np.array([0, 0.25, 0]))
                needles.append(np.concatenate([c + v * 0.0065, v, np.full((9, 1), 0.0170), np.full((9, 1), 0.0040)], 1))
        else:
            m = max(2, int(L / 0.0024))
            c = a + d * L * ((np.arange(m) + rng.random(m)) / m)[:, None]
            phi = rng.uniform(-1.9, 1.9, m)
            lat = norm(np.cross(d, [0, 1, 0]) + 1e-6)
            up = np.cross(lat, d)
            v = norm(d * 0.80 + (lat * np.sin(phi)[:, None] + up * np.cos(phi)[:, None]) * 0.85)
            needles.append(np.concatenate([c + v * 0.0055, v, np.full((m, 1), 0.0165), np.full((m, 1), 0.0044)], 1))
    return np.concatenate(needles), seg


def branch_frame(az, pitch):
    """Columns: along the branch, up, lateral."""
    x = np.array([np.cos(az) * np.cos(pitch), np.sin(pitch), np.sin(az) * np.cos(pitch)])
    z = np.array([-np.sin(az), 0.0, np.cos(az)])
    y = np.cross(z, x)
    return np.stack([x, y, z], 1)


# ---------------------------------------------------------------- mesh helpers
def tubes(P0, P1, r0, r1, sides):
    """Open tubes along many segments: vertices, normals, quads as triangles."""
    d = norm(P1 - P0)
    ref = np.where(np.abs(d[:, 1:2]) > 0.9, np.array([[1.0, 0, 0]]), np.array([[0.0, 1, 0]]))
    u = norm(np.cross(ref, d))
    v = np.cross(d, u)
    a = np.arange(sides) * 2 * np.pi / sides
    ring = u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]
    lo = P0[:, None] + ring * r0[:, None, None]
    hi = P1[:, None] + ring * r1[:, None, None]
    n = len(P0)
    V = np.concatenate([lo, hi], 1).reshape(-1, 3)
    N = np.concatenate([ring, ring], 1).reshape(-1, 3)
    i = np.arange(sides)
    j = (i + 1) % sides
    q = np.stack([i, i + sides, j + sides, i, j + sides, j], 1).reshape(-1)
    F = (np.arange(n)[:, None] * 2 * sides + q[None]).reshape(-1, 3)
    return V, N, F


# ---------------------------------------------------------------- real-time meshes
CARD_R = 0.040  # half size of a broadleaf clump card
FROND = (-0.02, 1.06, 0.36)  # conifer card: along the branch from, to, half width (unit branch)


def visibility(points, blockers, extent=0.62, n=30, density=9.0):
    """Share of the sky seen from each point through the foliage (voxel march): the crown's own shade."""
    grid = np.zeros((n, n, n))
    ij = ((blockers + np.array([extent, 0.05, extent])) / np.array([2 * extent, 1.1, 2 * extent]) * n).astype(int)
    ij = np.clip(ij, 0, n - 1)
    np.add.at(grid, tuple(ij.T), 1.0)
    grid *= density / np.percentile(grid[grid > 0], 80)
    k = np.arange(26) + 0.5
    y = 1 - k / 26 * 1.25
    a = k * 2.39996
    dirs = np.stack([np.cos(a) * np.sqrt(np.maximum(0, 1 - y * y)), y, np.sin(a) * np.sqrt(np.maximum(0, 1 - y * y))], 1)
    w = np.maximum(0.12, dirs[:, 1])
    vis = np.zeros(len(points))
    for d, wd in zip(dirs, w):
        t = np.zeros(len(points))
        for s in np.arange(0.035, 0.42, 0.028):
            q = points + d * s
            c = ((q + np.array([extent, 0.05, extent])) / np.array([2 * extent, 1.1, 2 * extent]) * n).astype(int)
            ok = ((c >= 0) & (c < n)).all(1)
            t[ok] += grid[tuple(c[ok].T)] * 0.028
        vis += wd * np.exp(-t * 1.0)
    return vis / w.sum()


class MeshOut:
    def __init__(self):
        self.p, self.n, self.uv, self.c, self.f, self.k = [], [], [], [], [], 0

    def add(self, V, N, UV, C, F):
        self.p.append(V); self.n.append(N); self.uv.append(UV); self.c.append(C); self.f.append(np.asarray(F) + self.k)
        self.k += len(V)

    def done(self):
        return dict(p=np.concatenate(self.p), n=norm(np.concatenate(self.n)), uv=np.concatenate(self.uv), c=np.concatenate(self.c), f=np.concatenate(self.f))


LOCK_V = (0.0322, 0.0615)
LOCK_LONG = 0.86  # height of tree covered by the whole length of the lock


def bark(out, P0, P1, r0, r1, sides, vis, strip=(0.006, 0.054)):
    V, N, F = tubes(P0, P1, r0, r1, sides)
    m = len(P0)
    u = np.tile(np.concatenate([np.arange(sides) / sides] * 2), m) * 0.9 + 0.05
    v = np.tile(np.repeat(strip, sides), m)
    # colour: visibility, sway weight, 1 = bark
    C = np.stack([np.repeat(vis, 2 * sides), np.zeros(len(V)), np.ones(len(V))], 1)
    out.add(V, N, np.stack([u, v], 1), C, F)


def realtime_conifer(sp, every, scale, sides, dense=False):
    larch = sp["kind"] == "larch"
    rng = np.random.default_rng(sp["seed"] + 5)
    ys = np.linspace(0, 1, 12)
    lean = np.random.default_rng(sp["seed"] + 1).normal(size=2) * 0.008
    ax = np.stack([lean[0] * np.sin(ys * 3), ys, lean[1] * np.sin(ys * 2.4)], 1)
    r = 0.0125 * (1 - ys) ** 0.9 + 0.0008
    r[0] *= 1.35
    out = MeshOut()
    bark(out, ax[:-1], ax[1:], r[:-1], r[1:], sides, np.full(11, 0.35))
    br = conifer_branches(sp)
    pts = np.concatenate([[np.array([0, y, 0]) + branch_frame(az, pi)[:, 0] * L * t for t in (0.3, 0.55, 0.8, 0.95)] for y, az, pi, L, _ in br])
    ts = np.array([FROND[0], 0.36, 0.72, FROND[1]])
    rows_of = list(br[::every])
    if dense:
        # Close up, a second set of shorter boughs fills the gaps between the whorls.
        rows_of += [(max(0.02, y - rng.uniform(0.004, 0.016)), az + rng.uniform(0.5, 1.6), pi + rng.normal() * 0.10, L * rng.uniform(0.55, 0.85), int(rng.integers(6))) for y, az, pi, L, _ in br]
    for y, az, pitch, L, proto in rows_of:
        proto = int(proto)
        L = L * scale
        M = branch_frame(az, pitch) * L
        o = np.array([np.interp(y, ys, ax[:, 0]), y, np.interp(y, ys, ax[:, 2])])
        rows, uvs = [], []
        for t in ts:
            h = branch_droop(np.array(t), proto)
            for side in (-1, 0, 1):
                rows.append([t, h - 0.115 * abs(side) + 0.02, side * FROND[2]])
                uvs.append(((t - FROND[0]) / (FROND[1] - FROND[0]), side * 0.5 + 0.5))
        V = np.array(rows) @ M.T + o
        uvs = np.array(uvs)
        col, row = proto % 2, proto // 2
        UV = np.stack([(col + 0.005 + uvs[:, 0] * 0.99) * 0.5, 0.0625 + (row + 0.005 + uvs[:, 1] * 0.99) * 0.3125], 1)
        F = []
        for a in range(3):
            for b in range(2):
                q = a * 3 + b
                F += [[q, q + 3, q + 4], [q, q + 4, q + 1]]
        radial = norm(V - np.array([0, y - 0.10, 0]))
        N = norm(M[:, 1] / L * 0.55 + radial * 0.75)
        C = np.zeros((12, 3))
        C[:, 1] = np.repeat(ts.clip(0, 1), 3) * 0.8
        C[:, 2] = rng.uniform(0, 0.4)
        out.add(V, N, UV, C, F)
    m = out.done()
    leaf = m["c"][:, 2] < 0.9
    m["c"][leaf, 0] = visibility(m["p"][leaf], pts, density=6.0)
    return m
