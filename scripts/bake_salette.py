"""Painted walls of the chapel of La Salette: its lime-washed front and its rubble sides, drawn from measures.

    python scripts/bake_salette.py [preview directory]

Writes assets/textures/salette_{albedo,normal}.webp, read by landmarks/salette.js. Two photographs (tourist office, 2016;
visorando, 2022) were set in the frame of the building by its surveyed roof, then each painted band, letter and stone was
measured on them. No photograph goes into the files.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PX = 400  # pixels per metre
# Both walls side by side at the same level, in metres from the left of the sheet: landmarks/salette.js reads the same plan.
FRONT = (-1.9, 235.05, 3.8, 4.9)  # u, y of the lower left corner, width, height
SIDE = (0.9, 235.05, 5.0, 4.9)  # v, y
SIDE_AT, SHEET = 3.85, (8.85, 4.9)
# Width of each path, then its points in scene metres.
PATHS = [
    (2.2, [(-97, -508.2), (-90, -507.4), (-82, -506.4), (-71.7, -507.0), (-64, -508.4)]),
    (1.7, [(-65, -508.2), (-60, -509.2), (-55, -511.0), (-51.5, -512.4), (-48.4, -513.3), (-45.6, -514.6)]),
    (0.75, [(-38.4, -524.9), (-36, -526.9), (-33, -527.9), (-29.5, -528.1)]),
    (0.8, [(-40, -517.6), (-37, -519.6), (-34, -521), (-31, -517), (-29.6, -512.5), (-29.1, -506.5), (-29.4, -500)]),
]
LIME = 0.632  # what a wall sends back of its nominal colour, as in materials.js
rng = np.random.default_rng(1779)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def linear(code):
    c = np.array([int(code[k : k + 2], 16) for k in (1, 3, 5)]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype("f4")


def coded(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


class Wall:
    """One wall in metres: colour (linear), height of its relief (metres)."""

    def __init__(self, box):
        self.x0, self.y0, self.wide, self.high = box
        self.size = (round(self.wide * PX), round(self.high * PX))
        xs = self.x0 + (np.arange(self.size[0]) + 0.5) / PX
        ys = self.y0 + self.high - (np.arange(self.size[1]) + 0.5) / PX
        self.X, self.Y = np.meshgrid(xs.astype("f4"), ys.astype("f4"))
        self.colour = np.zeros((*self.size[::-1], 3), "f4")
        self.height = np.zeros(self.size[::-1], "f4")

    def noise(self, size, stretch=1.0):
        """Smooth noise of variance one, features of `size` metres, `stretch` times longer across the wall."""
        nx, ny = (int(m / size) + 6 for m in (self.wide / stretch, self.high))
        field = cv2.GaussianBlur(rng.standard_normal((ny, nx)).astype("f4"), (0, 0), 0.7)
        field /= field.std()
        at = [((a - o) / m + 2).astype("f4") for a, o, m in ((self.X, self.x0, size * stretch), (self.Y, self.y0, size))]
        return cv2.remap(field, *at, cv2.INTER_CUBIC)

    def octaves(self, size, n, fall=0.55, stretch=1.0):
        total = sum(self.noise(size / 2**k, stretch) * fall**k for k in range(n))
        return (total / np.sqrt(sum(fall ** (2 * k) for k in range(n)))).astype("f4")

    def blur(self, a, metres):
        return cv2.GaussianBlur(a.astype("f4"), (0, 0), metres * PX)

    def shape(self, points, soft=0.0):
        """Coverage of a polygon of points in metres, its edge as unsteady as a brush."""
        big = np.zeros(self.size[::-1], "u1")
        at = [((x - self.x0) * PX * 16, (self.y0 + self.high - y) * PX * 16) for x, y in points]
        cv2.fillPoly(big, [np.round(at).astype(np.int32)], 255, cv2.LINE_AA, 4)
        cover = big.astype("f4") / 255
        cover = cv2.remap(cover, self.wx, self.wy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return self.blur(cover, soft) if soft else cover

    def wobble(self, metres):
        gx, gy = np.meshgrid(np.arange(self.size[0], dtype="f4"), np.arange(self.size[1], dtype="f4"))
        self.wx = (gx + self.octaves(0.35, 3) * metres * PX).astype("f4")
        self.wy = (gy + self.octaves(0.35, 3) * metres * PX).astype("f4")

    def paint(self, cover, code, strength=1.0):
        cover = (cover * strength)[..., None]
        self.colour = self.colour * (1 - cover) + linear(code) * cover

    def lay(self, points, code, strength=1.0, soft=0.0):
        self.paint(self.shape(points, soft), code, strength)


def stroke(a, b, width):
    (x0, y0), (x1, y1) = a, b
    d = np.array([x1 - x0, y1 - y0]) / np.hypot(x1 - x0, y1 - y0)
    n = np.array([-d[1], d[0]]) * width / 2
    return [(x0 + n[0], y0 + n[1]), (x1 + n[0], y1 + n[1]), (x1 - n[0], y1 - n[1]), (x0 - n[0], y0 - n[1])]


def frame(x0, y0, x1, y1, grow=0.0, arch=None):
    """Outline of an opening widened by `grow`, with a half-ellipse of height `arch` at its top."""
    a, b, foot, top = x0 - grow, x1 + grow, y0 - grow, y1 + grow
    if arch is None:
        return [(a, foot), (b, foot), (b, top), (a, top)]
    turn, spring = np.linspace(0, np.pi, 40), y1 - arch
    return [(a, foot), (b, foot)] + [((a + b) / 2 + (b - a) / 2 * np.cos(t), spring + (arch + grow) * np.sin(t)) for t in turn]


# Openings of the front: left, foot, right, top (landmarks/salette.js cuts them in the wall).
DOOR = (-0.39, 235.5, 0.40, 237.08)
LEFT = (-1.07, 236.55, -0.64, 237.15)
RIGHT = (0.69, 236.47, 1.16, 237.07)
NICHE = (-0.195, 237.64, 0.2, 238.25)
PINK, ROSE, LIMEWHITE, OCHRE, LINE = "#c4806c", "#d39b8b", "#ecebe3", "#d09a78", "#6b3a33"


def front():
    w = Wall(FRONT)
    w.wobble(0.0035)
    broad, mid, fine = w.octaves(0.9, 3), w.octaves(0.22, 3), w.octaves(0.03, 3)
    w.colour[:] = linear("#ebd6c9")
    # Washes laid one after the other: a rosier one near the ground, a greyer one where the damp rises on the right.
    w.paint(step(0.2, 1.6, broad) * 0.5, "#f0e1d6")
    w.paint(step(236.35, 235.75, w.Y + 0.09 * mid + 0.12 * broad) * 0.5, "#e0bcab")
    damp = step(235.95, 235.55, w.Y + 0.07 * mid - 0.10 * step(0.3, 1.2, w.X)) * step(0.35, 0.9, w.X + 0.1 * broad)
    w.paint(damp * 0.35, "#b3a492")
    w.paint(w.shape([(-1.42, 235.6), (-1.25, 235.6), (-1.22, 235.93), (-1.4, 235.9)], 0.03) * 0.35, "#c98d7a")
    w.colour *= (1 + 0.022 * broad + 0.018 * mid + 0.012 * fine)[..., None]
    # Pediment: blue-grey field over the moulding, whose ends are not quite level.
    band = lambda u: 238.19 - 0.030 * u  # noqa: E731
    top = 240.2
    field = [(-2.2, band(-2.2)), (2.2, band(2.2)), (2.2, top), (-2.2, top)]
    cover = w.shape(field)
    sky = Wall(FRONT)
    sky.colour[:] = linear("#ccd4d2")
    blue = step(-0.4, 1.4, broad + 0.4 * mid)[..., None]
    sky.colour += (linear("#b4c5cd") - sky.colour) * blue * 0.6
    sky.colour *= (1 + 0.02 * mid + 0.012 * fine)[..., None]
    w.colour += (sky.colour - w.colour) * cover[..., None]
    # Frame of painted timbers: raking pieces under the roof, chevron, posts, a dark line on the shaded side of each.
    slope = 0.478
    roof = lambda u: 239.85 - slope * abs(u + 0.02)  # noqa: E731
    apex, left, right = (0.02, 238.975), (-1.53, 238.33), (1.6, 238.235)
    members = [
        [(-1.56, roof(-1.56)), (0, roof(0)), (0, roof(0) - 0.115), (-1.56, roof(-1.56) - 0.115)],
        [(1.62, roof(1.62)), (0, roof(0)), (0, roof(0) - 0.115), (1.62, roof(1.62) - 0.115)],
        stroke((-1.51, 238.27), (-1.51, 239.2), 0.085), stroke((1.6, 238.2), (1.6, 239.15), 0.085),
        stroke((-0.775, 238.72), (-0.79, 239.5), 0.07), stroke((0.81, 238.7), (0.81, 239.5), 0.07), stroke((0.02, 238.99), (0.02, 239.8), 0.075),
        [(left[0] - 0.02, left[1] - 0.03), (apex[0], apex[1] - 0.04), (apex[0], apex[1] + 0.045), (left[0] - 0.02, left[1] + 0.06)],
        [(right[0] + 0.02, right[1] - 0.03), (apex[0], apex[1] - 0.04), (apex[0], apex[1] + 0.045), (right[0] + 0.02, right[1] + 0.06)],
    ]
    wood = np.max([w.shape(m) for m in members], axis=0) * cover
    edge = np.clip(w.blur(np.roll(np.roll(wood, 4, 0), -3, 1), 0.0015) - wood, 0, 1)
    w.paint(edge * cover, "#574a48", 0.75)
    w.paint(wood, PINK, 0.94)
    w.colour *= (1 - 0.05 * wood * mid)[..., None]
    # Moulding painted in trompe-l'oeil: light, shade, light, deep shade.
    for low, high, code in ((0.072, 0.092, "#5f4a47"), (0.047, 0.073, "#b06d60"), (0.034, 0.048, "#e3bdaf"), (0.002, 0.035, "#a65f55"), (-0.012, 0.003, "#5c322e"), (-0.028, -0.011, "#ddb0a2")):
        w.lay([(-2.2, band(-2.2) + low), (2.2, band(2.2) + low), (2.2, band(2.2) + high), (-2.2, band(-2.2) + high)], code, 0.9, 0.0012)
    # Surrounds: ochre line that fades outwards, white lime, rose edge along the opening.
    for box, arch, wide in ((NICHE, 0.2, 0.142), (LEFT, None, 0.105), (RIGHT, None, 0.105)):
        w.lay(frame(*box, wide + 0.016, arch), OCHRE, 0.55, 0.006)
        w.lay(frame(*box, wide, arch), "#b9775c", 0.75, 0.0015)
        w.lay(frame(*box, wide - 0.009, arch), LIMEWHITE, 0.97, 0.004)
        w.paint(w.shape(frame(*box, wide - 0.012, arch), 0.012) * step(-0.6, 1.2, mid), "#dfe6e4", 0.35)
        w.lay(frame(*box, 0.033, arch), "#a9604e", 0.8, 0.0012)
        w.lay(frame(*box, 0.027, arch), ROSE, 0.95)
    door_frieze(w)
    lettering(w)
    chips(w)
    # Hand of the mason: slow waves, then the sand of the lime.
    w.height = 0.0011 * w.octaves(0.13, 3) + 0.00045 * w.octaves(0.012, 3) + 0.00022 * w.octaves(0.0055, 1) + 0.0005 * w.octaves(0.05, 2)
    return w


def door_frieze(w):
    """Stars between interlaced arcs, on white, all round the door."""
    x0, y0, x1, y1 = DOOR
    outer = [(x0 - 0.092, 235.2), (x1 + 0.092, 235.2), (x1 + 0.092, y1 + 0.095), (x0 - 0.092, y1 + 0.095)]
    inner = [(x0 - 0.01, 235.2), (x1 + 0.01, 235.2), (x1 + 0.01, y1 + 0.01), (x0 - 0.01, y1 + 0.01)]
    grow = lambda p, d: [(x + np.sign(x) * d, y + (d if y > 236 else 0)) for x, y in p]  # noqa: E731
    w.lay(grow(outer, 0.006), "#b77460", 0.85, 0.001)
    w.lay(outer, "#eee6da", 0.95, 0.0015)
    red = "#a5604f"
    stops = [(x0 - 0.05, y, 0) for y in np.arange(235.42, y1, 0.146)] + [(x1 + 0.05, y, 0) for y in np.arange(235.42, y1, 0.146)]
    stops += [(x, y1 + 0.052, 1) for x in np.linspace(x0 - 0.05, x1 + 0.05, 7)]
    ring = np.zeros_like(w.height)
    for x, y, lying in stops:
        spin = rng.uniform(0, 1.2)
        star = []
        for k in range(10):
            r, t = (0.030 if k % 2 == 0 else 0.0105) * rng.uniform(0.9, 1.08), spin + k * np.pi / 5
            star.append((x + r * np.cos(t), y + r * np.sin(t)))
        w.lay(star, red, 0.85)
        # Two arcs back to back between this star and the next one.
        for side in (-1, 1):
            turn = np.linspace(-1.15, 1.15, 14)
            arc = [(side * (0.047 - 0.036 * np.cos(t)), 0.073 + 0.036 * np.sin(t)) for t in turn]
            arc = [(x + b, y + a) if lying else (x + a, y + b) for a, b in arc]
            if lying and x > x1:
                continue
            for p, q in zip(arc, arc[1:]):
                ring = np.maximum(ring, w.shape(stroke(p, q, 0.0055)))
    w.paint(ring * w.shape(outer), red, 0.8)
    w.lay(grow(inner, 0.005), "#8f5142", 0.8, 0.001)
    w.lay(inner, ROSE, 0.95)


def lettering(w):
    """NOTRE DAME DE LA SALETTE by a thin brush: the T of NOTRE stands on the R, `DE LA` is smaller."""
    path = "C:/Windows/Fonts/CENTAUR.TTF"
    scale = 4
    layer = Image.new("L", (w.size[0] * scale, 90 * scale), 0)
    pen = ImageDraw.Draw(layer)
    base, x = 76 * scale, (-0.565 - w.x0) * PX * scale
    big, small = 0.105, 0.075
    words = [("N", big, 0), ("O", 0.088, 0), ("T", 0.088, 0.03), ("R", 0.084, 0), ("E", big, 0), (" ", 0.05, 0), *((c, big, 0) for c in "DAME"), (" ", 0.035, 0),
             *((c, small, 0) for c in "DE"), (" ", 0.02, 0), *((c, small, 0) for c in "LA"), (" ", 0.055, 0), *((c, big, 0) for c in "SALETTE")]
    total = 0
    glyphs = []
    for char, high, lift in words:
        font = ImageFont.truetype(path, round(high * PX * scale / 0.64))
        glyphs.append((char, font, lift, pen.textlength(char, font) * (0.62 if char != " " else 0.8)))
        total += glyphs[-1][3]
    stretch = 1.09 * PX * scale / total
    for char, font, lift, wide in glyphs:
        if char != " ":
            left, top, right, low = font.getbbox(char, anchor="ls")
            tile = Image.new("L", (right - left + 24, low - top + 24), 0)
            ImageDraw.Draw(tile).text((12 - left, 12 - top), char, 255, font, anchor="ls", stroke_width=4)
            tile = tile.resize((max(4, round(wide * stretch * 0.98)), tile.height), Image.Resampling.LANCZOS)
            at = (round(x), round(base - lift * PX * scale - tile.height + 12 + rng.uniform(-3, 3)))
            layer.paste(255, at, tile)
        x += wide * stretch
    words = np.asarray(layer.resize((w.size[0], 90), Image.Resampling.BOX)).astype("f4") / 255
    cover = np.zeros_like(w.height)
    row = round((w.y0 + w.high - 237.325) * PX) - 76
    cover[row : row + 90] = words
    cover = cv2.remap(cover, w.wx, w.wy, cv2.INTER_LINEAR)
    w.paint(cover * np.clip(0.88 + 0.12 * w.noise(0.03), 0, 1), "#54474a")


def chips(w):
    """A few flakes gone at the foot, down to the white lime."""
    for x, y, r in ((-1.58, 235.86, 0.03), (-1.42, 235.9, 0.016), (0.83, 235.66, 0.022), (0.72, 235.61, 0.018), (1.2, 235.62, 0.03), (1.29, 235.57, 0.018), (-0.88, 235.75, 0.014)):
        turn = np.linspace(0, 2 * np.pi, 11)[:-1]
        w.lay([(x + r * rng.uniform(0.45, 1.3) * np.cos(t), y + r * rng.uniform(0.4, 1) * np.sin(t)) for t in turn], "#e8e1d6", 0.7, 0.001)


# Stones left bare by the pointing of the west wall: v, y, width, height, how far it stands out (cm), tint.
GREY, BROWN, TAN = "#a3a098", "#ab9a83", "#b5a992"
STONES = [
    (1.09, 238.5, 0.27, 0.13, 1.6, GREY), (1.47, 238.25, 0.58, 0.13, 0.8, GREY), (2.72, 238.38, 0.34, 0.07, 1.0, BROWN),
    (3.05, 238.15, 0.76, 0.25, 7.0, TAN), (2.76, 237.83, 0.27, 0.19, 2.4, BROWN), (3.33, 237.78, 0.52, 0.38, 5.5, TAN),
    (1.7, 237.9, 0.16, 0.06, 0.8, BROWN), (2.78, 237.52, 0.4, 0.11, 1.8, BROWN), (2.05, 237.41, 0.44, 0.2, 2.2, GREY),
    (2.45, 237.36, 0.17, 0.1, 1.0, GREY), (3.42, 237.4, 0.6, 0.2, 3.6, GREY), (4.05, 237.26, 0.56, 0.17, 3.2, GREY),
    (4.06, 237.5, 0.3, 0.12, 1.2, GREY), (2.95, 237.1, 0.42, 0.12, 2.0, BROWN), (3.66, 236.96, 0.64, 0.38, 7.5, GREY),
    (5.32, 238.38, 0.36, 0.12, 2.2, BROWN), (5.5, 238.4, 0.15, 0.08, 1.6, GREY), (4.9, 238.2, 0.28, 0.17, 2.4, BROWN),
    (5.2, 238.18, 0.26, 0.06, 1.4, GREY), (5.6, 238.22, 0.24, 0.1, 1.6, GREY), (5.48, 238.05, 0.33, 0.1, 2.0, GREY),
    (5.42, 237.75, 0.46, 0.1, 2.4, GREY), (5.12, 237.91, 0.3, 0.09, 1.2, BROWN), (5.38, 237.36, 0.56, 0.21, 3.4, GREY),
    (5.1, 237.1, 0.43, 0.12, 2.4, GREY), (5.55, 236.95, 0.22, 0.11, 2.6, GREY), (4.8, 236.7, 0.42, 0.23, 2.0, GREY),
    (5.36, 236.7, 0.5, 0.17, 3.0, GREY), (5.3, 236.33, 0.62, 0.3, 6.0, TAN), (3.42, 236.58, 0.5, 0.22, 4.0, TAN),
    (2.55, 236.9, 0.3, 0.12, 1.4, GREY), (4.42, 238.36, 0.32, 0.1, 1.6, GREY), (4.5, 237.78, 0.36, 0.14, 2.2, BROWN),
    (4.36, 236.95, 0.3, 0.17, 2.6, BROWN), (4.6, 236.3, 0.42, 0.17, 3.2, GREY), (1.36, 237.55, 0.32, 0.15, 2.4, GREY),
    (1.9, 238.62, 0.4, 0.08, 1.0, BROWN), (4.05, 236.4, 0.36, 0.16, 3.0, GREY), (5.6, 235.95, 0.4, 0.2, 4.0, GREY),
    (4.98, 235.85, 0.5, 0.2, 3.0, TAN), (3.9, 238.55, 0.26, 0.09, 1.2, GREY), (2.2, 238.02, 0.34, 0.1, 0.9, GREY),
]


def side():
    w = Wall(SIDE)
    w.wobble(0.0)
    broad, mid, fine, sand = w.octaves(0.8, 3), w.octaves(0.2, 4), w.octaves(0.03, 3), w.octaves(0.008, 2)
    # Lime and yellow sand pressed with the trowel, greyer near the ground.
    w.colour[:] = linear("#b8ac94")
    w.paint(step(-0.2, 1.8, broad + 0.5 * mid) * 0.55, "#c6bda8")
    w.paint(step(0.2, 1.9, -mid + 0.3 * fine) * 0.5, "#a2937a")
    w.paint(step(236.6, 235.6, w.Y + 0.25 * mid) * 0.5, "#aaa496")
    w.colour *= (1 + 0.05 * mid + 0.05 * fine + 0.05 * sand)[..., None]
    w.height = 0.0045 * w.octaves(0.32, 3) + 0.0035 * mid + 0.0011 * fine + 0.00035 * sand
    warp = [w.octaves(0.16, 4), w.octaves(0.16, 4)]
    facet = [w.octaves(0.12, 4, 0.7), w.octaves(0.12, 4, 0.7), w.octaves(0.05, 4, 0.7)]
    bed = w.octaves(0.025, 4, 0.65, stretch=7.0)
    for k, (v, y, wide, high, out, code) in enumerate(STONES):
        lean, c = rng.uniform(-0.16, 0.16), rng.uniform(2.6, 4.2)
        block = out > 3.8  # a boulder, rounder and smoother than the split slabs
        bent = 0.09 if block else 0.15
        x = ((w.X - v) * np.cos(lean) + (w.Y - y) * np.sin(lean)) / (wide / 2) + bent * warp[k % 2]
        z = ((w.Y - y) * np.cos(lean) - (w.X - v) * np.sin(lean)) / (high / 2) + bent * warp[1 - k % 2]
        c = 2.3 if block else c
        z *= 1 + 0.25 * np.clip(x, -1.2, 1.2) * rng.uniform(-1, 1)  # one end higher than the other
        r = (np.abs(x) ** c + np.abs(z) ** c + 1e-9) ** (1 / c)
        near = r < 1.7
        if not near.any():
            continue
        # The mortar laps over part of the edge.
        lap = 0.4 if block else 1.0
        seen = step(1.09 if block else 1.02, 0.98 if block else 0.90, r + lap * (0.10 * mid + 0.05 * fine))
        rough = np.minimum(0.5 * facet[k % 3], 0.9 - 0.8 * np.abs(facet[(k + 1) % 3]))
        rise = np.sqrt(np.clip(1.15 - r**2, 0, 1)) + 0.10 * facet[k % 3] if block else step(1.12, 0.45, r) * 0.75 + 0.25 * step(0.9, 0.0, r)
        proud = out / 100 * rise + seen * ((0.007 if block else 0.0045) * rough + (0.0004 if block else 0.0012) * bed + 0.0004 * sand)
        w.height = np.where(near, np.maximum(w.height * (1 - seen) + proud * step(0.0, 1.0, seen), w.height * (1 - seen) + proud * step(1.35, 0.95, r)), w.height)
        tone = linear(code) * np.array([1, 1, 1], "f4") * rng.uniform(0.62, 0.95)
        grain = 1 + 0.20 * facet[(k + 2) % 3] + (0.04 if block else 0.14) * bed + 0.12 * fine + 0.10 * sand
        lichen = step(1.0, 1.9, mid + 0.6 * fine)[..., None]
        skin = np.clip(tone * np.clip(grain, 0.3, 2)[..., None], 0, 1)
        skin = skin * (1 - 0.35 * lichen) + linear("#c9c5b4") * 0.35 * lichen
        w.colour += (skin - w.colour) * seen[..., None]
    # Hollows of the pointing hold shade and dust.
    hollow = np.clip((w.blur(w.height, 0.02) - w.height) / 0.012, 0, 1) * 0.55 + np.clip((w.blur(w.height, 0.006) - w.height) / 0.004, 0, 1) * 0.35
    w.colour *= (1 - np.clip(hollow, 0, 0.72))[..., None]
    return w


def normals(w, strength=1.0):
    """OpenGL normals, green upwards."""
    high = w.height.astype("f4")
    gx = cv2.Sobel(high, cv2.CV_32F, 1, 0, ksize=3) / 8 * PX * strength
    gy = cv2.Sobel(high, cv2.CV_32F, 0, 1, ksize=3) / 8 * PX * strength
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def paths():
    """Repaints the paths round the chapel in the mask of the terrain (IGN orthophoto): foot tracks of bare earth, no road."""
    path, scale = ROOT / "assets/textures/ignRoadCore.webp", 16
    mask, (x0, z0, wide, high) = np.array(Image.open(path)), (-96, -532, 74, 36)
    left, top = x0 + 1700, z0 + 2000
    earth = np.zeros((high * scale, wide * scale), "u1")
    for width, line in PATHS:
        points = (np.array([[x - x0, z - z0] for x, z in line]) * scale).astype("i4")
        cv2.polylines(earth, [points], False, 255, max(1, round(width * scale)), cv2.LINE_AA)
    small = cv2.resize(earth, (wide, high), interpolation=cv2.INTER_AREA)
    # The outer pixels keep what was there: the track to the west, the path to the south.
    part = mask[top : top + high, left : left + wide]
    part[:, 1:-1, 2] = small[:, 1:-1]
    part[:, 1:-1, 3] = small[:, 1:-1]
    Image.fromarray(mask).save(path, lossless=True, quality=100, method=6, exact=True)


def main():
    paths()
    size = (round(SHEET[0] * PX), round(SHEET[1] * PX))
    albedo, normal = (np.zeros((size[1], size[0], 3), "f4") for _ in range(2))
    for w, left in ((front(), 0), (side(), round(SIDE_AT * PX))):
        # The last column is repeated between the two, for the smaller mip levels.
        for sheet, image in ((albedo, w.colour * LIME), (normal, normals(w, 1.0 if left else 0.6))):
            sheet[:, left:] = cv2.copyMakeBorder(image, 0, 0, 0, size[0] - left - w.size[0], cv2.BORDER_REPLICATE)
    folder = ROOT / "assets/textures"
    Image.fromarray(np.round(coded(albedo) * 255).astype("u1")).save(folder / "salette_albedo.webp", quality=96, method=6)
    small = cv2.resize(normal, (size[0] // 2, size[1] // 2), interpolation=cv2.INTER_AREA)
    small /= np.linalg.norm(small, axis=2, keepdims=True)
    Image.fromarray(np.round((small * 0.5 + 0.5) * 255).astype("u1")).save(folder / "salette_normal.webp", quality=100, method=6)
    for name in ("salette_albedo", "salette_normal"):
        print(name, (folder / f"{name}.webp").stat().st_size // 1024, "KB")
    if len(sys.argv) > 1:
        light = np.array([-0.45, 0.55, 0.70])
        lit = np.clip(normal @ light, 0, 1)[..., None]
        Image.fromarray(np.round(coded(albedo * (0.35 + 1.5 * lit)) * 255).astype("u1")).save(Path(sys.argv[1]) / "salette-lit.jpg", quality=92)


if __name__ == "__main__":
    main()
