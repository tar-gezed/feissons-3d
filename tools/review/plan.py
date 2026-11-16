"""Orthophoto plan of an area with a metric grid, building outlines, panorama stations and overlays.

  python tools/review/plan.py xmin zmin xmax zmax --out FILE.jpg [--scale 12] [--grid 5]
      [--surfaces]   draw the polygons of surfaces.json
      [--mask]       tint the embedded surface mask (asphalt red, gravel green, trail blue, concrete white)
      [--no-buildings] [--no-panos]
"""
import argparse, base64, io, json, math
from PIL import Image, ImageDraw, ImageFont
from common import HERE, HTML, geography, html_block, load_index
from ortho import ortho_crop

ap = argparse.ArgumentParser()
ap.add_argument("box", nargs=4, type=float); ap.add_argument("--out", required=True)
ap.add_argument("--scale", type=float, default=12); ap.add_argument("--grid", type=float, default=5)
ap.add_argument("--surfaces", action="store_true"); ap.add_argument("--mask", action="store_true")
ap.add_argument("--no-buildings", action="store_true"); ap.add_argument("--no-panos", action="store_true")
a = ap.parse_args()
box = a.box; g = geography(); idx = load_index()
im, source = ortho_crop(box, a.scale)
im = im.convert("RGBA")
P = lambda x, z: ((x - box[0]) * a.scale, (z - box[1]) * a.scale)
if a.mask:
    from surfaces import current_mask
    mask, mb = current_mask()
    s = mask.width / (mb[2] - mb[0])
    part = mask.crop((round((box[0] - mb[0]) * s), round((box[1] - mb[1]) * s), round((box[2] - mb[0]) * s), round((box[3] - mb[1]) * s))).resize(im.size, Image.Resampling.BILINEAR)
    r, gg, b, al = part.split()
    tint = Image.merge("RGBA", (Image.eval(al, lambda v: 255), gg, b, Image.eval(al, lambda v: int(v * .45))))
    tint = Image.merge("RGBA", (r.point(lambda v: 255 if v > 0 else 255), gg, b, al.point(lambda v: int(v * .45))))
    # channel colours: asphalt red, gravel green, trail blue, concrete (alpha only) white
    conc = Image.eval(al, lambda v: v)
    rgb = Image.merge("RGB", (Image.composite(Image.new("L", im.size, 255), r, Image.eval(Image.merge("RGB", (r, gg, b)).convert("L"), lambda v: 255 if v < 8 else 0)), gg, b))
    overlay = Image.merge("RGBA", (*rgb.split(), al.point(lambda v: int(v * .42))))
    im.alpha_composite(overlay)
d = ImageDraw.Draw(im, "RGBA")
font = ImageFont.truetype("arialbd.ttf", 13)
if not a.no_buildings:
    numbers = {b["id"]: b["number"] for b in idx["buildings"]}
    for rec in g["buildings"]:
        ring = rec[0][0]
        if any(box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3] for p in ring):
            d.line([P(p[0], p[1]) for p in ring] + [P(ring[0][0], ring[0][1])], fill=(255, 220, 60, 255), width=2)
            if rec[8] in numbers:
                cx = sum(p[0] for p in ring) / len(ring); cz = sum(p[1] for p in ring) / len(ring)
                d.text(P(cx, cz), str(numbers[rec[8]]), fill=(255, 240, 80, 255), font=font, stroke_width=2, stroke_fill="black")
if a.surfaces:
    colours = {"asphalt": (255, 60, 60), "gravel": (60, 220, 60), "trail": (70, 110, 255), "concrete": (240, 240, 240), "grass": (255, 0, 255)}
    for s in json.loads((HERE / "surfaces.json").read_text(encoding="utf8"))["surfaces"]:
        pts = [P(x, z) for x, z in s["points"]]
        d.polygon(pts, fill=(*colours[s["kind"]], 70), outline=(*colours[s["kind"]], 255))
if not a.no_panos:
    for p in idx["panoramas"]:
        if box[0] <= p["xz"][0] <= box[2] and box[1] <= p["xz"][1] <= box[3]:
            x, y = P(*p["xz"]); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(40, 110, 255, 255))
            d.text((x + 4, y - 7), p["id"][:5], fill="white", font=font, stroke_width=2, stroke_fill="black")
gs = a.grid
for gx in range(math.ceil(box[0] / gs) * int(gs), int(box[2]) + 1, int(gs)):
    x, _ = P(gx, 0); d.line([(x, 0), (x, im.height)], fill=(255, 255, 255, 50)); d.text((x + 2, 2), str(gx), fill="white", font=font, stroke_width=2, stroke_fill="black")
for gz in range(math.ceil(box[1] / gs) * int(gs), int(box[3]) + 1, int(gs)):
    _, y = P(0, gz); d.line([(0, y), (im.width, y)], fill=(255, 255, 255, 50)); d.text((2, y + 1), str(gz), fill="white", font=font, stroke_width=2, stroke_fill="black")
im.convert("RGB").save(a.out, quality=90)
print(a.out, im.size, source)
