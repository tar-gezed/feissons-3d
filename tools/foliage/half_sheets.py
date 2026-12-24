"""Half-size copies of the tree images, for the profiles with `bakedTrees.half` (phones, integrated GPUs).

  python tools/foliage/half_sheets.py        (after pack_trees.py)

Every tree_*.webp and flowers*.webp of assets/textures gives a *_half.webp: a quarter of the video memory, a third of the download.
The views of the impostor sheets are 170 pixels wide, hence exactly 85 here.
The stamp of the light bake and the hashes of the assets are brought up to date.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

TEX = Path(__file__).resolve().parents[2] / "assets/textures"


def halve(a):
    """Mean of each block of 2 x 2 pixels, the covered ones only: no dark rim round the leaves."""
    h, w, n = a.shape
    blocks = a.reshape(h // 2, 2, w // 2, 2, n).astype(np.float64)
    if n < 4:
        return blocks.mean((1, 3))
    alpha = blocks[..., 3:] + 1e-3
    return np.dstack([(blocks[..., :3] * alpha).sum((1, 3)) / alpha.sum((1, 3)), blocks[..., 3].mean((1, 3))])


if __name__ == "__main__":
    before = after = 0
    for path in sorted([*TEX.glob("tree_*.webp"), *TEX.glob("flowers*.webp")]):
        if path.stem.endswith("_half") or path.stem.startswith("tree_card_broad"):  # hedges of the desktop profiles only
            continue
        image = Image.open(path)
        small = Image.fromarray((halve(np.asarray(image)) + 0.5).astype(np.uint8), image.mode)
        out = path.with_name(path.stem + "_half.webp")
        small.save(out, quality=74, method=6, alpha_quality=75, exact=True)
        before += path.stat().st_size
        after += out.stat().st_size
    print(f"{before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")
    sys.path.insert(0, str(TEX.parents[1] / "scripts"))
    import build_assets as ba
    ba._ensure_heavy_deps()
    ba.stamp_light_bake("trees", list(TEX.glob("tree_impostor_*.webp")), "tools/foliage/bake_trees.py then pack_trees.py")
    ba.refresh_metadata_hashes()
