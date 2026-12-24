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
def pine_spray(k):
    """Shoot of Scots pine, 20 x 11.5 cm: pairs of twisted needles of five to six centimetres. 4, 5: end tufts; 6, 7: third year."""
    rng = np.random.default_rng(500 + k)
    s = Sheet(0.132, 0.205, 6400)
    end, old = k in (4, 5), k >= 6
    axis = lambda t: np.array([0.066 + 0.004 * np.sin(t * 3 + k), 0.002 + t * 0.205])
    top = 0.40 if end else 0.99
    count = 250 if end else 120 if old else 190
    t = rng.uniform(0.0, 1, count) ** (0.8 if end else 1) * top
    depth = np.sort(rng.uniform(-1, 1, count))  # back to front
    twig = [axis(u) for u in np.linspace(0, top, 14)]
    drawn = False
    for i in range(count):
        if depth[i] > 0 and not drawn:
            s.line(twig, 0.0030 if old else 0.0025, 0.0016, rgb(104, 82, 52) if old else rgb(126, 104, 60), 0.4)
            drawn = True
        around = np.arcsin(np.clip(depth[i], -1, 1)) + (np.pi if rng.random() < 0.5 else 0)
        open_ = np.radians(np.clip(rng.normal(50 if not old else 62, 15), 12, 88)) * (1 - 0.75 * max(0, t[i] / top - 0.75) / 0.25 * end)
        out = np.cos(around) * np.sin(open_)  # to the side; the rest comes towards the eye or away
        long = rng.normal(0.054, 0.006) * (0.85 if old else 1)
        foot = axis(t[i])
        d = np.array([out, np.cos(open_)])
        n = 5
        u = np.linspace(0, 1, n)[:, None]
        bow = np.array([-d[1], d[0]]) * rng.normal() * 0.005
        for pair in (-1, 1):
            q = foot + d * long * u + bow * np.sin(u * np.pi * 0.5) + np.array([-d[1], d[0]]) * pair * 0.0016 * u
            lit = 0.62 + 0.30 * (depth[i] + 1) / 2 + rng.normal() * 0.09
            c = rgb(104, 124, 74) if not old else rgb(116, 120, 62)
            if rng.random() < (0.02 if not old else 0.16):
                c = rgb(158, 124, 62)
            s.line(q, 0.00072, 0.00045, c * lit, 0.25 if i % 8 == 0 else 0, rng.normal(size=2) * 0.30 + (out * 0.5, 0))
    if end:
        s.line([axis(top - 0.01), axis(top + 0.035)], 0.0017, 0.0009, rgb(128, 96, 62), 0.3)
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


# ---------------------------------------------------------------- barks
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
    wob = 0.45 * noise(rng, 16, 14) + 0.14 * noise(rng, 70, 90)
    a, b = np.abs(noise(rng, 11, 2.6) + wob), np.abs(noise(rng, 23, 6) + wob * 0.7)
    deep, small = np.exp(-(a / 0.20) ** 2), np.exp(-(b / 0.11) ** 2)
    grain = noise(rng, 150, 90)
    height = 2.4 * ss(0.0, 0.9, a) + 0.6 * ss(0, 0.5, b) + 0.15 * grain
    col = mix(np.broadcast_to(rgb(90, 80, 68), (H, W, 3)), np.broadcast_to(rgb(66, 57, 48), (H, W, 3)), ss(-1, 1.4, noise(rng, 6, 9)))
    col = col * (1 + 0.08 * grain)[..., None] * (1 - 0.64 * deep)[..., None] * (1 - 0.32 * small)[..., None]
    return lichen(rng, col, height, 0.03, rgb(108, 110, 96), rgb(92, 100, 70))


KINDS = dict(pine=(pine_spray, pine_bark, 6.0), beech=(beech_spray, beech_bark, 5.0), willow=(willow_spray, willow_bark, 6.0))


# The tones above are those of leaves seen in the light: share of that light that a leaf sends back, against the meadow around.
ALBEDO = dict(pine=(0.56, 0.58, 0.66), beech=(0.60, 0.62, 0.74), willow=(0.42, 0.40, 0.46))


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
