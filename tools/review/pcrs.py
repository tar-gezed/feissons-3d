"""Savoie PCRS 5 cm orthophoto crops in the scene frame, for tracing driveways, paths and ground types.

  python tools/review/pcrs.py X0 Z0 X1 Z1 --out crop.jpg [--scale 20] [--surfaces] [--grid 2]

Source: PCRS Savoie (RGD 73), WMTS https://data.rgd.fr/PCRS_73/wmts, layer Ortho5cm_PCRS73, tile matrix
set LAMB93, level 26 (0.0661 m per pixel, 16.93 m tiles). Tiles are cached in cache/pcrs/ (not versioned).
The overlay shows the building footprints (yellow), the hand-traced surfaces.json polygons (--surfaces,
coloured by kind), Street View stations (blue) and a labelled metric grid in scene metres.
"""
import argparse, io, json, math, time, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from common import FRAME, HERE, geography

URL = "https://data.rgd.fr/PCRS_73/wmts/1.0.0/Ortho5cm_PCRS73/default/LAMB93/{z}/{row}/{col}.png"
LEVEL, SCALE_DENOMINATOR, ORIGIN = 26, 236.23499148072369280271, (903028.0, 6598412.0)
RES = SCALE_DENOMINATOR * 0.00028  # metres per pixel
SPAN = 256 * RES
CACHE = HERE / "cache" / "pcrs"
COLOURS = {"asphalt": "#ff4040", "gravel": "#40ff40", "trail": "#4080ff", "concrete": "#ffffff", "grass": "#ffa0ff"}


def tile(col, row):
    path = CACHE / f"{LEVEL}-{row}-{col}.png"
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(URL.format(z=LEVEL, row=row, col=col), headers={"User-Agent": "feissons-3d-review"})
        for attempt in range(4):
            try:
                path.write_bytes(urllib.request.urlopen(req, timeout=60).read())
                break
            except OSError:
                time.sleep(1 + attempt)
        else:
            raise SystemExit(f"tile {row}/{col} unavailable")
    return Image.open(path).convert("RGB")


def pcrs_crop(box, scale):
    """Return the PCRS image of box=[xmin, zmin, xmax, zmax] (scene metres) at `scale` px/m."""
    e0, e1 = box[0] + FRAME["x"], box[2] + FRAME["x"]
    n1, n0 = FRAME["north"] - box[1], FRAME["north"] - box[3]
    c0, c1 = int((e0 - ORIGIN[0]) // SPAN), int((e1 - ORIGIN[0]) // SPAN)
    r0, r1 = int((ORIGIN[1] - n1) // SPAN), int((ORIGIN[1] - n0) // SPAN)
    mosaic = Image.new("RGB", ((c1 - c0 + 1) * 256, (r1 - r0 + 1) * 256))
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            mosaic.paste(tile(c, r), ((c - c0) * 256, (r - r0) * 256))
    left, top = ORIGIN[0] + c0 * SPAN, ORIGIN[1] - r0 * SPAN
    crop = mosaic.crop((round((e0 - left) / RES), round((top - n1) / RES), round((e1 - left) / RES), round((top - n0) / RES)))
    return crop.resize((round((box[2] - box[0]) * scale), round((box[3] - box[1]) * scale)), Image.Resampling.LANCZOS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("box", nargs=4, type=float); ap.add_argument("--out", required=True)
    ap.add_argument("--scale", type=float, default=20); ap.add_argument("--surfaces", action="store_true")
    ap.add_argument("--grid", type=float, default=2)
    a = ap.parse_args()
    box = [min(a.box[0], a.box[2]), min(a.box[1], a.box[3]), max(a.box[0], a.box[2]), max(a.box[1], a.box[3])]
    im = pcrs_crop(box, a.scale); d = ImageDraw.Draw(im)
    P = lambda x, z: ((x - box[0]) * a.scale, (z - box[1]) * a.scale)
    font = ImageFont.truetype("arial.ttf", 12)
    if a.surfaces:
        for s in json.loads((HERE / "surfaces.json").read_text(encoding="utf8"))["surfaces"]:
            pts = [P(*p) for p in s["points"]]
            d.line(pts + pts[:1], fill=COLOURS.get(s["kind"], "#ffff00"), width=2)
    for rec in geography()["buildings"]:
        ring = rec[0][0]
        if any(box[0] - 5 <= p[0] <= box[2] + 5 and box[1] - 5 <= p[1] <= box[3] + 5 for p in ring):
            d.line([P(p[0], p[1]) for p in ring] + [P(ring[0][0], ring[0][1])], fill="#ffd040", width=2)
    from sv import index
    for p in index()["panoramas"]:
        if box[0] <= p["xz"][0] <= box[2] and box[1] <= p["xz"][1] <= box[3]:
            x, y = P(*p["xz"]); d.ellipse([x - 4, y - 4, x + 4, y + 4], fill="#2060ff"); d.text((x + 5, y - 6), p["id"][:6], fill="white", font=font)
    g = a.grid
    for gx in [g * i for i in range(math.ceil(box[0] / g), math.floor(box[2] / g) + 1)]:
        x, _ = P(gx, 0); d.line([(x, 0), (x, 6)], fill="white"); d.text((x + 2, 6), f"{gx:g}", fill="white", font=font)
    for gz in [g * i for i in range(math.ceil(box[1] / g), math.floor(box[3] / g) + 1)]:
        _, y = P(0, gz); d.line([(0, y), (6, y)], fill="white"); d.text((8, y - 7), f"{gz:g}", fill="white", font=font)
    im.save(a.out, quality=90)
    print(a.out, im.size)


if __name__ == "__main__":
    main()
