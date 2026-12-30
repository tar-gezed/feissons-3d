"""The orientation table of the Croix de Feissons: enamelled lava, painted from the relief of the scene.

    python scripts/bake_orientation_table.py [preview directory]

Writes assets/textures/orientation_table.webp, read by landmarks/belvedere.js. The real plate (1970) shows the panorama
as a half ring, a map inside it and a border of names. The same plan is drawn here, but nothing is copied from it: the
ring is the relief of the scene seen from the cross, the map is its hillshade, the names are those of the summits that
stand out on that skyline.
"""

import gzip
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import build_assets as assets

ROOT = Path(__file__).resolve().parents[1]
META = json.loads((ROOT / "assets/data/metadata.json").read_text(encoding="utf8"))
FONTS = Path("C:/Windows/Fonts")
# Plate in metres, measured on two photographs: an ellipse of half axes HALF and RISE, its middle MIDDLE behind the
# straight edge that cuts it. Also in landmarks/belvedere.js.
HALF, RISE, MIDDLE = 0.52, 0.364, 0.235
DEEP = MIDDLE + RISE
PX = 1963  # pixels per metre
W, H = round(2 * HALF * PX), round(DEEP * PX)
AXIS = 315  # bearing in the middle of the arc, degrees: from the south-west to the north-east
EYE = (*META["landmarks"]["cross"][:2], META["landmarks"]["cross"][2] + 1.6)
ENAMEL, INK, OXBLOOD = np.array([236, 235, 226]), (52, 50, 50), (104, 24, 26)
rng = np.random.default_rng(1970)


def grid(key):
    e = META["terrain"][key]
    raw = gzip.decompress((ROOT / "assets/terrain" / e["file"]).read_bytes())[e["byteOffset"] : e["byteOffset"] + e["byteLength"]]
    return e["box"], assets.decode_grad_raw(raw, e["w"], e["h"]).astype("f4") / e["scale"] - e["offset"]


assets.np = np  # loaded on demand by build_assets
GRIDS = [grid(k) for k in ("core", "mid", "far")]


def ground(x, z):
    out = np.full(np.shape(x), np.nan, "f4")
    for (x0, z0, x1, z1), h in GRIDS:
        u, v = (x - x0) / (x1 - x0) * (h.shape[1] - 1), (z - z0) / (z1 - z0) * (h.shape[0] - 1)
        inside = (u >= 0) & (v >= 0) & (u <= h.shape[1] - 1) & (v <= h.shape[0] - 1) & np.isnan(out)
        read = cv2.remap(h, u.astype("f4"), v.astype("f4"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        out = np.where(inside, read, out)
    return out


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grain(shape, size):
    n = cv2.GaussianBlur(rng.standard_normal(shape).astype("f4"), (0, 0), size, borderType=cv2.BORDER_REFLECT)
    return n / n.std()


def paint(levels, value):
    """Colour of `value` between the stops (value, colour)."""
    at = [a for a, _ in levels]
    return np.stack([np.interp(value, at, [c[k] for _, c in levels]) for k in range(3)], -1)


def panorama(wide=3000, high=760, low=-0.50):
    """The view as a band: for each bearing and elevation, the first ground met; painted by height, slope and wood."""
    bearing = np.radians(AXIS + (np.arange(wide) + 0.5) / wide * 180 - 90)
    dist = np.geomspace(60, 42000, 900)
    far, side = np.meshgrid(dist, bearing, indexing="ij")
    x, z = EYE[0] + far * np.sin(side), EYE[1] - far * np.cos(side)
    y = ground(x.astype("f4"), z.astype("f4"))
    rise = (np.where(np.isnan(y), -9e3, y) - EYE[2] - far**2 * 6.8e-8) / far
    crest = np.maximum.accumulate(rise, 0)
    sky = crest[-1]
    # Elevation of each row, wider near the skyline as on the plate.
    t = np.linspace(0, 1, high)[:, None]
    elevation = low + (sky[None] - low) * t**0.62
    hit = np.stack([np.searchsorted(crest[:, i], elevation[:, i]) for i in range(wide)], 1).clip(0, len(dist) - 1)
    column = np.arange(wide)[None]
    px, pz, away = x[hit, column].astype("f4"), z[hit, column].astype("f4"), dist[hit]
    e = np.maximum(12, away * 0.006).astype("f4")
    gx, gz = (ground(px + e, pz) - ground(px - e, pz)) / (2 * e), (ground(px, pz + e) - ground(px, pz - e)) / (2 * e)
    altitude = np.nan_to_num(ground(px, pz)) + 1200
    slope = np.hypot(gx, gz)
    light = (gx * 0.95 - gz * 0.45 + 0.55) / np.sqrt(1 + slope**2)
    shape = altitude.shape
    colour = paint([(400, (128, 150, 60)), (900, (150, 176, 66)), (1500, (164, 182, 76)), (1950, (178, 172, 88)), (2350, (176, 122, 96)), (3000, (160, 96, 110)), (3800, (214, 204, 210))], altitude + 130 * grain(shape, 9))
    wood = step(-0.15, 0.40, 0.28 * grain(shape, 5) + 0.30 * grain(shape, 24) + 1.7 * (slope - 0.50) + 0.35 * (light < 0.55)) * step(2150, 1800, altitude + 60 * grain(shape, 6))
    colour = colour * (1 - wood[..., None]) + np.array([52, 104, 66]) * wood[..., None]
    rust = step(1.5, 2.6, grain(shape, 11) + slope) * (1 - wood) * 0.6
    colour = colour * (1 - rust[..., None]) + np.array([142, 78, 40]) * rust[..., None]
    colour *= (0.62 + 1.0 * np.clip(light, 0, 1.0))[..., None]
    # Dry brush: strokes down the slope, dots of the trees.
    strokes = grain(shape, 1.0) * 0.6 + cv2.GaussianBlur(grain(shape, 0.8), (1, 13), 0) * 2.2
    colour *= (1 + 0.11 * np.clip(strokes, -2, 2))[..., None]
    # The ridges, where the ground met jumps away.
    jump = np.zeros(shape, "f4")
    jump[:-1] = np.log(away[1:] / away[:-1])
    colour *= (1 - 0.6 * step(0.05, 0.22, cv2.GaussianBlur(jump, (0, 0), 0.9)))[..., None]
    return np.clip(colour, 0, 255).astype("f4"), sky


def summits(sky):
    """Names on the skyline, from left to right: at least two degrees and a half apart."""
    found = []
    for name, x, z, rank in META["toponyms"]["peaks"]:
        dx, dz = x - EYE[0], z - EYE[1]
        far, bearing = math.hypot(dx, dz), math.degrees(math.atan2(dx, -dz))
        turn = (bearing - AXIS + 180) % 360 - 180
        if abs(turn) > 73 or far < 1500:
            continue
        around = np.array([[x + i * 60, z + j * 60] for i in range(-3, 4) for j in range(-3, 4)], "f4")
        y = float(np.nanmax(ground(around[:, :1], around[:, 1:])))
        column = int((turn + 90) / 180 * len(sky))
        seen = (y - EYE[2] - far**2 * 6.8e-8) / far
        if seen > sky[max(0, column - 8) : column + 9].max() - 0.02:
            found.append((rank, -seen, turn, name.split(" ou ")[0].split(" (")[0], round(y + 1200)))
    kept = []
    for peak in sorted(found):
        if all(abs(peak[2] - k[2]) > 2.6 for k in kept):
            kept.append(peak)
    return sorted((turn, name, y) for _, _, turn, name, y in kept)


def rim(angle):
    """Distance from the middle of the straight edge to the arc, `angle` from its left end."""
    c, s = np.cos(angle), np.sin(angle)
    a, b, k = (c / HALF) ** 2 + (s / RISE) ** 2, s * MIDDLE / RISE**2, (MIDDLE / RISE) ** 2 - 1
    return (b + np.sqrt(np.maximum(b * b - a * k, 0))) / a


def lettering(image, text, angle, radius, size, face="arial.ttf", shade=INK, radial=False, track=1.0):
    """`text` along the arc, centred on `angle` (radians from the left end), or along the radius."""
    font = ImageFont.truetype(str(FONTS / face), round(size * PX))
    if radial:
        along = [(font.getlength(text), text)]
    else:
        along = [(font.getlength(c) * track, c) for c in text]
    total, done = sum(w for w, _ in along), 0
    for wide, part in along:
        if radial:
            a, r = angle, radius
            turn = 180 - math.degrees(a) if a < math.pi / 2 else -math.degrees(a)
            turn = -math.degrees(a) + (0 if a < math.pi / 2 else 180)
        else:
            a = angle + (done + wide / 2 - total / 2) / PX / radius
            r, turn = radius, 90 - math.degrees(a)
        done += wide
        if part == " ":
            continue
        n = int(font.getlength(part) + size * PX * 2) | 1
        tile = Image.new("L", (n, n), 0)
        ImageDraw.Draw(tile).text((n / 2, n / 2 + size * PX * 0.36), part, font=font, fill=255, anchor="ms")
        tile = tile.rotate(turn, Image.BICUBIC)
        x, y = W / 2 - r * PX * math.cos(a), H - r * PX * math.sin(a)
        image.paste(shade, (round(x - n / 2), round(y - n / 2)), tile)


INNER, MAP = 0.60, 0.515  # radius of the writing and of the map, over that of the edge


def main():
    band, sky = panorama()
    yy, xx = np.mgrid[0:H, 0:W].astype("f4") + 0.5
    dx, dy = (xx - W / 2) / PX, (H - yy) / PX
    angle, radius = np.arctan2(dy, -dx), np.hypot(dx, dy)
    edge = rim(angle)
    r = radius / edge
    plate = np.ones((H, W, 3), "f4") * ENAMEL * (1 + 0.012 * grain((H, W), 30))[..., None]

    # The painted ring: from INNER to the skyline.
    height = 0.815 + 0.9 * (sky - np.median(sky))
    height = np.clip(cv2.GaussianBlur(height.astype("f4")[None], (0, 0), 1.2)[0], 0.74, 0.885)
    column = angle / math.pi * band.shape[1]
    top = np.interp(column, np.arange(len(height)), height)
    row = (r - INNER) / (top - INNER) * (band.shape[0] - 1)
    ring = cv2.remap(band, column.astype("f4"), row.astype("f4"), cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    board = np.abs(dx) < 0.335  # white cartouche under the map
    inside = (step(top + 0.0015, top - 0.0015, r) * (r > INNER))[..., None] * ~((dy < 0.139) & board)[..., None]
    plate = plate * (1 - inside) + ring * inside

    # The map: north-west up, brown hachures on the slopes, white valleys.
    scale = 9500 / 0.27  # metres of ground per metre of plate
    turn = math.radians(AXIS)
    u, v = dx * scale, (dy - 0.166) * scale
    mx, mz = EYE[0] + u * math.cos(turn) + v * math.sin(turn), EYE[1] + u * math.sin(turn) - v * math.cos(turn)
    e = 45
    gx, gz = (ground(mx + e, mz) - ground(mx - e, mz)) / (2 * e), (ground(mx, mz + e) - ground(mx, mz - e)) / (2 * e)
    gu, gv = gx * math.cos(turn) + gz * math.sin(turn), gx * math.sin(turn) - gz * math.cos(turn)
    dark = np.clip(0.9 * gu - 0.55 * gv + 0.32 * np.hypot(gu, gv) - 0.05, 0, 1)
    dark = np.nan_to_num(dark * (1 + 0.35 * grain((H, W), 0.8)))
    ink = paint([(0, (236, 235, 226)), (0.18, (222, 190, 176)), (0.45, (150, 88, 78)), (0.9, (70, 44, 46))], dark)
    chart = (r < MAP) & (dy > 0.166)
    plate[chart] = ink[chart]

    image = Image.fromarray(np.clip(plate, 0, 255).astype("u1"))
    draw = ImageDraw.Draw(image)
    toMap = lambda x, z: ((x - EYE[0]) * math.cos(turn) + (z - EYE[1]) * math.sin(turn), (x - EYE[0]) * math.sin(turn) - (z - EYE[1]) * math.cos(turn))
    toPixel = lambda p: (W / 2 + p[0] / scale * PX, H - (p[1] / scale + 0.166) * PX)
    within = lambda p: H - p[1] > 0.168 * PX and math.hypot(p[0] - W / 2, H - p[1]) < (MAP - 0.012) * PX * float(rim(math.atan2(H - p[1], W / 2 - p[0])))
    for river in META["rivers"]:
        for line in river:
            if not line or not isinstance(line[0], list):
                continue
            points = [toPixel(toMap(*p[:2])) for p in line]
            for a, b in zip(points, points[1:]):
                if within(a) and within(b):
                    draw.line([a, b], fill=(74, 84, 132), width=3)
    small = ImageFont.truetype(str(FONTS / "arial.ttf"), round(0.0062 * PX))
    taken = []
    for name, x, z, rank in sorted(META["toponyms"]["places"], key=lambda p: p[3]):
        p = toPixel(toMap(x, z))
        if within(p) and within((p[0] + small.getlength(name), p[1])) and all(abs(p[0] - q[0]) > 120 or abs(p[1] - q[1]) > 20 for q in taken):
            taken.append(p)
            draw.ellipse((p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4), fill=(44, 40, 44))
            draw.text((p[0] + 8, p[1] - 6), name, font=small, fill=(44, 40, 44), anchor="ls")

    # Thin lines of the ring and of the map.
    arc = lambda k, thick, shade: draw.line([(W / 2 - k * float(rim(a)) * PX * math.cos(a), H - k * float(rim(a)) * PX * math.sin(a)) for a in np.linspace(math.asin(0.139 / (k * HALF)) if k == INNER else math.asin(0.166 / (k * HALF)), math.pi - (math.asin(0.139 / (k * HALF)) if k == INNER else math.asin(0.166 / (k * HALF))), 300)], fill=shade, width=thick)
    arc(INNER, 3, (70, 66, 62))
    arc(MAP, 2, (110, 100, 96))
    for s in (-1, 1):
        x = W / 2 + s * 0.335 * PX
        draw.line([(x, H), (x, H - 0.139 * PX)], fill=(90, 100, 70), width=3)
        draw.line([(x, H - 0.139 * PX), (W / 2 + s * INNER * float(rim(0.30)) * 0.955 * PX, H - 0.139 * PX)], fill=(90, 100, 70), width=3)

    title = "TABLE D’ORIENTATION DE LA “CROIX de FEISSONS” (Altitude : 1400 m.) – ÉRIGÉE EN 1970"
    middle = (INNER + MAP) / 2
    a0, a1 = 0.50, math.pi - 0.50
    font = ImageFont.truetype(str(FONTS / "arial.ttf"), round(0.0165 * PX))
    steps, at = [font.getlength(c) for c in title], a0
    lengths = np.linspace(a0, a1, 800)
    curve = np.array([(-math.cos(a) * middle * float(rim(a)), math.sin(a) * middle * float(rim(a))) for a in lengths])
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(curve, axis=0).T))])
    gap = (run[-1] * PX - sum(steps)) / (len(title) - 1)
    done = 0
    for wide, c in zip(steps, title):
        s = (done + wide / 2) / PX
        done += wide + gap
        x, y = np.interp(s, run, curve[:, 0]), np.interp(s, run, curve[:, 1])
        ahead, behind = min(s + 0.004, run[-1]), max(s - 0.004, 0)
        tx, ty = np.interp(ahead, run, curve[:, 0]) - np.interp(behind, run, curve[:, 0]), np.interp(ahead, run, curve[:, 1]) - np.interp(behind, run, curve[:, 1])
        n = 121
        tile = Image.new("L", (n, n), 0)
        ImageDraw.Draw(tile).text((n / 2, n / 2 + 0.0060 * PX), c, font=font, fill=255, anchor="ms")
        tile = tile.rotate(math.degrees(math.atan2(ty, tx)), Image.BICUBIC)
        image.paste((58, 54, 54), (round(W / 2 + x * PX - n / 2), round(H - y * PX - n / 2)), tile)

    # Names of the border, each tied to its summit.
    for k, (turning, name, y) in enumerate(summits(sky)):
        a = math.radians(turning + 90)
        edge_ = float(rim(a))
        start = float(np.interp((turning + 90) / 180 * len(height), np.arange(len(height)), height)) * edge_
        stop = (0.905 + 0.022 * (k % 3)) * edge_
        if stop <= start + 0.008:
            stop = start + 0.012
        draw.line([(W / 2 - q * PX * math.cos(a), H - q * PX * math.sin(a)) for q in (start, stop)], fill=(84, 80, 78), width=2)
        lettering(image, f"{name} {y}", a, stop + 0.0055, 0.0068)
    for name, bearing in (("OUEST", 270), ("NORD", 360)):
        a = math.radians(bearing - AXIS + 90)
        lettering(image, name, a, 0.972 * float(rim(a)), 0.0125, "arialbd.ttf", track=1.1)

    # The dedication under the map.
    text = ImageFont.truetype(str(FONTS / "arial.ttf"), round(0.0122 * PX))
    for k, line in enumerate(("par la commune de FEISSONS-sur-SALINS aidée", "par celles de BOZEL, BRIDES, MOUTIERS, SALINS et St MARCEL –", "par le Club Alpin Français — par le Touring Club de France –", "et par le Conseil Général de la SAVOIE")):
        y = H - (0.111 - 0.0215 * k) * PX
        words = line.split(" ")
        space = (0.50 * PX * (0.70 if k in (0, 3) else 1.0) - sum(text.getlength(w) for w in words)) / (len(words) - 1)
        space = min(space, 0.016 * PX)
        x = W / 2 - (sum(text.getlength(w) for w in words) + space * (len(words) - 1)) / 2
        for w in words:
            draw.text((x, y), w, font=text, fill=(60, 56, 56), anchor="lm")
            x += text.getlength(w) + space
    small = ImageFont.truetype(str(FONTS / "arial.ttf"), round(0.0078 * PX))
    draw.text((W / 2 + 0.325 * PX, H - 0.0205 * PX), "À nos pieds, dans la vallée, l’Isère traverse la ville de MOUTIERS-TARENTAISE", font=small, fill=(70, 66, 66), anchor="rm")

    # “Vous êtes ici”: the arrow that comes back to the cross on the map.
    here, red = toPixel((0, 0)), (124, 22, 26)
    y = H - 0.1525 * PX
    stamp = ImageFont.truetype(str(FONTS / "STENCIL.TTF"), round(0.0125 * PX))
    draw.text((W / 2 - 0.09 * PX, y), "VOUS ÊTES ICI", font=stamp, fill=red, anchor="mm")
    draw.line([(W / 2 - 0.235 * PX, y), (W / 2 - 0.150 * PX, y)], fill=red, width=9)
    draw.line([(W / 2 - 0.030 * PX, y), (W / 2 + 0.076 * PX, y), (here[0] + 14, here[1] - 8)], fill=red, width=9, joint="curve")
    draw.polygon([(here[0], here[1] - 16), (here[0] + 34, here[1] - 10), (here[0] + 14, here[1] + 14)], fill=red)
    draw.ellipse((here[0] - 7, here[1] - 7, here[0] + 7, here[1] + 7), fill=red)
    # Scale of the map.
    x0, y0, km = W / 2 + 0.105 * PX, H - 0.1525 * PX, 1000 / scale * PX
    draw.line([(x0, y0), (x0 + 3 * km, y0)], fill=(70, 66, 66), width=2)
    for k in range(4):
        draw.line([(x0 + k * km, y0), (x0 + k * km, y0 - 9)], fill=(70, 66, 66), width=2)
        draw.text((x0 + k * km, y0 + 5), f"{k}" + (" km" if k == 3 else ""), font=ImageFont.truetype(str(FONTS / "arial.ttf"), 13), fill=(70, 66, 66), anchor="mt")

    # Arms of Savoy and of Moûtiers, white discs of the makers.
    for x, name in ((-0.297, "SAVOIE"), (0.297, "MOUTIERS")):
        cx, cy, w, h = W / 2 + x * PX, H - 0.080 * PX, 0.026 * PX, 0.034 * PX
        shield = lambda k: [(cx - w * k, cy - h * k), (cx + w * k, cy - h * k), (cx + w * k, cy + h * 0.35 * k), (cx + w * 0.55 * k, cy + h * 0.82 * k), (cx, cy + h * 1.05 * k), (cx - w * 0.55 * k, cy + h * 0.82 * k), (cx - w * k, cy + h * 0.35 * k)]
        draw.polygon(shield(1), fill=(28, 52, 116) if x < 0 else (206, 176, 40))
        draw.polygon(shield(0.86), fill=(150, 24, 34))
        if x < 0:
            draw.rectangle((cx - w * 0.17, cy - h * 0.5, cx + w * 0.17, cy + h * 0.86), fill=(238, 236, 228))
            draw.rectangle((cx - w * 0.84, cy - h * 0.10, cx + w * 0.84, cy + h * 0.22), fill=(238, 236, 228))
        else:
            half = [(px, py) for px, py in shield(0.86) if px >= cx - 1]
            draw.polygon([(cx, cy - h * 0.86), *half], fill=(222, 190, 44))
            draw.polygon([(cx + w * 0.42, cy - h * 0.30), (cx + w * 0.72, cy - h * 0.02), (cx + w * 0.60, cy + h * 0.40), (cx + w * 0.30, cy + h * 0.62), (cx + w * 0.12, cy + h * 0.20)], fill=(30, 28, 30))
            draw.rectangle((cx - w * 0.52, cy - h * 0.05, cx - w * 0.22, cy + h * 0.02), fill=(222, 190, 44))
            draw.rectangle((cx - w * 0.41, cy - h * 0.20, cx - w * 0.33, cy + h * 0.40), fill=(222, 190, 44))
        draw.rectangle((cx - w * 0.86, cy - h * 0.86, cx + w * 0.86, cy - h * 0.50), fill=(222, 190, 44))
        draw.text((cx, cy - h * 0.68), name, font=ImageFont.truetype(str(FONTS / "arialbd.ttf"), round(w * 0.42)), fill=(40, 34, 60), anchor="mm")
    for x, lines in ((-0.383, ("RÉALISATION", "LAVE ÉMAILLÉE", "SEURAT", "RIOM 63")), (0.383, ("CONÇUE ET", "DESSINÉE PAR", "POMMIER", ""))):
        cx, cy, q = W / 2 + x * PX, H - 0.056 * PX, 0.031 * PX
        draw.ellipse((cx - q, cy - q, cx + q, cy + q), fill=(240, 239, 232), outline=(60, 60, 50), width=2)
        for k, line in enumerate(lines):
            draw.text((cx, cy + (k - 1.5) * q * 0.40), line, font=ImageFont.truetype(str(FONTS / ("arialbd.ttf" if k == 2 else "arial.ttf")), round(q * (0.34 if k == 2 else 0.23))), fill=(60, 56, 56), anchor="mm")

    plate = np.asarray(image).astype("f4")
    # Crazing of the enamel: edges of small cells, faint.
    n = 9000
    seeds = np.stack([rng.uniform(0, W, n), rng.uniform(0, H, n)], 1).astype("f4")
    mask = np.full((H, W), 255, "u1")
    mask[seeds[:, 1].astype(int), seeds[:, 0].astype(int)] = 0
    _, cell = cv2.distanceTransformWithLabels(mask, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    crack = ((cell != np.roll(cell, 1, 0)) | (cell != np.roll(cell, 1, 1))).astype("f4")
    crack = cv2.GaussianBlur(crack, (0, 0), 0.6) * step(-0.6, 0.8, grain((H, W), 60))
    plate *= (1 - 0.20 * crack)[..., None]
    # Rust-brown stains and lichens of fifty winters.
    spots = step(3.05, 3.5, grain((H, W), 2.4) + 0.35 * grain((H, W), 90))[..., None]
    plate = plate * (1 - 0.65 * spots) + np.array([132, 104, 72]) * 0.65 * spots
    # The oxblood edge, chipped here and there.
    border = np.minimum((edge - radius) / 0.0125, dy / 0.016)
    red = step(1.06, 0.98, border) * (1 - 0.85 * step(2.5, 2.9, grain((H, W), 3.5)))
    plate = plate * (1 - red[..., None]) + np.array(OXBLOOD) * (1 + 0.10 * grain((H, W), 5))[..., None] * red[..., None]
    out = np.clip(plate, 0, 255).astype("u1")
    path = ROOT / "assets/textures/orientation_table.webp"
    Image.fromarray(out).save(path, "WEBP", quality=88, method=6)
    print(f"{path.name}: {W} x {H}, {path.stat().st_size // 1024} KB, {len(summits(sky))} summits")
    if len(sys.argv) > 1:
        Image.fromarray(out).save(Path(sys.argv[1]) / "table.jpg", quality=92)


main()
