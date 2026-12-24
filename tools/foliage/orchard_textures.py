"""Bark and leaves of the fruit trees of orchard_models.py, painted here (numpy, OpenCV): no outside picture.

  python tools/foliage/orchard_textures.py [OUT_DIR]     (default: assets/textures)

tree_<cherry|apple>_bark.webp (1024 x 2048, tiles both ways, 0.36 x 0.72 m), tree_<..>_leaf.webp (1024 x 1024, eight
leaves of late October in 4 x 2 cells, foot at the top, with alpha), and their _normal.webp.
Tones read on the drone photos DJI_0134 and DJI_0041 (cherry trees below the Maison du Villard): dark grey-brown
trunks, limbs that turn silver on their upper side only (`tone` of orchard_models.py), olive to rust leaves with dry
brown edges.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

W, H = 1024, 2048
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rgb = lambda *c: np.array(c, float) / 255


def noise(rng, fx, fy, w=W, h=H, rough=0.0):
    """Tiling noise, unit variance: features of about 1/fx of the width and 1/fy of the height."""
    s = np.fft.rfft2(rng.normal(size=(h, w)))
    ky, kx = np.fft.fftfreq(h)[:, None] * h / fy, np.fft.rfftfreq(w)[None] * w / fx
    k = np.sqrt(kx * kx + ky * ky)
    f = np.exp(-(k - 0.75) ** 2 * 3.2) if not rough else np.where(k > 0.35, 1 / np.maximum(k, 0.7) ** rough, 0)
    out = np.fft.irfft2(s * f, s=(h, w))
    return (out - out.mean()) / out.std()


def tiled(draw, w=W, h=H):
    """Runs draw(canvas, dx, dy) for the copies of a shape that cross the edges."""
    for dy in (-h, 0, h):
        for dx in (-w, 0, w):
            draw(dx, dy)


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def cells(rng, count, sx, sy, warp):
    """Distance to the border of irregular plates and a value per plate; tiles."""
    pts = np.stack([rng.uniform(0, W, count), rng.uniform(0, H, count)], 1)
    all_ = np.concatenate([pts + (dx, dy) for dx in (-W, 0, W) for dy in (-H, 0, H)])
    from scipy.spatial import cKDTree
    tree = cKDTree(all_ / (sx, sy))
    y, x = np.mgrid[0:H, 0:W].astype(float)
    x, y = x + warp[0], y + warp[1]
    d, i = tree.query(np.stack([x.ravel() / sx, y.ravel() / sy], 1), k=2, workers=4)
    return (d[:, 1] - d[:, 0]).reshape(H, W), rng.random(count)[i[:, 0] % count].reshape(H, W)


def lichen(rng, col, height, share, pale, green):
    """Crusts of lichen: rounded, lobed, grainy, with a darker rim."""
    a = noise(rng, 7, 14) + 0.55 * noise(rng, 19, 38) + 0.30 * noise(rng, 55, 110)
    a /= a.std()
    cut = np.quantile(a, 1 - share)
    m = ss(cut - 0.05, cut + 0.10, a)
    grain = noise(rng, 170, 340)
    tint = ss(-0.4, 1.2, noise(rng, 5, 10))
    c = mix(np.broadcast_to(pale, col.shape), np.broadcast_to(green, col.shape), tint * 0.75) * (1 + 0.045 * grain + 0.07 * noise(rng, 60, 120))[..., None]
    rim = ss(cut - 0.28, cut, a) * (1 - m)
    col = col * (1 - 0.30 * rim[..., None])
    return mix(col, c, m * 0.80), height + m * (0.40 + 0.14 * grain + 0.35 * noise(rng, 60, 120))


def cherry_bark():
    """Old sweet cherry: dark grey-brown, matt, ringed by rows of lenticels and curled strips, split along the trunk."""
    rng = np.random.default_rng(12)
    fibre, band, broad = noise(rng, 9, 260), noise(rng, 3, 46), noise(rng, 5, 9)
    grain = noise(rng, 90, 180, rough=0.6)
    height = 0.20 * fibre + 0.30 * band + 0.22 * grain
    col = mix(np.broadcast_to(rgb(86, 79, 74), (H, W, 3)), np.broadcast_to(rgb(57, 50, 46), (H, W, 3)), ss(-1.3, 1.5, 0.6 * band + 0.8 * broad))
    col = mix(col, np.broadcast_to(rgb(99, 95, 91), col.shape), ss(0.1, 2.0, 0.8 * noise(rng, 6, 14) + 0.5 * noise(rng, 4, 26)) * 0.45)
    col = col * (1 + 0.05 * fibre + 0.075 * grain + 0.05 * noise(rng, 24, 48))[..., None]
    # Strips of skin that curl off sideways, over the redder bark below.
    lip = noise(rng, 2.6, 17) + 0.22 * noise(rng, 14, 60) + 0.10 * noise(rng, 50, 100)
    edge = np.exp(-((lip - 1.25) / 0.05) ** 2)
    under = ss(1.26, 1.42, lip)
    col = mix(col, np.broadcast_to(rgb(78, 57, 48), col.shape), under * 0.30)
    col = col * (1 + 0.16 * edge)[..., None]
    height += 0.8 * edge - 0.7 * under
    # Lenticels: raised corky dashes in rows round the trunk.
    pores, core = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    rows = rng.uniform(0, H, 46)
    for _ in range(420):
        x, y = rng.uniform(0, W), (rng.choice(rows) + rng.normal(0, 9)) % H
        lx, ly = rng.gamma(3.0, 7.0) + 5, rng.uniform(2.2, 5.0)
        tilt = rng.normal(0, 3)
        def draw(dx, dy):
            if -80 < x + dx < W + 80 and -20 < y + dy < H + 20:
                c = (int((x + dx) * 8), int((y + dy) * 8))
                cv2.ellipse(pores, c, (int(lx * 8), int(ly * 8)), tilt, 0, 360, 1, -1, cv2.LINE_AA, 3)
                cv2.ellipse(core, c, (int(lx * 6.4), int(ly * 2.4)), tilt, 0, 360, 1, -1, cv2.LINE_AA, 3)
        tiled(draw)
    pores = cv2.GaussianBlur(pores, (0, 0), 1.6) * ss(-1.6, 0.6, noise(rng, 30, 60))
    col = mix(col, np.broadcast_to(rgb(92, 75, 64), col.shape), pores * 0.50)
    col = col * (1 - 0.35 * core)[..., None]
    height += 0.9 * pores - 0.7 * core
    # Fissures of the old wood: they run along the trunk and break into short ragged splits.
    wob = noise(rng, 26, 30) * 0.30 + noise(rng, 90, 120) * 0.12
    crack = np.zeros((H, W))
    for fx, fy, where in ((8, 2.2, 0.0), (17, 6.0, 0.5)):
        c = np.exp(-(np.abs(noise(rng, fx, fy) + wob) / 0.075) ** 2)
        crack = np.maximum(crack, c * ss(where, where + 1.0, noise(rng, 3, 5) + 0.4 * noise(rng, 12, 30)))
    col = col * (1 - 0.58 * crack)[..., None]
    height -= 1.9 * crack
    # Lichen is a dull grey film with a few small crusts, never white patches: those are for the birches.
    film = ss(0.2, 2.2, noise(rng, 9, 18) + 0.4 * noise(rng, 40, 80))
    col = mix(col, np.broadcast_to(rgb(98, 100, 90), col.shape), film * 0.30)
    col, height = lichen(rng, col, height, 0.028, rgb(124, 125, 115), rgb(108, 113, 90))
    return col, height


def apple_bark():
    rng = np.random.default_rng(31)
    warp = (11 * noise(rng, 14, 28) + 4 * noise(rng, 60, 120), 16 * noise(rng, 14, 28) + 5 * noise(rng, 60, 120))
    d, v = cells(rng, 330, 1.0, 2.0, warp)
    d2, v2 = cells(rng, 1500, 1.0, 1.7, warp)
    gap, fine = 1 - ss(1.5, 11, d), 1 - ss(0.6, 4.5, d2)
    fibre = noise(rng, 190, 40)
    height = 1.5 * ss(0, 22, d) + 0.7 * v + 0.45 * ss(0, 9, d2) + 0.25 * v2 + 0.12 * fibre + 0.10 * noise(rng, 260, 520)
    col = mix(np.broadcast_to(rgb(92, 84, 76), (H, W, 3)), np.broadcast_to(rgb(66, 58, 51), (H, W, 3)), v)
    col = mix(col, np.broadcast_to(rgb(107, 101, 93), col.shape), ss(0.55, 1, v2) * 0.5)
    # Plates that have just fallen show the cinnamon bark below.
    fresh = ss(0.86, 0.90, v) * ss(2, 8, d)
    col = mix(col, np.broadcast_to(rgb(98, 72, 57), col.shape), fresh * 0.45)
    height -= fresh * 1.3
    col = col * (1 + 0.07 * fibre + 0.06 * noise(rng, 90, 180))[..., None]
    col = col * (1 - 0.62 * gap)[..., None] * (1 - 0.28 * fine)[..., None]
    height -= 0.8 * gap
    col, height = lichen(rng, col, height, 0.05, rgb(126, 129, 116), rgb(107, 116, 82))
    return col, height


def normal(height, strength, wrap=True):
    g = cv2.copyMakeBorder(height.astype(np.float32), 4, 4, 4, 4, cv2.BORDER_WRAP if wrap else cv2.BORDER_REPLICATE)
    g = cv2.GaussianBlur(g, (0, 0), 0.8)
    gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)[4:-4, 4:-4] / 8, cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)[4:-4, 4:-4] / 8
    n = np.dstack([-gx * strength, -gy * strength, np.ones_like(gx)])
    return n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5


# Fresh side, dry edge, veins, share of dry blade, spots.
CHERRY_LEAVES = [
    ((116, 112, 52), (134, 90, 48), 0.24, 14), ((130, 122, 58), (134, 94, 52), 0.32, 22), ((104, 100, 50), (112, 74, 44), 0.40, 30), ((134, 114, 58), (118, 80, 48), 0.42, 18),
    ((136, 98, 56), (102, 68, 46), 0.42, 12), ((118, 90, 56), (86, 60, 42), 0.60, 8), ((110, 110, 56), (128, 92, 52), 0.20, 26), ((120, 84, 54), (90, 60, 44), 0.50, 10),
]
APPLE_LEAVES = [
    ((116, 126, 58), (138, 108, 50), 0.15, 12), ((142, 140, 60), (140, 100, 46), 0.22, 20), ((168, 150, 64), (142, 98, 46), 0.28, 24), ((104, 112, 56), (112, 80, 46), 0.30, 34),
    ((156, 124, 58), (120, 80, 44), 0.42, 16), ((116, 88, 56), (84, 60, 42), 0.60, 6), ((128, 134, 66), (128, 94, 50), 0.12, 16), ((136, 98, 54), (96, 66, 44), 0.50, 10),
]


# A cherry tree in full autumn colour (LqfyHs, n21lfl: the one on the wall before the town hall): amber, orange, a few still green.
GOLD_LEAVES = [
    ((184, 124, 25), (153, 80, 20), 0.18, 8), ((194, 140, 31), (163, 91, 23), 0.12, 12), ((175, 111, 25), (129, 70, 20), 0.24, 10), ((177, 143, 36), (158, 96, 25), 0.20, 14),
    ((170, 99, 25), (122, 64, 20), 0.22, 6), ((139, 127, 31), (161, 105, 26), 0.26, 10), ((189, 117, 26), (144, 73, 20), 0.16, 9), ((153, 89, 25), (104, 61, 22), 0.34, 8),
]
SPECS = dict(cherry=CHERRY_LEAVES, goldcherry=GOLD_LEAVES, apple=APPLE_LEAVES)


def leaf(kind, k, spec, w=256, h=512, s=3):
    """One leaf, foot at the top: outline with its teeth, midrib and curved side veins, drying from the edges."""
    cherry = kind != "apple"
    rng = np.random.default_rng(dict(cherry=100, goldcherry=300, apple=200)[kind] + k)
    fresh, dry, share, spots = spec
    ww, hh = w * s, h * s
    y, x = np.mgrid[0:hh, 0:ww].astype(np.float32)
    foot = 0.215  # share of the cell taken by the stalk
    t = (y / hh - 0.01 - foot) / (0.985 - foot)
    bow = 0.035 * np.sin(np.pi * np.clip(t, 0, 1) * rng.uniform(0.7, 1.3) + rng.uniform(0, 1)) * rng.choice((-1, 1))
    side = (x / ww - 0.5 - bow * ss(0, 0.3, t)) / 0.47
    # Cherry: longest behind the middle, long tip. Apple: rounder, short tip.
    q = np.clip(t, 1e-4, 0.9999)
    if cherry:
        wide = 0.76 * np.sin(np.pi * q ** 0.92) ** 0.80 * (1 - 0.55 * ss(0.72, 1.0, q)) * rng.uniform(0.88, 1.05)
    else:
        wide = 0.90 * np.sin(np.pi * q ** 0.80) ** 0.68 * (1 - 0.40 * ss(0.80, 1.0, q)) * rng.uniform(0.90, 1.04)
    number = 34 if cherry else 26
    tooth = (q * number + 0.5 * np.abs(side) * 2) % 1
    wide = wide * (1 + (0.050 if cherry else 0.040) * (tooth - 0.5)) + 0.018 * np.interp(q, np.linspace(0, 1, 14), rng.normal(size=14)) * np.sign(side)
    inside = np.where((t > 0) & (t < 1), wide - np.abs(side), -1)
    blade = ss(-0.012, 0.012, inside)
    # Bites and torn edges.
    for _ in range(rng.integers(0, 4)):
        a, b = rng.uniform(0.2, 0.95), rng.choice((-1, 1)) * rng.uniform(0.35, 0.8)
        blade *= ss(0.8, 1.05, np.hypot((side - b) / rng.uniform(0.05, 0.14), (t - a) / rng.uniform(0.02, 0.05)))
    pairs = 11 if cherry else 8
    veins = np.zeros_like(x)
    p = t - (0.20 if cherry else 0.16) * np.abs(side) ** 1.25 + 0.05 * np.abs(side) ** 3
    phase = (p * pairs + 0.25 * np.sign(side)) % 1
    d = np.minimum(phase, 1 - phase) / pairs
    veins = np.exp(-(d / 0.0052) ** 2) * ss(0.03, 0.14, t) * (1 - ss(0.80, 0.97, t)) * (1 - 0.65 * np.abs(side))
    rib = np.exp(-(side / (0.034 * (1.25 - 0.85 * np.clip(t, 0, 1)))) ** 2) * (t < 0.99)
    small = lambda fx, fy: cv2.resize(noise(rng, fx, fy, 256, 512).astype(np.float32), (ww, hh), interpolation=cv2.INTER_CUBIC)
    n1, n2, n3 = small(4, 6), small(13, 22), small(70, 130)
    edge = 1 - np.clip(inside / 0.42, 0, 1)
    dryness = ss(1.05 - share * 1.5, 1.45 - share * 1.1, edge * 0.85 + 0.26 * n1 + 0.12 * n2 + 0.25 * ss(0.6, 1, t))
    col = mix(np.broadcast_to(rgb(*fresh), (hh, ww, 3)), np.broadcast_to(rgb(*fresh) * np.array([1.22, 1.06, 0.92]), (hh, ww, 3)), ss(-0.8, 1.4, n1))
    col = mix(col, np.broadcast_to(rgb(*dry), col.shape), dryness)
    col = mix(col, np.broadcast_to(rgb(*dry) * 0.62, col.shape), ss(0.75, 1.0, dryness) * ss(-0.2, 1.4, n2) * 0.7)
    # The tissue along the veins turns last.
    col = mix(col, np.broadcast_to(rgb(150, 142, 84) if not cherry else rgb(152, 132, 72) if kind == "cherry" else rgb(168, 112, 34), col.shape), np.maximum(veins * 0.26, rib * 0.62))
    col = col * (1 + 0.055 * n3)[..., None]
    for _ in range(spots):
        a, b, r = rng.uniform(0.08, 0.95), rng.uniform(-0.75, 0.75), rng.uniform(0.008, 0.026)
        m = 1 - ss(0.7, 1.1, np.hypot((side - b) * 0.29, t - a) / r)
        col = mix(col, np.broadcast_to(rgb(74, 48, 32), col.shape), m * 0.75)
    stalk = np.exp(-(((x / ww - 0.5) / 0.018) ** 4)) * (y / hh > 0.004) * (t < 0.05)
    a = np.maximum(blade, stalk)
    col = mix(col, np.broadcast_to(rgb(132, 72, 50) if cherry else rgb(122, 104, 62), col.shape), stalk * (1 - blade))
    puff = 1.2 * np.minimum(d * pairs * 2, 1) * ss(0.03, 0.14, t) * (1 - ss(0.86, 0.99, t))
    relief = puff - 1.4 * veins - 2.0 * rib + 0.20 * n3 + 0.9 * n2 * dryness
    down = lambda i: cv2.resize(i.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    alpha = down(a)
    return down(col * a[..., None]) / np.maximum(alpha, 1e-3)[..., None], alpha, down(relief), alpha


def bleed(c, a, steps=7):
    acc, w = c * a[..., None], a.copy()
    out, k = np.where(a[..., None] > 0.5, c, 0), 3
    done = a > 0.5
    for _ in range(steps):
        b, bw = cv2.blur(acc, (k, k)), cv2.blur(w, (k, k))
        m = ~done & (bw > 1e-3)
        out[m] = b[m] / bw[m][..., None]
        done |= m
        k = k * 2 + 1
    out[~done] = acc.sum((0, 1)) / w.sum()
    return out


def save(path, a, quality):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA" if a.shape[2] == 4 else "RGB").save(path, quality=quality, method=6, exact=True, alpha_quality=90)
    print(path.name, path.stat().st_size // 1024, "KB", flush=True)


def bark(kind, out):
    col, height = (cherry_bark if kind == "cherry" else apple_bark)()
    # Hollows are darker: the light of the sky does not reach their bottom.
    low = cv2.GaussianBlur(cv2.copyMakeBorder(height.astype(np.float32), 40, 40, 40, 40, cv2.BORDER_WRAP), (0, 0), 9)[40:-40, 40:-40]
    col = np.clip(col * (1 + 0.16 * np.clip(height - low, -2.2, 1.0))[..., None], 0, 1)
    save(out / f"tree_{kind}_bark.webp", col, 84)
    save(out / f"tree_{kind}_bark_normal.webp", normal(height, 5.5 if kind == "cherry" else 6.5), 60)


def leaves(kind, out):
    alb, nor = np.zeros((1024, 1024, 4)), np.full((1024, 1024, 3), (0.5, 0.5, 1.0))
    for k, spec in enumerate(SPECS[kind]):
        c, a, r, _ = leaf(kind, k, spec)
        c = mix(c, np.repeat(c.mean(2, keepdims=True), 3, 2), np.full(a.shape, 0.05 if kind == "goldcherry" else 0.30))
        y, x = (k // 4) * 512, (k % 4) * 256
        alb[y:y + 512, x:x + 256] = np.dstack([bleed(c, a), a])
        nor[y:y + 512, x:x + 256] = normal(r * a, 1.5, wrap=False)
    save(out / f"tree_{kind}_leaf.webp", alb, 88)
    save(out / f"tree_{kind}_leaf_normal.webp", nor, 80)


def job(task):
    task[0](*task[1:])


if __name__ == "__main__":
    from multiprocessing import Pool
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "assets/textures"
    with Pool(4) as p:
        p.map(job, [(f, k, out) for f in (bark, leaves) for k in ("cherry", "apple")] + [(leaves, "goldcherry", out)], chunksize=1)
