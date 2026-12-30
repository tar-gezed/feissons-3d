"""Rebuild the village surface mask (asphalt / gravel / track / concrete) and embed it.

The terrain shader reads one RGBA texture at 0.25 m per pixel: R = asphalt, G = gravel, B = earth track,
A = total coverage (A minus R+G+B is concrete). This script rebuilds it from three inputs:

  1. cache/ignRoadVillage-base.png   the mask as traced by the earlier road passes (village box, z <= 260);
  2. the embedded 1 m "ignRoadCore" mask, upsampled for the rows south of z = 260 (lower Villard);
  3. surfaces_auto.json (optional)    aprons detected on the PCRS by ground_auto.py, painted first;
  4. surfaces.json                    hand-traced polygons in scene metres, painted last, in order.

The edges are then fitted to the PCRS 5 cm photo (fit_surfaces.py): shifted roads, driveways, and the two
wheel tracks of the farm tracks with their grass strip.

tidy() then removes what the photo mistook for paving (edges of grey roofs, crumbs in the meadows) and lays earth
instead of grass where hardly any sky reaches the ground (alleys, undersides of barns, from ground_sky.webp).

surfaces.json: {"surfaces": [{"kind": "asphalt|gravel|trail|worn|concrete|soil|grass", "points": [[x, z], ...],
"note": "..."}]}. "grass" erases; "final": true applies the
polygon after the fit as well. Polygons are antialiased (4x supersampling).

  python tools/review/surfaces.py            rebuild and embed
  python tools/review/surfaces.py --check    verify villageSurfaceBox and report mask size, do not write
  python tools/review/surfaces.py --check --target src/world/grids.js
  python tools/review/surfaces.py --check --target dist/

The mask box is the JS constant `villageSurfaceBox`; the script fails if it does not match BOX.
"""
import argparse, base64, gzip, io, json, re, sys, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from common import HERE, HTML, ROOT, geography, html_block, write_html

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import _is_modular_html, _is_vite_dev_html, _read_html_snippet, is_http_url

Image.MAX_IMAGE_PIXELS = None
BASE_BOX = (-480, -360, 410, 260)
BOX = (-480, -360, 410, 450)
PX = 4  # pixels per metre
SKY_BOX = (-360, -265, 385, 450)  # VILLAGE_REGION (src/world/lighting.js)
FRESH_BOX = (-230, -150, 300, 350)  # where the PCRS photo was read for the age of the asphalt
KIND = {"asphalt": (255, 0, 0, 255), "gravel": (0, 255, 0, 255), "trail": (0, 0, 255, 255),
        "concrete": (0, 0, 0, 255), "tar": (204, 0, 0, 255), "grass": (0, 0, 0, 0),
        # A track half eaten by the turf: the shader draws the line between them with the tussocks.
        "worn": (0, 0, 102, 102),
        # Tilled earth: the three channels at once, which no border between two other materials gives.
        "soil": (85, 85, 85, 255)}
SURFACE_BOX_RE = rb"(?:export\s+)?(?:const|let|var)\s+villageSurfaceBox\s*=\s*\[([-\d.,\s]+)\]"
GRIDS_JS = ROOT / "src" / "world" / "grids.js"
ASSETS_DIR = ROOT / "assets"


def _textures(text):
    return json.loads(html_block(text, "orthophotos"))


def _decode(url_or_path):
    if url_or_path.startswith("data:"):
        return Image.open(io.BytesIO(base64.b64decode(url_or_path.split(",", 1)[1]))).convert("RGBA")
    p = ROOT / url_or_path.lstrip("/")
    return Image.open(p).convert("RGBA")


def _parse_surface_box(text: bytes):
    m = re.search(SURFACE_BOX_RE, text)
    if not m:
        return None
    return tuple(float(v) for v in m[1].split(b","))


def _is_built_dist_index(index_path: Path) -> bool:
    if not index_path.is_file():
        return False
    snippet = _read_html_snippet(index_path)
    return _is_modular_html(snippet) and not _is_vite_dev_html(snippet)


def _modular_grids_path(root: Path) -> Path:
    for candidate in (root / "src" / "world" / "grids.js", root / "world" / "grids.js"):
        if candidate.is_file():
            return candidate
    return GRIDS_JS


def _classify_target(target=None):
    if target is None:
        return "modular", GRIDS_JS
    if is_http_url(target):
        return "http", str(target)
    p = Path(target)
    if not p.exists():
        raise FileNotFoundError(f"Target not found: {p}")
    if p.is_dir():
        if (p / "chunks").is_dir() or ((p / "assets").is_dir() and _is_built_dist_index(p / "index.html")):
            return "dist", p
        return "modular", _modular_grids_path(p)
    if p.name == "index.html":
        if (p.parent / "chunks").is_dir() or ((p.parent / "assets").is_dir() and _is_built_dist_index(p)):
            return "dist", p.parent
        if _is_vite_dev_html(_read_html_snippet(p)):
            return "modular", _modular_grids_path(p.parent)
    if p.suffix.lower() == ".html":
        return "html", p
    return "modular", p


def _modular_geography():
    return json.loads((ASSETS_DIR / "data" / "metadata.json").read_text(encoding="utf8"))


def _modular_textures():
    return _modular_geography()["orthophotos"]


def current_mask(target=None):
    """The mask embedded right now, with its box."""
    mode, path = _classify_target(target)
    if mode == "html":
        text = path.read_bytes()
        box = _parse_surface_box(text)
        if box is None:
            box = tuple(geography()["texturesBox"]["ignRoadVillage"])
        return _decode(_textures(text)["ignRoadVillage"]), box
    if mode == "modular":
        box = _parse_surface_box(path.read_bytes()) if path.is_file() else None
        if box is None:
            box = tuple(_modular_geography()["texturesBox"]["ignRoadVillage"])
        return _decode(_modular_textures()["ignRoadVillage"]), box
    if mode == "dist":
        img = Image.open(path / "assets" / "textures" / "ignRoadVillage.webp").convert("RGBA")
        return img, tuple(float(v) for v in BOX)
    raise ValueError(f"Unsupported current_mask target: {target}")


def build(auto_surfaces=True, target=None):
    mode, path = _classify_target(target)
    if mode == "html":
        text = path.read_bytes()
        textures = _textures(text)
        geo = geography()
    elif mode == "modular":
        text = None
        textures = _modular_textures()
        geo = _modular_geography()
    else:
        raise ValueError(f"Cannot build mask directly for read-only target: {target}")
    width, height = (BOX[2] - BOX[0]) * PX, (BOX[3] - BOX[1]) * PX
    mask = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    # 2. lower rows from the 1 m landscape mask, edges tightened after the bicubic enlargement
    core = _decode(textures["ignRoadCore"]); cb = geo["texturesBox"]["ignRoadCore"]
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


def verify_surface_box(target=None):
    expected = tuple(float(v) for v in BOX)
    expected_size = ((BOX[2] - BOX[0]) * PX, (BOX[3] - BOX[1]) * PX)
    if target is None:
        if not GRIDS_JS.is_file():
            raise SystemExit("src/world/grids.js not found to verify villageSurfaceBox")
        box = _parse_surface_box(GRIDS_JS.read_bytes())
        if box != expected:
            raise SystemExit(f"villageSurfaceBox in {GRIDS_JS} does not match BOX ({box} != {expected})")
        return [str(GRIDS_JS)]

    mode, path = _classify_target(target)
    if mode in ("html", "modular"):
        box = _parse_surface_box(path.read_bytes())
        if box != expected:
            raise SystemExit(f"villageSurfaceBox in {path} does not match BOX ({box} != {expected})")
        return [str(path)]
    if mode == "dist":
        chunks = sorted((path / "chunks").glob("*.js"))
        if not chunks:
            raise SystemExit(f"No .js bundle found in {path / 'chunks'}")
        matched = False
        for chunk in chunks:
            raw = chunk.read_text(encoding="utf8", errors="ignore")
            if re.search(r"Vector4\(\s*-480\s*,\s*-360\s*,\s*410\s*,\s*450\s*\)", raw) or "-480,-360,410,450" in raw:
                matched = True
                break
        if not matched:
            raise SystemExit(f"Inlined Vector4(-480,-360,410,450) not found in {path / 'chunks'}")
        tex_path = path / "assets" / "textures" / "ignRoadVillage.webp"
        if not tex_path.is_file():
            raise SystemExit(f"Missing {tex_path}")
        with Image.open(tex_path) as im:
            if im.size != expected_size:
                raise SystemExit(f"{tex_path} size {im.size} != expected {expected_size}")
        return [str(chunks[0]), str(tex_path)]
    if mode == "http":
        base = path.split("#", 1)[0].split("?", 1)[0]
        if base.endswith(".html"):
            base = base.rsplit("/", 1)[0] + "/"
        elif not base.endswith("/"):
            base += "/"
        url = base + "assets/textures/ignRoadVillage.webp"
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = resp.read()
        with Image.open(io.BytesIO(data)) as im:
            if im.size != expected_size:
                raise SystemExit(f"{url} size {im.size} != expected {expected_size}")
        return [url]
    raise SystemExit(f"Unsupported target: {target}")


def tidy(mask, traced, buildings):
    """Drops what the photo mistook for a paved ground (edges of grey roofs beside their walls, crumbs in the meadows),
    and lays bare earth where hardly any sky reaches the ground: grass does not grow in the alleys nor under the barns."""
    from scipy import ndimage

    def fill(shapes):
        image = Image.new("L", mask.shape[1::-1], 0)
        for points in shapes:
            ImageDraw.Draw(image).polygon([((p[0] - BOX[0]) * PX, (p[1] - BOX[1]) * PX) for p in points], fill=1)
        return np.asarray(image).astype(bool)

    mask = mask.copy()
    houses = fill(b[0][0] for b in buildings)
    beside = ndimage.distance_transform_edt(~houses) < 1.9 * PX
    kept = fill(s["points"] for s in traced if s["kind"] != "grass")
    islands, count = ndimage.label(mask[..., 3] > 60)
    index = np.arange(count + 1)
    area = ndimage.sum(np.ones_like(islands), islands, index) / PX**2
    near = ndimage.mean(beside, islands, index)
    hand = ndimage.sum(kept, islands, index) > 0
    # Under the floors the mask does not matter: what is seen counts.
    drop = ~hand & ((area < 4) | (near > 0.8))
    drop[0] = False
    lost = drop[islands]
    mask[lost] = 0
    print(f"tidy: {int(drop.sum())} islands, {lost.sum() / PX**2:.0f} m2")
    # A bank carries no road and no gravel (steep_ground.py), unless the polygon says it does ("steep": broken stone).
    share = np.asarray(Image.open(HERE / "steep_ground.webp").convert("L").resize(mask.shape[1::-1], Image.Resampling.BICUBIC)) / 255
    share = share * ~ndimage.binary_dilation(fill(s["points"] for s in traced if s.get("steep")), iterations=2)
    paved = mask[..., 3].astype(float) - mask[..., 2]
    print(f"tidy: {(share * paved / 255).sum() / PX**2:.0f} m2 of paving taken off the banks")
    for k, part in ((0, mask[..., 0]), (1, mask[..., 1]), (3, paved)):
        mask[..., k] = np.round(mask[..., k] - share * part)
    sky = Image.open(ASSETS_DIR / "textures" / "ground_sky.webp").convert("L")
    x0, z0, x1, z1 = SKY_BOX
    sky = np.asarray(sky.resize(((x1 - x0) * PX, (z1 - z0) * PX), Image.Resampling.BICUBIC)).astype(float) / 255
    # Stored with 45 % of light sent back by the walls (src/bake/recordGround.js).
    seen = np.ones(mask.shape[:2])
    seen[(z0 - BOX[1]) * PX : (z1 - BOX[1]) * PX, (x0 - BOX[0]) * PX : (x1 - BOX[0]) * PX] = (sky - 0.45) / 0.55
    seen = ndimage.gaussian_filter(seen, 0.3 * PX)
    earth = np.clip((0.34 - seen) / 0.10, 0, 1) * (1 - mask[..., 3] / 255.0)
    mask[..., 2] = np.maximum(mask[..., 2], np.round(255 * earth))
    mask[..., 3] = np.minimum(255, mask[..., 3] + np.round(255 * earth))
    return mask


def resurfaced(mask):
    """Reads the age of the asphalt on the PCRS: the coat of the last years is dark (100 to 130 of brightness), the oldest nearly white (190).
    What lies in the shade (dark, or bluer than any coat) and the parked cars follow the nearest road seen in the sun. Written as up to one
    fifth of concrete mixed into the asphalt (terrainFrag.glsl), so that the edges of the roads keep their coverage."""
    from pcrs import pcrs_crop
    from scipy import ndimage

    x0, z0, x1, z1 = FRESH_BOX
    left, top = (x0 - BOX[0]) * PX, (z0 - BOX[1]) * PX
    part = mask[top : top + (z1 - z0) * PX, left : left + (x1 - x0) * PX]
    road = (part[..., 0] > 220) & (part[..., 3] > 220)
    seen = np.zeros((*road.shape, 3), np.float32)
    for z in range(z0, z1, 50):
        for x in range(x0, x1, 50):
            xe, ze = min(x + 50, x1), min(z + 50, z1)
            tile = np.asarray(pcrs_crop([x, z, xe, ze], 2 * PX), np.float32)
            seen[(z - z0) * PX : (ze - z0) * PX, (x - x0) * PX : (xe - x0) * PX] = tile.reshape((ze - z) * PX, 2, (xe - x) * PX, 2, 3).mean((1, 3))
    seen = np.stack([ndimage.median_filter(seen[..., k], 5) for k in range(3)], -1)
    light, blue = seen @ np.array([0.3, 0.59, 0.11]), seen[..., 2] / np.maximum(seen[..., 0], 1)
    sunny = ndimage.binary_opening(road & (light > 80) & (blue < 1.045) & (blue > 0.82), iterations=1)
    age = np.clip((180 - light) / (180 - 122), 0, 1)
    islands, _ = ndimage.label(sunny & (age > 0.6))
    small = np.bincount(islands.ravel()) < 12 * PX**2
    small[0] = False
    sunny &= ~small[islands]
    near = ndimage.distance_transform_edt(~sunny, return_distances=False, return_indices=True)
    age = np.where(sunny, age, age[near[0], near[1]])
    inside = np.maximum(ndimage.gaussian_filter(road.astype(np.float32), 1.6), 1e-3)
    age = ndimage.gaussian_filter(np.where(road, ndimage.median_filter(age, 5), 0), 1.6) / inside
    share = np.clip(age, 0, 1) * (part[..., 0] > 0) * (part[..., 0] == part[..., 3]) * (part[..., 1] == 0) * (part[..., 2] == 0)
    mask = mask.copy()
    mask[top : top + road.shape[0], left : left + road.shape[1], 0] = np.round(part[..., 0] * (1 - 0.2 * share))
    print(f"asphalt: {(road & (age > 0.5)).sum() / PX**2:.0f} m2 of recent coat out of {road.sum() / PX**2:.0f}")
    return mask


def main():
    ap = argparse.ArgumentParser(description="Rebuild or check the village surface mask and villageSurfaceBox.")
    ap.add_argument("--check", action="store_true", help="Report size and verify villageSurfaceBox without writing")
    ap.add_argument("--target", default=None, help="src/world/grids.js (default), src/, dist/, http:// URL, or archive Feissons-sur-Salins.html")
    args = ap.parse_args()

    mode, path = _classify_target(args.target)
    if mode in ("dist", "http"):
        if not args.check:
            raise SystemExit(f"Cannot write mask into read-only {mode} target: {args.target}")
        verified = verify_surface_box(args.target)
        print(f"checked {mode}: {', '.join(verified)}")
        return

    mask, textures, text, count = build(target=args.target)
    if mode == "modular":
        from fit_surfaces import fit  # needs OpenCV, the other modes do not

        mask = Image.fromarray(fit(np.asarray(mask), BOX, geography()["buildings"]), "RGBA")
        # Polygons marked "final" also overrule the photo.
        traced = json.loads((HERE / "surfaces.json").read_text(encoding="utf8"))["surfaces"]
        for surface in (t for t in traced if t.get("final")):
            # Drawn four times larger, then reduced: the edges run smoothly between two pixels of 25 cm.
            points = [((x - BOX[0]) * PX, (z - BOX[1]) * PX) for x, z in surface["points"]]
            left, top = (max(0, int(min(q[k] for q in points)) - 2) for k in (0, 1))
            right, low = (min(mask.size[k], int(max(q[k] for q in points)) + 3) for k in (0, 1))
            shape = Image.new("L", ((right - left) * 4, (low - top) * 4), 0)
            ImageDraw.Draw(shape).polygon([((x - left) * 4, (z - top) * 4) for x, z in points], fill=255)
            cover = shape.resize((right - left, low - top), Image.Resampling.BOX)
            region = mask.crop((left, top, right, low))
            # A plain colour pasted over an empty pixel keeps its full strength whatever the cover: the edge would run in steps of 25 cm.
            mask.paste(Image.composite(Image.new("RGBA", region.size, KIND[surface["kind"]]), region, cover), (left, top))
        mask = Image.fromarray(resurfaced(tidy(np.asarray(mask), traced, geography()["buildings"])), "RGBA")
    buffer = io.BytesIO()
    if mode == "html":
        mask.save(buffer, "PNG", optimize=True)
        prev_kb = len(textures["ignRoadVillage"]) * 3 // 4 // 1024
        fmt = "PNG"
    else:
        mask.save(buffer, "WEBP", lossless=True, exact=True, method=6)
        tex_file = ROOT / textures["ignRoadVillage"].lstrip("/")
        prev_kb = tex_file.stat().st_size // 1024 if tex_file.is_file() else 0
        fmt = "WebP"
    print(f"mask {mask.size}, {count} traced polygons, {fmt} {len(buffer.getvalue()) // 1024} KB (was {prev_kb} KB)")
    verify_surface_box(args.target)
    if args.check:
        return
    if mode == "html":
        url = "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode()
        old = textures["ignRoadVillage"].encode()
        assert text.count(old) == 1
        write_html(text.replace(old, url.encode()))
        print("embedded")
    else:
        out_path = ROOT / textures["ignRoadVillage"].lstrip("/")
        out_path.write_bytes(buffer.getvalue())
        print(f"wrote {out_path}")


if __name__ == "__main__":
    main()
