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
    dict(name="broad_a", kind="broad", seed=5, width=0.66, base=0.12, top=0.50),
    dict(name="broad_b", kind="broad", seed=17, width=0.50, base=0.10, top=0.38),
    dict(name="broad_c", kind="broad", seed=29, width=0.86, base=0.13, top=0.58),
    dict(name="broad_d", kind="broad", seed=43, width=0.68, base=0.09, top=0.44),
    dict(name="larch_a", kind="larch", seed=53, width=0.44, base=0.08),
    dict(name="larch_b", kind="larch", seed=67, width=0.50, base=0.05),
    # Garden shrubs (lilac, hazel, cotoneaster, rose): leafy down to the grass, uneven bosses, short twigs out of the outline.
    dict(name="bush", kind="broad", form="shrub", seed=71, width=1.02, base=0.0, leaves=42000, leaf=0.0205),
    # Late October in the orchards: old fruit trees and ashes with a few leaves left on fine twigs.
    dict(name="bare", kind="broad", seed=83, width=0.80, base=0.14, top=0.52, leaves=2600, leaf=0.0085, twigs=3),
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
GROWN = ("cherry", "apple", "willow", "pine", "beech")


def norm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- broadleaf skeleton
def fine_twigs(P, depth, rng, per_tip):
    """Last shoots of a leafless crown: a few thin segments fanning out of every tip."""
    tips = np.where(depth <= 2)[0]
    tips = np.repeat(tips[P[tips, 1] > 0.12], per_tip)
    out = norm(P[tips] - np.array([0, 0.35, 0]))
    d = norm(out * 0.7 + np.array([0, 0.45, 0]) + rng.normal(size=(len(tips), 3)) * 0.6)
    return P[tips], P[tips] + d * rng.uniform(0.018, 0.050, (len(tips), 1))


def willow_skeleton(sp):
    """Weeping willow: a short trunk, limbs that arch over in two tiers, and locks of long hanging shoots that hide them."""
    rng = np.random.default_rng(sp["seed"])
    w = sp["width"] / 2
    up = np.array([0, 1, 0])
    seg = []
    strands = []
    trunk = [np.array([0.006 * np.sin(k), y, 0.008 * np.cos(k * 1.7)]) for k, y in enumerate(np.linspace(0, 0.34, 8))]
    for a, b, k in zip(trunk[:-1], trunk[1:], range(7)):
        seg.append((a, b, 0.022 - 0.0014 * k, 0.0206 - 0.0014 * k))
    s = np.linspace(0, 1, 9)
    limbs = 34
    for i in range(limbs):
        az = i * 2.39996 + rng.normal() * 0.2
        o = trunk[3 + i % 5]
        far = ((i * 0.7548777 + 0.3) % 1) ** 0.62  # 0 over the trunk, 1 at the edge of the crown
        reach = w * (0.10 + 0.84 * far)
        peak = 0.955 - 0.36 * far ** 1.5 + rng.normal() * 0.025
        d = np.array([np.cos(az), 0, np.sin(az)])
        t = np.linspace(0, 1, 10)
        sway = np.array([-d[2], 0, d[0]]) * rng.normal() * 0.05
        rise = (peak - o[1]) * np.sin(np.minimum(1, t * 1.22) * np.pi / 2) - 0.07 * np.maximum(0, t - 0.75) / 0.25
        q = o + d * (reach * t ** 1.15)[:, None] + up * rise[:, None] + sway * np.sin(t * 5)[:, None]
        for k in range(9):
            r = 0.0062 * (1 - t[k]) ** 0.9 + 0.0007
            seg.append((q[k], q[k + 1], r, r * 0.86))
        point = lambda k: q[int(k)] + (q[int(k) + 1] - q[int(k)]) * (k % 1)
        # Locks: three or four shoots that leave the limb together and stay side by side down to the grass.
        for _ in range(9):
            a = point(rng.uniform(0.42, 1) * 8.99)
            side = norm(d * rng.uniform(0.2, 1.1) + rng.normal(size=3) * 0.75) * np.array([1, 0, 1])
            low = rng.uniform(0.02, 0.13) if rng.random() < 0.6 else rng.uniform(0.16, 0.5)
            for _ in range(4):
                fall = max(0.12, a[1] - low) * rng.uniform(0.72, 1.0)
                drift = rng.normal(size=3) * np.array([0.016, 0, 0.016])
                wave = np.sin(s * rng.uniform(3, 7) + rng.uniform(0, 6)) * 0.005
                strands.append(a + side * (0.052 * (1 - np.exp(-s * 5)))[:, None] + drift * np.minimum(1, s * 2.5)[:, None] + side * wave[:, None]
                               + up * (0.030 * np.sin(np.minimum(1, s * 4) * np.pi))[:, None] - up * (fall * s ** 1.18)[:, None])
        # Short shoots over the back of the limb: no bare arch against the sky.
        for _ in range(16):
            a = point(rng.uniform(0.3, 1) * 8.99)
            side = norm(rng.normal(size=3) + d * 0.4) * np.array([1, 0, 1])
            long = rng.uniform(0.07, 0.17)
            strands.append(a + side * (0.045 * s)[:, None] + up * (0.032 * np.sin(np.minimum(1, s * 2.2) * np.pi))[:, None] - up * (long * s ** 1.6)[:, None])
    return seg, np.array(strands), rng


def shrub_skeleton(sp):
    """Unclipped shrub: crooked stems hidden behind a coat of short leafy twigs that turn every way, down to the ground."""
    rng = np.random.default_rng(sp["seed"])
    w = sp["width"] / 2
    seg, strands = [], []
    phase = rng.uniform(0, 2 * np.pi, 4)

    def outline(az, up):
        """Reach of the crown, 1 = `w`, in the direction `az` at the height `up`: bosses, not a dome."""
        lump = 0.13 * np.sin(3 * az + phase[0] + up * 5) + 0.10 * np.sin(5 * az + phase[1] - up * 9) + 0.07 * np.sin(8 * az + phase[2] + up * 14)
        return (0.80 + lump) * np.sqrt(max(0.0, 1 - max(0.0, (up - 0.36) / 0.60) ** 2.3)) * (0.80 + 0.20 * min(1, up / 0.22))

    t = np.linspace(0, 1, 9)
    for i in range(34):
        az = i * 2.39996 + rng.normal() * 0.35
        up = rng.uniform(0.25, 0.86)
        d = np.array([np.cos(az), 0, np.sin(az)])
        reach = w * outline(az, up) * rng.uniform(0.30, 0.80)
        q = d * (0.05 * w + reach * t ** 1.25)[:, None] + np.array([0, 1, 0]) * (up * np.sin(t * np.pi * 0.5) ** 0.95)[:, None]
        q += np.cumsum(rng.normal(size=(9, 3)) * np.array([0.014, 0.004, 0.014]), 0) * t[:, None]
        for k in range(8):
            r = 0.0052 * (1 - t[k]) + 0.0008
            seg.append((q[k], q[k + 1], r, r * 0.86))
        strands.append(np.stack([np.interp(np.linspace(3, 8, 9), np.arange(9), q[:, a]) for a in range(3)], 1))
        for _ in range(9):
            # Side branches: a third of them low, so that the foot is leafy too.
            k = rng.uniform(0.6, 7.9) if rng.random() > 0.35 else rng.uniform(0.3, 3.0)
            a = q[int(k)] + (q[int(k) + 1] - q[int(k)]) * (k % 1)
            out = norm(d * rng.uniform(0.1, 0.9) + rng.normal(size=3) * np.array([0.8, 0.45, 0.8]) + np.array([0, 0.12, 0]))
            long = rng.uniform(0.10, 0.26)
            b = a + out * (long * t)[:, None] + np.array([0, 1, 0]) * (long * rng.uniform(-0.35, 0.25) * t ** 2)[:, None]
            b[:, 1] = np.maximum(b[:, 1], 0.012 + 0.02 * t)
            strands.append(b)
            for _ in range(6):
                k = rng.uniform(1.5, 7.9)
                c = b[int(k)] + (b[int(k) + 1] - b[int(k)]) * (k % 1)
                o = norm(out * 0.5 + rng.normal(size=3) * 0.8)
                e = c + o * (rng.uniform(0.035, 0.11) * t)[:, None]
                e[:, 1] = np.maximum(e[:, 1], 0.010)
                strands.append(e)
    strands = np.array(strands)
    # Twigs that leave the outline are drawn back, but for a few long shoots.
    end = strands[:, -1]
    az, r = np.arctan2(end[:, 2], end[:, 0]), np.hypot(end[:, 0], end[:, 2])
    allowed = np.array([w * outline(a, min(0.95, max(0.02, y))) for a, y in zip(az, end[:, 1])])
    over = (r > allowed * 1.05) & (rng.random(len(r)) > 0.03)
    return seg, strands[~over], rng


SHRUB_LEAF = (0.012, 0.85)  # distance from the twig, freedom of the axis


def strand_tree(sp):
    return (willow_skeleton if sp["form"] == "willow" else shrub_skeleton)(sp)


def willow_leaves(strands, rng, count, size, loose=0.0045, free=0.24):
    """Leaves along the shoots: centres, axes, normals, lengths. `free`: how far they turn away from the shoot."""
    long = np.linalg.norm(strands[:, -1] - strands[:, 0], axis=1) ** 1.3
    i = rng.choice(len(strands), count, p=long / long.sum())
    s = rng.uniform(0.02, 1, count) * 7.99
    k = s.astype(int)
    a, b = strands[i, k], strands[i, k + 1]
    c = a + (b - a) * (s % 1)[:, None] + rng.normal(size=(count, 3)) * loose
    ax = norm(norm(b - a) * 0.8 + rng.normal(size=(count, 3)) * free)
    return c, ax, norm(rng.normal(size=(count, 3)) + np.array([0, 0.3 if free < 0.5 else 0.9, 0])), size * rng.uniform(0.7, 1.25, count)


def broad_skeleton(sp):
    rng = np.random.default_rng(sp["seed"])
    w = sp["width"] / 2
    base = sp["base"]
    cy = base + (1 - base) * 0.52
    ry = (1 - base) * 0.47
    # Street View, October 2024: the sky shows through every village tree, its limbs can be followed up
    # to the tips, the leaves thin out towards them. The crown fills an uneven envelope whose density
    # comes from a few random waves: thick boughs, real gaps, no separate balls.
    waves = rng.normal(size=(9, 3)) * np.array([7.5, 5.0, 7.5]) / (w / 0.33)
    phase = rng.uniform(0, 2 * np.pi, 9)
    heavy = rng.uniform(0, 2 * np.pi)
    top = sp.get("top", 0.55)  # height share where the crown is widest
    pts = []
    while len(pts) < 2600:
        h = rng.uniform(max(base, 0.03), 0.99)
        t = (h - base) / (0.99 - base) if base else 0.22 + h * 0.78
        k = (np.sin(np.pi / 2 * min(1, t / top)) ** 0.62) if t < top else np.sqrt(max(0, 1 - ((t - top) / (1 - top)) ** 2.1))
        a = rng.uniform(0, 2 * np.pi)
        edge = w * k * (0.86 + 0.13 * np.cos(a - heavy) + 0.13 * np.sin(3 * a + phase[0] + h * 9) + 0.09 * np.sin(5 * a + phase[1] - h * 17))
        r = edge * np.sqrt(rng.uniform(0.02, 1))
        p = np.array([np.cos(a) * r, h, np.sin(a) * r])
        f = np.cos(waves @ p * 2 + phase).sum() / 3 + 0.5 * r / max(edge, 1e-6)
        if f > rng.normal(0.12, 0.10):
            pts.append(p)
    pts = np.array(pts)
    nodes = [np.array([0.0, y, 0.0]) for y in np.arange(0, base + 0.10 if base else 0.05, 0.02 if base else 0.01)]
    lean = rng.normal(size=2) * 0.02
    for i, q in enumerate(nodes):
        q[0] += lean[0] * (i / len(nodes)) ** 2
        q[2] += lean[1] * (i / len(nodes)) ** 2
    parent = [-1] + list(range(len(nodes) - 1))
    alive = np.ones(len(pts), bool)
    step, kill, reach = 0.019, 0.031, 0.17
    P = np.array(nodes)
    near = np.full(len(pts), 9.0)
    idx = np.zeros(len(pts), int)
    start = 0
    for _ in range(140):
        new = P[start:]
        d = np.linalg.norm(pts[:, None] - new[None], axis=-1)
        k = d.argmin(1)
        m = d[np.arange(len(pts)), k]
        better = m < near
        near[better] = m[better]
        idx[better] = k[better] + start
        alive &= near > kill
        use = alive & (near < (reach if len(P) > 60 else 0.9))
        if not use.any():
            break
        start = len(P)
        add = []
        for i in np.unique(idx[use]):
            sel = pts[use & (idx == i)]
            v = norm((norm(sel - P[i])).sum(0) + np.array([0, 0.34, 0]) + rng.normal(size=3) * 0.20)
            add.append(P[i] + v * step)
            parent.append(i)
        P = np.vstack([P, add])
    parent = np.array(parent)
    kids = np.zeros(len(P))
    area = np.zeros(len(P))
    order = np.arange(len(P))[::-1]
    np.add.at(kids, parent[1:], 1)
    depth = np.zeros(len(P))
    for i in order:
        if kids[i] == 0:
            area[i] = 0.0011 ** 2.2
        if parent[i] >= 0:
            area[parent[i]] += area[i]
            depth[parent[i]] = max(depth[parent[i]], depth[i] + 1)
    radius = np.minimum(area ** (1 / 2.2), 0.024)
    radius[: 5] *= np.array([1.5, 1.28, 1.14, 1.06, 1.02])
    return P, parent, radius, depth, rng


def broad_leaves(P, depth, rng, w, cy, count=38000, size=0.0096):
    tips = np.where(depth <= 3)[0]
    tips = tips[P[tips, 1] > min(0.10, w * 0.04)]
    pick = tips[rng.integers(len(tips), size=count)]
    off = rng.normal(size=(count, 3)) * np.array([0.0155, 0.0125, 0.0155])
    c = P[pick] + off
    out = norm(c - np.array([0, cy - 0.12, 0]))
    n = norm(out * 0.55 + np.array([0, 0.62, 0]) + rng.normal(size=(count, 3)) * 0.52)
    return c, n, size * rng.uniform(0.65, 1.25, count)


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


# Bottom sixteenth of the atlas: bark; in the broadleaf one its upper half holds a lock of willow (pack_trees.py).
BROAD_BARK = (0.004, 0.027)
LOCK_V = (0.0322, 0.0615)
LOCK_LONG = 0.86  # height of tree covered by the whole length of the lock


def locks(out, strands, width, steps, vis_of, cyc, rng):
    """Hanging shoots as ribbons that carry a drawn lock of leaves, each turned its own way."""
    m, at = len(strands), np.linspace(0, strands.shape[1] - 1, steps)
    k = np.minimum(at.astype(int), strands.shape[1] - 2)
    P = strands[:, k] + (strands[:, k + 1] - strands[:, k]) * (at - k)[None, :, None]
    long = np.concatenate([np.zeros((m, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1) / LOCK_LONG
    u = np.clip(long + rng.uniform(0, 1, (m, 1)) * np.maximum(0, 0.995 - long[:, -1:]), 0.002, 0.998)
    turn = rng.uniform(0, np.pi, m)
    side = np.stack([np.cos(turn), np.zeros(m), np.sin(turn)], 1)[:, None]
    half = width * rng.uniform(0.75, 1.25, (m, 1)) * (0.45 + 0.55 * np.minimum(1, np.linspace(0, 1, steps) * 4))[None]
    V = np.stack([P - side * half[..., None], P + side * half[..., None]], 2)
    flip = rng.random((m, 1)) < 0.5
    v0, v1 = np.where(flip, LOCK_V[0], LOCK_V[1]), np.where(flip, LOCK_V[1], LOCK_V[0])
    UV = np.stack([np.stack([u, np.broadcast_to(v0, u.shape)], 2), np.stack([u, np.broadcast_to(v1, u.shape)], 2)], 2)
    face = np.stack([-side[..., 2], np.zeros((m, 1)), side[..., 0]], 2)
    outward = norm(V - np.array([0, cyc - 0.16, 0]))
    N = norm(outward + face[:, :, None] * np.sign((outward * face[:, :, None]).sum(-1, keepdims=True)) * 0.4)
    vis = np.repeat(vis_of(P.reshape(-1, 3)).reshape(m, steps), 2, 1).reshape(-1)
    C = np.stack([vis, np.tile(np.repeat(np.linspace(0.2, 1, steps), 2), m), np.repeat(rng.uniform(0.05, 0.45, m), 2 * steps)], 1)
    q = np.arange(steps - 1)[:, None] * 2 + np.array([[0, 1, 3, 0, 3, 2]])
    out.add(V.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2), C, (np.arange(m)[:, None, None] * 2 * steps + q[None]).reshape(-1, 3))


def bark(out, P0, P1, r0, r1, sides, vis, strip=(0.006, 0.054)):
    V, N, F = tubes(P0, P1, r0, r1, sides)
    m = len(P0)
    u = np.tile(np.concatenate([np.arange(sides) / sides] * 2), m) * 0.9 + 0.05
    v = np.tile(np.repeat(strip, sides), m)
    # colour: visibility, sway weight, 1 = bark
    C = np.stack([np.repeat(vis, 2 * sides), np.zeros(len(V)), np.ones(len(V))], 1)
    out.add(V, N, np.stack([u, v], 1), C, F)


def leaf_mesh(out, c, ax, n, size, slender, uvs, vis, cyc, rng):
    """Leaves one by one, for the crowns where each of them shows: a rhombus on an opaque spot of the atlas."""
    bx = np.cross(n, ax)
    s = np.broadcast_to(size, len(c))[:, None] * 0.5
    V = np.stack([c - ax * s, c + bx * s * slender - ax * s * 0.15, c + ax * s, c - bx * s * slender - ax * s * 0.15], 1)
    UV = np.repeat(uvs[rng.integers(len(uvs), size=len(c))], 4, 0)
    N = norm(n[:, None] * 0.55 + norm(V - np.array([0, cyc - 0.16, 0])) * 0.65)
    C = np.stack([np.repeat(vis, 4), np.full(len(c) * 4, 0.8), np.repeat(rng.uniform(0.05, 0.45, len(c)), 4)], 1)
    F = np.arange(len(c))[:, None] * 4 + np.array([[0, 1, 2, 0, 2, 3]])
    out.add(V.reshape(-1, 3), N.reshape(-1, 3), UV, C, F.reshape(-1, 3))
    return out.done()


def realtime_broad(sp, cards, scale, sides, min_radius, leaf_uv=np.array([[0.25, 0.3]])):
    cyc = sp["base"] + (1 - sp["base"]) * 0.52
    out = MeshOut()
    if sp.get("form"):
        willow = sp["form"] == "willow"
        seg, strands, rng = strand_tree(sp)
        leaves = willow_leaves(strands, rng, 30000, 0.01)[0]
        a, b = np.array([s[0] for s in seg]), np.array([s[1] for s in seg])
        bark(out, a, b, np.array([s[2] for s in seg]), np.array([s[3] for s in seg]), sides + 1, visibility(b, leaves) * (0.8 if willow else 0.16) + 0.1, BROAD_BARK)
        if willow:
            seen = lambda p: 0.45 + 0.55 * visibility(p, leaves)
            if scale < 0.6:
                locks(out, strands, 0.0125, 8, seen, cyc, rng)
                locks(out, strands[::3], 0.0115, 8, seen, cyc, rng)
            else:
                locks(out, strands[:: 1 if scale < 1 else 4], 0.0145 if scale < 1 else 0.0125, 5 if scale < 1 else 4, seen, cyc, rng)
            return out.done()
        near, mid, cast = (15000, 1.3), (4600, 2.1), (700, 4.6)
        count, k = near if scale < 0.6 else mid if scale < 1 else cast
        c, ax, n, s = willow_leaves(strands, rng, count, sp["leaf"], *SHRUB_LEAF)
        return leaf_mesh(out, c, ax, n, s * k, 0.62, leaf_uv, 0.35 + 0.65 * visibility(c, leaves), cyc, rng)
    else:
        P, par, rad, depth, rng = broad_skeleton(sp)
        leaves, _, _ = broad_leaves(P, depth, rng, sp["width"], cyc, count=30000)
        i = np.arange(1, len(P))
        few = sp.get("twigs", 0)
        i = i[rad[i] > (min_radius * 0.6 if few else min_radius)]
        bark(out, P[par[i]], P[i], rad[par[i]], rad[i], sides, visibility(P[i], leaves) * (0.3 if few else 0.8) + (0.6 if few else 0.1), BROAD_BARK)
        if few:
            # Leafless crown: its shoots are drawn one by one, a handful of leaf clumps stay.
            if scale < 1:
                a, b = fine_twigs(P, depth, rng, few if scale < 0.6 else 1)
                r = np.full(len(a), 0.00052 if scale < 0.6 else 0.0010)
                bark(out, a, b, r, r * 0.5, 3, np.full(len(a), 0.85), BROAD_BARK)
            count, k = {0: (4800, 1.2), 1: (1700, 2.2), 2: (260, 4.0)}[0 if scale < 0.6 else 1 if scale < 1 else 2]
            c, ax, n = broad_leaves(P, depth, rng, sp["width"], cyc, count=count, size=sp["leaf"])
            ax = norm(np.cross(rng.normal(size=c.shape), rng.normal(size=c.shape)))
            n = norm(np.cross(ax, rng.normal(size=c.shape)))
            return leaf_mesh(out, c, ax, n, sp["leaf"] * k * rng.uniform(0.7, 1.2, len(c)), 0.6, leaf_uv, visibility(c, leaves), cyc, rng)
    # Evenly spread clump centres (farthest-point sampling on the leaf cloud).
    pool = leaves[rng.integers(len(leaves), size=12000)]
    pick = [0]
    d = np.linalg.norm(pool - pool[0], axis=1)
    for _ in range(cards - 1):
        k = int(d.argmax())
        pick.append(k)
        d = np.minimum(d, np.linalg.norm(pool - pool[k], axis=1))
    c = pool[pick]
    outw = norm(c - np.array([0, cyc - 0.10, 0]))
    # Clumps face every way, a little more outwards: level cards seen from below read as fronds.
    n = norm(outw * 0.40 + rng.normal(size=c.shape) * 0.62)
    ax = norm(np.cross(n, rng.normal(size=c.shape)))
    bx = np.cross(n, ax)
    s = CARD_R * scale * rng.uniform(0.85, 1.2, len(c))[:, None]
    V = np.stack([c - ax * s - bx * s, c + ax * s - bx * s, c + ax * s + bx * s, c - ax * s + bx * s], 1)
    cell = rng.integers(4, size=len(c))
    u0, v0 = (cell % 2) * 0.5, (cell // 2) * 0.46875 + 0.0625
    UV = np.stack([np.stack([u0 + a * 0.5, v0 + b * 0.46875], 1) for a, b in ((0.01, 0.01), (0.99, 0.01), (0.99, 0.99), (0.01, 0.99))], 1)
    vis = visibility(c, leaves)
    tint = rng.uniform(0.2, 0.62, len(c))
    N = norm(n[:, None] * 0.14 + norm(V - np.array([0, cyc - 0.16, 0])) * 0.9)
    C = np.stack([np.repeat(vis, 4), np.repeat(0.4 + 0.6 * np.clip(np.linalg.norm(c - [0, cyc, 0], axis=1) / 0.4, 0, 1), 4), np.repeat(tint * 0.5, 4)], 1)
    F = np.arange(len(c))[:, None] * 4 + np.array([[0, 1, 2, 0, 2, 3]])
    out.add(V.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2), C, F.reshape(-1, 3))
    return out.done()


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
