"""Stained glass of the church of Saint-Maurice (A. Bernard, Grenoble, 1890s), redrawn by hand as vector shapes for the sign sheet.

The coordinates are those of photographs taken from the nave, kept outside the repository: every light has its own frame
(axis, half width, springing, foot) that `Light` carries onto its board. No pixel of the photographs is used.
"""

import copy
import functools
import math

import numpy as np
from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFilter

LEAD, GLINT = "#1b1f21", "#7d8587"
RED, CORAL, PINK, GREEN, MINT = "#b3141f", "#d5524b", "#e58f96", "#128052", "#a9d8c4"
GOLD, SUN, BLUE, AZURE, TEAL, MAUVE = "#dd9b1e", "#f0c93a", "#3f6fd6", "#6fa6e0", "#2fb0ae", "#b196c6"
WHITE, CREAM, MESH = "#eef2f0", "#f3ecc8", "#8c989c"


def mixed(a, b, t):
    p, q = ImageColor.getrgb(a), ImageColor.getrgb(b)
    return "#%02x%02x%02x" % tuple(round(u + (v - u) * t) for u, v in zip(p, q))


def smooth(points, closed=False, n=7):
    """Curve through the points (Catmull-Rom)."""
    p = [points[-1], *points, points[0], points[1]] if closed else [points[0], *points, points[-1]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = (np.asarray(q, float) for q in p[i - 1 : i + 3])
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)))
    if not closed:
        out.append(tuple(points[-1]))
    return out


def arc(cx, cy, r, a0=0.0, a1=360.0, ry=None, n=None):
    n = n or max(8, int(abs(a1 - a0) / 9))
    return [(cx + r * math.cos(math.radians(a)), cy + (ry or r) * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n + 1)]


def fine(paint):
    """The light painted twice larger again than the other boards: faces and hair need it."""

    @functools.wraps(paint)
    def run(pen, *args):
        big = copy.copy(pen)
        big.scale, big.image = pen.scale * 2, pen.image.resize((pen.image.width * 2, pen.image.height * 2))
        big.draw = ImageDraw.Draw(big.image)
        paint(big, *args)
        pen.image.paste(big.image.resize(pen.image.size, Image.LANCZOS))

    return run


class Light:
    def __init__(self, pen, cx, half, spring, foot):
        self.pen, self.cx, self.half, self.spring, self.foot = pen, cx, half, spring, foot
        self.unit = pen.wide / 2 / half
        self.way = lambda x, y: (x, y)
        self.image = pen.image
        self.draw = ImageDraw.Draw(self.image)
        pen.fill(LEAD)

    def at(self, p):
        x, y = self.way(*p)
        r = self.pen.wide / 2
        high = r - (self.spring - y) * self.unit if y < self.spring else r + (y - self.spring) / (self.foot - self.spring) * (self.pen.high - r)
        return ((r + (x - self.cx) * self.unit) * self.pen.scale, high * self.pen.scale)

    def px(self, points):
        return [self.at(p) for p in points]

    def width(self, w):
        return max(1, round(w * self.unit * self.pen.scale))

    def line(self, points, shade, w, bend=False):
        points = self.px(smooth(points) if bend else points)
        w = self.width(w)
        self.draw.line(points, fill=shade, width=w, joint="curve")
        for x, y in (points[0], points[-1]):
            self.draw.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=shade)

    def came(self, points, w=7, bend=False):
        """Lead between two glasses, its rounded back catching the light."""
        self.line(points, LEAD, w, bend)
        if w >= 9:
            self.line(points, GLINT, w * 0.18, bend)

    def glass(self, points, shade, lead=0, bend=False):
        points = smooth(points, True) if bend else list(points)
        self.draw.polygon(self.px(points), fill=shade)
        if lead:
            self.came(points + points[:1], lead)

    def dot(self, x, y, r, shade, lead=0, ry=None):
        self.glass(arc(x, y, r, ry=ry, n=9 if r < 5 else 20 if r < 30 else round(r * 0.9)), shade, lead)

    def tone(self, points, shade, much=0.4, blur=4, bend=True):
        """Shading painted on the glass, with a soft edge."""
        points = self.px(smooth(points, True) if bend else points)
        soft = self.width(blur)
        x0, y0 = (int(min(p[k] for p in points)) - 3 * soft for k in (0, 1))
        x1, y1 = (int(max(p[k] for p in points)) + 3 * soft for k in (0, 1))
        mask = Image.new("L", (x1 - x0, y1 - y0), 0)
        ImageDraw.Draw(mask).polygon([(x - x0, y - y0) for x, y in points], fill=round(255 * much))
        self.image.paste(shade, (x0, y0), mask.filter(ImageFilter.GaussianBlur(soft)))

    def brush(self, points, shade, w, bend=False, much=0.85):
        """Stroke of the painter: soft on its edges, thinner at both ends."""
        points = np.asarray(self.px(smooth(points, n=10) if bend or len(points) > 2 else points), float)
        steps = np.r_[0, np.cumsum(np.hypot(*np.diff(points, axis=0).T))]
        wide = max(1.0, w * self.unit * self.pen.scale)
        at = np.linspace(0, steps[-1], max(3, int(steps[-1] / (wide * 0.3))))
        pad = int(wide * 2) + 2
        x0, y0 = (int(v) - pad for v in points.min(0))
        x1, y1 = (int(v) + pad for v in points.max(0))
        mask = Image.new("L", (x1 - x0, y1 - y0), 0)
        draw = ImageDraw.Draw(mask)
        for s, x, y in zip(at / steps[-1], np.interp(at, steps, points[:, 0]) - x0, np.interp(at, steps, points[:, 1]) - y0):
            q = wide / 2 * (0.35 + 0.75 * math.sin(math.pi * min(1, max(0, s))) ** 0.6)
            draw.ellipse((x - q, y - q, x + q, y + q), fill=round(255 * much))
        self.image.paste(shade, (x0, y0), mask.filter(ImageFilter.GaussianBlur(wide * 0.28)))

    def inside(self, points, paint):
        """`paint` drawn only within the outline."""
        kept, mask = self.image.copy(), Image.new("L", self.image.size, 0)
        ImageDraw.Draw(mask).polygon(self.px(points), fill=255)
        paint()
        self.image.paste(Image.composite(self.image, kept, mask))

    def through(self, way, paint):
        """`paint` drawn in another frame, carried by `way`."""
        kept = self.way
        self.way = lambda x, y: kept(*way(x, y))
        paint()
        self.way = kept

    def both(self, paint, axis=None):
        axis = self.cx if axis is None else axis
        paint()
        self.through(lambda x, y: (2 * axis - x, y), paint)

    # ------------------------------------------------------------------------------------------ Ornaments
    def leaf(self, axis, wide, shade, lobes=5, lead=5, vein=None, curl=0.62):
        """Acanthus along `axis`, lobed on both sides, its veins painted darker and its edge lighter."""
        spine = np.asarray(smooth(axis, n=12))
        steps = np.r_[0, np.cumsum(np.hypot(*np.diff(spine, axis=0).T))]
        total, along = steps[-1], np.linspace(0, 1, lobes * 8 + 1)
        mid = np.c_[np.interp(along * total, steps, spine[:, 0]), np.interp(along * total, steps, spine[:, 1])]
        way = np.gradient(mid, axis=0)
        way /= np.maximum(1e-9, np.hypot(*way.T))[:, None]
        side = np.c_[-way[:, 1], way[:, 0]]
        body = wide / 2 * np.sin(np.pi * np.clip(along, 0, 1) ** curl) ** 0.8
        cut = 0.66 + 0.34 * np.abs(np.sin(np.pi * lobes * along)) ** 0.6
        left, right = mid + side * (body * cut)[:, None], mid - side * (body * cut)[:, None]
        outline = [tuple(p) for p in [*left, *right[::-1]]]
        dark, pale = vein or mixed(shade, "#10181c", 0.5), mixed(shade, "#ffffff", 0.34)
        self.draw.polygon(self.px(outline), fill=pale)
        inner = [tuple(p) for p in [*(mid + side * (body * cut * 0.74)[:, None]), *(mid - side * (body * cut * 0.74)[:, None])[::-1]]]
        self.draw.polygon(self.px(inner), fill=shade)
        self.line([tuple(p) for p in mid[1:-2]], dark, max(2, wide * 0.05))
        for k in range(lobes):
            i, j = k * 8 + 1, min(len(mid) - 1, k * 8 + 6)
            for s in (left, right):
                self.line([tuple(mid[i]), tuple(mid[j] + (s[j] - mid[j]) * 0.8)], dark, max(1.6, wide * 0.035))
        if lead:
            self.line([*outline, outline[0]], LEAD, lead)

    def flower(self, x, y, r, shade, heart, petals=5, turn=0.0, lead=4):
        for k in range(petals):
            a = math.radians(turn + 360 * k / petals)
            self.dot(x + 0.58 * r * math.cos(a), y + 0.58 * r * math.sin(a), 0.44 * r, shade, lead)
            self.line([(x + 0.3 * r * math.cos(a), y + 0.3 * r * math.sin(a)), (x + 0.8 * r * math.cos(a), y + 0.8 * r * math.sin(a))], mixed(shade, "#101010", 0.35), 0.07 * r)
        self.dot(x, y, 0.3 * r, heart, lead)

    def clover(self, x, y, r, turn, shade=WHITE, stem=0.0):
        """Three round leaves turned to `turn` degrees at the end of their stem."""
        a = math.radians(turn)
        if stem:
            self.line([(x - stem * math.cos(a), y - stem * math.sin(a)), (x, y)], shade, r * 0.34)
        for d, q in ((0, 1.0), (-105, 0.86), (105, 0.86)):
            b = a + math.radians(d)
            self.dot(x + q * r * 0.72 * math.cos(b), y + q * r * 0.72 * math.sin(b), r * 0.55, shade)

    def mesh(self, box, shade=MESH, dark="#59646a", pitch=9):
        """Ground of grisaille: fine cross hatching."""
        x0, y0, x1, y1 = box
        self.glass([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], shade)
        for x in np.arange(x0, x1, pitch):
            self.line([(x, y0), (x, y1)], dark, 2.4)
        for y in np.arange(y0, y1, pitch):
            self.line([(x0, y), (x1, y)], dark, 2.4)

    def pearls(self, points, r, shade, pitch):
        p = np.asarray(points, float)
        steps = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        for s in np.linspace(0, steps[-1], max(2, round(steps[-1] / pitch)) + 1)[:-1]:
            self.dot(np.interp(s, steps, p[:, 0]), np.interp(s, steps, p[:, 1]), r, shade)

    def bars(self, *levels, w=12):
        for y in levels:
            half = self.half if y >= self.spring else math.sqrt(max(0, self.half**2 - (self.spring - y) ** 2))
            self.line([(self.cx - half, y), (self.cx + half, y)], LEAD, w)
            self.line([(self.cx - half, y - w * 0.2), (self.cx + half, y - w * 0.2)], "#5e6668", w * 0.2)

    def round_line(self, d):
        """Line at the depth `d` inside the edge: up one side, round the head, down the other."""
        r = self.half - d
        return [(self.cx - r, self.foot - d), *arc(self.cx, self.spring, r, 180, 360, n=40), (self.cx + r, self.foot - d)]

    def edge(self, unit, deep, side, head, first, foot):
        """Repeats `unit(period)`, drawn on (s along the edge, t from it), round the light: `side` units a side, `head` in the round head."""
        r, cx, spring = self.half, self.cx, self.spring
        pitch = (self.foot - deep - spring) / side
        for k in range(math.ceil(side)):
            self.turn, y = k, spring + (k + first) * pitch
            for s in (-1, 1):
                self.through(lambda a, t, y=y, s=s: (cx + s * (r - t), y + a), lambda: unit(pitch))
        step = 180 / head
        real = math.radians(step) * (r - deep / 2)
        for k in range(head):
            self.turn, turn = k, math.radians(180 + (k + 0.5) * step)
            self.through(lambda a, t, turn=turn: (cx + (r - t) * math.cos(turn + a / (r - deep / 2)), spring + (r - t) * math.sin(turn + a / (r - deep / 2))), lambda: unit(real))
        wide = 2 * (r - deep) / foot
        for k in range(foot):
            self.turn = k
            self.through(lambda a, t, k=k: (cx - r + deep + (k + 0.5) * wide + a, self.foot - t), lambda: unit(wide))

    def corners(self, deep, ground, petal, frame):
        for s in (-1, 1):
            x0, y0, x1, y1 = self.cx + s * self.half, self.foot, self.cx + s * (self.half - deep), self.foot - deep
            self.glass([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], frame, 7)
            x, y, q = (x0 + x1) / 2, (y0 + y1) / 2, deep * 0.34
            self.glass([(x - q, y - q), (x + q, y - q), (x + q, y + q), (x - q, y + q)], ground, 6)
            for a in range(0, 360, 45):
                c = math.radians(a)
                self.leaf([(x, y), (x + q * 0.86 * math.cos(c), y + q * 0.86 * math.sin(c))], q * 0.42, petal, 2, 2)
            self.dot(x, y, q * 0.2, mixed(petal, "#ffffff", 0.3), 3)

    def cut(self, points, shade, w=5, bend=True):
        """Shape of clear glass spared in the grisaille, ringed with black."""
        points = smooth(points, True, 5) if bend else list(points)
        self.line([*points, points[0]], LEAD, w)
        self.glass(points, shade)

    def curl(self, points, w, shade=WHITE):
        """Tendril that ends in a ball."""
        self.line(points, LEAD, w + 5, True)
        self.dot(*points[-1], w * 0.95 + 2.5, LEAD)
        self.line(points, shade, w, True)
        self.dot(*points[-1], w * 0.95, shade)

    def veins(self, foot, tips, w=1.3):
        for tip in tips:
            self.line([foot, ((foot[0] + tip[0]) / 2 + (tip[1] - foot[1]) * 0.08, (foot[1] + tip[1]) / 2 - (tip[0] - foot[0]) * 0.08), tip], "#59636a", w, True)

    def palm(self, axis, wide, gold, deep):
        """Long acanthus of the borders: hatched towards its foot, a scalloped clear tip."""
        p = np.asarray(smooth(axis, n=8), float)
        t = np.linspace(0, 1, len(p))
        way = np.gradient(p, axis=0)
        way /= np.maximum(1e-9, np.hypot(*way.T))[:, None]
        side, half = np.c_[-way[:, 1], way[:, 0]], (wide / 2 * np.sin(np.pi * np.clip(0.1 + 0.86 * t**0.8, 0, 1)) ** 0.8)[:, None]
        left, right = p + side * half, p - side * half
        self.cut([tuple(q) for q in [*left, *right[::-1]]], gold, 5, False)
        n = int(len(p) * 0.66)
        core = [tuple(q) for q in [*(p + side * half * 0.62)[1:n], *(p - side * half * 0.62)[1:n][::-1]]]
        self.glass(core, mixed(gold, deep, 0.35))
        self.line([*core, core[0]], deep, 1.6)
        for i in range(2, n - 2, 2):
            self.line([tuple((p + side * half * 0.6)[i]), tuple((p - side * half * 0.6)[i + 2])], deep, 1.1)
            self.line([tuple((p - side * half * 0.6)[i]), tuple((p + side * half * 0.6)[i + 2])], deep, 1.1)
        for i in range(n, len(p) - 3, 5):
            for s in (left, right):
                self.line([tuple(p[i] + (s[i] - p[i]) * 0.25), tuple(p[i + 2] + (s[i + 2] - p[i + 2]) * 0.8)], deep, 1.4)

    def finish(self, much=0.13, sunlit=False):
        """Seen from outside by day, over the shade of the nave: colours a little deeper; slight waves of the old glass.

        `sunlit`: a light that the sun strikes from outside, which would wash it out."""
        rgb = self.image.convert("RGB")
        rng = np.random.default_rng(7)
        w, h = rgb.size
        wave = Image.fromarray(rng.integers(96, 160, (h // 90 + 2, w // 60 + 2), "uint8")).resize((w, h), Image.BICUBIC)
        rgb = ImageChops.overlay(rgb, Image.merge("RGB", [wave] * 3))
        rgb = Image.blend(rgb, Image.new("RGB", rgb.size, "#39434a"), much)
        if sunlit:
            rgb = rgb.point(lambda v: round(v * 0.6))
        self.image.paste(rgb)


# ------------------------------------------------------------------------------------------------ Saints of the nave
def saints_edge(g):
    def unit(p):
        q = p / 2
        bow = smooth([(-q, 27), (-0.62 * q, 42), (-0.24 * q, 78), (0, 106), (0.24 * q, 78), (0.62 * q, 42), (q, 27)])
        g.glass([(-q, 20), (q, 20), (q, 108), (-q, 108)], RED)
        g.glass([(-q, 20), *bow, (q, 20)], CORAL)
        for s in (-1, 1):
            g.line([(0, 22), (s * 25, 60)], GOLD, 7)
            g.leaf([(s * 3, 104), (s * 0.2 * q, 78), (s * 0.56 * q, 46), (s * 0.99 * q, 31)], 31, GREEN, 6, 4)
            g.clover(s * q, 74, 15, 90, GOLD, 12)
        g.leaf([(0, 100), (0, 26)], 38, "#cfdcf0", 4, 4, "#5f7fb4")
        for x, t in ((-13, 104), (13, 104), (0, 93)):
            g.dot(x, t, 13, CORAL, 3)

    g.edge(unit, 122, 5, 5, 0.5, 3)
    for d, w in ((9, 15), (116, 13)):
        g.line(g.round_line(d), LEAD, w + 10)
        g.line(g.round_line(d), BLUE, w)
    for y0, y1 in ((g.foot - 9, g.foot - 9), (g.foot - 116, g.foot - 116)):
        g.line([(g.cx - g.half, y0), (g.cx + g.half, y1)], LEAD, 25)
        g.line([(g.cx - g.half, y0), (g.cx + g.half, y1)], BLUE, 15)
    # Rose at the crown.
    g.flower(g.cx, g.spring - g.half + 54, 44, GOLD, "#a86a12", 6, 30)
    g.corners(124, CORAL, SUN, BLUE)


def grisaille(g):
    g.mesh((300, 185, 955, 1690), "#98a3a9", "#4a555b", 6.4)
    for y in (348, 638, 928, 1218, 1508):
        for x in (465, 789):
            for a in range(0, 360, 90):
                c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
                g.dot(x + 72 * c, y + 72 * s, 80, WHITE, 6)
            for a in range(0, 360, 90):
                c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
                g.dot(x + 72 * c, y + 72 * s, 67, LEAD)
                g.inside(arc(x + 72 * c, y + 72 * s, 64), lambda c=c, s=s: g.mesh((x + 72 * c - 66, y + 72 * s - 66, x + 72 * c + 66, y + 72 * s + 66), "#98a3a9", "#4a555b", 6.4))
            for a in range(0, 360, 90):
                g.clover(x + 106 * math.cos(math.radians(a)), y + 106 * math.sin(math.radians(a)), 19, a, stem=66)
                for d in (-1, 1):
                    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
                    p = lambda u, v, d=d, c=c, s=s: (x + u * c - d * v * s, y + u * s + d * v * c)
                    # Half palm that bends outwards and the tendril between it and the stem.
                    g.cut([p(44, 14), p(62, 30), p(66, 52), p(82, 58), p(98, 48), p(92, 38), p(84, 36), p(78, 24), p(62, 16)], WHITE, 4)
                    g.veins(p(48, 17), (p(70, 48), p(88, 48), p(76, 30)))
                    g.curl([p(88, 12), p(108, 20), p(120, 34), p(110, 44), p(104, 36)], 4.6)
                b = math.radians(a + 45)
                g.came([(x + 30 * math.cos(b), y + 30 * math.sin(b)), (x + 102 * math.cos(b), y + 102 * math.sin(b))], 5)
            g.flower(x, y, 45, CREAM, BLUE, 12, 0, 0)
            g.dot(x, y, 25, "#1f49a8", 5)
            g.flower(x, y, 20, AZURE, WHITE, 8, 0, 0)
        for x in (627, 303, 951):
            for a in range(0, 360, 45):
                g.clover(x + 62 * math.cos(math.radians(a)), y + 145 + 62 * math.sin(math.radians(a)), 14, a, stem=40)
            g.dot(x, y + 145, 26, RED, 5)
            g.flower(x, y + 145, 22, CORAL, RED, 8, 0, 0)


FRAME = [(850, 640), (850, 716), *smooth([(850, 716), (905, 775), (938, 850), (947, 925), (938, 1000), (905, 1075), (850, 1134)]), (850, 1216), (772, 1216), *arc(627, 1186, 146, 12, 168), (404, 1216), (404, 1134), *smooth([(404, 1134), (349, 1075), (316, 1000), (307, 925), (316, 850), (349, 775), (404, 716)]), (404, 640), (404, 632), (482, 632), *arc(627, 662, 146, 192, 348), (772, 632), (850, 632)]


def garland(g):
    """Leaves and flowers round the medallion, the same above and below, left and right."""

    def quarter():
        g.leaf([(452, 610), (425, 590), (430, 560), (470, 520), (492, 505)], 48, MAUVE, 5, 5)
        g.dot(412, 607, 8, MAUVE, 4)
        g.leaf([(296, 795), (330, 772), (362, 735), (388, 688)], 58, PINK, 7, 5)
        g.leaf([(610, 488), (560, 440), (512, 448), (482, 490)], 46, MINT, 6, 5)
        g.leaf([(585, 498), (540, 478), (506, 494)], 34, "#cfd02c", 4, 5)
        g.line([(575, 448), (552, 425)], MAUVE, 9)
        g.flower(547, 408, 27, "#8f78b8", MAUVE, 5, 20)

    def half():
        g.leaf([(610, 440), (585, 400), (592, 340), (622, 296)], 40, AZURE, 6, 5)
        g.leaf([(644, 440), (669, 400), (662, 340), (632, 296)], 40, AZURE, 6, 5)
        g.glass([(627, 332), (648, 372), (640, 405), (614, 405), (606, 372)], "#2f7a58", 5, True)
        for y in (350, 366, 382, 396):
            g.line([(610, y), (644, y + 8)], "#103a2a", 3)
            g.line([(644, y), (610, y + 8)], "#103a2a", 3)
        g.leaf([(612, 498), (584, 470), (578, 448)], 26, CORAL, 3, 4)
        g.leaf([(642, 498), (670, 470), (676, 448)], 26, CORAL, 3, 4)
        g.leaf([(627, 502), (627, 428)], 44, CORAL, 4, 4)
        g.dot(627, 489, 8, SUN, 3, 11)

    flip = lambda x, y: (x, 1850 - y)
    for paint in (lambda: g.both(quarter), half):
        paint()
        g.through(flip, paint)


def clasps(g):
    def clasp():
        g.leaf([(266, 925), (176, 925)], 58, AZURE, 5, 5)
        for s in (-1, 1):
            g.leaf([(292, 925 + s * 26), (250, 925 + s * 48), (246, 925 + s * 92), (274, 925 + s * 118), (298, 925 + s * 100)], 58, TEAL, 6, 5)
            g.dot(304, 925 + s * 126, 9, SUN, 4)
        g.glass([(272, 893), (300, 905), (336, 893), (340, 925), (336, 957), (300, 945), (272, 957), (283, 925)], CORAL, 6)
        g.tone([(300, 910), (330, 900), (334, 922), (300, 924)], "#ffb0a4", 0.5, 3)
        g.dot(308, 925, 11, GOLD, 4)

    g.both(clasp)


def medallion(g, scene):
    g.inside(FRAME, scene)
    for w, tone in ((44, LEAD), (36, GOLD), (28, LEAD)):
        g.line([*FRAME, FRAME[0]], tone, w)
    g.pearls([*FRAME, FRAME[0]], 7.5, SUN, 22.5)


@fine
def saint_light(pen, scene, bars):
    g = Light(pen, 627, 472, 515, 1808)
    g.inside([(303, 1680), *arc(627, 515, 324, 180, 360, n=40), (951, 1680)], lambda: (grisaille(g), garland(g)))
    saints_edge(g)
    inner = [*g.round_line(136)[1:-1]]
    line = [(491 - 200 + 0, 1682), *inner, (963, 1682), (291, 1682)]
    g.line(line, LEAD, 20)
    g.pearls(line, 6, CREAM, 14.5)
    medallion(g, lambda: scene(g))
    clasps(g)
    g.bars(186, 505, 1340, 1690)
    for y, *spans in bars:
        for x0, x1 in spans:
            g.line([(x0, y), (x1, y)], LEAD, 12)
    g.finish(0.05)


def sky(g, bands, level):
    """Sky of streaked glass: `bands` of (level, tone from there down), then long brush strokes of grey and white."""
    for y in range(500, 1340, 4):
        k = max(i for i, (top, _, _) in enumerate(bands) if y >= top)
        top, a, b = bands[k]
        end = bands[k + 1][0] if k + 1 < len(bands) else level
        g.glass([(290, y), (965, y), (965, y + 5), (290, y + 5)], mixed(a, b, min(1, (y - top) / (end - top))))
    rng = np.random.default_rng(4)
    for _ in range(90):
        x, y, w = rng.uniform(270, 900), rng.uniform(510, level), rng.uniform(60, 260)
        g.brush([(x, y), (x + w / 2, y + rng.uniform(-4, 4)), (x + w, y + rng.uniform(-5, 5))], ("#eaf5fb", "#5d7fa8", "#bfe3f5")[rng.integers(3)], rng.uniform(3, 11), True, rng.uniform(0.12, 0.4))


def sheet(x0, y0, k):
    """Points read on an enlarged grid whose corner is (x0, y0), `k` times larger than the photograph."""
    return lambda *p: [(x0 + x / k, y0 + y / k) for x, y in p]


def halo(g, x, y, r, rim, lobes=44, beads=False):
    """Nimbus: black edge, pearls or a coloured ring, then a scalloped gold glory that pales towards the head."""
    g.dot(x, y, r, LEAD)
    if beads:
        g.pearls(arc(x, y, r * 0.925), r * 0.03, WHITE, r * 0.082)
        g.line(arc(x, y, r * 0.86), "#cfe6e2", r * 0.018)
        r *= 0.93
    else:
        g.line(arc(x, y, r * 0.93), rim, r * 0.055)
    for k in range(lobes):
        a = 2 * math.pi * k / lobes
        g.dot(x + r * 0.8 * math.cos(a), y + r * 0.8 * math.sin(a), r * 0.068, "#e2cb62")
    for q, t in ((0.83, 0.0), (0.79, 0.25), (0.74, 0.45), (0.68, 0.65), (0.62, 0.85)):
        g.dot(x, y, r * q, mixed("#ecd975", "#fbf7dc", t))
    for k in range(lobes * 2):
        a = math.pi * k / lobes
        g.line([(x + r * 0.55 * math.cos(a), y + r * 0.55 * math.sin(a)), (x + r * (0.7 + 0.1 * (k % 2)) * math.cos(a), y + r * (0.7 + 0.1 * (k % 2)) * math.sin(a))], "#fdf8df", r * 0.006)


def crossed_halo(g, x, y, r, arm, angles, beads):
    g.dot(x, y, r, LEAD)
    if beads:
        g.pearls(arc(x, y, r * 0.92), r * 0.045, WHITE, r * 0.118)
    else:
        g.line(arc(x, y, r * 0.93), WHITE, r * 0.05)
    g.dot(x, y, r * 0.86, "#e3a0c4")
    g.dot(x, y, r * 0.83, "#efe08e")
    g.dot(x, y, r * 0.66, "#f8f3cc")
    for a in angles:
        wedge = [*arc(x, y, r * 0.84, a - 17, a + 17), *arc(x, y, r * 0.45, a + 9, a - 9)]
        g.glass(wedge, arm)
        g.line([*wedge, wedge[0]], "#5a3a22", r * 0.022)


def curls(g, outline, guides, tones, wide, n, w, seed=1, wave=1.6):
    """Hair or beard painted lock by lock along the `guides`, kept inside its outline."""
    rng = np.random.default_rng(seed)
    middle = functools.reduce(lambda a, b: mixed(a, b, 0.5), tones)
    tones = [mixed(v, middle, 0.22) for v in tones]

    def paint():
        for guide in guides:
            # Masses of light and shade across the locks, then the locks.
            q = smooth(guide)
            for k in range(0, len(q) - 5, 3):
                g.brush(q[k : k + 6], tones[(k // 3) % 2], wide * 1.5, True, 0.35)
            p = np.asarray(smooth(guide, n=6), float)
            way = np.gradient(p, axis=0)
            way /= np.maximum(1e-9, np.hypot(*way.T))[:, None]
            side, t = np.c_[-way[:, 1], way[:, 0]], np.arange(len(p))
            for _ in range(n):
                a = rng.integers(0, max(1, len(p) - 7))
                b = min(len(p), a + rng.integers(7, 16))
                off = rng.uniform(-wide, wide) + wave * np.sin(t * rng.uniform(0.5, 0.9) + rng.uniform(0, 6.3))
                g.line([tuple(q) for q in (p + side * off[:, None])[a:b]], tones[rng.integers(len(tones))], w * rng.uniform(0.4, 1.1))

    g.inside(smooth(outline, True), paint)


def grain(g, points, much, seed=3):
    """Stipple of the enamel, coarser than the glass."""
    pts = g.px(smooth(points, True))
    x0, y0 = (int(min(p[k] for p in pts)) for k in (0, 1))
    x1, y1 = (int(max(p[k] for p in pts)) + 1 for k in (0, 1))
    mask = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(mask).polygon([(x - x0, y - y0) for x, y in pts], fill=255)
    noise = np.random.default_rng(seed).normal(0, much, ((y1 - y0) // 2 + 1, (x1 - x0) // 2 + 1))
    noise = np.asarray(Image.fromarray(noise.astype("float32")).resize((x1 - x0, y1 - y0), Image.BILINEAR))
    part = g.image.crop((x0, y0, x1, y1))
    rgb = np.clip(np.asarray(part.convert("RGB")).astype(float) + noise[..., None], 0, 255).astype("uint8")
    g.image.paste(Image.fromarray(rgb), (x0, y0), mask)


def eye(g, white, iris, r, tone, lash, w):
    g.glass(white, "#cfc0b6", 0, True)
    g.inside(smooth(white, True), lambda: (g.dot(*iris, r, tone), g.dot(*iris, r * 0.45, "#14181c"), g.dot(iris[0] - r * 0.4, iris[1] - r * 0.4, r * 0.22, "#ffffff")))
    g.brush(lash, "#3a2018", w * 1.1, True)


def lily(g, x, y, r, turn=0.0, squash=1.0):
    """Open lily: six pointed petals with their grey rib, gold stamens."""
    q = lambda a, d: (x + r * d * math.cos(a), y + r * d * squash * math.sin(a))
    for k in (1, 3, 5, 0, 2, 4):
        a = math.radians(turn + 60 * k)
        petal = [q(a, 0.08), q(a - 0.58, 0.46), q(a - 0.44, 0.76), q(a, 1.06), q(a + 0.44, 0.76), q(a + 0.58, 0.46)]
        g.glass(petal, "#f7efe0" if k % 2 else "#fffaf0", 0, True)
        g.line([*smooth(petal, True), petal[0]], "#6d645a", r * 0.05)
        g.line([q(a, 0.2), q(a + 0.05, 0.8)], "#a99f92", r * 0.05)
        g.tone([q(a - 0.4, 0.15), q(a - 0.2, 0.6), q(a + 0.2, 0.6), q(a + 0.4, 0.15)], "#9d978c", 0.35, r * 0.08)
    for k in range(6):
        a = math.radians(turn + 30 + 60 * k)
        g.line([(x, y), q(a, 0.34)], "#7d8a4a", r * 0.05)
        g.dot(*q(a, 0.36), r * 0.06, "#b9882e")


def bud(g, a, b, w):
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    d = math.hypot(b[0] - a[0], b[1] - a[1])
    n = (-(b[1] - a[1]) / d * w, (b[0] - a[0]) / d * w)
    shape = [a, (m[0] + n[0], m[1] + n[1]), b, (m[0] - n[0], m[1] - n[1])]
    g.glass(shape, "#f8f0e2", 0, True)
    g.line([*smooth(shape, True), a], "#6d645a", w * 0.2)
    g.line([a, b], "#a99f92", w * 0.22)


def shaded(g, outline, base, dark, light, shades, lights, folds, w, lead=7, blur=6):
    """Piece of cloth: flat glass, its shades and lights softly washed, the folds drawn with the brush, then its lead."""
    line = smooth(outline, True)
    g.glass(line, base)

    def paint():
        for much, p in lights:
            g.tone(p, light, much, blur)
        for much, p in shades:
            g.tone(p, dark, much, blur)
        for f in folds:
            # Wide wash of shade, its light edge, then the dark stroke at the bottom of the fold.
            g.brush(f, dark, w * 5.5, True, 0.42)
            g.brush([(x + w * 2.6, y - w * 0.4) for x, y in f], light, w * 2.6, True, 0.55)
            g.brush(f, mixed(dark, "#0c0808", 0.35), w * 0.95, True, 0.9)

    g.inside(line, paint)
    grain(g, outline, 5)
    g.came([*line, line[0]], lead)


# Saddle bars across the medallions, which go round the haloes: level, then the spans.
JOSEPH_BARS = [(645, (155, 500), (722, 1099)), (922, (155, 1099)), (1192, (155, 1099))]
ANTHONY_BARS = [(642, (155, 420), (722, 1099)), (818, (155, 690), (815, 1099)), (1018, (155, 1099)), (1192, (155, 420), (835, 1099))]


def joseph(g):
    f, b = sheet(500, 570, 5), sheet(300, 780, 3)
    skin, tan, brown = "#dba98a", "#a4633c", "#5e2f1c"
    sky(g, [(500, "#1f9fe6", "#55b9ec"), (760, "#6fc3ee", "#cfebf8")], 880)
    for p in (f((800, 90), (1000, 80), (1130, 130), (1200, 240), (1010, 270)), f((1120, 450), (1550, 440), (1550, 660), (1140, 670)), f((1130, 1090), (1550, 1060), (1550, 1180), (1360, 1190))):
        g.tone(p, "#7a93b4", 0.5, 7)
    hill = b((0, 230), (110, 243), (180, 246), (290, 272), (350, 330), (450, 385), (450, 560), (0, 560))
    g.glass(hill, "#6f8cab")
    g.tone(b((180, 260), (290, 280), (420, 390), (250, 400)), "#8f8f9c", 0.6, 9)
    hill = b((1430, 300), (1560, 240), (1700, 160), (1830, 130), (1960, 120), (1960, 560), (1430, 560))
    g.glass(hill, "#7a94b6")
    g.tone(b((1500, 300), (1700, 210), (1840, 200), (1840, 400), (1500, 400)), "#8d8a94", 0.6, 10)
    g.glass(b((0, 450), (460, 440), (460, 1220), (0, 1220)), "#6d7f9c")
    g.glass(b((1480, 460), (1960, 430), (1960, 1220), (1480, 1220)), "#6b86ae")
    for much, tone, p in ((0.75, "#9a6f5a", ((60, 580), (260, 500), (420, 470), (420, 560), (200, 620), (120, 720), (230, 860), (300, 980), (180, 820), (80, 700))), (0.6, "#a88a8c", ((180, 780), (380, 770), (420, 900), (300, 930))), (0.7, "#c3ccdc", ((290, 960), (420, 950), (500, 1210), (380, 1215))), (0.6, "#a07f74", ((1500, 490), (1850, 470), (1700, 560), (1540, 560))), (0.7, "#cfdcec", ((1500, 440), (1850, 450), (1700, 480), (1500, 480))), (0.6, "#1d2c4a", ((1600, 760), (1800, 700), (1840, 900), (1640, 1080)))):
        g.tone(b(*p), tone, much, 9)
    rng = np.random.default_rng(9)
    for cx, cy, rx, ry, n in ((300, 640, 118, 118, 130), (330, 530, 60, 60, 40), (1705, 400, 34, 60, 40), (1745, 440, 50, 22, 20)):
        for _ in range(n):
            a, d = rng.uniform(0, 6.28), rng.uniform(0, 1) ** 0.5
            (x, y), = b((cx + rx * d * math.cos(a), cy + ry * d * math.sin(a)))
            g.dot(x, y, rng.uniform(4, 8), ("#1f4a44", "#2f6a58", "#14332f", "#4b8a72")[rng.integers(4)])
    for x, y, r, turn in ((1640, 660, 100, 10), (1700, 600, 95, 60), (1800, 620, 100, 30), (1705, 800, 110, 0), (1640, 880, 80, 40), (1560, 600, 60, 20), (1790, 740, 80, 70)):
        for k in range(6):
            a = math.radians(turn + 60 * k)
            p = b((x, y), (x + r * math.cos(a), y + r * math.sin(a)))
            g.leaf(p, r * 0.12, ("#3f86c4", "#2f6d92", "#4f95a4")[k % 3], 1, 2.4, "#17344e")
    halo(g, 611, 697, 118, WHITE, 46, True)
    # Lead under the whole figure: no daylight between two pieces of glass.
    g.glass(b((720, 28), (640, 62), (530, 170), (490, 330), (430, 480), (388, 660), (378, 830), (430, 1030), (530, 1225), (600, 1300), (1300, 1300), (1600, 1230), (1600, 1000), (1590, 720), (1500, 545), (1460, 350), (1385, 188), (1200, 100), (900, 60)), LEAD)
    # Purple tunic: body, then the sleeve in front of it.
    purple, deep, pale = "#8f78bd", "#4a2f52", "#c0afe4"
    shaded(g, b((720, 28), (790, 40), (870, 92), (905, 100), (930, 160), (970, 240), (992, 320), (1005, 420), (1005, 560), (1010, 660), (930, 760), (830, 860), (770, 905), (740, 850), (660, 700), (640, 200), (690, 60)), purple, deep, pale,
           [(0.75, b((800, 470), (890, 440), (890, 560), (850, 650), (780, 690), (770, 560))), (0.6, b((860, 200), (920, 330), (930, 600), (900, 670), (900, 430))), (0.55, b((760, 770), (930, 730), (850, 850), (770, 890))), (0.4, b((960, 260), (1004, 420), (1008, 650), (970, 600)))],
           [(0.7, b((740, 60), (830, 90), (870, 250), (820, 330), (760, 200))), (0.5, b((930, 330), (965, 430), (955, 640), (925, 600)))],
           [b((790, 130), (850, 270), (860, 400), (820, 520)), b((840, 120), (895, 280), (905, 430), (870, 600)), b((900, 170), (940, 330), (945, 480), (930, 620)), b((790, 640), (850, 690), (920, 705), (960, 690)), b((880, 600), (860, 650), (870, 690)), b((775, 745), (850, 735), (940, 722)), b((775, 772), (850, 766), (915, 752)), b((800, 780), (790, 860)), b((840, 772), (822, 850)), b((880, 765), (868, 815))], 2.6)
    g.line(b((765, 58), (790, 80), (850, 100), (900, 105)), LEAD, 3.4, True)
    shaded(g, b((690, 35), (640, 62), (572, 108), (530, 170), (505, 250), (490, 330), (460, 400), (430, 480), (408, 570), (388, 660), (380, 740), (378, 830), (395, 930), (430, 1030), (480, 1130), (530, 1225), (590, 1215), (600, 1090), (592, 1000), (618, 925), (690, 878), (688, 780), (668, 640), (662, 540), (590, 520), (580, 400), (590, 250), (610, 120)), purple, deep, pale,
           [(0.75, b((395, 800), (470, 745), (560, 775), (640, 770), (560, 810), (470, 840), (420, 880))), (0.7, b((480, 1050), (490, 950), (560, 850), (680, 830), (680, 870), (600, 900), (530, 960))), (0.5, b((440, 700), (560, 690), (660, 640), (668, 720), (560, 740))), (0.45, b((590, 250), (560, 420), (580, 520), (600, 500)))],
           [(0.7, b((540, 200), (580, 150), (560, 330), (520, 480), (470, 560), (490, 380))), (0.6, b((410, 950), (470, 890), (460, 1040), (440, 1010))), (0.6, b((530, 1040), (590, 1010), (590, 1190), (550, 1190)))],
           [b((420, 612), (480, 606), (560, 598), (640, 588)), b((402, 700), (450, 662), (520, 668), (610, 655)), b((396, 762), (470, 712), (550, 735), (640, 700)), b((400, 805), (470, 752), (560, 768), (660, 788)), b((412, 852), (500, 802), (590, 806), (660, 800)), b((450, 920), (540, 858), (620, 838), (686, 828)), b((484, 1060), (500, 950), (560, 888), (660, 862)), b((505, 1040), (545, 950), (610, 905)), b((560, 700), (590, 740), (640, 760))], 2.6)
    g.glass(b((606, 1105), (700, 1135), (680, 1225), (598, 1225)), "#c0492e", 6)
    g.tone(b((640, 1120), (690, 1140), (670, 1210), (630, 1210)), "#f09070", 0.5, 5)
    # Olive mantle and its turquoise lining.
    shaded(g, b((1010, 355), (1062, 368), (1090, 420), (1100, 470), (1078, 550), (1030, 632), (1008, 560)), "#4cc3dc", "#1f6f94", "#b7effa", [(0.5, b((1060, 380), (1098, 470), (1050, 590), (1050, 480)))], [], [b((1040, 380), (1050, 480), (1025, 600))], 2)
    shaded(g, b((1660, 700), (1560, 600), (1500, 545), (1480, 640), (1380, 606), (1320, 625), (1298, 700), (1290, 900), (1275, 1050), (1250, 1145), (1190, 1080), (1150, 960), (1122, 830), (1130, 700), (1145, 640), (1195, 560), (1205, 480), (1110, 455), (1085, 550), (1078, 640), (1060, 720), (1040, 800), (1010, 920), (965, 1040), (900, 1140), (820, 1232), (585, 1262), (598, 1370), (680, 1520), (800, 1620), (990, 1670), (1160, 1640), (1310, 1530), (1400, 1380), (1430, 1290), (1610, 1240), (1610, 1000), (1575, 880), (1600, 790)), "#77701e", "#2a2008", "#bdb648",
           [(0.8, b((1480, 650), (1590, 720), (1600, 800), (1560, 880), (1500, 800))), (0.75, b((1500, 850), (1560, 880), (1600, 1010), (1600, 1220), (1530, 1220))), (0.6, b((1100, 470), (1200, 490), (1190, 560), (1100, 620))), (0.55, b((600, 1290), (700, 1430), (830, 1560), (1000, 1600), (900, 1650), (700, 1540))), (0.5, b((1140, 900), (1180, 1080), (1230, 1150), (1150, 1250), (1040, 1330), (1100, 1100))), (0.5, b((1340, 680), (1370, 900), (1340, 1200), (1310, 1200), (1330, 900)))],
           [(0.75, b((680, 1290), (820, 1330), (960, 1270), (1000, 1290), (880, 1400), (760, 1390))), (0.6, b((1330, 650), (1350, 900), (1300, 1220), (1285, 1100), (1310, 850))), (0.6, b((1400, 700), (1430, 900), (1430, 1200), (1390, 1200))), (0.5, b((1090, 760), (1110, 900), (1040, 1050), (1050, 900))), (0.5, b((1120, 1350), (1150, 1280), (1130, 1450), (1080, 1520)))],
           [b((1350, 632), (1335, 900), (1300, 1220), (1215, 1510)), b((1378, 626), (1392, 900), (1372, 1230)), b((1398, 626), (1440, 850), (1452, 1210)), b((1420, 640), (1500, 850), (1532, 1210)), b((1440, 650), (1530, 740), (1580, 790)), b((1160, 640), (1115, 800), (1050, 1000), (920, 1200), (790, 1290)), b((1130, 880), (1080, 1040), (960, 1200)), b((1190, 1085), (1120, 1260), (1010, 1440), (960, 1640)), b((1240, 1150), (1205, 1290), (1090, 1480), (1010, 1640)), b((650, 1280), (740, 1330), (880, 1320), (1010, 1240)), b((612, 1300), (720, 1420), (870, 1440), (1010, 1350), (1100, 1250)), b((650, 1400), (770, 1490), (920, 1500), (1030, 1430)), b((1390, 1290), (1330, 1420), (1230, 1540))], 3)
    shaded(g, b((1082, 636), (1010, 700), (900, 800), (775, 912), (802, 965), (802, 1050), (782, 1130), (785, 1222), (835, 1222), (905, 1130), (962, 1040), (1012, 920), (1042, 780), (1064, 700)), "#4cc3dc", "#17567c", "#c4f4fc",
           [(0.65, b((960, 780), (870, 890), (800, 940), (800, 1000), (900, 920), (980, 830))), (0.55, b((950, 900), (870, 1060), (800, 1200), (830, 1210), (920, 1080)))], [(0.6, b((860, 860), (960, 770), (900, 850), (830, 910)))],
           [b((1040, 700), (950, 800), (860, 890), (795, 940)), b((1030, 780), (940, 900), (830, 1000)), b((1000, 880), (900, 1010), (800, 1090)), b((930, 1040), (860, 1090), (795, 1110))], 2.2)
    # Halo of the Child, behind the beard; then the head, painted feature by feature.
    crossed_halo(g, 700, 813, 73, "#dd9a5e", (-32, -122, 58), False)
    neck = f((400, 850), (395, 940), (375, 985), (330, 1050), (420, 1112), (495, 1140), (480, 1050), (440, 980))
    g.glass(neck, "#c98f70", 5, True)
    g.line(f((305, 1063), (400, 1108), (500, 1152)), LEAD, 9, True)
    g.line(f((308, 1068), (400, 1112), (498, 1155)), "#e9d24e", 4, True)
    hair = f((500, 290), (440, 300), (380, 330), (330, 370), (285, 410), (262, 460), (255, 520), (240, 600), (215, 680), (210, 740), (225, 800), (240, 860), (250, 910), (290, 950), (340, 990), (375, 985), (395, 940), (402, 850), (440, 700), (520, 560), (760, 560), (800, 700), (830, 795), (850, 800), (858, 740), (878, 660), (870, 590), (845, 535), (830, 480), (790, 390), (770, 330), (700, 305), (650, 285), (580, 285))
    g.glass(hair, "#8d8379", 6, True)
    curls(g, hair, [f((720, 330), (600, 310), (480, 330), (380, 380), (310, 450), (290, 560), (260, 680), (260, 780), (300, 900), (350, 970)), f((760, 420), (640, 380), (520, 400), (430, 440), (370, 520), (340, 640), (320, 740)), f((740, 440), (620, 460), (520, 460), (430, 470)), f((780, 370), (810, 460), (840, 560), (850, 660), (840, 770))], ("#cfc7bd", "#6a6058", "#efe9e0", "#4e453f", "#a79c90"), 11, 120, 1.5, 2)
    ear = f((318, 760), (345, 742), (385, 752), (402, 800), (402, 858), (365, 852), (332, 808))
    g.glass(ear, "#cf9070", 0, True)
    g.line([*smooth(ear, True)], brown, 2, True)
    g.tone(f((345, 765), (375, 775), (380, 820), (355, 805)), brown, 0.5, 2)
    face = f((405, 490), (440, 480), (520, 490), (610, 495), (690, 470), (760, 435), (800, 480), (812, 600), (826, 740), (822, 830), (780, 900), (700, 950), (600, 960), (500, 920), (430, 850), (395, 760), (392, 640))
    g.glass(face, skin, 0, True)

    def features():
        for much, tone, p in ((0.75, "#b0693f", f((690, 475), (800, 470), (815, 600), (740, 585), (700, 560))), (0.6, "#f6dccb", f((430, 520), (530, 510), (570, 600), (500, 640), (425, 610))), (0.6, tan, f((395, 500), (420, 520), (425, 700), (400, 780), (385, 640))),
                              (0.7, "#c9713f", f((430, 740), (450, 800), (540, 900), (600, 900), (600, 840), (560, 850), (500, 800))), (0.85, "#fdeee6", f((470, 770), (520, 760), (560, 800), (550, 835), (510, 830))), (0.8, "#a5562c", f((760, 700), (815, 690), (822, 800), (780, 820))),
                              (0.85, "#a04f22", f((495, 700), (540, 665), (610, 655), (625, 690), (605, 735), (550, 742), (510, 735))), (0.9, "#a04f22", f((712, 655), (745, 610), (800, 610), (806, 665), (770, 685), (725, 680))),
                              (0.6, "#e8c3a8", f((530, 690), (570, 672), (600, 685), (580, 705), (540, 708))), (0.6, "#e8b795", f((735, 645), (765, 630), (790, 635), (780, 655), (745, 660))),
                              (0.85, "#94431c", f((706, 680), (735, 740), (762, 800), (745, 830), (728, 780), (712, 730))), (0.6, "#f8ddcb", f((665, 640), (695, 650), (700, 760), (685, 815), (662, 810), (672, 730))), (0.7, "#a5562c", f((640, 660), (660, 680), (655, 780), (635, 770)))):
            g.tone(p, tone, much, 2.6)
        for p, w in ((f((482, 655), (530, 634), (580, 630), (628, 627)), 2.4), (f((704, 650), (716, 612), (748, 590), (795, 586)), 2.4), (f((512, 706), (540, 688), (580, 682), (612, 700)), 1.2), (f((722, 652), (750, 640), (800, 650)), 1.2)):
            g.brush(p, brown, w, True)
        g.brush(f((525, 713), (560, 722), (608, 704)), "#3a1c12", 2.6, True)
        g.brush(f((722, 662), (760, 674), (803, 664)), "#3a1c12", 2.6, True)
        g.dot(*f((575, 716))[0], 3, "#2e1a14", ry=1.8)
        g.dot(*f((768, 669))[0], 3, "#2e1a14", ry=1.8)
        g.brush(f((540, 736), (575, 740), (605, 728)), tan, 1.4, True)
        g.brush(f((652, 800), (650, 826), (685, 846), (725, 842), (765, 828), (758, 796)), brown, 1.9, True)
        g.brush(f((740, 838), (762, 828)), "#3a1c12", 2.4)
        g.brush(f((735, 580), (740, 600)), tan, 1.2)
        g.tone(f((640, 860), (820, 830), (790, 960), (680, 960)), "#c98a64", 0.7, 3)

    g.inside(smooth(face, True), features)
    grain(g, face, 7)
    fringe = f((405, 500), (400, 440), (440, 400), (560, 390), (700, 390), (770, 400), (790, 432), (740, 445), (690, 472), (610, 497), (520, 492), (450, 482))
    curls(g, fringe, [f((770, 420), (680, 430), (590, 450), (500, 450), (410, 480)), f((760, 400), (640, 400), (520, 420), (420, 450))], ("#d9d2c9", "#6a6058", "#efe9e0", "#857a70"), 12, 110, 1.5, 4, 2)
    beard = f((398, 800), (420, 870), (430, 950), (455, 1010), (470, 1080), (500, 1140), (530, 1200), (560, 1290), (610, 1370), (665, 1428), (710, 1405), (735, 1350), (735, 1290), (790, 1275), (762, 1210), (756, 1130), (780, 1070), (850, 1020), (897, 985), (882, 930), (862, 870), (830, 815), (780, 828), (735, 846), (690, 850), (640, 880), (600, 940), (540, 925), (490, 880), (450, 830), (415, 770))
    body = smooth(beard, True)
    g.glass(body, "#8f867e")
    curls(g, beard, [f((410, 800), (450, 920), (500, 1040), (560, 1180), (640, 1380)), f((480, 880), (550, 1000), (600, 1140), (660, 1300), (680, 1420)), f((640, 960), (650, 1080), (660, 1200), (700, 1380)), f((740, 960), (710, 1080), (700, 1200), (720, 1330)), f((860, 960), (790, 1040), (730, 1130), (720, 1260)), f((830, 830), (850, 900), (880, 980)), f((830, 830), (760, 850), (680, 860), (630, 900), (590, 980))], ("#d6cfc6", "#6c625a", "#f6f1ea", "#4c433d", "#aca296"), 9, 85, 1.6, 5, 1.4)
    g.tone(f((640, 960), (790, 940), (740, 1010), (670, 1010)), "#f4efe8", 0.45, 4)
    lips = f((672, 922), (725, 896), (795, 888), (775, 925), (735, 942), (695, 940))
    g.glass(lips, "#a8543a", 0, True)
    g.line(f((674, 922), (725, 912), (792, 893)), "#4a1c12", 1.8, True)
    g.line(f((700, 930), (735, 934), (772, 920)), "#c97a5c", 2, True)
    outer = smooth(f((495, 1130), (530, 1200), (560, 1290), (610, 1370), (665, 1428), (710, 1405), (735, 1350), (735, 1290)))
    g.came(outer, 5)
    g.line(f((500, 1140), (700, 1060), (890, 962)), "#4a4038", 1.6)
    # The Child, his cheek against the beard.
    red, night, rose = "#c3202b", "#4a060c", "#f0615c"
    curly = f((760, 1160), (758, 1110), (790, 1060), (840, 1015), (900, 990), (970, 973), (1040, 985), (1085, 1010), (1110, 1060), (1160, 1090), (1185, 1140), (1202, 1180), (1202, 1240), (1180, 1268), (1130, 1255), (1000, 1200), (850, 1240), (790, 1275), (768, 1230))
    g.glass(f((1130, 1230), (1160, 1290), (1222, 1335), (1150, 1370), (1090, 1410), (1050, 1330)), "#eadfd6", 4, True)
    g.glass(curly, "#a9623a", 6, True)
    curls(g, curly, [f((775, 1200), (780, 1120), (830, 1050), (920, 1010), (1020, 1010), (1080, 1050)), f((800, 1150), (860, 1090), (950, 1050), (1050, 1060)), f((1090, 1050), (1130, 1110), (1170, 1170), (1180, 1240)), f((1060, 1040), (1090, 1100), (1130, 1150))], ("#d99a68", "#6e341c", "#eebb8a", "#8a4726", "#c07a4c"), 7, 120, 1.7, 6, 2.4)
    little = f((785, 1195), (830, 1158), (900, 1112), (980, 1078), (1060, 1088), (1095, 1130), (1112, 1190), (1142, 1240), (1150, 1290), (1132, 1350), (1100, 1400), (1050, 1440), (1000, 1456), (950, 1440), (910, 1400), (870, 1340), (830, 1290), (790, 1265))
    g.glass(little, "#e2ad90", 0, True)

    def features():
        for much, tone, p in ((0.6, "#c07a55", f((790, 1200), (900, 1115), (1000, 1080), (1080, 1100), (1000, 1120), (880, 1180), (800, 1260))), (0.6, "#fbe6da", f((880, 1190), (980, 1140), (1040, 1150), (960, 1200), (900, 1240))), (0.75, "#fff1ea", f((1030, 1290), (1075, 1270), (1085, 1310), (1060, 1335))),
                              (0.55, "#cc6a4a", f((1000, 1300), (1040, 1340), (1090, 1350), (1060, 1400), (1010, 1360))), (0.6, "#b8724e", f((1080, 1130), (1130, 1230), (1145, 1300), (1110, 1380), (1100, 1280))), (0.55, "#b06a48", f((900, 1330), (930, 1360), (940, 1430), (890, 1390))),
                              (0.6, "#c58062", f((945, 1235), (965, 1220), (1020, 1215), (1035, 1250), (990, 1230))), (0.6, "#c58062", f((855, 1300), (890, 1280), (915, 1300), (880, 1305))), (0.6, "#fbe9de", f((925, 1270), (945, 1265), (965, 1340), (950, 1355)))):
            g.tone(p, tone, much, 2)
        eye(g, f((966, 1252), (982, 1236), (1005, 1230), (1026, 1240), (1008, 1256), (985, 1260)), f((998, 1244))[0], 2.6, "#58646c", f((962, 1250), (984, 1232), (1008, 1227), (1030, 1240)), 1.9)
        eye(g, f((868, 1326), (876, 1308), (894, 1300), (908, 1310), (902, 1326), (884, 1332)), f((888, 1316))[0], 2.6, "#58646c", f((866, 1324), (876, 1305), (896, 1297), (911, 1310)), 1.9)
        g.brush(f((946, 1220), (975, 1196), (1012, 1194)), "#8a4a2c", 1.9, True)
        g.brush(f((852, 1296), (874, 1278), (908, 1272)), "#8a4a2c", 1.9, True)
        g.brush(f((934, 1350), (946, 1370), (975, 1374), (1000, 1352), (990, 1336)), "#8a4a2c", 1.6, True)
        g.brush(f((930, 1275), (936, 1320)), "#b8785a", 1.1)
        g.tone(f((965, 1414), (990, 1398), (1012, 1392), (1034, 1378), (1024, 1402), (1000, 1420)), "#c05044", 0.8, 1.2)
        g.brush(f((962, 1414), (992, 1404), (1036, 1378)), "#6e241c", 1.4, True)

    g.inside(smooth(little, True), features)
    grain(g, little, 7)
    g.glass(f((1118, 1182), (1142, 1186), (1150, 1240), (1130, 1262), (1116, 1230)), "#d08a68", 0, True)
    g.line(f((1120, 1184), (1144, 1190), (1150, 1238), (1132, 1258)), "#7a3c22", 1.5, True)
    curls(g, curly, [f((800, 1130), (850, 1130), (900, 1100), (980, 1070), (1060, 1075)), f((1090, 1090), (1110, 1140), (1160, 1180), (1190, 1240))], ("#d99a68", "#eebb8a", "#8a4726"), 5, 60, 1.6, 8, 2)
    g.came(smooth(f((785, 1262), (830, 1292), (870, 1342), (912, 1402), (952, 1442), (1000, 1460), (1052, 1444), (1100, 1404), (1150, 1366), (1222, 1338))), 5)
    shaded(g, b((1335, 182), (1250, 235), (1180, 290), (1110, 320), (1084, 360), (1090, 412), (1150, 440), (1150, 472), (1205, 482), (1216, 545), (1200, 590), (1150, 650), (1136, 760), (1142, 870), (1180, 1010), (1250, 1112), (1282, 1000), (1288, 900), (1298, 700), (1312, 622), (1355, 598), (1482, 632), (1508, 560), (1492, 440), (1462, 350), (1420, 255), (1385, 188)), red, night, rose,
           [(0.6, b((1420, 280), (1490, 440), (1504, 560), (1470, 620), (1420, 540), (1440, 420))), (0.6, b((1290, 480), (1350, 500), (1330, 575), (1280, 560))), (0.5, b((1100, 330), (1090, 400), (1200, 440), (1280, 440), (1330, 400), (1250, 410), (1150, 390))), (0.5, b((1145, 880), (1180, 1000), (1250, 1110), (1270, 1030), (1210, 1000))), (0.4, b((1250, 640), (1290, 640), (1280, 880), (1240, 860)))],
           [(0.6, b((1300, 230), (1350, 210), (1390, 280), (1350, 330), (1290, 300))), (0.6, b((1120, 350), (1200, 330), (1260, 350), (1180, 380))), (0.6, b((1160, 690), (1200, 660), (1210, 820), (1180, 850))), (0.5, b((1220, 500), (1280, 510), (1270, 570), (1230, 570)))],
           [b((1300, 218), (1235, 270), (1180, 320)), b((1330, 240), (1352, 330), (1330, 410), (1260, 455)), b((1210, 300), (1190, 330), (1220, 350)), b((1400, 420), (1395, 500), (1370, 560), (1300, 585)), b((1290, 490), (1272, 545), (1310, 585)), b((1160, 455), (1220, 470), (1290, 460)), b((1290, 612), (1215, 630), (1180, 690), (1178, 780), (1196, 860), (1235, 910), (1278, 922)), b((1155, 905), (1215, 945), (1265, 950)), b((1440, 330), (1460, 430), (1450, 560))], 2.4)
    cuff = b((1060, 350), (1080, 330), (1112, 300), (1106, 290), (1070, 318), (1050, 342))
    g.glass(cuff, "#f4ece6", 3)
    for outline, lines in ((f((740, 1322), (764, 1290), (800, 1283), (832, 1328), (872, 1350), (852, 1386), (820, 1380), (790, 1368), (752, 1392), (735, 1386)), (f((765, 1300), (775, 1340), (758, 1375)), f((790, 1290), (802, 1335), (790, 1368)), f((812, 1310), (828, 1350), (822, 1378)))),
                           (f((680, 1476), (700, 1455), (712, 1440), (728, 1436), (760, 1470), (792, 1500), (798, 1440), (812, 1428), (828, 1445), (842, 1490), (852, 1540), (800, 1604), (768, 1624), (720, 1590), (684, 1560), (675, 1530), (690, 1512)), (f((702, 1460), (735, 1500), (755, 1530)), f((684, 1480), (720, 1530), (745, 1555)), f((722, 1442), (765, 1492), (790, 1530)), f((680, 1530), (710, 1555), (735, 1570))))):
        g.glass(outline, "#edc4aa", 5, True)
        g.inside(smooth(outline, True), lambda o=outline: g.tone([(x + 5, y + 6) for x, y in o], "#c58060", 0.4, 3))
        for p in lines:
            g.line(p, "#7e4630", 1.6, True)
    foot = b((1203, 985), (1215, 962), (1250, 944), (1282, 950), (1279, 994), (1240, 1000), (1215, 1002))
    g.glass(foot, "#f6ece4", 4, True)
    for x in (1222, 1234, 1246, 1258):
        g.line(b((x, 984), (x - 3, 999)), "#8a6858", 1.3)
    # Flowering staff on its black ground, and the hand that holds it.
    g.glass(b((640, 72), (690, 58), (742, 84), (752, 150), (792, 220), (812, 300), (830, 400), (800, 485), (762, 512), (762, 560), (752, 700), (752, 850), (700, 850), (680, 700), (668, 560), (600, 530), (568, 470), (578, 380), (588, 300), (574, 200), (600, 130)), LEAD, 0, True)
    g.line(b((728, 840), (745, 1230)), LEAD, 15)
    g.line(b((728, 845), (745, 1230)), "#7f9f9c", 9)
    g.line(b((724, 845), (741, 1230)), "#b4cdc8", 2)
    for k in range(10):
        y, s = 800 - 32 * k, 1 if k % 2 else -1
        g.leaf(b((718, y + 22), (718 + s * 22, y - 12), (712 + s * 5, y - 58)), 9, "#8d9a7c" if k % 3 else "#a5ab8e", 1, 2.4, "#4b5742")
    bud(g, *b((666, 62), (672, 168)), 5.4)
    bud(g, *b((716, 92), (698, 196)), 5.4)
    for x, y, r, turn, q in ((622, 480, 40, 20, 0.9), (770, 462, 32, 0, 0.7), (615, 372, 44, 50, 1), (768, 388, 46, 15, 0.8), (768, 250, 44, 70, 1), (635, 200, 52, 10, 1), (690, 302, 74, 28, 1)):
        (cx, cy), = b((x, y))
        lily(g, cx, cy, r / 3, turn, q)
    thumb = b((752, 942), (778, 948), (786, 985), (776, 1020), (760, 1048), (748, 1010))
    g.glass(thumb, "#c9704a", 4, True)
    g.glass(b((752, 1010), (766, 1000), (776, 1020), (760, 1048)), "#f0d8ca", 0, True)
    fist = b((640, 925), (682, 898), (712, 900), (722, 950), (732, 1005), (752, 1055), (756, 1092), (740, 1112), (712, 1102), (690, 1092), (650, 1082), (622, 1055), (603, 1005), (612, 955))
    g.glass(fist, "#f7e9df", 5, True)
    g.inside(smooth(fist, True), lambda: [g.tone(p, "#b5623f", m, 3) for m, p in ((0.75, b((600, 960), (640, 920), (650, 990), (640, 1050), (610, 1040))), (0.45, b((650, 1070), (710, 1085), (740, 1110), (690, 1110))))])
    for p in (b((684, 950), (692, 1025), (725, 1098)), b((660, 975), (668, 1035), (700, 1095)), b((640, 990), (645, 1040), (668, 1084)), b((706, 915), (716, 985), (748, 1060))):
        g.line(p, "#6e4636", 1.7, True)


def anthony(g):
    """Drawn in the frame of its own photograph, 1.245 times smaller."""
    f, b = sheet(500, 510, 5), sheet(365, 690, 3.6)
    cloth, dark, light = "#c4722f", "#4a1c08", "#ffbe80"
    sky(g, [(500, "#1c84cc", "#3f9ddb"), (818, "#cfe6f4", "#eef6fa")], 930)

    def scene():
        for p in (f((130, 150), (230, 160), (200, 350), (130, 320)), f((1000, 130), (1170, 140), (1190, 300), (1030, 300)), f((1000, 330), (1440, 340), (1440, 440), (1000, 440)), f((1450, 600), (1550, 660), (1550, 800), (1460, 760))):
            g.tone(p, "#7488ac", 0.6, 6)
        g.glass(b((60, 260), (150, 200), (230, 265), (300, 300), (370, 350), (370, 480), (60, 480)), "#b7cde0")
        g.glass(b((1500, 250), (1620, 200), (1740, 150), (1900, 140), (1900, 480), (1500, 480)), "#a6c6e0")
        g.tone(b((110, 300), (220, 260), (330, 350), (200, 380)), "#f2f7fb", 0.6, 6)
        g.glass(b((60, 500), (200, 460), (370, 430), (370, 1200), (60, 1200)), "#c2d4e6")
        g.glass(b((1480, 540), (1900, 530), (1900, 700), (1480, 700)), "#c99a80")
        g.tone(b((90, 480), (360, 430), (350, 500), (120, 580)), "#c98a68", 0.8, 6)
        g.tone(b((190, 730), (345, 690), (345, 800), (250, 760)), "#d59a72", 0.8, 6)
        # Village church in the distance.
        for x, y, w, h in ((1655, 185, 80, 160), (1560, 330, 130, 90), (1700, 320, 95, 110), (1605, 420, 90, 50)):
            g.glass(b((x, y), (x + w, y), (x + w, y + h), (x, y + h)), "#efe6e4")
            g.tone(b((x + w * 0.6, y), (x + w, y), (x + w, y + h), (x + w * 0.6, y + h)), "#a9a4bc", 0.6, 2, False)
            g.line(b((x, y), (x, y + h)), "#7d7084", 1.2)
            g.line(b((x + w, y), (x + w, y + h)), "#7d7084", 1.2)
        for roof in (((1650, 185), (1665, 160), (1695, 145), (1725, 160), (1740, 185)), ((1552, 332), (1600, 286), (1650, 288), (1692, 336)), ((1698, 335), (1790, 274), (1800, 330)), ((1605, 470), (1640, 436), (1690, 470))):
            g.glass(b(*roof), "#c47a72")
            g.line(b(*roof, roof[0]), "#7d4a4c", 1.4)
        for x, y in ((1668, 205), (1690, 202), (1712, 205), (1670, 240), (1684, 240), (1704, 240), (1718, 240), (1570, 352), (1590, 352), (1610, 352), (1632, 352), (1655, 352), (1718, 350), (1745, 350), (1772, 350)):
            g.dot(*b((x, y))[0], 1.7, "#544a5c", ry=3.4)
        rng = np.random.default_rng(3)
        for x0, x1, y0, y1, n in ((1550, 1800, 440, 535, 120), (1660, 1740, 400, 470, 40)):
            for _ in range(n):
                g.dot(*b((rng.uniform(x0, x1), rng.uniform(y0, y1)))[0], rng.uniform(2.5, 5), ("#4f8f9c", "#86b4c4", "#2f6a7a", "#b7d2dc")[rng.integers(4)])
        for x0, x1, y0, y1, n in ((215, 345, 750, 940, 60), (380, 530, 960, 1150, 60), (1570, 1720, 670, 900, 50)):
            for _ in range(n):
                x, y, a = rng.uniform(x0, x1), rng.uniform(y0, y1), rng.uniform(0, 6.28)
                g.leaf(b((x, y), (x + 34 * math.cos(a), y + 34 * math.sin(a))), 5, ("#5f8fc0", "#8fb4d6", "#41719c")[rng.integers(3)], 1, 1.6, "#24425e")
        halo(g, 623.5, 604, 83, "#d99ad0", 40)
        # Lead under the whole figure: no daylight between two pieces of glass.
        g.glass(b((560, 40), (420, 210), (356, 312), (345, 700), (390, 900), (545, 960), (560, 1200), (1560, 1165), (1560, 860), (1500, 650), (1530, 300), (1440, 190), (1100, 60)), LEAD)
        # Frock: skirt, sleeves, cape.
        shaded(g, b((540, 940), (515, 1150), (560, 1300), (640, 1440), (760, 1560), (1000, 1600), (1240, 1540), (1360, 1330), (1385, 1185), (1560, 1165), (1575, 950), (1545, 850), (1440, 940), (1330, 880), (1180, 820), (1080, 900), (800, 880)), cloth, dark, light,
               [(0.85, b((540, 950), (690, 960), (690, 1440), (600, 1360), (520, 1150))), (0.7, b((800, 900), (850, 890), (800, 1200), (800, 1520), (770, 1500))), (0.7, b((1000, 1150), (1060, 1130), (1090, 1500), (1030, 1540))), (0.75, b((1140, 860), (1290, 870), (1290, 1010), (1200, 1090), (1130, 990))), (0.7, b((1350, 950), (1440, 960), (1540, 900), (1550, 1000), (1490, 1140), (1400, 1100)))],
               [(0.6, b((860, 920), (920, 960), (900, 1200), (930, 1500), (870, 1500), (850, 1200))), (0.6, b((1130, 1280), (1230, 1300), (1220, 1440), (1140, 1500)))],
               [b((830, 900), (800, 1150), (790, 1500)), b((880, 980), (875, 1250), (900, 1530)), b((950, 1170), (955, 1350), (965, 1540)), b((1035, 1180), (1045, 1350), (1060, 1540)), b((1110, 1290), (1115, 1400), (1120, 1530)), b((1240, 1290), (1220, 1400), (1190, 1500)), b((1360, 960), (1390, 1080), (1480, 1140)), b((1420, 960), (1450, 1060), (1510, 1120)), b((590, 970), (570, 1150), (610, 1330)), b((640, 965), (640, 1180), (660, 1420))], 2.2, 6, 5)
        shaded(g, b((880, 340), (1020, 360), (1080, 430), (1115, 480), (1030, 585), (1000, 660), (990, 720), (920, 770), (880, 800), (850, 700), (850, 560), (900, 400)), cloth, dark, light, [(0.7, b((860, 600), (900, 660), (900, 780), (860, 720))), (0.6, b((1060, 440), (1110, 480), (1030, 580), (1040, 500)))], [(0.4, b((920, 480), (980, 520), (960, 640), (920, 600)))], [b((900, 560), (930, 620), (985, 700)), b((1070, 420), (1060, 500), (1030, 560)), b((880, 620), (900, 700), (905, 770))], 2.2, 6, 5)
        shaded(g, b((430, 275), (385, 350), (372, 460), (350, 560), (342, 700), (350, 800), (390, 900), (450, 948), (560, 965), (700, 948), (800, 885), (905, 805), (870, 760), (855, 690), (830, 590), (790, 540), (755, 420), (745, 365), (620, 332), (520, 288)), cloth, dark, light,
               [(0.8, b((380, 330), (430, 290), (420, 400), (380, 460))), (0.75, b((620, 340), (740, 370), (750, 430), (660, 470), (630, 420))), (0.75, b((500, 840), (540, 830), (600, 870), (640, 900), (560, 950), (460, 940), (400, 890))), (0.6, b((700, 500), (780, 520), (840, 620), (800, 640), (720, 580))), (0.6, b((650, 780), (720, 820), (780, 800), (870, 780), (780, 880), (690, 880)))],
               [(0.6, b((450, 320), (560, 330), (600, 420), (520, 480), (430, 450))), (0.55, b((380, 560), (430, 550), (460, 700), (400, 840), (360, 760))), (0.6, b((560, 640), (680, 650), (720, 760), (640, 800), (560, 760)))],
               [b((360, 545), (430, 545), (470, 520), (550, 518), (590, 485), (650, 485), (740, 430)), b((410, 640), (440, 580), (500, 530), (550, 518)), b((560, 520), (570, 580), (610, 640), (690, 690)), b((620, 490), (640, 550), (700, 610)), b((680, 480), (740, 560), (800, 650), (850, 760)), b((480, 830), (500, 730), (560, 640)), b((360, 760), (420, 800), (470, 850)), b((540, 840), (620, 880), (720, 880)), b((570, 400), (600, 430), (625, 470))], 2.4, 7, 5)
        shaded(g, b((545, 88), (480, 145), (425, 205), (355, 312), (372, 335), (440, 266), (520, 286), (620, 330), (745, 368), (900, 366), (1032, 374), (1062, 300), (1130, 276), (1206, 218), (1115, 85), (820, 70)), mixed(cloth, light, 0.3), dark, light,
               [(0.7, b((360, 310), (430, 220), (470, 230), (450, 262), (380, 330))), (0.6, b((560, 100), (700, 150), (760, 230), (740, 300), (680, 210), (600, 150))), (0.6, b((870, 110), (1000, 120), (1020, 180), (900, 170))), (0.5, b((1080, 130), (1170, 170), (1190, 220), (1100, 250)))],
               [(0.6, b((520, 160), (620, 190), (680, 310), (560, 270), (470, 220)))],
               [b((560, 110), (660, 150), (720, 210), (755, 270)), b((870, 130), (930, 145), (1000, 135)), b((880, 160), (940, 175), (1000, 165)), b((1090, 110), (1150, 160), (1190, 220)), b((1080, 170), (1130, 210), (1160, 240)), b((900, 190), (930, 260), (960, 350))], 2.2, 7, 5)
        # Neck and hood.
        g.glass(f((290, 690), (415, 695), (440, 770), (620, 960), (755, 745), (800, 740), (862, 850), (850, 960), (640, 985), (330, 985), (100, 985), (170, 860), (280, 780)), "#5a2a12", 5, True)
        g.glass(f((345, 780), (420, 760), (600, 962), (530, 978), (430, 890)), "#a87a48", 4)
        g.glass(f((648, 975), (765, 870), (780, 760), (858, 850), (848, 945), (760, 935)), "#a87a48", 4)
        g.line(f((430, 860), (480, 910), (545, 975)), "#4a2410", 2, True)
        g.line(f((820, 800), (810, 880), (720, 950)), "#4a2410", 2, True)
        neck = f((428, 640), (430, 745), (622, 945), (698, 868), (702, 800))
        g.glass(neck, "#b29084")
        g.came(f((430, 600), (426, 660), (430, 745), (622, 945), (698, 868), (704, 806)), 5)
        g.tone(f((440, 700), (500, 780), (560, 826), (640, 842), (700, 816), (695, 850), (640, 872), (540, 860), (460, 780)), "#6e4a42", 0.75, 2.6)
        ring = f((368, 462), (338, 412), (350, 378), (402, 340), (432, 290), (500, 246), (600, 228), (690, 234), (772, 270), (842, 330), (874, 402), (852, 470), (836, 520), (800, 480), (600, 420), (440, 520), (400, 480))
        g.glass(ring, "#7d5f52", 6, True)
        face = f((436, 470), (450, 430), (490, 396), (545, 370), (620, 350), (700, 350), (790, 376), (836, 430), (842, 500), (822, 590), (812, 660), (782, 730), (742, 780), (690, 822), (640, 836), (560, 822), (500, 780), (444, 720), (430, 640), (440, 560))
        g.glass(face, "#ba988c", 0, True)

        def features():
            for much, tone, p in ((0.75, "#80554a", f((435, 480), (500, 440), (520, 600), (500, 760), (440, 700))), (0.75, "#b85f45", f((500, 520), (560, 550), (620, 620), (580, 660), (520, 610))), (0.5, "#e6cdc4", f((560, 390), (700, 375), (770, 400), (700, 440), (590, 430))), (0.55, "#e2c8be", f((560, 620), (640, 610), (640, 690), (590, 740), (540, 700))),
                                  (0.85, "#9c5542", f((580, 495), (620, 460), (680, 478), (702, 515), (650, 512), (610, 505))), (0.85, "#9c5542", f((756, 535), (790, 505), (838, 515), (828, 552), (785, 550))), (0.6, "#e0b5a4", f((615, 488), (650, 478), (678, 496), (650, 505))), (0.55, "#e0b5a4", f((775, 535), (795, 522), (818, 532), (800, 545))),
                                  (0.8, "#7c5046", f((655, 540), (690, 530), (686, 610), (670, 645), (650, 610))), (0.6, "#ecd6cc", f((702, 500), (732, 510), (742, 620), (722, 655), (700, 640))), (0.7, "#80554a", f((750, 580), (800, 600), (805, 660), (760, 740), (750, 680))), (0.6, "#8d6458", f((540, 780), (650, 790), (730, 750), (735, 780), (690, 820), (600, 820))), (0.5, "#d9beb3", f((610, 750), (680, 745), (700, 780), (640, 790))), (0.5, "#80554a", f((640, 735), (700, 742), (690, 752), (650, 748))), (0.6, "#80554a", f((590, 690), (625, 690), (620, 720), (590, 725)))):
                g.tone(p, tone, much, 2.6)
            for p, w in ((f((568, 492), (595, 455), (645, 443), (704, 466)), 3), (f((742, 518), (786, 496), (838, 506)), 3), (f((600, 492), (640, 474), (686, 498)), 1.2)):
                g.brush(p, "#7a5044", w, True, 0.7)
            g.brush(f((594, 500), (618, 520), (655, 528), (693, 516)), "#33180f", 2.6, True)
            g.brush(f((757, 545), (788, 563), (828, 566)), "#33180f", 2.6, True)
            g.brush(f((680, 632), (686, 655), (718, 670), (742, 654), (752, 640)), "#5e352a", 1.9, True)
            g.tone(f((645, 706), (690, 702), (734, 716), (712, 736), (688, 738), (664, 722)), "#a8503f", 0.9, 1.4)
            g.brush(f((628, 698), (660, 709), (692, 708), (736, 717)), "#532018", 1.6, True)
            g.brush(f((672, 752), (700, 756)), "#8d6458", 1.3)

        g.inside(smooth(face, True), features)
        grain(g, face, 9)
        g.came(smooth(f((700, 820), (745, 783), (786, 732), (815, 662), (826, 592), (842, 505))), 4.5)
        ear = f((370, 510), (374, 472), (408, 458), (436, 488), (442, 545), (442, 605), (424, 628), (398, 592), (376, 552))
        g.glass(ear, "#c09282", 4, True)
        g.tone(f((390, 485), (415, 480), (425, 530), (415, 590), (400, 560)), "#6e3f34", 0.7, 2)
        tonsure = f((368, 462), (338, 412), (350, 378), (402, 340), (432, 290), (500, 246), (600, 228), (690, 234), (772, 270), (842, 330), (874, 402), (852, 470), (838, 430), (800, 382), (750, 366), (690, 350), (620, 351), (545, 371), (490, 398), (448, 436), (415, 455))
        curls(g, tonsure, [f((350, 430), (400, 390), (470, 330), (560, 290), (680, 290), (790, 330), (850, 420)), f((400, 440), (470, 380), (560, 340), (680, 320), (780, 350), (840, 420))], ("#a98a7c", "#54392f", "#c2a596", "#6b4a3e"), 9, 190, 1.5, 7, 0.6)
        # Lily.
        for p in (f((250, 700), (520, 1180)), b((900, 340), (1055, 595))):
            g.line(p, LEAD, 16)
            g.line(p, "#23a06a", 8)
            g.line([(x + 2, y) for x, y in p], "#8fe0b4", 2)
        for k in range(8):
            x, y, s = 275 + 26 * k, 780 + 46 * k, 1 if k % 2 else -1
            g.leaf(f((x + 12, y + 40), (x + s * 26, y), (x - 8, y - 48)), 7.5, "#3fbf84", 1, 2.2, "#0f5a3a")
        g.glass(f((-60, 330), (60, 340), (160, 370), (270, 420), (350, 480), (365, 560), (330, 630), (250, 690), (240, 780), (170, 850), (60, 830), (10, 740), (-60, 700)), LEAD, 0, True)
        for a, c in (((-40, 420), (60, 545)), ((25, 350), (112, 555)), ((72, 352), (118, 480)), ((145, 385), (160, 490)), ((-50, 540), (120, 620)), ((-60, 640), (90, 625))):
            bud(g, *f(a, c), 6)
        lily(g, *f((245, 532))[0], 21, 15)
        lily(g, *f((108, 722))[0], 21, 40)
        lily(g, *f((-40, 500))[0], 15, 0)
        fist = b((762, 300), (780, 222), (820, 210), (882, 226), (896, 270), (912, 330), (914, 380), (892, 396), (882, 430), (872, 485), (832, 530), (815, 556), (790, 485), (764, 400))
        g.glass(fist, "#f3d3bb", 6, True)
        g.inside(smooth(fist, True), lambda: [g.tone(p, "#b9714c", m, 3) for m, p in ((0.55, b((765, 280), (800, 240), (800, 420), (770, 420))), (0.5, b((840, 400), (890, 400), (860, 500), (820, 540))))])
        for p in (b((778, 300), (815, 252), (862, 262), (912, 326)), b((778, 352), (820, 300), (872, 312), (914, 362)), b((790, 385), (838, 336), (882, 350), (896, 392)), b((820, 215), (860, 240), (892, 262)), b((800, 430), (838, 392), (880, 398))):
            g.line(p, "#7e442c", 1.8, True)
        # The Child.
        crossed_halo(g, 734.4, 696, 61, "#a85a5e", (-90, 0, 180), True)
        white, cream = "#fbf1e4", "#c79a72"
        shaded(g, b((1000, 660), (1110, 640), (1115, 690), (1050, 790), (990, 830)), white, cream, "#ffffff", [], [], [b((1070, 680), (1030, 760), (1000, 800)), b((1100, 690), (1060, 740))], 1.6, 5, 5)
        shaded(g, b((1010, 640), (1060, 590), (1130, 570), (1260, 580), (1400, 545), (1492, 540), (1498, 660), (1420, 690), (1330, 690), (1292, 752), (1232, 732), (1212, 662)), white, cream, "#ffffff", [(0.6, b((1240, 690), (1310, 680), (1290, 745), (1240, 730))), (0.4, b((1430, 550), (1490, 550), (1490, 650), (1440, 640)))], [], [b((1250, 640), (1330, 610), (1420, 560)), b((1230, 690), (1270, 730)), b((1440, 560), (1450, 610), (1440, 650)), b((1470, 560), (1475, 640))], 1.6, 5, 5)
        shaded(g, b((1240, 240), (1172, 250), (1125, 290), (1128, 420), (1185, 440), (1260, 440), (1350, 440), (1445, 420), (1482, 470), (1502, 530), (1526, 500), (1537, 400), (1530, 300), (1500, 222), (1440, 195), (1395, 205), (1365, 255)), white, cream, "#ffffff", [(0.6, b((1130, 290), (1190, 260), (1200, 340), (1150, 400))), (0.5, b((1370, 300), (1410, 330), (1380, 420), (1350, 420))), (0.5, b((1490, 300), (1530, 330), (1520, 480), (1500, 440)))], [], [b((1170, 262), (1185, 310), (1180, 350)), b((1200, 262), (1205, 310), (1195, 350)), b((1390, 330), (1375, 380), (1385, 425)), b((1420, 380), (1400, 420)), b((1330, 330), (1330, 400))], 1.6, 6, 5)
        neck = f((1085, 1120), (1080, 1190), (1130, 1222), (1200, 1226), (1250, 1182), (1268, 1130), (1215, 1080), (1150, 1120))
        g.glass(neck, "#e0bba4", 0, True)
        g.tone(f((1070, 1090), (1210, 1070), (1240, 1130), (1100, 1160)), "#c49c8c", 0.8, 4)
        g.tone(f((1090, 1130), (1180, 1130), (1220, 1090), (1200, 1170), (1110, 1190)), "#a8705a", 0.55, 3)
        g.line(b((1228, 236), (1290, 248), (1362, 256), (1400, 214), (1452, 200)), LEAD, 9, True)
        g.line(b((1228, 243), (1290, 255), (1366, 262), (1404, 220), (1454, 207)), "#d08a24", 4.5, True)
        hair = f((985, 900), (1000, 840), (1030, 800), (1080, 770), (1150, 752), (1230, 760), (1300, 790), (1342, 850), (1366, 920), (1360, 1000), (1330, 1060), (1302, 1100), (1272, 1132), (1262, 1080), (1200, 1000), (1100, 900), (1020, 950), (1000, 950))
        g.glass(hair, "#8d6a56", 5, True)
        curls(g, hair, [f((1000, 880), (1040, 810), (1130, 775), (1230, 790), (1300, 850), (1330, 950), (1310, 1050), (1280, 1110)), f((1060, 850), (1130, 810), (1210, 830), (1260, 900), (1290, 1000), (1270, 1080))], ("#b7937c", "#4a3024", "#d2b8a6", "#8a6650"), 8, 150, 1.5, 11, 1.4)
        little = f((1008, 930), (1030, 885), (1062, 860), (1120, 828), (1185, 842), (1212, 900), (1236, 960), (1228, 1030), (1218, 1080), (1182, 1122), (1130, 1142), (1080, 1122), (1042, 1080), (1020, 1032), (1014, 980))
        g.glass(little, "#d2ada0", 0, True)

        def features():
            for much, tone, p in ((0.5, "#94685a", f((1170, 900), (1230, 950), (1220, 1080), (1180, 1110), (1190, 1000))), (0.6, "#f0d9cf", f((1060, 880), (1120, 850), (1170, 870), (1120, 890))), (0.55, "#c67a66", f((1110, 990), (1160, 990), (1170, 1040), (1120, 1050))), (0.5, "#f2ddd3", f((1080, 970), (1130, 965), (1110, 1000))), (0.6, "#9a6f60", f((1085, 925), (1115, 905), (1165, 912), (1160, 930), (1110, 918))), (0.5, "#9a6f60", f((1050, 940), (1066, 950), (1060, 1010), (1046, 1000))), (0.5, "#94685a", f((1060, 1085), (1120, 1090), (1150, 1120), (1100, 1130)))):
                g.tone(p, tone, much, 2)
            eye(g, f((1094, 938), (1108, 924), (1132, 921), (1152, 937), (1130, 947), (1106, 947)), f((1118, 933))[0], 2.6, "#4b4c52", f((1088, 938), (1106, 917), (1134, 914), (1160, 938)), 2)
            eye(g, f((1015, 964), (1024, 948), (1038, 948), (1044, 960), (1034, 970), (1022, 970)), f((1028, 959))[0], 2.2, "#4b4c52", f((1012, 962), (1024, 945), (1046, 954)), 1.8)
            g.brush(f((1086, 912), (1118, 892), (1166, 896)), "#6e4434", 1.8, True)
            g.brush(f((1008, 936), (1026, 924), (1046, 928)), "#6e4434", 1.6, True)
            g.brush(f((1026, 1010), (1036, 1028), (1064, 1026), (1074, 1012)), "#7c4c3c", 1.4, True, 0.7)
            g.tone(f((1038, 1052), (1062, 1048), (1096, 1052), (1078, 1069), (1052, 1067)), "#b05648", 0.8, 1.2)
            g.brush(f((1036, 1052), (1064, 1056), (1102, 1051)), "#642a20", 1.4, True)

        g.inside(smooth(little, True), features)
        grain(g, little, 8)
        g.line(f((1008, 935), (1014, 982), (1021, 1034), (1044, 1084), (1082, 1126)), LEAD, 3.4, True)
        g.glass(f((1228, 966), (1254, 950), (1272, 980), (1268, 1032), (1242, 1062), (1216, 1056)), "#d8a48e", 0, True)
        g.line(f((1228, 966), (1254, 950), (1272, 980), (1268, 1032), (1242, 1062)), "#7c4c3c", 1.6, True)
        # Blessing hand, globe, forearm.
        arm = b((1005, 230), (1000, 190), (1060, 180), (1066, 220), (1095, 280), (1132, 340), (1122, 415), (1062, 382), (1030, 310))
        g.glass(arm, "#f6dcc8", 6, True)
        for tip, w in (((970, 138), 17), ((994, 102), 18), ((1014, 86), 18), ((1040, 94), 17), ((1078, 132), 17)):
            p = b(tip, ((tip[0] + 1032) / 2, (tip[1] + 170) / 2), (1032, 205))
            g.line(p, LEAD, (w + 15) / 3.6)
        for tip, w in (((970, 138), 17), ((994, 102), 18), ((1014, 86), 18), ((1040, 94), 17), ((1078, 132), 17)):
            g.line(b(tip, (1032, 205)), "#f6dcc8", w / 3.6)
        g.glass(b((1002, 170), (1055, 165), (1064, 215), (1035, 245), (1006, 225)), "#f6dcc8", 0, True)
        for p in (b((1004, 130), (1020, 170)), b((1028, 120), (1034, 165)), b((1050, 140), (1048, 175)), b((1030, 200), (1056, 185))):
            g.line(p, "#a8704e", 1.3)
        g.dot(*b((1185, 512))[0], 22, "#7fb0d4", 6)
        g.tone(b((1120, 470), (1170, 445), (1200, 470), (1150, 520)), "#eaf6fd", 0.9, 4)
        g.tone(b((1170, 580), (1240, 560), (1250, 500), (1220, 540)), "#2f5f8c", 0.6, 4)
        for r, tone in ((5.6, LEAD), (3.8, "#e08a1e")):
            for x, y in ((1187, 362), (1160, 394), (1214, 394), (1187, 396), (1187, 418)):
                g.dot(*b((x, y))[0], r, tone)
        for p in (b((1187, 362), (1187, 425)), b((1160, 394), (1214, 394))):
            g.line(p, "#e08a1e", 3)
        arm = b((1178, 445), (1200, 438), (1240, 442), (1295, 462), (1400, 440), (1452, 450), (1482, 496), (1440, 516), (1330, 532), (1272, 522), (1232, 496), (1200, 480))
        g.glass(arm, "#f6dcc8", 6, True)
        g.tone(b((1280, 510), (1400, 500), (1470, 490), (1430, 518), (1320, 530)), "#c98a66", 0.6, 3)
        for p in (b((1185, 462), (1215, 470), (1245, 490)), b((1190, 450), (1225, 458), (1255, 475))):
            g.line(p, "#a8704e", 1.4)
        # Book, legs, the saint's left hand.
        g.glass(b((1500, 662), (1640, 662), (1662, 690), (1656, 770), (1570, 786), (1515, 740)), "#c8141e", 6)
        g.tone(b((1520, 680), (1640, 680), (1640, 720), (1530, 710)), "#f0444a", 0.5, 4)
        g.glass(b((1200, 755), (1282, 788), (1278, 842), (1188, 812)), "#dcc07a", 5)
        for k in range(4):
            g.line(b((1200, 768 + 11 * k), (1276, 798 + 11 * k)), "#8a6a34", 1)
        g.glass(b((1184, 814), (1292, 846), (1292, 862), (1186, 832)), "#b0141c", 4)
        foot = b((1060, 940), (1090, 890), (1118, 880), (1136, 960), (1122, 1020), (1084, 1090), (1048, 1106), (1030, 1082), (1040, 1010))
        g.glass(foot, "#f3d3bd", 6, True)
        g.tone(b((1100, 890), (1134, 960), (1110, 1040), (1100, 960)), "#c58a68", 0.6, 3)
        leg = b((1110, 678), (1212, 668), (1217, 730), (1182, 830), (1120, 900), (1080, 930), (1060, 978), (1010, 986), (930, 988), (872, 962), (868, 936), (900, 922), (965, 914), (1012, 880), (1060, 790))
        g.glass(leg, "#f6dcc8", 6, True)
        g.inside(smooth(leg, True), lambda: [g.tone(p, "#c98a66", m, 4) for m, p in ((0.55, b((1190, 690), (1216, 730), (1180, 830), (1080, 930), (1120, 850))), (0.5, b((900, 975), (1000, 975), (1060, 960), (1010, 990))))])
        for x in (888, 902, 917, 932):
            g.line(b((x, 942), (x - 6, 966)), "#8a5438", 1.4)
        for x in (1044, 1056, 1066):
            g.line(b((x, 1078), (x + 2, 1100)), "#8a5438", 1.4)
        palm = b((1308, 775), (1325, 762), (1345, 790), (1366, 826), (1370, 800), (1352, 735), (1372, 696), (1394, 708), (1414, 785), (1428, 790), (1434, 710), (1452, 684), (1472, 706), (1482, 792), (1490, 770), (1488, 738), (1512, 734), (1546, 780), (1552, 840), (1505, 920), (1450, 936), (1390, 920), (1350, 862), (1314, 822))
        g.glass(palm, "#f3d0b8", 6, True)
        g.inside(smooth(palm, True), lambda: [g.tone(p, "#bd7a58", m, 3) for m, p in ((0.5, b((1370, 860), (1450, 900), (1540, 850), (1500, 920), (1420, 935))), (0.4, b((1400, 720), (1420, 800), (1440, 860), (1400, 830))))])
        for p in (b((1368, 822), (1390, 860)), b((1414, 785), (1424, 830)), b((1482, 790), (1470, 835)), b((1380, 880), (1430, 900), (1490, 885))):
            g.line(p, "#8a4c34", 1.6, True)
        # Rosary, cord, cross.
        for points, r in ((((1135, 1055), (1165, 1100), (1205, 1120), (1245, 1105), (1275, 1080), (1295, 1045), (1308, 1010), (1318, 965)), 4), (((1088, 1138), (1105, 1175), (1130, 1212), (1160, 1246), (1215, 1258), (1270, 1236), (1306, 1205), (1330, 1168), (1342, 1125), (1340, 1080)), 4), (((975, 715), (955, 745), (930, 780), (962, 805), (964, 855)), 4)):
            points = smooth(b(*points))
            g.line(points, LEAD, 13)
            g.pearls(points, r, "#e7cbb8", 10.5)
            g.pearls([(x - 1, y - 1) for x, y in points], r * 0.35, "#ffffff", 10.5)
        g.glass(b((688, 935), (770, 935), (778, 1040), (768, 1500), (694, 1450), (684, 1040)), "#ece0cc", 6)
        for k in range(21):
            y = 960 + 25 * k
            for s in (-1, 1):
                g.line(b((730 + s * 36, y), (730 + s * 14, y + 8), (730, y + 30)), "#7a6650", 1.8, True)
        g.line(b((730, 960), (730, 1480)), "#7a6650", 1.6)
        for w, tone in ((12, LEAD), (6.4, "#e9c6ac")):
            g.line(b((958, 1028), (958, 1142)), tone, w)
            g.line(b((926, 1070), (992, 1070)), tone, w)

    g.through(lambda x, y: ((x - 632) * 1.245 + 627, (y - 795) * 1.245 + 925), scene)


# ------------------------------------------------------------------------------------------------ Sacred Heart
@fine
def heart_light(pen, warm):
    g = Light(pen, 630, 375, 425, 1622)
    field = [(366, 1508), *arc(630, 425, 264, 180, 360, n=40), (894, 1508)]
    red, ring = ("#c42a35", "#3a6fd2") if warm else ("#b5202b", "#1f78ba")
    q = sheet(250 - 630, 40 - 397, 3)
    mint, clear, sap = "#c9e6da", "#f3f6f6", "#c9cf8e"

    def spandrel(cy):
        """Foliage of the four corners round a quatrefoil, traced once at the lower left."""
        for sx in (1, -1):
            for sy in (1, -1):
                def motif():
                    g.curl(q((560, 1312), (568, 1280), (536, 1262), (512, 1292), (528, 1345), (548, 1318)), 6, mint)
                    g.curl(q((470, 1465), (520, 1508), (590, 1500), (560, 1492)), 5, mint)
                    g.curl(q((560, 1382), (512, 1384), (494, 1430), (528, 1442)), 6, mint)
                    g.curl(q((505, 1525), (542, 1560), (530, 1596), (515, 1580)), 6, mint)
                    g.line(q((545, 1120), (475, 1205), (440, 1295)), LEAD, 14, True)
                    g.line(q((545, 1120), (475, 1205), (440, 1295)), mint, 8, True)
                    g.cut(q((420, 1290), (442, 1300), (450, 1345), (472, 1380), (476, 1430), (455, 1470), (420, 1475), (400, 1508), (372, 1500), (396, 1440), (405, 1370)), mint)
                    g.veins(q((432, 1310))[0], q((462, 1400), (445, 1450), (400, 1490)))
                    g.cut(q((682, 1395), (640, 1402), (600, 1378), (575, 1400), (556, 1418), (550, 1450), (582, 1470), (590, 1502), (640, 1482), (664, 1430)), mint)
                    g.veins(q((660, 1410))[0], q((575, 1430), (590, 1480), (600, 1395)))
                    for x, y, r in ((468, 1228, 6), (440, 1204, 4), (496, 1246, 4)):
                        g.dot(*q((x, y))[0], r, mint, 3)
                    # Between two quatrefoils.
                    g.cut(q((800, 1486), (758, 1536), (758, 1582), (784, 1606), (822, 1644), (834, 1560)), clear)
                    g.veins(q((815, 1625))[0], q((772, 1545), (770, 1580), (802, 1510)))
                    g.cut(q((612, 1694), (650, 1652), (720, 1630), (800, 1652), (834, 1700), (770, 1690), (740, 1712), (700, 1690), (660, 1712)), clear)
                    g.veins(q((810, 1670))[0], q((640, 1680), (700, 1660), (745, 1695)))
                    for x, y, r in ((722, 1580, 6), (822, 1648, 4)):
                        g.dot(*q((x, y))[0], r, clear, 3)
                    g.cut(q((892, 1620), (960, 1624), (950, 1690), (905, 1690)), "#efb912")
                    g.dot(*q((1020, 1690))[0], 13, "#d9920e", 4)
                    for k in (-6, 0, 6):
                        (x, y), = q((1020, 1690))
                        g.line([(x + k - 5, y - 9), (x + k + 5, y + 9)], "#5a3a08", 1.2)
                        g.line([(x + k + 5, y - 9), (x + k - 5, y + 9)], "#5a3a08", 1.2)

                g.through(lambda x, y, sx=sx, sy=sy: (630 + sx * x, cy + sy * y), motif)

    def lobe():
        """One lobe of the quatrefoil, upright: (0, 0) is its heart."""
        s = sheet(-1143 / 3, -1065 / 3, 3)
        for m in (1, -1):
            def half():
                g.curl(s((1090, 572), (1055, 552), (1016, 578), (1024, 604)), 5.4, clear)
                g.curl(s((985, 715), (985, 762), (1030, 785), (1066, 755), (1040, 738)), 6.4, clear)
                g.line(s((1106, 780), (1096, 720), (1070, 672)), LEAD, 12, True)
                g.line(s((1106, 780), (1096, 720), (1070, 672)), clear, 6.5, True)
                g.cut(s((1072, 650), (1010, 630), (965, 645), (938, 690), (970, 684), (982, 714), (1006, 718), (1020, 692), (1042, 702), (1058, 676)), clear)
                g.veins(s((1062, 660))[0], s((960, 668), (992, 700), (1035, 690)))
                g.line(s((1122, 765), (1118, 700), (1108, 640)), LEAD, 9)
                g.line(s((1122, 765), (1118, 700), (1108, 640)), clear, 4)

            g.through(lambda x, y, m=m: (m * x, y), half)
        g.line(s((1143, 765), (1143, 620)), LEAD, 9)
        g.line(s((1143, 765), (1143, 620)), clear, 4.6)
        balls = [(1143, 522, 7.5), (1106, 552, 8.5), (1180, 552, 8.5), (1118, 594, 8.5), (1168, 594, 8.5), (1143, 565, 11)]
        for grow, tone in ((2.6, LEAD), (0, clear)):
            for x, y, r in balls:
                g.dot(*s((x, y))[0], r + grow, tone)
        for x in (1127, 1143, 1159):
            g.dot(*s((x, 680))[0], 3, clear, 2)
        g.cut(s((1143, 768), (1174, 806), (1164, 836), (1196, 826), (1226, 838), (1196, 866), (1143, 872), (1090, 866), (1060, 838), (1090, 826), (1122, 836), (1112, 806)), sap)
        g.cut(s((1100, 885), (1186, 885), (1143, 975)), sap, 4, False)

    def paint():
        g.mesh((360, 155, 900, 1515), "#a9b4b4", "#4a565a", 6.4)
        for y in (177, 617, 1057, 1497):
            g.inside([(630, y - 200), (830, y), (630, y + 200), (430, y)], lambda: g.mesh((420, y - 210, 840, y + 210), "#bdb8b0", "#58544e", 6.4))
        for cy in (397, 837, 1277):
            spandrel(cy)
        for cy in (397, 837, 1277):
            for sx in (-1, 1):
                for sy in (-1, 1):
                    p = lambda a, b: (630 + sx * a, cy + sy * b)
                    for w, tone in ((26, LEAD), (17, red)):
                        g.line([p(84, 86), p(262, 270)], tone, w)
                    g.line([p(84, 82), p(262, 266)], mixed(red, "#ffffff", 0.3), 2.4)
            for sx in (-1, 1):
                for r, tone in ((62, LEAD), (54, "#8a68a4"), (44, LEAD), (38, "#8a68a4"), (27, LEAD), (21, "#a98cc0")):
                    g.glass([(630 + sx * 264, cy - r), (630 + sx * (264 - r), cy), (630 + sx * 264, cy + r)], tone)
            for r, tone in ((111, LEAD), (105, ring), (89, LEAD), (85.5, "#e8ecdc"), (81, LEAD)):
                for a in range(0, 360, 90):
                    g.dot(630 + 97 * math.cos(math.radians(a)), cy + 97 * math.sin(math.radians(a)), r, tone)
            for a in range(0, 360, 90):
                x, y = 630 + 97 * math.cos(math.radians(a)), cy + 97 * math.sin(math.radians(a))
                g.inside(arc(x, y, 79), lambda: g.mesh((x - 80, y - 80, x + 80, y + 80), "#a4afb8", "#454f58", 6.4))
            for a in range(4):
                c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[a]
                g.through(lambda x, y, c=c, s=s: (630 + x * c - y * s, cy + x * s + y * c), lobe)
        for y in (180, 617, 1057, 1494):
            g.glass([(612, y - 16), (650, y - 16), (646, y + 16), (616, y + 16)], "#4fae3f", 6)
        for y in (617, 1057, 1497, 177):
            for x in (366, 894):
                g.dot(x, y, 62, LEAD)
                g.dot(x, y, 57, "#eab024")
                g.dot(x, y, 47, LEAD)
                g.dot(x, y, 44, "#6a5a34")
                for a in range(0, 360, 45):
                    (g.clover if a % 90 else g.dot)(x + 30 * math.cos(math.radians(a)), y + 30 * math.sin(math.radians(a)), *((10, a, CREAM) if a % 90 else (6, CREAM)))
                g.dot(x, y, 14, "#eab024", 4)
        for cy in (397, 1277):
            for a in (-133.5, -46.5, 46.5, 133.5):
                c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
                p = lambda u, v: (630 + u * c - v * s, cy + u * s + v * c)
                for grow, tone in ((3.5, LEAD), (0, "#d97a50"), (-4, "#6a2414"), (-5.6, "#d97a50"), (-9, "#8a3418")):
                    g.glass(smooth([p(14 - grow, 0), p(70, 25 + grow), p(129 + grow, 0), p(70, -25 - grow)], True), tone)
                for k in range(8):
                    u, tone = 34 + 11 * k, mixed("#e0702a", "#f4c21c", k / 7)
                    for v in (-1, 1):
                        w = 13 * math.sin(math.pi * min(1, (u - 8) / 118)) + 2
                        g.leaf([p(u - 4, 0), p(u + 7, v * w * 0.7), p(u + 17, v * w)], 8.5, tone, 1, 0, "#8a3a10")
                g.leaf([p(108, 0), p(124, 0)], 7, "#f4c21c", 1, 0, "#8a3a10")
                g.line([p(24, 0), p(116, 0)], "#8a3a10", 1.8)
            g.dot(630, cy, 27, LEAD)
            g.dot(630, cy, 23, "#0f7a4c")
            for a in range(0, 360, 45):
                x, y = 630 + 14 * math.cos(math.radians(a)), cy + 14 * math.sin(math.radians(a))
                g.leaf([(630, cy), (x, y)], 8, "#3fbf84", 1, 2, "#0b3a26")
        cy = 837

        def glory():
            q = sheet(490, 691, 4)
            g.dot(630, cy, 132, LEAD)
            for r, w in ((125, 5), (107, 4)):
                g.line(arc(630, cy, r, n=60), "#a8648c", w)
            g.pearls(arc(630, cy, 116, n=60), 4.6, "#b87a96", 10.8)
            g.dot(630, cy, 104, LEAD)
            field = arc(630, cy, 100, n=60)
            g.glass(field, "#c9b368")

            def painted():
                for y in range(-100, 101, 4):
                    g.glass([(520, cy + y), (740, cy + y), (740, cy + y + 5), (520, cy + y + 5)], mixed("#b3a05a", "#f4cf86", (y + 100) / 200))
                g.tone(arc(630, cy - 30, 62), "#fdf6cf", 0.8, 22, False)
                for k in range(48):
                    a, r = math.radians(7.5 * k + 2), 48 + 12 * (k % 3)
                    g.line([(630 + r * math.cos(a), cy - 20 + r * math.sin(a)), (630 + 125 * math.cos(a), cy - 20 + 125 * math.sin(a))], ("#fff3bd", "#8a7434")[k % 2], 1.5)
                for p in (((400, 440), (470, 430), (500, 460), (440, 480)), ((620, 430), (680, 440), (760, 480), (700, 510)), ((410, 640), (450, 650), (460, 690), (420, 680)), ((650, 690), (720, 660), (700, 710))):
                    g.tone(q(*p), "#7d8064", 0.55, 5)

            g.inside(field, painted)
            puffs = [(355, 396, 27), (338, 440, 30), (312, 480, 40), (300, 540, 48), (290, 610, 58), (318, 680, 62), (350, 740, 62), (395, 810, 66), (470, 850, 62), (565, 862, 72), (655, 830, 66), (735, 810, 62), (790, 740, 60), (835, 680, 58), (850, 610, 50), (850, 545, 56), (845, 480, 42), (822, 416, 38)]
            for grow, tone in ((3.2, "#6d6a62"), (0, None)):
                for x, y, r in puffs:
                    g.dot(*q((x, y))[0], (r + grow) / 4, tone or mixed("#c3cbd2", "#fffdf6", min(1, max(0, (y - 420) / 240))))
            for x, y, r in puffs:
                g.line(arc(*q((x - r * 0.1, y))[0], r / 4 * 0.86, 200, 310), "#b3b2ac", 1)
            # Cross, flames, heart, crown of thorns, wound.
            for w, tone in ((6.6, "#3a4450"), (4, "#cfe4f4")):
                g.line(q((564, 250), (564, 350)), tone, w)
                g.line(q((530, 291), (598, 291)), tone, w)
            for tongue, tone in ((((528, 442), (490, 400), (463, 352), (505, 372), (545, 420)), "#b98ab4"), (((535, 442), (505, 390), (500, 338), (540, 380), (560, 440)), "#d9b3d0"), (((605, 442), (650, 400), (680, 360), (640, 372), (590, 420)), "#a8564a"), (((595, 442), (620, 390), (645, 340), (600, 372), (575, 440)), "#c0705a"), (((548, 442), (535, 385), (530, 332), (562, 380), (572, 442)), "#dfe6cf"), (((560, 442), (570, 380), (590, 325), (606, 380), (590, 442)), "#eef0dc")):
                g.glass(q(*tongue), tone, 0, True)
                g.line([*smooth(q(*tongue), True)], "#5a3038", 1.4)
            heart = q((530, 446), (604, 446), (606, 480), (650, 480), (685, 508), (692, 560), (664, 640), (604, 722), (572, 736), (520, 702), (470, 632), (444, 560), (455, 505), (490, 480), (528, 482))
            shaded(g, heart, "#c4403f", "#5c1018", "#ff9c88", [(0.6, q((450, 500), (680, 490), (690, 560), (570, 540), (450, 570)))], [(0.8, q((490, 620), (540, 600), (590, 680), (560, 720), (510, 690)))], [], 2, 3, 4)
            g.line(q((524, 450), (610, 450)), "#5a2028", 4)
            g.line(q((526, 448), (608, 448)), "#c0606a", 2)
            for x0 in (428, 482, 556, 616):
                x1 = x0 + 74
                for w, tone in ((5.4, "#22343a"), (3, "#8fb8bc")):
                    g.line(q((x0, 562), ((x0 + x1) / 2, 520), (x1, 560)), tone, w, True)
                for x, y in ((x0 + 14, 520), (x1 - 14, 516), ((x0 + x1) / 2, 505)):
                    g.line(q((x, y + 24), (x, y)), "#2f4a4e", 1.5)
            g.line(q((500, 634), (528, 664)), "#6a0c14", 3)
            for p in (((512, 655), (508, 715)), ((522, 665), (520, 690)), ((504, 735), (503, 755))):
                g.line(q(*p), "#c0301e", 2)

        # The photograph was taken from the side: the ring is round.
        g.through(lambda x, y: (630 + (x - 630) * 0.88, cy + (y - cy) * 1.09), glory)

    g.inside(field, paint)

    def unit(p):
        q, k = p / 2, p / 209
        g.glass([(-q, 6), (q, 6), (q, 80), (-q, 80)], LEAD)
        for s in (-1, 1):
            g.glass([(s * 34 * k, 8), (s * 62 * k, 8), (s * 50 * k, 24), (s * 22 * k, 34)], "#1f52b4")
        # Half a star of blue glass at each end: the next piece has the other half.
        for s in (-1, 1):
            g.glass([(s * q, 26), (s * 0.86 * q, 42), (s * 0.62 * q, 52), (s * 0.84 * q, 62), (s * q, 80)], "#2d86d0" if warm else "#2173c4")
            g.glass([(s * q, 6), (s * 0.9 * q, 8), (s * q, 20)], "#2d86d0")
            g.leaf([(s * 22 * k, 60), (s * 38 * k, 72), (s * 56 * k, 68), (s * 74 * k, 56)], 25, GREEN, 6, 3, "#06331f")
            g.curl([(s * 30 * k, 58), (s * 44 * k, 54), (s * 52 * k, 62), (s * 44 * k, 66)], 3.4, "#3f9f74")
        for s in (-1, 1):
            g.palm([(s * 8 * k, 54), (s * 36 * k, 36), (s * 72 * k, 27), (s * 101 * k, 13)], 25, "#e0a021", "#5c3505")
        g.leaf([(0, 50), (0, 6)], 34, CORAL, 5, 4, "#7a1c18")
        g.dot(0, 44, 7, CORAL, 3, 9)
        for a in (20, 45, 70, 90, 110, 135, 160):
            c = math.radians(a)
            g.glass([(0, 86), (30 * math.cos(c - 0.2), 86 - 28 * math.sin(c - 0.2)), (32 * math.cos(c), 86 - 31 * math.sin(c)), (30 * math.cos(c + 0.2), 86 - 28 * math.sin(c + 0.2))], "#45b9dc", 0, False)
            g.line([(0, 86), (28 * math.cos(c + 0.2), 86 - 27 * math.sin(c + 0.2))], "#0f4a66", 1.6)

    g.edge(unit, 96, 5, 7, 0.5, 3)
    for d, w in ((4, 9), (87, 14)):
        line = g.round_line(d)
        g.line(line, LEAD, w + 9)
        g.line(line, red, w)
        g.line([(255, 1622 - d), (1005, 1622 - d)], LEAD, w + 9)
        g.line([(255, 1622 - d), (1005, 1622 - d)], red, w)
    line = [(357, 1502), *g.round_line(102)[1:-1], (903, 1502), (357, 1502)]
    g.line(line, LEAD, 17)
    g.pearls(line, 5.6, "#dfe8ee", 14)
    g.corners(96, "#efe6b4", "#c9a02c", red)
    g.bars(165, 397, 615, 835, 1055, 1277, 1510)
    g.finish()


# ------------------------------------------------------------------------------------------------ Triple window of the front
@fine
def monstrance_light(pen):
    g = Light(pen, 278, 272, 270, 1537)
    q = sheet(-3.7, -12, 3)
    clear = "#f4f7fa"

    def foliage(cy):
        """Scrolls of the grisaille round a cross, traced once at the lower left, then turned over."""
        for sx in (1, -1):
            for sy in (1, -1):
                def motif():
                    for w, tone in ((14, LEAD), (9, clear)):
                        g.line(q((525, 1030), (440, 1080), (398, 1160)), tone, w, True)
                        g.line(q((382, 1250), (402, 1330), (385, 1425)), tone, w * 0.75, True)
                        g.line(q((805, 1410), (740, 1460), (690, 1486)), tone, w, True)
                        g.line(q((622, 1524), (530, 1520), (468, 1552)), tone, w * 0.75, True)
                    g.curl(q((408, 1246), (450, 1296), (520, 1302), (556, 1262), (540, 1230)), 6.5, clear)
                    g.curl(q((608, 1466), (560, 1440), (564, 1382), (612, 1362), (640, 1376)), 6.5, clear)
                    for points, foot, tips in (
                        (((293, 1232), (340, 1202), (376, 1148), (412, 1160), (444, 1172), (438, 1212), (402, 1222), (380, 1256), (340, 1256)), (398, 1166), ((320, 1228), (362, 1246), (430, 1196))),
                        (((556, 1112), (518, 1128), (500, 1152), (508, 1176), (480, 1206), (498, 1240), (542, 1252), (562, 1200), (566, 1150)), (548, 1236), ((548, 1130), (512, 1156), (494, 1208))),
                        (((332, 1438), (318, 1470), (300, 1512), (346, 1492), (386, 1452), (380, 1428)), (374, 1432), ((312, 1500), (340, 1450))),
                        (((612, 1500), (640, 1458), (692, 1460), (752, 1470), (692, 1512), (676, 1560), (645, 1598), (636, 1562), (608, 1540)), (724, 1472), ((650, 1580), (626, 1545), (632, 1490), (680, 1480))),
                        (((742, 1346), (702, 1386), (682, 1416), (650, 1400), (620, 1404), (598, 1376), (640, 1354), (690, 1356)), (612, 1372), ((725, 1356), (684, 1396), (650, 1390))),
                        (((398, 1622), (420, 1570), (462, 1548), (482, 1590), (440, 1624)), (466, 1562), ((410, 1612), (445, 1606)))):
                        g.cut(q(*points), clear)
                        g.veins(q(foot)[0], q(*tips))
                    for x, y, r in ((455, 1345, 5.5), (516, 1474, 5)):
                        g.dot(*q((x, y))[0], r, clear, 3)
                    for x, y in ((326, 1346), (548, 1610)):
                        for grow, tone in ((2.4, LEAD), (0, clear)):
                            for a in (90, 210, 330):
                                g.dot(q((x, y))[0][0] + 6 * math.cos(math.radians(a)), q((x, y))[0][1] - 6 * math.sin(math.radians(a)), 6 + grow, tone)

                g.through(lambda x, y, sx=sx, sy=sy: (278 + sx * (x - 277.3), cy + sy * (y - 308)), motif)

    def pale(cy):
        """White palmettes of the lozenge."""
        loz = [(278, cy - 150), (386, cy), (278, cy + 150), (170, cy)]
        g.inside(loz, lambda: [g.glass(loz, "#c9e4e2"), *[g.dot(170 + 8 * i + 4 * (j % 2), cy - 150 + 7 * j, 1.4, "#2f6a68") for i in range(28) for j in range(44)]])
        for a in range(4):
            c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[a]
            k = 0.72 if a % 2 else 1.0

            def motif():
                for m in (-1, 1):
                    g.curl([(0, -66), (m * 14, -78), (m * 29, -76), (m * 32, -62), (m * 24, -60)], 5, clear)
                g.line([(0, -60), (0, -84)], LEAD, 7)
                g.line([(0, -60), (0, -84)], clear, 3)
                for grow, tone in ((2.4, LEAD), (0, clear)):
                    for x, y, r in ((0, -122, 8), (0, -116, 8), (-11, -106, 9), (11, -106, 9), (-7, -93, 8), (7, -93, 8), (0, -101, 8)):
                        g.dot(x, y, r + grow, tone)
                g.cut([(0, -66), (8, -52), (17, -36), (6, -40), (0, -30), (-6, -40), (-17, -36), (-8, -52)], clear)

            g.through(lambda x, y, c=c, s=s, k=k: (278 + (x * c - y * k * s), cy + (x * s + y * k * c)), motif)

    def paint():
        g.mesh((90, 60, 470, 1475), "#b9c0cb", "#4c545e", 6)
        for cy in (306, 769, 1243):
            foliage(cy)
        for cy in (306, 769, 1243):
            for s in (-1, 1):
                for w, tone in ((31, LEAD), (21, "#5f8ae6")):
                    g.line([(88, cy - s * 228), (468, cy + s * 228)], tone, w)
        for cy in (306, 1243):
            pale(cy)
            loz = [(278, cy - 156), (392, cy), (278, cy + 156), (164, cy)]
            for w, tone in ((26, LEAD), (16, "#efe45c")):
                g.line([*loz, loz[0], loz[1]], tone, w)
            for s in (-1, 1):
                for w, tone in ((31, LEAD), (21, "#5f8ae6")):
                    g.line([(278 - 66, cy - s * 79), (278 + 66, cy + s * 79)], tone, w)
            g.dot(278, cy, 31, LEAD)
            g.dot(278, cy, 27, "#d8596a")
            g.dot(278, cy, 23, "#5c1220")
            for a in range(0, 360, 40):
                c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
                g.leaf([(278 + 4 * c, cy + 4 * s), (278 + 20 * c, cy + 20 * s)], 7, "#e0707c", 1, 0, "#7a1c2c")
        for x, y in ((88, 306), (468, 306), (88, 769), (468, 769), (88, 1243), (468, 1243), (278, 76), (278, 534), (278, 1004), (278, 1470)):
            for r, tone in ((36, LEAD), (31, "#f2a8ac"), (27, "#4a1420"), (24, "#ee9ca2")):
                for a in range(0, 360, 90):
                    g.dot(x + 32 * math.cos(math.radians(a)), y + 32 * math.sin(math.radians(a)), r, tone)
            for a in range(0, 360, 90):
                for d in (-32, -11, 11, 32):
                    b = math.radians(a + d)
                    g.brush([(x + 20 * math.cos(b), y + 20 * math.sin(b)), (x + 46 * math.cos(b), y + 46 * math.sin(b))], "#a84a58", 2.4)
            g.dot(x, y, 19, LEAD)
            g.dot(x, y, 15.5, "#f2cc1e")
            g.dot(x, y, 11, "#7a5a08")
            g.dot(x, y, 9.5, "#f2cc1e")
        for x in (92, 464):
            for y in (534, 1004, 1462):
                g.dot(x, y, 26, LEAD)
                g.dot(x, y, 21, "#c23a4c")
                for a in range(0, 360, 60):
                    g.dot(x + 12 * math.cos(math.radians(a)), y + 12 * math.sin(math.radians(a)), 4, "#f0a0a8", 1.6)
        # Oval with the monstrance on its clouds.
        cy = 766
        g.dot(278, cy, 119, LEAD, ry=156)
        g.dot(278, cy, 113, "#2c7a4c", ry=150)
        g.pearls(arc(278, cy, 106, ry=143, n=60), 5, SUN, 15)
        g.dot(278, cy, 97, LEAD, ry=134)
        g.dot(278, cy, 92, "#cfcbdc", ry=129)
        for k in range(28):
            a = math.radians(360 * k / 28)
            r = 72 if k % 2 else 56
            g.glass([(278 + 24 * math.cos(a - 0.12), cy - 52 + 24 * math.sin(a - 0.12)), (278 + r * math.cos(a), cy - 52 + r * math.sin(a)), (278 + 24 * math.cos(a + 0.12), cy - 52 + 24 * math.sin(a + 0.12))], "#ecd257")
        for k in range(12):
            a = math.radians(12 + 14 * k)
            for r, tone in ((17, "#a9c3cc"), (13, "#edf1f1")):
                g.dot(278 + 72 * math.cos(a), cy + 26 + 40 * math.sin(a), r, tone)
        g.dot(278, cy - 52, 32, "#d9a630", 4)
        for k in range(8):
            a = math.radians(45 * k)
            g.dot(278 + 29 * math.cos(a), cy - 52 + 29 * math.sin(a), 7, SUN, 2)
        g.dot(278, cy - 52, 19, "#f6f1e2", 4)
        g.line([(278, cy - 66), (278, cy - 38)], "#a8843a", 4)
        g.line([(268, cy - 58), (288, cy - 58)], "#a8843a", 4)
        g.line([(278, cy - 122), (278, cy - 88)], "#c9962a", 7)
        g.line([(267, cy - 110), (289, cy - 110)], "#c9962a", 7)
        stem = [(-9, -18), (9, -18), (7, 8), (20, 24), (20, 38), (8, 52), (9, 84), (24, 98), (40, 108), (40, 116), (-40, 116), (-40, 108), (-24, 98), (-9, 84), (-8, 52), (-20, 38), (-20, 24), (-7, 8)]
        g.glass([(278 + x, cy + y) for x, y in stem], "#c48e26", 4)
        g.tone([(272, cy - 14), (278, cy - 14), (277, cy + 100), (270, cy + 100)], "#fff0b0", 0.6, 3)
        g.dot(278, cy + 31, 7, "#3c78b4", 2)
        g.dot(278, cy + 80, 6, "#a32a30", 2)

    g.inside([(88, 1470), *arc(278, 270, 190, 180, 360, n=40), (468, 1470)], paint)

    def unit(p):
        k, odd = p / 127, g.turn % 2
        q = p / 2
        pale_leaf, petal, drop = ("#b07ab2", "#6fb0ee", "#a08a5a") if odd else ("#2f9a72", "#ee8f98", "#e8a81c")
        g.glass([(-q - 1, 12), (q + 1, 12), (q + 1, 74), (-q - 1, 74)], LEAD)
        # Orange glass and its palmette.
        g.cut([(4 * k, 16), (24 * k, 20), (40 * k, 34), (55 * k, 50), (58 * k, 40), (52 * k, 28), (46 * k, 16)], "#f08a14", 4)
        g.tone([(6 * k, 16), (30 * k, 17), (20 * k, 24)], "#a83c08", 0.7, 3)
        for x, y, r in ((-4, 22, 7), (-8, 33, 8), (-6, 45, 9), (2, 54, 9), (12, 58, 8)):
            g.dot(x * k, y, r + 1.8, LEAD)
        for x, y, r in ((-4, 22, 7), (-8, 33, 8), (-6, 45, 9), (2, 54, 9), (12, 58, 8), (0, 36, 9), (6, 46, 9)):
            g.dot(x * k, y, r, pale_leaf)
        g.leaf([(0, 40), (24 * k, 52), (56 * k, 58)], 17, pale_leaf, 1, 0)
        for y in (46, 52, 58):
            g.line([(16 * k, y - 2), (56 * k, y + 3)], mixed(pale_leaf, "#101010", 0.55), 1.5)
        # Flower with its drop.
        for a, d in ((-28, 25), (28, 25), (95, 21)):
            c = math.radians(a)
            x, y = -36 * k + d * 0.9 * math.sin(c - 0.4), 38 + d * math.cos(c - 0.4)
            g.dot(x, y, 12.5, petal, 4)
            g.brush([(-36 * k, 38), (x, y)], mixed(petal, "#ffffff", 0.6), 4)
        g.dot(-36 * k, 36, 11, mixed(petal, "#101820", 0.25), 4)
        g.cut([(-40 * k, 40), (-52 * k, 38), (-61 * k, 26), (-63 * k, 18), (-54 * k, 20), (-42 * k, 28)], drop, 4)
        g.brush([(-43 * k, 34), (-54 * k, 30)], mixed(drop, "#ffffff", 0.7), 3)

    g.edge(unit, 84, 9, 9, 0.5, 4)
    for d, w in ((6, 10), (79, 10)):
        for line in (g.round_line(d), [(6, 1537 - d), (550, 1537 - d)]):
            g.line(line, LEAD, w + 9)
            g.line(line, "#2fc4c4" if d > 9 else "#218e90", w)
            line = np.asarray(line, float)
            steps = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
            for s in np.arange(30, steps[-1], 58):
                x, y = np.interp(s, steps, line[:, 0]), np.interp(s, steps, line[:, 1])
                g.dot(x, y, w * 0.62, LEAD)
    g.corners(84, "#efe4a8", "#c98f1e", "#2fa8a4")
    g.bars(306, 534, 769, 1004, 1243, w=9)
    g.finish(sunlit=True)


@fine
def lattice_light(pen):
    g = Light(pen, 880, 197, 362, 1535)

    def paint():
        g.mesh((740, 210, 1020, 1180), "#bdc3c9", "#737c84", 7)
        for k in range(-1, 4):
            cy = 370 + 268 * k
            for x, a in ((750, -90), (1010, 90)):
                for t in range(a, a + 181, 30):
                    c, s = math.cos(math.radians(t)), math.sin(math.radians(t))
                    g.line([(x, cy), (x + 124 * c, cy + 124 * s)], LEAD, 12)
                    g.line([(x, cy), (x + 124 * c, cy + 124 * s)], CREAM, 7)
                for t in range(a + 15, a + 181, 30):
                    c, s = math.cos(math.radians(t)), math.sin(math.radians(t))
                    g.leaf([(x + 34 * c, cy + 34 * s), (x + 108 * c, cy + 108 * s)], 34, WHITE, 3, 0, "#7b858c")
                for w, tone in ((25, LEAD), (15, "#c8404a")):
                    g.line(arc(x, cy, 131, a, a + 180, n=30), tone, w)
                g.dot(x, cy, 24, "#d5525a", 5)
                g.flower(x, cy, 18, "#f0a0a0", RED, 6, 0, 0)
            my = cy + 134
            for a in range(0, 360, 90):
                b = math.radians(a + 45)
                g.line([(880 + 20 * math.cos(b), my + 20 * math.sin(b)), (880 + 50 * math.cos(b), my + 50 * math.sin(b))], CREAM, 9)
                g.clover(880 + 52 * math.cos(math.radians(a)), my + 52 * math.sin(math.radians(a)), 14, a, stem=30)
            g.dot(880, my, 23, "#24459c", 6)
            g.flower(880, my, 17, "#7fa2e2", WHITE, 8, 0, 0)
            g.dot(880, cy, 22, "#1f7a74", 6)
            g.flower(880, cy, 16, "#6fc6ba", "#1f7a74", 6, 0, 0)
            for x in (750, 1010):
                g.dot(x, my, 17, "#1f7a74", 5)

    g.inside([(744, 1172), *arc(880, 362, 136, 180, 360, n=40), (1016, 1172)], paint)

    def unit(p):
        q = p / 2
        g.glass([(-q, 9), (q, 9), (q, 52), (-q, 52)], "#4468c8")
        g.glass([(-q, 9), (0, 9), (-q, 52)], "#5f92e0")
        g.leaf([(-0.9 * q, 46), (-0.35 * q, 38), (0.15 * q, 22), (0.62 * q, 13)], 26, "#cfe0c0", 5, 4, "#6c8a78")
        g.leaf([(0.05 * q, 44), (0.45 * q, 46), (0.9 * q, 34)], 17, "#8fc8bc", 3, 4)

    kept, g.foot = g.foot, 1172 + 60
    g.edge(unit, 60, 7, 8, 0.5, 1)
    g.foot = kept
    for d, w in ((4, 7), (56, 7)):
        line = g.round_line(d)
        g.line([(p[0], min(p[1], 1172)) for p in line], LEAD, w + 7)
        g.line([(p[0], min(p[1], 1172)) for p in line], "#b98ab0", w)
    # Opening light under it: plain glass behind a wire netting.
    g.glass([(683, 1172), (1077, 1172), (1077, 1535), (683, 1535)], "#b6c1c4")
    for k in range(-24, 28):
        x = 683 + 15 * k
        g.line([(x, 1180), (x + 355, 1535)], "#6f7a7d", 1.8)
        g.line([(x + 355, 1180), (x, 1535)], "#6f7a7d", 1.8)
    for line, w in (([(683, 1180), (1077, 1180)], 22), ([(683, 1526), (1077, 1526)], 18), ([(692, 1180), (692, 1535)], 18), ([(1068, 1180), (1068, 1535)], 18)):
        g.line(line, "#2b2f30", w)
    g.bars(370, 640, 910, w=9)
    g.finish(0.16, sunlit=True)
