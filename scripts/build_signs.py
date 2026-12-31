"""Every sign of the village on one sheet: `assets/textures/signs.webp` and its plan `src/buildings/signSheet.json`.

Each board is set with a real font, one size per line, straight and centred, from the texts read on the well-exposed
photographs. The official logos and the views printed on the information boards (renders of this very scene) stay out of
the repository, in `../Feissons-3D-external-data/logos/`.

    python scripts/build_signs.py [--preview OUT.png]
"""
from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from scipy.ndimage import distance_transform_edt, gaussian_filter

import stained_glass

ROOT = Path(__file__).resolve().parents[1]
LOGOS = Path(os.environ.get("FEISSONS_EXTERNAL_DATA", ROOT.parent / "Feissons-3D-external-data")) / "logos"
FONTS = [Path("C:/Windows/Fonts"), Path.home() / "AppData/Local/Microsoft/Windows/Fonts"]
FACES = {
    "stencil": "STENCIL.TTF",
    "medium": "Montserrat-Medium.ttf", "semi": "Montserrat-SemiBold.ttf", "bold": "Montserrat-Bold.ttf", "italic": "Montserrat-MediumItalic.ttf",
    "regular": "Montserrat-Regular.ttf", "arial": "arial.ttf", "arialbold": "arialbd.ttf", "arialnarrow": "ARIALNB.TTF", "black": "ariblk.ttf", "road": "bahnschrift.ttf",
    "poster": "BebasNeue-Regular.ttf", "posterbold": "BebasNeue Bold.ttf", "frenchscript": "FRSCRIPT.TTF", "georgia": "georgiab.ttf", "georgiaitalic": "georgiaz.ttf",
}
SMOOTH, WIDTH, GAP = 2, 4096, 6
BOARDS: dict[str, tuple] = {}


def board(name, wide, high, density):
    """Registers the painter of a board of `wide` x `high` metres, `density` pixels per metre."""
    def keep(paint):
        BOARDS[name] = (wide, high, density, paint)
        return paint
    return keep


class Pen:
    """Canvas in metres, from the top left corner."""

    def __init__(self, wide, high, density):
        self.wide, self.high, self.scale = wide, high, density * SMOOTH
        self.image = Image.new("RGBA", (round(wide * self.scale), round(high * self.scale)), (0, 0, 0, 0))
        self.draw = ImageDraw.Draw(self.image)

    def px(self, *points):
        return [(x * self.scale, y * self.scale) for x, y in points]

    def fill(self, shade):
        self.draw.rectangle((0, 0, *self.image.size), fill=shade)

    def box(self, x, y, w, h, shade, radius=0, edge=None, line=0.0):
        a, b = self.px((x, y), (x + w, y + h))
        self.draw.rounded_rectangle((*a, *b), radius * self.scale, fill=shade, outline=edge, width=round(line * self.scale))

    def shape(self, points, shade):
        self.draw.polygon(self.px(*points), fill=shade)

    def line(self, points, shade, thick):
        points = self.px(*points)
        self.draw.line(points, fill=shade, width=max(1, round(thick * self.scale)), joint="curve")
        r = thick * self.scale / 2
        for x, y in (points[0], points[-1]):
            self.draw.ellipse((x - r, y - r, x + r, y + r), fill=shade)

    def disc(self, x, y, r, shade):
        a, b = self.px((x - r, y - r), (x + r, y + r))
        self.draw.ellipse((*a, *b), fill=shade)

    def font(self, face, size):
        for folder in FONTS:
            if (folder / FACES[face]).exists():
                return ImageFont.truetype(str(folder / FACES[face]), max(4, round(size * self.scale)))
        raise FileNotFoundError(FACES[face])

    def width(self, text, face, size, track=0.0):
        return self.font(face, size).getlength(text) / self.scale + track * (len(text) - 1)

    def text(self, x, y, text, face, size, shade, align="centre", track=0.0, fit=None):
        """One line at one size, its capitals centred on `y`; `fit`: greatest width, the whole line then shrinks. Returns its width."""
        wide = self.width(text, face, size, track)
        if fit and wide > fit:
            size, track = size * fit / wide, track * fit / wide
            wide = self.width(text, face, size, track)
        font = self.font(face, size)
        x -= {"left": 0, "centre": wide / 2, "right": wide}[align]
        box = font.getbbox("H", anchor="ls")
        base = y * self.scale - (box[1] + box[3]) / 2
        if not track:
            self.draw.text((x * self.scale, base), text, font=font, fill=shade, anchor="ls")
        else:
            for k, letter in enumerate(text):
                self.draw.text(((x + track * k) * self.scale + font.getlength(text[: k + 1]) - font.getlength(letter), base), letter, font=font, fill=shade, anchor="ls")
        return wide

    def runs(self, y, runs, face, size, track=0.0, x=None):
        """Words of several colours on one line, centred together."""
        widths = [self.width(text, face, size, track) + track for text, _ in runs]
        x = (self.wide - sum(widths)) / 2 if x is None else x
        for (text, shade), w in zip(runs, widths):
            self.text(x, y, text, face, size, shade, "left", track)
            x += w

    def paragraph(self, x, y, wide, text, face, size, shade, leading=1.35):
        """Justified to the left, wrapped at `wide`; returns the level under it."""
        line = ""
        for word in text.split():
            if line and self.width(f"{line} {word}", face, size) > wide:
                self.text(x, y, line, face, size, shade, "left")
                y, line = y + size * leading, word
            else:
                line = f"{line} {word}".strip()
        self.text(x, y, line, face, size, shade, "left")
        return y + size * leading

    def picture(self, image, x, y, w, h, frame=None, outline=None):
        """Image cut to `w` x `h`; `frame`: part of it (0..1), `outline`: polygon in metres that bounds it."""
        if frame:
            image = image.crop(tuple(round(v * s) for v, s in zip(frame, image.size * 2)))
        aspect, own = w / h, image.width / image.height
        if own > aspect:
            cut = (image.width - image.height * aspect) / 2
            image = image.crop((round(cut), 0, round(image.width - cut), image.height))
        else:
            cut = (image.height - image.width / aspect) / 2
            image = image.crop((0, round(cut), image.width, round(image.height - cut)))
        size = (round(w * self.scale), round(h * self.scale))
        image = image.convert("RGBA").resize(size, Image.LANCZOS)
        mask = image.getchannel("A")
        if outline:
            shape = Image.new("L", size, 0)
            ImageDraw.Draw(shape).polygon([((px - x) * self.scale, (py - y) * self.scale) for px, py in outline], fill=255)
            mask = ImageChops.multiply(mask, shape)
        self.image.paste(image, (round(x * self.scale), round(y * self.scale)), mask)

    def screws(self, inset=0.03, shade="#8d8c90", r=0.0055, places=None):
        for x, y in places or [(x, y) for x in (inset, self.wide - inset) for y in (inset, self.high - inset)]:
            self.disc(x, y, r, shade)

    def grain(self, shade, seed=1, amount=0.16, streaks=1.0):
        """Planed wood lying along the board."""
        rng = np.random.default_rng(seed)
        w, h = self.image.size
        rows = rng.normal(size=(h, 1))
        fine = rng.normal(size=(h, max(2, round(w / 260 * streaks))))
        noise = np.asarray(Image.fromarray(fine.astype(np.float32)).resize((w, h), Image.BICUBIC)) * 0.75 + rows * 0.45
        noise = gaussian_filter(noise, SMOOTH * 0.8)
        noise = noise / noise.std()
        base = np.array(Image.new("RGB", (1, 1), shade).getpixel((0, 0)), np.float32)
        self.image.paste(Image.fromarray(np.clip(base * (1 + amount * noise[..., None] * 0.55), 0, 255).astype(np.uint8)))
        self.draw = ImageDraw.Draw(self.image)

    def cut(self, points):
        """Leaves only what lies inside the outline."""
        mask = Image.new("L", self.image.size, 0)
        ImageDraw.Draw(mask).polygon(self.px(*points), fill=255)
        self.image.putalpha(mask)
        self.draw = ImageDraw.Draw(self.image)


def view(name):
    return Image.open(LOGOS / "vues" / f"{name}.jpg").convert("RGB")


# ------------------------------------------------------------------------------------------------ Chalet de la Yodine
INK, LILAC, WHITE = "#413f52", "#a585b5", "#f8f8f7"


def yodine_logo():
    """Fleece, name and capitals of the official logo, without the line written under them."""
    logo = Image.open(LOGOS / "chalet-yodine.png").convert("RGB")
    ImageDraw.Draw(logo).rectangle((0, 588, 768, 768), fill=(255, 255, 255))
    return logo.crop((113, 73, 649, 609))


def arrow(pen, x, y, size, shade, turn=0.0):
    """Arrow to the left, turned counter-clockwise."""
    c, s = math.cos(turn), math.sin(turn)
    at = lambda u, v: (x + (u * c + v * s) * size, y + (v * c - u * s) * size)
    pen.line([at(-0.5, 0), at(0.5, 0)], shade, size * 0.13)
    pen.line([at(-0.1, -0.36), at(-0.5, 0), at(-0.1, 0.36)], shade, size * 0.13)


@board("yodineLogo", 1.085, 1.09, 640)
def _(pen):
    pen.fill("#ffffff")
    pen.picture(yodine_logo(), 0.02, 0.0225, 1.045, 1.045)
    pen.screws(0.035)


@board("yodineRestaurant", 1.06, 0.82, 640)
def _(pen):
    pen.fill(WHITE)
    logo = yodine_logo()
    pen.picture(logo, 0.355, 0.035, 0.35, 0.35)
    pen.text(0.53, 0.475, "RESTAURANT, BAR", "semi", 0.083, INK, track=0.004)
    pen.text(0.53, 0.575, "& TERRASSE", "semi", 0.083, INK, track=0.004)
    pen.text(0.53, 0.672, "ouverts à tous", "italic", 0.066, LILAC)
    pen.text(0.53, 0.757, "SALLE FESTIVE & DE RÉUNIONS", "medium", 0.04, INK, track=0.003)
    pen.screws(0.03)


@board("yodineMenu", 0.82, 0.34, 640)
def _(pen):
    """Two printed sheets behind the glass of the menu case."""
    pen.fill("#e9e8e3")
    pen.box(0.015, 0.015, 0.525, 0.31, "#f6f5f1")
    pen.box(0.565, 0.015, 0.24, 0.31, "#f6f5f1")
    pen.text(0.277, 0.052, "LA CARTE", "semi", 0.04, INK, track=0.006)
    for x, heading, lines in ((0.05, "PLATS", ("Tartiflette", "Fondue savoyarde", "Croûte au fromage", "Diots et polenta")), (0.31, "DESSERTS", ("Tarte aux myrtilles", "Crème brûlée", "Glaces", "Fromage blanc"))):
        pen.text(x, 0.108, heading, "semi", 0.024, LILAC, align="left")
        for k, line in enumerate(lines):
            pen.text(x, 0.152 + 0.042 * k, line, "medium", 0.024, INK, align="left")
    pen.text(0.685, 0.052, "BOISSONS", "semi", 0.03, INK, track=0.003)
    for k, line in enumerate(("Café, thé", "Chocolat chaud", "Jus de fruits", "Bières", "Vins de Savoie")):
        pen.text(0.685, 0.11 + 0.042 * k, line, "medium", 0.024, INK)
    pen.box(0.546, 0, 0.012, 0.34, "#4a4f58")


def yodine_board(name, wide, first, second, sign):
    @board(name, wide, 0.455, 560)
    def _(pen):
        pen.fill(WHITE)
        size, track = 0.106, 0.005
        shift = 0.0 if sign is None else 0.12
        middle = wide / 2 + (shift if sign == 0 else -shift)
        for y, words in ((0.145, first), (0.315, second)):
            total = pen.width(words, "semi", size, track)
            pen.runs(y, [(part, LILAC if part.strip() == "/" else INK) for part in split_slash(words)], "semi", size, track, middle - total / 2)
        if sign is not None:
            arrow(pen, 0.165 if sign == 0 else wide - 0.165, 0.2275, 0.2, LILAC, sign)
        pen.screws(0.03)


def split_slash(words):
    head, slash, tail = words.partition(" / ")
    return [head, slash, tail] if slash else [head]


yodine_board("yodineSummer", 2.23, "ENTRÉE ÉTÉ / SUMMER", "BAR RESTAURANT TERRASSE", 0)
yodine_board("yodineGite", 3.12, "GÎTE DE SÉJOURS / HOLIDAY GITE", "CHAMBRES / ROOMS", None)
yodine_board("yodineWinter", 2.24, "ENTRÉE HIVER / WINTER", "CASIERS À SKI / SKI LOCKERS", math.pi / 2)


# ----------------------------------------------------------------------------------------------------- Rescue centre
def shield():
    """Shield of the SDIS 73, without the line under it, on nothing."""
    shield = Image.open(LOGOS / "sdis73.webp").convert("RGB").crop((0, 0, 941, 1306))
    mark = shield.copy()
    for corner in ((1, 1), (939, 1), (1, 1304), (939, 1304)):
        ImageDraw.floodfill(mark, corner, (255, 0, 255), thresh=60)
    outside = (np.asarray(mark) == (255, 0, 255)).all(-1)
    alpha = Image.fromarray(np.where(outside, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    shield.putalpha(alpha)
    return shield


@board("rescueCentre", 6.2, 0.29, 640)
def _(pen):
    pen.fill("#7b6d5c")
    pen.text(3.1, 0.147, "CENTRE D'INCENDIE ET DE SECOURS", "black", 0.236, "#e2bcb8", track=0.004, fit=5.1)
    crest = shield()
    for x in (0.24, 5.96):
        pen.picture(crest, x - 0.09, 0.02, 0.18, 0.25)


@board("noParking", 0.6, 0.6, 420)
def _(pen):
    no_parking(pen, 0.3, 0.3, 0.297)


@board("fadedNoParking", 0.6, 0.6, 300)
def _(pen):
    """Twenty summers on a south door: blue and red washed out."""
    pen.disc(0.3, 0.3, 0.297, "#a8655b")
    pen.disc(0.3, 0.3, 0.222, "#7592ab")
    pen.line([(0.14, 0.14), (0.46, 0.46)], "#a8655b", 0.055)


def defibrillator(pen, side):
    """Green label of the lit case: arrow, letters, heart with its flash and the little cross beside it."""
    pen.box(0, 0, 0.35, 0.125, "#0d6b3f", 0)
    put = (lambda x: x) if side < 0 else (lambda x: 0.35 - x)
    pen.line([(put(0.035), 0.0625), (put(0.092), 0.0625)], "#f2f5f2", 0.013)
    pen.shape([(put(0.016), 0.0625), (put(0.05), 0.035), (put(0.05), 0.09)], "#f2f5f2")
    pen.text(put(0.165), 0.0625, "DAE", "arialbold", 0.056, "#f2f5f2")
    x = put(0.283)
    for s in (-1, 1):
        pen.disc(x + s * 0.02, 0.05, 0.0225, "#f2f5f2")
    pen.shape([(x - 0.0405, 0.059), (x + 0.0405, 0.059), (x, 0.108)], "#f2f5f2")
    pen.line([(x + 0.006, 0.038), (x - 0.008, 0.064), (x + 0.008, 0.064), (x - 0.004, 0.092)], "#0d6b3f", 0.006)
    for a, b in (((x + 0.041, 0.018), (x + 0.057, 0.018)), ((x + 0.049, 0.01), (x + 0.049, 0.026))):
        pen.line([a, b], "#f2f5f2", 0.005)


@board("defibLeft", 0.35, 0.125, 760)
def _(pen):
    defibrillator(pen, -1)


@board("defibRight", 0.35, 0.125, 760)
def _(pen):
    defibrillator(pen, 1)


@board("roofForbidden", 0.54, 0.54, 520)
def _(pen):
    for part, shade in ((1, "#cfcfcb"), (0.965, "#c0242b"), (0.70, "#ecece7")):
        pen.disc(0.27, 0.27, 0.266 * part, shade)
    for y, words in ((0.2, "ACCÈS"), (0.27, "AU TOIT"), (0.34, "INTERDIT")):
        pen.text(0.27, y, words, "arialbold", 0.054, "#26272b")


def no_parking(pen, x, y, r):
    for part, shade in ((1, "#d9d9d6"), (0.965, "#c0242b"), (0.765, "#1c4f9f")):
        pen.disc(x, y, r * part, shade)
    reach = r * 0.8 * math.sqrt(0.5)
    pen.draw.line(pen.px((x - reach, y - reach), (x + reach, y + reach)), fill="#c0242b", width=round(r * 0.17 * pen.scale))


@board("emergencyCalls", 0.21, 0.297, 900)
def _(pen):
    pen.fill("#f3f3f0")
    pen.box(0, 0, 0.21, 0.052, "#b5232a")
    pen.text(0.105, 0.0265, "EN CAS D'URGENCE", "arialbold", 0.0185, "#ffffff")
    for k, (number, who) in enumerate((("18", "Pompiers"), ("15", "SAMU"), ("17", "Police"), ("112", "Numéro européen"))):
        y = 0.084 + k * 0.05
        pen.text(0.08, y, number, "arialbold", 0.043, "#b5232a", "right")
        pen.text(0.09, y, who, "arialbold", 0.0138, "#26272b", "left")
    pen.text(0.105, 0.276, "Donnez le lieu, ne raccrochez pas", "arial", 0.0105, "#26272b")


@board("keepClear", 0.21, 0.297, 900)
def _(pen):
    pen.fill("#efefec")
    pen.box(0.006, 0.006, 0.198, 0.285, None, 0.004, "#b5232a", 0.004)
    no_parking(pen, 0.105, 0.09, 0.066)
    for y, words in ((0.183, "SORTIE DE"), (0.209, "VÉHICULES"), (0.235, "DE SECOURS")):
        pen.text(0.105, y, words, "arialbold", 0.0235, "#26272b")
    pen.text(0.105, 0.267, "Jour et nuit", "arial", 0.0145, "#26272b")


@board("extinguisher", 0.1, 0.17, 900)
def _(pen):
    pen.fill("#a81c20")
    pen.disc(0.05, 0.085, 0.047, "#eceae6")
    pen.disc(0.05, 0.085, 0.038, "#a81c20")
    pen.text(0.05, 0.02, "EXTINCTEUR", "arialbold", 0.0125, "#f2f0ec")
    for y, words in ((0.072, "EAU"), (0.088, "PULVÉRISÉE"), (0.103, "6 L")):
        pen.text(0.05, y, words, "arialbold", 0.0105, "#f2f0ec")
    pen.text(0.05, 0.153, "FEUX  A  B", "arialbold", 0.0115, "#f2f0ec")


@board("number127", 0.14, 0.11, 700)
def _(pen):
    number(pen, "127")


@board("number56", 0.12, 0.1, 700)
def _(pen):
    number(pen, "56", "#9a7655")


@board("number44", 0.12, 0.1, 700)
def _(pen):
    number(pen, "44", "#9a7655")


def number(pen, text, plate="#4c2b20"):
    pen.fill(plate)
    pen.text(pen.wide / 2, pen.high / 2, text, "semi", pen.high * 0.66, "#e9e2d6", fit=pen.wide * 0.8)


def waste_notice(pen, title, bands, text, english, strip, bag):
    pen.fill("#f4f4f2")
    pen.text(0.21, 0.052, title, "semi", 0.034, "#2f4c86", fit=0.37)
    x = 0.21 - sum(pen.width(b, "bold", 0.024) + 0.02 for b in bands) / 2 - 0.006 * (len(bands) - 1)
    for words in bands:
        w = pen.width(words, "bold", 0.024) + 0.02
        pen.box(x, 0.08, w, 0.034, strip)
        pen.text(x + w / 2, 0.0975, words, "bold", 0.024, "#ffffff")
        x += w + 0.012
    bag(pen)
    for k, words in enumerate(text):
        pen.text(0.21, 0.37 + k * 0.029, words, "semi", 0.0215, "#2f4c86", fit=0.38)
    for k, words in enumerate(english):
        pen.text(0.21, 0.448 + k * 0.024, words, "italic", 0.0175, "#5c6068", fit=0.38)
    pen.box(0, 0.53, 0.42, 0.07, strip)
    pen.text(0.02, 0.565, "Ensemble, agir pour demain", "semi", 0.018, "#ffffff", "left")
    pen.line([(0.33, 0.572), (0.348, 0.552), (0.36, 0.565), (0.376, 0.546), (0.396, 0.572)], "#ffffff", 0.004)


@board("sortingRules", 1.21, 0.84, 560)
def _(pen):
    """Sorting rules of the valley beside its sunk containers: what goes where, by small pictures."""
    blue, ink, grey = "#2f62ad", "#3b4048", "#8b9097"
    pen.fill("#f3f4f3")
    pen.box(0, 0, 1.21, 0.105, blue)
    pen.line([(0.035, 0.05), (0.06, 0.026), (0.08, 0.044), (0.105, 0.02), (0.135, 0.05)], "#ffffff", 0.005)
    pen.text(0.085, 0.072, "Val Vanoise", "bold", 0.021, "#ffffff", fit=0.12)
    pen.text(0.605, 0.054, "CONSIGNES DE TRI", "bold", 0.062, "#ffffff")
    pen.text(1.18, 0.038, "Ensemble,", "semi", 0.021, "#ffffff", "right")
    pen.text(1.18, 0.066, "agir pour demain", "semi", 0.021, "#ffffff", "right")

    def bottle(x, y, h, shade):
        w = h * 0.27
        pen.box(x - w / 2, y - h * 0.62, w, h * 0.62, shade, w * 0.22)
        pen.box(x - w * 0.17, y - h, w * 0.34, h * 0.5, shade, w * 0.1)
        pen.box(x - w * 0.42, y - h * 0.42, w * 0.84, h * 0.2, "#e9e4d6")

    def can(x, y, shade, w=0.03, h=0.05):
        pen.box(x - w / 2, y - h, w, h, shade, 0.004)
        pen.box(x - w / 2, y - h, w, 0.006, "#b9bec2", 0.003)

    def carton(x, y, w, h, shade):
        pen.shape([(x, y), (x + w, y), (x + w, y - h), (x, y - h)], shade)
        pen.shape([(x + w, y), (x + w * 1.35, y - h * 0.18), (x + w * 1.35, y - h * 1.1), (x + w, y - h)], "#8f7650")
        pen.shape([(x, y - h), (x + w, y - h), (x + w * 1.35, y - h * 1.1), (x + w * 0.4, y - h * 1.12)], "#d9bf92")

    # Packaging, on the left half.
    pen.text(0.3, 0.145, "EMBALLAGES RECYCLABLES", "bold", 0.026, ink, fit=0.46)
    pen.text(0.3, 0.176, "EN VRAC, BIEN VIDÉS, SANS LES LAVER", "semi", 0.0155, grey, fit=0.44)
    pen.box(0.545, 0.13, 0.075, 0.1, "#eee29a", 0.004)
    for k in range(4):
        pen.line([(0.555, 0.15 + k * 0.02), (0.61, 0.15 + k * 0.02)], "#a69a4e", 0.003)
    can(0.13, 0.3, "#c9c4b4", 0.026, 0.036); can(0.2, 0.3, "#b33a35"); can(0.265, 0.3, "#d8dadb", 0.032, 0.03); can(0.33, 0.3, "#3d5f96", 0.03, 0.05)
    pen.box(0.38, 0.268, 0.07, 0.032, "#cfd3d6", 0.008)
    pen.text(0.3, 0.325, "MÉTAL", "semi", 0.015, grey)
    can(0.075, 0.47, "#3a66ab", 0.036, 0.1); can(0.135, 0.47, "#b8322e", 0.036, 0.1)
    carton(0.19, 0.47, 0.075, 0.1, "#b99865")
    carton(0.33, 0.47, 0.06, 0.07, "#c8cbd0"); carton(0.45, 0.47, 0.085, 0.045, "#7d8894")
    pen.text(0.3, 0.495, "PAPIERS, BRIQUES ET PETITS CARTONS", "semi", 0.015, grey, fit=0.44)
    bottle(0.065, 0.66, 0.12, "#9cc3dc"); bottle(0.11, 0.66, 0.12, "#c26a4a"); bottle(0.07, 0.785, 0.1, "#6fa3cf"); bottle(0.115, 0.785, 0.1, "#dfe3e4")
    pen.box(0.17, 0.61, 0.08, 0.045, "#d7dadd", 0.012); pen.box(0.19, 0.6, 0.04, 0.014, "#5d646c", 0.004)
    pen.shape([(0.3, 0.655), (0.36, 0.655), (0.375, 0.59), (0.285, 0.59)], "#c9a27c")
    pen.shape([(0.42, 0.66), (0.5, 0.64), (0.49, 0.6), (0.43, 0.595)], "#aeb6bd")
    pen.shape([(0.18, 0.77), (0.26, 0.785), (0.27, 0.74), (0.2, 0.725)], "#b8c0b4")
    pen.box(0.33, 0.725, 0.04, 0.055, "#7ba05c", 0.004); pen.box(0.42, 0.75, 0.09, 0.03, "#d3cfc4", 0.01)
    # Glass, top right.
    pen.box(0.655, 0.13, 0.52, 0.185, "#f3f4f3", 0.012, "#c9cdd0", 0.003)
    pen.text(0.86, 0.158, "VERRE RECYCLABLE", "bold", 0.025, ink, fit=0.34)
    bottle(0.79, 0.3, 0.12, "#2f5b3c"); bottle(0.86, 0.3, 0.115, "#6d2f28"); bottle(0.93, 0.3, 0.075, "#c4d3cf")
    pen.box(1.05, 0.14, 0.11, 0.05, "#2c9a4b", 0.004); pen.box(1.06, 0.2, 0.11, 0.05, "#2c9a4b", 0.004); pen.box(1.05, 0.26, 0.1, 0.035, "#2c9a4b", 0.004)
    for y in (0.158, 0.172, 0.218, 0.232, 0.277):
        pen.line([(1.075, y), (1.145, y)], "#e8f4ea", 0.0035)
    # Household waste.
    pen.box(0.655, 0.345, 0.52, 0.185, "#f3f4f3", 0.012, "#6b7077", 0.003)
    pen.text(0.86, 0.372, "ORDURES MÉNAGÈRES", "bold", 0.025, ink, fit=0.36)
    pen.text(0.86, 0.397, "EN SAC FERMÉ", "semi", 0.0155, grey)
    for k, shade in enumerate(("#c0b7a3", "#9aa39c", "#cbb9a9", "#b5bcc2", "#a59a88", "#c7ccc9")):
        x, y = 0.71 + (k % 3) * 0.085, 0.44 + (k // 3) * 0.045
        pen.shape([(x - 0.03, y + 0.012), (x + 0.024, y + 0.018), (x + 0.034, y - 0.006), (x - 0.012, y - 0.016)], shade)
    pen.disc(1.015, 0.478, 0.034, "#2c2f33"); pen.shape([(1.0, 0.45), (1.03, 0.45), (1.037, 0.424), (0.994, 0.424)], "#2c2f33")
    pen.box(1.07, 0.39, 0.1, 0.034, "#26292d", 0.004)
    pen.line([(1.082, 0.407), (1.158, 0.407)], "#e4e6e6", 0.004)
    # Cardboard.
    pen.box(0.655, 0.56, 0.23, 0.22, "#f3f4f3", 0.012, "#c9cdd0", 0.003)
    pen.text(0.77, 0.588, "CARTONS", "bold", 0.025, ink)
    pen.text(0.77, 0.612, "PLIÉS, EN DÉCHETTERIE", "semi", 0.0145, grey, fit=0.2)
    carton(0.71, 0.735, 0.08, 0.075, "#b98f57")
    pen.box(0.905, 0.56, 0.27, 0.175, "#7f95a8")
    pen.shape([(0.905, 0.66), (0.97, 0.61), (1.04, 0.65), (1.1, 0.6), (1.175, 0.64), (1.175, 0.735), (0.905, 0.735)], "#5c7a52")
    pen.box(0.96, 0.665, 0.16, 0.055, "#2f3538", 0.004); pen.box(0.95, 0.65, 0.18, 0.02, "#4a5356", 0.006)
    pen.box(0.925, 0.748, 0.23, 0.034, "#26292d", 0.004)
    pen.text(1.04, 0.766, "DÉPÔT AU SOL INTERDIT", "bold", 0.0155, "#ffffff", fit=0.21)
    pen.box(0, 0.815, 1.21, 0.025, blue)


@board("noFlyTipping", 0.24, 0.32, 700)
def _(pen):
    pen.box(0, 0, 0.24, 0.32, "#6f7478", 0.012)
    for k, words in enumerate(("DÉPÔT", "SAUVAGE", "INTERDIT")):
        pen.text(0.12, 0.045 + k * 0.045, words, "bold", 0.042, "#ffffff", fit=0.21)
    pen.box(0, 0.17, 0.24, 0.15, "#c2323a", 0.012)
    pen.box(0, 0.17, 0.24, 0.03, "#c2323a")
    for k, words in enumerate(("Tout contrevenant", "s'expose à une amende", "prévue par la loi")):
        pen.text(0.12, 0.205 + k * 0.034, words, "semi", 0.0195, "#ffffff", fit=0.21)


@board("recyclingDisc", 0.26, 0.26, 420)
def _(pen):
    """Three folded arrows, blue and white by turns, on a grey disc."""
    pen.disc(0.13, 0.13, 0.13, "#a3a9ad")
    for k in range(3):
        a = math.radians(-90 + 120 * k)
        at = lambda r, d: (0.13 + r * math.cos(a + math.radians(d)), 0.13 + r * math.sin(a + math.radians(d)))
        pen.shape([at(0.052, -34), at(0.092, -30), at(0.092, 14), at(0.052, 20)], "#3f6fb9")
        pen.shape([at(0.052, 20), at(0.092, 14), at(0.112, 32), at(0.066, 66), at(0.036, 40)], "#e9ecee")


@board("cardboardOnly", 0.42, 0.6, 700)
def _(pen):
    def flat_boxes(p):
        for k in range(4):
            y = 0.285 - k * 0.022
            p.shape([(0.13, y), (0.21, y - 0.035), (0.31, y - 0.012), (0.23, y + 0.026)], ("#c79a63", "#d4ab78")[k % 2])
            p.shape([(0.13, y), (0.23, y + 0.026), (0.23, y + 0.036), (0.13, y + 0.01)], "#9c7444")
            p.shape([(0.23, y + 0.026), (0.31, y - 0.012), (0.31, y - 0.002), (0.23, y + 0.036)], "#87633a")
    waste_notice(pen, "CONSIGNES DE TRI", ("CARTONS", "CARDBOARD"), ("DÉPOSER UNIQUEMENT", "DES CARTONS PROPRES ET PLIÉS"), ("Clean, flattened cardboard only",), "#2f62ae", flat_boxes)


@board("noBulkyWaste", 0.42, 0.6, 700)
def _(pen):
    def sofa(p):
        p.box(0.12, 0.19, 0.18, 0.07, "#6d7079", 0.012)
        p.box(0.1, 0.22, 0.22, 0.06, "#565963", 0.012)
        for x in (0.115, 0.29):
            p.box(x, 0.28, 0.014, 0.016, "#3a3c42")
        for s in (1, -1):
            p.line([(0.21 - 0.085 * s, 0.155), (0.21 + 0.085 * s, 0.325)], "#c0242b", 0.014)
    waste_notice(pen, "ENCOMBRANTS INTERDITS", ("BULKY WASTE PROHIBITED",), ("À DÉPOSER EN DÉCHETTERIE",), ("Please use the recycling centre",), "#b2303a", sofa)


@board("busStop", 0.5, 0.5, 420)
def _(pen):
    pen.box(0, 0, 0.5, 0.5, "#e8e8e6", 0.03)
    pen.box(0.014, 0.014, 0.472, 0.472, "#1b49a8", 0.022)
    pen.box(0.06, 0.15, 0.38, 0.17, "#f2f2f0", 0.03)
    for k in range(5):
        pen.box(0.082 + k * 0.07, 0.175, 0.058, 0.06, "#1b49a8", 0.006)
    pen.box(0.06, 0.258, 0.38, 0.01, "#1b49a8")
    for x in (0.145, 0.355):
        pen.disc(x, 0.32, 0.041, "#1b49a8")
        pen.disc(x, 0.32, 0.031, "#f2f2f0")
        pen.disc(x, 0.32, 0.012, "#1b49a8")


def smooth(points, steps=10):
    """Curve through all the points (Catmull-Rom)."""
    full = [points[0], *points, points[-1]]
    out = []
    for a, b, c, d in zip(full, full[1:], full[2:], full[3:]):
        for k in range(steps):
            t = k / steps
            out.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t**3) for p, q, r, s in zip(a, b, c, d)))
    return [*out, points[-1]]


# Capitals written with a marker or burnt into the wood by hand, one stroke after another: width, then strokes of (x, y), height 1, baseline 0.
_ROUND = [(0.62, 0.86), (0.42, 1.0), (0.18, 0.88), (0.04, 0.52), (0.16, 0.12), (0.4, 0)]
MARKER = {
    "A": (0.68, [[(0, 0), (0.36, 1.02), (0.68, 0)], [(0.13, 0.36), (0.56, 0.34)]]),
    "C": (0.62, [smooth([(0.6, 0.86), (0.4, 1.0), (0.16, 0.86), (0.03, 0.5), (0.16, 0.12), (0.4, 0), (0.62, 0.14)], 6)]),
    "E": (0.52, [[(0.5, 0.98), (0.02, 1.0), (0, 0), (0.52, 0.02)], [(0.01, 0.52), (0.42, 0.54)]]),
    "F": (0.52, [[(0.52, 0.99), (0.02, 1.0), (0, 0)], [(0.01, 0.52), (0.42, 0.54)]]),
    "G": (0.66, [smooth([(0.6, 0.86), (0.4, 1.0), (0.16, 0.86), (0.03, 0.5), (0.16, 0.12), (0.4, 0), (0.6, 0.12), (0.62, 0.42)], 6), [(0.36, 0.42), (0.64, 0.43)]]),
    "I": (0.08, [[(0.05, 1.0), (0.03, 0)]]), "i": (0.1, [[(0.05, 0.72), (0.05, 0)], [(0.05, 1.0), (0.055, 0.985)]]),
    "L": (0.5, [[(0.03, 1.0), (0, 0), (0.5, 0.03)]]),
    "M": (0.82, [[(0, 0), (0.1, 1.0), (0.41, 0.3), (0.74, 1.0), (0.82, 0)]]),
    "N": (0.64, [[(0, 0), (0.04, 1.0), (0.6, 0), (0.64, 1.02)]]),
    "O": (0.72, [smooth([*_ROUND, (0.64, 0.2), (0.71, 0.55), (0.58, 0.9), (0.38, 1.0)], 6)]),
    "P": (0.56, [[(0.02, 0), (0.03, 1.0)], smooth([(0.02, 0.98), (0.36, 0.98), (0.56, 0.78), (0.42, 0.5), (0.03, 0.46)], 6)]),
    "R": (0.6, [[(0.02, 0), (0.03, 1.0)], smooth([(0.02, 0.98), (0.36, 0.98), (0.55, 0.78), (0.42, 0.52), (0.04, 0.48)], 6), [(0.24, 0.48), (0.6, 0)]]),
    "S": (0.54, [smooth([(0.52, 0.88), (0.32, 1.0), (0.1, 0.9), (0.08, 0.68), (0.28, 0.53), (0.48, 0.36), (0.46, 0.1), (0.24, 0), (0, 0.13)], 6)]),
    "T": (0.62, [[(0, 0.98), (0.62, 1.0)], [(0.32, 0.99), (0.28, 0)]]),
    "U": (0.64, [smooth([(0, 1.0), (0.02, 0.4), (0.14, 0.05), (0.38, 0), (0.58, 0.2), (0.62, 0.6), (0.64, 1.0)], 6)]),
    "X": (0.62, [[(0.03, 1.0), (0.62, 0)], [(0.6, 1.0), (0, 0)]]),
    "Y": (0.62, [[(0, 1.0), (0.32, 0.5)], [(0.62, 1.02), (0.32, 0.5), (0.28, 0)]]),
    "Z": (0.6, [[(0.04, 0.98), (0.58, 1.0), (0, 0.01), (0.6, 0.03)]]),
    ",": (0.12, [[(0.1, 0.1), (0.02, -0.16)]]), "!": (0.1, [[(0.08, 1.0), (0.05, 0.28)], [(0.04, 0.03), (0.045, 0.02)]]), " ": (0.34, []),
}
MARKER["À"] = (0.68, [*MARKER["A"][1], [(0.2, 1.36), (0.38, 1.14)]])


def written(pen, x, y, text, high, shade, thick, wide=None, slant=0.0, seed=0, gap=0.24):
    """A line of MARKER capitals centred on (x, y), each a little higher, wider and more upright than the next; `wide`: its whole length."""
    rng = np.random.default_rng(seed)
    long = sum(MARKER[c][0] + gap for c in text) - gap
    stretch = wide / (long * high) if wide else 1.0
    at = x - long * high * stretch / 2
    for c in text:
        w, strokes = MARKER[c]
        lift, tall, lean = rng.normal(0, 0.03), 1 + rng.normal(0, 0.04), slant + rng.normal(0, 0.025)
        for stroke in strokes:
            pen.line([(at + (px + lean * py) * high * stretch, y + high / 2 - (py * tall + lift) * high) for px, py in stroke], shade, thick)
        at += (w + gap) * high * stretch


def cartoon(pen, points, shade, ink="#2f3133", thick=0.0045, closed=True):
    """Painted shape under a brush outline that runs through all the points."""
    turn = [*points[-2:], *points, *points[:2]] if closed else points
    curve = smooth(turn, 12)
    if closed:
        curve = curve[24:-12]
        pen.shape(curve, shade)
        curve = [*curve, curve[0]]
    if thick:
        pen.line(curve, ink, thick)


def pupils(pen, dx, dy, size=1.0, tints=("#f1efe6", "#7fbf95", "#bf3a34", "#e8b549", "#f0d9c0", "#e7b856"), ink="#2f3133"):
    """Two pupils who run to school over the yellow bands of a crossing, as painted on the boards of the village (MRh4PN, UvUQ2P)."""
    at = lambda points: [(dx + x * size, dy + y * size) for x, y in points]
    draw = lambda points, shade, thick=0.0045, closed=True: cartoon(pen, at(points), shade, ink, thick * size, closed)
    white, green, red, straw, skin, bands = tints
    for x in (0.115, 0.205, 0.31, 0.405, 0.5, 0.585):
        pen.shape(at([(x + 0.035, 0.475), (x + 0.075, 0.475), (x + 0.04, 0.6), (x, 0.6)]), bands)
    # Boy: far leg flung back, near leg on the ground, satchel on his back, one arm ahead, the other bent.
    draw([(0.268, 0.44), (0.3, 0.47), (0.325, 0.455), (0.335, 0.43), (0.352, 0.445), (0.34, 0.485), (0.3, 0.505), (0.255, 0.475)], skin)
    draw([(0.32, 0.4), (0.352, 0.405), (0.365, 0.46), (0.345, 0.475), (0.332, 0.45)], red)
    draw([(0.232, 0.485), (0.266, 0.48), (0.275, 0.535), (0.292, 0.575), (0.265, 0.585), (0.245, 0.545)], skin)
    draw([(0.225, 0.6), (0.225, 0.575), (0.262, 0.565), (0.296, 0.572), (0.3, 0.6)], red)
    draw([(0.262, 0.272), (0.295, 0.285), (0.316, 0.33), (0.312, 0.385), (0.28, 0.395), (0.262, 0.35)], green)
    draw([(0.226, 0.27), (0.262, 0.265), (0.285, 0.31), (0.287, 0.39), (0.235, 0.395), (0.228, 0.34), (0.208, 0.305)], white)
    draw([(0.232, 0.385), (0.29, 0.385), (0.315, 0.44), (0.3, 0.49), (0.27, 0.47), (0.262, 0.495), (0.226, 0.49), (0.222, 0.43)], green)
    draw([(0.226, 0.285), (0.18, 0.31), (0.135, 0.28), (0.113, 0.248), (0.125, 0.238), (0.153, 0.262), (0.185, 0.283), (0.222, 0.262)], white)
    draw([(0.113, 0.25), (0.095, 0.246), (0.098, 0.228), (0.108, 0.206), (0.117, 0.21), (0.117, 0.226), (0.135, 0.222), (0.134, 0.242)], skin)
    draw([(0.262, 0.31), (0.242, 0.35), (0.195, 0.382), (0.172, 0.386), (0.17, 0.372), (0.198, 0.353), (0.226, 0.315)], white)
    draw([(0.176, 0.388), (0.158, 0.408), (0.142, 0.402), (0.14, 0.382), (0.152, 0.368), (0.17, 0.37)], skin)
    draw([(0.152, 0.23), (0.158, 0.203), (0.19, 0.19), (0.22, 0.205), (0.225, 0.24), (0.21, 0.266), (0.183, 0.268), (0.16, 0.256)], skin)
    draw([(0.198, 0.214), (0.226, 0.208), (0.232, 0.24), (0.216, 0.258), (0.204, 0.236)], straw, 0.0035)
    draw([(0.148, 0.208), (0.156, 0.166), (0.192, 0.148), (0.224, 0.166), (0.232, 0.212), (0.19, 0.196)], red)
    draw([(0.15, 0.206), (0.128, 0.21), (0.136, 0.218), (0.164, 0.206)], red, 0.0035)
    pen.disc(*at([(0.171, 0.226)])[0], 0.0042 * size, ink)
    draw([(0.162, 0.247), (0.172, 0.252), (0.182, 0.246)], None, 0.0032, False)
    # Girl: straw hat tied with a scarf, green dress blown back, satchel over the shoulder.
    draw([(0.52, 0.43), (0.565, 0.425), (0.602, 0.432), (0.605, 0.452), (0.56, 0.462), (0.512, 0.465)], skin)
    draw([(0.596, 0.418), (0.622, 0.405), (0.632, 0.42), (0.622, 0.47), (0.602, 0.468)], green)
    draw([(0.445, 0.485), (0.478, 0.49), (0.452, 0.535), (0.432, 0.572), (0.41, 0.562), (0.428, 0.52)], skin)
    draw([(0.378, 0.548), (0.398, 0.556), (0.43, 0.562), (0.436, 0.583), (0.41, 0.602), (0.384, 0.578)], green)
    draw([(0.47, 0.29), (0.52, 0.285), (0.556, 0.32), (0.552, 0.365), (0.505, 0.37), (0.478, 0.335)], straw)
    draw([(0.428, 0.278), (0.47, 0.276), (0.492, 0.32), (0.512, 0.375), (0.565, 0.448), (0.51, 0.462), (0.48, 0.492), (0.432, 0.494), (0.442, 0.42), (0.446, 0.36), (0.42, 0.312)], green)
    draw([(0.455, 0.29), (0.49, 0.335), (0.516, 0.352)], None, 0.004, False)
    draw([(0.446, 0.302), (0.4, 0.33), (0.35, 0.322), (0.318, 0.336), (0.314, 0.322), (0.35, 0.304), (0.396, 0.31), (0.43, 0.284)], green)
    draw([(0.318, 0.338), (0.3, 0.346), (0.288, 0.334), (0.298, 0.32), (0.314, 0.32)], skin)
    draw([(0.375, 0.236), (0.386, 0.206), (0.42, 0.196), (0.448, 0.216), (0.446, 0.258), (0.42, 0.276), (0.392, 0.27), (0.378, 0.254)], skin)
    draw([(0.36, 0.212), (0.36, 0.182), (0.4, 0.196), (0.442, 0.24), (0.468, 0.262), (0.5, 0.262), (0.492, 0.232), (0.46, 0.178), (0.45, 0.142), (0.424, 0.144), (0.406, 0.172), (0.382, 0.17), (0.352, 0.184), (0.344, 0.204)], straw)
    draw([(0.484, 0.235), (0.496, 0.196), (0.486, 0.17), (0.51, 0.174), (0.53, 0.21), (0.518, 0.25)], straw)
    draw([(0.4, 0.272), (0.44, 0.27), (0.452, 0.286), (0.42, 0.298), (0.396, 0.292)], red, 0.0035)
    pen.disc(*at([(0.396, 0.228)])[0], 0.0042 * size, ink)
    draw([(0.386, 0.25), (0.397, 0.257), (0.408, 0.25)], None, 0.0032, False)


@board("driveSlowly", 0.64, 0.7, 480)
def _(pen):
    """Hand-painted board of the bus stop: two children running."""
    pen.fill("#c2c3bd")
    pen.box(0, 0, 0.64, 0.7, None, 0, "#b03440", 0.017)
    written(pen, 0.31, 0.088, "SOYEZ SYMPAS,", 0.072, "#33363a", 0.0072, wide=0.52, slant=0.2, seed=3)
    written(pen, 0.31, 0.622, "ROULEZ AU PAS !", 0.066, "#33363a", 0.0072, wide=0.52, slant=0.24, seed=5)
    pupils(pen, 0.0, 0.025, 0.86)


@board("children", 0.7, 0.62, 420)
def _(pen):
    """Two children in the red triangle."""
    def triangle(inset, shade):
        middle, low, half = 0.35, 0.605 - inset * 0.55, 0.335 - inset
        top = low - half * math.sqrt(3)
        corners, r = [(middle - half, low), (middle + half, low), (middle, top)], max(0.004, 0.03 - inset * 0.3)
        centre = (middle, low - half / math.sqrt(3))
        points = [tuple(c + (g - c) * r * 2 / math.dist(corner, centre) for c, g in zip(corner, centre)) for corner in corners]
        pen.shape(points, shade)
        pen.line([*points, points[0]], shade, r * 2)
        for q in points:
            pen.disc(*q, r, shade)
    triangle(0.0, "#dcdcd8")
    triangle(0.012, "#c0242b")
    triangle(0.085, "#efeee9")
    # Two children who cross, hand in hand: the boy in a stride ahead of the girl, both in full silhouette.
    ink = "#1d1d20"
    def limb(points, widths):
        for (a, b), (w0, w1) in zip(zip(points, points[1:]), zip(widths, widths[1:])):
            ux, uy = (b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)
            pen.shape([(a[0] - uy * w0, a[1] + ux * w0), (b[0] - uy * w1, b[1] + ux * w1), (b[0] + uy * w1, b[1] - ux * w1), (a[0] + uy * w0, a[1] - ux * w0)], ink)
        for q, w in zip(points, widths):
            pen.disc(*q, w, ink)
    pen.disc(0.304, 0.303, 0.0262, ink)
    pen.shape(smooth([(0.283, 0.336), (0.304, 0.33), (0.326, 0.338), (0.336, 0.37), (0.333, 0.432), (0.304, 0.44), (0.277, 0.432), (0.278, 0.38), (0.283, 0.336)], 12), ink)
    limb([(0.289, 0.346), (0.253, 0.386), (0.212, 0.402)], [0.0125, 0.0105, 0.0085])
    limb([(0.321, 0.346), (0.35, 0.374), (0.367, 0.41)], [0.0125, 0.0105, 0.0085])
    limb([(0.292, 0.428), (0.272, 0.476), (0.262, 0.524)], [0.0165, 0.0135, 0.0098])
    limb([(0.264, 0.528), (0.243, 0.53)], [0.0082, 0.0068])
    limb([(0.317, 0.428), (0.348, 0.47), (0.378, 0.505)], [0.0165, 0.0135, 0.0098])
    limb([(0.378, 0.506), (0.368, 0.524)], [0.0085, 0.0068])
    pen.disc(0.437, 0.366, 0.0205, ink)
    limb([(0.452, 0.358), (0.463, 0.366), (0.462, 0.382)], [0.0075, 0.007, 0.004])
    pen.shape(smooth([(0.421, 0.393), (0.437, 0.388), (0.454, 0.394), (0.459, 0.42), (0.474, 0.47), (0.437, 0.477), (0.401, 0.47), (0.416, 0.42), (0.421, 0.393)], 12), ink)
    limb([(0.425, 0.4), (0.397, 0.417), (0.369, 0.411)], [0.0098, 0.0082, 0.007])
    limb([(0.45, 0.4), (0.478, 0.424), (0.485, 0.452)], [0.0098, 0.0082, 0.0068])
    limb([(0.425, 0.468), (0.412, 0.5), (0.409, 0.528)], [0.0115, 0.0098, 0.0078])
    limb([(0.409, 0.53), (0.393, 0.531)], [0.0068, 0.0056])
    limb([(0.45, 0.468), (0.474, 0.492), (0.5, 0.503)], [0.0115, 0.0098, 0.0078])
    limb([(0.501, 0.504), (0.496, 0.519)], [0.0068, 0.0056])


@board("fourStops", 0.55, 0.2, 480)
def _(pen):
    pen.box(0, 0, 0.55, 0.2, "#efeee9", 0.014)
    pen.box(0.007, 0.007, 0.536, 0.186, None, 0.01, "#1d1d20", 0.005)
    pen.text(0.275, 0.1, "4 ARRÊTS", "road", 0.115, "#1d1d20", fit=0.46)


# ------------------------------------------------------------------------------------------------ Information boards
GREEN, DEEP, GOLD, GREY = "#8fba33", "#7fa82c", "#b3a05e", "#55584f"


def heading(pen, wide):
    """Green band of both large boards with the name of the village and its crests."""
    pen.fill("#f3f2ea")
    pen.box(0, 0, wide, 0.36, GREEN)
    pen.shape([(0.07, 0.1), (0.1, 0.065), (0.27, 0.065), (0.27, 0.1)], "#cfd6a8")
    pen.text(0.285, 0.105, "FEISSONS", "poster", 0.135, "#ffffff", "left", 0.006)
    pen.text(0.345, 0.215, "SUR", "poster", 0.075, "#ffffff", "left", 0.004)
    pen.box(0.345, 0.255, 0.088, 0.008, "#ffffff")
    x = 0.455 + pen.text(0.455, 0.23, "SALINS", "poster", 0.135, "#ffffff", "left", 0.006)
    pen.box(x + 0.02, 0.232, 0.26, 0.044, "#f3f2ea")


@board("infoVillage", 1.93, 1.24, 860)
def _(pen):
    heading(pen, 1.93)
    ridge = [(0.13, 0.44), (0.24, 0.32), (0.28, 0.35), (0.33, 0.33), (0.4, 0.35), (0.47, 0.32), (0.52, 0.36), (0.58, 0.33), (0.73, 0.36), (0.81, 0.44)]
    pen.box(0, 0.36, 1.93, 0.08, GREEN)
    pen.shape(ridge, "#f3f2ea")
    pen.box(0.9, 0.44, 1.03, 0.8, "#f3f2ea")
    pen.picture(view("panorama"), 1.03, 0, 0.9, 0.44, (0.02, 0.05, 1, 0.75), [(1.03, 0.29), (1.27, 0), (1.93, 0), (1.93, 0.44), (1.1, 0.44), (1.03, 0.38)])
    pen.text(1.42, 0.27, "LE GRAND AIR !", "posterbold", 0.085, "#ffffff", track=0.003)
    pen.shape([(0.85, 0.44), (1.02, 0.29), (1.17, 0.44), (1.02, 0.59)], GREEN)
    pen.box(0.86, 0.436, 0.045, 0.008, "#ffffff")
    pen.text(1.015, 0.44, "NATURE", "posterbold", 0.06, "#ffffff", track=0.002)
    # Heritage.
    pen.box(0.2, 0.434, 0.09, 0.008, GOLD)
    pen.text(0.31, 0.438, "PATRIMOINE", "posterbold", 0.066, GOLD, "left", 0.002)
    column = [("eglise", (0.42, 0.18, 0.92, 0.78), "ÉGLISE SAINT-MAURICE", "Son clocher à bulbe se voit de tout le versant. Elle se dresse à l'entrée du village, face aux alpages."),
              ("chapelle", (0.3, 0.3, 0.72, 0.8), "CHAPELLE SAINT-JOSEPH", "Au-dessus des dernières maisons, elle garde son toit de bois et sa façade rose tournée vers la vallée."),
              ("hameau", (0.05, 0.42, 0.6, 0.98), "LE VILLAGE ET LE VILLARD", "Granges de mélèze, balcons sculptés, bassins de pierre et four commun racontent la vie de la montagne.")]
    for k, (picture, frame, title, words) in enumerate(column):
        y = 0.5 + k * 0.245
        pen.picture(view(picture), 0.012, y, 0.27, 0.225, frame)
        pen.box(0.262, y + 0.03, 0.045, 0.006, GOLD)
        pen.text(0.31, y + 0.034, title, "posterbold", 0.045, GOLD, "left", 0.001)
        pen.paragraph(0.31, y + 0.076, 0.47 if k < 2 else 0.4, words, "medium", 0.0205, GREY)
    # Nature.
    for y, picture, frame, title, words in ((0.5, "croix", (0.3, 0.38, 0.7, 0.9), "LA CROIX DE FEISSONS", "Un belvédère au bord de la falaise : la vallée des Doron, Moûtiers et les sommets de la Vanoise."),
                                            (0.745, "vallee", (0.1, 0.18, 0.9, 0.85), "FORÊTS ET PRAIRIES", "Épicéas et mélèzes couvrent le versant ; les prés de fauche fleurissent dès la fonte des neiges.")):
        pen.picture(view(picture), 1.03, y, 0.27, 0.225, frame)
        pen.box(1.28, y + 0.03, 0.045, 0.006, GOLD)
        pen.text(1.33, y + 0.034, title, "posterbold", 0.045, GOLD, "left", 0.001)
        pen.paragraph(1.33, y + 0.076, 0.56, words, "medium", 0.0205, GREY)
    pen.shape([(0.74, 1.24), (1.0, 0.8), (1.24, 0.99), (1.24, 1.24)], GREEN)
    pen.text(1.03, 0.925, "LA PIERRE", "posterbold", 0.056, "#ffffff", track=0.002)
    pen.text(1.03, 0.98, "À CUPULES", "posterbold", 0.056, "#ffffff", track=0.002)
    for k, words in enumerate(("Un rocher creusé de coupes", "par la main de l'homme, dans", "une clairière de la forêt.")):
        pen.text(1.22, 1.065 + k * 0.034, words, "medium", 0.0205, "#ffffff", "right")
    pen.picture(view("cupules"), 1.25, 0.99, 0.68, 0.25, (0.2, 0.3, 0.85, 0.72))


def relief(box, size):
    """Shaded relief of `box` (x0, z0, x1, z1, metres of the scene) from the terrain grids, and the way to place a point on it."""
    sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools/review")]
    here = os.getcwd()
    os.chdir(ROOT / "tools/review")
    from common import geography, ground
    x0, z0, x1, z1 = box
    w, h = size[0] // 6, size[1] // 6
    level = np.array([[ground(x, z) for x in np.linspace(x0, x1, w)] for z in np.linspace(z0, z1, h)])
    roads = geography()["roads"]
    os.chdir(here)
    level = gaussian_filter(level, 1.4)
    dz, dx = np.gradient(level, (z1 - z0) / h, (x1 - x0) / w)
    n = np.sqrt(dx * dx + dz * dz + 1)
    light = np.clip((0.55 * dx + 0.45 * dz + 0.72) / n, 0, 1.2)
    lines = np.abs((level / 25) % 1 - 0.5) > 0.5 - 0.035 * np.maximum(1, n * 1.2)
    shade = Image.fromarray((np.clip(0.62 + 0.42 * light, 0, 1.1) * 220 - lines * 12).clip(0, 255).astype(np.uint8))
    return shade.resize(size, Image.BICUBIC), roads


def trail_map(pen, x, y, w, h, box, tint, routes):
    """Map of the paths round the village: relief, ways of the IGN, and the marked loops."""
    size = (round(w * pen.scale), round(h * pen.scale))
    shade, roads = relief(box, size)
    grey = np.asarray(shade, np.float32)[..., None] / 205
    base = np.array(Image.new("RGB", (1, 1), tint).getpixel((0, 0)), np.float32)
    pen.image.paste(Image.fromarray((base * grey).clip(0, 255).astype(np.uint8)), (round(x * pen.scale), round(y * pen.scale)))
    pen.draw = ImageDraw.Draw(pen.image)
    x0, z0, x1, z1 = box
    at = lambda px, pz: (x + (px - x0) / (x1 - x0) * w, y + (pz - z0) / (z1 - z0) * h)
    inside = lambda p: x < p[0] < x + w and y < p[1] < y + h
    for _kind, wide, points, _name in roads:
        run = []
        for p in [*points, None]:
            q = p and at(p[0], p[1])
            if q and inside(q):
                run.append(q)
                continue
            if len(run) > 1:
                pen.line(run, "#f6f4e6" if wide > 2 else "#e6e8c8", 0.0055 if wide > 3 else 0.0034)
            run = []
    for shade_, stops in routes:
        for path in stops:
            points = [at(*p) for p in path]
            pen.line(points, shade_, 0.0085)
    return at


def way(places):
    """Shortest way along the drawn roads and tracks through `places`."""
    import heapq
    sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools/review")]
    from common import geography
    links, key = {}, lambda p: (round(p[0] / 6), round(p[1] / 6))
    spot = {}
    for _k, wide, points, _n in geography()["roads"]:
        for p, q in zip(points, points[1:]):
            a, b, d = key(p), key(q), math.dist(p[:2], q[:2])
            spot.setdefault(a, p[:2]), spot.setdefault(b, q[:2])
            links.setdefault(a, []).append((b, d)), links.setdefault(b, []).append((a, d))
    near = lambda p: min(spot, key=lambda k: math.dist(spot[k], p))
    whole = []
    for start, goal in zip(places, places[1:]):
        a, b = near(start), near(goal)
        best, queue, before = {a: 0}, [(0, a)], {}
        while queue:
            d, k = heapq.heappop(queue)
            if k == b:
                break
            for n, step in links[k]:
                if d + step < best.get(n, 1e9):
                    best[n], before[n] = d + step, k
                    heapq.heappush(queue, (d + step, n))
        path = [b]
        while path[-1] != a and path[-1] in before:
            path.append(before[path[-1]])
        whole.append([spot[k] for k in reversed(path)])
    return whole


VILLAGE, CROSS, CUPULES, CHAPEL, VILLARD = (0, 0), (-487, -680), (-1254, -365), (-43, -522), (-44, 262)
LOOPS = [("BOUCLE DE LA PIERRE À CUPULES", "#c2417c", (VILLAGE, CUPULES)), ("BOUCLE DE LA CROIX DE FEISSONS", "#40356f", (VILLAGE, CHAPEL, CROSS)),
         ("PRÉ BENOÎT", "#5b3f8c", None), ("COL DU PARCHET", "#3b4a7d", None), ("LE VILLARD", "#c0392f", (VILLAGE, VILLARD))]


def ways():
    return [(shade, way(places)) for _t, shade, places in LOOPS if places]


def flag(pen, at, place, name, below=False):
    x, y = at(*place)
    pen.disc(x, y, 0.0125, "#ffffff")
    pen.disc(x, y, 0.0085, "#c0392f")
    pen.text(x, y + (0.034 if below else -0.034), name, "bold", 0.0225, "#2f3a1d")


@board("infoTrails", 1.58, 1.24, 860)
def _(pen):
    heading(pen, 1.58)
    pen.picture(view("vallee"), 0.93, 0, 0.65, 0.36, (0, 0.05, 1, 0.8), [(0.93, 0.36), (1.2, 0), (1.58, 0), (1.58, 0.36)])
    at = trail_map(pen, 0.47, 0.36, 1.11, 0.88, (-1650, -1130, 760, 780), "#a7c95a", ways())
    for place, name, below in ((CROSS, "Croix de Feissons", False), (CUPULES, "Pierre à cupules", True), (CHAPEL, "Chapelle St-Joseph", False), (VILLARD, "Le Villard", True)):
        flag(pen, at, place, name, below)
    x, y = at(*VILLAGE)
    pen.box(x - 0.17, y - 0.022, 0.34, 0.044, "#ffffff", 0.006)
    pen.text(x, y, "Feissons-sur-Salins", "bold", 0.028, "#a02a2a")
    pen.box(0, 0.36, 0.47, 0.88, "#edeef2")
    notes = ("À travers la forêt, jusqu'au rocher gravé de sa clairière.", "Montée régulière vers le belvédère et sa table.", "Variante par les prés d'altitude.", "Variante pour bons marcheurs.", "Descente facile au hameau et à sa chapelle.")
    for k, ((title, shade, _p), words) in enumerate(zip(LOOPS, notes)):
        y = 0.4 + k * 0.166
        pen.box(0.012, y - 0.016, 0.075, 0.032, shade, 0.004)
        pen.text(0.0495, y, str(k + 1), "bold", 0.026, "#ffffff")
        pen.text(0.1, y, title, "posterbold", 0.045, shade, "left", 0.001, fit=0.35)
        pen.paragraph(0.1, y + 0.045, 0.35, words, "medium", 0.0205, "#44474f")


@board("trailsJovet", 1.55, 1.05, 760)
def _(pen):
    pen.fill("#d8d5cb")
    pen.text(0.06, 0.07, "LES SENTIERS DU JOVET", "italic", 0.068, "#4b4b49", "left", 0.004)
    pen.text(0.06, 0.135, "Feissons-sur-Salins, Montagny, Notre-Dame-du-Pré et Saint-Marcel", "medium", 0.0245, "#55554f", "left")
    at = trail_map(pen, 0.045, 0.175, 1.46, 0.83, (-2050, -1230, 1050, 530), "#e2e4c4", ways())
    for place, name, below in ((CROSS, "Croix de Feissons", False), (CUPULES, "Pierre à cupules", True), (CHAPEL, "Chapelle St-Joseph", False), (VILLARD, "Le Villard", True)):
        flag(pen, at, place, name, below)
    x, y = at(*VILLAGE)
    pen.box(x - 0.17, y - 0.022, 0.34, 0.044, "#f8f7f0", 0.006)
    pen.text(x, y, "Feissons-sur-Salins", "bold", 0.028, "#a02a2a")


@board("salleParoissiale", 0.96, 0.24, 620)
def _(pen):
    """Slab of wood, bark left on both edges, the letters burnt in with an iron (hBUe91)."""
    pen.grain("#8a6a5a", 3, 0.2)
    rng = np.random.default_rng(12)
    for edge, side in ((0.0, 1), (0.24, -1)):
        for shade, deep in (("#a98d74", 0.03), ("#5b3a2a", 0.021), ("#3a251b", 0.009)):
            line = [(0.96 * k / 40, edge + side * deep * (0.65 + 0.7 * rng.random())) for k in range(41)]
            pen.shape([(0, edge), *line, (0.96, edge)], shade)
    written(pen, 0.5, 0.12, "SALLE PAROiSSiALE", 0.062, "#2a1710", 0.0085, wide=0.66, seed=8)


# ------------------------------------------------------------------------------------- Street names, numbers, arrows
def street(name, first, second):
    @board(name, 0.44, 0.25, 760)
    def _(pen):
        pen.box(0, 0, 0.44, 0.25, "#6b3d2a", 0.016)
        pen.text(0.22, 0.07, first, "medium", 0.05, "#efe9df")
        pen.text(0.22, 0.137, second, "medium", 0.061, "#efe9df", fit=0.39)
        pen.line([(0.03, 0.193), (0.12, 0.187), (0.22, 0.185), (0.32, 0.187), (0.41, 0.193)], "#b9473a", 0.0035)
        pen.text(0.22, 0.217, "Feissons-sur-Salins", "medium", 0.02, "#d9cfc2")


street("rueAncienFour", "Rue de", "l'Ancien Four")
street("rueCarroz", "Rue du", "Carroz")
street("rueCondamines", "Rue des", "Condamines")
street("monteeCossaire", "Montée du", "Cossaire")
street("monteeSalette", "Montée de", "la Salette")
street("ruePrairie", "Rue", "Prairie de la Ville")
street("cheminPlans", "Chemin des", "Plans")
street("rueVillard", "Rue du", "Villard")
street("ruelleChapelle", "Ruelle de la", "Chapelle")
street("monteiller", "Chemin du", "Monteiller")
street("piedRoche", "Chemin du", "Pied de la Roche")
@board("pensezAEux", 0.62, 0.66, 620)
def _(pen):
    """The same pupils on the board of the bread oven, faded by the sun: the green holds longest (7DNfy9)."""
    pen.fill("#eceae4")
    written(pen, 0.31, 0.1, "PENSEZ A EUX,", 0.068, "#4a4644", 0.0052, wide=0.51, slant=0.2, seed=11, gap=0.34)
    written(pen, 0.31, 0.578, "FREiNEZ UN PEU !", 0.064, "#4a4644", 0.0052, wide=0.53, slant=0.2, seed=13, gap=0.34)
    pupils(pen, 0.035, 0.035, 0.76, ("#f0eee9", "#a6cdb4", "#d7a69c", "#e6d3a4", "#ecdfd2", "#e9ddc2"), "#77797a")
    for x in (0.03, 0.31, 0.59):
        pen.disc(x, 0.012, 0.004, "#7b7672")


@board("villardPlate", 0.26, 0.26, 700)
def _(pen):
    """Round enamelled plate on the door of the wood shed: green firs over two lines nearly gone (VDHGHQ, WP0wsJ)."""
    pen.disc(0.13, 0.13, 0.13, "#d6d5cf")
    pen.disc(0.13, 0.13, 0.1265, "#e9e8e3")
    for x, high in ((0.103, 0.042), (0.128, 0.056), (0.154, 0.046)):
        for k in range(3):
            y, half = 0.088 - high * (0.24 * k), 0.013 - 0.003 * k
            pen.shape([(x - half, y), (x + half, y), (x, y - high * 0.52)], "#93b49a")
    pen.text(0.13, 0.133, "Le Villard", "bold", 0.027, "#9cb8a2")
    pen.line(smooth([(0.075, 0.172), (0.1, 0.166), (0.13, 0.174), (0.16, 0.167), (0.187, 0.172)], 6), "#adc3b0", 0.004)
    pen.line(smooth([(0.095, 0.189), (0.125, 0.184), (0.165, 0.189)], 6), "#b9cbbb", 0.003)
    for y in (0.0125, 0.2475):
        pen.disc(0.13, y, 0.0032, "#6f6a66")


def tour_plate(pen, side):
    """Red plate of the waymarked tour: white arrow between two knots of filigree, under a white line of text (ESHjD5, WP0wsJ)."""
    pen.fill("#a3262b")
    pen.box(0.045, 0.012, 0.11, 0.01, "#ecd9d6")
    turn = lambda points: [(0.1 + side * (x - 0.1), y) for x, y in points]
    for s in (-1, 1):
        y = lambda d: 0.12 + s * d
        pen.line([(0.1, y(0.02)), (0.1, y(0.086))], "#ecd9d6", 0.003)
        for x, d, r in ((0.083, 0.047, 0.0125), (0.117, 0.047, 0.0125), (0.1, 0.067, 0.0085)):
            pen.disc(x, y(d), r, "#ecd9d6")
            pen.disc(x, y(d), r - 0.0032, "#a3262b")
        pen.disc(0.1, y(0.084), 0.0055, "#ecd9d6")
    pen.shape(turn([(0.158, 0.12), (0.096, 0.103), (0.043, 0.079), (0.066, 0.12), (0.043, 0.165), (0.096, 0.137)]), "#f4f3f0")


@board("tourLeft", 0.2, 0.22, 760)
def _(pen):
    tour_plate(pen, -1)


@board("tourRight", 0.2, 0.22, 760)
def _(pen):
    tour_plate(pen, 1)


@board("footpath", 0.4, 0.2, 640)
def _(pen):
    """White plate of the footpaths of the village over its green rule, an arrow before the words."""
    pen.fill("#e9eae4")
    pen.box(0, 0.184, 0.4, 0.016, "#3f7a4e")
    pen.shape([(0.022, 0.095), (0.062, 0.066), (0.062, 0.085), (0.098, 0.085), (0.098, 0.105), (0.062, 0.105), (0.062, 0.124)], "#3f7a4e")
    pen.text(0.118, 0.07, "Sentier", "semi", 0.05, "#2c3a31", align="left")
    pen.text(0.118, 0.13, "du village", "medium", 0.04, "#2c3a31", align="left")


@board("ovenNotices", 1.9, 0.98, 300)
def _(pen):
    """Cork board of the bread oven behind its glass, a few notices pinned on it."""
    pen.fill("#8d7a66")
    def sheet(x, y, w, h, tint, title, ink="#34363a", lines=True):
        pen.box(x, y, w, h, tint)
        pen.text(x + w / 2, y + h * 0.14, title, "arialbold", 0.036, ink, fit=w * 0.84)
        for k in range(int(h * 0.6 / 0.03) if lines else 0):
            pen.box(x + w * 0.1, y + h * 0.3 + k * 0.03, w * (0.8 if k % 4 != 3 else 0.45), 0.009, "#9b9da0")
    sheet(0.12, 0.3, 0.21, 0.3, "#dfe0dd", "MAIRIE")
    sheet(0.4, 0.16, 0.13, 0.18, "#6a4630", "FOUR", ink="#e3d3bd", lines=False)
    sheet(0.62, 0.1, 0.15, 0.2, "#c9c08f", "PAIN")
    pen.box(0.55, 0.42, 0.28, 0.4, "#cfd6da")
    pen.text(0.69, 0.5, "Concours", "georgiaitalic", 0.06, "#b3275c", fit=0.24)
    pen.text(0.69, 0.58, "de pétanque", "georgiaitalic", 0.06, "#b3275c", fit=0.24)
    pen.box(0.6, 0.67, 0.18, 0.03, "#5c6165")
    pen.box(0.6, 0.73, 0.12, 0.02, "#5c6165")
    pen.box(1.05, 0.66, 0.25, 0.19, "#3f6d9a")
    pen.shape([(1.05, 0.85), (1.05, 0.77), (1.13, 0.72), (1.2, 0.78), (1.3, 0.73), (1.3, 0.85)], "#5e7d46")
    # Right pane: only the road and the trees mirrored in the glass.
    pen.box(1.39, 0, 0.51, 0.98, "#3a4038")


@board("eauPotable", 0.44, 0.24, 640)
def _(pen):
    """Board of the drinking fountains: letters routed with a stencil in a red-brown plank."""
    pen.grain("#5a2c22", 41, 0.2)
    for y, words in ((0.072, "EAU"), (0.166, "POTABLE")):
        pen.text(0.22, y, words, "stencil", 0.088, "#d8cfc2", track=0.012, fit=0.39)


@board("number71", 0.22, 0.13, 700)
def _(pen):
    """Number of the Maison du Villard, white on the red-brown door of its letter box."""
    number(pen, "71", "#643624")


@board("tcheTonin", 1.1, 0.2, 640)
def _(pen):
    """Name of the house cut in a plank over the porch."""
    pen.grain("#8d6a48", 29, 0.18)
    pen.text(0.55, 0.142, "TCHE TONIN", "stencil", 0.125, "#3a261a", track=0.02, fit=0.96)


for digits in ("2", "16", "24", "28", "34", "79", "146", "299", "470", "493"):
    board(f"number{digits}", 0.18, 0.14, 560)(lambda pen, digits=digits: number(pen, digits))


def arrow_board(pen, lines, size, tint="#5d3526"):
    """Brown arrow to the left with its lines."""
    w, h = pen.wide, pen.high
    pen.shape([(0, h / 2), (h * 0.3, 0), (w, 0), (w, h), (h * 0.3, h)], tint)
    for k, words in enumerate(lines):
        pen.text(h * 0.3 + (w - h * 0.3) / 2, h * (k + 0.5) / len(lines) + h * 0.03 * (1 - 2 * k / max(1, len(lines) - 1)) * (len(lines) > 1), words, "arialbold", size, "#e9e2d4", fit=w - h * 0.42)


@board("arrowHamlets", 0.62, 0.36, 640)
def _(pen):
    arrow_board(pen, ("CROIX DE FEISSONS", "PRÉ BENOÎT", "GRAND PRÉ", "MONTJOVET"), 0.05)


@board("arrowHall", 1.24, 0.19, 560)
def _(pen):
    pen.shape([(0, 0), (1.175, 0), (1.24, 0.095), (1.175, 0.19), (0, 0.19)], "#5d3526")
    pen.text(0.59, 0.095, "SALLE POLYVALENTE – ÉGLISE", "arialbold", 0.082, "#e9e2d4", fit=1.1)


@board("boardHamlets", 0.74, 0.38, 640)
def _(pen):
    """Arrow to the right, the mark of a car park beside the names."""
    pen.shape([(0, 0), (0.655, 0), (0.74, 0.19), (0.655, 0.38), (0, 0.38)], "#6b3d2a")
    for k, words in enumerate(("CROIX DE FEISSONS", "PRÉ BENOÎT", "GRAND PRÉ", "MONTJOVET")):
        pen.text(0.022, 0.055 + k * 0.09, words, "arialbold", 0.062, "#e9e2d4", "left")
    pen.box(0.53, 0.125, 0.12, 0.125, "#e9e2d4", 0.01)
    pen.shape([(0.548, 0.212), (0.548, 0.187), (0.56, 0.182), (0.569, 0.162), (0.608, 0.162), (0.62, 0.182), (0.633, 0.187), (0.633, 0.212)], "#33302d")
    for x in (0.565, 0.616):
        pen.disc(x, 0.213, 0.0105, "#33302d")


@board("chevronRight", 0.24, 0.24, 420)
def _(pen):
    pen.fill("#96141b")
    pen.shape([(0.2, 0.12), (0.055, 0.054), (0.098, 0.12), (0.055, 0.186)], "#f0ede6")


@board("yodineArrow", 0.78, 0.19, 640)
def _(pen):
    arrow_board(pen, ("CHALET de la YODINE",), 0.074, "#8d4527")


@board("oneKilometre", 0.26, 0.12, 560)
def _(pen):
    pen.fill("#8d4527")
    pen.text(0.13, 0.06, "1 km", "arialbold", 0.082, "#f0eadf")


@board("noEntryRoad", 0.45, 0.45, 420)
def _(pen):
    pen.disc(0.225, 0.225, 0.224, "#f1f0ec")
    pen.disc(0.225, 0.225, 0.216, "#b3242b")
    pen.box(0.05, 0.188, 0.35, 0.074, "#f4f2ee")


@board("saufDesserte", 0.5, 0.15, 620)
def _(pen):
    pen.box(0, 0, 0.5, 0.15, "#22262b", 0.018)
    pen.box(0.006, 0.006, 0.488, 0.138, "#eceff0", 0.014)
    for y, words in ((0.045, "SAUF DESSERTE"), (0.107, "LOCALE")):
        pen.text(0.25, y, words, "road", 0.05, "#1d2126")


@board("noEntry", 0.14, 0.14, 420)
def _(pen):
    pen.disc(0.07, 0.07, 0.069, "#c0262d")
    pen.box(0.026, 0.057, 0.088, 0.026, "#f4f2ee")


# -------------------------------------------------------------------------------------------------- Town and Villard
@board("garageCommunal", 1.5, 0.92, 340)
def _(pen):
    """Letters painted on the boards of the door, over the disc."""
    pen.text(0.75, 0.1, "GARAGE COMMUNAL", "arial", 0.1, "#e6e0d4", fit=1.1)
    pen.text(0.75, 0.42, "STATIONNEMENT INTERDIT", "arial", 0.09, "#e6e0d4", fit=1.34)
    no_parking(pen, 1.09, 0.7, 0.2)


@board("parkingGites", 0.34, 0.42, 560)
def _(pen):
    pen.grain("#a9663f", 8, 0.1)
    for k, words in enumerate(("PARKING", "RÉSERVÉ", "AUX", "GÎTES")):
        pen.text(0.17, 0.066 + k * 0.096, words, "arialbold", 0.064, "#432314", fit=0.3)


@board("driveGently", 0.76, 0.79, 560)
def _(pen):
    """Hand-painted board at the entrance of 129."""
    pen.fill("#e9e8e4")
    pen.box(0, 0, 0.76, 0.79, None, 0, "#bf4a54", 0.016)
    written(pen, 0.38, 0.105, "ROULEZ GENTIL,", 0.082, "#33363a", 0.0078, wide=0.6, slant=0.22, seed=13)
    pupils(pen, 0.0, 0.03)
    written(pen, 0.38, 0.69, "POUR LES PETITS !", 0.08, "#33363a", 0.0078, wide=0.64, slant=0.22, seed=17)


def leaflet(name, high, tint, lay):
    """Sheet of the notice board of Le Villard, yellowed and wavy after a summer outside (J7e8LR, R4YwA-)."""
    @board(name, 0.21, high, 900)
    def _(pen):
        rng = np.random.default_rng(sum(map(ord, name)))
        pen.fill(tint)
        lay(pen, rng)
        for s in (0.02, 0.19):
            pen.disc(s, 0.012, 0.0045, "#b9bcbd")


def print_lines(pen, rng, x0, x1, y0, y1, shade="#9a9c9e", gap=0.0088, thick=0.0021):
    for y in np.arange(y0, y1, gap):
        if rng.random() < 0.9:
            pen.line([(x0, y), (x0 + (x1 - x0) * (1 if rng.random() < 0.7 else rng.uniform(0.35, 0.8)), y)], shade, thick)


def small_view(pen, x, y, w, h, sky, hill, field):
    pen.box(x, y, w, h, sky)
    pen.shape([(x, y + h * 0.62), (x + w * 0.3, y + h * 0.28), (x + w * 0.55, y + h * 0.5), (x + w * 0.8, y + h * 0.2), (x + w, y + h * 0.45), (x + w, y + h), (x, y + h)], hill)
    pen.box(x, y + h * 0.72, w, h * 0.28, field)


def _letter(pen, rng):
    small_view(pen, 0.014, 0.022, 0.05, 0.05, "#a9b4bd", "#5e6660", "#7b7f63")
    pen.text(0.072, 0.034, "COMMUNE DE", "arialbold", 0.0125, "#55585c", align="left")
    pen.text(0.072, 0.05, "FEISSONS-SUR-SALINS", "arialbold", 0.0125, "#55585c", align="left", fit=0.125)
    pen.text(0.105, 0.108, "AVIS À LA POPULATION", "arialbold", 0.0145, "#3c3f44", fit=0.17)
    print_lines(pen, rng, 0.022, 0.188, 0.135, 0.255)
    print_lines(pen, rng, 0.12, 0.188, 0.275, 0.295)


def _photos(pen, rng):
    pen.box(0.0, 0.0, 0.21, 0.03, "#c9d3da")
    pen.text(0.105, 0.0155, "LES RENDEZ-VOUS DE L'AUTOMNE", "arialbold", 0.012, "#31485e", fit=0.18)
    small_view(pen, 0.075, 0.042, 0.06, 0.048, "#c3b27c", "#4d4a3c", "#3b4136")
    print_lines(pen, rng, 0.022, 0.188, 0.104, 0.158)
    small_view(pen, 0.012, 0.172, 0.055, 0.058, "#8d5a4c", "#4a3a34", "#6e5140")
    small_view(pen, 0.143, 0.165, 0.055, 0.07, "#6f7f91", "#2c3138", "#40464b")
    small_view(pen, 0.075, 0.215, 0.06, 0.05, "#9aa9ae", "#59616a", "#5e6a52")
    pen.box(0.137, 0.25, 0.073, 0.07, "#4f83b8")
    print_lines(pen, rng, 0.145, 0.2, 0.262, 0.312, "#dfe8ef")


def _list(pen, rng):
    pen.text(0.105, 0.05, "LE VILLARD", "arialbold", 0.017, "#4b4e55", fit=0.12)
    pen.text(0.105, 0.073, "Horaires du four et du lavoir", "arialbold", 0.0115, "#5a5d63", fit=0.16)
    print_lines(pen, rng, 0.03, 0.18, 0.1, 0.225, "#a3a5aa", 0.0105)
    for k in range(9):
        pen.disc(0.03 + 0.0185 * k, 0.268 + 0.004 * (k % 2), 0.0075, "#8c7264" if k % 3 else "#6c6a5a")


def _blue(pen, rng):
    pen.shape([(0, 0.2), (0.21, 0.12), (0.21, 0.32), (0, 0.32)], "#2b5fae")
    pen.disc(0.105, 0.036, 0.017, "#dfe7f1")
    pen.text(0.105, 0.072, "INFORMATION", "arialbold", 0.021, "#f0f3f7", fit=0.17)
    print_lines(pen, rng, 0.03, 0.18, 0.1, 0.21, "#c6d4ea", 0.0115, 0.0024)
    print_lines(pen, rng, 0.03, 0.18, 0.245, 0.295, "#b9caea", 0.0115, 0.0024)


leaflet("noticeLetter", 0.32, "#dfdfd9", _letter)
leaflet("noticePhotos", 0.32, "#d6d9d7", _photos)
leaflet("noticeList", 0.32, "#d9dce0", _list)
leaflet("noticeBlue", 0.32, "#3f74bd", _blue)


@board("leVillard", 0.51, 0.12, 560)
def _(pen):
    pen.grain("#8c7a60", 5, 0.14)
    pen.text(0.255, 0.06, "LE VILLARD", "arialbold", 0.074, "#2f261b", track=0.004)


@board("farmCheese", 1.08, 0.68, 480)
def _(pen):
    pen.fill("#59646c")
    pen.box(0.012, 0.012, 1.056, 0.656, None, 0.02, "#d4d9db", 0.008)
    pen.text(0.54, 0.12, "VENTE DE FROMAGE", "arialbold", 0.092, "#f6f5f0", fit=0.94)
    pen.text(0.54, 0.235, "À LA FERME", "arialbold", 0.092, "#f6f5f0")
    pen.shape([(0.09, 0.385), (0.2, 0.31), (0.2, 0.36), (0.34, 0.36), (0.34, 0.41), (0.2, 0.41), (0.2, 0.46)], "#e8c62c")
    pen.text(0.68, 0.387, "MAGASIN À 100 M", "arialbold", 0.062, "#f6f5f0", fit=0.6)
    pen.text(0.54, 0.52, "FROMAGE FERMIER", "arialbold", 0.048, "#e8c62c")
    pen.text(0.54, 0.595, "BEAUFORT, TOMME, RACLETTE", "arialbold", 0.048, "#e8c62c", fit=0.94)


@board("chefLieu", 1.3, 0.62, 560)
def _(pen):
    """Name of the village at the crossing of the D89, under the number of the road; grey rims, red border."""
    pen.box(0.45, 0, 0.375, 0.2, "#6d6460", 0.04)
    pen.box(0.468, 0.02, 0.339, 0.18, "#e09a1c", 0.02)
    pen.text(0.6375, 0.1, "D 89", "road", 0.125, "#23211d", track=0.012)
    pen.box(0, 0.168, 1.3, 0.452, "#6d6460", 0.04)
    pen.box(0.025, 0.193, 1.25, 0.402, "#e6e6e2", 0.024)
    pen.box(0.045, 0.213, 1.21, 0.362, "#b3202c", 0.012)
    pen.box(0.072, 0.24, 1.156, 0.308, "#e6e6e2", 0.006)
    # Set twice, a hair apart: the letters of the road signs are bold.
    for bold in (0, 0.004):
        x = 0.118 + bold
        for words, size, lift, space in (("FEISSONS", 0.107, 0, 0), ("s", 0.06, -0.018, 0.026), ("/", 0.107, 0, 0), ("SALINS", 0.107, 0, 0.03)):
            x += space
            x += pen.text(x, 0.346 + lift, words, "road", size, "#1e2a33", "left", 0.005 if len(words) > 1 else 0)
        pen.text(0.65 + bold, 0.471, "Chef-Lieu", "road", 0.1, "#1e2a33", track=0.016)


@board("mission", 0.62, 0.075, 560)
def _(pen):
    """Letters cut in the arm of the mission cross: nothing but their grooves."""
    pen.text(0.31, 0.037, "MISSION", "georgia", 0.078, "#3a3329", track=0.03)


@board("stJoseph", 1.02, 0.2, 560)
def _(pen):
    pen.grain("#8c4a30", 6, 0.12)
    pen.text(0.51, 0.1, "ST-JOSEPH", "arialbold", 0.135, "#f0ece0", track=0.02, fit=0.86)


@board("cupules", 0.584, 0.228, 620)
def _(pen):
    pen.grain("#8d826f", 9, 0.16)
    pen.shape([(0.095, 0.064), (0.145, 0.114), (0.095, 0.164), (0.045, 0.114)], "#9c4a3e")
    pen.text(0.37, 0.075, "PIERRE", "arialbold", 0.068, "#211f19", track=0.003)
    pen.text(0.37, 0.155, "À CUPULES", "arialbold", 0.068, "#211f19", track=0.003, fit=0.36)


@board("salettePost", 0.55, 0.235, 640)
def _(pen):
    pen.grain("#553b2a", 11, 0.2)
    pen.shape([(0.095, 0.062), (0.147, 0.12), (0.095, 0.178), (0.043, 0.12)], "#c0645a")
    for k, words in enumerate(("CHAPELLE", "N.D. DE LA", "SALETTE")):
        pen.text(0.355, 0.055 + k * 0.064, words, "arialbold", 0.052, "#1d1713", track=0.004)


@board("saletteInfo", 0.32, 0.215, 760)
def _(pen):
    pen.fill("#d6d5cf")
    pen.text(0.16, 0.036, "CHAPELLE NOTRE-DAME DE LA SALETTE", "bold", 0.0135, "#2d3a33", fit=0.29)
    for k, words in enumerate(("Bâtie en 1779 à l'entrée de Pré Benoît,", "réparée en 1875, puis restaurée en 2016", "par les bénévoles de la commune.")):
        pen.text(0.16, 0.075 + k * 0.022, words, "medium", 0.0125, "#3a3f3c", fit=0.28)
    pen.box(0, 0.203, 0.32, 0.012, "#4d9a63")


def notices(pen, wide, high, doors, seed):
    """Papers pinned behind the panes of a case of the town hall: only grey lines, a stamp, a poster; nothing that can be read."""
    pen.fill("#d9dad4")
    rng = np.random.default_rng(seed)
    span = wide / doors
    for d in range(doors):
        for r in range(3 if high > 1 else 2):
            for c in range(3 if span > 0.7 else 2):
                if rng.random() < 0.14:
                    continue
                columns, rows = (3 if span > 0.7 else 2), (3 if high > 1 else 2)
                w = 0.17 if columns == 3 else 0.21
                h = w * 1.41
                x = d * span + 0.07 + (span - 0.14) * (c + 0.5) / columns - w / 2 + rng.uniform(-0.012, 0.012)
                y = 0.04 + (high - 0.08) * (r + 0.5) / rows - h / 2 + rng.uniform(-0.02, 0.02)
                kind = rng.integers(8)
                pen.box(x + 0.004, y + 0.005, w, h, "#b9bab4")
                pen.box(x, y, w, h, ["#f6f6f2", "#f4f5f8", "#f6f2e2", "#f7f7f4"][rng.integers(4)])
                if kind == 0:
                    pen.box(x + 0.008, y + 0.008, w - 0.016, h * 0.62, "#3d4650")
                    pen.box(x + 0.02, y + h * 0.18, w * 0.4, h * 0.32, "#8b8478")
                    top = 0.68
                elif kind == 1:
                    pen.box(x + 0.014, y + 0.014, w - 0.028, h * 0.2, "#5a6db2")
                    pen.box(x + 0.02, y + h * 0.42, w * 0.35, h * 0.16, "#c98a55")
                    top = 0.62
                else:
                    pen.line([(x + w * 0.25, y + h * 0.09), (x + w * 0.75, y + h * 0.09)], "#4b4d50", 0.0045)
                    pen.box(x + 0.014, y + 0.012, 0.022, 0.026, "#7f8fb8" if kind % 2 else "#b36a62")
                    top = 0.18
                for q in np.arange(top, 0.92, 0.052):
                    if rng.random() < 0.86:
                        pen.line([(x + w * 0.1, y + h * q), (x + w * rng.uniform(0.55, 0.9), y + h * q)], "#9b9d9f", 0.0022)
                for s in (0.12, 0.88):
                    pen.disc(x + w * s, y + 0.008, 0.0045, ["#b33a36", "#3f62a8", "#cfcfcf"][rng.integers(3)])
    for d in range(1, doors):
        pen.box(d * span - 0.02, 0, 0.04, high, "#a9adad")


@board("noticesDoor", 1.36, 0.94, 460)
def _(pen):
    notices(pen, 1.36, 0.94, 2, 3)


@board("noticesOffice", 1.4, 1.02, 460)
def _(pen):
    notices(pen, 1.4, 1.02, 2, 8)


def paper(name, tint, title, face, ink, picture=None):
    """Sheet pinned on a notice board: a title that can be read, grey lines below it, a picture on the posters."""
    @board(name, 0.21, 0.297, 700)
    def _(pen):
        rng = np.random.default_rng(sum(map(ord, name)))
        pen.fill(tint)
        top = 0.3
        if picture:
            pen.box(0.012, 0.075, 0.186, 0.12, picture[0])
            pen.shape([(0.012, 0.195), (0.012, 0.15), (0.06, 0.108), (0.09, 0.135), (0.13, 0.098), (0.198, 0.155), (0.198, 0.195)], picture[1])
            top = 0.7
        pen.text(0.105, 0.042, title, face, 0.03, ink, fit=0.17)
        for q in np.arange(top, 0.9, 0.048):
            if rng.random() < 0.88:
                pen.line([(0.022, 0.297 * q), (rng.uniform(0.12, 0.188), 0.297 * q)], "#8d9092", 0.0032)
        for s in (0.02, 0.19):
            pen.disc(s, 0.012, 0.0055, "#b33a36" if len(title) % 2 else "#3f62a8")


paper("paper0", "#e9e8e1", "MAIRIE", "arialbold", "#2f3d63")
paper("paper1", "#e6dfc4", "Loto du village", "georgiaitalic", "#9c2f3a", ("#9fb6c9", "#6b7d58"))
paper("paper2", "#e4e7e8", "ARRÊTÉ", "arialbold", "#33363a")
paper("paper3", "#e8e6dd", "Fête de l'été", "georgiaitalic", "#2f5f7c", ("#c99a52", "#50663f"))
paper("paper4", "#dfe6ea", "AVIS", "arialbold", "#33363a")


@board("noticesCorner", 0.69, 0.92, 460)
def _(pen):
    notices(pen, 0.69, 0.92, 1, 5)


# "Le Pariou" as the owner burnt it into the board, one stroke per letter group: x-height 1, baseline 0 (MKbOq9).
PARIOU = [
    [(0.15, 2.1), (0.35, 1.75), (0.75, 1.65), (1.2, 1.75), (1.35, 2.05), (1.1, 2.25), (0.75, 2.0), (0.6, 1.5), (0.58, 0.8), (0.68, 0.25), (0.45, 0.02), (0.15, 0), (0.05, 0.18), (0.3, 0.25),
     (0.75, 0.05), (1.05, 0.05), (1.35, 0.25), (1.8, 0.55), (2.15, 0.8), (2.0, 1.03), (1.65, 0.9), (1.42, 0.5), (1.55, 0.1), (1.9, -0.02), (2.3, 0.18)],
    [(4.35, 1.6), (4.3, 1.0), (4.15, 0.3), (3.9, 0), (3.6, 0), (3.58, 0.22)],
    [(3.65, 1.5), (3.6, 1.85), (3.9, 2.2), (4.5, 2.25), (5.05, 2.0), (5.2, 1.65), (5.0, 1.35), (4.72, 1.37)],
    [(5.5, 0.93), (5.15, 1.03), (4.8, 0.8), (4.7, 0.4), (4.87, 0.05), (5.17, 0.04), (5.45, 0.4), (5.55, 0.95)],
    [(5.55, 0.98), (5.53, 0.4), (5.64, 0.05), (5.85, 0.12), (6.0, 0.6), (6.1, 1.02), (6.25, 0.88), (6.5, 0.9), (6.6, 0.75), (6.6, 0.35), (6.72, 0.04), (6.95, 0.12), (7.15, 0.55), (7.28, 0.98)],
    [(7.28, 0.98), (7.27, 0.4), (7.4, 0.04), (7.65, 0.12), (7.84, 0.4)],
    [(8.3, 0.98), (7.95, 0.85), (7.8, 0.45), (7.95, 0.07), (8.3, 0), (8.6, 0.3), (8.6, 0.75), (8.3, 0.98), (8.5, 0.86), (8.85, 0.86), (9.08, 0.98)],
    [(9.08, 0.98), (9.07, 0.4), (9.25, 0.04), (9.55, 0.1), (9.75, 0.5), (9.83, 0.98)],
    [(9.83, 0.98), (9.82, 0.4), (9.95, 0.04), (10.25, 0.16)],
    [(7.33, 1.46), (7.36, 1.5)],
]


@board("lePariou", 0.62, 0.15, 900)
def _(pen):
    pen.grain("#9a5c40", 9, 0.12)
    unit, left, base = 0.0455, 0.05, 0.118
    for stroke in PARIOU:
        pen.line([(left + x * unit, base - y * unit) for x, y in smooth(stroke)], "#33190d", 0.0062)
    # Small fir branch at the end of the board.
    for k in range(-2, 3):
        pen.line(smooth([(0.575, 0.075), (0.563 + 0.006 * abs(k), 0.052 + 0.006 * abs(k)), (0.575 + 0.013 * k, 0.03 + 0.007 * abs(k))], 5), "#5a2c18", 0.0022)


@board("auFour", 1.05, 0.5, 420)
def _(pen):
    # Slab split from the log: only its left end is sawn, the bark side is left ragged (2iQTcb, psfAJA, V0HAc4).
    pen.grain("#cda274", 14, 0.14)
    edge = [(0.0, 0.06), (0.17, 0.035), (0.3, 0.05), (0.42, 0.012), (0.55, 0.03), (0.7, 0.04), (0.86, 0.018), (1.0, 0.0), (1.035, 0.1), (1.02, 0.22), (1.05, 0.34), (1.02, 0.42),
            (0.9, 0.44), (0.8, 0.43), (0.7, 0.46), (0.6, 0.49), (0.48, 0.47), (0.36, 0.455), (0.27, 0.47), (0.15, 0.5), (0.0, 0.485)]
    pen.cut(smooth(edge + edge[:1], 6))
    pen.text(0.5, 0.25, "Au Four", "frenchscript", 0.34, "#4a2a14", fit=0.8)


@board("aparicio", 3.7, 1.15, 300)
def _(pen):
    pen.fill("#e4e4df")
    pen.text(1.85, 0.47, "APARICIO CHARPENTE", "georgiaitalic", 0.34, "#26272b", fit=3.4)
    pen.text(1.85, 0.86, "CHARPENTE - COUVERTURE - ZINGUERIE - ISOLATION - BARDAGE", "arialbold", 0.13, "#3a7049", fit=3.4)


@board("saufPmr", 0.4, 0.17, 520)
def _(pen):
    pen.box(0, 0, 0.4, 0.17, "#efeeea", 0.012)
    pen.box(0.006, 0.006, 0.388, 0.158, None, 0.01, "#1c1c1c", 0.004)
    pen.text(0.2, 0.085, "SAUF PMR", "arialbold", 0.068, "#1c1c1c")


@board("ecole", 0.36, 0.46, 520)
def _(pen):
    pen.shape([(0, 0), (0.36, 0), (0.36, 0.27), (0.18, 0.46), (0, 0.27)], "#26356e")
    pen.shape([(0.012, 0.012), (0.348, 0.012), (0.348, 0.265), (0.18, 0.443), (0.012, 0.265)], "#eceae2")
    for k, tint in enumerate(("#26356e", "#f4f3ee", "#b32c33")):
        pen.box(0.105 + k * 0.05, 0.04, 0.05, 0.075, tint)
    pen.text(0.18, 0.17, "ÉCOLE", "georgia", 0.075, "#26356e")
    pen.text(0.18, 0.245, "RF", "georgia", 0.06, "#8d7a3e")


def dial(pen, motto, blue, disc, moon, numerals, rays, seed, worn):
    """Sundial painted on render: pink border, blue field, night disc in its crescent; the paint has flaked to the lime."""
    pen.fill("#dcb9ac")
    x0, y0, x1, y1 = blue
    pen.box(x0 - 0.006, y0 - 0.006, x1 - x0 + 0.012, y1 - y0 + 0.012, "#8c3a34")
    pen.box(x0, y0, x1 - x0, y1 - y0, "#6b8fe0")
    cx, cy, r = disc
    pen.disc(cx + moon[0], cy + moon[1], r * 1.13, "#ecd58a")
    pen.disc(cx, cy, r, "#2f55c4")
    pen.box(x0 - 0.006, 0, x1 - x0 + 0.012, y0 - 0.006, "#dcb9ac")
    pen.box(x0 - 0.006, y0 - 0.006, x1 - x0 + 0.012, 0.006, "#8c3a34")
    for a in rays:
        dx, dy = math.sin(math.radians(a)), math.cos(math.radians(a))
        far = min(((x1 - cx) if dx > 0 else (cx - x0)) / max(1e-6, abs(dx)), (y1 - cy) / max(1e-6, dy))
        pen.line([(cx + dx * r * 1.16, cy + dy * r * 1.16), (cx + dx * far, cy + dy * far)], "#3f5cae", 0.0028)
    rng = np.random.default_rng(seed)
    w, h = pen.image.size
    noise = lambda s: gaussian_filter(rng.normal(size=(h, w)).astype(np.float32), s) * s
    yy, xx = np.mgrid[0:h, 0:w] / pen.scale
    field = noise(16) * 0.8 + noise(5) * 0.7 + noise(2) * 0.35 + worn(xx, yy)
    inside = (xx > x0) & (xx < x1) & (yy > y0) & (yy < y1)
    pixels = np.asarray(pen.image).astype(np.float32)
    tone = 1 + 0.05 * noise(24)[..., None] + 0.03 * noise(3)[..., None]
    pixels[..., :3] = np.clip(pixels[..., :3] * tone, 0, 255)
    chipped = np.clip((field - 1.0) * 6, 0, 1) * inside
    pixels[..., :3] = pixels[..., :3] * (1 - chipped[..., None]) + np.array([226, 224, 222]) * chipped[..., None]
    pen.image = Image.fromarray(pixels.astype(np.uint8), "RGBA")
    pen.draw = ImageDraw.Draw(pen.image)
    pen.text(pen.wide / 2, 0.043, motto, "georgia", 0.052, "#33241f", fit=pen.wide - 0.07)
    for text, x, y in numerals:
        pen.text(x, y, text, "georgia", 0.05, "#33241f")


@board("sundialWest", 1.04, 1.06, 420)
def _(pen):
    dial(pen, "LA VIE PASSE COMME L\u2019OMBRE", (0.1, 0.09, 0.9, 0.95), (0.47, 0.17, 0.17), (0.005, 0.03),
         [("XI", 0.05, 0.59), ("XII", 0.47, 1.002), ("I", 0.76, 1.002), ("II", 0.955, 0.93), ("III", 0.965, 0.74), ("IV", 0.965, 0.64), ("V", 0.965, 0.56), ("VI", 0.965, 0.5), ("VIII", 0.968, 0.44)],
         (-44, 0, 21, 33, 42, 49, 55, 60), 7, lambda x, y: 0.25 * np.exp(-(((y - 0.2) / 0.12) ** 2)) + 0.35 * np.exp(-(((y - 0.5) / 0.03) ** 2)))


@board("sundialSouth", 1.0, 1.08, 420)
def _(pen):
    dial(pen, "SICUT UMBRA SIC VITA TRANSIT", (0.12, 0.1, 0.89, 0.96), (0.54, 0.24, 0.19), (0.0, 0.035),
         [("VI", 0.06, 0.32), ("VII", 0.06, 0.5), ("VIII", 0.062, 0.68), ("IX", 0.06, 0.88), ("X", 0.21, 1.015), ("XI", 0.36, 1.015), ("XII", 0.52, 1.015), ("I", 0.67, 1.015), ("II", 0.86, 1.015), ("III", 0.945, 0.56)],
         (-82, -62, -47, -34, -21, -10, 0, 11, 25, 46, 70), 19, lambda x, y: 0.95 * np.clip((x - 0.5) / 0.3, 0, 1) * np.clip((0.55 - y) / 0.25, 0, 1) + 0.12)


# Stained glass of the church: one board per light, of the size of its opening.
@board("leadedMiddle", 0.71, 1.95, 720)
def _(pen):
    stained_glass.monstrance_light(pen)


@board("leadedSide", 0.57, 1.66, 540)
def _(pen):
    stained_glass.lattice_light(pen)


@board("leadedJoseph", 0.92, 1.64, 900)
def _(pen):
    stained_glass.saint_light(pen, stained_glass.joseph, stained_glass.JOSEPH_BARS)


@board("leadedAnthony", 0.92, 1.64, 900)
def _(pen):
    stained_glass.saint_light(pen, stained_glass.anthony, stained_glass.ANTHONY_BARS)


@board("leadedHeart", 0.92, 1.64, 720)
def _(pen):
    stained_glass.heart_light(pen, True)


@board("leadedHeartSouth", 0.92, 1.64, 720)
def _(pen):
    stained_glass.heart_light(pen, False)


def edelweiss(pen, x, y, r, shade):
    """Flower cut in a sign: eight pointed petals round a dotted heart."""
    for k in range(8):
        a, reach = math.pi * k / 4 + 0.2, r * (1 if k % 2 else 0.78)
        side = (math.cos(a + math.pi / 2) * r * 0.17, math.sin(a + math.pi / 2) * r * 0.17)
        middle = (x + math.cos(a) * reach * 0.5, y + math.sin(a) * reach * 0.5)
        pen.shape([(x, y), (middle[0] + side[0], middle[1] + side[1]), (x + math.cos(a) * reach, y + math.sin(a) * reach), (middle[0] - side[0], middle[1] - side[1])], shade)
    pen.disc(x, y, r * 0.2, "#5a3d2c")


@board("quatreBassins", 1.2, 0.27, 620)
def _(pen):
    """Name of house 99 on its brown plank by the road, an edelweiss at each end."""
    pen.grain("#362a24", 99, 0.2)
    pen.text(0.6, 0.128, "LES 4 BASSINS", "stencil", 0.118, "#cfc9bc", track=0.02, fit=0.8)
    for x in (0.1, 1.1):
        edelweiss(pen, x, 0.12, 0.072, "#bdb8ab")
        pen.line([(x, 0.17), (x + (0.03 if x < 0.6 else -0.03), 0.235)], "#a5a095", 0.008)


@board("routeQuatreBassins", 0.7, 0.4, 620)
def _(pen):
    """Name of the road, routed in a brown plank against the wall of the garden of 78."""
    pen.grain("#6a3a26", 141, 0.2)
    pen.text(0.35, 0.135, "Route des", "road", 0.088, "#e6ddcf")
    pen.text(0.35, 0.27, "Quatre Bassins", "road", 0.088, "#e6ddcf", fit=0.6)


@board("quatreBassinsPlate", 0.78, 0.115, 620)
def _(pen):
    """The same name on enamelled squares, one for each letter, under the arch."""
    pen.fill("#c9c7be")
    words = "LES 4 BASSINS"
    wide = 0.78 / len(words)
    for k, letter in enumerate(words):
        pen.box(wide * k + 0.0015, 0.0015, wide - 0.003, 0.112, "#dedcd3")
        if letter != " ":
            pen.text(wide * (k + 0.5), 0.0575, letter, "arialbold", 0.062, "#3a3432")


@board("wallToilets", 0.62, 0.14, 380)
def _(pen):
    pen.shape([(0, 0.02), (0.55, 0.02), (0.62, 0.07), (0.55, 0.12), (0, 0.12)], "#5f5a50")
    pen.text(0.28, 0.07, "TOILETTES", "arialbold", 0.062, "#2b2824", track=0.006)


# ------------------------------------------------------------------------------------------------------------ Sheet
def main():
    painted = {}
    for name, (wide, high, density, paint) in BOARDS.items():
        pen = Pen(wide, high, density)
        paint(pen)
        size = (round(wide * density), round(high * density))
        # Colours kept under the transparent edge, or the smaller levels of the texture would darken it.
        flat = pen.image.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
        painted[name] = spread(flat)
    places, bottom = [], [0] * WIDTH
    plan = {}
    # Each board, from the highest, goes where its foot stands highest on the sheet.
    for name in sorted(painted, key=lambda k: (-painted[k].height, -painted[k].width)):
        w, h = painted[name].size
        spots = [x for x in range(WIDTH - w + 1) if x == 0 or bottom[x] != bottom[x - 1]]
        x = min(spots, key=lambda x: (max(bottom[x : x + w]), x))
        y = max(bottom[x : x + w])
        reach = min(WIDTH, x + w + GAP)
        bottom[x:reach] = [y + h + GAP] * (reach - x)
        places.append((name, x, y))
        plan[name] = [x, y, w, h, BOARDS[name][0], BOARDS[name][1]]
    height = math.ceil(max(bottom) / 256) * 256
    sheet = Image.new("RGBA", (WIDTH, height), (128, 128, 128, 0))
    for name, x, y in places:
        image = painted[name]
        # Border repeated round the board, against the bleeding of its neighbours.
        half = GAP // 2
        pad = np.pad(np.asarray(image), ((half, half), (half, half), (0, 0)), mode="edge")
        wide = Image.fromarray(pad)
        sheet.paste(wide, (x - half, y - half))
    target = ROOT / "assets/textures/signs.webp"
    sheet.save(target, quality=92, method=6, exact=True)
    (ROOT / "src/buildings/signSheet.json").write_text(json.dumps({"size": [WIDTH, height], "boards": plan}, indent=1) + "\n", encoding="utf-8")
    print(f"{len(plan)} boards, {WIDTH}x{height}, {target.stat().st_size // 1024} KB")
    if "--preview" in sys.argv:
        back = Image.new("RGBA", sheet.size, (60, 70, 90, 255))
        back.alpha_composite(sheet)
        back.convert("RGB").save(sys.argv[sys.argv.index("--preview") + 1], quality=90)


def spread(image):
    """Fills the colour of the transparent pixels from the nearest painted ones."""
    pixels = np.array(image)
    if pixels[..., 3].min() > 250:
        return image
    _d, (i, j) = distance_transform_edt(pixels[..., 3] < 128, return_indices=True)
    pixels[..., :3] = np.where(pixels[..., 3:] < 128, pixels[i, j, :3], pixels[..., :3])
    return Image.fromarray(pixels)


if __name__ == "__main__":
    main()
