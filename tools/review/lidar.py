"""Classified building returns of the IGN LiDAR HD survey, in the scene frame.

cache/village-*-roof-points.npz hold [x, z, y] rows (scene metres) of the points classified as building
(mission 21LHD5QL2, 2021-2022, Licence Ouverte) for the whole village.
"""
from functools import lru_cache
import numpy as np
from common import HERE


@lru_cache(maxsize=1)
def roof_points():
    parts = [np.load(f)["roof"] for f in sorted((HERE / "cache").glob("village-*-roof-points.npz"))]
    return np.concatenate(parts)


def points_in(box):
    p = roof_points()
    m = (p[:, 0] >= box[0]) & (p[:, 0] <= box[2]) & (p[:, 1] >= box[1]) & (p[:, 1] <= box[3])
    return p[m]


def height_image(box, scale, cell=None):
    """Top-down colour image of the highest building return per pixel, plus the height grid (NaN = none)."""
    from PIL import Image
    import cv2
    p = points_in(box)
    w, h = round((box[2] - box[0]) * scale), round((box[3] - box[1]) * scale)
    grid = np.full((h, w), np.nan, dtype="float32")
    if len(p):
        ix = np.clip(((p[:, 0] - box[0]) * scale).astype(int), 0, w - 1)
        iz = np.clip(((p[:, 1] - box[1]) * scale).astype(int), 0, h - 1)
        order = np.argsort(p[:, 2])
        grid[iz[order], ix[order]] = p[order, 2]
        r = max(1, int(scale * .22))
        filled = np.where(np.isnan(grid), -1e9, grid)
        filled = cv2.dilate(filled, np.ones((2 * r + 1, 2 * r + 1), np.uint8))
        grid = np.where(filled < -1e8, np.nan, filled)
    valid = ~np.isnan(grid)
    out = np.zeros((h, w, 3), np.uint8) + 24
    if valid.any():
        lo, hi = np.nanpercentile(grid, 1), np.nanpercentile(grid, 99.5)
        t = np.clip((grid - lo) / max(.1, hi - lo), 0, 1)
        col = cv2.applyColorMap((np.nan_to_num(t) * 255).astype(np.uint8), cv2.COLORMAP_TURBO)[:, :, ::-1]
        # 0.25 m contour bands make roof planes and ridges readable
        band = (np.floor(np.nan_to_num(grid) / .25) % 2).astype(bool)
        col = np.where(band[..., None], col, (col * .82).astype(np.uint8))
        out[valid] = col[valid]
    return Image.fromarray(out), grid
