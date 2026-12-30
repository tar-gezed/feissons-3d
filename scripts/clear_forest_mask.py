"""Clearings in the forest masks of the ground, read on the IGN LiDAR HD canopy height model.

  python scripts/clear_forest_mask.py      (then `npm run build`, which updates the hashes)

The forest polygons of the BD TOPO take in clearings, where the ground was drawn as the dark floor of a wood without a
tree on it. In landCore.webp and landVillage.webp the forest (red) goes down to the share of canopy over 2 m around
each point, and the meadow (green) takes what it leaves. The trees do not read these masks. Safe to run again.

Source: IGN LiDAR HD, MNH (Licence Ouverte 2.0), WMS of data.geopf.fr, kept in ../Feissons-3D-external-data/lidar-hd/.
"""
import json
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

REPO = Path(__file__).resolve().parents[1]
STORE = REPO.parent / "Feissons-3D-external-data" / "lidar-hd"
EAST, NORTH = 978100, 6492000  # Lambert 93 of the origin of the scene
REACH = 7.0  # metres around a point


def canopy(name, box, width, height):
    path = STORE / f"mnh-{name}.npy"
    if not path.exists():
        STORE.mkdir(parents=True, exist_ok=True)
        x0, z0, x1, z1 = box
        url = ("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154"
               "&LAYERS=IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&FORMAT=image/x-bil;bits=32"
               f"&BBOX={x0 + EAST},{NORTH - z1},{x1 + EAST},{NORTH - z0}&WIDTH={width}&HEIGHT={height}")
        raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=170).read()
        np.save(path, np.frombuffer(raw, "<f4").reshape(height, width))
    return np.load(path)


def main():
    boxes = json.loads((REPO / "assets/data/metadata.json").read_text(encoding="utf8"))["texturesBox"]
    for key, name in (("landCore", "core"), ("landVillage", "land-village")):
        path = REPO / f"assets/textures/{key}.webp"
        mask = np.asarray(Image.open(path).convert("RGB")).astype(float) / 255
        height, width = mask.shape[:2]
        top = canopy(name, boxes[key], width, height)
        metres = (boxes[key][2] - boxes[key][0]) / width
        share = nd.gaussian_filter(((top > 2) & (top < 60)).astype(float), REACH / metres)
        wood = np.clip((share - 0.08) / 0.27, 0, 1)
        wood = wood * wood * (3 - 2 * wood)
        forest = np.minimum(mask[..., 0], wood)
        cleared = mask[..., 0] - forest
        mask[..., 1] = np.maximum(mask[..., 1], cleared)
        mask[..., 0] = forest
        Image.fromarray(np.round(mask * 255).astype(np.uint8)).save(path, lossless=True, method=6)
        print(f"{key}: {(cleared > 0.5).mean():.1%} cleared, {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
