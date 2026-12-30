"""Fit the edges of the village surface mask to the Savoie PCRS 5 cm (measurement only, no pixel is kept).

surfaces.py calls fit() on the traced mask. The traces give the network and the kinds; the photo gives the
edges, the driveways joining them and the two wheel tracks with their grass strip:

  1. around every trace, greenness and hue tell the road from the sward and the dry verges; the search
     band follows the new edge once;
  2. aprons touching the network grow within 20 m of the buildings, where the ground is neutral grey;
  3. under crowns the photo says nothing: the trace stays;
  4. asphalt is filled (cars, manholes, shadows), tracks are left as photographed.

  python tools/review/fit_surfaces.py OUT.png     preview of the fitted mask
"""
import sys

import cv2
import numpy as np
from shapely.geometry import Polygon

from pcrs import CACHE, pcrs_crop

PX = 4  # mask pixels per metre
TILE = 128  # metres
SOIL = 0.80  # hue (see features) over which bare ground is brown soil


def photo(box):
    """PCRS of the whole box at the mask resolution, area-averaged from 0.066 m."""
    x0, z0, x1, z1 = box
    kept = CACHE / f"mosaic-{PX}px.npy"
    if kept.exists():
        return np.load(kept).astype(np.float32)
    out = np.zeros(((z1 - z0) * PX, (x1 - x0) * PX, 3), np.float32)
    for z in range(z0, z1, TILE):
        for x in range(x0, x1, TILE):
            xe, ze = min(x + TILE, x1), min(z + TILE, z1)
            im = np.asarray(pcrs_crop([x, z, xe, ze], 16), np.float32)
            im = cv2.resize(im, ((xe - x) * PX, (ze - z) * PX), interpolation=cv2.INTER_AREA)
            out[(z - z0) * PX:(ze - z0) * PX, (x - x0) * PX:(xe - x0) * PX] = im
    np.save(kept, (out + .5).astype(np.uint8))
    return out


def features(rgb):
    """Chroma first (it survives shadows), then a softened luminance."""
    total = rgb.sum(-1) + 12
    r, g, b = (rgb[..., i] / total for i in range(3))
    return np.stack([(g - (r + b) / 2) * 60, (r - b) * 26, np.log(total / 300) * 1.1], -1).astype(np.float32)


def disc(metres):
    n = int(round(metres * PX)) * 2 + 1
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def fit(mask, box, buildings):
    M = mask.astype(np.float32) / 255
    rgb = photo(box)
    f = features(rgb)
    h, w = M.shape[:2]
    prior = M[..., 3]
    roofs = np.zeros((h, w), np.uint8)
    for b in buildings:
        poly = Polygon([(p[0], p[1]) for p in b[0][0]]).buffer(0.7, join_style=2)
        for part in getattr(poly, "geoms", [poly]):
            cv2.fillPoly(roofs, [np.round((np.array(part.exterior.coords) - box[:2]) * PX).astype(np.int32)], 1)
    free = 1 - roofs
    value = rgb.max(-1)
    # Crowns are dark, green and broken up by their own shadows; the sward is even.
    mean = cv2.GaussianBlur(value, (0, 0), 4)
    spread = np.sqrt(np.maximum(cv2.GaussianBlur(value * value, (0, 0), 4) - mean * mean, 0))
    green = cv2.GaussianBlur(f[..., 0], (0, 0), 4)
    crown = ((mean < 88) & (spread > 11.5) & (green > 3.2)) | (mean < 46)
    crown = cv2.morphologyEx(crown.astype(np.uint8), cv2.MORPH_OPEN, disc(1)) > 0

    trail = cv2.dilate((M[..., 2] > .5).astype(np.uint8), disc(1.5)) > 0
    # Wide patches of bare earth are vegetable gardens and yards, not paths: they stay as traced.
    beds = cv2.dilate(cv2.morphologyEx((M[..., 2] > .5).astype(np.uint8), cv2.MORPH_OPEN, disc(2.2)), disc(1)) > 0
    # A trace under or beside a crown stays unless the photo shows bare ground.
    shaded = (cv2.dilate(crown.astype(np.uint8), disc(2)) > 0) & (f[..., 0] > 2.2) & (mean < 100)
    tracks = cv2.dilate((M[..., 1] > .5).astype(np.uint8), disc(1.5)) > 0

    loose = tracks | trail
    # Greenness parts the road from the sward, in the sun and in the shade; the hue leaves out the
    # brown verges and dry grass, the brightness the piled stones along the asphalt.
    seen = np.clip((np.where(loose, 3.4, 3.0) - f[..., 0]) / 1.4, 0, 1)
    seen *= np.clip((np.where(loose, 2.2, 1.75) - f[..., 1]) / .6, 0, 1)
    seen *= np.where(loose, 1, np.clip((204 - value) / 8, 0, 1))
    seen = np.where(crown | shaded | beds, prior, seen)
    cover = prior.copy()
    for reach in (2.4, 1.6):
        road = (cover > .5).astype(np.uint8)
        near = np.where(trail, cv2.dilate(road, disc(.9)), cv2.dilate(road, disc(reach)))
        cover = np.where(near > 0, seen, 0)
        cover = np.where(roofs > 0, prior, cover)
        cover = cv2.GaussianBlur(cover, (0, 0), .8)

    # Aprons: neutral, light ground that touches the network, near the houses.
    yard = cv2.dilate(roofs, disc(14)) & free
    bare = ((np.abs(f[..., 0]) < .75) & (f[..., 1] < 1.35) & (f[..., 1] > -.9) & (value > 105) & (value < 222) & (yard > 0)).astype(np.uint8)
    bare = cv2.morphologyEx(cv2.morphologyEx(bare, cv2.MORPH_OPEN, disc(.9)), cv2.MORPH_CLOSE, disc(.5))
    n, lab, stats, _ = cv2.connectedComponentsWithStats((bare | (cover > .5)).astype(np.uint8), 4)
    grown = np.zeros(n, bool)
    grown[np.unique(lab[(prior > .5) & (cover > .5)])] = True
    grown[0] = False
    apron = bare.astype(bool) & grown[lab]
    cover = np.maximum(cover, cv2.GaussianBlur(apron.astype(np.float32), (0, 0), .9) * free)

    # Each pixel takes the kind of the closest trace.
    kinds = np.stack([M[..., 0], M[..., 1], M[..., 2], np.clip(prior - M[..., :3].sum(-1), 0, 1)], -1)
    label = np.where(prior > .5, kinds.argmax(-1) + 1, 0).astype(np.uint8)
    _, idx = cv2.distanceTransformWithLabels((label == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    table = np.zeros(idx.max() + 1, np.uint8)
    table[idx[label > 0]] = label[label > 0]
    kind = table[idx]
    kind = cv2.medianBlur(kind, 5)

    solid = np.isin(kind, (1, 4))
    full = cv2.morphologyEx(cover, cv2.MORPH_CLOSE, disc(1.1))
    full = cv2.morphologyEx(full, cv2.MORPH_OPEN, disc(.6))
    # A paver leaves smooth edges: the frayed ones come from the shader.
    full = np.clip((cv2.GaussianBlur(full, (0, 0), 2.4) - .5) * 2.2 + .5, 0, 1)
    cover = np.where(solid & (free > 0), full, cover)
    # Crumbs away from everything.
    n, lab, stats, _ = cv2.connectedComponentsWithStats((cover > .4).astype(np.uint8), 8)
    slabs = np.bincount(lab[kind == 4], minlength=n) > 4 * PX
    small = (stats[:, cv2.CC_STAT_AREA] < 30 * PX * PX) & ~slabs
    small[0] = False
    cover = np.where(small[lab], 0, cover)

    # Eaves reach past the footprints: a grey band along a wall that no trace asked for is roof, not ground.
    solid_ground = ((cover > .4) & (free > 0)).astype(np.uint8)
    broad = cv2.dilate(cv2.morphologyEx(solid_ground, cv2.MORPH_OPEN, disc(1.7)), disc(.5)) > 0
    beside = cv2.dilate(roofs, disc(3.2)) > 0
    cover = np.where(beside & (free > 0) & (prior < .5) & ~broad, 0, cover)
    # Brown patches are dug soil, not gravel.
    dug = ((cover > .4) & (kind == 2) & (prior < .5) & (free > 0)).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(dug, cv2.MORPH_OPEN, disc(.7)), 8)
    size = np.maximum(np.bincount(lab.ravel(), minlength=n), 1)
    warm = np.bincount(lab.ravel(), f[..., 1].ravel(), n) / size
    bright = np.bincount(lab.ravel(), value.ravel(), n) / size
    soil = (warm > SOIL) & (bright < 172) & (size > 6 * PX * PX)
    soil[0] = False
    kind = np.where(cv2.dilate(soil[lab].astype(np.uint8), disc(.9)) > 0, np.where(kind == 2, 3, kind), kind)

    out = np.zeros_like(M)
    for k in range(3):
        out[..., k] = cover * (kind == k + 1)
    out[..., 3] = cover
    return (out * 255 + .5).clip(0, 255).astype(np.uint8)


if __name__ == "__main__":
    from PIL import Image

    import surfaces

    traced, *_ = surfaces.build()
    fitted = fit(np.asarray(traced), surfaces.BOX, surfaces.geography()["buildings"])
    Image.fromarray(fitted, "RGBA").save(sys.argv[1])
