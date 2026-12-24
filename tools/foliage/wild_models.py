"""Trees that carry sprays: Scots pine, beech, weeping willow (numpy, scipy).

Same method as orchard_models.py, whose light, wood and meshes they use. A leafy crown holds far too many leaves to
draw them one by one: here a card is a short shoot with its needles or its dozen leaves (wild_textures.py).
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

VARIETIES = dict(
    pine_a=dict(kind="pine", seed=5, height=10.6, crown=6.0, years=24, shade=0.62, reach=0.42, fade=22, up=0.050, wander=0.075, sag=7, tip=0.0030, pipe=2.25, trunk=0.150,
                whorl=(4, 6), pitch=(8, 34), clear=0.10, lean=0.05, card=0.200, slim=0.66, pace=0.088, needles=3),
    pine_b=dict(kind="pine", seed=19, height=8.8, crown=6.2, years=22, shade=0.55, reach=0.44, fade=20, up=0.060, wander=0.105, sag=9, tip=0.0030, pipe=2.25, trunk=0.140,
                whorl=(3, 5), pitch=(4, 30), clear=0.09, lean=0.14, card=0.200, slim=0.66, pace=0.088, needles=3),
    beech_a=dict(kind="beech", seed=4, height=15.5, crown=8.4, fork=4.4, stem=7.0, limbs=17, pitch=(24, 58), shade=0.23, years=19, reach=0.62, fade=13, lean=0.04, leader=True,
                 acrotony=(2, 4), angle=(38, 62), abort=0.05, up=0.030, wander=0.070, spur=0.0, water=0.0, sag=9, tip=0.0019, pipe=2.15, trunk=0.150, clear=0.17, sway=0.007,
                 card=0.30, slim=0.62, leaves=11500),
    beech_b=dict(kind="beech", seed=12, height=9.0, crown=4.3, fork=2.3, stem=4.6, limbs=13, pitch=(26, 60), shade=0.24, years=13, reach=0.44, fade=11, lean=0.09, leader=True,
                 acrotony=(2, 3), angle=(40, 64), abort=0.06, up=0.030, wander=0.080, spur=0.0, water=0.0, sag=8, tip=0.0018, pipe=2.15, trunk=0.062, clear=0.15, sway=0.016,
                 card=0.27, slim=0.62, leaves=3600),
    willow=dict(kind="willow", seed=8, height=11.0, crown=10.4, card=0.52, slim=0.215, trunk=0.26, tip=0.0016),
)
# Per kind: thinnest wood drawn at each level (the cards carry the last shoots), share of the cards and their growth, roundness
# of the light on the crown.
LEVELS = dict(
    pine=dict(least=dict(hero=0.0, near=0.0105, mid=0.018, cast=0.022), keep=dict(hero=1, near=1, mid=0.34, cast=0.15), grow=dict(hero=1, near=1, mid=1.62, cast=2.3), round=0.45),
    beech=dict(least=dict(hero=0.0, near=0.0072, mid=0.018, cast=0.022), keep=dict(hero=1, near=1, mid=0.36, cast=0.16), grow=dict(hero=1, near=1, mid=1.55, cast=2.2), round=0.40),
    willow=dict(least=dict(hero=0.0, near=0.0050, mid=0.012, cast=0.022), keep=dict(hero=1, near=1, mid=0.42, cast=0.75), grow=dict(hero=1, near=1, mid=1.0, cast=1.0), round=0.40),
)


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
    """Twigs of beech: held level, one above the other, thinner towards the inside."""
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
    way = norm(along[pick] * 0.75 + rng.normal(size=(m, 3)) * np.array([0.55, 0.26, 0.55]) + UP * 0.02)
    face = UP + rng.normal(size=(m, 3)) * 0.42
    L = cards(seat[pick], way, face, v["card"] * rng.uniform(0.70, 1.20, m), rng.integers(8, size=m), rng, rng.uniform(0.05, 0.45, m), rng.normal(0.35, 0.30, m))
    return dict(L, slim=v["slim"])
