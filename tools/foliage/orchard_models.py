"""Old fruit trees at the end of October: two sweet cherries, nearly bare, and two apple trees that keep their small green leaves (OA9K5Q) (numpy, scipy).

Each tree is grown year after year, in metres, from its trunk and the limbs its first pruning left:
 - the shoots of a year lengthen towards the light, less and less as the tree ages;
 - cherry (Prunus avium): strong acrotony, the two to four buds under the end of a year's growth make the long
   shoots, so its limbs are built in tiers; the others stay short spurs for years;
 - apple (Malus domestica): the end of the shoots dies or flowers, a side bud takes over: crooked limbs, crowded
   spurs, upright water shoots on the back of the lowered limbs;
 - what stays in the shade dies and falls; the wood thickens after the pipe model, and bends under its load.
References: Palubicki et al. 2009 (light, shedding), Lauri & Claverie 2008 (cherry), and the drone photos DJI_0134 and
DJI_0050 of the cherry trees below the Maison du Villard: dark trunk, limbs silver on their upper side, red-brown shoots,
narrow folded leaves that hang from the ends.

tree(name) returns the tree normalised as in tree_models.py: base at the origin, y up, height 1.
"""
from functools import lru_cache

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, uniform_filter

UP = np.array([0.0, 1.0, 0.0])
CELL = 0.16  # voxels of light, metres

VARIETIES = dict(
    # The wide one of the meadow: six limbs from the same height, almost level at the end.
    cherry_a=dict(kind="cherry", seed=7, height=6.4, crown=8.7, fork=1.25, limbs=6, pitch=(12, 40), shade=0.37, years=20, reach=0.70, fade=13, lean=0.06,
                  acrotony=(2, 4), angle=(38, 62), abort=0.10, up=0.036, wander=0.085, spur=0.62, water=0.02, sag=13, tip=0.0021, pipe=2.12, leaves=7000, trunk=0.165),
    # The one by the terrace: taller for its width, limbs in two tiers round a leader.
    cherry_b=dict(kind="cherry", seed=3, height=6.2, crown=6.9, fork=1.15, limbs=8, pitch=(18, 60), shade=0.31, years=18, reach=0.60, fade=12, lean=-0.05, leader=True,
                  acrotony=(2, 4), angle=(36, 58), abort=0.10, up=0.055, wander=0.075, spur=0.60, water=0.02, sag=9, tip=0.0021, pipe=2.12, leaves=4800, trunk=0.135),
    # The same tree before its leaves fall, tall and round: the golden one on the wall before the town hall (LqfyHs, n21lfl).
    cherry_gold=dict(kind="goldcherry", seed=11, height=9.4, crown=9.2, fork=1.05, limbs=12, pitch=(14, 64), shade=0.27, years=22, reach=0.72, fade=14, lean=0.03, leader=True, stem=2.6, clear=0.12,
                     acrotony=(2, 4), angle=(32, 56), abort=0.10, up=0.060, wander=0.075, spur=0.62, water=0.02, sag=11, tip=0.0024, pipe=2.12, leaves=30000, trunk=0.215),
    # Old standard apple tree, a spreading umbrella of crooked limbs.
    apple_a=dict(kind="apple", seed=2, height=5.6, crown=6.9, fork=1.45, limbs=5, pitch=(14, 42), shade=0.36, years=21, reach=0.50, fade=15, lean=0.10,
                 acrotony=(2, 3), angle=(42, 78), abort=0.36, up=0.035, wander=0.095, spur=0.80, water=0.10, sag=18, tip=0.0018, pipe=2.10, leaves=10500, trunk=0.170),
    # Younger, rounder, with its water shoots.
    apple_b=dict(kind="apple", seed=8, height=5.4, crown=5.2, fork=1.10, limbs=6, pitch=(26, 60), shade=0.29, years=18, reach=0.46, fade=14, lean=-0.07,
                 acrotony=(2, 3), angle=(38, 70), abort=0.30, up=0.07, wander=0.090, spur=0.76, water=0.16, sag=9, tip=0.0018, pipe=2.10, leaves=8600, trunk=0.125),
)


def norm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def across(d):
    """Two unit vectors square to `d`."""
    a = np.array([1.0, 0, 0]) if abs(d[1]) > 0.9 else UP
    u = norm(np.cross(a, d))
    return u, np.cross(d, u)


class Growth:
    def __init__(self, v):
        self.v, self.rng = v, np.random.default_rng(v["seed"])
        self.P, self.parent, self.born, self.axis, self.first = [], [], [], [], []
        self.axes = []  # dict(nodes, order, vigour, spur, dead, turn)
        half = v["crown"] / 2 + 1.2
        self.box = np.array([-half, -0.4, -half])
        self.n = np.ceil(np.array([2 * half, v["height"] + 1.6, 2 * half]) / CELL).astype(int)
        self.phase = self.rng.uniform(0, 2 * np.pi, 6)

    def node(self, p, parent, year, axis):
        self.P.append(p); self.parent.append(parent); self.born.append(year); self.axis.append(axis)
        self.axes[axis]["nodes"].append(len(self.P) - 1)
        return len(self.P) - 1

    def new_axis(self, at, order, vigour, d, spur=False, water=False):
        self.axes.append(dict(nodes=[at], order=order, vigour=vigour, d=norm(d), spur=spur, dead=False, water=water, turn=self.rng.uniform(0, 6.28), dark=0, last=0))
        return len(self.axes) - 1

    def outline(self, p):
        """Place in the crown: 0 on the trunk, 1 on its outline, which is a low uneven dome."""
        v = self.v
        a = np.arctan2(p[2], p[0])
        lump = 1 + 0.10 * np.sin(2 * a + self.phase[0]) + 0.07 * np.sin(3 * a + self.phase[1] + p[1]) + 0.05 * np.sin(5 * a + self.phase[2] - p[1] * 2)
        mid = v["height"] * v.get("mid", 0.40 if v["crown"] > v["height"] else 0.46)
        y = (p[1] - mid) / (v["height"] - mid if p[1] > mid else mid * 0.80)
        r = np.hypot(p[0], p[2]) / (v["crown"] / 2 * lump)
        return (r ** 2.3 + abs(y) ** 2.3) ** (1 / 2.3)

    def light(self, year):
        """Share of the sky left to each voxel by the leaves above it, and the direction where it grows."""
        lit = np.zeros(self.n)
        P, born = np.array(self.P), np.array(self.born)
        leafy = P[born >= year - 2]
        ij = np.clip(((leafy - self.box) / CELL).astype(int), 0, self.n - 1)
        np.add.at(lit, tuple(ij.T), 1.0)
        shade = np.zeros(self.n)
        layer = lit
        for q in range(9):
            shade += np.roll(uniform_filter(layer, (2 * q + 1, 1, 2 * q + 1), mode="constant"), -q, axis=1) * 0.80 ** q
        self.open = np.exp(-shade * self.v["shade"])
        smooth = gaussian_filter(self.open, 1.6)
        self.grad = np.gradient(smooth)

    def at(self, field, p):
        i, j, k = np.clip(((p - self.box) / CELL).astype(int), 0, self.n - 1)
        return field[i, j, k]

    def lengthen(self, k, year, length):
        """One year of growth of the axis `k`: internodes of 3 to 5 cm, each a little off the last one."""
        v, rng, ax = self.v, self.rng, self.axes[k]
        step = 0.042 if not ax["spur"] else 0.012
        count = max(1, int(round(length / step)))
        d, p, last = ax["d"], np.array(self.P[ax["nodes"][-1]]), ax["nodes"][-1]
        drift = rng.normal(size=3) * v["wander"] * 0.5
        made = []
        for i in range(count):
            g = np.array([self.at(c, p) for c in self.grad])
            up = v["up"] * (2.6 if ax["water"] else 1.0) * (0.35 if ax["order"] <= 1 and year < 8 else 1.0)
            d = norm(d + g * 0.35 + UP * up * (1.15 - d[1]) + drift + rng.normal(size=3) * v["wander"] * 0.55)
            p = p + d * step
            if p[1] < 0.55:  # grass, mower, sheep
                d = norm(d + UP * 0.5)
                p = p + UP * 0.02
            last = self.node(p.copy(), last, year, k)
            made.append(last)
        ax["d"], ax["last"], ax["made"] = d, year, made
        return made

    def side(self, k, d, angle):
        ax = self.axes[k]
        ax["turn"] += 2.39996 + self.rng.normal() * 0.25
        u, w = across(d)
        o = u * np.cos(ax["turn"]) + w * np.sin(ax["turn"])
        # Shoots seldom start straight down.
        o = norm(o + UP * (0.45 if o[1] < 0 else 0.1))
        return norm(d * np.cos(angle) + o * np.sin(angle))

    def grow(self):
        v, rng = self.v, self.rng
        self.axes.append(dict(nodes=[], order=0, vigour=1.0, d=UP, spur=False, dead=True, water=False, turn=0.0, dark=0, last=0))
        # Trunk, then the limbs kept by the first pruning.
        az = rng.uniform(0, 2 * np.pi)
        lean = np.array([np.cos(az), 0, np.sin(az)]) * v["lean"]
        stem = v.get("stem", 1.6)
        top = v["fork"] + (0.55 if not v.get("leader") else stem)
        ys = np.arange(0, top, 0.05)
        last = -1
        sway = rng.uniform(0, 6.28, 2)
        for y in ys:
            last = self.node(lean * y + np.array([np.sin(y * 2.1 + sway[0]), 0, np.sin(y * 1.7 + sway[1])]) * v.get("sway", 0.060) * y + UP * y, last, 0, 0)
        for i in range(v["limbs"]):
            t = i / max(1, v["limbs"] - 1)
            y = v["fork"] + (0.42 * ((i * 0.618) % 1) if not v.get("leader") else stem * 0.9 * t)
            at = int(np.argmin(abs(ys - y)))
            a = az + i * (2.39996 if v.get("leader") else 2 * np.pi / v["limbs"]) + rng.normal() * 0.22
            pitch = np.radians(rng.uniform(*v["pitch"]) + (10 * t if v.get("leader") else 0))
            self.new_axis(at, 1, rng.uniform(0.86, 1.08), np.array([np.cos(a) * np.cos(pitch), np.sin(pitch), np.sin(a) * np.cos(pitch)]))
        self.new_axis(len(ys) - 1, 1, 1.0 if v.get("leader") else 0.75, norm(UP + rng.normal(size=3) * 0.25))
        for year in range(1, v["years"] + 1):
            self.light(year)
            base = v["reach"] * np.exp(-((year - 1) / v["fade"]) ** 1.4)
            for k in range(1, len(self.axes)):
                ax = self.axes[k]
                if ax["dead"]:
                    continue
                tip = np.array(self.P[ax["nodes"][-1]])
                lit = self.at(self.open, tip + ax["d"] * 0.1)
                if ax["spur"]:
                    # A spur adds a centimetre a year, a few wake up into shoots when the sun reaches them.
                    if lit < 0.10 or len(ax["nodes"]) > 9:
                        ax["dead"] = True
                        continue
                    if lit > 0.55 and rng.random() < 0.025:
                        ax["spur"], ax["vigour"] = False, 0.55
                    else:
                        if rng.random() < 0.55:
                            ax["d"] = norm(ax["d"] + rng.normal(size=3) * 0.55 + UP * 0.15)
                            self.lengthen(k, year, 0.012)
                        continue
                if lit < 0.16:
                    ax["dark"] += 1
                    if ax["dark"] > 1:
                        ax["dead"] = True
                    continue
                out = self.outline(tip)
                room = np.clip((1.06 - out) / 0.22, 0.0, 1)
                length = base * ax["vigour"] * (0.35 + 0.65 * lit) * room * rng.uniform(0.72, 1.2)
                if ax["water"]:
                    length = max(length, 0.30 * rng.uniform(0.6, 1.2) * room)
                length = max(length, rng.uniform(0.02, 0.11))
                before = ax.get("made")
                made = self.lengthen(k, year, length)
                if before:
                    self.branch(k, before, year)
                if rng.random() < v["abort"] * (1 if ax["order"] > 0 else 0) and len(made) > 2:
                    # The end flowers or freezes: a side bud takes over, the limb turns there.
                    turn = self.side(k, ax["d"], np.radians(rng.uniform(20, 42)))
                    ax["dead"] = True
                    self.new_axis(made[-1], ax["order"], ax["vigour"] * rng.uniform(0.88, 1.0), turn)
                    self.axes[-1]["heir"] = k
        return self

    def branch(self, k, made, year):
        """Side shoots of last year's growth `made`: long ones under its end, spurs below."""
        v, rng, ax = self.v, self.rng, self.axes[k]
        count = min(len(made), rng.integers(v["acrotony"][0], v["acrotony"][1] + 1))
        if len(made) < 4:
            count = int(rng.random() < 0.4)
        if ax["order"] >= 4:
            count = min(count, 1)
        P = self.P
        along = lambda i: norm(np.array(P[made[i]]) - np.array(P[made[max(0, i - 1)]])) if i else ax["d"]
        for j in range(count):
            i = max(0, len(made) - 1 - int(j * rng.uniform(1.0, 2.2)) - rng.integers(0, 2))
            lit = self.at(self.open, np.array(P[made[i]]))
            if lit < 0.22:
                continue
            a = np.radians(rng.uniform(*v["angle"]))
            self.new_axis(made[i], ax["order"] + 1, ax["vigour"] * rng.uniform(0.62, 0.86) * (1 - 0.10 * j), self.side(k, along(i), a))
            self.lengthen(len(self.axes) - 1, year, max(0.05, v["reach"] * 0.55 * np.exp(-year / v["fade"]) * self.axes[-1]["vigour"] * lit * rng.uniform(0.5, 1.1)))
        for i in range(len(made) - count):
            if rng.random() < v["spur"]:
                self.new_axis(made[i], ax["order"] + 1, 0.3, self.side(k, along(i), np.radians(rng.uniform(55, 85))), spur=True)
                self.lengthen(len(self.axes) - 1, year, 0.024)
        if rng.random() < v["water"] and ax["order"] <= 2 and len(made) > 5:
            i = rng.integers(0, len(made))
            self.new_axis(made[i], ax["order"] + 1, 0.8, norm(UP + rng.normal(size=3) * 0.22), water=True)
            self.lengthen(len(self.axes) - 1, year, rng.uniform(0.25, 0.6))


def settle(P, parent, r, order, sag):
    """Bends the wood under its own weight, from the trunk outwards."""
    n = len(P)
    seg = np.zeros(n)
    seg[1:] = np.linalg.norm(P[1:] - P[parent[1:]], axis=1)
    mass = r ** 2 * seg + 2.2e-7  # and its leaves, its fruit in summer
    moment = mass[:, None] * P
    total = mass.copy()
    for i in range(n - 1, 0, -1):
        total[parent[i]] += total[i]
        moment[parent[i]] += moment[i]
    centre = moment / total[:, None]
    arm = centre - P
    flat = np.hypot(arm[:, 0], arm[:, 2])
    bend = np.where(order > 0, total * flat / np.maximum(r, 0.002) ** 3.55 * seg, 0)
    # The stiffness of the wood is set by the result: the shoots at the ends have turned down by `sag` degrees.
    turned = bend.copy()
    for i in range(1, n):
        turned[i] += turned[parent[i]]
    bend *= np.radians(sag) / np.percentile(turned, 80)
    Q = P.copy()
    R = np.zeros((n, 3, 3))
    R[0] = np.eye(3)
    for i in range(1, n):
        p = parent[i]
        turn = R[p]
        if bend[i] > 1e-6 and flat[i] > 1e-4:
            x, z = -arm[i, 2] / flat[i], arm[i, 0] / flat[i]  # turns the arm towards the ground
            c, s = np.cos(-bend[i]), np.sin(-bend[i])
            K = np.array([[0, -z, 0], [z, 0, -x], [0, x, 0]])
            turn = (np.eye(3) + s * K + (1 - c) * K @ K) @ turn
        R[i] = turn
        Q[i] = Q[p] + turn @ (P[i] - P[p])
    return Q


def varieties():
    import wild_models as wm
    return {**VARIETIES, **wm.VARIETIES}


@lru_cache(maxsize=None)
def tree(name):
    import wild_models as wm
    v = varieties()[name]
    if v["kind"] == "willow" or v.get("form"):
        return dict((getattr(wm, v["form"]) if v.get("form") else wm.willow)(v), name=name)
    fruit = v["kind"] in ("cherry", "goldcherry", "apple")
    g = (wm.Pine if v["kind"] == "pine" else Growth)(v).grow()
    rng = np.random.default_rng(v["seed"] + 1000)
    P, parent, born = np.array(g.P), np.array(g.parent), np.array(g.born)
    axis = np.array(g.axis)
    order = np.array([a["order"] for a in g.axes])
    spur = np.array([a["spur"] or (a["dead"] and len(a["nodes"]) < 11 and a["vigour"] < 0.31) for a in g.axes])
    # Dead shoots fall with what they carried: two thirds of them, bottom of the crown first.
    n = len(P)
    kids = [[] for _ in range(n)]
    for i in range(1, n):
        kids[parent[i]].append(i)
    alive = np.zeros(n, bool)
    young = born >= v["years"] - 1
    for i in range(n - 1, -1, -1):
        alive[i] = young[i] or spur[axis[i]] or any(alive[j] for j in kids[i])
    fallen = {k: rng.random() < 0.80 for k in range(len(g.axes))}
    keep = np.zeros(n, bool)
    keep[0] = True
    for i in range(1, n):
        keep[i] = keep[parent[i]] and (axis[i] == 0 or alive[i] or not fallen[axis[i]])
    # No spurs on the old wood of the trunk and of the foot of the limbs.
    ids = np.cumsum(keep) - 1
    P, born, axis = P[keep], born[keep], axis[keep]
    parent = np.where(parent[keep] < 0, -1, ids[np.maximum(parent[keep], 0)])
    n = len(P)
    # Pipe model.
    area = np.zeros(n)
    count = np.zeros(n, int)
    np.add.at(count, parent[1:], 1)
    q = v["pipe"]
    for i in range(n - 1, 0, -1):
        if not count[i]:
            area[i] = (v["tip"] * (0.8 if spur[axis[i]] else 1.0)) ** q * (0.35 if spur[axis[i]] else 1)
        area[parent[i]] += area[i] + (v["years"] - born[i]) * (v["tip"] * 0.16) ** q
    r = area ** (1 / q)
    breast = r[np.flatnonzero(axis == 0)[12]]  # trunk, 60 cm above the ground
    r *= (v["trunk"] / breast) ** np.clip(np.log(r / v["tip"]) / np.log(breast / v["tip"]), 0, 1)
    r[spur[axis]] = np.maximum(r[spur[axis]], 0.0031)
    # The trunk tapers up to the crotch and swells there.
    t = np.clip(P[:, 1] / v.get("fork", 1.0), 0, 1.4)
    if fruit:
        r[axis == 0] *= (1.16 - 0.30 * np.sin(np.pi * np.clip(t, 0, 1) * 0.62) + 0.16 * np.exp(-((t - 1.05) / 0.22) ** 2))[axis == 0]
    P = settle(P, parent, r, order[axis], v["sag"])
    # Mower and sheep: nothing hangs in the grass.
    ok = np.ones(n, bool)
    floor = v.get("clear", 0.21) * np.percentile(P[:, 1], 99.95)
    reach = np.hypot(P[:, 0], P[:, 2])
    for i in range(1, n):
        ok[i] = ok[parent[i]] and (axis[i] == 0 or P[i, 1] > floor + 0.04 * reach[i])
    ids = np.cumsum(ok) - 1
    P, r, born, axis, parent = P[ok], r[ok], born[ok], axis[ok], np.where(parent[ok] < 0, -1, ids[np.maximum(parent[ok], 0)])
    n = len(P)
    # To scale: the crown takes the height and the width of its variety.
    low, high = P[:, 1].min(), np.percentile(P[:, 1], 99.95)
    scale = v["height"] / high
    P, r = P * scale, r * scale
    lines = polylines(P, parent, axis, r, born, order, spur, v)
    leaves = (foliage if fruit else wm.needles if v["kind"] == "pine" else wm.sprays)(lines, v, rng)
    return dict(v, name=name, P=P, r=r, lines=lines, leaves=leaves, width=float(2 * np.percentile(np.hypot(P[:, 0], P[:, 2]), 99.0) / v["height"]), nodes=n)


def polylines(P, parent, axis, r, born, order, spur, v):
    """Continuous limbs: at each fork the thickest child goes on, whatever axis it belongs to."""
    n = len(P)
    kids = [[] for _ in range(n)]
    for i in range(1, n):
        kids[parent[i]].append(i)
    lines, stack = [], [(0, -1, 0)]
    while stack:
        i, root, depth = stack.pop()
        run = [i]
        while kids[run[-1]]:
            c = sorted(kids[run[-1]], key=lambda j: -r[j])
            for j in c[1:]:
                stack.append((j, run[-1], depth + 1))
            run.append(c[0])
        idx = np.array(([root] if root >= 0 else []) + run)
        p, rad = P[idx].copy(), r[idx].copy()
        if root >= 0:
            rad[0] = rad[1]
        # The internodes zigzag less than their buds: smooth, more where the wood is thick.
        for _ in range(3):
            w = np.clip(rad[1:-1] / 0.02, 0.25, 1)[:, None] * 0.5
            p[1:-1] += w * ((p[:-2] + p[2:]) / 2 - p[1:-1])
            rad[1:-1] += 0.5 * ((rad[:-2] + rad[2:]) / 2 - rad[1:-1])
        lines.append(dict(p=p, r=rad, age=v["years"] - born[idx], spur=bool(spur[axis[i]]) and len(idx) < 12, depth=depth, root=root, own=0 if root < 0 else 1, parent_r=r[root] if root >= 0 else 0))
    return lines


def foliage(lines, v, rng):
    """The leaves left: at the end of the shoots and in tufts on the spurs, more in some boughs than in others."""
    cherry, full = v["kind"] != "apple", v["kind"] == "goldcherry"
    seat, along, weight = [], [], []
    wave = rng.normal(size=(5, 3)) * 1.15
    phase = rng.uniform(0, 6.28, 5)
    for l in lines:
        p, age = l["p"], l["age"]
        if l["spur"]:
            seat += [p[-1]] * 3
            along += [norm(p[-1] - p[0])] * 3
            weight += [2.6 if full else 0.8] * 3
            continue
        m = np.flatnonzero(age[1:] <= 1) + 1
        for i in m:
            seat.append(p[i]); along.append(norm(p[i] - p[i - 1]))
            weight.append(0.5 + 2.2 * (i / (len(p) - 1)) ** 6)
    seat, along, weight = np.array(seat), np.array(along), np.array(weight)
    bough = np.cos(seat @ wave.T + phase).sum(1) / 2.2
    weight *= np.exp((0.35 if full else 1.25 if cherry else 0.7) * bough) * np.where(seat[:, 1] < v["height"] * 0.80, 1, 0.9 if full else 0.55 if cherry else 1.2)
    pick = rng.choice(len(seat), v["leaves"], p=weight / weight.sum())
    m = len(pick)
    size = (0.140 if full else 0.112 if cherry else 0.062) * rng.uniform(0.72, 1.22, m)
    d = along[pick]
    out = norm(d * 0.6 + rng.normal(size=(m, 3)) * 0.65 + UP * 0.10)
    stalk = (0.026 if cherry else 0.020) * rng.uniform(0.7, 1.3, m)
    foot = seat[pick] + out * stalk[:, None] - UP * (stalk * 0.35)[:, None]
    # Dry blades hang from their stalk; the greener ones still hold themselves out.
    hang = rng.beta(2.2, 1.3, m)[:, None]
    way = norm(out * (1 - hang) + np.array([0, -1.0, 0]) * hang * 1.15 + rng.normal(size=(m, 3)) * 0.16)
    face = norm(np.cross(way, rng.normal(size=(m, 3))))
    face *= np.where(face[:, 1:2] < 0, -1, 1)
    return dict(seat=seat[pick], foot=foot, way=way, face=face, size=size, fold=rng.uniform(0.35, 1.30, m) * (1 if cherry else 0.75), curl=rng.normal(0.45, 0.65, m), cell=rng.integers(8, size=m), tone=rng.random(m), slim=0.52 if cherry else 0.66)


# ---------------------------------------------------------------- meshes
class Out:
    def __init__(self):
        self.a, self.k = [[] for _ in range(6)], 0

    def add(self, V, N, UV, C, R, F):
        for l, x in zip(self.a, (V, N, UV, C, R, np.asarray(F) + self.k)):
            l.append(x)
        self.k += len(V)

    def done(self):
        p, n, uv, c, r, f = (np.concatenate(x) for x in self.a)
        return dict(p=p, n=norm(n), uv=uv, c=c, r=r, f=f)


def thin(p, r, tol, ring, floor):
    """Indices kept so that the line stays within tol x radius (Douglas-Peucker), and thick wood has a ring every `ring` radii."""
    keep = np.zeros(len(p), bool)
    keep[[0, -1]] = True
    stack = [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        q = p[a + 1:b] - p[a]
        d = p[b] - p[a]
        l = np.linalg.norm(d)
        off = np.linalg.norm(q - np.outer(q @ d / max(l * l, 1e-12), d), axis=1) if l > 1e-6 else np.linalg.norm(q, axis=1)
        # A taper is a shape too.
        s = np.linspace(0, 1, b - a + 1)[1:-1]
        off = np.maximum(off, 0.8 * abs(r[a + 1:b] - (r[a] + (r[b] - r[a]) * s)))
        e = off / (tol * np.maximum(r[a + 1:b], floor))
        i = int(e.argmax())
        if e[i] > 1:
            keep[a + 1 + i] = True
            stack += [(a, a + 1 + i), (a + 1 + i, b)]
    if r.max() > 0.018:
        far = 0.0
        for i in range(1, len(p) - 1):
            far += np.linalg.norm(p[i] - p[i - 1])
            if keep[i]:
                far = 0.0
            elif r[i] > 0.015 and far > ring * r[i]:
                keep[i], far = True, 0.0
    return np.flatnonzero(keep)


BARK_TILE = (0.36, 0.72)  # metres of bark covered by the texture, around and along
UV_SCALE = 16.0  # the coordinates are stored in 0..1


def value_noise(seed, n=24):
    g = np.random.default_rng(seed).normal(size=(n, n, n))
    return lambda q: map_coordinates(g, (q % n).T, order=1, mode="grid-wrap")


FOLK = value_noise(99)


def tube(out, l, sides, tol, ring, lumps, rng, buried=0.30):
    p, r = l["p"], l["r"]
    if len(p) < 2:
        return
    if l["root"] < 0:
        # The trunk goes on under the grass, which is never level (hardly on the pictures: they show in front of the ground).
        p = np.concatenate([p[:1] - UP * buried, p]); r = np.concatenate([r[:1], r])
        l = dict(l, age=np.concatenate([l["age"][:1], l["age"]]), vis=np.concatenate([l["vis"][:1], l["vis"]]))
    i = thin(p, r, tol, ring, 0.0025 if tol < 0.2 else (0.040 if l["spur"] else 0.018) if tol < 1 else 0.016)
    p, r, age = p[i], r[i].copy(), l["age"][i]
    root = l["root"] >= 0
    d = norm(np.gradient(p, axis=0)) if len(p) > 2 else norm(np.repeat((p[1:] - p[:1]), 2, 0))
    m = len(p)
    long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    if root:
        # Collar: the branch widens into the wood that carries it.
        r *= 1 + 0.55 * np.exp(-long / np.maximum(r[min(1, m - 1)] * 2.2, 1e-4)) * min(1, l["parent_r"] / max(r[0], 1e-6) - 0.2)
    k = sides(r.max())
    u = np.zeros((m, 3))
    u[0] = across(d[0])[0]
    for j in range(1, m):
        w = u[j - 1] - d[j] * (u[j - 1] @ d[j])
        u[j] = norm(w)
    w = np.cross(d, u)
    a = np.linspace(0, 2 * np.pi, k + 1)
    round_ = u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]
    rr = np.repeat(r[:, None], k + 1, 1)
    if lumps is not None and r.max() > 0.018:
        q = (p[:, None] + round_ * rr[..., None]).reshape(-1, 3)
        big = np.clip((rr - 0.012) / 0.05, 0, 1)
        rr = rr * (1 + big * (0.085 * lumps(q * 6.0) + 0.045 * lumps(q * 17.0 + 7)).reshape(m, k + 1))
        # Old trunks are fluted under their limbs, and twist a little.
        old = np.clip((rr - 0.055) / 0.06, 0, 1)
        turn = 0.9 * p[:, 1:2]
        rr = rr * (1 + old * (0.055 * np.cos(3 * a[None] + turn + 0.4) + 0.040 * np.cos(5 * a[None] - turn * 1.4 + 2.0) + (0.11 * lumps(q * 2.6 + 3)).reshape(m, k + 1)))
        rr[:, -1] = rr[:, 0]
    if not root:
        # Foot of the trunk: buttresses that run into the grass.
        y = p[:, 1:2]
        rr = rr * (1 + np.exp(-(y + 0.10) / 0.20) * (0.20 + 0.11 * np.cos(3 * a + 0.7)[None] + 0.07 * np.cos(4 * a + 2.1)[None] + 0.05 * np.cos(7 * a + 4.0)[None]))
    V = p[:, None] + round_ * rr[..., None]
    # Normals of the real surface.
    du = np.gradient(V, axis=1)
    du[:, 0] = du[:, -1] = V[:, 1] - V[:, -2]
    dv = np.gradient(V, axis=0)
    N = np.cross(du, dv)
    N = norm(N)
    N *= np.sign((N * round_).sum(-1, keepdims=True) + 1e-9)
    around = max(1, round(2 * np.pi * r.max() / BARK_TILE[0])) if r.max() > 0.035 else np.clip(2 * np.pi * r.max() / BARK_TILE[0], 0.08, 1)
    U = np.broadcast_to(a / (2 * np.pi) * around, (m, k + 1)) + (rng.integers(0, 8) / 8 if around < 1 else 0)
    S = np.broadcast_to((long / BARK_TILE[1] + rng.random())[:, None], (m, k + 1))
    vis = l["vis"][i]
    young = np.clip(1 - (r - 0.0022) / 0.0032, 0, 1) * np.clip(1.35 - age / 4.0, 0, 1)
    if l["spur"]:
        young = young * 0.35
    sway = np.clip(1 - r / 0.016, 0, 1) * 0.55 + 0.0
    C = np.stack([np.repeat(vis, k + 1), np.repeat(sway, k + 1), 1 - 0.09 * np.repeat(young, k + 1)], 1)
    # Tone of the wood: dark trunk, limbs bleached and dusted with lichen on their upper side, dull shoots.
    light = np.clip((0.085 - r) / 0.045, 0, 1) * (0.62 + 0.38 * np.clip((r - 0.003) / 0.008, 0, 1))
    top = np.clip(N[..., 1] * 0.62 + 0.42, 0, 1)
    patch = np.clip(0.80 + 0.22 * FOLK(V.reshape(-1, 3) * 1.7), 0.35, 1.15).reshape(m, k + 1)
    Z = np.clip(light[:, None] * (0.22 + 0.78 * top) * patch, 0, 1)
    C = np.concatenate([C, Z.reshape(-1, 1)], 1)
    c = k + 1
    q = np.arange(k)
    nxt = q + 1
    if k <= 4:
        # The thinnest wood shows no seam: its rings close on their first point.
        c, nxt = k, (q + 1) % k
        V, N, S = V[:, :k], N[:, :k], S[:, :k]
        # There and back across the bark: the same picture on both sides of the last edge.
        U = np.broadcast_to(U[:, :1] + around * np.array([0, 0.33, 0.67] if k == 3 else [0, 0.25, 0.5, 0.25]), (m, k))
        C = C.reshape(m, k + 1, 4)[:, :k].reshape(-1, 4)
    F = np.stack([q, q + c, nxt + c, q, nxt + c, nxt], 1).reshape(-1, 3)
    F = (np.arange(m - 1)[:, None, None] * c + F[None]).reshape(-1, 3)
    out.add(V.reshape(-1, 3), N.reshape(-1, 3), np.stack([U, S], -1).reshape(-1, 2), C, np.repeat(r, c), F)
    # The bud that closes the shoot, or the cut of a dead stub.
    e = p[-1] + d[-1] * r[-1] * (3.2 if r[-1] < 0.006 else 0.4)
    j = out.k - c
    out.add(e[None], d[-1][None], np.array([[U[-1, 0], S[-1, 0]]]), C[-1:], r[-1:] * 0.6, np.zeros((0, 3), int))
    out.a[5].append(np.stack([j + q, np.full(k, out.k - 1), j + nxt], 1))


LEAF_ROWS = dict(hero=6, near=3, mid=2, cast=2)


def blades(out, L, lod, share=1.0, grow=1.0):
    """Leaves cut in the atlas (4 x 2 cells), folded along the midrib and curled; the stalk is part of the picture."""
    m = int(len(L["foot"]) * share)
    foot, way, face, size, fold, curl, cell = (L[k][:m] for k in ("foot", "way", "face", "size", "fold", "curl", "cell"))
    size = size * (1 + (grow - 1) * (L["fine"][:m] if "fine" in L else 1))
    rows = L.get("rows") or LEAF_ROWS[lod]
    t = np.linspace(0, 1, rows)
    side = np.cross(way, face)
    seat = L["seat"][:m]
    stalk = np.linalg.norm(foot - seat, axis=1)
    full = stalk + size  # the cell covers the stalk and the blade
    wide = size * L["slim"]
    # The midrib bends as it goes down the leaf.
    bend = curl[:, None] * t[None] ** 1.5 * 1.1
    along = way[:, None] * np.cos(bend)[..., None] - face[:, None] * np.sin(bend)[..., None]
    mid = np.concatenate([np.zeros((m, 1, 3)), np.cumsum((along[:, 1:] + along[:, :-1]) / 2, 1)], 1) / (rows - 1) * full[:, None, None] + seat[:, None]
    up = np.cross(side[:, None], along)
    up = norm(up) * np.sign((up * face[:, None]).sum(-1, keepdims=True) + 1e-9)
    level = L.get("level", lod == "cast")  # without a fold
    columns = (-1, 1) if level else (-1, 0, 1)
    V, UV, N = [], [], []
    for s in columns:
        f = fold[:, None] * (not level)
        V.append(mid + side[:, None] * (s * wide * 0.5 * np.cos(fold * abs(s)))[:, None, None] + up * (abs(s) * wide * 0.5 * np.sin(fold))[:, None, None] * (not level))
        n = norm(up - side[:, None] * (s * np.sin(f))[..., None])
        if L.get("round"):
            # A leafy crown takes the light as a whole, its sprays only ruffle it.
            n = norm(n * np.sign((n * L["out"][:m, None]).sum(-1, keepdims=True) + 1e-9) * (1 - L["round"]) + L["out"][:m, None] * L["round"])
        N.append(n)
        cu, cv = cell % 4, cell // 4
        UV.append(np.stack([np.broadcast_to(((cu + 0.5 + s * 0.47) / 4)[:, None], (m, rows)), (cv[:, None] + 0.02 + 0.96 * t[None]) / 2], -1))
    c = len(columns)
    V, N, UV = (np.stack(x, 2).reshape(m, rows * c, -1) for x in (V, N, UV))
    vis = L["vis"][:m]
    C = np.stack([np.repeat(vis, rows * c), np.tile(np.repeat(0.55 + 0.45 * t, c), m), np.repeat(0.02 + 0.5 * L["tone"][:m], rows * c), np.zeros(m * rows * c)], 1)
    F = [[i * c + j, (i + 1) * c + j, (i + 1) * c + j + 1, i * c + j, (i + 1) * c + j + 1, i * c + j + 1] for i in range(rows - 1) for j in range(c - 1)]
    F = (np.arange(m)[:, None, None] * rows * c + np.array(F).reshape(-1, 3)[None]).reshape(-1, 3)
    out.add(V.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2), C, np.full(m * rows * c, 0.02), F)


LODS = dict(
    # sides by radius, tolerance, thinnest wood, spurs kept, leaves kept, their growth
    hero=(lambda r: 26 if r > 0.05 else 14 if r > 0.02 else 8 if r > 0.007 else 5, 0.10, 0.0, 1.0, 1.0, 1.0),
    near=(lambda r: 14 if r > 0.05 else 9 if r > 0.02 else 6 if r > 0.009 else 4 if r > 0.0055 else 3, 0.50, 0.0, 1.0, 1.0, 1.0),
    mid=(lambda r: 9 if r > 0.05 else 6 if r > 0.02 else 4 if r > 0.009 else 3, 1.6, 0.0, 0.0, 0.60, 1.29),
    cast=(lambda r: 7 if r > 0.05 else 4 if r > 0.02 else 3, 2.6, 0.0, 0.0, 0.42, 1.50),
)


def mesh(name, lod):
    """The tree in its unit space (height 1), ready for the GPU or for Blender."""
    import tree_models as tm
    T = tree(name)
    h = T["height"]
    sides, tol, least, spurs, share, grow = LODS[lod]
    import wild_models as wm
    wild = wm.levels(T)
    if wild:
        least, share, grow = wild["least"][lod], wild["keep"][lod], wild["grow"][lod]
        if lod in wild.get("tol", {}):
            # Hundreds of straight boughs under their needles: three or four sides are enough.
            tol, many = wild["tol"][lod], sides
            sides = lambda r: many(r) if r > 0.05 else 4 if r > 0.018 else 3
    rng = np.random.default_rng(T["seed"] + 5)
    if "vis" not in T["leaves"]:
        # Share of the sky seen from the wood and the leaves, once for every level.
        points = np.concatenate([l["p"] for l in T["lines"]] + [T["leaves"]["foot"]]) / h
        fine = np.concatenate([l["r"] < 0.02 for l in T["lines"]] + [np.ones(len(T["leaves"]["foot"]), bool)])
        low = wild["low"] if wild and "low" in wild else 0.30
        vis = low + (1 - low) * tm.visibility(points, points[fine], extent=0.80, density=3.2)
        at = 0
        for l in T["lines"]:
            l["vis"] = vis[at:at + len(l["p"])]
            at += len(l["p"])
        T["leaves"]["vis"] = vis[at:]
    lumps = value_noise(T["seed"]) if lod != "cast" else None
    out = Out()
    for l in T["lines"]:
        if not spurs and (l["spur"] or len(l["p"]) < 5) or least and l["root"] >= 0 and np.percentile(l["r"], 75) < least:
            continue
        tube(out, l, sides, tol, dict(hero=0.6, near=1.9, mid=4.0, cast=8.0)[lod], lumps, rng, 0.30 if lod != "hero" else 0.04)
    order = rng.permutation(len(T["leaves"]["foot"]))
    if "fine" in T["leaves"]:
        # The small shoots of a spire come first: more of them stay in the light levels.
        order = order[np.argsort(rng.random(len(order)) * T["leaves"]["fine"][order] ** 0.6, kind="stable")]
    L = {k: x[order] if np.ndim(x) else x for k, x in T["leaves"].items()}
    if wild:
        middle = np.array([0, 0.45 * h, 0])
        if lod in wild.get("flat", ()):
            L["level"] = True
        L.update(rows=wild.get("rows", {}).get(lod), round=wild["round"], out=norm((L["seat"] - middle) * (1, 0.8, 1)))
    blades(out, L, lod, share, grow)
    m = out.done()
    # Every face turns its front to the side of its normals.
    a, b, c = (m["p"][m["f"][:, i]] for i in range(3))
    back = (np.cross(b - a, c - a) * m["n"][m["f"]].sum(1)).sum(1) < 0
    m["f"][back] = m["f"][back][:, ::-1]
    # The pictures of the impostors are squares of 1.16 heights: a wide crown is stored narrower, and drawn at its width.
    q = squeeze(name)
    m["p"], m["r"] = m["p"] / h * (q, 1, q), m["r"] / h
    m["n"] = norm(m["n"] / (q, 1, q))
    return m


def squeeze(name):
    T = tree(name)
    return min(1.0, 1.13 / (2 * max(np.hypot(l["p"][:, 0], l["p"][:, 2]).max() for l in T["lines"]) / T["height"]))


def dump(task):
    """One level of one tree, written for Blender and for pack_trees.py."""
    name, lod, out = task
    m, T = mesh(name, lod), tree(name)
    np.savez(f"{out}/{name}_{lod}.npz", **m, width=T["width"] * squeeze(name))
    print(name, lod, "triangles", len(m["f"]), "vertices", len(m["p"]), "width/height", round(T["width"], 2), "stored", round(T["width"] * squeeze(name), 2), flush=True)


if __name__ == "__main__":
    # python tools/foliage/orchard_models.py OUT_DIR [names...] [--lods hero,near]
    import sys
    from multiprocessing import Pool
    from pathlib import Path
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    lods = sys.argv[sys.argv.index("--lods") + 1].split(",") if "--lods" in sys.argv else list(LODS)
    names = [a for a in args[1:] if a in varieties()] or list(varieties())
    Path(args[0]).mkdir(parents=True, exist_ok=True)
    with Pool(min(8, len(names) * len(lods))) as p:
        p.map(dump, [(n, l, args[0]) for l in lods for n in names], chunksize=1)
