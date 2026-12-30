"""Bakes the ground textures of the full terrain shader (desktop profiles with terrainShaderMode "full").

  python scripts/bake_relief.py            # everything (about five minutes)
  python scripts/bake_relief.py --layers   # only the tiling layers
  python scripts/bake_relief.py --relief   # only the relief: other sun, other clouds

assets/textures/relief_{far,mid}.webp   4096 x 4096 over the boxes of scripts/fetch_ortho.py (37 km and 11 km), from the heights
    of the IGN: R, G = relief gradient missing from the mesh (x, z; 0.5 = none, slope 1 = 0.5), B = sun visibility,
    shadows of the clouds included (scripts/bake_sky.py).
assets/textures/ground_layer_{0..12}.webp   1024 x 1024 tiling layers, uploaded as one texture array:
    0 micro relief (gradient x, z, occlusion, tussocks)   1 large-scale tones (four independent noises)
    2 rock (tone, gradient u, v, occlusion)               3 forest canopy from above (tone, gradient x, z, height)
    4 sward, 2 m wide (tone, gradient x, z, share of dead straw)   5 roughcast wall (tone, gradient u, v, drips)
    6 board cladding, 2 m wide (tone, gradient u, 1 - gaps, knots)
    7 asphalt (aggregate, cracks, stains and patches, loose grit)
    8 crushed stone (tone, gradient x, gradient z, gaps)
    9 rubble masonry, 2.4 m wide (tone, gradient u, v, height)
    10 render pressed with the float, 1.1 m wide   11 render left as thrown, 0.95 m wide (height, gradient u, v, open hollows)
    12 broken face of a gneiss block, 1.1 m wide (tone, gradient u, v, lichen)

Re-run it whenever `build_assets.py --bake-alpine` must be: relief or sun change.
"""
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_assets as ba  # noqa: E402
from fetch_ortho import BOXES, SIZE, STORE  # noqa: E402

ba._ensure_heavy_deps()

TEX = ba.TEX_DIR


def u8(a):
    return np.clip(np.rint(np.asarray(a) * 255), 0, 255).astype(np.uint8)


def save(name, channels, quality):
    img = np.dstack([u8(c) for c in channels])
    p = TEX / name
    Image.fromarray(img, "RGBA" if img.shape[2] == 4 else "RGB").save(p, "WEBP", quality=quality, method=6, exact=True, alpha_quality=90)
    print(f"  {name}: {p.stat().st_size / 1024:.0f} KB", flush=True)


# ---------------------------------------------------------------- tiling layers
def spectral(n, beta, lo, hi, seed, stretch=(1, 1)):
    """Periodic noise with a 1/f^beta spectrum between `lo` and `hi` cycles per tile, unit variance."""
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.normal(size=(n, n)))
    ky, kx = np.meshgrid(np.fft.fftfreq(n) * n * stretch[1], np.fft.fftfreq(n) * n * stretch[0], indexing="ij")
    k = np.hypot(kx, ky)
    k[0, 0] = 1
    band = k ** (-beta) * (1 / (1 + (lo / k) ** 6)) * np.exp(-((k / hi) ** 2))
    band[0, 0] = 0
    out = np.fft.ifft2(f * band).real
    return (out / out.std()).astype(np.float32)


def warp(a, dx, dy):
    n = a.shape[0]
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    return cv2.remap(np.tile(a, (1, 1)), (x + dx) % n, (y + dy) % n, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def cells(n, count, seed, k=2):
    """Distances to the nearest seeds of a periodic jittered set, in units of the mean spacing."""
    from scipy.spatial import cKDTree
    rng = np.random.default_rng(seed)
    p = rng.random((count, 2)) * n
    tree = cKDTree(p, boxsize=n)
    y, x = np.mgrid[0:n, 0:n] + 0.5
    d, i = tree.query(np.stack([x.ravel() % n, y.ravel() % n], 1), k=k, workers=-1)
    s = n / math.sqrt(count)
    return (d / s).reshape(n, n, k).astype(np.float32), i.reshape(n, n, k), rng


def gradient(h):
    return (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2


def norm01(a, lo=1, hi=99):
    a0, a1 = np.percentile(a, [lo, hi])
    return np.clip((a - a0) / (a1 - a0), 0, 1)


def layers():
    n = 1024
    # 0: clods, tussocks and trampled ground.
    d, i, rng = cells(n, 2600, 5)
    tuft = np.clip(1 - d[..., 0] * 1.35, 0, 1) ** 0.8 * rng.uniform(0.3, 1, 2600)[i[..., 0]]
    tuft = cv2.GaussianBlur(np.tile(tuft.astype(np.float32), (1, 1)), (0, 0), 1.2)
    h = 0.9 * spectral(n, 1.5, 3, 200, 1) + 3.2 * tuft + 0.35 * spectral(n, 0.7, 30, 420, 2)
    gx, gz = gradient(h)
    s = 0.42 / np.percentile(np.abs(gx), 99.5)
    occ = norm01(h - cv2.blur(h, (41, 41), borderType=cv2.BORDER_REFLECT))
    save("ground_layer_0.webp", [0.5 + gx * s, 0.5 + gz * s, occ, norm01(tuft * 2 + 0.5 * spectral(n, 1.0, 8, 300, 3))], 84)
    # 1: tones. Soft clouds, warped patches, streaks along one axis (mowing), wrinkled ridges.
    a, b = spectral(n, 1.9, 2, 300, 11), spectral(n, 1.9, 2, 300, 12)
    r = norm01(spectral(n, 1.45, 2, 500, 13))
    g = norm01(warp(spectral(n, 1.6, 4, 400, 14), a * 26, b * 26))
    streak = norm01(spectral(n, 1.0, 6, 400, 15, stretch=(1, 0.06)))
    ridge = norm01(-np.abs(warp(spectral(n, 1.7, 5, 300, 16), b * 18, a * 18)))
    save("ground_layer_1.webp", [r, g, streak, ridge], 84)
    # 2: rock. Tilted beds, fractured into blocks, with chipped faces.
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
    wob = spectral(n, 1.9, 2, 80, 21)
    bed = np.zeros((n, n), np.float32)
    for f, w in ((9, 1.0), (23, 0.55), (54, 0.3)):
        ph = (y * f + np.round(f * 0.2) * x + wob * 0.16 * f / 9)
        saw = ph % 1
        bed += w * (np.minimum(saw / 0.82, (1 - saw) / 0.18))
    d, i, rng = cells(n, 420, 22)
    crack = np.clip((d[..., 1] - d[..., 0]) * 5, 0, 1)
    face = rng.normal(size=420)[i[..., 0]]
    h = bed * 2.0 + crack * 1.0 + face * 0.45 + 0.75 * spectral(n, 1.35, 6, 400, 23)
    h = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 0.8)
    gx, gz = gradient(h)
    s = 0.40 / np.percentile(np.abs(np.stack([gx, gz])), 99)
    occ = norm01(h - cv2.blur(h, (61, 61), borderType=cv2.BORDER_REFLECT))
    tone = norm01(0.6 * face + 0.9 * spectral(n, 1.3, 3, 300, 24) + 0.5 * np.sin(y * 2 * np.pi * 9 + wob))
    save("ground_layer_2.webp", [tone, 0.5 + gx * s, 0.5 + gz * s, occ * 0.8 + 0.2 * crack], 84)
    # 3: canopy: about 46 crowns across, conifer spikes among rounder heads.
    count = 2100
    d, i, rng = cells(n, count, 31, 3)
    big = rng.uniform(0.75, 1.3, count)
    tall = rng.uniform(0.35, 1, count)
    h = np.zeros((n, n), np.float32)
    for k in range(3):
        c = np.clip(1 - d[..., k] / (1.02 * big[i[..., k]]), 0, 1) * tall[i[..., k]]
        h = np.maximum(h, c)
    h = h + 0.035 * spectral(n, 0.8, 60, 500, 32) * (h > 0.02)
    gx, gz = gradient(h)
    s = 0.42 / np.percentile(np.abs(gx), 98)
    save("ground_layer_3.webp", [rng.random(count)[i[..., 0]], 0.5 + gx * s, 0.5 + gz * s, norm01(h, 2, 98)], 84)


    sward(n)
    boards(n)
    asphalt(n)
    crushed_stone(n)
    masonry(n)
    renders(n)
    gneiss(n)
    # 5: roughcast: thrown grains of two sizes, then what the rain left under the eaves (v = height).
    h = np.zeros((n, n), np.float32)
    for count, seed, w in ((16000, 41, 1.0), (4200, 42, 1.35)):
        d, i, rng = cells(n, count, seed)
        h += w * np.sqrt(np.clip(1 - (d[..., 0] * 1.55) ** 2, 0, 1)) * rng.uniform(0.2, 1, count)[i[..., 0]]
    h = cv2.GaussianBlur(h + 0.22 * spectral(n, 0.6, 40, 480, 43), (0, 0), 0.9)
    gx, gz = gradient(h)
    s = 0.40 / np.percentile(np.abs(gx), 99)
    drip = norm01(spectral(n, 1.15, 3, 420, 44, stretch=(1, 14)) + 0.45 * spectral(n, 1.6, 2, 60, 45), 3, 97)
    save("ground_layer_5.webp", [norm01(h, 2, 98), 0.5 + gx * s, 0.5 + gz * s, drip], 84)


def boards(n):
    """Rough-sawn boards, 2 m x 2 m: the joints covered by narrow battens, as on the houses and barns."""
    rng = np.random.default_rng(61)
    count = 18
    w = np.where(np.arange(count) % 2, rng.uniform(0.30, 0.38, count), rng.uniform(1.25, 1.9, count))
    edge = np.concatenate([[0], np.cumsum(w) / w.sum()]) * n
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) + 0.5
    k = np.clip(np.searchsorted(edge, x[0], side="right") - 1, 0, count - 1)
    tone, height, gap, knots = (np.zeros((n, n), np.float32) for _ in range(4))
    wander = spectral(n, 1.8, 2, 40, 62)
    fine = spectral(n, 0.7, 20, 500, 63, stretch=(1, 28))
    streak = spectral(n, 1.2, 4, 200, 64, stretch=(1, 20))
    for b in range(count):
        c = k == b
        u, v = x[:, c], y[:, c]
        # Growth rings cut lengthwise, bent around the knots.
        ring = (u - (edge[b] + edge[b + 1]) / 2 + rng.uniform(-40, 40)) + 9 * np.roll(wander, b * 97, 0)[:, c]
        spot = np.zeros_like(u)
        for _ in range(0 if b % 2 else rng.integers(5, 11)):
            ku, kv, kr = rng.uniform(edge[b] + 12, edge[b + 1] - 12), rng.uniform(0, n), rng.uniform(3.5, 10)
            dv = (v - kv + n / 2) % n - n / 2
            r = np.hypot((u - ku) / kr, dv / (kr * 1.35))
            spot = np.maximum(spot, np.clip(1.35 - r, 0, 1))
            ring = ring + np.sign(u - ku) * kr * 2.2 * np.exp(-(((u - ku) / (kr * 3)) ** 2) - (dv / (kr * 5)) ** 2)
        grain = np.sin(ring * rng.uniform(0.35, 0.6)) * 0.5 + np.sin(ring * 1.35 + b) * 0.28
        tone[:, c] = rng.normal(0, 0.30) + grain * 0.36 + np.roll(fine, b * 131, 0)[:, c] * 0.26 + np.roll(streak, b * 57, 0)[:, c] * 0.24
        knots[:, c] = spot
        proud = b % 2
        near = np.minimum(u - edge[b], edge[b + 1] - u)
        height[:, c] = proud * np.clip(near / 2.5, 0, 1) * 7 + grain * 0.10
        # The lower boards are in the shade of the edges of the upper ones.
        gap[:, c] = 1 - (0 if proud else 1) * np.exp(-near / 5.0) * 0.90 - (np.exp(-near / 1.2) * 0.35 if proud else 0)
    gx, _ = gradient(cv2.GaussianBlur(height, (0, 0), 0.8))
    save("ground_layer_6.webp", [norm01(tone, 1, 99), np.clip(0.5 + gx * 0.28, 0, 1), np.clip(gap, 0, 1), knots], 86)


def asphalt(n):
    """Village road surface. The channels are read at different scales (shaders/asphalt.glsl): the
    aggregate over 1.2 m, the cracks over 6.5 m, the stains and patches over 21 m."""
    count = 8200
    d, i, rng = cells(n, count, 71)
    stone = np.clip(1.15 - d[..., 0] * 1.5, 0, 1) * rng.uniform(0.25, 1, count)[i[..., 0]]
    tint = rng.normal(0.5, 0.28, count)[i[..., 0]]
    aggregate = norm01(stone * tint + 0.10 * spectral(n, 0.6, 40, 500, 72), 1, 99)
    # Alligator cracking where the road is tired, and a few long wandering cracks.
    e, _, _ = cells(n, 620, 73)
    wx, wy = spectral(n, 2.0, 4, 70, 74), spectral(n, 2.0, 4, 70, 75)
    net = warp((e[..., 1] - e[..., 0]).astype(np.float32), wx * 5, wy * 5)
    tired = np.clip((spectral(n, 2.2, 1, 9, 76) - 0.35) * 1.5, 0, 1)
    alligator = np.clip(1 - net / 0.045, 0, 1) * tired * 0.9
    # Each long crack is a broken line that keeps its general direction, with a few short branches.
    lines = np.zeros((n, n), np.float32)

    def crack(x, y, heading, length, width):
        turn = heading
        while length > 0:
            step = rng.uniform(5, 17)
            turn = heading + 0.55 * (turn - heading) + rng.normal(0, 0.42)
            nx, ny = x + step * math.cos(turn), y + step * math.sin(turn)
            for ox in (-n, 0, n):
                for oy in (-n, 0, n):
                    ends = [(int((v[0] % n + ox) * 16), int((v[1] % n + oy) * 16)) for v in ((x, y),)]
                    ends.append((ends[0][0] + int((nx - x) * 16), ends[0][1] + int((ny - y) * 16)))
                    cv2.line(lines, ends[0], ends[1], float(width * rng.uniform(0.55, 1)), 2, cv2.LINE_8, 4)
            x, y, length = nx, ny, length - step
            if rng.random() < 0.05 and length > 60:
                crack(x, y, heading + rng.choice((-1, 1)) * rng.uniform(0.6, 1.2), rng.uniform(25, 80), width * 0.7)

    for heading in (0.12, 1.62, 1.50, 0.35):
        crack(*(rng.random(2) * n), heading, rng.uniform(380, 820), rng.uniform(0.6, 0.95))
    cracks = np.clip(np.maximum(alligator, lines), 0, 1)
    # Only thin lines: the triangles where three cells meet would read as holes.
    cracks = np.clip(cracks - cv2.dilate(cv2.erode(cracks, np.ones((5, 5))), np.ones((9, 9))), 0, 1).astype(np.float32)
    # Stains, then trench and pothole repairs: straight-edged, darker, with a tar seam.
    stains = norm01(spectral(n, 1.9, 1, 120, 80), 1, 99) * 0.55 + 0.45 * norm01(spectral(n, 1.2, 8, 300, 81), 1, 99)
    big = np.zeros((n, n), np.float32)
    for _ in range(9):
        cx, cy = rng.random(2) * n
        w, h = rng.uniform(26, 190), rng.uniform(18, 52)
        box = cv2.boxPoints(((float(cx), float(cy)), (float(w), float(h)), float(rng.uniform(0, 180))))
        value = float(rng.uniform(0.35, 1))
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                cv2.fillPoly(big, [np.round((box + [ox, oy]) * 16).astype(np.int32)], value, cv2.LINE_AA, 4)
    stains = np.clip(stains * (1 - 0.55 * big), 0, 1)
    grit = norm01(spectral(n, 1.1, 6, 400, 82) + 0.9 * spectral(n, 2.4, 1, 10, 83), 2, 98)
    save("ground_layer_7.webp", [aggregate, cracks, stains, grit], 84)


def renders(n):
    """Two coats of render as the photographs show them: drops pressed flat with the float (Villard, w04), and left as thrown (house 40)."""
    drops = 0.55 * spectral(n, 0.5, 22, 60, 501) + 0.65 * spectral(n, 0.3, 55, 130, 505) + 0.3 * spectral(n, 0.2, 110, 210, 506)
    drops += 0.45 * spectral(n, 0.5, 24, 120, 510, stretch=(1, 1.9))
    drops = warp(drops, spectral(n, 1.0, 30, 120, 502) * 2.6, spectral(n, 1.0, 30, 120, 503) * 2.6)
    drops = (drops - drops.mean()) / drops.std()
    # The float cuts every drop at its own level: islands, with ragged hollows left in patches between them.
    level = -0.55 + 0.55 * spectral(n, 1.2, 4, 16, 530)
    floated = np.maximum(-np.log(np.exp(-4 * drops) + np.exp(-4 * level)) / 4 - level, -1.5)
    floated += 0.05 * spectral(n, 0.3, 120, 330, 540) + 0.13 * spectral(n, 1.2, 8, 34, 541)

    # Left as thrown: splashes laid over one another, each a tilted lobe with one sharp lip.
    rng = np.random.default_rng(7)
    thrown = np.full((n, n), -1.2, np.float32)
    for _ in range(5200):
        r = min(rng.lognormal(math.log(13), 0.42), 46)
        cx, cy = rng.random(2) * n
        turn, flat, phase = rng.normal(0, 0.9) + (math.pi if rng.random() < 0.3 else 0), rng.uniform(0.5, 0.95), rng.random(3) * 6.28
        reach = int(r * 1.25) + 2
        yy, xx = np.mgrid[-reach:reach + 1, -reach:reach + 1]
        along, over = (xx * math.cos(turn) + yy * math.sin(turn)) / r, (yy * math.cos(turn) - xx * math.sin(turn)) / (r * flat)
        a = np.arctan2(over, along)
        d = np.hypot(along, over) * (1 + 0.13 * np.sin(3 * a + phase[0]) + 0.09 * np.sin(5 * a + phase[1]) + 0.06 * np.sin(9 * a + phase[2]))
        where = np.ix_((np.arange(-reach, reach + 1) + int(cy)) % n, (np.arange(-reach, reach + 1) + int(cx)) % n)
        foot = thrown[int(cy) % n, int(cx) % n] * 0.45 + rng.normal(-0.25, 0.22)
        thrown[where] = np.maximum(thrown[where], np.where(d < 1, foot + (1 - np.minimum(d, 1) ** 2.6) * (0.42 + 0.32 * along) * (r / 18) ** 0.55, -9))
    thrown = warp(ndimage.gaussian_filter(thrown, 0.9, mode="wrap"), spectral(n, 0.8, 20, 90, 31) * 2.2, spectral(n, 0.8, 20, 90, 32) * 2.2)
    # Mortar sags before it sets: round lumps with a soft lip, not flakes with a slit under them.
    thrown = 0.22 * thrown + 0.55 * ndimage.gaussian_filter(thrown, 2.2, mode="wrap") + 0.75 * ndimage.gaussian_filter(thrown, 5.5, mode="wrap")
    thrown = (thrown - thrown.mean()) / thrown.std() + 0.05 * spectral(n, 0.5, 60, 240, 33) + 0.25 * spectral(n, 1.4, 3, 16, 34)

    for layer, h in ((10, floated), (11, thrown)):
        gx, gz = gradient(h)
        s = 0.40 / np.percentile(np.abs(gx), 99)
        hollow = norm01(ndimage.gaussian_filter(h, 6.5, mode="wrap") - h, 45, 99.5)
        save(f"ground_layer_{layer}.webp", [norm01(h, 1, 99), np.clip(0.5 + gx * s, 0, 1), np.clip(0.5 + gz * s, 0, 1), hollow], 84)


def crushed_stone(n):
    """Crushed limestone of the drives and farm tracks, 1.5 m x 1.5 m: angular stones of 6 to 45 mm lying close, slate, grey and white."""
    rng = np.random.default_rng(91)
    height = np.full((n, n), 0.0, np.float32)
    tone = np.full((n, n), 0.30, np.float32) + 0.05 * spectral(n, 0.8, 20, 500, 92)
    count = 34000
    radius = np.sort(rng.pareto(2.3, count) * 3.0 + 2.6)[::-1].clip(2.6, 16)
    level = rng.random(count)
    # Large stones first: the small ones fill the gaps and lie over their edges.
    for r, z in zip(radius, level):
        cx, cy = rng.random(2) * n
        q = int(r * 1.6) + 2
        y, x = np.mgrid[-q:q + 1, -q:q + 1].astype(np.float32)
        a = rng.uniform(0, 2 * np.pi)
        u, v = (x * np.cos(a) + y * np.sin(a)) / rng.uniform(0.8, 1.35), y * np.cos(a) - x * np.sin(a)
        # A stone is the intersection of a few half planes: flat faces, sharp corners.
        faces = np.full_like(x, 9.0)
        for b in np.linspace(0, 2 * np.pi, rng.integers(5, 8), endpoint=False) + rng.uniform(-0.3, 0.3):
            faces = np.minimum(faces, 1 - (u * np.cos(b) + v * np.sin(b)) / (r * rng.uniform(0.78, 1.05)))
        dome = np.clip(faces * 2.4, 0, 1) * r * 0.55
        dome += np.where(faces > 0, (u * rng.normal(0, 0.12) + v * rng.normal(0, 0.12)), 0)
        rows = (int(cy) + np.arange(-q, q + 1)) % n
        cols = (int(cx) + np.arange(-q, q + 1)) % n
        window = np.ix_(rows, cols)
        lift = dome + z * 1.6
        on = (faces > 0) & (lift > height[window])
        height[window] = np.where(on, lift, height[window])
        kind = rng.random()
        shade = float(np.clip(rng.normal(*((0.27, 0.06) if kind < 0.34 else (0.48, 0.08) if kind < 0.86 else (0.80, 0.09))), 0.1, 1))
        tone[window] = np.where(on, shade, tone[window])
    gx, gz = gradient(cv2.GaussianBlur(height, (0, 0), 0.8))
    s = 0.42 / np.percentile(np.abs(gx), 98)
    pits = norm01(height - cv2.GaussianBlur(height, (0, 0), 5), 2, 85)
    save("ground_layer_8.webp", [np.clip(tone, 0, 1), 0.5 + gx * s, 0.5 + gz * s, pits], 84)


def gneiss(n):
    """Broken face of a boulder, 1.1 m x 1.1 m: scoops and flat chips of the break, grains of pale feldspar and dark mica in thin wavy beds."""
    from scipy.spatial import cKDTree
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    bend = [spectral(n, 1.8, 2, 60, 121 + k) for k in range(2)]

    # Upper envelope of leaning cones: flat chips that meet along sharp edges, with no step between them.
    def chips(count, seed, lean, blunt):
        rng = np.random.default_rng(seed)
        p, s = rng.random((count, 2)) * n, n / math.sqrt(count)
        at = np.stack([(x + bend[0] * s * 0.10).ravel() % n, (y + bend[1] * s * 0.10).ravel() % n], 1)
        _, i = cKDTree(p, boxsize=n).query(at, k=18, workers=-1)
        d = ((at[:, None] - p[i] + n / 2) % n - n / 2) / s
        slope = rng.normal(0, lean, (count, 2))[i]
        level = (d * slope).sum(2) - blunt * np.sqrt((d ** 2).sum(2) + 0.02) + rng.normal(0, 0.16, count)[i]
        return level.max(1).reshape(n, n).astype(np.float32)

    beds = y * 34 / n + 1.3 * bend[0] + 0.5 * np.sin(x * 2 * np.pi / n)
    foliation = np.sin(2 * np.pi * beds) * (0.5 + 0.5 * np.tanh(1.5 * bend[1]))
    grain = spectral(n, 0.35, 60, 420, 125)
    flecks = spectral(n, 0.5, 50, 330, 126, (0.75, 1))
    h = 26 * chips(26, 127, 0.40, 0.8) + 9.0 * chips(190, 128, 0.42, 0.85) + 2.6 * chips(1500, 129, 0.4, 0.85) + 0.16 * foliation + 0.30 * grain + 1.0 * spectral(n, 1.6, 8, 200, 130)
    gx, gz = gradient(cv2.GaussianBlur(h.astype(np.float32), (0, 0), 0.9, borderType=cv2.BORDER_REFLECT))
    s = 0.42 / np.percentile(np.abs(np.stack([gx, gz])), 99)
    vein = np.exp(-((((beds + 0.35 * spectral(n, 1.6, 3, 40, 131)) % 17) - 8.5) / 0.32) ** 2)
    mica = np.clip(flecks * 0.9 - 0.75, 0, 1.2)
    spar = np.clip(grain * 0.8 - 0.85, 0, 1.2)
    hollow = norm01(h - cv2.blur(h, (41, 41), borderType=cv2.BORDER_REFLECT), 2, 98)
    tone = 0.50 + 0.075 * spectral(n, 1.2, 3, 200, 132) + 0.035 * foliation - 0.30 * mica + 0.24 * spar + 0.16 * vein + 0.20 * (hollow - 0.5)
    # Colonies of lichen: rounded, grown together, with a paler rim.
    d, i, rng = cells(n, 230, 133)
    size = (rng.random(230) ** 3)[i[..., 0]]
    lichen = np.clip((0.12 + 0.62 * size - d[..., 0] - 0.05 * spectral(n, 1.0, 20, 200, 134)) * 7, 0, 1) * (0.55 + 0.45 * np.clip(d[..., 0] / (0.12 + 0.62 * size), 0, 1))
    save("ground_layer_12.webp", [np.clip(tone, 0, 1), np.clip(0.5 + gx * s, 0, 1), np.clip(0.5 + gz * s, 0, 1), lichen], 84)


def masonry(n):
    """Rubble walls of the old houses, 2.4 m x 2.4 m: schist, gneiss and a few cobbles, without their mortar.

    The alpha channel is the height of the stones above the bottom of the joints. The shader pours the
    mortar up to a level of its own, so that one wall is flush, the next one is dry, and low stones drown.
    """
    rng = np.random.default_rng(101)
    cm = n / 240
    height = np.zeros((n, n), np.float32)
    owner = np.full((n, n), -1, np.int32)
    taken = np.zeros((n, n), bool)
    rough = spectral(n, 1.15, 8, 500, 109)
    wx, wy = spectral(n, 1.6, 6, 200, 102) * 1.5, spectral(n, 1.6, 6, 200, 103) * 1.4
    count = 0

    def face(a, b, kind):
        """Height of one stone over its window: the lowest of its sides, its front and its chipped corners."""
        w, h = int(a * 1.25) + 3, int(b * 1.35 + a * 0.12) + 3
        ys, xs = np.mgrid[-h:h + 1, -w:w + 1].astype(np.float32)
        turn = rng.normal(0, 0.075 if a > 1.7 * b else 0.26)
        u, v = xs * np.cos(turn) + ys * np.sin(turn), -xs * np.sin(turn) + ys * np.cos(turn)
        proud = rng.uniform(0.42, 1.0)
        if kind == "cobble":
            t = np.arctan2(v / b, u / a)
            lobes = sum(rng.normal(0, 0.075) * np.cos(k * t + rng.uniform(0, 6.28)) for k in (2, 3, 4, 5))
            r = np.hypot(u / a, v / b) * (1.06 + lobes)
            return proud * np.sqrt(np.clip(1 - r ** 2.6, 0, 1)), r < 1
        # Top and bottom beds nearly level, two to four slanting ends.
        sides = [(np.pi / 2 + rng.normal(0, 0.10), b * rng.uniform(0.86, 1)), (-np.pi / 2 + rng.normal(0, 0.10), b * rng.uniform(0.86, 1))]
        for s in (0, np.pi):
            sides.append((s + rng.normal(0, 0.34), a * rng.uniform(0.84, 1)))
            if rng.random() < 0.65:
                q = rng.choice([-1, 1]) * rng.uniform(0.55, 1.05)
                sides.append((s + q, (a * abs(np.cos(q)) + b * abs(np.sin(q))) * rng.uniform(0.62, 0.86)))
        inside = np.min([r - (u * np.cos(t) + v * np.sin(t)) for t, r in sides], axis=0)
        steep = rng.uniform(0.14, 0.30)
        front = proud + u / a * rng.normal(0, 0.09) + v / b * rng.normal(0, 0.10)
        out = np.minimum(inside * steep + 0.10, front)
        for _ in range(rng.integers(1, 4)):
            t = rng.uniform(0, 2 * np.pi)
            reach = a * abs(np.cos(t)) + b * abs(np.sin(t))
            out = np.minimum(out, proud + 0.02 - (u * np.cos(t) + v * np.sin(t) - reach * rng.uniform(0.25, 0.7)) * rng.uniform(0.010, 0.035))
        return out, inside > 0

    tone = np.full((n, n), 0.5, np.float32)
    room = None
    sizes = [(10, (16, 23), (8, 12), 0), (44, (10, 17), (5, 8.5), 0.04), (60, (9, 16), (2.6, 4.6), 0), (190, (5, 8.5), (3.4, 5.6), 0.10),
             (300, (3.6, 7), (1.6, 3.0), 0), (900, (1.8, 3.6), (1.2, 2.2), 0.15)]
    for number, long, high, cobbles in sizes:
        for k in range(number):
            a, b = rng.uniform(*long) * cm, rng.uniform(*high) * cm
            if k % 5 == 0:
                room = cv2.distanceTransform((~np.tile(taken, (3, 3))).astype(np.uint8), cv2.DIST_L2, 3)[n:2 * n, n:2 * n]
            spots = np.argwhere(room > 0.72 * b)
            if not len(spots):
                break
            for _ in range(24):
                cy, cx = spots[rng.integers(len(spots))]
                h, inside = face(a, b, "cobble" if rng.random() < cobbles else "slab")
                hh, hw = h.shape[0] // 2, h.shape[1] // 2
                ys, xs = (np.arange(-hh, hh + 1) + cy) % n, (np.arange(-hw, hw + 1) + cx) % n
                grid = np.ix_(ys, xs)
                if (taken[grid] & inside).sum() > 0.035 * inside.sum():
                    continue
                on = inside & (h > height[grid])
                height[grid] = np.where(on, h, height[grid])
                owner[grid] = np.where(on, count, owner[grid])
                taken[grid] |= inside
                count += 1
                break
    # Broken outlines.
    y, x = np.mgrid[0:n, 0:n]
    iy, ix = np.round(y + wy).astype(int) % n, np.round(x + wx).astype(int) % n
    height, i = height[iy, ix], owner[iy, ix]
    solid = i >= 0
    # The schist splits in sheets: fine level ridges across the faces.
    sheets = np.stack([spectral(n, 1.1, 4, 420, 105 + k, stretch=(5, 1)) for k in range(3)])
    sheet = np.take_along_axis(sheets, (np.maximum(i, 0) % 3)[None], 0)[0]
    height = np.where(solid, height + 0.030 * sheet + 0.028 * rough, 0.03 * rough)
    height = np.clip(cv2.GaussianBlur(height.astype(np.float32), (0, 0), 0.7), 0, 1)
    shade = np.append(rng.beta(1.5, 1.5, count) * 0.8 + 0.10, 0.5)
    tone = shade[i] + (0.06 * sheet + 0.05 * rough) * solid
    gx, gz = gradient(height)
    s = 0.30 / np.percentile(np.hypot(gx, gz), 92)
    save("ground_layer_9.webp", [np.clip(tone, 0, 1), np.clip(0.5 + gx * s, 0, 1), np.clip(0.5 + gz * s, 0, 1), height], 88)
    return count


def sward(n):
    """A meadow seen from above: some 40 000 blades painted back to front, with their relief."""
    k = 2
    m = n * k
    rng = np.random.default_rng(51)
    tone = np.full((m, m), 0.10, np.float32)
    dead = np.full((m, m), 0.55, np.float32)
    high = np.zeros((m, m), np.float32)
    clump = norm01(spectral(m // 4, 1.6, 3, 60, 52))
    count = 46000
    order = np.sort(rng.random(count))
    for q in range(count):
        z = order[q]
        x, y = rng.random(2) * m
        c = clump[int(y) // 4 % (m // 4), int(x) // 4 % (m // 4)]
        straw = rng.random() < 0.52 - 0.42 * c - 0.18 * z
        length = rng.uniform(60, 190) * (0.65 + 0.6 * c) * (1.15 if straw else 1)
        a = rng.normal(0.9, 1.5)
        bend = rng.normal(0, 0.55)
        width = rng.uniform(1.6, 4.6) * (0.75 if straw else 1)
        t = np.linspace(0, 1, 7)
        ang = a + bend * t
        px = x + np.concatenate([[0], np.cumsum(np.cos(ang[:-1]) * length / 6)])
        py = y + np.concatenate([[0], np.cumsum(np.sin(ang[:-1]) * length / 6)])
        light = 0.22 + 0.62 * z + rng.normal(0, 0.10)
        nx, ny = -np.sin(ang), np.cos(ang)
        w = width * (1 - t * 0.85) / 2 + 0.35
        poly = np.concatenate([np.stack([px + nx * w, py + ny * w], 1), np.stack([px - nx * w, py - ny * w], 1)[::-1]])
        lo, hi = poly.min(0), poly.max(0)
        for ox in ([0] + ([m] if lo[0] < 0 else []) + ([-m] if hi[0] >= m else [])):
            for oy in ([0] + ([m] if lo[1] < 0 else []) + ([-m] if hi[1] >= m else [])):
                p = np.round((poly + [ox, oy]) * 16).astype(np.int32)
                cv2.fillPoly(tone, [p], float(np.clip(light, 0.02, 1)), cv2.LINE_8, 4)
                cv2.fillPoly(dead, [p], 0.92 if straw else 0.08 + 0.2 * rng.random(), cv2.LINE_8, 4)
                cv2.fillPoly(high, [p], float(z), cv2.LINE_8, 4)
    down = lambda a: cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)
    tone, dead, high = down(tone), down(dead), down(high)
    gx, gz = gradient(cv2.GaussianBlur(high, (0, 0), 1.0))
    s = 0.40 / np.percentile(np.abs(gx), 98)
    tone = norm01(tone, 1, 99)
    save("ground_layer_4.webp", [np.clip(tone + 0.5 - tone.mean(), 0, 1), 0.5 + gx * s, 0.5 + gz * s, np.clip(dead + 0.5 - dead.mean(), 0, 1)], 82)


# ---------------------------------------------------------------- relief of the mountains
def relief():
    """Real heights (scripts/fetch_ortho.py): what the meshes round off, and the sun on the slopes."""
    meta = ba.json.loads((ba.DATA_DIR / "metadata.json").read_text(encoding="utf-8"))["terrain"]
    sun = np.array(ba.SUN_DIRECTION, dtype=np.float64)
    sun /= np.linalg.norm(sun)
    flat = math.hypot(sun[0], sun[2])
    sx, sz, climb = sun[0] / flat, sun[2] / flat, sun[1] / flat
    beyond = ba._load_terrain_grid(meta, "far")
    fx0, fz0, fx1, fz1 = beyond["box"]
    around = beyond["heights"].astype(np.float32)
    for name, quality in (("far", 84), ("mid", 82)):
        x0, z0, x1, z1 = BOXES[name]
        cell = (x1 - x0) / SIZE
        T = np.load(STORE / f"{name}-heights.npy") - 1200
        px, pz = np.meshgrid(x0 + (np.arange(SIZE) + 0.5) * cell, z0 + (np.arange(SIZE) + 0.5) * cell)
        grid = ba._load_terrain_grid(meta, name)
        gx0, gz0, gx1, gz1 = grid["box"]
        step = (gx1 - gx0) / (grid["w"] - 1)
        mesh = cv2.remap(grid["heights"].astype(np.float32), ((px - gx0) / step).astype(np.float32), ((pz - gz0) / step).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        # The normals of a mesh run smoothly from vertex to vertex.
        mesh = cv2.GaussianBlur(mesh, (0, 0), (90 if name == "far" else 14) / cell * 0.45)
        gz, gx = np.gradient(cv2.GaussianBlur(T, (0, 0), 0.7), cell)
        mz, mx = np.gradient(mesh, cell)
        # Sun: march over the real relief, over the far grid outside its box.
        yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
        top = np.full_like(T, -10)
        d = cell * 1.3
        while d < 26000:
            u, v = xx + np.float32(sx * d / cell), yy + np.float32(sz * d / cell)
            s = cv2.remap(T, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            out = (u < 0) | (v < 0) | (u > SIZE - 1) | (v > SIZE - 1)
            if out.any():
                far = cv2.remap(around, ((px + sx * d - fx0) / (fx1 - fx0) * (beyond["w"] - 1)).astype(np.float32),
                                ((pz + sz * d - fz0) / (fz1 - fz0) * (beyond["h"] - 1)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                s = np.where(out, far, s)
            top = np.maximum(top, (s - T) / d)
            d = d * 1.10 + cell * 0.35
        vis = np.clip((climb - top + 0.02) / 0.05, 0, 1) * ba.cloud_light(px, pz, T, beyond["box"])
        save(f"relief_{name}.webp", [0.5 + (gx - mx) * 0.5, 0.5 + (gz - mz) * 0.5, vis], quality)


if __name__ == "__main__":
    if "--relief" not in sys.argv:
        layers()
    if "--layers" not in sys.argv:
        relief()
        ba.stamp_light_bake("relief", [TEX / f"relief_{k}.webp" for k in ("far", "mid")], "python scripts/bake_relief.py", ("far", "mid"))
    ba.refresh_metadata_hashes()
