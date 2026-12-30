"""Bark and sprays of the trees of wild_models.py, painted here (numpy, OpenCV): no outside picture.

  python tools/foliage/wild_textures.py [OUT_DIR] [kinds...]     (default: assets/textures, every kind)

tree_<kind>_leaf.webp holds eight sprays in 4 x 2 cells, foot at the top, with alpha: a shoot of pine with its needles, a
twig of beech with its leaves, a length of hanging willow. Each leaf is painted on its own (veins, dry edges), then laid
on the twig from the back to the front with its shade on the ones below. tree_<kind>_bark.webp: 0.36 x 0.72 m, tiles.
Tones read in the shade of the panoramas of October 2024 (willow e5RyDr) and on the photographs of the Croix de Feissons
(pine) and of the cupule stone (beech leaves).
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from orchard_textures import H, W, bleed, cells, lichen, mix, noise, normal, rgb, save, ss

CW, CH = 256, 512


# ---------------------------------------------------------------- one leaf
def leaf(rng, outline, pairs, slant, fresh, dry, share, vein, w=200, h=400, wavy=0.0):
    """A blade, foot at the top, that fills the picture: colour, alpha, relief. `outline(q)`: half width from foot to tip."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    t = (y / h - 0.10) / 0.89
    bow = 0.06 * np.sin(np.pi * np.clip(t, 0, 1) * rng.uniform(0.6, 1.2)) * rng.choice((-1, 1))
    side = (x / w - 0.5 - bow) / 0.46
    q = np.clip(t, 1e-4, 0.9999)
    wide = outline(q) * rng.uniform(0.92, 1.02)
    if wavy:
        wide = wide * (1 + wavy * np.sin(q * pairs * 2 * np.pi + np.sign(side)))
    inside = np.where((t > 0) & (t < 1), wide - np.abs(side), -1)
    a = ss(-0.02, 0.02, inside)
    phase = ((t - slant * np.abs(side)) * pairs + 0.25 * np.sign(side)) % 1
    d = np.minimum(phase, 1 - phase) / max(pairs, 1)
    veins = np.exp(-(d / 0.006) ** 2) * ss(0.02, 0.1, t) * (1 - ss(0.85, 1, t)) if pairs else np.zeros_like(x)
    rib = np.exp(-(side / 0.045) ** 2) * (t < 0.99)
    n = lambda fx, fy: cv2.resize(noise(rng, fx, fy, 128, 256).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    n1, n2, n3 = n(3, 5), n(9, 16), n(40, 80)
    edge = 1 - np.clip(inside / 0.5, 0, 1)
    dryness = ss(1.05 - share * 1.5, 1.45 - share * 1.1, edge * 0.85 + 0.26 * n1 + 0.14 * n2 + 0.2 * ss(0.6, 1, t))
    col = np.broadcast_to(rgb(*fresh), (h, w, 3)) * (1 + 0.09 * n1 + 0.05 * n3)[..., None]
    col = mix(col, np.broadcast_to(rgb(*dry), col.shape), dryness)
    col = mix(col, np.broadcast_to(rgb(*vein), col.shape), np.maximum(veins * 0.35, rib * 0.65))
    # The two halves of a folded leaf do not get the same light.
    col = col * (1 + 0.07 * np.tanh(side * 8))[..., None]
    stalk = np.exp(-(((x / w - 0.5) / 0.022) ** 4)) * (t < 0.03)
    a = np.maximum(a, stalk)
    puff = np.minimum(d * max(pairs, 1) * 2, 1) if pairs else 0
    return np.dstack([np.clip(col, 0, 1), a, puff - 1.3 * veins - 2.0 * rib + 0.2 * n3]).astype(np.float32)


class Sheet:
    """One cell, `long` metres from top to bottom, painted from the back to the front."""

    def __init__(self, wide, long, ppm):
        self.w, self.h, self.ppm = int(wide * ppm), int(long * ppm), ppm
        self.c, self.a = np.zeros((self.h, self.w, 3), np.float32), np.zeros((self.h, self.w), np.float32)
        self.n = np.zeros((self.h, self.w, 2), np.float32)

    def lay(self, c, a, n, shade=0.40):
        if shade:
            s = cv2.GaussianBlur(a, (0, 0), 0.0022 * self.ppm) * shade
            s = np.roll(s, int(0.0016 * self.ppm), 0)
            self.c *= (1 - s * (1 - a))[..., None]
        self.c = self.c * (1 - a[..., None]) + c * a[..., None]
        self.n = self.n * (1 - a[..., None]) + n * a[..., None]
        self.a = np.maximum(self.a, a) if a.max() < 0.5 else 1 - (1 - self.a) * (1 - a)

    def blade(self, pic, foot, angle, long, wide, tone, tilt):
        """A leaf from `foot` (metres), `angle` from the way down the cell; `tilt`: how far it leans out of the picture."""
        h, w = pic.shape[:2]
        sx, sy = wide * self.ppm / w, long * self.ppm / h
        ca, sa = np.cos(angle), np.sin(angle)
        M = np.array([[ca * sx, sa * sy, 0], [-sa * sx, ca * sy, 0]])
        p = np.array([w / 2, h * 0.02])
        M[:, 2] = np.array(foot) * self.ppm - M[:, :2] @ p
        out = cv2.warpAffine(np.dstack([pic[..., :3] * pic[..., 3:4], pic[..., 3:]]), M, (self.w, self.h), flags=cv2.INTER_AREA if sx < 1 else cv2.INTER_LINEAR)
        a = out[..., 3]
        c = out[..., :3] / np.maximum(a, 1e-3)[..., None] * tone
        g = cv2.GaussianBlur(out[..., 4] * a, (0, 0), 0.8)
        n = np.dstack([-cv2.Sobel(g, cv2.CV_32F, 1, 0) / 8, -cv2.Sobel(g, cv2.CV_32F, 0, 1) / 8]) * 1.3 + np.array(tilt, np.float32)
        self.lay(c, a, n)

    def line(self, pts, r0, r1, colour, shade=0.3, tilt=(0, 0)):
        """A twig: `pts` in metres."""
        a = np.zeros((self.h, self.w), np.uint8)
        p = np.array(pts) * self.ppm
        for i in range(len(p) - 1):
            r = (r0 + (r1 - r0) * i / max(1, len(p) - 1)) * self.ppm
            cv2.line(a, tuple((p[i] * 8).astype(int)), tuple((p[i + 1] * 8).astype(int)), 255, max(1, int(round(r * 2))), cv2.LINE_AA, 3)
        a = a.astype(np.float32) / 255
        self.lay(np.broadcast_to(np.array(colour, np.float32), self.c.shape), a, np.broadcast_to(np.array(tilt, np.float32), self.n.shape), shade)

    def done(self):
        f = lambda i: cv2.resize(i, (CW, CH), interpolation=cv2.INTER_AREA)
        a = f(self.a)
        c = f(self.c) / np.maximum(a, 1e-3)[..., None]
        n = f(self.n) / np.maximum(a, 1e-3)[..., None]
        n = np.dstack([n, np.ones_like(a)])
        n = np.where(a[..., None] > 0.02, n / np.linalg.norm(n, axis=2, keepdims=True), (0, 0, 1))
        # Nothing on the borders: the cells are neighbours.
        a[:, :2] = a[:, -2:] = a[-2:] = 0
        return np.dstack([bleed(np.clip(c, 0, 1), a), a]), n * 0.5 + 0.5


# ---------------------------------------------------------------- sprays
# ---------------------------------------------------------------- spruce and larch
class Shoot:
    """Needles and wood of one shoot, drawn opaque on a sheet several times finer than the picture: the reduction smooths them."""

    def __init__(self, sheet, rng):
        self.s, self.rng = sheet, rng
        self.c, self.n, self.a = np.zeros_like(sheet.c), np.zeros_like(sheet.n), np.zeros_like(sheet.a)

    def stroke(self, a, b, r, colour, tilt):
        p, q = (tuple(int(round(v * self.s.ppm * 8)) for v in e) for e in (a, b))
        w = max(1, int(round(2 * r * self.s.ppm)))
        cv2.line(self.c, p, q, tuple(float(v) for v in colour), w, cv2.LINE_8, 3)
        cv2.line(self.n, p, q, tuple(float(v) for v in tilt), w, cv2.LINE_8, 3)
        cv2.line(self.a, p, q, 1.0, w, cv2.LINE_8, 3)

    def wood(self, pts, r0, r1, colour):
        for i in range(len(pts) - 1):
            t = i / max(1, len(pts) - 1)
            r = r0 + (r1 - r0) * t
            d = norm2(pts[i + 1] - pts[i])
            for side, light in ((0, 0.86), (-0.45, 1.12), (0.45, 0.62)):
                o = np.array([-d[1], d[0]]) * side * r
                self.stroke(pts[i] + o, pts[i + 1] + o, r if side == 0 else r * 0.35, colour * light * self.rng.uniform(0.85, 1.12), (side, 0))

    def done(self, shade=0.55):
        self.s.lay(self.c, self.a, self.n, shade)


norm2 = lambda v: v / max(np.hypot(*v), 1e-9)


def bent(foot, angle, long, bend, n=12):
    """A line in the picture from `foot`, `angle` from the way down, that turns by `bend` radians."""
    a = angle + bend * np.linspace(0, 1, n)
    return foot + np.concatenate([[[0, 0]], np.cumsum(np.stack([np.sin(a), np.cos(a)], 1)[:-1] * long / (n - 1), 0)])


def along(pts, t):
    x = np.clip(t, 0, 1) * (len(pts) - 1)
    i = min(int(x), len(pts) - 2)
    return pts[i] + (pts[i + 1] - pts[i]) * (x - i), norm2(pts[i + 1] - pts[i])


def spruce_shoot(s, rng, pts, r, fresh, old, thick=1.0):
    """Needles all round the twig, most on its upper side, pointing forward: 13 to 19 mm, four-sided, stiff."""
    long = np.linalg.norm(np.diff(pts, axis=0), axis=1).sum()
    m = max(10, int(long * (1500 if not old else 950) * thick))
    t = (np.arange(m) + rng.random(m)) / m
    turn = rng.uniform(-np.pi, np.pi, m) * 0.93
    k = Shoot(s, rng)
    order = np.argsort(np.cos(turn))
    drawn = False
    wood = rgb(118, 84, 54) if not old else rgb(98, 82, 68)
    for i in order:
        deep = np.cos(turn[i])
        if deep > -0.15 and not drawn:
            k.wood(pts, r, r * 0.6, wood)
            drawn = True
        o, d = along(pts, t[i])
        side = np.array([-d[1], d[0]])
        open_ = np.radians(rng.normal(54, 8)) * (1 - 0.72 * max(0, (t[i] - 0.86) / 0.14))
        n = rng.uniform(0.0125, 0.0185) * (1 - 0.25 * max(0, (t[i] - 0.9) / 0.1))
        v = d * np.cos(open_) + side * np.sin(turn[i]) * np.sin(open_)
        bow = d * 0.12 * n
        light = (0.46 + 0.54 * (deep + 1) / 2) * rng.uniform(0.80, 1.20)
        green = rgb(72, 92, 58) if rng.random() < 0.55 else rgb(62, 86, 60)
        tip = np.clip((t[i] - 0.55) / 0.45, 0, 1) * fresh
        c = green * (1 - tip) + rgb(112, 132, 72) * tip
        if old:
            c = (c + rgb(92, 92, 54)) / 2 if rng.random() < 0.8 else rgb(134, 96, 56)
        elif rng.random() < 0.012:
            c = rgb(140, 102, 58)
        tilt = (np.sin(turn[i]) * 0.75 * side[0] + rng.normal() * 0.2, -np.sin(turn[i]) * 0.75 * side[1])
        half = o + v * n * 0.6
        k.stroke(o, half, 0.00058, c * light * 0.9, tilt)
        k.stroke(half, o + v * n + bow, 0.00042, c * light * 1.12, tilt)
    k.done(0.50 if not old else 0.35)


def spruce_spray(k):
    """Side branch of Norway spruce, 42 x 24 cm, seen from above: a twig, its shoots by pairs, shorter towards the end.
    4, 5: ends of the boughs, pale; 6, 7: the shaded side, thin and brown."""
    rng = np.random.default_rng(1500 + k)
    s = Sheet(0.24, 0.42, 512 * 4 / 0.42)
    end, old = k in (4, 5), k >= 6
    axis = bent(np.array([0.12, 0.002]), rng.normal() * 0.03, 0.392, rng.normal() * 0.10, 24)
    axis[:, 0] += 0.12 - axis[:, 0].mean()
    t, side = 0.05 + 0.03 * rng.random(), rng.choice((-1, 1))
    while t < 0.90:
        side = -side
        long = (0.128 * (1 - t) ** 0.62 * min(1, 0.62 + t * 2.4) + 0.012) * rng.uniform(0.72, 1.12)
        if old and rng.random() < 0.25:
            long *= 0.4
        o, d = along(axis, t)
        angle = np.arctan2(d[0], d[1]) + side * np.radians(rng.normal(53, 5))
        p = bent(o, angle, long, -side * rng.uniform(0.10, 0.34))
        for u in np.arange(0.28, 0.80, 0.030 / max(long, 0.03)):
            if long < 0.062 or rng.random() < 0.22:
                continue
            q, e = along(p, u + rng.normal() * 0.03)
            w = rng.choice((-1, 1))
            spruce_shoot(s, rng, bent(q, np.arctan2(e[0], e[1]) + w * np.radians(rng.normal(48, 6)), long * rng.uniform(0.22, 0.38) * (1.2 - u), -w * 0.2, 6), 0.0007, 0.5 + 0.4 * end, old, 0.9)
        spruce_shoot(s, rng, p, 0.0010, 0.42 + 0.45 * end, old)
        t += rng.uniform(0.026, 0.046) * (1.35 if old else 1)
    spruce_shoot(s, rng, axis, 0.0019, 0.30 + 0.45 * end, old, 0.85)
    return s.done()


def pine_spray(k):
    """Shoot of Scots pine, 21 x 9.5 cm: a round brush of stiff paired needles of four to five centimetres that point forward,
    darker towards the wood. 4, 5: ends with their orange buds; 6, 7: third year, thin and yellowish."""
    rng = np.random.default_rng(1700 + k)
    s = Sheet(0.095, 0.21, 512 * 4 / 0.21)
    end, old = k in (4, 5), k >= 6
    axis = bent(np.array([0.0475, 0.001]), rng.normal() * 0.02, 0.168 if end else 0.206, rng.normal() * 0.05, 24)
    axis[:, 0] += 0.0475 - axis[:, 0].mean()
    m = 330 if old else 620
    t = rng.uniform(-0.16, 1, m)
    turn = rng.uniform(-np.pi, np.pi, m)
    b = Shoot(s, rng)
    drawn = False
    for i in np.argsort(np.cos(turn)):
        deep = np.cos(turn[i])
        if deep > -0.1 and not drawn:
            b.wood(axis, 0.0021, 0.0015, rgb(150, 116, 74))
            drawn = True
        o, d = along(axis, max(t[i], 0))
        o = o + d * min(t[i], 0) * 0.2
        side = np.array([-d[1], d[0]])
        open_ = np.radians(rng.normal(40 if not old else 52, 9)) * (1 - 0.55 * np.clip((t[i] - 0.8) / 0.2, 0, 1) * end)
        n = rng.normal(0.044, 0.004) * (0.85 if old else 1)
        v = d * np.cos(open_) + side * np.sin(turn[i]) * np.sin(open_)
        light = (0.42 + 0.58 * (deep + 1) / 2) * rng.uniform(0.80, 1.20)
        c = rgb(78, 104, 70) if rng.random() < 0.6 else rgb(88, 110, 62)
        if old:
            c = rgb(108, 112, 60) if rng.random() < 0.8 else rgb(150, 112, 60)
        elif rng.random() < 0.015:
            c = rgb(150, 116, 62)
        tilt = (np.sin(turn[i]) * 0.8 * side[0] + rng.normal() * 0.18, -np.sin(turn[i]) * 0.8 * side[1])
        bow = side * rng.normal() * 0.0035
        for pair in (-1, 1):
            q = o + side * pair * 0.0003
            half = q + v * n * 0.5 + bow * 0.6
            tip = q + v * n + np.array([-v[1], v[0]]) * pair * 0.0014
            b.stroke(o, half, 0.00046, c * light * 0.72, tilt)
            b.stroke(half, tip, 0.00036, c * light * 1.18, tilt)
    if end:
        o, d = along(axis, 1)
        for j in range(3):
            a = np.arctan2(d[0], d[1]) + (j - 1) * 0.32
            b.stroke(o, o + np.array([np.sin(a), np.cos(a)]) * (0.012 if j == 1 else 0.010), 0.0010, rgb(176, 112, 62) * rng.uniform(0.9, 1.1), (0, 0))
    b.done(0.45)
    return s.done()


def larch_spray(k):
    """Side branch of larch late in October, 42 x 24 cm: thin straw-coloured twigs, a rosette of soft needles on each spur.
    0 to 5: gold, more or less green; 6, 7: half bare."""
    rng = np.random.default_rng(1600 + k)
    s = Sheet(0.24, 0.42, 512 * 4 / 0.42)
    bare, green = k >= 6, (0.15, 0.35, 0.05, 0.25, 0.10, 0.45, 0.05, 0.05)[k]
    axis = bent(np.array([0.12, 0.002]), rng.normal() * 0.04, 0.392, rng.normal() * 0.18, 24)
    axis[:, 0] += 0.12 - axis[:, 0].mean()
    twigs = []
    t, side = 0.08, rng.choice((-1, 1))
    while t < 0.88:
        side = side if rng.random() < 0.25 else -side
        o, d = along(axis, t)
        long = (0.125 * (1 - t) ** 0.6 + 0.02) * rng.uniform(0.45, 1.1)
        twigs.append((bent(o, np.arctan2(d[0], d[1]) + side * np.radians(rng.normal(50, 9)), long, -side * rng.uniform(0, 0.5)), 0.0009))
        t += rng.uniform(0.045, 0.095)
    twigs.append((axis, 0.0017))
    for p, r in twigs:
        long = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
        at = np.arange(0.008, long, 0.0125) / long
        w = Shoot(s, rng)
        w.wood(p, r, r * 0.55, rgb(176, 140, 92))
        w.done(0.3)
        for u in list(at) + [1.0]:
            if rng.random() < (0.55 if bare else 0.05):
                continue
            o, d = along(p, u + rng.normal() * 0.2 * 0.0125 / long)
            g = np.clip(green + rng.normal() * 0.18, 0, 1)
            tone = (rgb(214, 158, 52) * (1 - g) + rgb(168, 160, 66) * g) * rng.uniform(0.80, 1.10)
            if rng.random() < 0.12:
                tone = rgb(186, 116, 44)
            f = Shoot(s, rng)
            m = rng.integers(20, 32)
            for a, deep in zip(rng.uniform(0, 2 * np.pi, m), np.sort(rng.uniform(0, 1, m))):
                n = rng.uniform(0.016, 0.027) * (0.35 + 0.65 * np.sqrt(1 - (deep * 0.95) ** 2))
                v = np.array([np.sin(a), np.cos(a)]) + d * 0.35 + np.array([0, 0.25])
                v = norm2(v)
                c = tone * (0.55 + 0.50 * deep) * rng.uniform(0.85, 1.15)
                f.stroke(o, o + v * n, 0.00042, c, (v[0] * 0.7, -v[1] * 0.7))
            f.done(0.30)
    return s.done()


ovate = lambda q: 0.96 * np.sin(np.pi * q ** 0.86) ** 0.72 * (1 - 0.35 * ss(0.78, 1, q))
lance = lambda q: 0.95 * np.sin(np.pi * np.clip(q, 0, 1) ** 0.72) ** 0.75 * (1 - 0.55 * ss(0.45, 1, q))
BEECH = [  # fresh side, dry edge, share of dry blade
    ((158, 98, 50), (118, 70, 42), 0.45), ((172, 116, 56), (138, 84, 46), 0.35), ((140, 84, 48), (100, 62, 42), 0.50), ((176, 138, 60), (150, 92, 46), 0.35),
    ((150, 140, 60), (160, 104, 50), 0.42), ((168, 106, 52), (120, 74, 44), 0.40), ((126, 78, 48), (92, 60, 42), 0.50), ((184, 150, 66), (158, 98, 48), 0.28),
]
WILLOW = [
    ((98, 124, 72), (146, 140, 74), 0.08), ((112, 138, 84), (156, 148, 78), 0.08), ((88, 112, 66), (136, 130, 70), 0.08), ((126, 146, 104), (148, 148, 96), 0.05),
    ((120, 140, 98), (158, 146, 76), 0.08), ((168, 154, 66), (150, 118, 54), 0.25),
]


def beech_spray(k):
    """Twig of beech, 30 x 18.6 cm: it bends at each leaf, the leaves lie flat to the left and to the right."""
    rng = np.random.default_rng(700 + k)
    s = Sheet(0.186, 0.300, 3400)
    n = rng.integers(8, 11)
    at = np.linspace(0.03, 0.225, n) + rng.normal(size=n) * 0.004
    x = 0.093 + np.cumsum(np.where(np.arange(n) % 2, 1, -1) * 0.0035) + rng.normal(size=n) * 0.0015
    pts = [(0.093, 0.001)] + list(zip(x, at))
    s.line(pts, 0.0017, 0.0008, rgb(96, 74, 60), 0)
    order = rng.permutation(n)
    mood = rng.integers(8)
    for i in order:
        spec = BEECH[(mood + rng.integers(0, 3)) % 8]
        pic = leaf(rng, ovate, 7, 0.20, *spec, (190, 146, 86), wavy=0.03)
        end = i == n - 1
        turn = rng.normal(0, 0.15) if end else (1 if i % 2 else -1) * np.radians(rng.normal(52, 10))
        long = rng.uniform(0.060, 0.080)
        thin = rng.uniform(0.62, 1.0)  # seen more or less from the side
        s.blade(pic, (x[i], at[i]), turn, long, long * 0.66 * thin, rng.uniform(0.82, 1.12), rng.normal(size=2) * 0.28)
        s.line([(x[i], at[i]), (x[i] + np.sin(turn) * 0.006, at[i] + np.cos(turn) * 0.006)], 0.0009, 0.0007, rgb(120, 86, 58), 0)
    return s.done()


def willow_spray(k):
    """Length of hanging shoot, 52 x 11 cm: narrow leaves that leave it by turns and fall along it. 6, 7: the end of a shoot."""
    rng = np.random.default_rng(900 + k)
    s = Sheet(0.112, 0.520, 3000)
    end = k >= 6
    last = 0.40 if end else 0.52
    axis = lambda u: 0.056 + 0.0035 * np.sin(u * 14 + k * 1.7)
    pts = [(axis(u), u) for u in np.linspace(0.0, last, 40)]
    n = 24 if end else 27
    feet = np.sort(rng.uniform(0.0, last - (0.02 if end else 0.015), n))
    # Leaves of the length above reach into this one: the curtain has no joints.
    feet = np.concatenate([feet, rng.uniform(-0.06, 0.0, 0 if end else 3)])
    turn = 0
    for j in rng.permutation(len(feet)):
        turn += 1
        spec = WILLOW[rng.choice(6, p=(0.26, 0.24, 0.20, 0.12, 0.10, 0.08))]
        pic = leaf(rng, lance, 0, 0, *spec, (170, 172, 120), w=80, h=480)
        a = (1 if turn % 2 else -1) * np.radians(rng.uniform(7, 34))
        long = rng.uniform(0.080, 0.118) * (0.75 if end and feet[j] > last * 0.7 else 1)
        long = min(long, 0.505 - feet[j]) if feet[j] < 0.46 else 0.505 - feet[j]
        if long < 0.03:
            continue
        s.blade(pic, (axis(feet[j]), max(feet[j], 0.002)), a, long, rng.uniform(0.0105, 0.0150) * rng.uniform(0.55, 1), rng.uniform(0.78, 1.14), rng.normal(size=2) * 0.30)
        if turn == len(feet) // 2:
            s.line(pts, 0.0011, 0.0009 if not end else 0.0005, rgb(150, 138, 66), 0.35)
    return s.done()


round_ = lambda q: 0.97 * np.sin(np.pi * np.clip(q, 0, 1) ** 0.94) ** 0.52 * (1 - 0.45 * ss(0.74, 1, q))
kite = lambda q: 0.98 * np.minimum(ss(-0.02, 0.26, q), (1 - q) / 0.70) ** 0.92
oval = lambda q: 0.94 * np.sin(np.pi * np.clip(q, 0, 1) ** 0.90) ** 0.75
# October, before the page tints them: green blades that yellow from the edge, one in ten already gold.
GREEN = [((122, 140, 62), (150, 138, 62), 0.10), ((134, 148, 66), (162, 146, 64), 0.15), ((110, 130, 58), (140, 132, 60), 0.08),
         ((148, 152, 68), (170, 146, 62), 0.20), ((128, 142, 70), (150, 124, 58), 0.14), ((170, 158, 70), (164, 124, 58), 0.28)]


def green(rng):
    return GREEN[rng.choice(6, p=(0.24, 0.22, 0.22, 0.14, 0.10, 0.08))]


def palm(rng, fresh, dry, share, vein, w=360, h=360):
    """Leaf of sycamore maple, foot at the top: five pointed lobes from one point, toothed, a vein in each."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    px, py = (x / w - 0.5) * 2, (y / h - 0.30) * 2
    inside, veins = np.full((h, w), -1, np.float32), np.zeros((h, w), np.float32)
    for deg, long, fat in ((0, 1.30, 0.34), (52, 1.08, 0.30), (-52, 1.08, 0.30), (112, 0.66, 0.24), (-112, 0.66, 0.24)):
        a = np.radians(deg + rng.normal() * 4)
        long = long * rng.uniform(0.93, 1.03)
        u, v = (px * np.sin(a) + py * np.cos(a)) / long, px * np.cos(a) - py * np.sin(a)
        q = np.clip(u, 0, 1)
        tooth = 1 + 0.10 * np.abs(((q * 5.5 + 0.2 * np.sign(v)) % 1) * 2 - 1)
        half = fat * tooth * np.where(q < 0.52, 0.72 + 0.28 * np.sin(np.pi * q / 1.04), np.maximum(1 - (q - 0.52) / 0.48, 0) ** 0.78)
        inside = np.maximum(inside, np.where((u > -0.04) & (u < 1), half - np.abs(v), -1))
        veins = np.maximum(veins, np.exp(-(v / (0.020 * (1.2 - q))) ** 2) * ((u > 0) & (u < 0.96)))
        d = np.abs(((u - 0.55 * np.abs(v) / long) * 6) % 1 - 0.5)
        veins = np.maximum(veins, 0.45 * np.exp(-((0.5 - d) / 0.05) ** 2) * (np.abs(v) < half) * (u > 0.15) * (u < 0.9))
    n = lambda fx, fy: cv2.resize(noise(rng, fx, fy, 128, 256).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    n1, n2, n3 = n(3, 3), n(9, 9), n(50, 50)
    edge = 1 - np.clip(inside / 0.22, 0, 1)
    dryness = ss(1.05 - share * 1.5, 1.45 - share * 1.1, edge * 0.85 + 0.30 * n1 + 0.16 * n2)
    col = np.broadcast_to(rgb(*fresh), (h, w, 3)) * (1 + 0.09 * n1 + 0.05 * n3)[..., None]
    col = mix(col, np.broadcast_to(rgb(*dry), col.shape), dryness)
    # Tar spots: every maple of the valley has them.
    spot = np.zeros((h, w), np.float32)
    for _ in range(rng.integers(0, 6)):
        cv2.circle(spot, (int(rng.uniform(0.25, 0.75) * w), int(rng.uniform(0.3, 0.75) * h)), int(rng.uniform(4, 10)), 1.0, -1, cv2.LINE_AA)
    col = mix(col, np.broadcast_to(rgb(52, 44, 32), col.shape), spot * 0.85)
    col = mix(col, np.broadcast_to(rgb(*vein), col.shape), veins * 0.55)
    return np.dstack([np.clip(col, 0, 1), ss(-0.008, 0.008, inside), 0.8 * np.minimum(np.clip(inside, 0, 1) / 0.12, 1) - 1.6 * veins + 0.2 * n3]).astype(np.float32)


def feather(s, rng, foot, way, long, pairs, size, outline, slim, last=1.0, veins=9):
    """A compound leaf: leaflets two by two along a stalk, one at its end."""
    bow = rng.normal() * 0.35
    pts, p, a = [np.array(foot, float)], np.array(foot, float), way
    for _ in range(24):
        a += bow / 24
        p = p + np.array([np.sin(a), np.cos(a)]) * long / 24
        pts.append(p)
    pts = np.array(pts)
    s.line(pts, 0.0011, 0.0006, rgb(138, 140, 78), 0.25)
    dirs = way + bow * np.linspace(0, 1, 25)
    mood = green(rng)
    todo = [(24, 0.0, last)] + [(int(24 * (0.24 + 0.68 * i / max(1, pairs - 1))), side, 1 - 0.26 * abs(i / max(1, pairs - 1) - 0.55) * 2) for i in range(pairs) for side in (-1, 1)]
    for j in rng.permutation(len(todo)):
        at, side, big = todo[j]
        pic = leaf(rng, outline, veins, 0.22, *(mood if rng.random() < 0.65 else green(rng)), (168, 172, 96), w=140, h=320, wavy=0.03)
        angle = dirs[at] + side * np.radians(rng.normal(56, 8)) + rng.normal() * 0.06
        l = size * big * rng.uniform(0.86, 1.08)
        s.blade(pic, pts[at], angle, l, l * slim * rng.uniform(0.62, 1.0), rng.uniform(0.80, 1.12), rng.normal(size=2) * 0.28)


def ash_spray(k):
    """0 to 3: end of a twig of ash, 31 x 17 cm, three leaves of nine to eleven narrow leaflets. 4 to 7: a leaf of walnut, 40 x 24 cm."""
    rng = np.random.default_rng(1500 + k)
    if k < 4:
        s = Sheet(0.170, 0.310, 3300)
        for at, way, long in ((0.004, -0.42, 0.185), (0.010, 0.44, 0.190), (0.012, rng.normal() * 0.1, 0.235)):
            feather(s, rng, (0.085, at), way + rng.normal() * 0.08, long * rng.uniform(0.92, 1.04), rng.integers(5, 7), 0.072, lance, 0.34, 1.05, 10)
        s.line([(0.085, 0), (0.085, 0.013)], 0.0024, 0.0020, rgb(112, 108, 84), 0.2)
    else:
        s = Sheet(0.240, 0.400, 2600)
        feather(s, rng, (0.120, 0.002), rng.normal() * 0.08, 0.255, 3, 0.128, oval, 0.58, 1.15, 11)
    return s.done()


def birch_spray(k):
    """Hanging twig of birch, 31 x 15.5 cm: small toothed kites on thin stalks."""
    rng = np.random.default_rng(1600 + k)
    s = Sheet(0.155, 0.310, 3600)
    lines = [(np.array([0.0775, 0.0]), rng.normal() * 0.06, 0.270)]
    for i in range(rng.integers(2, 4)):
        lines.append((np.array([0.0775, 0.02 + 0.055 * i + rng.uniform(0, 0.02)]), (1 if (i + k) % 2 else -1) * rng.uniform(0.42, 0.62), rng.uniform(0.09, 0.13)))
    feet = []
    for o, way, long in lines:
        pts = [o + np.array([np.sin(way * (1 - 0.5 * u)), np.cos(way * (1 - 0.5 * u))]) * long * u for u in np.linspace(0, 1, 14)]
        s.line(pts, 0.0011, 0.0005, rgb(92, 62, 50), 0)
        n = int(long / 0.0165)
        for i in range(n):
            u = (i + 0.7) / n
            p = pts[int(u * 13)]
            feet.append((p, way + (1 if i % 2 else -1) * rng.uniform(0.45, 1.15)))
        feet.append((pts[-1], way * 0.5))
    for j in rng.permutation(len(feet)):
        p, a = feet[j]
        pic = leaf(rng, kite, 6, 0.30, *green(rng), (172, 172, 92), w=200, h=260, wavy=0.05)
        q = p + np.array([np.sin(a), np.cos(a)]) * 0.011
        s.line([p, q], 0.0005, 0.0005, rgb(140, 136, 76), 0)
        l = min(rng.uniform(0.036, 0.050), 0.305 - q[1])
        if l > 0.02:
            s.blade(pic, q, a * 0.75, l, l * 0.80 * rng.uniform(0.5, 1), rng.uniform(0.80, 1.14), rng.normal(size=2) * 0.32)
    return s.done()


def maple_spray(k):
    """0 to 3: end of a twig of sycamore maple, 36 x 26 cm. 4 to 7: twig of hazel, 27 x 19 cm, round leaves by turns."""
    rng = np.random.default_rng(1700 + k)
    if k < 4:
        s = Sheet(0.260, 0.360, 2600)
        s.line([(0.13, 0), (0.13, 0.19)], 0.0022, 0.0014, rgb(118, 96, 72), 0)
        todo = [(0.012, -1, 0.95), (0.020, 1, 0.95), (0.072, -1, 0.80), (0.078, 1, 0.80), (0.150, -1, 0.55), (0.154, 1, 0.55), (0.186, -1, 0.14), (0.190, 1, 0.30)]
        for at, side, way in todo[: rng.integers(7, 9)]:
            a = side * way * rng.uniform(0.85, 1.12)
            stalk = rng.uniform(0.045, 0.066)
            q = np.array([0.13 + np.sin(a) * stalk, at + np.cos(a) * stalk])
            s.line([(0.13, at), q], 0.0010, 0.0008, rgb(150, 104, 72), 0.2)
            l = min(rng.uniform(0.104, 0.132), 0.36 - 0.006 - q[1] + 0.03)
            back = np.array([np.sin(a), np.cos(a)]) * l * 0.27  # the stalk joins the blade inside its picture
            s.blade(palm(rng, *green(rng), (176, 172, 96)), q - back, a, l, l * 1.05 * rng.uniform(0.70, 1), rng.uniform(0.82, 1.12), rng.normal(size=2) * 0.26)
        return s.done()
    s = Sheet(0.190, 0.270, 3300)
    n = rng.integers(6, 8)
    at = np.linspace(0.015, 0.185, n)
    x = 0.095 + np.where(np.arange(n) % 2, 1, -1) * 0.004
    s.line([(0.095, 0)] + list(zip(x, at)), 0.0016, 0.0008, rgb(120, 96, 66), 0)
    for i in rng.permutation(n):
        a = rng.normal(0, 0.15) if i == n - 1 else (1 if i % 2 else -1) * np.radians(rng.normal(58, 10))
        l = min(rng.uniform(0.064, 0.086), 0.262 - at[i])
        s.blade(leaf(rng, round_, 8, 0.24, *green(rng), (172, 172, 96), wavy=0.05, w=260, h=320), (x[i], at[i]), a, l, l * 0.86 * rng.uniform(0.62, 1), rng.uniform(0.80, 1.12), rng.normal(size=2) * 0.28)
    return s.done()


# ---------------------------------------------------------------- barks
def furrows(rng, count, sway, long, slim):
    """Furrows that run up the trunk, part and meet again around long diamonds: 0 at their bottom, 1 on the crest of the ridges.

    Two families of `count` lines, each swaying on its own over 1/`long` of the height; `slim`: how sharp the ridges are.
    """
    x = np.arange(W)[None] / W * count
    bank = []
    for part in (0.0, 0.5):
        phase = x + part + sway * noise(rng, count * 0.45, long) + 0.055 * noise(rng, count * 2.2, long * 5) + 0.025 * noise(rng, count * 7, long * 16)
        bank.append(2 * np.abs(phase - np.round(phase)))
    # One family fades here and there, where a ridge stays whole over a hand or two.
    bank[1] = np.minimum(1, bank[1] + 0.9 * ss(0.1, 1.1, noise(rng, count * 0.6, long * 0.8)))
    return np.minimum(*bank) ** slim


def ridged(rng, high, crest, foot, moss):
    """Colours of a furrowed bark: crests bleached and split along their fibres, sides darker, bottoms nearly black."""
    fibre, grain = noise(rng, 190, 16), noise(rng, 150, 110)
    steps = noise(rng, 34, 60)  # the crest breaks across into short plates
    height = 2.3 * ss(0.0, 0.85, high) + ss(0.35, 0.8, high) * (0.20 * fibre + 0.30 * np.minimum(steps, 0.6)) + 0.10 * grain
    light = 0.42 + 0.58 * ss(0.05, 0.60, high)
    col = mix(np.broadcast_to(foot, (H, W, 3)), np.broadcast_to(crest, (H, W, 3)), ss(0.10, 0.75, high))
    col = col * (light * (1 + 0.075 * fibre + 0.055 * grain + 0.05 * noise(rng, 5, 7)))[..., None]
    split = np.exp(-(np.abs(steps + 0.3 * fibre) / 0.10) ** 2) * ss(0.4, 0.8, high) * ss(-0.2, 1.0, noise(rng, 16, 22))
    col = col * (1 - 0.34 * split)[..., None]
    col = mix(col, np.broadcast_to(moss, col.shape), ss(1.0, 2.6, noise(rng, 5, 8) + 0.35 * noise(rng, 60, 90)) * 0.45 * (0.3 + 0.7 * light))
    return col, height - 0.5 * split


def ash_bark():
    """Ash and walnut: a net of rounded grey ridges, three centimetres apart, around long diamonds."""
    rng = np.random.default_rng(53)
    col, height = ridged(rng, furrows(rng, 12, 0.19, 4.0, 0.55), rgb(114, 107, 95), rgb(80, 72, 61), rgb(104, 110, 78))
    return lichen(rng, col, height, 0.022, rgb(144, 146, 130), rgb(122, 128, 92))


def birch_bark():
    """White paper with dark lenticels lying across, curls that peel, black cracks in diamonds."""
    rng = np.random.default_rng(59)
    grain, bands = noise(rng, 40, 260), noise(rng, 2.5, 26)
    col = mix(np.broadcast_to(rgb(206, 202, 192), (H, W, 3)), np.broadcast_to(rgb(176, 166, 152), (H, W, 3)), ss(-0.6, 1.8, bands + 0.5 * noise(rng, 5, 60)))
    col = col * (1 + 0.035 * grain)[..., None]
    height = 0.10 * grain + 0.22 * bands
    dash = np.zeros((H, W), np.float32)
    for _ in range(520):
        x, y, l = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(0.008, 0.055) * W * rng.uniform(0.6, 2.2)
        for ox in (-W, 0, W):
            cv2.line(dash, (int((x + ox - l) * 8), int(y * 8)), (int((x + ox + l) * 8), int((y + rng.normal()) * 8)), float(rng.uniform(0.45, 1)), int(rng.integers(2, 7)), cv2.LINE_AA, 3)
    dash = cv2.GaussianBlur(dash, (0, 0), 1.0)
    col = mix(col, np.broadcast_to(rgb(74, 62, 54), col.shape), dash * 0.80)
    peel = ss(1.25, 1.45, noise(rng, 3, 18) + 0.25 * noise(rng, 30, 90))
    col = mix(col, np.broadcast_to(rgb(184, 142, 112), col.shape), peel * 0.55)
    warp = (30 * noise(rng, 12, 14), 46 * noise(rng, 12, 14))
    d, v = cells(rng, 34, 1.0, 1.9, warp)
    crack = ss(0.80, 0.86, v) * ss(4, 26, d) * ss(-0.9, 0.5, noise(rng, 26, 14))
    col = mix(col, np.broadcast_to(rgb(46, 42, 38), col.shape), crack * 0.90)
    height += 0.5 * dash - 0.4 * peel + crack * (0.9 + 0.9 * noise(rng, 50, 24))
    return lichen(rng, col, height, 0.02, rgb(150, 152, 138), rgb(120, 128, 96))


def maple_bark():
    """Sycamore maple and hazel: grey-brown, thin scales that lift along their sides, longer than broad; a little lichen."""
    rng = np.random.default_rng(61)
    warp = (20 * noise(rng, 14, 12) + 7 * noise(rng, 50, 60) + 3 * noise(rng, 140, 160), 30 * noise(rng, 10, 12) + 8 * noise(rng, 60, 80))
    d, v = cells(rng, 330, 1.0, 2.6, warp)
    grain, fibre = noise(rng, 130, 150), noise(rng, 170, 22)
    rim = 1 - ss(0.5, 9, d)
    lift = ss(0.30, 0.95, v)
    height = 1.1 * lift * ss(1, 26, d) + 0.5 * v - 1.0 * rim * (0.35 + lift) + 0.14 * grain + 0.10 * fibre + 0.3 * noise(rng, 7, 12)
    col = mix(np.broadcast_to(rgb(112, 104, 92), (H, W, 3)), np.broadcast_to(rgb(92, 85, 75), (H, W, 3)), ss(-1.2, 1.6, noise(rng, 5, 5)))
    col = mix(col, np.broadcast_to(rgb(112, 92, 74), col.shape), (1 - ss(0.05, 0.16, v)) * 0.45)
    col = col * (1 + 0.05 * grain + 0.05 * fibre + 0.12 * (v - 0.5))[..., None] * (1 - 0.52 * rim * (0.30 + 0.70 * lift))[..., None]
    return lichen(rng, col, height, 0.035, rgb(146, 148, 134), rgb(122, 130, 96))


def pine_bark():
    """Thick plates, long and ragged, grey-brown on their crust and red where a scale has gone, between deep dark furrows."""
    rng = np.random.default_rng(41)
    warp = (16 * noise(rng, 9, 14) + 6 * noise(rng, 50, 80), 26 * noise(rng, 9, 14) + 8 * noise(rng, 50, 80))
    d, v = cells(rng, 95, 1.0, 2.7, warp)
    d2, v2 = cells(rng, 1100, 1.0, 2.0, warp)
    gap, fine = 1 - ss(3, 24, d), 1 - ss(0.8, 5, d2)
    grain = noise(rng, 180, 220)
    height = 2.6 * ss(0, 40, d) + 1.0 * v2 + 0.5 * ss(0, 8, d2) + 0.12 * grain
    col = mix(np.broadcast_to(rgb(118, 92, 74), (H, W, 3)), np.broadcast_to(rgb(92, 78, 68), (H, W, 3)), v)
    col = mix(col, np.broadcast_to(rgb(146, 102, 74), col.shape), ss(0.62, 0.95, v2) * 0.75)
    col = mix(col, np.broadcast_to(rgb(126, 116, 104), col.shape), ss(0.0, 0.25, 0.25 - v2) * 0.8)
    col = col * (1 + 0.07 * grain + 0.05 * noise(rng, 70, 90))[..., None]
    col = col * (1 - 0.66 * gap)[..., None] * (1 - 0.34 * fine)[..., None]
    col = mix(col, np.broadcast_to(rgb(70, 44, 34), col.shape), gap * 0.35)
    return lichen(rng, col, height - 1.2 * gap, 0.025, rgb(130, 134, 118), rgb(112, 120, 84))


def spruce_bark():
    """Thin round scales that lift at their edge, grey-brown and reddish under them; grey lichen."""
    rng = np.random.default_rng(53)
    warp = (9 * noise(rng, 12, 14) + 4 * noise(rng, 60, 80), 12 * noise(rng, 12, 14) + 5 * noise(rng, 60, 80))
    d, v = cells(rng, 620, 1.0, 1.35, warp)
    d2, v2 = cells(rng, 2600, 1.0, 1.2, warp)
    gap, fine = 1 - ss(0.5, 9, d), 1 - ss(0.3, 4, d2)
    grain = noise(rng, 170, 210)
    height = 1.5 * ss(0, 16, d) + 0.9 * v + 0.35 * ss(0, 5, d2) + 0.12 * grain
    col = mix(np.broadcast_to(rgb(112, 98, 86), (H, W, 3)), np.broadcast_to(rgb(94, 76, 64), (H, W, 3)), v)
    col = mix(col, np.broadcast_to(rgb(126, 90, 70), col.shape), ss(0.70, 0.98, v2) * 0.6)
    col = col * (1 + 0.07 * grain + 0.06 * noise(rng, 30, 40))[..., None]
    col = col * (1 - 0.55 * gap)[..., None] * (1 - 0.22 * fine)[..., None]
    return lichen(rng, col, height - gap, 0.13, rgb(140, 142, 130), rgb(116, 122, 96))


def larch_bark():
    """Thick reddish plates between long furrows."""
    rng = np.random.default_rng(59)
    warp = (14 * noise(rng, 10, 12) + 5 * noise(rng, 50, 70), 24 * noise(rng, 10, 12) + 7 * noise(rng, 50, 70))
    d, v = cells(rng, 150, 1.0, 2.3, warp)
    d2, v2 = cells(rng, 1500, 1.0, 1.7, warp)
    gap, fine = 1 - ss(2, 20, d), 1 - ss(0.6, 5, d2)
    grain = noise(rng, 180, 220)
    height = 2.2 * ss(0, 32, d) + 0.9 * v2 + 0.4 * ss(0, 7, d2) + 0.12 * grain
    col = mix(np.broadcast_to(rgb(124, 104, 92), (H, W, 3)), np.broadcast_to(rgb(100, 82, 72), (H, W, 3)), v)
    col = mix(col, np.broadcast_to(rgb(148, 98, 82), col.shape), ss(0.6, 0.95, v2) * 0.7)
    col = col * (1 + 0.07 * grain)[..., None] * (1 - 0.60 * gap)[..., None] * (1 - 0.30 * fine)[..., None]
    col = mix(col, np.broadcast_to(rgb(78, 46, 38), col.shape), gap * 0.35)
    return lichen(rng, col, height - 1.1 * gap, 0.08, rgb(138, 140, 124), rgb(118, 124, 88))


def beech_bark():
    """Smooth and grey, finely grained across, a few folds under old limbs, pale crusts and a green film."""
    rng = np.random.default_rng(43)
    fold, grain = noise(rng, 2.5, 42), noise(rng, 70, 260)
    col = mix(np.broadcast_to(rgb(120, 118, 111), (H, W, 3)), np.broadcast_to(rgb(92, 92, 86), (H, W, 3)), ss(-1.2, 1.6, noise(rng, 4, 7) + 0.4 * noise(rng, 14, 26)))
    height = 0.10 * grain + 0.20 * fold * ss(0.3, 1.6, noise(rng, 3, 7)) + 0.25 * noise(rng, 6, 12)
    col = col * (1 + 0.045 * grain + 0.03 * fold)[..., None]
    col = mix(col, np.broadcast_to(rgb(96, 104, 76), col.shape), ss(0.4, 2.2, noise(rng, 5, 8) + 0.3 * noise(rng, 40, 70)) * 0.35)
    crack = np.exp(-(np.abs(noise(rng, 12, 60) + 0.2 * noise(rng, 60, 120)) / 0.03) ** 2) * ss(0.9, 1.8, noise(rng, 5, 10))
    col = col * (1 - 0.30 * crack)[..., None]
    height -= 0.6 * crack
    return lichen(rng, col, height, 0.16, rgb(146, 146, 136), rgb(126, 132, 112))


def willow_bark():
    """Old willow: thick interlaced ridges, grey-brown, split all along the trunk."""
    rng = np.random.default_rng(47)
    col, height = ridged(rng, furrows(rng, 8, 0.22, 3.2, 0.60), rgb(94, 84, 71), rgb(62, 53, 44), rgb(84, 92, 62))
    return lichen(rng, col, height, 0.015, rgb(108, 110, 96), rgb(92, 100, 70))


KINDS = dict(ash=(ash_spray, ash_bark, 6.0), birch=(birch_spray, birch_bark, 5.0), maple=(maple_spray, maple_bark, 5.0),
             pine=(pine_spray, pine_bark, 6.0), beech=(beech_spray, beech_bark, 5.0), willow=(willow_spray, willow_bark, 6.0),
             spruce=(spruce_spray, spruce_bark, 6.0), larch=(larch_spray, larch_bark, 6.0))


# The tones above are those of leaves seen in the light: share of that light that a leaf sends back, against the meadow around.
ALBEDO = dict(ash=(0.60, 0.60, 0.70), birch=(0.60, 0.60, 0.70), maple=(0.60, 0.60, 0.70),
              pine=(0.56, 0.58, 0.66), beech=(0.60, 0.62, 0.74), willow=(0.42, 0.40, 0.46), spruce=(0.95, 0.90, 0.80), larch=(0.88, 0.88, 0.80))


def darker(rgb, share):
    line = np.where(rgb <= 0.04045, rgb / 12.92, ((np.maximum(rgb, 0) + 0.055) / 1.055) ** 2.4) * share
    return np.where(line <= 0.0031308, line * 12.92, 1.055 * np.maximum(line, 1e-9) ** (1 / 2.4) - 0.055)


def litter(out):
    """Eight fallen leaves of beech, one per cell of 128 x 256 pixels, for the carpet around the cupule stone."""
    alb, nor = np.zeros((512, 512, 4)), np.full((512, 512, 3), (0.5, 0.5, 1.0))
    tones = [((150, 92, 54), (112, 70, 46), 0.4), ((166, 104, 62), (120, 76, 48), 0.35), ((132, 80, 52), (98, 62, 44), 0.5), ((176, 124, 82), (134, 88, 56), 0.35),
             ((158, 92, 50), (108, 64, 42), 0.3), ((142, 104, 82), (110, 80, 64), 0.4), ((196, 170, 62), (166, 112, 50), 0.3), ((120, 74, 50), (90, 58, 44), 0.5)]
    for k, spec in enumerate(tones):
        a = leaf(np.random.default_rng(1200 + k), ovate, 7, 0.20, *spec, (196, 156, 104), wavy=0.03)
        small = lambda i: cv2.resize(i, (128, 256), interpolation=cv2.INTER_AREA)
        a = np.dstack([small(a[..., :3] * a[..., 3:4]), small(a[..., 3:])])
        y, x = (k // 4) * 256, (k % 4) * 128
        alb[y:y + 256, x:x + 128] = np.dstack([bleed(a[..., :3] / np.maximum(a[..., 3:4], 1e-3), a[..., 3]), a[..., 3]])
        nor[y:y + 256, x:x + 128] = normal(a[..., 4] * a[..., 3], 1.6, wrap=False)
    alb[..., :3] = darker(alb[..., :3], np.array(ALBEDO["beech"]))
    save(out / "leaf_litter.webp", alb, 88)
    save(out / "leaf_litter_normal.webp", nor, 78)


def make(kind, out):
    spray, bark, relief = KINDS[kind]
    alb, nor = np.zeros((CH * 2, CW * 4, 4)), np.full((CH * 2, CW * 4, 3), (0.5, 0.5, 1.0))
    for k in range(8):
        c, n = spray(k)
        y, x = (k // 4) * CH, (k % 4) * CW
        alb[y:y + CH, x:x + CW], nor[y:y + CH, x:x + CW] = c, n
    alb[..., :3] = darker(alb[..., :3], np.array(ALBEDO[kind]))
    save(out / f"tree_{kind}_leaf.webp", alb, 88)
    save(out / f"tree_{kind}_leaf_normal.webp", nor, 78)
    col, height = bark()
    low = cv2.GaussianBlur(cv2.copyMakeBorder(height.astype(np.float32), 40, 40, 40, 40, cv2.BORDER_WRAP), (0, 0), 9)[40:-40, 40:-40]
    col = np.clip(col * (1 + 0.16 * np.clip(height - low, -2.2, 1.0))[..., None], 0, 1)
    save(out / f"tree_{kind}_bark.webp", col, 82)
    save(out / f"tree_{kind}_bark_normal.webp", normal(height, relief), 60)


if __name__ == "__main__":
    from multiprocessing import Pool
    names = [a for a in sys.argv[1:] if a in KINDS] or list(KINDS)
    where = [a for a in sys.argv[1:] if a not in KINDS]
    out = Path(where[0]) if where else Path(__file__).resolve().parents[2] / "assets/textures"
    out.mkdir(parents=True, exist_ok=True)
    with Pool(4) as p:
        p.starmap(make, [(k, out) for k in names], chunksize=1)
    if "beech" in names:
        litter(out)
