"""Orthophoto crops in the scene frame.

Sources, best first:
  - cache/ortho-villard-sud.jpg: IGN BD ORTHO (HR.ORTHOIMAGERY.ORTHOPHOTOS, data.geopf.fr WMS, Licence Ouverte),
    Lambert-93 box 977910,6491580 - 978440,6491770 at 0.20 m, i.e. the lower Villard, which the embedded
    reference does not cover.
  - the "reference" orthophoto (village box, 0.25 m), formerly embedded in the application and kept in
    reference-ortho.jpg since tools/perf/pack_payload.py baked the only texture the page derived from it.
"""
import base64, io, json
from functools import lru_cache
from PIL import Image
from common import HERE, HTML, FRAME, geography, html_block

Image.MAX_IMAGE_PIXELS = None
VILLARD_L93 = (977910, 6491580, 978440, 6491770)
VILLARD_BOX = (VILLARD_L93[0] - FRAME["x"], FRAME["north"] - VILLARD_L93[3], VILLARD_L93[2] - FRAME["x"], FRAME["north"] - VILLARD_L93[1])


@lru_cache(maxsize=1)
def _reference():
    textures = json.loads(html_block(HTML.read_bytes(), "orthophotos"))
    if "reference" not in textures:
        return Image.open(HERE / "reference-ortho.jpg").convert("RGB")
    return Image.open(io.BytesIO(base64.b64decode(textures["reference"].split(",", 1)[1]))).convert("RGB")


@lru_cache(maxsize=1)
def _villard():
    return Image.open(HERE / "cache" / "ortho-villard-sud.jpg").convert("RGB")


def _cut(im, tb, box, scale):
    sx, sz = im.width / (tb[2] - tb[0]), im.height / (tb[3] - tb[1])
    c = im.crop((round((box[0] - tb[0]) * sx), round((box[1] - tb[1]) * sz), round((box[2] - tb[0]) * sx), round((box[3] - tb[1]) * sz)))
    return c.resize((round((box[2] - box[0]) * scale), round((box[3] - box[1]) * scale)), Image.Resampling.BICUBIC)


def inside(tb, box):
    return tb[0] <= box[0] and tb[1] <= box[1] and tb[2] >= box[2] and tb[3] >= box[3]


def ortho_crop(box, scale):
    """Return (image, source) for box=[xmin,zmin,xmax,zmax] in scene metres at `scale` px/m."""
    vb = geography()["texturesBox"]["village"]
    if inside(vb, box):
        return _cut(_reference(), vb, box, scale), "embedded reference 0.25 m"
    if inside(VILLARD_BOX, box):
        return _cut(_villard(), VILLARD_BOX, box, scale), "IGN BD ORTHO 0.20 m (cache)"
    # Mixed coverage: paste whatever each source knows.
    out = Image.new("RGB", (round((box[2] - box[0]) * scale), round((box[3] - box[1]) * scale)), "#202020")
    for im, tb in ((_reference(), vb), (_villard(), VILLARD_BOX)):
        part = [max(box[0], tb[0]), max(box[1], tb[1]), min(box[2], tb[2]), min(box[3], tb[3])]
        if part[0] < part[2] and part[1] < part[3]:
            out.paste(_cut(im, tb, part, scale), (round((part[0] - box[0]) * scale), round((part[1] - box[1]) * scale)))
    return out, "mixed"
