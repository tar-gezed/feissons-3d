"""Trees that carry sprays: broadleaves of the village, Scots pine, beech, weeping willow (numpy, scipy).

Same method as orchard_models.py, whose light, wood and meshes they use. A leafy crown holds far too many leaves to
draw them one by one: here a card is a short shoot with its needles or its dozen leaves (wild_textures.py).
 - ash, walnut, birch, sycamore maple, hazel bush: what the panoramas of October 2024 show along the lanes. Their leaves
   are painted yellow-green, the page turns them green, gold or red (treeTint() of bakedTree.glsl). Ash and walnut share a
   bark and an atlas, maple and hazel too: `cells` tells their half;
 - pine (Pinus sylvestris): a leader and a whorl of limbs each year; needles stay three years, at the ends of the
   boughs only, so that the limbs show between dark tufts; the shaded limbs die and stay a while. Photograph of the
   Croix de Feissons: long level limbs whose ends turn up;
 - beech (Fagus sylvatica): a smooth stem, limbs that climb, twigs in level layers;
 - willow (Salix x sepulcralis): panoramas e5RyDr, aSzEbM and hHiPD7 (October 2024): three limbs from a short dark
   trunk, two tiers of arches, shoots of two to five metres that hang in locks with the sky between them.
"""
import numpy as np

import orchard_models as om
from orchard_models import UP, Growth, across, norm

TREE = dict(shade=0.24, fade=13, lean=0.05, leader=True, acrotony=(2, 4), angle=(38, 62), abort=0.08, up=0.045, wander=0.075, spur=0.0, water=0.01, sag=9, tip=0.0019, pipe=2.15, clear=0.17, sway=0.012)
VARIETIES = dict(
    ash=dict(TREE, kind="ash", cells=(0, 4), seed=2, height=13.0, crown=10.0, fork=1.25, stem=5.8, limbs=17, pitch=(34, 84), years=18, reach=0.66, trunk=0.185, clear=0.075, card=0.42, slim=0.62, leaves=12500, hang=-0.28, flat=0.7),
    ash_late=dict(TREE, kind="ash", cells=(0, 4), seed=33, height=12.0, crown=8.8, fork=2.6, stem=3.6, limbs=9, pitch=(30, 62), years=18, reach=0.64, trunk=0.155, card=0.31, slim=0.55, leaves=1000, levels=dict(least=dict(mid=0.017, cast=0.028), keep=dict(mid=0.6), grow=dict(mid=1.25)), hang=-0.35, flat=0.7),
    walnut=dict(TREE, kind="ash", cells=(4, 8), seed=10, height=9.6, crown=9.0, fork=1.25, limbs=9, pitch=(16, 70), leader=False, years=18, reach=0.60, trunk=0.190, clear=0.09, card=0.44, slim=0.66, leaves=9000, hang=-0.22, flat=0.6),
    birch=dict(TREE, kind="birch", cells=(0, 8), seed=27, height=12.5, crown=6.2, fork=2.3, stem=7.6, limbs=22, pitch=(30, 58), years=16, reach=0.52, trunk=0.105, sag=24, tip=0.0015, card=0.33, slim=0.55, leaves=10500, hang=-0.55, flat=1.0),
    maple=dict(TREE, kind="maple", cells=(0, 4), seed=5, height=11.5, crown=9.2, fork=1.0, stem=5.4, limbs=17, pitch=(26, 82), years=18, reach=0.58, trunk=0.180, clear=0.06, card=0.41, slim=0.78, leaves=10500, hang=-0.10, flat=0.42),
    # Alone in a meadow, never pruned: domes as wide as they are high, whose lowest limbs come down to the hay (DJI_0118).
    ash_field=dict({**TREE, "shade": 0.15, "up": 0.02, "wander": 0.06}, kind="ash", cells=(0, 4), seed=41, height=13.0, crown=15.0, mid=0.36, fork=0.95, stem=5.4, limbs=24, pitch=(4, 80), years=19, reach=1.05, trunk=0.260, clear=0.022, sag=12, card=0.36, slim=0.62, leaves=33000, hang=-0.30, flat=0.62, levels=dict(least=dict(near=0.032, mid=0.055), keep=dict(mid=0.15), grow=dict(mid=2.15))),
    maple_field=dict({**TREE, "shade": 0.15, "up": 0.02, "wander": 0.06}, kind="maple", cells=(0, 4), seed=52, height=11.5, crown=12.0, mid=0.38, fork=0.80, stem=5.2, limbs=22, pitch=(6, 82), years=18, reach=0.95, trunk=0.215, clear=0.02, sag=11, card=0.34, slim=0.78, leaves=27000, hang=-0.14, flat=0.42, levels=dict(least=dict(near=0.032, mid=0.055), keep=dict(mid=0.15), grow=dict(mid=2.15))),
    hazel=dict(kind="maple", cells=(4, 8), form="bush", seed=9, height=3.3, crown=3.3, stems=26, trunk=0.020, tip=0.0016, card=0.27, slim=0.70, leaves=3000, levels=dict(keep=dict(mid=0.5), grow=dict(mid=1.35)), hang=0.0, flat=0.55),
    pine_a=dict(kind="pine", seed=5, height=10.6, crown=6.0, years=24, shade=0.62, reach=0.42, fade=22, up=0.050, wander=0.075, sag=7, tip=0.0026, pipe=2.50, trunk=0.150,
                whorl=(4, 6), pitch=(8, 34), clear=0.10, lean=0.05, card=0.21, slim=0.45, pace=0.080, needles=4),
    pine_b=dict(kind="pine", seed=19, height=8.8, crown=6.2, years=22, shade=0.55, reach=0.44, fade=20, up=0.060, wander=0.105, sag=9, tip=0.0026, pipe=2.50, trunk=0.140,
                whorl=(3, 5), pitch=(4, 30), clear=0.09, lean=0.14, card=0.21, slim=0.45, pace=0.080, needles=4),
    beech_a=dict(kind="beech", seed=4, height=15.5, crown=8.4, fork=4.4, stem=7.0, limbs=17, pitch=(24, 58), shade=0.23, years=19, reach=0.62, fade=13, lean=0.04, leader=True,
                 acrotony=(2, 4), angle=(38, 62), abort=0.05, up=0.030, wander=0.070, spur=0.0, water=0.0, sag=9, tip=0.0019, pipe=2.15, trunk=0.150, clear=0.17, sway=0.007,
                 card=0.30, slim=0.62, leaves=11500),
    beech_b=dict(kind="beech", seed=12, height=9.0, crown=4.3, fork=2.3, stem=4.6, limbs=13, pitch=(26, 60), shade=0.24, years=13, reach=0.44, fade=11, lean=0.09, leader=True,
                 acrotony=(2, 3), angle=(40, 64), abort=0.06, up=0.030, wander=0.080, spur=0.0, water=0.0, sag=8, tip=0.0018, pipe=2.15, trunk=0.062, clear=0.15, sway=0.016,
                 card=0.27, slim=0.62, leaves=3600),
    # Norway spruces and larches: `conifer()`. `whorl`: height between two whorls at the top and at the foot; `pitch`: of the
    # boughs, from the foot to the top; `fall`: how far their side branches hang.
    spruce_a=dict(kind="spruce", form="conifer", seed=11, height=15.0, crown=7.2, base=0.05, trunk=0.175, tip=0.0022, card=0.42, slim=0.57, whorl=(0.27, 0.40), boughs=(5, 7), pitch=(-22, 38), fall=0.34, power=0.76),
    spruce_b=dict(kind="spruce", form="conifer", seed=23, height=16.0, crown=5.8, base=0.08, trunk=0.170, tip=0.0022, card=0.42, slim=0.57, whorl=(0.29, 0.42), boughs=(5, 6), pitch=(-32, 34), fall=0.60, power=0.70),
    spruce_c=dict(kind="spruce", form="conifer", seed=37, height=12.0, crown=7.4, base=0.02, trunk=0.165, tip=0.0022, card=0.42, slim=0.57, whorl=(0.24, 0.37), boughs=(5, 7), pitch=(-14, 42), fall=0.20, power=0.80),
    larch_a=dict(kind="larch", form="conifer", seed=53, height=15.0, crown=6.2, base=0.10, trunk=0.180, tip=0.0018, card=0.44, slim=0.57, whorl=(0.34, 0.50), boughs=(4, 6), pitch=(-10, 36), fall=0.55, power=0.70),
    larch_b=dict(kind="larch", form="conifer", seed=67, height=12.0, crown=5.8, base=0.06, trunk=0.165, tip=0.0018, card=0.44, slim=0.57, whorl=(0.30, 0.46), boughs=(4, 6), pitch=(-6, 40), fall=0.45, power=0.74),
    willow=dict(kind="willow", seed=8, height=11.0, crown=10.4, card=0.52, slim=0.215, trunk=0.26, tip=0.0016),
)
# Per kind: thinnest wood drawn at each level (the cards carry the last shoots), share of the cards and their growth, roundness
# of the light on the crown.
BROAD = dict(least=dict(hero=0.0, near=0.0180, mid=0.036, cast=0.050), keep=dict(hero=1, near=1, mid=0.25, cast=0.12), grow=dict(hero=1, near=1, mid=1.80, cast=2.6), rows=dict(near=2), round=0.50)
NEEDLES = dict(low=0.52, least=dict(hero=0.0, near=0.0085, mid=0.020, cast=0.030), tol=dict(near=1.3, mid=5.0), keep=dict(hero=1, near=1, mid=0.34, cast=0.15), grow=dict(hero=1, near=1, mid=1.66, cast=2.3), rows=dict(near=2), flat=("mid", "cast"), round=0.45)
LEVELS = dict(
    spruce=NEEDLES, larch=dict(NEEDLES, least=dict(hero=0.0, near=0.0060, mid=0.016, cast=0.026)),
    ash=BROAD, birch=dict(BROAD, least=dict(hero=0.0, near=0.0085, mid=0.022, cast=0.035)), maple=BROAD,
    pine=dict(least=dict(hero=0.0, near=0.0075, mid=0.018, cast=0.024), tol=dict(near=1.3, mid=5.0), keep=dict(hero=1, near=0.80, mid=0.26, cast=0.10), grow=dict(hero=1, near=1.10, mid=1.80, cast=2.75), rows=dict(near=2), flat=("mid", "cast"), round=0.45),
    beech=dict(least=dict(hero=0.0, near=0.0072, mid=0.018, cast=0.022), tol=dict(near=1.3, mid=4.0), rows=dict(near=2), keep=dict(hero=1, near=1, mid=0.36, cast=0.16), grow=dict(hero=1, near=1, mid=1.55, cast=2.2), round=0.40),
    # The wide crown of orchard_models.py under all its leaves.
    goldcherry=dict(least=dict(hero=0.0, near=0.0045, mid=0.014, cast=0.024), tol=dict(near=1.1, mid=4.0), rows=dict(near=2), keep=dict(hero=1, near=1, mid=0.30, cast=0.13), grow=dict(hero=1, near=1, mid=1.70, cast=2.5), round=0.35),
    willow=dict(least=dict(hero=0.0, near=0.0050, mid=0.012, cast=0.022), keep=dict(hero=1, near=1, mid=0.42, cast=0.75), grow=dict(hero=1, near=1, mid=1.0, cast=1.0), round=0.40),
)


def levels(v):
    """The levels of a variety: those of its kind, `levels` changes some of them."""
    own = LEVELS.get(v["kind"])
    return own and dict(own, **{k: dict(own[k], **x) for k, x in v.get("levels", {}).items()})


class Pine(Growth):
    """Monopodial: every spring the end bud makes the next length of the axis, the buds round it a whorl of side shoots."""

    def grow(self):
        v, rng = self.v, self.rng
        years = v["years"]
        az = rng.uniform(0, 2 * np.pi)
        lean = np.array([np.cos(az), 0, np.sin(az)]) * v["lean"]
        # A slow start, long leaders in the prime, short ones at the end: an open, uneven dome.
        lead = np.interp(np.arange(1, years + 1) / years, [0, 0.15, 0.5, 0.8, 1], [0.35, 0.9, 1.25, 0.75, 0.35]) * rng.uniform(0.8, 1.2, years)
        lead *= (v["height"] * 0.985) / lead.sum()
        self.axes.append(dict(nodes=[], order=0, vigour=1.0, d=UP, spur=False, dead=True, water=False, turn=0.0, dark=0, last=0))
        last, y = -1, 0.0
        sway = rng.uniform(0, 6.28, 2)
        place = lambda y: UP * y + lean * y * (1 - 0.35 * y / v["height"]) + np.array([np.sin(y * 0.8 + sway[0]), 0, np.sin(y * 0.65 + sway[1])]) * 0.018 * y
        for year in range(1, years + 1):
            for h in np.arange(y, y + lead[year - 1], 0.05):
                last = self.node(place(h), last, year, 0)
            y += lead[year - 1]
            self.light(year)
            for k in range(1, len(self.axes)):
                ax = self.axes[k]
                if ax["dead"]:
                    continue
                tip = np.array(self.P[ax["nodes"][-1]])
                lit = self.at(self.open, tip + ax["d"] * 0.12)
                if lit < (0.17 if ax["order"] > 1 else 0.10):
                    ax["dark"] += 1
                    if ax["dark"] > 1:
                        ax["dead"] = True
                        continue
                age = year - ax["start"]
                reach = np.hypot(tip[0], tip[2]) / (v["crown"] / 2)
                room = np.clip((1.12 - reach) / 0.35, 0.10, 1)
                length = v["reach"] * ax["vigour"] * np.exp(-(age / v["fade"]) ** 1.5) * (0.30 + 0.70 * lit) * room * rng.uniform(0.75, 1.25)
                made = self.lengthen(k, year, max(0.035, length))
                # Buds round the end bud: the limb forks in its own plane, which stays nearly level.
                order = ax["order"]
                count = {1: rng.integers(1, 4), 2: rng.integers(0, 3), 3: int(rng.random() < 0.45)}.get(order, int(rng.random() < 0.12))
                if lit < 0.30 or length < 0.05:
                    count = min(count, int(rng.random() < 0.5))
                d = ax["d"]
                flat = norm(np.cross(UP, d) + 1e-6)
                first = rng.choice((-1, 1))
                for j in range(count):
                    side = flat * first * (1 if j % 2 == 0 else -1) + UP * rng.uniform(-0.15, 0.55)
                    a = np.radians(rng.uniform(34, 58))
                    self.new_axis(made[-1], order + 1, ax["vigour"] * rng.uniform(0.52, 0.74), norm(d * np.cos(a) + norm(side) * np.sin(a)))
                    self.axes[-1]["start"] = year
            if year < years:
                n = rng.integers(v["whorl"][0], v["whorl"][1] + 1)
                turn = rng.uniform(0, 6.28)
                for j in range(n):
                    a, p = turn + 2 * np.pi * j / n + rng.normal() * 0.18, np.radians(rng.uniform(*v["pitch"]))
                    self.new_axis(last, 1, rng.uniform(0.62, 1.15), np.array([np.cos(a) * np.cos(p), np.sin(p), np.sin(a) * np.cos(p)]))
                    self.axes[-1]["start"] = year
        return self


def spaced(p, pace, start):
    """Points every `pace` metres along a line: positions, tangents, places along it."""
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    at = np.arange(start, s[-1], pace)
    q = np.stack([np.interp(at, s, p[:, k]) for k in range(3)], 1)
    k = np.clip(np.searchsorted(s, at, side="right") - 1, 0, len(seg) - 1)
    return q, norm(p[k + 1] - p[k]), at / max(s[-1], 1e-6), k


def cards(seat, way, face, size, cell, rng, fold, curl):
    m = len(seat)
    way = norm(way)
    face = norm(face - way * (face * way).sum(1, keepdims=True))
    return dict(seat=seat, foot=seat.copy(), way=way, face=face, size=size, fold=np.broadcast_to(fold, m).copy(), curl=np.broadcast_to(curl, m).copy(), cell=cell, tone=rng.random(m))


def needles(lines, v, rng):
    """Sleeves of needles on the shoots of the last three years, a tuft on each end."""
    seat, way, size, cell = [], [], [], []
    for l in lines:
        p, age = l["p"], l["age"]
        green = np.flatnonzero(age < v["needles"])
        if not len(green) or l["root"] < 0 and len(green) < 3:
            continue
        a = max(0, green[0] - 1)
        if len(p) - a < 2:
            continue
        q, d, _, k = spaced(p[a:], v["pace"], 0.01)
        old = age[a:][k + 1]
        seat += [q, p[-1:] - norm(p[-1:] - p[-2:-1]) * 0.03]
        way += [d, norm(p[-1:] - p[-2:-1])]
        size += [np.full(len(q), 1.0) - 0.10 * old, [1.0]]
        cell += [np.where(old >= 2, rng.integers(6, 8, len(q)), rng.integers(0, 4, len(q))), rng.integers(4, 6, 1)]
    seat, way, size, cell = (np.concatenate(x) for x in (seat, way, size, cell))
    m = len(seat)
    way = norm(way + rng.normal(size=(m, 3)) * 0.14 + UP * 0.10)
    L = cards(seat, way, rng.normal(size=(m, 3)), v["card"] * size * rng.uniform(0.82, 1.15, m), cell, rng, rng.uniform(0.35, 0.95, m), rng.normal(-0.10, 0.25, m))
    return dict(L, slim=v["slim"])


def sprays(lines, v, rng):
    """Leafy twigs, thinner towards the inside. `hang`: how far they turn down; `flat`: how far they are from level."""
    seat, along, weight = [], [], []
    for l in lines:
        p, age = l["p"], l["age"]
        i = np.flatnonzero(age[1:] <= 2) + 1
        if l["root"] < 0:
            continue
        seat.append(p[i]); along.append(norm(p[i] - p[i - 1])); weight.append(0.5 + 1.2 * (i / (len(p) - 1)) ** 2)
    seat, along, weight = (np.concatenate(x) for x in (seat, along, weight))
    wave, phase = rng.normal(size=(5, 3)) * 0.75, rng.uniform(0, 6.28, 5)
    weight = weight * np.exp(0.55 * np.cos(seat @ wave.T + phase).sum(1) / 2.2)
    pick = rng.choice(len(seat), v["leaves"], p=weight / weight.sum())
    m = len(pick)
    way = norm(along[pick] * 0.75 + rng.normal(size=(m, 3)) * np.array([0.55, 0.26, 0.55]) + UP * v.get("hang", 0.02))
    face = UP + rng.normal(size=(m, 3)) * v.get("flat", 0.42)
    L = cards(seat[pick], way, face, v["card"] * rng.uniform(0.70, 1.20, m), rng.integers(*v.get("cells", (0, 8)), size=m), rng, rng.uniform(0.05, 0.45, m), rng.normal(0.35, 0.30, m))
    return dict(L, slim=v["slim"])


def conifer(v):
    """Spruce and larch: a straight stem, a whorl of boughs each year and weaker ones between, side branches in a comb on each
    bough, that hang more or less. The boughs of the foot sag and turn up at their end; the inside of the crown is bare."""
    rng = np.random.default_rng(v["seed"])
    H, R, larch = v["height"], v["crown"] / 2, v["kind"] == "larch"
    small = lambda h: min(v["card"], 0.15 + 0.17 * (H - h))  # shoots of the year at the top, whole side branches below
    lines, seat, way, face, size, cell, tone = [], [], [], [], [], [], []

    def add(p, r, age, root, depth, parent_r):
        lines.append(dict(p=p, r=r, age=np.full(len(p), float(age)), spur=False, depth=depth, root=root, own=1, parent_r=parent_r))

    y = np.linspace(0, H * 0.985, 60)
    lean = rng.normal(size=2) * 0.010 * H
    axis = lambda h: np.stack([lean[0] * np.sin(h / H * 3), h, lean[1] * np.sin(h / H * 2.4)], -1)
    girth = lambda h: v["trunk"] * (1 - h / H) ** 0.92 + 0.004
    add(axis(y), girth(y) * (1 + 0.28 * np.exp(-y / 0.45)), 40, -1, 0, 0)

    def bough(h, az, long, strong):
        """One branch with its comb. Its shape is that of its age: up at the top of the tree, level, then sagging."""
        t = h / H
        n = max(6, int(long / 0.09))
        s = np.linspace(0, 1, n)
        pitch = np.radians(np.interp(t, [0, 0.30, 0.70, 0.95], [v["pitch"][0], v["pitch"][0] * 0.45, 10, v["pitch"][1]]) + rng.normal() * 5)
        sag = np.interp(t, [0, 0.35, 0.8], [0.30, 0.20, 0.03]) * rng.uniform(0.7, 1.3)
        # Angle along the bough: it leaves level, bends down under its weight, its end turns to the light.
        a = pitch * (0.55 + 0.45 * s) - sag * np.sin(np.pi * np.clip(s * 1.05, 0, 1)) + (0.55 + 0.5 * sag) * np.clip(s - 0.60, 0, 1) ** 1.3 * (1 if not larch else 0.6)
        turn = az + np.cumsum(rng.normal(size=n)) * 0.022
        d = np.stack([np.cos(turn) * np.cos(a), np.sin(a), np.sin(turn) * np.cos(a)], 1)
        r0 = girth(h)
        foot = axis(np.array(h)) + d[0] * r0 * 0.5
        p = foot + np.concatenate([[[0, 0, 0]], np.cumsum(d[:-1] * long / (n - 1), 0)])
        thick = min(0.0062 * long ** 1.15 + 0.004, r0 * 0.45) * (0.8 + 0.2 * strong)
        add(p, thick * (1 - s) ** 0.8 + v["tip"], 6, 0, 1, r0)
        bare = np.interp(t, [0, 0.4, 0.9], [0.30, 0.20, 0.06]) * long
        reach = lambda u: long * 0.40 * np.clip((u - bare / long) / 0.22, 0.25, 1) * (1 - u) ** 0.62 + 0.10
        at, side, pace = bare + rng.uniform(0, 0.08), rng.choice((-1, 1)), 0.076 if not larch else 0.080
        shade = np.interp(t, [0, 0.5], [1, 0.3])
        while at < long * 0.97:
            u = at / long
            i = min(int(u * (n - 1)), n - 2)
            o, e = p[i] + (p[i + 1] - p[i]) * (u * (n - 1) - i), d[i]
            flat = norm(np.cross(e, UP))
            up = np.cross(flat, e)
            side = -side
            out = min(reach(u) * min(1, small(o[1]) / v["card"] + 0.25) * rng.uniform(0.70, 1.15), 1.0)
            open_ = np.radians(rng.uniform(46, 64)) * (1 - 0.30 * u)
            drop = v["fall"] * rng.uniform(0.5, 1.4) * (0.35 + 0.65 * (1 - t))
            go = norm(e * np.cos(open_) + flat * side * np.sin(open_) - UP * drop * 0.6 + up * rng.normal() * 0.10)
            m = max(3, int(out / 0.10) + 2)
            q = np.linspace(0, 1, m)[:, None]
            line = o + go * out * q - UP * drop * out * 0.45 * q ** 2
            add(line, np.linspace(0.0014 + 0.0032 * out, 0.0010, m), 3, 0, 2, thick)
            # Cards end to end along the side branch, the last one closes it.
            c = small(o[1])
            starts = np.arange(max(0.0, out - c * 0.92), -0.01, -c * 0.62)
            for w, b in enumerate(starts):
                x = b / max(out, 1e-6)
                k = min(int(x * (m - 1)), m - 2)
                seat.append(line[k] + (line[k + 1] - line[k]) * (x * (m - 1) - k)); way.append(norm(line[k + 1] - line[k]))
                face.append(norm(up + UP * 0.35 + rng.normal(size=3) * 0.26))
                size.append(min(c, max(out * 1.10, min(c, 0.24))) * rng.uniform(0.90, 1.12))
                old = rng.random() < 0.55 * shade * (1 - u) * (w + 0.6)
                cell.append(rng.integers(6, 8) if old else rng.integers(4, 6) if w == 0 and u > 0.45 and rng.random() < 0.7 else rng.integers(0, 4))
                tone.append(np.clip(0.30 + 0.45 * u + 0.18 * rng.normal(), 0, 1))
            at += pace * rng.uniform(0.7, 1.35) * (1 + 0.5 * (out > 0.45))
        # The end of the bough, and shoots on its back that hide the wood from above.
        for b in list(np.arange(max(bare, 0.05), long - 0.30, 0.17 if not larch else 0.22)) + [max(0.0, long - small(h) * 0.80)]:
            i = min(int(b / long * (n - 1)), n - 2)
            seat.append(p[i]); way.append(norm(d[i] + UP * 0.10 + rng.normal(size=3) * 0.12)); face.append(norm(np.cross(np.cross(d[i], UP), d[i]) + rng.normal(size=3) * 0.35))
            size.append(small(h) * rng.uniform(0.85, 1.05) * min(1, 0.45 + long * 0.6)); cell.append(rng.integers(4, 6) if b > long * 0.5 else rng.integers(0, 4)); tone.append(np.clip(0.45 + 0.2 * rng.normal(), 0, 1))

    h, turn = v["base"] * H, 0.0
    lop = rng.uniform(0, 6.28)
    while h < H * 0.972:
        t = (h / H - v["base"]) / (1 - v["base"])
        wide = R * (1 - t) ** v["power"] * (0.78 + 0.22 * min(1, t / 0.12)) * rng.uniform(0.88, 1.08)
        turn += 0.9 + rng.normal() * 0.3
        many = rng.integers(v["boughs"][0], v["boughs"][1] + 1) - (t > 0.8)
        for j in range(many):
            az = turn + 2 * np.pi * j / many + rng.normal() * 0.16
            long = wide * rng.uniform(0.78, 1.12) * (1 + 0.07 * np.cos(az - lop))
            if rng.random() < 0.10 * (1 - t):
                long *= rng.uniform(0.4, 0.7)
            bough(h + rng.normal() * 0.025, az, max(long, 0.16), 1)
        gap = np.interp(t, [0, 1], v["whorl"][::-1]) * rng.uniform(0.85, 1.15)
        # Weaker boughs between two whorls.
        for _ in range(rng.integers(3, 6) if t < 0.9 else 1):
            bough(h + gap * rng.uniform(0.25, 0.8), rng.uniform(0, 6.28), max(wide * rng.uniform(0.40, 0.85), 0.14), 0)
        h += gap
    # The leader.
    top = axis(np.array(H * 0.985))
    for b in (0.78, 0.62, 0.46, 0.30, 0.17):
        seat.append(top - UP * b); way.append(UP + rng.normal(size=3) * 0.04); face.append(rng.normal(size=3)); size.append(0.19); cell.append(4); tone.append(0.6)
    seat, way, face = (np.array(x) for x in (seat, way, face))
    m = len(seat)
    L = cards(seat, way, face, np.array(size), np.array(cell), rng, rng.uniform(0.15, 0.60, m), rng.normal(0.30, 0.22, m))
    L["tone"] = np.array(tone)
    # The light levels keep most of the shoots of the spire, at their size: fewer and larger ones would make it a round head.
    L["fine"] = np.clip((H * 0.97 - seat[:, 1]) / (0.30 * H), 0.12, 1)
    P = np.concatenate([l["p"] for l in lines])
    return dict(v, lines=lines, leaves=dict(L, slim=v["slim"]), width=float(2 * np.percentile(np.hypot(P[:, 0], P[:, 2]), 99) / H), nodes=len(P))


def bush(v):
    """Stems that leave the ground together and lean out, each with its side shoots: hazel, lilac, elder."""
    rng = np.random.default_rng(v["seed"])
    H, R = v["height"], v["crown"] / 2
    lines = []

    def shoot(o, d, long, r, age, depth, up, parent_r):
        n = max(5, int(long / 0.07))
        p, drift = [np.array(o)], rng.normal(size=3) * 0.05
        for _ in range(n - 1):
            d = norm(d + UP * up + drift * 0.6 + rng.normal(size=3) * 0.075)
            p.append(p[-1] + d * long / (n - 1))
        p = np.array(p)
        rr = r * (1 - np.linspace(0, 1, n)) ** 0.8 + v["tip"]
        ages = np.linspace(age, 1, n).round()
        lines.append(dict(p=p, r=rr, age=ages, spur=False, depth=depth, root=0 if depth else -1, own=1, parent_r=parent_r))
        return p, rr

    for i in range(v["stems"]):
        a = i * 2.39996 + rng.normal() * 0.3
        lean = (0.08 + 0.80 * ((i + 0.5) / v["stems"]) ** 0.8) * rng.uniform(0.85, 1.1)
        d = norm(np.array([np.cos(a) * lean, 1.0, np.sin(a) * lean]))
        o = np.array([np.cos(a), 0, np.sin(a)]) * 0.16 * np.sqrt((i + 0.5) / v["stems"])
        long = H * rng.uniform(0.72, 0.98) * (1.0 - 0.18 * lean)
        p, r = shoot(o, d, long, v["trunk"] * rng.uniform(0.55, 1.1), 6, 0, 0.012, 0.03)
        for k in range(rng.integers(10, 15)):
            j = int(rng.uniform(0.05, 0.93) * (len(p) - 1))
            b = rng.uniform(0, 6.28)
            out = norm(p[j + 1] - p[j]) * 0.75 + np.array([np.cos(b), 0.25, np.sin(b)]) * 0.75
            q, s = shoot(p[j], norm(out), long * rng.uniform(0.16, 0.36) * (1.15 - 0.6 * j / len(p)), r[j] * 0.55, 3, 1, 0.05, r[j])
            for _ in range(rng.integers(1, 4)):
                m = int(rng.uniform(0.2, 0.9) * (len(q) - 1))
                shoot(q[m], norm(q[m + 1] - q[m] + rng.normal(size=3) * 0.7), long * rng.uniform(0.07, 0.16), s[m] * 0.6, 2, 2, 0.04, s[m])
    P = np.concatenate([l["p"] for l in lines])
    wide, high = np.percentile(np.hypot(P[:, 0], P[:, 2]), 99), np.percentile(P[:, 1], 99.9)
    for l in lines:
        l["p"] = l["p"] * (R / wide, H / high, R / wide)
    # sprays() leaves the first line of a tree bare: here every stem carries leaves.
    leaves = sprays([dict(l, root=0) for l in lines], v, rng)
    return dict(v, lines=lines, leaves=leaves, width=v["crown"] / H, nodes=len(P))


def willow(v):
    rng = np.random.default_rng(v["seed"])
    H, R = v["height"], v["crown"] / 2
    lines, strands = [], []

    def add(p, r, age, root, depth, parent_r):
        lines.append(dict(p=p, r=r, age=np.full(len(p), float(age)), spur=False, depth=depth, root=root, own=1, parent_r=parent_r))

    def rough(p, amount, waves=3):
        """A crooked line: slow bends, none at its foot."""
        s = np.linspace(0, 1, len(p))
        for c in range(3):
            f = sum(rng.normal() / (k + 1) * np.sin(s * np.pi * (k + 1) + rng.uniform(0, 0.6)) for k in range(waves))
            p[:, c] += amount * f * np.minimum(1, s * 3)
        return p

    fork = 1.9
    y = np.linspace(0, fork + 0.6, 30)  # ends inside its leader
    trunk = np.stack([0.10 * np.sin(y * 1.5), y, 0.08 * np.sin(y * 1.9 + 1)], 1)
    add(trunk, v["trunk"] * (1.10 - 0.22 * np.sin(np.pi * np.clip(y / fork, 0, 1) * 0.6)) * (1 - 0.75 * np.clip((y - fork) / 0.6, 0, 1) ** 1.5), 40, -1, 0, 0)
    tops = []
    # Three leaning limbs and a leader, each forking twice: the frame that shows through the curtain.
    turn = rng.uniform(0, 6.28)
    limbs = [(turn + 2 * np.pi * i / 4 + rng.normal() * 0.25, rng.uniform(0.34, 0.60), rng.uniform(0.66, 0.90)) for i in range(4)] + [(turn + 0.7, 0.10, 0.98)]
    for az, out, top in limbs:
        t = np.linspace(0, 1, 40)
        d = np.array([np.cos(az), 0, np.sin(az)])
        p = trunk[22] - UP * rng.uniform(0, 0.5) + d * (R * out * t ** 1.15)[:, None] + UP * ((H * top - fork) * t ** 0.92)[:, None]
        rough(p, 0.22)
        # It grows out of the trunk: thinner than it as long as it is inside, and no collar.
        r = (0.150 * (1 - t) ** 0.8 + 0.020) * (0.55 + 0.45 * np.clip((p[:, 1] - fork + 0.25) / 0.6, 0, 1))
        add(p, r, 30, 0, 1, 0.2 * r[0])
        tops.append((p, r, d))
        for _ in range(rng.integers(5, 8)):
            k = int(rng.uniform(0.28, 0.92) * 39)
            a = az + rng.normal() * 1.0
            e = np.array([np.cos(a), 0, np.sin(a)])
            long, rise = R * rng.uniform(0.22, 0.42), H * rng.uniform(0.08, 0.20)
            s = np.linspace(0, 1, 24)
            q = p[k] + e * (long * s)[:, None] + UP * (rise * np.sin(s * np.pi * 0.55))[:, None]
            rough(q, 0.12)
            q[:, 1] = np.minimum(q[:, 1], H * 0.97 - 0.1 * rng.random())
            rr = np.minimum(r[k] * 0.62, 0.055) * (1 - s) ** 0.7 + 0.010
            add(q, rr, 14, 0, 2, r[k])
            tops.append((q, rr, e))
    # Arches: from the frame, up and out, then over; the hanging shoots start on their back and at their end.
    for i in range(215):
        p, r, d0 = tops[rng.integers(len(tops))]
        k = int(rng.uniform(0.35, 1.0) * (len(p) - 1))
        a = np.arctan2(p[k][2], p[k][0]) + rng.normal() * 0.75
        e = np.array([np.cos(a), 0, np.sin(a)])
        far = np.hypot(p[k][0], p[k][2])
        # Upper tier over the top of the frame, lower tier wide; one arch in twelve reaches out of the outline.
        lift = np.clip(p[k][1] / H, 0.2, 1)
        edge = R * (1.0 - 0.42 * np.clip((lift - 0.55) / 0.45, 0, 1) ** 1.4) * (1 + 0.14 * np.sin(2 * a + 1.0) + 0.09 * np.sin(5 * a)) * (1.10 if i % 12 == 0 else 1)
        out = np.clip(edge - far, 0.45, 2.6) * rng.uniform(0.55, 1.0)
        rise = rng.uniform(0.25, 0.95) * min(1, (H - p[k][1]) / 1.0 + 0.15)
        s = np.linspace(0, 1, 18)
        q = p[k] + e * (out * s ** 0.9)[:, None] + UP * (rise * np.sin(s * np.pi * 0.78) - 0.55 * out * np.maximum(0, s - 0.55) ** 1.5)[:, None]
        rough(q, 0.07)
        rr = np.minimum(r[k] * 0.5, 0.020) * (1 - s) ** 0.8 + 0.0032
        add(q, rr, 5, 0, 3, r[k])
        side = np.cross(e, UP)
        # Short shoots on its back: no bare arch against the sky.
        for _ in range(7):
            at, fall = rng.uniform(0.15, 1.0), rng.uniform(0.5, 1.6)
            o = np.array([np.interp(at, s, q[:, c]) for c in range(3)])
            u = np.linspace(0, 1, 9)
            go = norm(e * rng.uniform(-0.2, 1.0) + side * rng.normal())
            strands.append(o + go * (0.42 * fall * (1 - np.exp(-u * 2.2)))[:, None] + UP * (0.16 * np.sin(np.minimum(1, u * 2.4) * np.pi) - fall * u ** 1.5)[:, None])
        # Shoots leave by locks of two to five that stay together, with gaps between the locks.
        for lock in range(rng.integers(2, 5)):
            at = rng.uniform(0.30, 1.0) if lock else 1.0
            o = np.array([np.interp(at, s, q[:, c]) for c in range(3)])
            low = rng.uniform(0.35, 1.5) if rng.random() < 0.55 else rng.uniform(1.6, 5.0)
            away = norm(e * rng.uniform(0.2, 1.0) + side * rng.normal() * 0.7)
            for _ in range(rng.integers(2, 5)):
                fall = min(max(0.7, o[1] - low), 5.6) * rng.uniform(0.62, 1.0)
                n = max(6, int(fall / 0.16))
                u = np.linspace(0, 1, n)
                go = norm(away + rng.normal(size=3) * np.array([0.45, 0, 0.45]))
                p2 = o + go * (rng.uniform(0.10, 0.34) * (1 - np.exp(-u * fall * 2.6)))[:, None] + UP * (0.10 * np.sin(np.minimum(1, u * fall / 0.5) * np.pi) - fall * u ** 1.05)[:, None]
                # A light wind from the valley, more on the ends.
                p2 += np.array([0.83, 0, 0.55]) * (0.16 * u ** 2 * fall / 3 * rng.uniform(0.4, 1.5))[:, None]
                p2 += side * (0.035 * np.sin(u * rng.uniform(4, 9) + rng.uniform(0, 6)) * np.minimum(1, u * 4))[:, None]
                strands.append(p2)
    seat, way, size, cell = [], [], [], []
    for p in strands:
        L = v["card"]
        q, d, at, _ = spaced(p, L * 0.86, rng.uniform(0, 0.12))
        if not len(q):
            continue
        seat.append(q); way.append(d); size.append(np.full(len(q), L))
        c = rng.integers(0, 6, len(q))
        c[-1] = rng.integers(6, 8)  # the end of a shoot: short leaves
        cell.append(c)
        lines.append(dict(p=p, r=np.linspace(0.0030, 0.0012, len(p)), age=np.full(len(p), 1.0), spur=False, depth=4, root=0, own=1, parent_r=0.006))
    seat, way, size, cell = (np.concatenate(x) for x in (seat, way, size, cell))
    m = len(seat)
    out = seat * (1, 0, 1)
    L = cards(seat, way, norm(out) * 0.6 + rng.normal(size=(m, 3)) * 0.8, size * rng.uniform(0.94, 1.10, m), cell, rng, rng.uniform(0.25, 0.85, m), rng.normal(0, 0.10, m))
    # The leaves that never see the sun turn yellow first.
    inner = 1 - np.clip(np.hypot(seat[:, 0], seat[:, 2]) / (R * 0.75), 0, 1)
    L["tone"] = np.clip(L["tone"] * 0.8 + 0.2 - 0.25 * inner, 0, 1)
    P = np.concatenate([l["p"] for l in lines])
    return dict(v, lines=lines, leaves=dict(L, slim=v["slim"]), width=float(2 * np.percentile(np.hypot(P[:, 0], P[:, 2]), 99) / H), nodes=len(P))
