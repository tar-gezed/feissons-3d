"""Leaves, petals and flower heads of flower_models.py, painted here (numpy, OpenCV): no outside picture.

  python tools/foliage/flower_textures.py [OUT_DIR]     (default: assets/textures)

flowers.webp: 4 columns of 6 cells with alpha, flowers_normal.webp: their relief. What takes the colour of the flower is painted
in grey, everything else in full colours: the page tints the greys alone (src/foliage/flowers.js). Seen on the panoramas
of October 2024: geraniums l5l04W and V0HAc4, dahlias and zinnias Z48HXH and sDH9N-, hollyhocks _gWUoN, asters IibQbZ.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from orchard_textures import bleed, mix, noise, normal, rgb, save, ss
from wild_textures import feather, leaf, oval, Sheet

C, OS = 512, 2  # size of a cell, oversampling
N = C * OS
Y, X = (np.mgrid[0:N, 0:N].astype(np.float32) + 0.5) / N * 2 - 1


def grain(rng, fx, fy):
    return cv2.resize(noise(rng, fx, fy, 256, 256).astype(np.float32), (N, N), interpolation=cv2.INTER_CUBIC)


def flat(tone):
    return np.broadcast_to(np.array(tone, np.float32), (N, N, 3))


def geranium_leaf(seed, zone):
    """Round leaf held by its middle: scalloped edge, seven to nine veins that fork, brown horseshoe, notch at the stalk."""
    rng = np.random.default_rng(seed)
    r, a = np.hypot(X, Y), np.arctan2(X, Y)  # 0: down, the notch is up
    turn = np.abs(a) / np.pi
    lobes = 0.055 * np.abs(np.sin(a * 4.0 + 0.3)) ** 0.7 + 0.022 * np.abs(np.sin(a * 13 + 1.1 * np.sin(a * 3)))
    edge = 0.86 + lobes + 0.02 * np.sin(a * 2 + seed)
    notch = ss(0.945, 0.985, turn + 0.012 * np.sin(r * 9))
    inside = np.minimum(edge - r, np.where(r > 0.16, (1 - notch) * 0.2, 0.2))
    alpha = ss(-0.004, 0.010, inside)
    veins = np.zeros((N, N), np.float32)
    for k in range(9):
        b = -2.75 + k * 0.6875 + rng.normal() * 0.04
        d = np.abs((a - b + np.pi) % (2 * np.pi) - np.pi)
        veins = np.maximum(veins, np.exp(-(d * r / (0.017 * (1.15 - r * 0.8))) ** 2) * (r < 0.92))
        for side in (-1, 1):
            split = np.maximum(r - 0.42, 0) * 0.42
            d2 = np.abs((a - b - side * split / np.maximum(r, 0.2) + np.pi) % (2 * np.pi) - np.pi)
            veins = np.maximum(veins, 0.75 * np.exp(-(d2 * r / 0.010) ** 2) * ss(0.42, 0.5, r) * (r < 0.93))
    net = np.abs(grain(rng, 22, 22))
    veins = np.maximum(veins, 0.30 * np.exp(-(net / 0.10) ** 2) * ss(0.1, 0.4, r))
    ring = np.exp(-((r - 0.55 - 0.05 * np.cos(a * 9)) / 0.10) ** 2) * (1 - ss(0.80, 0.95, turn))
    broad, fine = grain(rng, 3, 3), grain(rng, 60, 60)
    col = flat(rgb(112, 142, 56)) * (1 + 0.08 * broad + 0.05 * fine)[..., None]
    col = mix(col, flat(rgb(150, 166, 74)), np.clip(0.30 + 0.35 * broad, 0, 0.8) * ss(0.3, 0.9, r))
    col = mix(col, flat(rgb(74, 78, 40)), ring * zone)
    col = mix(col, flat(rgb(164, 176, 96)), veins * 0.42)
    col = mix(col, flat(rgb(168, 148, 66)), ss(0.75, 1.05, r + 0.10 * broad) * 0.35)
    puff = np.clip(net, 0, 1.2) * 0.5 - 1.5 * veins + 0.25 * fine + 0.6 * np.sin(a * 9) * r
    return col, alpha, puff


def petal(seed):
    """Upper face of a petal, foot at the top: fine veins that fan out, foot in the shade. Grey: tinted by the page."""
    rng = np.random.default_rng(seed)
    t = (Y + 1) / 2
    fan = X / (0.35 + 0.65 * t)
    thread = grain(rng, 34, 2.0)
    lines = np.abs(np.sin(fan * 24 + 0.8 * np.sin(t * 5) * fan + 0.25 * thread))
    veins = np.exp(-(lines / 0.20) ** 2) * ss(0.02, 0.2, t) * (1 - ss(0.75, 1.0, t) * 0.7)
    g = 0.86 + 0.10 * t - 0.13 * veins + 0.020 * grain(rng, 70, 70) + 0.025 * grain(rng, 5, 5)
    g = g * mix_(0.62, 1.0, ss(0.0, 0.22, t))
    return np.repeat(np.clip(g, 0, 1)[..., None], 3, 2), np.ones((N, N), np.float32), -1.1 * veins + 0.3 * thread


def mix_(a, b, t):
    return a + (b - a) * t


def stem(seed):
    rng = np.random.default_rng(seed)
    fibre, spot = grain(rng, 40, 2), grain(rng, 24, 24)
    col = flat(rgb(118, 134, 70)) * (1 + 0.07 * fibre + 0.05 * spot)[..., None]
    col = mix(col, flat(rgb(128, 96, 70)), np.clip(0.18 + 0.22 * grain(rng, 3, 4), 0, 0.6))
    return col, np.ones((N, N), np.float32), 0.5 * fibre


def sheet_cell(sheet):
    """A cell from the painter of the tree sprays."""
    f = lambda i: cv2.resize(i, (N, N), interpolation=cv2.INTER_AREA)
    a = f(sheet.a)
    c, n = f(sheet.c) / np.maximum(a, 1e-3)[..., None], f(sheet.n) / np.maximum(a, 1e-3)[..., None]
    return c, a, n


DAHLIA = ((116, 142, 64), (142, 140, 68), 0.12)


def dahlia_leaf():
    """Leaf of dahlia, 20 cm: five to seven broad toothed leaflets."""
    import wild_textures as wt
    rng = np.random.default_rng(41)
    keep = wt.green
    wt.green = lambda r: DAHLIA
    s = Sheet(0.20, 0.21, 4800)
    feather(s, rng, (0.10, 0.002), 0.0, 0.135, 3, 0.085, oval, 0.62, 1.05, 8)
    wt.green = keep
    return sheet_cell(s)


def blade(seed, spec, pairs, slim, tone=1.0):
    """A single leaf that fills the cell from top to bottom."""
    rng = np.random.default_rng(seed)
    pic = leaf(rng, oval, pairs, 0.30, *spec, (150, 162, 92), w=int(N * slim), h=N, wavy=0.02)
    out = np.zeros((N, N, 5), np.float32)
    x0 = (N - pic.shape[1]) // 2
    out[:, x0:x0 + pic.shape[1]] = pic
    return out[..., :3] * tone, out[..., 3], out[..., 4]


def lobed_leaf(seed, deg, fat, tone, w=1.0):
    """Leaf of chrysanthemum or of hollyhock: rounded lobes round a rib, foot at the top."""
    rng = np.random.default_rng(seed)
    t, inside, veins = (Y + 0.94) / 1.86, np.full((N, N), -1.0, np.float32), np.zeros((N, N), np.float32)
    for foot, angle, long, half in deg:
        for side in ((-1, 1) if angle else (1,)):
            a = np.radians(angle * side + rng.normal() * 3)
            px, py = X / w, t - foot
            u, v = (px * 0.5 * np.sin(a) + py * np.cos(a)) / long, px * 0.5 * np.cos(a) - py * np.sin(a)
            q = np.clip(u, 0, 1)
            tooth = 1 + 0.07 * np.abs(((q * 6) % 1) * 2 - 1)
            inside = np.maximum(inside, np.where((u > -0.02) & (u < 1), half * fat * tooth * np.sin(np.pi * np.clip(q * 0.93 + 0.05, 0, 1)) ** 0.55 - np.abs(v), -1))
            veins = np.maximum(veins, np.exp(-(v / (0.0085 * (1.25 - q))) ** 2) * ((u > 0) & (u < 0.94)))
            d = np.abs(((u - 0.6 * np.abs(v) / long) * 7) % 1 - 0.5)
            veins = np.maximum(veins, 0.35 * np.exp(-((0.5 - d) / 0.05) ** 2) * (u > 0.1) * (u < 0.9) * (np.abs(v) < half * fat))
    broad, fine = grain(rng, 4, 4), grain(rng, 55, 55)
    col = flat(rgb(*tone)) * (1 + 0.09 * broad + 0.05 * fine)[..., None]
    col = mix(col, flat(rgb(142, 132, 62)), ss(0.7, 1.3, 1 - inside / 0.05 + 0.4 * broad) * 0.35)
    col = mix(col, flat(rgb(148, 158, 98)), veins * 0.40)
    stalk = np.exp(-((X / 0.018) ** 4)) * (t < 0.12) * (t > -0.03)
    return col, np.maximum(ss(-0.003, 0.004, inside), stalk), np.minimum(np.clip(inside, 0, 1) / 0.05, 1) - 1.4 * veins + 0.2 * fine


def head(seed, rows, disc, narrow):
    """A flower seen from above: petals laid from the outside in, each with the shade of the next; `disc`: radius of the yellow middle."""
    rng = np.random.default_rng(seed)
    g, a, h = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    count, golden, total = 0, 2.39996, sum(n for n, _, _ in rows)
    for n, reach, foot in rows:
        for i in range(n):
            b = (count * golden if len(rows) > 3 else 2 * np.pi * (i + 0.5 * (n % 2)) / n) + rng.normal() * 0.06
            count += 1
            u, v = X * np.cos(b) + Y * np.sin(b), -X * np.sin(b) + Y * np.cos(b)
            long = reach * rng.uniform(0.92, 1.05)
            q = np.clip((u - foot * 0.3) / (long - foot * 0.3), 0, 1)
            half = narrow * reach * np.sin(np.pi * np.clip(q ** 1.25 * 0.92 + 0.03, 0, 1)) ** 0.65
            m = ss(0, 0.012, np.where((u > foot * 0.3) & (u < long), half - np.abs(v), -1))
            tone = (0.62 + 0.34 * q) * rng.uniform(0.88, 1.05) * (1 - 0.10 * np.exp(-((np.abs(v) / np.maximum(half, 1e-3) - 0.45) / 0.18) ** 2))
            g *= 1 - 0.45 * cv2.GaussianBlur(m, (0, 0), 7) * (1 - m)
            g, a, h = mix_(g, tone, m), np.maximum(a, m), mix_(h, 0.5 * (1 - (v / np.maximum(half, 1e-3)) ** 2) + count / total * 2, m)
    col = np.repeat(np.clip(g, 0, 1)[..., None], 3, 2)
    if disc:
        r = np.hypot(X, Y)
        dots = np.abs(grain(rng, 60, 60))
        m = ss(disc, disc - 0.03, r)
        gold = mix(flat(rgb(214, 164, 44)), flat(rgb(148, 92, 30)), np.clip(1.2 - r / disc + 0.3 * dots, 0, 1))
        col, a, h = mix(col, gold * (0.75 + 0.25 * dots)[..., None], m), np.maximum(a, m), mix_(h, dots, m)
    return col, a, h


def umbel(seed):
    """Head of a geranium from above, for the far view: florets of five petals side by side."""
    rng = np.random.default_rng(seed)
    g, a = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    for k in range(34):
        far, b = 0.80 * np.sqrt((33 - k + 0.5) / 34), k * 2.39996
        cx, cy, spin = far * np.cos(b), far * np.sin(b), rng.uniform(0, 6)
        lit = rng.uniform(0.78, 1.02)
        for i in range(5):
            w = spin + i * 1.2566
            u, v = (X - cx) * np.cos(w) + (Y - cy) * np.sin(w), -(X - cx) * np.sin(w) + (Y - cy) * np.cos(w)
            q = np.clip(u / 0.20, 0, 1)
            m = ss(0, 0.012, np.where((u > 0) & (u < 0.20), 0.085 * np.sin(np.pi * np.clip(q ** 1.4 * 0.9 + 0.04, 0, 1)) ** 0.6 - np.abs(v), -1))
            g *= 1 - 0.35 * cv2.GaussianBlur(m, (0, 0), 6) * (1 - m)
            g, a = mix_(g, lit * (0.66 + 0.34 * q), m), np.maximum(a, m)
    return np.repeat(np.clip(g, 0, 1)[..., None], 3, 2), a, g * 2


def disc(seed):
    rng = np.random.default_rng(seed)
    r, dots = np.hypot(X, Y), np.abs(grain(rng, 34, 34))
    col = mix(flat(rgb(222, 172, 52)), flat(rgb(140, 88, 34)), np.clip(1.1 - r * 1.1 + 0.35 * dots, 0, 1))
    return col * (0.62 + 0.35 * dots)[..., None], np.ones((N, N), np.float32), dots * 1.5


def heather(seed):
    """Sprig of heather, 16 cm: scale-like leaves below, bells all round above (grey, tinted)."""
    rng = np.random.default_rng(seed)
    s = Sheet(0.075, 0.150, 3400)
    for foot, way, long in [((0.0375, 0.0), 0.0, 0.142), ((0.0375, 0.012), 0.44, 0.112), ((0.0375, 0.020), -0.46, 0.108), ((0.0375, 0.045), 0.26, 0.088), ((0.0375, 0.055), -0.22, 0.084)]:
        u = np.linspace(0, 1, 40)
        pts = np.array(foot) + np.stack([np.sin(way * (1 - 0.6 * u)), np.cos(way * (1 - 0.6 * u))], 1) * (long * u)[:, None]
        s.line(pts, 0.0007, 0.0004, rgb(118, 82, 50), 0)
        for k in range(int(long * 2300)):
            t = rng.uniform(0, 1)
            p, side = pts[int(t * 39)], rng.choice((-1, 1))
            if t < 0.34:
                q = p + np.array([side * 0.0035, 0.0028]) * rng.uniform(0.5, 1.1)
                s.line([p, q], 0.0007, 0.0003, rgb(92, 110, 48) * rng.uniform(0.7, 1.15), 0.2, rng.normal(size=2) * 0.4)
            else:
                q = p + np.array([side * rng.uniform(0.0005, 0.0046), 0.0024])
                s.line([p, q, q + np.array([0, 0.0022])], 0.0012, 0.0010, np.full(3, rng.uniform(0.50, 0.95), np.float32), 0.35, rng.normal(size=2) * 0.5)
    return sheet_cell(s)


class Lines(Sheet):
    """The same painter for thousands of short lines: only the pixels around each one are touched."""

    def line(self, pts, r0, r1, colour, shade=0.3, tilt=(0, 0)):
        p, blur = np.array(pts) * self.ppm, max(1.0, 0.0006 * self.ppm)
        m = int(max(r0, r1) * self.ppm + 4 * blur + 3)
        x0, y0 = np.maximum(np.floor(p.min(0)).astype(int) - m, 0)
        x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + m, (self.w, self.h))
        if x1 <= x0 or y1 <= y0:
            return
        a, p = np.zeros((y1 - y0, x1 - x0), np.uint8), p - (x0, y0)
        for i in range(len(p) - 1):
            r = (r0 + (r1 - r0) * i / max(1, len(p) - 1)) * self.ppm
            cv2.line(a, tuple((p[i] * 8).astype(int)), tuple((p[i + 1] * 8).astype(int)), 255, max(1, int(round(r * 2))), cv2.LINE_AA, 3)
        a, w = a.astype(np.float32) / 255, (slice(y0, y1), slice(x0, x1))
        if shade:
            s = cv2.GaussianBlur(a, (0, 0), blur) * shade
            self.c[w] *= (1 - s * (1 - a))[..., None]
        self.c[w] = self.c[w] * (1 - a[..., None]) + np.array(colour, np.float32) * a[..., None]
        self.n[w] = self.n[w] * (1 - a[..., None]) + np.array(tilt, np.float32) * a[..., None]
        self.a[w] = 1 - (1 - self.a[w]) * (1 - a)


def lavender_shoot(seed):
    """Leafy shoot of lavender, 12 cm, foot at the top, on the left three quarters: straight narrow leaves two by two, felted, the young ones silver.
    On the right, four single leaves side by side, for the plants seen from close by."""
    rng = np.random.default_rng(seed)
    s = Lines(0.060, 0.120, 9000)
    line = lambda t: np.array([0.0225 + 0.0016 * np.sin(t * 5.1 + 0.6), 0.002 + 0.086 * t])
    s.line([line(t) for t in np.linspace(0, 1, 20)], 0.0010, 0.0006, rgb(134, 134, 100), 0)
    for k in range(19):
        t = k / 18
        long, open_ = (0.022 + 0.017 * np.sin(np.pi * min(1, t * 0.9 + 0.1))) * rng.uniform(0.72, 1.18), 0.66 - 0.46 * t
        tone = mix(np.array(rgb(112, 124, 94)), np.array(rgb(168, 178, 156)), np.clip(0.12 + 0.70 * t + rng.normal() * 0.22, 0, 1))
        for side in rng.permutation([-1, 1, -0.5, 0.5, 0.15, -0.2]):
            small = abs(side) < 1
            a = np.sign(side) * open_ * (rng.uniform(0.05, 0.7) if small else rng.uniform(0.7, 1.25))
            l, bow, q = long * (rng.uniform(0.45, 0.85) if small else 1), rng.normal() * 0.16, np.linspace(0, 1, 12)
            pts = line(t) + np.stack([np.sin(a + bow * q), np.cos(a + bow * q)], 1) * (l * q)[:, None]
            lit, lean, r = tone * rng.uniform(0.82, 1.16), rng.normal(size=2) * 0.45, 0.00105 * rng.uniform(0.8, 1.2)
            s.line(pts, r, r * 0.4, lit, 0.42, lean)
            s.line(pts[:-2], 0.00025, 0.0002, lit * 1.14, 0, lean)
    # The strip of the single leaves.
    s.c[:, int(0.0445 * 9000):] = np.array(rgb(140, 150, 124), np.float32)
    s.a[:, int(0.0445 * 9000):] = 0
    for k, tone in enumerate([(116, 130, 98), (138, 150, 120), (158, 168, 144), (172, 180, 160)]):
        x, y = 0.0467 + 0.0037 * k, np.linspace(0, 1, 40)
        half = 0.00155 * np.clip(np.sin(np.pi * (0.10 + 0.86 * y)) ** 0.42, 0.25, 1)
        for i in range(39):
            s.line([(x, 0.001 + 0.116 * y[i]), (x, 0.001 + 0.116 * y[i + 1])], half[i], half[i + 1], np.array(rgb(*tone)) * (0.90 + 0.16 * y[i]), 0)
        # Edges rolled under, rib in a furrow, felt.
        s.line([(x, 0.002), (x, 0.112)], 0.00022, 0.00012, np.array(rgb(*tone)) * 0.80, 0.2)
        for e in (-0.8, 0.8):
            s.line([(x + e * 0.00130 * np.sin(np.pi * (0.10 + 0.86 * v)) ** 0.42, 0.001 + 0.116 * v) for v in np.linspace(0.05, 0.95, 24)], 0.00024, 0.0002, np.array(rgb(*tone)) * 1.10, 0.2, (e, 0))
    return sheet_cell(s)


GREY = lambda g: np.full(3, g, np.float32)
FELT = np.array([0.94, 1.0, 0.80], np.float32)  # what is left of green in the foot of a calyx


def calyx(s, rng, foot, a, long, wide, open_, lean=0.0, dark=1.0):
    """One flower of lavender from `foot`, `a` from the way down: a ribbed felted tube, dark towards its mouth, and, once `open_`, its two-lipped
    corolla, twice as wide and pale (grey, tinted)."""
    d, g = np.array([np.sin(a), np.cos(a)]), rng.uniform(0.52, 0.76) * dark
    side = np.array([d[1], -d[0]])
    s.line([foot, foot + d * long * 0.35, foot + d * long * 0.8, foot + d * long], wide * 0.42, wide * 0.46, FELT * g * 1.05, 0.45, (lean, 0.1))
    s.line([foot + d * long * 0.35, foot + d * long * 0.8, foot + d * long * 0.97], wide * 0.52, wide * 0.44, GREY(g * 0.86), 0, (lean, 0.1))
    for r in (-0.30, -0.02, 0.28):
        s.line([foot + side * wide * r + d * long * 0.08, foot + side * wide * r * 1.1 + d * long * 0.92], wide * 0.06, wide * 0.04, GREY(g * 1.36), 0, (lean + r, 0.1))
    if open_:
        tip, lit = foot + d * long * 0.98, rng.uniform(0.80, 1.0)
        for w, l in ((-1.25, 1.05), (1.25, 1.05), (-0.42, 1.45), (0.42, 1.45), (0.0, 1.15)):
            b = a + w + rng.normal() * 0.18
            q = tip + np.array([np.sin(b), np.cos(b)]) * wide * l * rng.uniform(0.85, 1.12)
            s.line([tip, tip * 0.45 + q * 0.55, q], wide * 0.22, wide * 0.40, GREY(lit * rng.uniform(0.84, 1.05)), 0.34, rng.normal(size=2) * 0.45)
            s.line([tip * 0.6 + q * 0.4, q], wide * 0.05, wide * 0.04, GREY(lit * 0.80), 0)
        s.line([tip - d * wide * 0.1, tip + d * wide * 0.16], wide * 0.13, wide * 0.10, GREY(0.26), 0)


def lavender_spikes(seed):
    """Four flower spikes side by side, foot at the top: two of true lavender in full flower, two of lavandin, long and slender, nearly over
    (grey, tinted). Whorls that part towards the foot, the lowest one alone on the stem."""
    rng = np.random.default_rng(seed)
    s = Lines(0.056, 0.056, 18000)
    for c in range(4):
        slim = c > 1
        x, bow, n = 0.007 + 0.014 * c, rng.normal() * 0.0009, 10 if slim else 8
        at = lambda y: np.array([x + bow * np.sin(y / 0.056 * 3.0), y])
        s.line([at(y) for y in np.linspace(0, 0.050, 16)], 0.00055, 0.00045, rgb(122, 140, 84), 0)
        for j in range(n):
            u = j / (n - 1)
            y = 0.0015 + 0.0465 * u ** 0.74 + rng.normal() * 0.0006
            full = (0.72 if j == 0 else 1 - 0.36 * max(0.0, u - 0.6) / 0.4) * (0.70 if slim else 1) * rng.uniform(0.86, 1.1)
            for i in rng.permutation(9):
                f = (i - 4) / 4
                foot = at(y) + np.array([f * 0.0009 * full, rng.normal() * 0.0008])
                calyx(s, rng, foot, f * 0.92 + rng.normal() * 0.14, 0.0054 * full * rng.uniform(0.78, 1.15) * (1 - 0.18 * abs(f)), 0.0017 * full, rng.random() < (0.10 if slim else 0.40), f * 0.8, 0.82 + 0.3 * (1 - abs(f)))
    return sheet_cell(s)


def lavender_flowers(seed):
    """Eight tufts of three flowers of lavender, foot at the top, 6.5 x 13 mm each: open above, in bud or faded below; the page sets them in whorls."""
    rng = np.random.default_rng(seed)
    s = Lines(0.026, 0.026, 38000)
    for k in range(8):
        foot = np.array([0.00325 + 0.0065 * (k % 4), 0.0004 + 0.013 * (k // 4)])
        for a, l in ((-0.36, 0.74), (0.38, 0.80), (0.02, 1.0)):
            calyx(s, rng, foot + np.array([a * 0.0012, 0]), a + rng.normal() * 0.08, 0.0068 * l * rng.uniform(0.88, 1.08), 0.0017, k < 4 and rng.random() < 0.72, a)
    # Under them, a strip of the green of the stems.
    for x in np.linspace(0, 0.026, 60):
        s.line([(x, 0.0246), (x, 0.026)], 0.0004, 0.0004, np.array(rgb(132, 154, 88)) * rng.uniform(0.74, 1.16), 0)
    return sheet_cell(s)


def lavender_spray(seed):
    """Two sprays for the far view, foot at the top, 17 x 34 cm: stems with their spikes, of lavender (left) and of lavandin (right)."""
    rng = np.random.default_rng(seed)
    s = Lines(0.34, 0.34, 3000)
    for c in range(2):
        for i in rng.permutation(17):
            f = (i - 8) / 8
            foot, a = np.array([0.085 + 0.17 * c + f * 0.034, 0.0]), f * 0.17 + rng.normal() * 0.05
            long = rng.uniform(0.20, 0.335) if c == 0 else rng.uniform(0.25, 0.335)
            end = np.array([np.clip(foot[0] + np.sin(a) * long, 0.012 + 0.17 * c, 0.158 + 0.17 * c), long])
            bow = f * 0.006 + rng.normal() * 0.006
            at = lambda t: foot + (end - foot) * t + np.array([bow * np.sin(np.pi * t), 0])
            spike = 0.058 if c == 0 else 0.075
            s.line([at(t) for t in np.linspace(0, 1, 9)], 0.0010, 0.0008, np.array(rgb(134, 152, 92)) * rng.uniform(0.76, 1.15), 0.3)
            for y in 1 - spike / long * np.linspace(1, 0, 9) ** 1.3:
                for side in (-1, 1, 0):
                    p = at(y) + np.array([side * (0.0030 if c == 0 else 0.0018), rng.uniform(0, 0.003)])
                    s.line([p, p + np.array([side * 0.0016, 0.0030])], 0.0021 if c == 0 else 0.0014, 0.0017 if c == 0 else 0.0011, GREY(rng.choice((0.42, 0.52, 0.92) if c == 0 else (0.5, 0.6, 0.74)) * rng.uniform(0.9, 1.1)), 0.25, (side * 0.5, 0))
    return sheet_cell(s)


def broad_leaf(seed, tone, rib_tone, rib=0.050, frill=0.05, fat=0.92, low=0.10, bloom=0.0, puffy=1.0, flush=None):
    """Leaf of a kitchen garden, foot at the top: thick rib, veins that fork towards a wavy edge, blistered blade. `flush`: second colour near the veins."""
    rng = np.random.default_rng(seed)
    t = np.clip((Y + 0.97) / 1.94, 0, 1)
    wave = np.sin(t * 19 + seed) * 0.6 + np.sin(t * 43 + 2 * seed) * 0.4
    side = np.where(X > 0, 1.0, -1.0)
    half = fat * (low + (1 - low) * np.sin(np.pi * np.clip(t ** 0.80 * 0.56, 0, 1)) ** 1.25) * np.sqrt(np.clip(1 - np.clip((t - 0.62) / 0.38, 0, 1) ** 2.6, 0, 1))
    half = half * (1 + frill * wave * side + frill * 0.45 * np.sin(t * 61 + side * 3 + 2.5 * np.sin(t * 11 + side))) + 0.012
    inside = np.where((Y > -0.97) & (Y < 0.97), half - np.abs(X), -1)
    middle = np.exp(-(X / (rib * (1.12 - t))) ** 4) * (t < 0.95)
    veins = np.zeros((N, N), np.float32)
    for k in range(7):
        for s in (-1, 1):
            foot, slope = 0.10 + 0.115 * k + 0.02 * s + rng.normal() * 0.012, 0.62 - 0.05 * k
            along = np.clip(X * s, 0, 1)
            line = foot + slope * along ** 0.85 * 0.62
            veins = np.maximum(veins, np.exp(-((t - line) / (0.0085 * (1.2 - along))) ** 2) * (X * s > 0))
            for fork in (0.28, 0.52):
                q = np.clip(along - fork, 0, 1)
                for d in (-0.45, 0.55):
                    veins = np.maximum(veins, 0.6 * np.exp(-((t - line - d * q) / 0.0055) ** 2) * (along > fork) * (q < 0.3))
    net = np.abs(grain(rng, 16, 16))
    veins = np.maximum(veins, 0.35 * np.exp(-(net / 0.10) ** 2))
    broad, fine = grain(rng, 3, 3), grain(rng, 60, 60)
    col = flat(rgb(*tone)) * (1 + 0.10 * broad + 0.04 * fine)[..., None]
    if flush:
        col = mix(col, flat(rgb(*flush)), np.clip(0.75 * np.exp(-np.abs(X) / 0.30) * (1.1 - t) + 0.25 * broad, 0, 0.8))
    col = mix(col, flat(rgb(186, 198, 186)), bloom * (0.35 + 0.35 * np.clip(broad, 0, 1)))
    col = mix(col, flat(rgb(150, 146, 74)), ss(0.75, 1.0, 1 - inside / 0.10 + 0.3 * broad) * 0.30)
    col = mix(col, flat(rgb(*rib_tone)), np.clip(veins * 0.60 + middle, 0, 1) * 0.86)
    return col, ss(-0.004, 0.006, inside), puffy * np.clip(net, 0, 1) - 1.3 * veins * (1 - middle) + 1.6 * middle + 0.15 * fine


def strap(seed):
    """Leaf of a leek, foot at the top: parallel veins, blue-green under its wax, pale at the foot."""
    rng = np.random.default_rng(seed)
    t = np.clip((Y + 1) / 2, 0, 1)
    threads = grain(rng, 42, 1.5) + 0.5 * np.sin(X * 70)
    half = 0.92 * np.clip((1 - t) * 3.2, 0, 1) ** 0.6 + 0.02
    col = mix(flat(rgb(186, 200, 148)), flat(rgb(96, 128, 108)), ss(0.0, 0.22, t)) * (1 + 0.07 * threads + 0.06 * grain(rng, 3, 3))[..., None]
    col = mix(col, flat(rgb(172, 184, 152)), np.exp(-(X / 0.06) ** 2) * 0.5)
    col = mix(col, flat(rgb(176, 160, 104)), ss(0.80, 1.0, t + 0.06 * grain(rng, 8, 8)) * 0.7)
    return col, ss(-0.01, 0.02, half - np.abs(X)), 0.6 * threads


CELLS = [
    lambda: geranium_leaf(3, 0.62), lambda: petal(5), lambda: stem(7), dahlia_leaf,
    lambda: blade(11, ((132, 146, 62), (170, 146, 70), 0.24), 5, 0.62), lambda: blade(13, ((96, 122, 66), (136, 128, 66), 0.12), 3, 0.26),
    lambda: lobed_leaf(15, [(0.0, 0, 0.98, 0.17), (0.20, 48, 0.36, 0.11), (0.42, 46, 0.36, 0.11), (0.62, 40, 0.28, 0.09)], 1.0, (94, 116, 62)),
    lambda: lobed_leaf(17, [(0.26, 0, 0.72, 0.24), (0.26, 58, 0.58, 0.20), (0.27, 116, 0.42, 0.16)], 0.62, (112, 132, 66)),
    lambda: heather(19), lambda: umbel(21), lambda: head(23, [(13, 0.97, 0.1), (13, 0.86, 0.1), (13, 0.74, 0.1), (13, 0.62, 0.1), (13, 0.48, 0.05), (13, 0.34, 0.0), (8, 0.20, 0.0)], 0, 0.19),
    lambda: head(25, [(17, 0.97, 0.2), (16, 0.93, 0.2)], 0.27, 0.10),
    lambda: disc(27), lambda: blade(29, ((140, 112, 66), (108, 78, 50), 0.6), 4, 0.5), lambda: geranium_leaf(31, 0.25), lambda: head(33, [(16, 0.97, 0.2), (14, 0.80, 0.2), (10, 0.60, 0.15)], 0.22, 0.17),
    lambda: broad_leaf(35, (98, 128, 96), (190, 202, 168), 0.055, 0.035, 0.94, 0.16, 0.35), lambda: strap(37),
    lambda: broad_leaf(39, (78, 122, 50), (158, 34, 66), 0.050, 0.05, 0.62, 0.07, 0.0, 1.0, (84, 78, 48)), lambda: broad_leaf(41, (126, 156, 70), (184, 200, 126), 0.040, 0.055, 0.90, 0.14, 0.0, 1.2),
    lambda: lavender_shoot(43), lambda: lavender_spikes(45), lambda: lavender_flowers(47), lambda: lavender_spray(49),
]
ROWS = 6
STRENGTH = {1: 0.8, 2: 1.0}

if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "assets/textures"
    colour, relief = np.zeros((ROWS * C, 4 * C, 4), np.float32), np.zeros((ROWS * C, 4 * C, 3), np.float32)
    small = lambda i: cv2.resize(i.astype(np.float32), (C, C), interpolation=cv2.INTER_AREA)
    for k, cell in enumerate(CELLS):
        c, a, h = cell()
        solid = a.min() > 0.99
        c, a = small(np.clip(c, 0, 1) * a[..., None]) / np.maximum(small(a), 1e-3)[..., None], small(a)
        if h.ndim == 3:
            n = np.dstack([small(h), np.ones((C, C), np.float32)])
            n = n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5
        else:
            n = normal(small(h), 1.6 * STRENGTH.get(k, 1.0), wrap=False)
        if not solid:
            a[:3] = a[-3:] = 0
            a[:, :3] = a[:, -3:] = 0
            n = np.where(a[..., None] > 0.02, n, (0.5, 0.5, 1.0))
            c = bleed(c, a)
        y, x = k // 4 * C, k % 4 * C
        colour[y:y + C, x:x + C] = np.dstack([np.clip(c, 0, 1), a])
        relief[y:y + C, x:x + C] = n
    save(out / "flowers.webp", colour, 84)
    save(out / "flowers_normal.webp", relief, 74)
