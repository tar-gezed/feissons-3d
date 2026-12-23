"""Packs the Blender renders of bake_trees.py for the page (src/foliage/impostors.js, treeModels.js).

  python tools/foliage/pack_trees.py IMPOSTOR_DIR CARD_DIR
  python tools/foliage/pack_trees.py IMPOSTOR_DIR MESH_DIR --orchard   (the fruit trees only, beside the files of the others)

Writes assets/textures/tree_impostor_<layer>.webp (12 x 12 views, colour = sRGB(radiance / SCALE), alpha),
tree_impostor_sky_<n>.webp (share of that radiance that comes from the sky, three species per image),
tree_card_<kind>[_normal].webp and assets/data/tree-models.bin.gz (close meshes and shadow casters).
"""
import gzip, json, struct, sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tree_models as tm  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "assets/textures"
IMP, CARDS = Path(sys.argv[1]), Path(sys.argv[2])
GRID, CELL, SIZE, SCALE = 12, 170, 2048, 0.75
FRUIT = next(k for k, sp in enumerate(tm.SPECIES) if sp["kind"] in ("cherry", "apple"))
UV_SCALE, WOOD_MAX = 16.0, 0.06  # bark coordinates and radius of the wood (share of the height), as in bakedTrees.js


def read(path):
    a = cv2.imread(str(path), -1)
    a = a.astype(np.float32) / (65535 if a.dtype == np.uint16 else 255)
    return a[..., [2, 1, 0, 3]] if a.shape[2] == 4 else a[..., ::-1]


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - 0.055)


def linear(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def bleed(rgb, a, steps=6):
    """Spread the colour of the covered pixels into the empty ones, so that mipmaps keep no dark rim."""
    w = np.clip(a, 0, 1)[..., None]
    acc, ww = rgb * w, w.copy()
    out, done = acc.copy(), ww.copy()
    k = 3
    for _ in range(steps):
        b, bw = cv2.blur(acc, (k, k)).reshape(acc.shape), cv2.blur(ww, (k, k)).reshape(ww.shape)
        m = np.clip(1 - done * 4, 0, 1)
        out += b * m
        done += bw * m
        k = k * 2 + 1
    mean = acc.sum((0, 1)) / max(w.sum(), 1e-6)
    return np.where(done > 1e-4, out / np.maximum(done, 1e-4), mean)


def u8(x):
    return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)


def impostors(first=0):
    ratios = []
    for k, sp in list(enumerate(tm.SPECIES))[first:]:
        sheet = np.zeros((SIZE, SIZE, 4), np.float32)
        ratio = np.full((SIZE, SIZE), 0.5, np.float32)
        for j in range(GRID):
            for i in range(GRID):
                sun, sky = (read(IMP / f"{sp['name']}_{s}_{i:02d}_{j:02d}.png") for s in ("sun", "sky"))
                a = sky[..., 3]
                if first:
                    # These trees keep the real light of the bake: Blender writes its PNGs with the sRGB curve.
                    for p in (sun, sky):
                        p[..., :3] = linear(p[..., :3])
                total = (sun[..., :3] + sky[..., :3]) * 2
                total = bleed(total, a)
                lum = np.array([0.2126, 0.7152, 0.0722])
                r = bleed(((sky[..., :3] * 2) @ lum)[..., None] / np.maximum(((sun[..., :3] + sky[..., :3]) * 2) @ lum, 1e-4)[..., None], a)[..., 0]
                y, x = j * CELL, i * CELL
                sheet[y:y + CELL, x:x + CELL, :3] = total
                sheet[y:y + CELL, x:x + CELL, 3] = a
                ratio[y:y + CELL, x:x + CELL] = r
        img = np.dstack([srgb(sheet[..., :3] / SCALE), sheet[..., 3]])
        p = TEX / f"tree_impostor_{k}.webp"
        Image.fromarray(u8(img), "RGBA").save(p, quality=70 if first else 80, method=6, alpha_quality=60 if first else 80, exact=True)
        cov = sheet[..., 3] > 0.5
        print(p.name, p.stat().st_size // 1024, "KB  p99 radiance", np.percentile(sheet[..., :3][cov], 99).round(3), "mean", sheet[..., :3][cov].mean(0).round(3), "sky", ratio[cov].mean().round(2), flush=True)
        ratios.append(cv2.resize(ratio, (SIZE // 2, SIZE // 2), interpolation=cv2.INTER_AREA))
    while len(ratios) % 3:
        ratios.append(np.zeros_like(ratios[0]))
    for n in range(0, len(ratios), 3):
        Image.fromarray(u8(np.dstack(ratios[n:n + 3])), "RGB").save(TEX / f"tree_impostor_sky_{(first + n) // 3}.webp", quality=72, method=6)


def willow_lock(w, h, k=4):
    """Lock of weeping willow lying along u, tip on the right: three thin shoots, narrow leaves that point down them."""
    rng = np.random.default_rng(11)
    img, a = np.zeros((h * k, w * k, 3), np.float32), np.zeros((h * k, w * k), np.float32)
    shoots = [(0.50, 0.10), (0.36, 0.13), (0.65, 0.12)]
    x = np.arange(0, w * k, 8)
    lines = [h * k * (y + d * np.sin(x / (w * k) * 2 * np.pi * rng.integers(3, 7) + rng.uniform(0, 6)) * 0.8) for y, d in shoots]
    for line in lines:
        pts = np.stack([x, line], 1).round().astype(np.int32)
        cv2.polylines(img, [pts], False, (0.12, 0.11, 0.035), 2 * k // 2)
        cv2.polylines(a, [pts], False, 1, 2 * k // 2)
    for _ in range(int(w / 3.1)):
        line = lines[rng.integers(3)]
        cx = rng.uniform(0, w * k)
        cy = np.interp(cx, x, line)
        long, slim, turn = h * k * rng.uniform(0.30, 0.52), h * k * rng.uniform(0.020, 0.034), rng.choice((-1, 1)) * rng.uniform(0.08, 0.62)
        t = np.linspace(0, 1, 9)
        bend = turn * (1 - 0.55 * t)
        ax = np.stack([cx + np.cumsum(np.cos(bend)) * long / 9, cy + np.cumsum(np.sin(bend)) * long / 9], 1)
        wide = slim * np.sin(np.pi * np.clip(t * 0.92 + 0.05, 0, 1)) ** 0.7
        off = np.stack([-np.sin(bend), np.cos(bend)], 1) * wide[:, None]
        poly = np.concatenate([ax + off, (ax - off)[::-1]]).round().astype(np.int32)
        tone = np.array([0.172, 0.200, 0.064]) * rng.uniform(0.62, 1.30) * (np.array([1.55, 1.15, 0.7]) if rng.random() < 0.12 else 1)
        cv2.fillPoly(img, [poly], tuple(float(c) for c in tone))
        cv2.fillPoly(a, [poly], 1)
        cv2.polylines(img, [ax.round().astype(np.int32)], False, tuple(float(c * 1.35) for c in tone), 1)
    a[:3 * k] = a[-3 * k:] = 0
    small = cv2.resize(np.dstack([img * a[..., None], a]), (w, h), interpolation=cv2.INTER_AREA)
    return np.dstack([bleed(small[..., :3] / np.maximum(small[..., 3:], 1e-3), small[..., 3]), small[..., 3]])


def cards():
    for kind in ("broad", "conifer", "larch"):
        S = 2048
        alb, nor = np.zeros((S, S, 4), np.float32), np.full((S, S, 3), (0.5, 0.5, 1.0), np.float32)
        n = 4 if kind == "broad" else 6
        for c in range(n):
            a, b = read(CARDS / f"{kind}_{c}_albedo.png"), read(CARDS / f"{kind}_{c}_normal.png")
            # The white-sky pass, relative to its open leaves: the inside of a cluster is darker.
            shade = read(CARDS / f"{kind}_{c}_shade.png")
            open_ = np.percentile(shade[a[..., 3] > 0.9][:, 1], 96)
            a[..., :3] *= 0.14 + 0.98 * np.clip(shade[..., 1:2] / open_, 0, 1.05) ** 3.4
            h, w = a.shape[:2]
            # uv origin at the bottom left of the atlas; the renders have their top row at -z, i.e. v = 0.
            x, v0 = (c % 2) * w, S // 16 + (c // 2) * h
            col, nn = bleed(a[..., :3], a[..., 3]), bleed(b[..., :3], b[..., 3])
            alb[v0:v0 + h, x:x + w] = np.dstack([col, a[..., 3]])
            nor[v0:v0 + h, x:x + w] = nn
        # Bark strip in the first sixteenth: vertical ridges and lichen.
        rng = np.random.default_rng(3)
        g = cv2.resize(rng.random((9, 160)).astype(np.float32), (S, S // 16), interpolation=cv2.INTER_CUBIC)
        g += 0.6 * cv2.resize(rng.random((26, 420)).astype(np.float32), (S, S // 16), interpolation=cv2.INTER_CUBIC)
        g = (g - g.min()) / np.ptp(g)
        base = np.array([0.115, 0.092, 0.070]) if kind == "broad" else np.array([0.120, 0.082, 0.060])
        alb[:S // 16, :, :3] = base * (0.45 + 1.1 * g[..., None])
        alb[:S // 16, :, 3] = 1
        gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)
        nor[:S // 16, :, 0] = np.clip(0.5 - gx * 0.8, 0, 1)
        if kind == "broad":
            alb[S // 32:S // 16] = willow_lock(S, S // 32)
            nor[S // 32:S // 16] = (0.5, 0.5, 1.0)
        img = np.dstack([srgb(alb[..., :3]), alb[..., 3]])
        p = TEX / f"tree_card_{kind}.webp"
        Image.fromarray(u8(img), "RGBA").save(p, quality=82, method=6, alpha_quality=80, exact=True)
        q = TEX / f"tree_card_{kind}_normal.webp"
        Image.fromarray(u8(cv2.resize(nor, (S // 2, S // 2), interpolation=cv2.INTER_AREA)), "RGB").save(q, quality=78, method=6)
        print(p.name, p.stat().st_size // 1024, q.stat().st_size // 1024, "KB")


def opaque_spots(count=24):
    """Places of the broadleaf atlas (uv) in the middle of a well-lit leaf, for the leaves drawn one by one."""
    im = np.asarray(Image.open(TEX / "tree_card_broad.webp").convert("RGBA")).astype(np.float32) / 255
    solid = cv2.erode(im[..., 3], np.ones((13, 13))) > 0.97
    solid[: SIZE // 16 + 8] = False
    y, x = np.nonzero(solid)
    lum = cv2.blur(im[..., 1], (9, 9))[y, x]
    keep = np.flatnonzero((lum > np.percentile(lum, 70)) & (lum < np.percentile(lum, 97)))
    keep = np.random.default_rng(4).choice(keep, count)
    return np.stack([(x[keep] + 0.5) / SIZE, (y[keep] + 0.5) / SIZE], 1)


def meshes():
    head, blob = [], b""

    def push(a):
        nonlocal blob
        blob += b"\0" * (-len(blob) % 4)
        at = len(blob)
        blob += a.tobytes()
        return at

    spots = opaque_spots()
    for sp in tm.SPECIES[:FRUIT]:
        entry = dict(name=sp["name"], kind={"conifer": "conifer", "broad": "broad", "larch": "larch"}[sp["kind"]], width=sp["width"])
        if sp["kind"] == "broad":
            lods = dict(near=tm.realtime_broad(sp, 4400, 0.50, 5, 0.0013, spots), mid=tm.realtime_broad(sp, 1700, 0.74, 3, 0.0026, spots), cast=tm.realtime_broad(sp, 210, 1.55, 3, 0.0040, spots))
        else:
            lods = dict(near=tm.realtime_conifer(sp, 1, 1.0, 6, dense=True), mid=tm.realtime_conifer(sp, 2, 1.12, 4), cast=tm.realtime_conifer(sp, 3, 1.2, 3))
        for lod, m in lods.items():
            nv = len(m["p"])
            entry[lod] = dict(
                vertices=nv, indices=int(m["f"].size),
                position=push(steps(np.round(np.clip(m["p"] / 1.25, -1, 1) * 32767), "<i2")),
                normal=push(steps(np.round(m["n"] * 127), "i1")),
                uv=push(steps(np.round(np.clip(m["uv"], 0, 1) * 65535), "<u2")),
                color=push(steps(np.round(np.clip(m["c"], 0, 1) * 255), "u1")),
                index=push(steps(m["f"].ravel(), "<u2")))
            assert nv < 65536
        print(sp["name"], {k: entry[k]["indices"] // 3 for k in lods}, "ao", lods["near"]["c"][:, 0].min().round(2), lods["near"]["c"][:, 0].mean().round(2))
        head.append(entry)
    h = json.dumps(dict(scale=1.25, steps=1, species=head), separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    raw = struct.pack("<I", len(h)) + h + blob
    p = ROOT / "assets/data/tree-models.bin.gz"
    p.write_bytes(gzip.compress(raw, 9, mtime=0))
    print(p.name, len(raw) // 1024, "->", p.stat().st_size // 1024, "KB")


def steps(a, kind):
    """Each column apart, as the steps from one value to the next: they repeat along a branch, and pack much smaller."""
    a = a.astype(np.int64).reshape(len(a), -1)
    return np.diff(a, axis=0, prepend=0).T.astype(kind)  # wraps round, as the sums of the page do


def orchard():
    """Adds the meshes of orchard_models.py after those of the other trees, which stay as they are."""
    p = ROOT / "assets/data/tree-models.bin.gz"
    raw = gzip.decompress(p.read_bytes())
    size = struct.unpack("<I", raw[:4])[0]
    head, blob = json.loads(raw[4:4 + size]), raw[4 + size:]
    old = head["species"][:FRUIT]
    plain = not head.get("steps")
    # Cut what an earlier run added.
    blob = blob[:max(m["index"] + m["indices"] * 2 for sp in old for m in (sp["near"], sp["mid"], sp["cast"]))]

    def push(a):
        nonlocal blob
        blob += b"\0" * (-len(blob) % 4)
        at = len(blob)
        blob += a.tobytes()
        return at

    if plain:
        # A file from before steps(): the same values, stored as steps.
        was, blob = blob, b""
        for m in (sp[lod] for sp in old for lod in ("near", "mid", "cast")):
            for key, kind, size in (("position", "<i2", 3), ("normal", "i1", 3), ("uv", "<u2", 2), ("color", "u1", 3), ("index", "<u2", 1)):
                count = m["indices"] if key == "index" else m["vertices"]
                m[key] = push(steps(np.frombuffer(was, kind, count * size, m[key]).reshape(count, size), kind))

    for sp in tm.SPECIES[FRUIT:]:
        entry = dict(name=sp["name"], kind=sp["kind"])
        for lod in ("near", "mid", "cast"):
            m = np.load(CARDS / f"{sp['name']}_{lod}.npz")
            entry["width"] = round(float(m["width"]), 3)
            assert abs(m["p"]).max() < 1.25, "outside the stored box"
            index = m["f"].astype(np.int64).ravel()
            # Steps of a millimetre near the camera, of two beyond, and colours in 1/63: nothing to see, a third less to download.
            # The page finds the normals from the surface (surfaceNormals() of bakedTrees.js).
            grain = 8191 if lod == "near" else 4095
            entry[lod] = dict(
                vertices=len(m["p"]), indices=int(index.size), wide=1,
                position=push(steps(np.round(m["p"] / 1.25 * grain) * (32764 // grain), "<i2")),
                uv=push(steps(np.round(np.where(m["c"][:, 2:3] > 0.9, np.clip(m["uv"] / UV_SCALE, 0, 1), m["uv"]) * 65535), "<u2")),
                color=push(steps(np.round(np.round(np.clip(m["c"], 0, 1) * 63) * 255 / 63), "u1")),
                wood=push(steps(np.round(np.clip(m["r"] / WOOD_MAX, 0, 1) ** 0.5 * 255), "u1")),
                index=push(steps(index, "<i4")))
        print(sp["name"], entry["width"], {k: entry[k]["indices"] // 3 for k in ("near", "mid", "cast")}, flush=True)
        old.append(entry)
    h = json.dumps(dict(scale=1.25, steps=1, species=old), separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    raw = struct.pack("<I", len(h)) + h + blob
    p.write_bytes(gzip.compress(raw, 9, mtime=0))
    print(p.name, len(raw) // 1024, "->", p.stat().st_size // 1024, "KB")


if "--orchard" in sys.argv:
    impostors(FRUIT)
    orchard()
else:
    if "--skip-impostors" not in sys.argv:
        impostors()
    cards()
    meshes()
    print("The fruit trees are gone from tree-models.bin.gz: run again with --orchard.")

sys.path.insert(0, str(ROOT / "scripts"))
import build_assets as ba  # noqa: E402

ba._ensure_heavy_deps()
if "--skip-impostors" not in sys.argv:
    # The impostors carry the light of the scene's sun: npm test fails if it moves without a new bake.
    ba.stamp_light_bake("trees", list(TEX.glob("tree_impostor_*.webp")), "tools/foliage/bake_trees.py then pack_trees.py")
ba.refresh_metadata_hashes()
