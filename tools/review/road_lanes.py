"""Place across the lanes of the village (assets/textures/road_lanes.webp), read by asphaltColor() of src/shaders/asphalt.glsl.

    python tools/review/road_lanes.py

Asphalt wears along the way: cracks that follow the lane, smoother bands under the wheels. The mask of the surfaces does not say
which way a lane goes. This map does, 2 pixels per metre on the box of ignRoadVillage.webp. Upper half:
    red    metres to the right of the middle of the lane, from -4 (0) to 4 (255);
    green  how sure it is: 1 on a lane, 0 in yards, on gravel and where two lanes meet at an angle;
    blue   metres along the lane, up and down between 0 and 16.
Lower half: rise of the coat towards x (red) and z (green), from -0.4 to 0.4, read on the ground of the built village (dist/) and
smoothed along the lane. The LiDAR leaves waves of 5 cm every 4 m on every road, which the low sun turned into dark ripples.
The middle comes from the roads of BD TOPO (metadata.json), set again between the edges of the asphalt every metre.
Run after surfaces.py when a lane has moved, and after a change of the relief under one.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from pages import village
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, median_filter

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"
OUT = ASSETS / "textures" / "road_lanes.webp"
BOX, SCALE, REACH = (-480, -360, 410, 450), 2, 4.0
TURN, STEEP = 16.0, 0.4  # metres along the lane from black to white; rise over run of black and white
ACROSS = 1.2  # metres on each side of the middle where the crossfall is read


def centred(points, cover):
    """The line, a point per metre, moved to the middle of the asphalt; its half width at each point."""
    legs = np.linalg.norm(np.diff(points, axis=0), axis=1)
    along = np.concatenate([[0], np.cumsum(legs)])
    if along[-1] < 3:
        return None
    s = np.linspace(0, along[-1], max(4, int(along[-1])))
    line = np.stack([gaussian_filter1d(np.interp(s, along, points[:, k]), 2.0, mode="nearest") for k in (0, 1)], 1)
    way = np.gradient(line, axis=0)
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)
    right = np.stack([-way[:, 1], way[:, 0]], 1)
    reach = np.arange(-5, 5.01, 0.25)
    at = line[:, None] + reach[None, :, None] * right[:, None]
    on = map_coordinates(cover, [(at[..., 1] - BOX[1]) * 4, (at[..., 0] - BOX[0]) * 4], order=1) > 0.5
    edges = np.full((len(line), 2), np.nan)
    for i, row in enumerate(on):
        inside = np.flatnonzero(row)
        if len(inside) == 0:
            continue
        start = inside[np.argmin(np.abs(reach[inside]))]
        a = b = start
        while a > 0 and row[a - 1]:
            a -= 1
        while b < len(row) - 1 and row[b + 1]:
            b += 1
        # A yard that opens on the lane says nothing about its edge.
        edges[i] = [reach[a] if a > 0 else np.nan, reach[b] if b < len(row) - 1 else np.nan]
    if np.isfinite(edges).all(1).sum() < 3:
        return None
    index = np.arange(len(line))
    for k in (0, 1):
        ok = np.isfinite(edges[:, k])
        edges[:, k] = gaussian_filter1d(median_filter(np.interp(index, index[ok], edges[ok, k]), 13, mode="nearest"), 4, mode="nearest")
    return line + right * edges.mean(1, keepdims=True)


def rises(lines):
    """Rise of the coat towards x and z at each point of each line."""
    ways = [np.gradient(line, axis=0) for line in lines]
    ways = [way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6) for way in ways]
    rights = [np.stack([-way[:, 1], way[:, 0]], 1) for way in ways]
    spots = np.concatenate([line + side * right for line, right in zip(lines, rights) for side in (-ACROSS, 0, ACROSS)])
    with village() as page:
        levels = np.array(page.evaluate("spots => spots.map(([x, z]) => alpine.ground(x, z))", spots.tolist()))
    out, start = [], 0
    for line, way, right in zip(lines, ways, rights):
        left, middle, other = levels[start:start + 3 * len(line)].reshape(3, -1)
        start += 3 * len(line)
        run = np.maximum(np.linalg.norm(np.gradient(line, axis=0), axis=1), 1e-3)
        climb = np.gradient(gaussian_filter1d(middle, 4, mode="nearest")) / run
        fall = gaussian_filter1d(median_filter((other - left) / (2 * ACROSS), 7, mode="nearest"), 4, mode="nearest")
        out.append(way * climb[:, None] + right * fall[:, None])
    return out


def main():
    surfaces = np.asarray(Image.open(ASSETS / "textures" / "ignRoadVillage.webp"))
    cover = surfaces[..., 0].astype(np.float32) / 255
    roads = json.loads((ASSETS / "data" / "metadata.json").read_text(encoding="utf8"))["roads"]
    w, h = (BOX[2] - BOX[0]) * SCALE, (BOX[3] - BOX[1]) * SCALE
    gx, gz = np.meshgrid((np.arange(w) + 0.5) / SCALE + BOX[0], (np.arange(h) + 0.5) / SCALE + BOX[1])
    best, second, side = np.full((h, w), 99.0), np.full((h, w), 99.0), np.zeros((h, w))
    way = np.zeros((h, w, 2))
    along, rise = np.zeros((h, w)), np.zeros((h, w, 2))
    traces = [np.array(points)[:, :2] for kind, _width, points, *_ in roads if kind == 0]
    lines = [centred(p, cover) for p in traces if ((p > [BOX[0], BOX[1]]) & (p < [BOX[2], BOX[3]])).all(1).any()]
    lines = [line for line in lines if line is not None]
    for line, climbs in zip(lines, rises(lines)):
        done = 0.0
        for a, b, ga, gb in zip(line[:-1], line[1:], climbs[:-1], climbs[1:]):
            x0, x1 = sorted((a[0], b[0]))
            z0, z1 = sorted((a[1], b[1]))
            i0, i1 = (int(np.clip((v - BOX[0]) * SCALE, 0, w)) for v in (x0 - 6, x1 + 6))
            j0, j1 = (int(np.clip((v - BOX[1]) * SCALE, 0, h)) for v in (z0 - 6, z1 + 6))
            if i1 <= i0 or j1 <= j0:
                continue
            d = b - a
            length = np.hypot(*d)
            if length < 1e-6:
                continue
            d /= length
            px, pz = gx[j0:j1, i0:i1] - a[0], gz[j0:j1, i0:i1] - a[1]
            t = np.clip(px * d[0] + pz * d[1], 0, length)
            away = np.hypot(px - t * d[0], pz - t * d[1])
            cross = pz * d[0] - px * d[1]
            box = np.s_[j0:j1, i0:i1]
            closer = away < best[box]
            # The place beaten by a segment that goes another way counts as the second lane.
            turned = np.abs(way[box][..., 0] * d[1] - way[box][..., 1] * d[0]) > 0.34
            second[box] = np.where(closer & turned, np.minimum(second[box], best[box]), np.where(~closer & turned, np.minimum(second[box], away), second[box]))
            best[box] = np.where(closer, away, best[box])
            side[box] = np.where(closer, np.sign(cross) * away, side[box])
            way[box] = np.where(closer[..., None], d, way[box])
            along[box] = np.where(closer, done + t, along[box])
            rise[box] = np.where(closer[..., None], ga + (gb - ga) * (t / length)[..., None], rise[box])
            done += length
    paved = cv2.resize(cover, (w, h), interpolation=cv2.INTER_AREA)
    sure = np.clip((REACH - 0.3 - best) / 0.8, 0, 1) * np.clip((second - best - 0.4) / 2.0, 0, 1)
    sure *= np.clip((gaussian_filter(paved, 1.0) - 0.3) / 0.4, 0, 1)
    sure = gaussian_filter(sure, 0.8)
    # Written a little beyond the lanes, for the coarser levels of the texture.
    keep = cv2.dilate((sure > 0.01).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    image = np.zeros((2 * h, w, 3), np.uint8)
    there = np.abs((along + TURN) % (2 * TURN) - TURN) / TURN
    smooth = [gaussian_filter(rise[..., k], 1.0) for k in (0, 1)]
    for row, channel, value, rest in ((0, 0, side / REACH * 0.5 + 0.5, 0.5), (0, 1, sure, 0), (0, 2, there, 0),
                                      (1, 0, smooth[0] / STEEP * 0.5 + 0.5, 0.5), (1, 1, smooth[1] / STEEP * 0.5 + 0.5, 0.5)):
        image[row * h:(row + 1) * h, :, channel] = np.clip(np.round(np.where(keep, value, rest) * 255), 0, 255)
    Image.fromarray(image).save(OUT, lossless=True, method=6)
    print(f"{OUT.relative_to(ROOT)}: {w} x {2 * h}, {OUT.stat().st_size / 1024:.0f} KB, {(sure > 0.5).sum() / SCALE**2:.0f} m2 of lanes")
    sys.path.insert(0, str(ROOT / "scripts"))
    import build_assets

    build_assets.refresh_metadata_hashes()


if __name__ == "__main__":
    main()
