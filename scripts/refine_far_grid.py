"""Gives the mountains seen from the village their real crests: the far grid had been smoothed, by up to 106 m.

  python scripts/refine_far_grid.py       then build_assets.py --bake-alpine, bake_relief.py --relief, bake_ortho.py

Rewrites assets/data/terrain/terrain.far.bin.gz (same box, same 90 m step) inside the box of the heights of
scripts/fetch_ortho.py; over the last 2 km they melt into the former grid.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as ba  # noqa: E402
from fetch_ortho import BOXES, SIZE, STORE  # noqa: E402

ba._ensure_heavy_deps()


def main():
    path = ba.DATA_DIR / "metadata.json"
    meta = json.loads(path.read_text(encoding="utf-8"))
    entry, grid = meta["terrain"]["far"], ba._load_terrain_grid(meta["terrain"], "far")
    x0, z0, x1, z1 = grid["box"]
    bx0, bz0, bx1, bz1 = BOXES["far"]
    cell = (bx1 - bx0) / SIZE
    x, z = np.meshgrid(np.linspace(x0, x1, grid["w"]), np.linspace(z0, z1, grid["h"]))
    # Mean of the 20 m around each vertex: neither noise nor rounded crests.
    fine = cv2.GaussianBlur(np.load(STORE / "far-heights.npy") - 1200, (0, 0), 10 / cell)
    real = cv2.remap(fine, ((x - bx0) / cell - 0.5).astype(np.float32), ((z - bz0) / cell - 0.5).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    inside = np.clip(np.minimum.reduce([x - bx0, bx1 - x, z - bz0, bz1 - z]) / 2000, 0, 1)
    share = inside * inside * (3 - 2 * inside)
    heights = grid["heights"] + (real - grid["heights"]) * share
    print(f"  far grid: {np.abs(heights - grid['heights']).max():.0f} m at most, {np.abs(heights - grid['heights'])[share == 1].mean():.1f} m on average")
    raw = ba.encode_grad_raw(np.rint((heights + entry["offset"]) * entry["scale"]).astype(np.int64))
    entry["gzByteLength"] = len(ba.write_gz_binary(ba.TERRAIN_DIR / entry["file"], raw))
    entry["byteLength"] = len(raw)
    path.write_bytes(json.dumps(meta, separators=(",", ":"), sort_keys=True, ensure_ascii=False).encode("utf-8"))
    ba.refresh_metadata_hashes()


if __name__ == "__main__":
    main()
