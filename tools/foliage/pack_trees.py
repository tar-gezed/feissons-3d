"""Packs the Blender renders of bake_trees.py for the page (src/foliage/impostors.js, treeModels.js).

  python tools/foliage/pack_trees.py IMPOSTOR_DIR MESH_DIR [names]      (meshes of orchard_models.py; no name: every tree)

Writes assets/textures/tree_impostor_<layer>.webp (12 x 12 views, colour = sRGB(radiance / SCALE), alpha),
tree_impostor_sky_<n>.webp (share of that radiance that comes from the sky, three species per image),
assets/data/tree-models*.bin.gz (close meshes and shadow casters). Then run half_sheets.py.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import model_files  # noqa: E402
import tree_models as tm  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "assets/textures"
IMP, MESHES = Path(sys.argv[1]), Path(sys.argv[2])
GRID, CELL, SIZE, SCALE = 12, 170, 2048, 0.75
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


def impostors(layers):
    skies = {}
    for k in layers:
        sp = tm.SPECIES[k]
        sheet = np.zeros((SIZE, SIZE, 4), np.float32)
        ratio = np.full((SIZE, SIZE), 0.5, np.float32)
        for j in range(GRID):
            for i in range(GRID):
                sun, sky = (read(IMP / f"{sp['name']}_{s}_{i:02d}_{j:02d}.png") for s in ("sun", "sky"))
                a = sky[..., 3]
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
        Image.fromarray(u8(img), "RGBA").save(p, quality=70, method=6, alpha_quality=60, exact=True)
        cov = sheet[..., 3] > 0.5
        print(p.name, p.stat().st_size // 1024, "KB  p99 radiance", np.percentile(sheet[..., :3][cov], 99).round(3), "mean", sheet[..., :3][cov].mean(0).round(3), "sky", ratio[cov].mean().round(2), flush=True)
        path = TEX / f"tree_impostor_sky_{k // 3}.webp"
        if path not in skies:
            skies[path] = np.array(Image.open(path)) if path.exists() else np.zeros((SIZE // 2, SIZE // 2, 3), np.uint8)
        skies[path][..., k % 3] = u8(cv2.resize(ratio, (SIZE // 2, SIZE // 2), interpolation=cv2.INTER_AREA))
    for path, sky in skies.items():
        Image.fromarray(sky, "RGB").save(path, quality=72, method=6)


def steps(a, kind):
    """Each column apart, as the steps from one value to the next: they repeat along a branch, and pack much smaller."""
    a = a.astype(np.int64).reshape(len(a), -1)
    return np.diff(a, axis=0, prepend=0).T.astype(kind).tobytes()  # wraps round, as the sums of the page do


def meshes(layers):
    """Writes the meshes of orchard_models.py and wild_models.py at their place, the other trees stay as they are."""
    from wild_models import LEVELS
    species = model_files.load()
    species += [None] * (len(tm.SPECIES) - len(species))
    for k in layers:
        sp = tm.SPECIES[k]
        entry = dict(name=sp["name"], kind=sp["kind"])
        if sp["kind"] in LEVELS:
            entry["round"] = LEVELS[sp["kind"]]["round"]
        for lod in ("near", "mid", "cast"):
            m = np.load(MESHES / f"{sp['name']}_{lod}.npz")
            entry["width"] = round(float(m["width"]), 3)
            assert abs(m["p"]).max() < 1.25, "outside the stored box"
            index = m["f"].astype(np.int64).ravel()
            # Steps of a millimetre near the camera, of two beyond, and colours in 1/63: nothing to see, a third less to download.
            # The page finds the normals from the surface (surfaceNormals() of bakedTrees.js).
            grain = 8191 if lod == "near" else 4095
            entry[lod] = dict(
                vertices=len(m["p"]), indices=int(index.size), wide=1,
                position=steps(np.round(m["p"] / 1.25 * grain) * (32764 // grain), "<i2"),
                uv=steps(np.round(np.where(m["c"][:, 2:3] > 0.9, np.clip(m["uv"] / UV_SCALE, 0, 1), m["uv"]) * 65535), "<u2"),
                color=steps(np.round(np.round(np.clip(m["c"], 0, 1) * 63) * 255 / 63), "u1"),
                wood=steps(np.round(np.clip(m["r"] / WOOD_MAX, 0, 1) ** 0.5 * 255), "u1"),
                index=steps(index, "<i4"))
        print(sp["name"], entry["width"], {k: entry[k]["indices"] // 3 for k in ("near", "mid", "cast")}, flush=True)
        species[k] = entry
    model_files.save(species)


names = sys.argv[3:]
layers = [k for k, sp in enumerate(tm.SPECIES) if not names or sp["name"] in names]
impostors(layers)
meshes(layers)

sys.path.insert(0, str(ROOT / "scripts"))
import build_assets as ba  # noqa: E402

ba._ensure_heavy_deps()
# The impostors carry the light of the scene's sun: npm test fails if it moves without a new bake.
ba.stamp_light_bake("trees", list(TEX.glob("tree_impostor_*.webp")), "tools/foliage/bake_trees.py then pack_trees.py")
ba.refresh_metadata_hashes()
