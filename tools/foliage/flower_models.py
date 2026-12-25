"""Flowers of the village, petal by petal (numpy). Used by bake_flowers.py (Blender) and pack_flowers.py.

Each model is a plant in metres, y up, its foot at the origin; box plants spill towards +z. Three levels hold the same
leaves and the same flowers at the same places, only drawn with fewer triangles, so that no change shows:
  near   every petal curved, leaves folded along their rib;
  mid    every petal flat, two triangles;
  far    each flower head is one small dome with its picture, fewer and larger leaves.

Vertex data: position, normal, uv (atlas of flower_textures.py), `tint` 0 or 1 (takes the colour of the flower), `rnd`
(one value per flower or leaf), `sway` (how far the wind moves it).
"""
import numpy as np

GOLDEN = 2.399963
GERANIUM, PETAL, STEM, DAHLIA, ZINNIA, NARROW, MUM_LEAF, MALLOW, HEATHER, UMBEL, FULL_HEAD, DAISY, DISC, DRY, PLAIN, HALF_HEAD, CABBAGE, LEEK, BEET, LETTUCE, SHOOT, SPIKES, FLOWERS, SPRAY = range(24)
ROWS = 6  # of the atlas, four cells wide
UP = np.array([0.0, 1.0, 0.0])


def unit(v):
    v = np.asarray(v, float)
    return v / max(np.linalg.norm(v), 1e-9)


def frame(n, way=None):
    """Two directions of the plane whose normal is n; the second follows `way`."""
    n = unit(n)
    way = np.array([0.31, 0.2, 0.93]) if way is None else np.asarray(way, float)
    b = way - n * (way @ n)
    if np.linalg.norm(b) < 1e-4:
        b = np.array([1.0, 0.13, 0.0]) - n * n[0]
    b = unit(b)
    return np.cross(b, n), b, n


class Plant:
    def __init__(self, seed, lod):
        self.rng, self.lod = np.random.default_rng(seed), lod
        self.p, self.uv, self.t, self.extra, self.count = [], [], [], [], 0

    def add(self, pts, uv, tris, cell, tint=0, rnd=0.5, sway=None, inset=0.0):
        pts = np.asarray(pts, float)
        uv = inset + np.asarray(uv, float) * (1 - 2 * inset)
        self.p.append(pts)
        self.uv.append(np.stack([(cell % 4 + uv[:, 0]) / 4, (cell // 4 + uv[:, 1]) / ROWS], 1))
        self.t.append(np.asarray(tris, int) + self.count)
        s = np.clip(pts[:, 1], 0, None) if sway is None else np.full(len(pts), float(sway))
        self.extra.append(np.stack([np.full(len(pts), float(tint)), np.full(len(pts), float(rnd)), s], 1))
        self.count += len(pts)

    def own(self, rnd):
        """Random numbers of one flower: the plant's own series must not depend on the level."""
        return np.random.default_rng(int(rnd * 1e6))

    # ------------------------------------------------------------ pieces
    def grid(self, nu, nv):
        q = np.arange((nu + 1) * (nv + 1)).reshape(nu + 1, nv + 1)
        a, b, c, d = q[:-1, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, 1:].ravel(), q[1:, :-1].ravel()
        return np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])

    def petal(self, foot, out, up, long, wide, lift=0.0, curl=0.0, cup=0.0, rnd=0.5, tip=0.62, detail=2, cell=PETAL, tint=1, sway=None, blunt=False):
        """`out`: the way it grows; `up`: its upper face; `curl`: bend of the tip, up when positive; `cup`: hollow across."""
        nu, nv = ((detail + 1, 2) if self.lod == 0 else (1, 1))
        x, o, n = frame(up, out)
        u = np.linspace(0, 1, nu + 1)
        if self.lod == 0 and blunt:  # broad petal, widest near its rounded end
            u = np.array([0, 0.42, 0.82, 1.0])
            nu, half = 3, np.array([0.22, 0.80, 0.94, 0.46])
        elif self.lod == 0:
            half = np.sin(np.pi * np.clip(u ** 1.25 * 0.80 + 0.10, 0, 1)) ** 0.7
            half = np.where(u > 0.99, tip, half)
        else:
            half = np.array([0.45, 0.88])
        v = np.linspace(-1, 1, nv + 1)
        U, V = np.meshgrid(u, v, indexing="ij")
        a = lift + curl * U
        r, h = long * U * np.cos(lift + curl * U * 0.5), long * U * np.sin(lift + curl * U * 0.5)
        w = wide * 0.5 * V * half[:, None]
        hollow = cup * wide * 0.5 * (V ** 2) * half[:, None]
        pts = np.asarray(foot) + (r - hollow * np.sin(a))[..., None] * o + (h + hollow * np.cos(a))[..., None] * n + w[..., None] * x
        uv = np.stack([0.5 + 0.5 * V, U], -1)
        self.add(pts.reshape(-1, 3), uv.reshape(-1, 2), self.grid(nu, nv), cell, tint, rnd, sway, 0.06)

    def stem(self, pts, r0, r1, sides=5, rnd=0.5, strip=None):
        """`strip`: cell and height in it of the colour of the stem, when it is not the common one."""
        pts = np.asarray(pts, float)
        if self.lod == 2:
            pts, sides, r0, r1 = pts[[0, len(pts) // 2, -1]] if len(pts) > 3 else pts, 2, r0 * 1.25, r1 * 1.25
        elif self.lod == 1:
            sides = 3
            pts = pts[:: max(1, (len(pts) - 1) // 3)] if (len(pts) - 1) % 3 == 0 else pts
        k, ring = len(pts), []
        way = np.gradient(pts, axis=0)
        for i in range(k):
            x, b, _ = frame(way[i], (0.3, 0.1, 1))
            r = r0 + (r1 - r0) * i / (k - 1)
            a = np.linspace(0, 2 * np.pi, sides + 1)[: sides if sides > 2 else 2] if sides > 2 else np.array([0, np.pi])
            ring.append(pts[i] + r * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * b))
        n, tris = len(ring[0]), []
        for i in range(k - 1):
            for j in range(n if sides > 2 else 1):
                a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j
                tris += [(a, b, c), (a, c, d)]
        uv = np.stack(np.broadcast_arrays(np.linspace(0.1, 0.5, n)[None], np.linspace(0, 1, k)[:, None]), -1)
        if strip:
            uv = np.stack(np.broadcast_arrays(rnd * 0.8 + 0.1 * np.linspace(0, 1, n)[None], np.full((k, 1), strip[1])), -1)
        self.add(np.concatenate(ring), uv.reshape(-1, 2), tris, strip[0] if strip else STEM, 0, rnd, None, 0 if strip else 0.06)

    def round_leaf(self, at, n, way, size, cell=GERANIUM, funnel=0.16, wave=0.06, rnd=0.5):
        """Leaf held by its middle, stalk towards -way."""
        x, b, n = frame(n, way)
        if self.lod == 2:
            uv = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
            tris = [(0, 1, 2), (0, 2, 3)]
        else:
            m = 14 if self.lod == 0 else 7
            a = np.linspace(0, 2 * np.pi, m, endpoint=False) + np.pi / m
            ring = np.stack([np.sin(a), np.cos(a)], 1)
            if self.lod == 0:
                uv = np.concatenate([[[0.0, 0.0]], ring * 0.55, ring * 1.0])
                tris = [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
                for i in range(m):
                    j = (i + 1) % m
                    tris += [(1 + i, 1 + m + i, 1 + m + j), (1 + i, 1 + m + j, 1 + j)]
            else:
                uv = np.concatenate([[[0.0, 0.0]], ring * 1.06])
                tris = [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
            uv = np.clip(uv * 0.5 + 0.5, 0, 1)
        q = uv * 2 - 1
        r, a = np.hypot(*q.T), np.arctan2(*q.T)
        h = size * 0.5 * (funnel * r ** 1.4 + wave * np.sin(a * 4 + rnd * 40) * r ** 2 - 0.10 * r ** 4)
        pts = np.asarray(at) + size * 0.5 * (q[:, :1] * x + q[:, 1:] * b) + h[:, None] * n
        self.add(pts, uv, tris, cell, 0, rnd)

    def leaf(self, foot, way, up, long, cell, wide=1.0, fold=0.25, droop=0.5, rnd=0.5, span=(0.0, 1.0)):
        """Leaf whose foot is at the top of its cell. `wide`: width of the cell over its length; `span`: part of the cell's width used."""
        nu, nv = ((5, 2), (2, 2), (1, 1))[self.lod]
        x, o, n = frame(up, way)
        u, v = np.linspace(0, 1, nu + 1), np.linspace(-1, 1, nv + 1)
        U, V = np.meshgrid(u, v, indexing="ij")
        bend = -droop * U
        part = span[1] - span[0]
        w = V * wide * long * 0.5 * part
        pts = (np.asarray(foot) + (long * U * np.cos(bend * 0.5))[..., None] * o
               + (long * U * np.sin(bend * 0.5) + fold * np.abs(w))[..., None] * n + (w * np.cos(fold))[..., None] * x)
        uv = np.stack([span[0] + part * (0.5 + 0.5 * V), U], -1)
        self.add(pts.reshape(-1, 3), uv.reshape(-1, 2), self.grid(nu, nv), cell, 0, rnd)

    def blade(self, foot, out, long, wide, cell, rise=0.6, curl=-0.6, cup=0.3, ripple=0.0, rnd=0.5, fold=0.0, fine=(7, 6)):
        """Large leaf of a vegetable: leaves the ground at the angle `rise`, bent by `curl` at its tip; `cup`: hollow across, `fold`: V along the rib, `ripple`: wavy edge."""
        nu, nv = (fine, (4, 2), (2, 2))[self.lod]
        o = unit((out[0], 0, out[2]))
        x = np.cross(UP, o)
        u, v = np.linspace(0, 1, nu + 1), np.linspace(-1, 1, nv + 1)
        angle = rise + curl * u
        step = np.diff(u, prepend=0)
        mean = np.concatenate([[rise], (angle[1:] + angle[:-1]) / 2])
        line = np.asarray(foot) + np.cumsum(long * step * np.cos(mean))[:, None] * o + np.cumsum(long * step * np.sin(mean))[:, None] * UP
        n = -np.sin(angle)[:, None] * o + np.cos(angle)[:, None] * UP
        U, V = np.meshgrid(u, v, indexing="ij")
        half = wide * 0.5
        high = half * (cup * V ** 2 + fold * np.abs(V)) + ripple * half * np.sin(U * 15 + rnd * 40 + V * 2) * V ** 2 * np.sin(np.pi * np.clip(U, 0, 1)) ** 0.5
        reach = half * V * (1 - 0.22 * cup * V ** 2) / np.sqrt(1 + fold ** 2)
        pts = line[:, None] + reach[..., None] * x + high[..., None] * n[:, None]
        pts[..., 1] = np.maximum(pts[..., 1], 0.006)
        uv = np.stack([0.5 + 0.5 * V, U], -1)
        self.add(pts.reshape(-1, 3), uv.reshape(-1, 2), self.grid(nu, nv), cell, 0, rnd, 0.0)

    def dome(self, at, n, r, high, cell, tint=1, rnd=0.5, sides=6):
        """The picture of a whole flower head on a low cap."""
        x, b, n = frame(n)
        a = np.linspace(0, 2 * np.pi, sides, endpoint=False) + rnd * 6
        q = np.concatenate([[[0, 0]], np.stack([np.cos(a), np.sin(a)], 1) * 1.05])
        pts = np.asarray(at) + r * (q[:, :1] * x + q[:, 1:] * b) + (high * (1 - np.minimum((q ** 2).sum(1), 1)))[:, None] * n
        tris = [(0, 1 + i, 1 + (i + 1) % sides) for i in range(sides)]
        self.add(pts, np.clip(q * 0.5 + 0.5, 0, 1), tris, cell, tint, rnd)

    def bud(self, at, n, r, long, tint=0, rnd=0.5, cell=STEM):
        """Closed bud or the green cup behind a flower."""
        if self.lod == 2 and not (tint and r < 0.007):
            return
        x, b, n = frame(n)
        s = 5 if self.lod == 0 else 3
        a = np.linspace(0, 2 * np.pi, s, endpoint=False)
        ring = np.cos(a)[:, None] * x + np.sin(a)[:, None] * b
        pts = np.concatenate([[np.asarray(at)], at + ring * r + n * long * 0.45, [at + n * long]])
        tris = [(0, 1 + (i + 1) % s, 1 + i) for i in range(s)] + [(1 + s, 1 + i, 1 + (i + 1) % s) for i in range(s)]
        uv = np.concatenate([[[0.5, 0]], np.stack([a / 6.283, np.full(s, 0.5)], 1), [[0.5, 1]]])
        self.add(pts, uv, tris, cell, tint, rnd, None, 0.06)

    # ------------------------------------------------------------ flower heads
    def umbel(self, at, n, r, open_=1.0, rnd=0.5):
        """Head of a zonal geranium: florets of five petals side by side on a ball, closed buds hanging under it."""
        rng, count = self.own(rnd), 26
        x, b, n = frame(n)
        jit = rng.random((count, 4))
        if self.lod == 2:
            if open_ > 0.35:
                self.dome(at - n * r * 0.25, n, r * 1.12, r * 1.15, UMBEL, 1, rnd)
            return
        for k in range(count):
            z = 1 - 1.45 * (k + 0.5) / count
            if k / count > open_:
                d = unit(z * n + np.sqrt(max(0, 1 - z * z)) * (np.cos(k * GOLDEN) * x + np.sin(k * GOLDEN) * b) - UP * 0.5)
                self.bud(at + d * r * 0.45, d, 0.0028, 0.011, 0, jit[k, 0])
                continue
            s = np.sqrt(max(0, 1 - z * z))
            d = unit(z * n + s * (np.cos(k * GOLDEN) * x + np.sin(k * GOLDEN) * b) + (jit[k, :3] - 0.5) * 0.28)
            foot = at + d * r * (0.66 + 0.34 * jit[k, 3])
            fx, fb, _ = frame(d)
            if self.lod == 0 and k % 2 == 0:
                self.stem([at, foot], 0.0008, 0.0008, 3, rnd)
            shade = np.clip(rnd + (jit[k, 0] - 0.5) * 0.35, 0, 1)
            for i in range(5):
                a = i * 1.2566 + jit[k, 1] * 6
                big = (0.90 if i in (0, 1) else 1.08) * (0.92 + 0.16 * jit[(k * 5 + i) % count, 2])
                self.petal(foot, np.cos(a) * fx + np.sin(a) * fb, d, 0.0172 * big, 0.0150 * big, 0.42 + 0.30 * jit[k, 2], -0.55, 0.22, shade, blunt=True)

    def daisy(self, at, n, r, petals, rows=1, disc=0.28, rnd=0.5, lift=0.12, curl=-0.35, cell=DAISY, wide=None):
        x, b, n = frame(n)
        jit = self.own(rnd).random((petals * rows, 2))
        if self.lod == 2:
            return self.dome(at, n, r, r * 0.25, cell, 1, rnd, 5)
        w = wide or 2 * np.pi * r * 0.72 / petals
        for j in range(rows):
            for i in range(petals):
                a = 2 * np.pi * (i + 0.5 * (j % 2)) / petals + (jit[j * petals + i, 0] - 0.5) * 0.14
                o = np.cos(a) * x + np.sin(a) * b
                long = r * (1 - 0.20 * j) * (0.92 + 0.14 * jit[j * petals + i, 1])
                self.petal(at + o * r * disc * 0.5 + n * r * 0.05 * j, o, n, long - r * disc * 0.5, w, lift + 0.26 * j + 0.15 * (jit[j * petals + i, 1] - 0.5), curl, 0.10, rnd, 0.32, 1)
        if disc:
            self.cap(at + n * r * 0.02, n, r * disc, r * disc * 0.55, rnd)
        self.bud(at - n * r * 0.42, n, r * 0.22, r * 0.5, 0, rnd)

    def cap(self, at, n, r, high, rnd):
        s = 8 if self.lod == 0 else 5
        x, b, n = frame(n)
        a = np.linspace(0, 2 * np.pi, s, endpoint=False)
        ring = np.stack([np.cos(a), np.sin(a)], 1)
        q = np.concatenate([[[0, 0]], ring * 0.7, ring])
        h = np.concatenate([[high], np.full(s, high * 0.75), np.zeros(s)])
        pts = at + r * (q[:, :1] * x + q[:, 1:] * b) + h[:, None] * n
        tris = [(0, 1 + i, 1 + (i + 1) % s) for i in range(s)]
        for i in range(s):
            j = (i + 1) % s
            tris += [(1 + i, 1 + s + i, 1 + s + j), (1 + i, 1 + s + j, 1 + j)]
        self.add(pts, q * 0.45 + 0.5, tris, DISC, 0, rnd, None, 0.05)

    def full(self, at, n, r, count, rnd=0.5, ball=0.55, slim=0.36, curl=0.55):
        """Double flower: petals along the golden spiral, flat outside, upright and shorter towards the heart."""
        x, b, n = frame(n)
        jit = self.own(rnd).random((count, 3))
        if self.lod == 2:
            return self.dome(at - n * r * 0.05, n, r, r * ball, FULL_HEAD, 1, rnd)
        step = 1 if self.lod == 0 else 2
        for i in range(0, count, step):
            t = i / (count - 1)  # 0: outer petal
            a = i * GOLDEN + (jit[i, 0] - 0.5) * 0.2
            o = np.cos(a) * x + np.sin(a) * b
            lift = -0.30 + 1.70 * t ** 1.15 + (jit[i, 1] - 0.5) * 0.18
            long = r * (1 - 0.58 * t ** 1.3) * (0.94 + 0.12 * jit[i, 2])
            foot = at + o * r * 0.10 * (1 - t) + n * r * ball * 0.42 * t
            self.petal(foot, o, n, long, r * slim * (1 - 0.35 * t) * (1.7 if step == 2 else 1), lift, curl * (0.4 + 0.6 * t), 0.42, np.clip(rnd + 0.10 * (0.5 - t), 0, 1), 0.30, 2 if r > 0.035 else 1)
        self.bud(at - n * r * 0.40, n, r * 0.24, r * 0.5, 0, rnd)


def curve(a, b, sag, n=7):
    """From a to b, leaving a upwards when sag > 0."""
    t = np.linspace(0, 1, n)[:, None]
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t + UP * sag * np.sin(np.pi * t)


def thin(plant, k, every):
    """At the far level one leaf in `every` is kept, larger."""
    return plant.lod == 2 and k % every


# ---------------------------------------------------------------- plants
def geranium(p, umbels=8, hang=0.0, leaves=72, flower=True, cell=GERANIUM):
    """Zonal geranium 26 to 34 cm above its pot; `hang`: how far its front falls over the edge of the box."""
    rng = p.rng
    for k in range(leaves):
        t, a, j = (k + 0.5) / leaves, k * GOLDEN, rng.random(6)
        r = 0.155 * np.sqrt(t) * (0.9 + 0.25 * j[0])
        at = np.array([np.cos(a) * r, 0.055 + 0.155 * np.sqrt(1 - t * 0.92) * (0.72 + 0.4 * j[1]), np.sin(a) * r])
        n = unit((at[0] * 3.4, 0.62, at[2] * 3.4) + (j[2:5] - 0.5) * 0.8)
        if hang and k % 3 == 0:
            f = j[1]
            at = np.array([(j[0] - 0.5) * 0.28, 0.10 - hang * f, 0.10 + 0.07 * np.sin(f * 2.6) + 0.02 * j[2]])
            n = unit((at[0] * 2, 0.45, 1.0) + (j[2:5] - 0.5) * 0.7)
        size = (0.050 + 0.036 * j[5]) * (1.15 - 0.25 * t)
        foot = np.array([at[0] * 0.25, 0.0, at[2] * 0.25])
        if thin(p, k, 2):
            continue
        if p.lod == 0:
            p.stem(curve(foot, at, 0.015, 4), 0.0016, 0.0012, 3, j[0])
        p.round_leaf(at, n, unit((at[0], 0.15, at[2]) + (j[2:5] - 0.5) * 0.3), size * (1.35 if p.lod == 2 else 1), PLAIN if cell == PLAIN or k % 5 == 4 else cell, rnd=j[1])
    for k in range(umbels if flower else 0):
        a, j = k * GOLDEN + 0.7, rng.random(5)
        r = 0.045 + 0.125 * np.sqrt((k + 0.4) / umbels)
        at = np.array([np.cos(a) * r, 0.255 + 0.085 * j[0] - 0.30 * r * j[1], np.sin(a) * r])
        if hang and k % 3 == 1:
            at = np.array([(j[0] - 0.5) * 0.26, 0.13 - 0.8 * hang * j[1], 0.20 + 0.04 * j[2]])
        foot = np.array([at[0] * 0.35, 0.07, min(at[2], 0.08) * 0.35])
        p.stem(curve(foot, at, 0.02), 0.0021, 0.0017, 5, j[0])
        p.umbel(at, unit((at[0] * 2.2, 1.0, at[2] * 2.2)), 0.034 + 0.008 * j[3], (1.0, 1.0, 0.85, 1.0, 0.4, 1.0, 0.7, 1.0, 0.2)[k % 9], j[4])


def chrysanthemum(p, heads=132, daisy=False):
    """Pot chrysanthemum of All Saints' Day: a cushion of flowers 44 cm across, leaves showing at its foot."""
    rng = p.rng
    R, H = 0.215, 0.25
    for k in range(110):
        a, j = k * GOLDEN, rng.random(5)
        t = 0.12 + 0.88 * (k / 110) ** 0.7
        th = t * 1.62
        at = np.array([np.cos(a) * np.sin(th) * R * 0.86, 0.075 + H * np.cos(th) * 0.86, np.sin(a) * np.sin(th) * R * 0.86])
        if thin(p, k, 2):
            continue
        out = unit((np.cos(a), 0.25 - 0.4 * t, np.sin(a)))
        p.leaf(at - out * 0.02, unit(out + (j[:3] - 0.5) * 0.6), unit((np.cos(a) * 0.7, 0.8, np.sin(a) * 0.7)), 0.052 * (0.8 + 0.5 * j[3]) * (1.4 if p.lod == 2 else 1), MUM_LEAF, 1.0, 0.25, 0.5, j[4], (0.18, 0.82))
    for k in range(heads):
        t, j = (k + 0.5) / heads, rng.random(5)
        th = np.arccos(1 - 0.98 * t)
        a = k * GOLDEN
        d = np.array([np.cos(a) * np.sin(th), np.cos(th), np.sin(a) * np.sin(th)])
        at = np.array([d[0] * R, 0.085 + H * d[1], d[2] * R]) + d * 0.022 * (j[0] - 0.5)
        n = unit(d + UP * 0.35 + (j[1:4] - 0.5) * 0.4)
        r = 0.0255 + 0.0055 * j[4]
        if thin(p, k, 2):
            continue
        r *= 1.28 if p.lod == 2 else 1
        if j[0] < 0.10:
            p.bud(at, n, 0.006, 0.014, 1, 0.5, PETAL)
        elif daisy:
            p.daisy(at, n, r, 15 if p.lod == 0 else 9, 1, 0.30, j[3], wide=0.0098 if p.lod == 0 else 0.0150)
        else:
            p.full(at, n, r, 30 if p.lod == 0 else 22, j[3], 0.62, 0.50, 0.5)


def bush(p, height, radius, count, cell, size, stems, wide=1.0, span=(0, 1), fold=0.2, low=0.12, droop=0.7, thick=0.0065):
    """Leafy bush on several stems; leaves in tiers, larger at the foot. Returns the tops of the stems."""
    rng, tops = p.rng, []
    for k in range(stems):
        a, j = k * GOLDEN + 0.4, rng.random(3)
        r = radius * np.sqrt((k + 0.4) / stems)
        top = np.array([np.cos(a) * r, height * (0.80 + 0.24 * j[0]) * (1 - 0.16 * (r / radius) ** 2), np.sin(a) * r])
        line = curve(top * (0.22, 0, 0.22), top, 0.0, 7) + np.stack([0.02 * np.sin(np.linspace(0, 3, 7) + j[1] * 6), np.zeros(7), 0.02 * np.cos(np.linspace(0, 3, 7) + j[2] * 6)], 1)
        p.stem(line, thick, thick * 0.43, 5, j[0])
        tops.append(line)
    for k in range(count):
        j = rng.random(6)
        line = tops[k % stems]
        t = low + (0.99 - low) * ((k // stems + j[0]) / np.ceil(count / stems)) ** 0.85
        at = np.array([np.interp(t, np.linspace(0, 1, 7), line[:, c]) for c in range(3)])
        a = k * GOLDEN * 1.7 + j[1]
        out = unit((np.cos(a) + at[0] / radius * 0.7, 0.35 * (t - 0.2), np.sin(a) + at[2] / radius * 0.7))
        if thin(p, k, 3):
            continue
        p.leaf(at, out, unit(UP + out * 0.3 + (j[2:5] - 0.5) * 0.7), size * (1.25 - 0.55 * t) * (0.8 + 0.4 * j[5]) * (1.6 if p.lod == 2 else 1), cell, wide, fold, droop, j[5], span)
    return tops


def dahlia(p, heads=17, height=1.02, size=0.050, petals=74, leaves=190, rise=0.0):
    tops = bush(p, height * 0.86, 0.34, leaves, DAHLIA, 0.21, 12, 1.0)
    rng = p.rng
    for k in range(heads):
        j, line = rng.random(8), tops[k % len(tops)]
        foot = line[-1 if k < len(tops) else (5, 4, 3)[k % 3]]
        side = unit((np.cos(k * 1.9), 0, np.sin(k * 1.9)))
        at = foot + UP * (0.045 + rise + 0.10 * j[0]) + side * (0.04 + 0.05 * j[1]) + np.array([foot[0], 0, foot[2]]) * 0.22
        n = unit(UP * (0.35 + 0.5 * j[2]) + side * 0.6 + np.array([foot[0], 0, foot[2]]) * 1.6)
        p.stem(curve(foot, at - n * 0.02, 0.02), 0.0030, 0.0024, 5, j[3])
        if k % 5 == 4:
            p.bud(at, n, 0.013, 0.026, 1 if k % 2 else 0, 0.5, PETAL if k % 2 else STEM)
        else:
            p.full(at, n, size * (1 + 0.28 * j[4]), petals, j[5], 0.62, 0.34, 0.5)


def zinnia(p, heads=21):
    tops = bush(p, 0.86, 0.29, 190, ZINNIA, 0.112, 14, 1.0, (0.18, 0.82), 0.3, 0.12, 0.6)
    rng = p.rng
    for k in range(heads):
        j, line = rng.random(8), tops[k % len(tops)]
        foot = line[-1 if k < len(tops) else 4]
        side = unit((np.cos(k * 2.1), 0, np.sin(k * 2.1)))
        at = foot + UP * (0.035 + 0.075 * j[0]) + side * 0.06 * j[1]
        n = unit(UP + side * 0.5 * j[2] + np.array([foot[0], 0, foot[2]]) * 0.8)
        p.stem(curve(foot, at - n * 0.012, 0.01, 4), 0.0026, 0.0024, 5, j[3])
        p.daisy(at, n, 0.029 + 0.009 * j[4], 15, 3 if p.lod == 0 else 2, 0.26, j[5], 0.05, -0.25, HALF_HEAD, 0.0165)


def hollyhock(p, stems=3):
    """Hollyhock at the end of the season: tall bare stems, broad leaves below, cups open near the top."""
    rng = p.rng
    for s in range(stems):
        j = rng.random(6)
        a, high = s * GOLDEN + 0.5, 1.75 + 0.65 * j[0]
        foot = np.array([np.cos(a), 0, np.sin(a)]) * 0.13 * np.sqrt(s)
        t = np.linspace(0, 1, 13)
        line = foot + np.stack([np.cos(a) * 0.10 * t ** 2 + 0.012 * np.sin(t * 9 + s), high * t, np.sin(a) * 0.10 * t ** 2 + 0.012 * np.cos(t * 8 + s)], 1)
        p.stem(line, 0.0095, 0.0030, 6, j[1])
        on = lambda u: np.array([np.interp(u, t, line[:, c]) for c in range(3)])
        for k in range(26):
            q, u = rng.random(5), 0.02 + 0.80 * (k / 26) ** 1.25
            b = k * GOLDEN + s
            o = unit((np.cos(b), 0.35, np.sin(b)))
            size = 0.17 * (1 - 0.72 * u) * (0.75 + 0.5 * q[0])
            if thin(p, k, 2):
                continue
            at = on(u) + o * size * 0.55
            if p.lod < 2:
                p.stem(curve(on(u), at, 0.01, 4), 0.0022, 0.0016, 3, q[1])
            p.leaf(at, unit(o - UP * 0.5 * q[2]), unit(UP + o * 0.5), size, MALLOW if q[3] > 0.22 else DRY, 1.0, 0.15, 0.9, q[4])
        for k in range(24):
            q, u = rng.random(5), 0.52 + 0.46 * k / 24
            b = k * GOLDEN * 1.03 + s * 2
            o = unit((np.cos(b), 0.12, np.sin(b)))
            if k % 5 in (0, 2) and 3 < k < 20:
                mallow(p, on(u) + o * 0.028, unit(o + UP * 0.12), 0.040 + 0.008 * q[0], q[1])
            else:
                p.bud(on(u) + o * 0.004, unit(o + UP * 0.4), 0.009 * (1.25 - u * 0.6), 0.020, 0, q[1])


def mallow(p, at, n, r, rnd):
    """Flower of hollyhock: five broad petals that overlap into an open cup, a pale yellow column in it."""
    x, b, n = frame(n)
    if p.lod == 2:
        return p.dome(at + n * r * 0.4, n, r, -r * 0.35, HALF_HEAD, 1, rnd)
    for i in range(5):
        a = i * 1.2566 + rnd * 6
        p.petal(at, np.cos(a) * x + np.sin(a) * b, n, r * 1.08, r * 1.32, 0.62, -0.45, 0.12, np.clip(rnd + 0.06 * (i % 2), 0, 1), blunt=True)
    p.bud(at, n, r * 0.09, r * 0.50, 0, rnd, DISC)
    p.bud(at - n * 0.012, n, r * 0.22, 0.02, 0, rnd)


def aster(p, heads=130, height=1.15, small=0.0185, radius=0.30, leaf=0.085):
    """Tall aster: thin stems, narrow leaves, a cloud of small flowers over the upper third."""
    tops = bush(p, height * 0.80, radius * 0.85, 210, NARROW, leaf, 17, 1.0, (0.36, 0.64), 0.2, 0.05, 0.5, 0.0030)
    rng = p.rng
    for k in range(heads):
        j, line = rng.random(8), tops[k % len(tops)]
        foot = line[4 + k % 3]
        a = k * GOLDEN
        at = foot + np.array([np.cos(a), 0, np.sin(a)]) * (0.03 + 0.10 * j[0]) + UP * (0.05 + 0.22 * height * j[1])
        n = unit(UP * 0.8 + np.array([np.cos(a), 0, np.sin(a)]) * 0.7 * j[2] + (j[3:6] - 0.5) * 0.5)
        if p.lod < 2 or k % 4 == 0:
            p.stem(curve(foot, at, 0.01, 4), 0.0011, 0.0008, 3, j[6])
        if thin(p, k, 2):
            continue
        p.daisy(at, n, small * (0.85 + 0.3 * j[7]) * (1.35 if p.lod == 2 else 1), 14 if p.lod == 0 else 8, 1, 0.26, j[6], 0.15, -0.2, wide=small * (0.34 if p.lod == 0 else 0.55))


def heather(p, sprigs=150):
    """Cushion of heather in flower, 46 cm across and 26 cm high."""
    rng = p.rng
    for k in range(sprigs):
        t, a, j = (k + 0.5) / sprigs, k * GOLDEN, rng.random(5)
        r = 0.17 * np.sqrt(t)
        lean = 0.95 * (r / 0.17) ** 1.3
        d = unit((np.cos(a) * np.sin(lean), np.cos(lean), np.sin(a) * np.sin(lean)) + (j[:3] - 0.5) * 0.3)
        foot = np.array([np.cos(a) * r, 0.005, np.sin(a) * r])
        long = 0.155 + 0.075 * j[3]
        if thin(p, k, 3):
            continue
        for turn in ((0, 1) if p.lod == 0 else (0,)):
            x, b, _ = frame(d, (np.cos(a + turn * 1.57 + j[4]), 0.1, np.sin(a + turn * 1.57 + j[4])))
            half = long * (0.30 if p.lod < 2 else 0.55)
            nu = 2 if p.lod < 2 else 1
            u = np.linspace(0, 1, nu + 1)
            pts, uv = [], []
            for i in range(nu + 1):
                for v in (-1, 1):
                    pts.append(foot + d * long * u[i] * (1.05 if p.lod == 2 else 1) + x * half * v - UP * 0.012 * u[i] ** 2)
                    uv.append((0.5 + 0.5 * v, u[i]))
            tris = [t_ for i in range(nu) for t_ in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]
            p.add(pts, uv, tris, HEATHER, 1, j[4])


def blades(p, count=46, high=0.72, dry=0.25):
    """Clump of iris or crocosmia in October: arching blades, yellow-green, some already straw-coloured."""
    rng = p.rng
    for k in range(count):
        j, a = rng.random(6), k * GOLDEN
        foot = np.array([np.cos(a), 0, np.sin(a)]) * 0.10 * np.sqrt(k / count)
        o, long = np.array([np.cos(a + j[0]), 0, np.sin(a + j[0])]), high * (0.65 + 0.45 * j[1])
        if thin(p, k, 2):
            continue
        n = (7, 3, 2)[p.lod]
        t = np.linspace(0, 1, n + 1)
        lean = 0.10 + 0.75 * j[2] * (k / count) ** 0.5
        line = foot + long * (np.sin(lean * t * 1.6)[:, None] * o * t[:, None] * 0.8 + (t - 0.42 * lean * t ** 2.6)[:, None] * UP)
        side = np.cross(UP, o) * (0.0085 if p.lod < 2 else 0.014)
        w = np.minimum(1, (1 - t) * 3.2 + 0.05)[:, None]
        pts = np.stack([line - side * w, line + side * w], 1).reshape(-1, 3)
        uv = np.stack([np.tile([0.18, 0.82], n + 1) if j[3] > dry else np.tile([0.4, 0.6], n + 1), np.repeat(0.25 + 0.5 * t, 2)], 1)
        tris = [t_ for i in range(n) for t_ in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]
        p.add(pts, uv, tris, STEM if j[3] > dry else DRY, 0, j[4])


def dry(p, stems=16, high=0.34):
    """What is left of a summer plant in its pot: bare stalks, curled brown leaves, a few green ones at the foot."""
    rng = p.rng
    for k in range(stems):
        j, a = rng.random(5), k * GOLDEN
        r = 0.16 * np.sqrt((k + 0.3) / stems)
        top = np.array([np.cos(a) * r, high * (0.55 + 0.5 * j[0]), np.sin(a) * r])
        line = curve(top * (0.3, 0, 0.3), top, 0.02, 7)
        p.stem(line, 0.0022, 0.0012, 4, j[1])
        for i in range(7):
            q, b = rng.random(5), i * GOLDEN + k
            at = line[1 + i % 6]
            o = unit((np.cos(b), 0.3 * q[0] - 0.4, np.sin(b)))
            if thin(p, i, 2):
                continue
            p.leaf(at, o, unit(UP + o * 0.4 + (q[1:4] - 0.5)), 0.055 * (0.7 + 0.6 * q[4]) * (1.4 if p.lod == 2 else 1), ZINNIA if i == 0 else DRY, 1.0, 0.5, 1.4, q[0], (0.24, 0.76))



def rose(p, heads=2):
    """End of a branch of garden rose, 45 cm: leaves of five leaflets, two flowers and a bud."""
    rng = p.rng
    line = curve((0, 0, 0), (0.10, 0.36, 0.05), 0.03, 7)
    p.stem(line, 0.0040, 0.0022, 5)
    for k in range(9):
        j, a = rng.random(5), k * GOLDEN
        out = unit((np.cos(a), 0.35, np.sin(a)))
        p.leaf(line[k * 6 // 9], out, unit(UP + out * 0.2 + (j[:3] - 0.5) * 0.5), 0.125 * (0.8 + 0.4 * j[3]), DAHLIA, 1.0, 0.2, 0.6, j[4])
    for k in range(heads + 1):
        j, a = rng.random(5), k * 2.2 + 0.4
        at = line[-1] + np.array([np.cos(a) * 0.055, 0.05 + 0.05 * j[0], np.sin(a) * 0.055])
        n = unit((np.cos(a) * 0.7, 0.8, np.sin(a) * 0.7))
        p.stem(curve(line[-1], at - n * 0.012, 0.01, 4), 0.0022, 0.0018, 4, j[1])
        if k == heads:
            p.bud(at, n, 0.009, 0.024, 1, 0.5, PETAL)
        else:
            p.full(at, n, 0.036 + 0.008 * j[2], 34, j[3], 0.95, 0.72, 0.9)


def lavender(p, stems=600, tufts=92, shoots=420, over=(0.09, 0.31), radius=0.33, high=0.30, open_=0.55, droop=1.5, slim=False, fall=0.0, fine=1.0):
    """Lavender on the photographs of the steps of the Villard: a cushion of narrow silver leaves, uneven, and hundreds of thin stems that leave it in
    tufts from all over its surface, each one with its own length and its own bend, down to a few that lie over the others. The spikes make a soft
    violet cloud around the cushion. `over`: how far they stand out of the leaves; `open_`: how far they spread; `droop`: how much they give way;
    `slim`: lavandin, long and upright, slender spikes nearly over; `fall`: planted on top of a wall, everything leans towards +z and hangs over it,
    nothing goes back through z = -0.2; without stems: a cushion cut back after the flowers."""
    rng = p.rng
    lobe = rng.random(6) * 6.28

    def card(foot, tip, way, half, cell, across, tint, rnd, turns=2, bend=0.0, down=(0.0, 1.0), sway=0.0):
        """Picture along foot-tip on `turns` crossed strips; the first one faces `way`. `across`, `down`: part of the cell."""
        d, l, nu = unit(tip - foot), np.linalg.norm(tip - foot), 2 if p.lod == 0 and bend else 1
        for turn in range(turns):
            x, _, _ = frame(way if turn == 0 else np.cross(d, way), d)
            u = np.linspace(0, 1, nu + 1)
            line = foot + d * (l * u)[:, None] - UP * (bend * u ** 2)[:, None]
            uv = np.concatenate([np.stack([np.full(nu + 1, e), down[0] + (down[1] - down[0]) * u], 1) for e in across])
            p.add(np.concatenate([line - x * half, line + x * half]), uv, [t for i in range(nu) for t in ((i, nu + 1 + i, nu + 2 + i), (i, nu + 2 + i, i + 1))], cell, tint, rnd, sway)

    def heading(a, lean):
        """Direction out of the cushion; on a wall, the back is folded up and the front goes down."""
        d = np.array([np.cos(a) * np.sin(lean), np.cos(lean), np.sin(a) * np.sin(lean)])
        if fall:
            d[2] = d[2] * 0.62 + 0.42 if d[2] > -0.3 else d[2] * 0.22 + 0.29
            d[1] -= fall * max(0.0, d[2])
            d[0] *= 0.92
        return unit(d)

    def crust(a, lean):
        """Surface of the cushion that way: no two plants are round."""
        d = heading(a, lean)
        bump = 1 + 0.10 * np.sin(3 * a + lobe[0]) * np.sin(lean) + 0.09 * np.sin(5 * a + lobe[1] + 2.4 * lean) + 0.07 * np.sin(4 * lean + 2 * a + lobe[2])
        return d * np.array([radius, high, radius]) * bump, d

    for k in range(shoots):
        j, a, t = rng.random(9), k * GOLDEN, (k + 0.5) / shoots
        q = rng.random((12, 5))
        at, d = crust(a, 1.72 * np.sqrt(t))
        if fall and k % 4 == 0:  # heart of the plant, seen from above
            at = at * (0.35, 0.75, 0.40)
        grow = unit(d + UP * 0.45 + (j[:3] - 0.5) * 0.75)
        if thin(p, k, 2):
            continue
        # Three layers: the inner ones, seen between the others, close the cushion.
        l = fine * (0.095 + 0.045 * j[3]) * (1.45 if p.lod == 2 else 1)
        tip = at * (1.04, 0.90, 0.74)[k % 3] * (0.94 + 0.12 * j[4])
        foot = tip - grow * l
        if not fall:
            foot[1], tip[1] = max(foot[1], 0.004), max(tip[1], 0.012)
        if p.lod or k % 3 == 2:
            card(foot, tip + grow * l * 0.15, unit(np.cross(grow, unit(j[:3] - 0.5))), l * 0.27, SHOOT, (0.02, 0.73) if j[5] < 0.5 else (0.73, 0.02), 0, j[6], 1 if p.lod == 2 else 2, 0.0)
            continue
        # Seen from close by, every leaf.
        x, b, _ = frame(grow, unit(j[:3] - 0.5))
        for i in range(12):
            u, w, z = 0.14 + 0.83 * i / 11, i * 1.62 + j[7] * 6, q[i]
            out = np.cos(w) * x + np.sin(w) * b
            f = unit(out * (0.78 - 0.50 * u) * (0.7 + 0.6 * z[0]) + grow * 0.9 + (z[1:4] - 0.5) * 0.35)
            c = 0.745 + 0.062 * min(3, int(4 * np.clip(0.15 + 0.6 * u + 0.35 * (z[4] - 0.5), 0, 0.99)))
            root = foot + (tip - foot) * u
            card(root, root + f * fine * (0.030 + 0.020 * z[0]) * (1 - 0.25 * u), unit(np.cross(f, np.cross(grow, out)) + (z[1:4] - 0.5) * 0.6), fine * 0.0024, SHOOT, (c, c + 0.055), 0, j[6], 1)

    spike = 0.080 if slim else 0.062
    for k in range(stems):
        n, j = k % tufts, rng.random(14)
        a, t = n * GOLDEN + 0.7, (n + 0.5) / tufts
        at, d = crust(a + (j[0] - 0.5) * 0.30, 1.42 * np.sqrt(t) + (j[1] - 0.5) * 0.24)
        flop = j[2] < 0.035  # a few have been laid down by the rain
        # Over a wall they rise first, then come down in an arc: from the front, flowers everywhere and no green heart.
        rise = 0.62 if not fall else 0.70 - 0.9 * max(0.0, 0.5 - j[6]) * fall
        head = unit(d * open_ + UP * rise + (j[3:6] - 0.5) * (0.60 if not flop else 1.0))
        long = (over[0] + (over[1] - over[0]) * j[6] + 0.10) * (0.90 if flop else 1)
        # From inside the leaves; the further it leans, the more its own weight bends it.
        line, way, m = [at * 0.80 - head * 0.03], head, 9
        give, twist = droop * (0.35 + 1.1 * j[7]) * (2.4 if flop else 1), (j[8:11] - 0.5) * 2.6
        for i in range(m):
            s = (i + 0.5) / m
            flat = np.hypot(way[0], way[2])
            way = unit(way - UP * give * flat * s * 1.7 / m + twist * (0.5 - s) / m)
            line.append(line[-1] + way * long / m)
        line = np.array(line)
        if fall:
            line[:, 2] = np.maximum(line[:, 2], -0.19 + 0.02 * j[11])
        else:
            line[:, 1] = np.maximum(line[:, 1], 0.03 + 0.05 * j[11])
        rnd, face = j[12], unit(np.cross(way, unit(j[8:11] - 0.5)))
        l = spike * (0.72 + 0.50 * j[13])
        # The spike goes on along the bend of its stem.
        tip, up = line[-1], unit(line[-1] - line[-2])
        move = 0.55 + 0.45 * j[11]
        if p.lod == 2:
            if k % 6 == 0:  # a spray stands for its neighbours
                mid = line[5]
                card(line[1], tip + up * 0.02, face, 0.25 * np.linalg.norm(tip - line[1]) * (1.0 if slim else 1.25), SPRAY, (0.5, 1.0) if slim else (0.0, 0.5), 1, rnd, 1)
            continue
        path = line[[0, 2, 4, 6, 8, 9]] if p.lod == 0 else line[[0, 3, 6, 8, 9]]
        path[-1] = tip - up * l * (0.10 if p.lod == 0 else 0.9)
        if p.lod == 0:
            ring = np.linspace(0, 2 * np.pi, 4)[:3]
            x, b, _ = frame(head, (0.3, 0.1, 1))
            c = len(path)
            pts = np.concatenate([path + (np.cos(w) * x + np.sin(w) * b) * np.linspace(0.00105, 0.00075, c)[:, None] for w in ring])
            tris = [q for r in range(3) for i in range(c - 1) for q in ((r * c + i, (r + 1) % 3 * c + i, (r + 1) % 3 * c + i + 1), (r * c + i, (r + 1) % 3 * c + i + 1, r * c + i + 1))]
        else:
            c, x = len(path), unit(np.cross(head, face)) * 0.0012
            pts, tris = np.concatenate([path - x, path + x]), [q for i in range(c - 1) for q in ((i, c + i, c + 1 + i), (i, c + 1 + i, i + 1))]
        first = p.count
        p.add(pts, np.stack([np.full(len(pts), 0.05 + 0.9 * rnd), np.full(len(pts), 0.975)], 1), tris, FLOWERS, 0, rnd)
        p.extra[-1][:, 2] = move * np.tile(np.linspace(0, 1, c) ** 1.2, len(pts) // c)
        q = int(j[3] * 2) + (2 if slim else 0)
        half = l * (0.112 if slim else 0.150)
        card(tip - up * l, tip + up * 0.004, face, half, SPIKES, (q / 4, (q + 1) / 4) if j[4] < 0.5 else ((q + 1) / 4, q / 4), 1, rnd, 2, 0.0, (0.0, 0.89), move)
        if p.lod == 1:
            continue
        # From close by, tufts of flowers stand out all around the spike, closer and smaller towards the tip.
        own, (x, b, _), rings = p.own(rnd).random((40, 3)), frame(up, face), 5 if slim else 4
        for r in range(rings):
            u = (r / (rings - 1)) ** 0.80
            big, spot = (0.0100 if slim else 0.0138) * (1 - 0.30 * u ** 3) * (0.8 if r == 0 else 1), tip - up * l * (1 - u) * 0.95
            for i in range(3):
                z = own[(r * 3 + i) % 40]
                w = (i + 0.5 * (r % 2)) * 2.094 + z[0] * 1.0
                out = np.cos(w) * x + np.sin(w) * b
                f = unit(out * (0.85 - 0.45 * u ** 4) + up * (0.62 + 0.5 * u ** 3) + (z - 0.5) * 0.35)
                c = int(z[1] * 4)
                row = 0.5 if slim and z[2] < 0.85 or z[2] < 0.30 else 0.0
                card(spot + out * 0.0006, spot + f * big * (0.80 + 0.35 * z[2]), unit(np.cross(f, np.cross(up, out)) + out * 0.2), big * 0.30, FLOWERS, (c / 4, (c + 1) / 4), 1, np.clip(rnd + (z[0] - 0.5) * 0.3, 0, 1), 1, 0.0, (row, row + 0.48), move)


def oleander(p, boughs=40):
    """Oleander grown in a pot, 1.5 m high: bare arching boughs, long leaves three by three, loose heads of pinwheel flowers at their ends."""
    rng = p.rng
    for k in range(boughs):
        j, a, t = rng.random(8), k * GOLDEN, (k + 0.5) / boughs
        lean, o = 0.78 * np.sqrt(t), np.array([np.cos(a), 0, np.sin(a)])
        d = unit(o * np.sin(lean) + UP * np.cos(lean) + (j[:3] - 0.5) * 0.30)
        long = (1.05 + 0.42 * j[3]) * (1 - 0.22 * t)
        line = curve(o * 0.05 * np.sqrt(t), o * 0.05 * np.sqrt(t) + d * long - UP * 0.10 * t, 0.10 * np.sin(lean), 9)
        p.stem(line, 0.0075, 0.0030, 5, j[4])
        rings = 11
        for r in range(rings):
            u = 0.30 + 0.68 * r / (rings - 1)
            at, way = line[int(u * 8)] + (line[min(8, int(u * 8) + 1)] - line[int(u * 8)]) * (u * 8 % 1), unit(line[min(8, int(u * 8) + 1)] - line[max(0, int(u * 8) - 1)])
            x, b, _ = frame(way)
            q = rng.random((3, 4))
            for i in range(3):
                if thin(p, r * 3 + i, 2):
                    continue
                w = i * 2.094 + r * 1.05 + q[i, 0] * 0.5
                out = np.cos(w) * x + np.sin(w) * b
                p.leaf(at, unit(out * (1.0 - 0.45 * u) + way * (0.75 + 0.5 * u)), unit(out * 0.5 + UP * 0.4 - way * 0.2 + (q[i, :3] - 0.5) * 0.9), (0.145 + 0.045 * q[i, 1]) * (1 - 0.15 * (u > 0.9)) * (1.2 if p.lod == 2 else 1), NARROW, 0.62 if p.lod < 2 else 0.85, 0.35, 0.35 + 0.5 * q[i, 2], q[i, 3], (0.12, 0.88))
        if j[5] < 0.12:
            continue
        tip, way = line[-1], unit(line[-1] - line[-2])
        x, b, _ = frame(way)
        own = p.own(j[6]).random((12, 4))
        if p.lod == 2:
            p.dome(tip + way * 0.04, way, 0.082, 0.055, UMBEL, 1, j[6], 6)
            continue
        for i in range(12):
            z = own[i]
            f = unit(way * (0.75 + 0.5 * z[0]) + (np.cos(i * GOLDEN) * x + np.sin(i * GOLDEN) * b) * 0.95 + (z[1:] - 0.5) * 0.4)
            foot = tip + f * (0.045 + 0.065 * z[1])
            if p.lod == 0:
                p.stem([tip, foot], 0.0014, 0.0011, 3, j[7])
            if i > 9:
                p.bud(foot, f, 0.0045, 0.030, 1, 0.1, PETAL)
                continue
            fx, fb, _ = frame(f)
            for m in range(5):
                w = m * 1.2566 + z[2] * 6
                # Each petal is turned a little on itself, as the sails of a mill.
                n = unit(f + (np.cos(w + 1.57) * fx + np.sin(w + 1.57) * fb) * 0.35)
                p.petal(foot + f * 0.002, np.cos(w) * fx + np.sin(w) * fb, n, 0.030, 0.021, 0.22 + 0.25 * z[3], -0.30, 0.15, np.clip(j[6] + (z[0] - 0.5) * 0.4, 0, 1), blunt=True)


def cotoneaster(p, twigs=52, high=0.55, brown=0.0):
    """Bush of a wall: arching twigs with small leaves, the front ones over the edge towards +z, red berries. `brown`: share of russet leaves."""
    rng = p.rng
    for k in range(twigs):
        j, a = rng.random(6), k * GOLDEN
        o = unit((np.cos(a), 0, np.sin(a)))
        long, t = 0.30 + 0.26 * j[0], np.linspace(0, 1, 7)
        over = max(0.0, o[2])
        rise = (high * (1 - 0.75 * k / twigs) + 0.12 * j[1]) * np.sin(t * 1.9)
        line = o * long * t[:, None] + UP * (rise - (0.10 + 0.30 * over * (k / twigs)) * t ** 2.2)[:, None]
        p.stem(line, 0.0028, 0.0010, 4, j[2])
        for i in range(10):
            q = rng.random(7)
            at = line[min(6, 1 + i * 6 // 10)]
            side = unit(np.cross(UP, o) * (1 if i % 2 else -1) + o * 0.7 + (q[:3] - 0.5) * 0.7)
            if thin(p, i, 2):
                continue
            russet = q[6] < brown
            p.leaf(at, side, unit(UP + (q[2:5] - 0.5) * 0.9 + o * 0.4), (0.055 if russet else 0.105) * (0.8 + 0.5 * q[5]) * (1.35 if p.lod == 2 else 1), DRY if russet else DAHLIA, 0.9, 0.2, 0.7, q[0])
            if i % 4 == 0:
                p.bud(at + side * 0.02 + UP * 0.01, side, 0.0045, 0.009, 1, 0.5, PETAL)


def greens(p, leaves=26):
    """Low dense greens sown for the winter, 35 cm: broad soft leaves in tufts."""
    rng = p.rng
    for k in range(leaves):
        j, a = rng.random(6), k * GOLDEN
        out = unit((np.cos(a), 0.9 - 0.9 * k / leaves + 0.3 * j[0], np.sin(a)))
        foot = np.array([np.cos(a * 1.7), 0, np.sin(a * 1.7)]) * 0.13 * np.sqrt(j[1])
        if thin(p, k, 2):
            continue
        p.stem(curve(foot, foot + out * 0.12, 0.01, 4), 0.0022, 0.0016, 3, j[2])
        p.leaf(foot + out * 0.11, out, unit(UP + out * 0.2 + (j[3:6] - 0.5) * 0.5), 0.17 * (0.7 + 0.5 * j[2]) * (1.35 if p.lod == 2 else 1), MUM_LEAF if k % 3 else ZINNIA, 1.0, 0.2, 0.9, j[3], (0.12, 0.88))


def way(a):
    return np.array([np.cos(a), 0.0, np.sin(a)])


def cabbage(p, open_=11, heart=9, size=1.0):
    """Cabbage 50 cm across in October: spread outer leaves, the next ones cupped round a closed heart."""
    rng = p.rng
    for k in range(open_ + heart):
        j, a = rng.random(5), k * GOLDEN
        t = k / (open_ + heart - 1)
        if k < open_:
            s = k / open_
            p.blade(way(a) * 0.025 + UP * (0.02 + 0.05 * s), way(a), size * (0.27 - 0.05 * s) * (0.88 + 0.24 * j[0]), size * (0.27 - 0.03 * s) * (0.9 + 0.2 * j[1]), CABBAGE, 0.50 + 0.54 * s, -0.75 + 0.95 * s, 0.34 + 0.35 * s, 0.16, j[2])
        else:
            # Tight ball: each leaf goes up one side and over the top.
            s = (k - open_) / heart
            p.blade(way(a) * (0.075 - 0.018 * s) * size + UP * 0.055, way(a), size * 0.21, size * 0.20, CABBAGE, 1.35, 1.75, 0.75, 0.03, j[2], 0.0, (7, 4))


def leek(p, leaves=9):
    """Leek: white shaft, straps in a fan on either side, the outer ones bent over."""
    rng = p.rng
    lean = way(1.1) * 0.012
    p.stem(np.array([[0, -0.02, 0], lean * 0.5 + UP * 0.07, lean + UP * 0.15]), 0.016, 0.018, 7, 0.5)
    for k in range(leaves):
        j = rng.random(5)
        t = k / (leaves - 1)  # 0: outermost
        a = (0.0 if k % 2 else np.pi) + (j[0] - 0.5) * 0.7
        p.blade(lean * (0.4 + 0.6 * t) + UP * (0.07 + 0.09 * t) + way(a) * 0.012, way(a), (0.40 + 0.14 * np.sin(np.pi * (0.25 + 0.6 * t))) * (0.85 + 0.3 * j[1]), 0.052 - 0.014 * t, LEEK, 1.12 + 0.36 * t, -(1.75 - 1.45 * t) * (0.7 + 0.6 * j[2]), 0.0, 0.0, j[3], 0.75 - 0.3 * t, (8, 2))


def beet(p, leaves=15):
    """Beetroot: red stalks, upright leaves with crimson veins, a few lying on the ground."""
    rng = p.rng
    for k in range(leaves):
        j, a = rng.random(6), k * GOLDEN
        t = k / (leaves - 1)
        rise = 0.60 + 0.75 * t
        p.blade(way(a) * 0.012 + UP * 0.015, way(a), 0.30 * (0.75 + 0.35 * j[1]) * (1 - 0.15 * t), 0.155 * (0.8 + 0.4 * j[2]), BEET, rise, -0.9 + 0.35 * t, 0.12, 0.30, j[3], 0.25)


def lettuce(p, leaves=24, size=1.0):
    """Winter lettuce or lamb's lettuce: frilled rosette 24 cm across."""
    rng = p.rng
    for k in range(leaves):
        j, a = rng.random(5), k * GOLDEN
        t = k / (leaves - 1)
        p.blade(way(a) * 0.008 + UP * (0.008 + 0.02 * t), way(a), size * 0.135 * (1 - 0.45 * t) * (0.85 + 0.3 * j[0]), size * 0.125 * (1 - 0.35 * t), LETTUCE, 0.25 + 1.0 * t, -0.35 + 0.5 * t, 0.45, 0.30, j[1], 0.0, (5, 4))


MODELS = [
    ("geranium", 11, geranium, {}), ("geranium", 12, geranium, dict(umbels=6, leaves=54)), ("geranium", 13, geranium, dict(umbels=10, leaves=80)),
    ("trailing", 14, geranium, dict(umbels=9, hang=0.24, leaves=74)), ("trailing", 15, geranium, dict(umbels=8, hang=0.18, leaves=70, cell=PLAIN)),
    ("green", 16, geranium, dict(leaves=70, flower=False, cell=PLAIN)),
    ("mum", 21, chrysanthemum, {}), ("mum", 22, chrysanthemum, dict(heads=130, daisy=True)),
    ("dahlia", 31, dahlia, {}), ("dahlia", 32, dahlia, dict(heads=19, height=1.12)),
    ("dahlias", 33, dahlia, dict(heads=44, height=0.92, size=0.041, petals=40, leaves=210, rise=0.07)),
    ("zinnia", 41, zinnia, {}), ("zinnia", 42, zinnia, dict(heads=24)),
    ("hollyhock", 51, hollyhock, {}), ("hollyhock", 52, hollyhock, dict(stems=2)),
    ("aster", 61, aster, {}), ("daisies", 62, aster, dict(heads=80, height=0.40, small=0.019, radius=0.22, leaf=0.060)),
    ("heather", 71, heather, {}), ("blades", 81, blades, {}), ("dry", 91, dry, {}),
    ("rose", 101, rose, {}), ("lavender", 111, lavender, {}), ("lavender", 117, lavender, dict(stems=560, tufts=78, radius=0.31, high=0.33, open_=0.48, over=(0.11, 0.35))),
    ("lavenderfall", 118, lavender, dict(fall=0.55, stems=640, radius=0.34, high=0.28, open_=0.62, droop=3.4, over=(0.08, 0.40))), ("lavenderfall", 119, lavender, dict(fall=0.75, stems=630, tufts=74, radius=0.33, high=0.26, open_=0.66, droop=3.9, over=(0.08, 0.44))),
    ("lavandin", 112, lavender, dict(stems=460, tufts=64, over=(0.32, 0.52), radius=0.28, high=0.29, open_=0.42, droop=0.9, slim=True)), ("lavenderball", 113, lavender, dict(stems=0, shoots=620, radius=0.33, high=0.31, fine=0.72)),
    ("oleander", 116, oleander, {}), ("cotoneaster", 121, cotoneaster, {}), ("russet", 122, cotoneaster, dict(high=0.62, brown=0.6)), ("greens", 131, greens, {}),
    ("cabbage", 141, cabbage, {}), ("cabbage", 142, cabbage, dict(open_=9, heart=7, size=0.86)), ("leek", 151, leek, {}), ("leek", 152, leek, dict(leaves=7)),
    ("beet", 161, beet, {}), ("lettuce", 171, lettuce, {}), ("lettuce", 172, lettuce, dict(leaves=17, size=0.8)),
]


def build(k, lod):
    """Arrays of model k at a level: position, normal, uv, extra (tint, rnd, sway), index."""
    name, seed, make, args = MODELS[k]
    p = Plant(seed, lod)
    make(p, **args)
    pos, uv, tri, extra = np.concatenate(p.p), np.concatenate(p.uv), np.concatenate(p.t), np.concatenate(p.extra)
    a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]
    face = np.cross(b - a, c - a)
    keep = np.linalg.norm(face, axis=1) > 1e-11
    tri, face = tri[keep], face[keep]
    n = np.zeros_like(pos)
    for i in range(3):
        np.add.at(n, tri[:, i], face)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    n[np.linalg.norm(n, axis=1) < 0.5] = UP
    extra[:, 2] = np.clip(extra[:, 2] / max(pos[:, 1].max(), 0.3), 0, 1)
    return dict(name=name, position=pos, normal=n, uv=uv, extra=extra, index=tri)


if __name__ == "__main__":
    for k, m in enumerate(MODELS):
        levels = [build(k, lod) for lod in range(3)]
        print(k, m[0], *[f"{len(v['index'])} tris {len(v['position'])} v" for v in levels], "top %.2f reach %.2f" % (levels[0]["position"][:, 1].max(), np.hypot(*levels[0]["position"][:, [0, 2]].T).max()), sep="  ")
