"""Fetches the aerial photographs and the heights of the mountains, kept outside the repository.

  python scripts/fetch_ortho.py

  {mid,far}.png           colours, for scripts/bake_ortho.py
  {mid,far}-heights.npy   altitudes, for scripts/refine_far_grid.py and scripts/bake_relief.py

Source: IGN BD ORTHO and RGE ALTI (Licence Ouverte 2.0), WMS of data.geopf.fr, in Lambert 93 (x = E - 978100, z = 6492000 - N).
"""
import io
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[1]
STORE = REPO.parent / "Feissons-3D-external-data" / "ortho-ign"
EAST, NORTH = 978100, 6492000  # Lambert 93 of the origin of the scene
# Boxes of the scene, x0 z0 x1 z1: the middle grid (11 km) and the mountains seen from the village (37 km).
BOXES = {"mid": (-6100, -6500, 4900, 4500), "far": (-18500, -19500, 18500, 17500)}
SIZE = 4096
PHOTO, HEIGHTS = "ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image/jpeg", "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&FORMAT=image/x-bil;bits=32"


def fetch(url):
    for wait in (5, 20, 60):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=170).read()
        except OSError as error:
            print(f"  {error}, retry in {wait} s", flush=True)
            time.sleep(wait)
    sys.exit("data.geopf.fr does not answer")


def tiles(box, layer, size):
    """The box in square tiles of `size` pixels: column, row and file of each."""
    x0, z0, x1, _ = box
    step = (x1 - x0) / (SIZE // size)
    for row in range(SIZE // size):
        for column in range(SIZE // size):
            west, north = x0 + column * step + EAST, NORTH - (z0 + row * step)
            yield column * size, row * size, fetch(
                "https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154"
                f"&LAYERS={layer}&BBOX={west},{north - step},{west + step},{north}&WIDTH={size}&HEIGHT={size}")


def main():
    STORE.mkdir(parents=True, exist_ok=True)
    for name, box in BOXES.items():
        path = STORE / f"{name}.png"
        if not path.exists():
            photo = Image.new("RGB", (SIZE, SIZE))
            for x, y, raw in tiles(box, PHOTO, 2048):
                photo.paste(Image.open(io.BytesIO(raw)).convert("RGB"), (x, y))
            photo.save(path)
            print(path, flush=True)
        path = STORE / f"{name}-heights.npy"
        if not path.exists():
            level = np.zeros((SIZE, SIZE), np.float32)
            for x, y, raw in tiles(box, HEIGHTS, 1024):
                level[y:y + 1024, x:x + 1024] = np.frombuffer(raw, "<f4").reshape(1024, 1024)
            np.save(path, level)
            print(path, flush=True)


if __name__ == "__main__":
    main()
