"""Rebuild the village surface mask (asphalt / gravel / track / concrete) and embed it.

The terrain shader reads one RGBA texture at 0.25 m per pixel: R = asphalt, G = gravel, B = earth track,
A = total coverage (A minus R+G+B is concrete). This script rebuilds it from three inputs:

  1. cache/ignRoadVillage-base.png   the mask as traced by the earlier road passes (village box, z <= 260);
  2. the embedded 1 m "ignRoadCore" mask, upsampled for the rows south of z = 260 (lower Villard);
  3. surfaces_auto.json (optional)    aprons detected on the PCRS by ground_auto.py, painted first;
  4. surfaces.json                    hand-traced polygons in scene metres, painted last, in order.

surfaces.json: {"surfaces": [{"kind": "asphalt|gravel|trail|concrete|grass", "points": [[x, z], ...],
"note": "..."}]}. "grass" erases. Polygons are antialiased (4x supersampling).

  python tools/review/surfaces.py            rebuild and embed
  python tools/review/surfaces.py --check    report the size only, do not write

The mask box is the JS constant `villageSurfaceBox`; the script fails if it does not match BOX.
"""
import base64, io, json, re, sys
from PIL import Image, ImageDraw
from common import HERE, HTML, geography, html_block, write_html

Image.MAX_IMAGE_PIXELS = None
BASE_BOX = (-480, -360, 410, 260)
BOX = (-480, -360, 410, 450)
PX = 4  # pixels per metre
KIND = {"asphalt": (255, 0, 0, 255), "gravel": (0, 255, 0, 255), "trail": (0, 0, 255, 255),
        "concrete": (0, 0, 0, 255), "grass": (0, 0, 0, 0)}


def _textures(text):
    return json.loads(html_block(text, "orthophotos"))


def _decode(url):
    return Image.open(io.BytesIO(base64.b64decode(url.split(",", 1)[1]))).convert("RGBA")


def current_mask():
    """The mask embedded right now, with its box."""
    text = HTML.read_bytes()
    m = re.search(rb"const villageSurfaceBox=\[([-\d., ]+)\]", text)
    box = tuple(float(v) for v in m[1].split(b",")) if m else tuple(geography()["texturesBox"]["ignRoadVillage"])
    return _decode(_textures(text)["ignRoadVillage"]), box


def build(auto_surfaces=True):
    text = HTML.read_bytes()
    textures = _textures(text)
    width, height = (BOX[2] - BOX[0]) * PX, (BOX[3] - BOX[1]) * PX
    mask = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    # 2. lower rows from the 1 m landscape mask, edges tightened after the bicubic enlargement
    core = _decode(textures["ignRoadCore"]); cb = geography()["texturesBox"]["ignRoadCore"]
    s = core.width / (cb[2] - cb[0])
    south = core.crop((round((BOX[0] - cb[0]) * s), round((BASE_BOX[3] - cb[1]) * s), round((BOX[2] - cb[0]) * s), round((BOX[3] - cb[1]) * s)))
    south = south.resize((width, (BOX[3] - BASE_BOX[3]) * PX), Image.Resampling.BICUBIC)
    south = Image.merge("RGBA", [c.point(lambda v: max(0, min(255, int((v - 128) * 2.6 + 128)))) for c in south.split()])
    mask.paste(south, (0, (BASE_BOX[3] - BOX[1]) * PX))
    # 1. the traced village mask
    base = Image.open(HERE / "cache" / "ignRoadVillage-base.png").convert("RGBA")
    assert base.size == ((BASE_BOX[2] - BASE_BOX[0]) * PX, (BASE_BOX[3] - BASE_BOX[1]) * PX), base.size
    mask.paste(base, (0, 0))
    # 3. hand-traced polygons
    surfaces = json.loads((HERE / "surfaces.json").read_text(encoding="utf8"))["surfaces"]
    auto = HERE / "surfaces_auto.json"
    if auto_surfaces and auto.exists():
        # PCRS-detected aprons (ground_auto.py) go first, so every hand-traced polygon still wins.
        surfaces = json.loads(auto.read_text(encoding="utf8"))["surfaces"] + surfaces
    ss = 4
    for surface in surfaces:
        pts = surface["points"]
        x0 = int((min(p[0] for p in pts) - BOX[0]) * PX) - 2; z0 = int((min(p[1] for p in pts) - BOX[1]) * PX) - 2
        x1 = int((max(p[0] for p in pts) - BOX[0]) * PX) + 3; z1 = int((max(p[1] for p in pts) - BOX[1]) * PX) + 3
        cover = Image.new("L", ((x1 - x0) * ss, (z1 - z0) * ss), 0)
        ImageDraw.Draw(cover).polygon([(((x - BOX[0]) * PX - x0) * ss, ((z - BOX[1]) * PX - z0) * ss) for x, z in pts], fill=255)
        cover = cover.resize((x1 - x0, z1 - z0), Image.Resampling.BOX)
        region = mask.crop((x0, z0, x1, z1))
        paint = Image.new("RGBA", region.size, KIND[surface["kind"]])
        mask.paste(Image.composite(paint, region, cover), (x0, z0))
    return mask, textures, text, len(surfaces)


def main():
    mask, textures, text, count = build()
    buffer = io.BytesIO(); mask.save(buffer, "PNG", optimize=True)
    url = "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode()
    print(f"mask {mask.size}, {count} traced polygons, PNG {len(buffer.getvalue()) // 1024} KB (was {len(textures['ignRoadVillage']) * 3 // 4 // 1024} KB)")
    if "--check" in sys.argv:
        return
    m = re.search(rb"const villageSurfaceBox=\[([-\d., ]+)\]", text)
    if not m or tuple(float(v) for v in m[1].split(b",")) != tuple(float(v) for v in BOX):
        raise SystemExit("villageSurfaceBox in the application does not match BOX")
    old = textures["ignRoadVillage"].encode()
    assert text.count(old) == 1
    write_html(text.replace(old, url.encode()))
    print("embedded")


if __name__ == "__main__":
    main()
