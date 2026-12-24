"""Trees and shrubs of the village that the tree survey missed, read on the IGN LiDAR HD canopy height model.

  python tools/foliage/survey_canopy.py [--preview OUT.jpg]      (needs an up-to-date `npm run build`)

Source: IGN LiDAR HD, MNH (height above ground, 50 cm cells, Licence Ouverte 2.0), WMS of data.geopf.fr, kept in
../Feissons-3D-external-data/lidar-hd/. A cell counts as vegetation when it stands above 0.5 m, is no roof and is
green on the PCRS orthophoto. The crowns are separated by a watershed whose seeds are the trees already planted and
the remaining tops; what is left below 3 m is packed with shrubs. Anything within reach of a built piece of the
scene (stair, wall, terrace, car park...) is dropped. Writes src/foliage/surveyedCanopy.js.
"""
import argparse, heapq, json, os, subprocess, sys, tempfile, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

REPO = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(REPO / "tools"), str(REPO / "tools" / "review")]
os.chdir(REPO / "tools" / "review")
from common import FRAME, geography  # noqa: E402
from lidar import roof_points  # noqa: E402
from pcrs import pcrs_crop  # noqa: E402

STORE = REPO.parent / "Feissons-3D-external-data" / "lidar-hd"
X0, Z0, X1, Z1 = -330, -250, 330, 340
K = 2  # cells per metre
W, H = (X1 - X0) * K, (Z1 - Z0) * K


def canopy_model():
    path = STORE / "mnh-village.npy"
    if not path.exists():
        STORE.mkdir(parents=True, exist_ok=True)
        box = f"{X0 + FRAME['x']},{FRAME['north'] - Z1},{X1 + FRAME['x']},{FRAME['north'] - Z0}"
        url = ("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154"
               "&LAYERS=IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&FORMAT=image/x-bil;bits=32"
               f"&BBOX={box}&WIDTH={W}&HEIGHT={H}")
        raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=120).read()
        np.save(path, np.frombuffer(raw, "<f4").reshape(H, W))
    return np.load(path).astype(float)


def photo():
    """PCRS averaged on the cells of the model."""
    out = np.zeros((H, W, 3))
    for z in range(Z0, Z1, 59):
        for x in range(X0, X1, 66):
            crop = pcrs_crop([x, z, x + 66, z + 59], 8).convert("RGB").resize((66 * K, 59 * K), Image.BOX)
            out[(z - Z0) * K:(z - Z0 + 59) * K, (x - X0) * K:(x - X0 + 66) * K] = np.asarray(crop)
    return out


def cells(x, z):
    return int((z - Z0) * K), int((x - X0) * K)


def roofs():
    im = Image.new("L", (W, H))
    draw = ImageDraw.Draw(im)
    for b in geography()["buildings"]:
        draw.polygon([((p[0] - X0) * K, (p[1] - Z0) * K) for p in b[0][0]], fill=1)
    mask = nd.binary_dilation(np.asarray(im) > 0, iterations=2)
    p = roof_points()
    i, j = ((p[:, 1] - Z0) * K).astype(int), ((p[:, 0] - X0) * K).astype(int)
    ok = (i >= 0) & (i < H) & (j >= 0) & (j < W)
    hit = np.zeros((H, W), bool)
    hit[i[ok], j[ok]] = True
    return mask | nd.binary_dilation(hit)


def paved():
    m = Image.open(REPO / "assets/textures/ignRoadVillage.webp").convert("RGBA")
    q = m.size[0] / 890
    a = np.asarray(m.crop((int((X0 + 480) * q), int((Z0 + 360) * q), int((X1 + 480) * q), int((Z1 + 360) * q))).resize((W, H), Image.BOX)) / 255
    return (a[..., 3] > 0.45) & (a[..., 2] < 0.6)


def watershed(height, mask, seeds):
    """Grows the seeds [(i, j)] downhill over `mask`; a crown stops where it falls under 30 % of its top."""
    label = np.zeros((H, W), np.int32)
    heap = []
    for k, (i, j) in enumerate(seeds, 1):
        label[i, j] = k
        heapq.heappush(heap, (-height[i, j], i, j))
    top = [0] + [max(0.6, height[i, j]) for i, j in seeds]
    while heap:
        _, i, j = heapq.heappop(heap)
        k = label[i, j]
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < H and 0 <= b < W and mask[a, b] and not label[a, b] and height[a, b] > 0.3 * top[k] \
                    and np.hypot(a - seeds[k - 1][0], b - seeds[k - 1][1]) < K * (1.2 + 0.52 * top[k]):
                label[a, b] = k
                heapq.heappush(heap, (-height[a, b], a, b))
    return label


def survey(planted, preview=None):
    h, rgb, roof, road = canopy_model(), photo(), roofs(), paved()
    p = nd.gaussian_filter(rgb, (0.8, 0.8, 0))
    green = (2 * p[..., 1] - p[..., 0] - p[..., 2]) / (p.sum(-1) + 1)
    veg = nd.binary_opening((h > 0.5) & (green > 0.02) & ~roof)
    smooth = nd.gaussian_filter(np.where(veg, h, 0), 1.3)
    zz, xx = np.mgrid[0:H, 0:W]
    xx, zz = X0 + (xx + 0.5) / K, Z0 + (zz + 0.5) / K

    seeds, owner, struck = [], [], np.zeros((H, W), bool)
    drawn = np.zeros((H, W), bool)
    for n, (x, z, height, crown, source, _) in enumerate(planted):
        i, j = cells(x, z)
        if not (0 <= i < H and 0 <= j < W):
            continue
        reach = np.hypot(xx - x, zz - z) if source in (-1, 3) else None
        if source == -1:
            struck |= reach < 2.4
        elif source == 3:
            drawn |= reach < crown / 2 + 0.45
        else:
            seeds.append((i, j))
            owner.append(n)
    free = veg & ~struck & ~drawn
    # Seeds of the trees nobody planted: tops of at least 3 m, further from a planted trunk than half its crown.
    tall = smooth > 2.6
    size = np.clip(nd.maximum_filter(h, 5) * 0.16 + 1.2, 1.4, 3.2)
    order = np.argwhere(tall & free & (smooth >= nd.maximum_filter(smooth, 5) - 1e-9))
    order = order[np.argsort(-smooth[order[:, 0], order[:, 1]])]
    spots = [(X0 + (j + 0.5) / K, Z0 + (i + 0.5) / K, max(1.5, planted[n][3] * 0.42)) for (i, j), n in zip(seeds, owner)]
    for i, j in order:
        x, z = X0 + (j + 0.5) / K, Z0 + (i + 0.5) / K
        a = np.array(spots)
        if len(a) and (np.hypot(a[:, 0] - x, a[:, 1] - z) < np.maximum(a[:, 2], size[i, j])).any():
            continue
        seeds.append((int(i), int(j)))
        owner.append(-1)
        spots.append((x, z, size[i, j]))
    label = watershed(smooth, veg & (h > 1.2), seeds)
    area = np.bincount(label.ravel(), minlength=len(seeds) + 1) / K / K
    trees, crowns = [], []
    filled = np.zeros((H, W), bool)
    boxes = nd.find_objects(label, len(seeds))
    for k, (i, j) in enumerate(seeds, 1):
        n = owner[k - 1]
        wide = 2 * np.sqrt(area[k] / np.pi)
        if n >= 0:
            x, z, height, crown, source, _ = planted[n]
            if source < 2 and wide > crown * 1.18:
                crown = min(wide, height * 1.25 + 1)
                crowns.append([x, z, crown])
        else:
            if wide < 1.5:
                continue
            part = label[boxes[k - 1]] == k
            hh = h[boxes[k - 1]]
            weight = np.where(part, np.maximum(hh, 0), 0) ** 1.5
            x = float((xx[boxes[k - 1]] * weight).sum() / weight.sum())
            z = float((zz[boxes[k - 1]] * weight).sum() / weight.sum())
            height, crown = float(np.percentile(hh[part], 98)), float(wide)
            ring = np.hypot(xx[boxes[k - 1]] - x, zz[boxes[k - 1]] - z)
            edge = part & (ring > crown * 0.36)
            pointed = height > 6 and crown < height * 0.62 and edge.any() and hh[edge].mean() < 0.5 * height
            trees.append([x, z, height, crown, 0 if pointed else 1])
        # The rim of a crown is no hedge: its cells and a margin around them are taken, except in a tall thicket.
        filled |= np.hypot(xx - x, zz - z) < crown / 2 * 1.02
    for x, z, height, crown, source, _ in planted:
        if source in (1, 2, 3):  # low canopy, garden trees and shrubs already placed by hand
            filled |= np.hypot(xx - x, zz - z) < crown / 2 + (0.8 if source == 3 else 0.2)
    # What is left: hedges, thickets and bushes.
    kept = np.zeros(len(seeds) + 1, bool)
    kept[1:] = [n >= 0 or 2 * np.sqrt(a / np.pi) >= 1.5 for n, a in zip(owner, area[1:])]
    filled |= nd.binary_dilation(kept[label], iterations=2)
    left = nd.binary_opening(free & (h > 0.6) & ~filled & ~road)
    shrubs = []
    while True:
        room = nd.distance_transform_edt(left) / K
        spots = np.argwhere((room >= 0.7) & (room >= nd.maximum_filter(room, 3)))
        if not len(spots):
            break
        spots = spots[np.argsort(-room[spots[:, 0], spots[:, 1]])]
        for i, j in spots:
            if not left[i, j]:
                continue
            r = float(min(1.7, room[i, j] + 0.3))
            x, z = X0 + (j + 0.5) / K, Z0 + (i + 0.5) / K
            a0, a1, b0, b1 = max(0, i - 5), i + 6, max(0, j - 5), j + 6
            disk = np.hypot(xx[a0:a1, b0:b1] - x, zz[a0:a1, b0:b1] - z) < r
            shrubs.append([x, z, r, float(np.percentile(h[a0:a1, b0:b1][disk & left[a0:a1, b0:b1]], 85))])
            left[a0:a1, b0:b1] &= ~(np.hypot(xx[a0:a1, b0:b1] - x, zz[a0:a1, b0:b1] - z) < r * 0.86)
    if preview:
        base = Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).resize((W * 2, H * 2))
        d = ImageDraw.Draw(base)
        at = lambda x, z, r, c: d.ellipse([(x - r - X0) * K * 2, (z - r - Z0) * K * 2, (x + r - X0) * K * 2, (z + r - Z0) * K * 2], outline=c)
        for x, z, _, crown, source, _ in planted:
            at(x, z, crown / 2, "#40a0ff")
        for x, z, crown in crowns:
            at(x, z, crown / 2, "#ffffff")
        for x, z, _, crown, t in trees:
            at(x, z, crown / 2, "#ff3030" if t else "#ff30ff")
        for x, z, r, _ in shrubs:
            at(x, z, r, "#ffe020")
        base.save(preview, quality=88)
    return trees, crowns, shrubs


BUILT = """([x0, z0, w, h, k]) => {
  // Cells of the plan where a built surface stands between 12 cm and 3 m above the ground of the scene.
  const T = alpine.THREE, cells = new Uint8Array(w * h), v = [0, 1, 2].map(() => new T.Vector3());
  alpine.scene.traverse((m) => {
    const at = m.geometry?.attributes?.position;
    if (!m.isMesh || m.isInstancedMesh || !at || at.count < 3) return;
    const index = m.geometry.index, n = index ? index.count : at.count;
    for (let t = 0; t + 2 < n; t += 3) {
      for (let c = 0; c < 3; c++) v[c].fromBufferAttribute(at, index ? index.getX(t + c) : t + c).applyMatrix4(m.matrixWorld);
      const [a, b, c] = v;
      const bx0 = Math.min(a.x, b.x, c.x), bx1 = Math.max(a.x, b.x, c.x), bz0 = Math.min(a.z, b.z, c.z), bz1 = Math.max(a.z, b.z, c.z);
      if (bx1 < x0 || bz1 < z0 || bx0 > x0 + w / k || bz0 > z0 + h / k || bx1 - bx0 > 60 || bz1 - bz0 > 60) continue;
      const steps = Math.max(1, Math.min(200, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) * k * 1.4)));
      for (let i = 0; i <= steps; i++) for (let j = 0; i + j <= steps; j++) {
        const p = i / steps, q = j / steps, r = 1 - p - q;
        const x = a.x * p + b.x * q + c.x * r, z = a.z * p + b.z * q + c.z * r;
        const u = Math.floor((x - x0) * k), g = Math.floor((z - z0) * k);
        if (u < 0 || g < 0 || u >= w || g >= h || cells[g * w + u]) continue;
        const rise = a.y * p + b.y * q + c.y * r - alpine.ground(x, z);
        if (rise > 0.12 && rise < 3) cells[g * w + u] = 1;
      }
    }
  });
  let text = "";
  for (const c of cells) text += c;
  return text;
}"""


def clear_of_buildings(trees, shrubs):
    """Drops the trunks and shrubs that would grow through a built piece of the scene."""
    from http_target import open_target_url, with_query_params
    from playwright.sync_api import sync_playwright
    with open_target_url(str(REPO / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})
        page.goto(with_query_params(base, quality="pc-high", debug="1"), timeout=120000)
        page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=240000)
        k = 4
        text = page.evaluate(BUILT, [X0, Z0, (X1 - X0) * k, (Z1 - Z0) * k, k])
        browser.close()
    built = np.frombuffer(text.encode(), np.uint8).reshape((Z1 - Z0) * k, (X1 - X0) * k) == 48 + 1
    away = nd.distance_transform_edt(~built) / k
    room = lambda x, z: away[int((z - Z0) * k), int((x - X0) * k)]
    return [t for t in trees if room(t[0], t[1]) > 0.6], [s for s in shrubs if room(s[0], s[1]) > s[2] * 0.8]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--preview")
    ap.add_argument("--draft", action="store_true", help="skip the check against the built scene")
    a = ap.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "planted.json"
        subprocess.run(["node", str(REPO / "tools/foliage/planted_trees.mjs"), str(out)], check=True)
        planted = json.loads(out.read_text())
    trees, crowns, shrubs = survey(planted, a.preview)
    print(f"{len(trees)} trees, {len(crowns)} wider crowns, {len(shrubs)} shrubs")
    if not a.draft:
        trees, shrubs = clear_of_buildings(trees, shrubs)
        print(f"clear of the buildings: {len(trees)} trees, {len(shrubs)} shrubs")
    q = lambda v: int(round(v * 10))
    rows = lambda items, width: "\n".join("  " + " ".join(",".join(str(v) for v in r) + "," for r in items[k:k + width]) for k in range(0, len(items), width))
    text = (
        "// Written by tools/foliage/survey_canopy.py from the IGN LiDAR HD canopy model (Licence Ouverte 2.0): do not edit.\n"
        "// Decimetres. Trees that the survey missed: x, z, height, crown, type (0 conifer, 1 broadleaf).\n"
        f"export const CANOPY_TREES = [\n{rows([[q(t[0]), q(t[1]), q(t[2]), q(t[3]), t[4]] for t in trees], 8)}\n];\n"
        "// Surveyed trees whose crown is wider than their record: x, z, crown.\n"
        f"export const CANOPY_CROWNS = [\n{rows([[q(v) for v in c] for c in crowns], 12)}\n];\n"
        "// Hedges, thickets and bushes: x, z, radius, height.\n"
        f"export const CANOPY_SHRUBS = [\n{rows([[q(v) for v in s] for s in shrubs], 10)}\n];\n"
    )
    (REPO / "src/foliage/surveyedCanopy.js").write_text(text, encoding="utf8", newline="\n")


if __name__ == "__main__":
    main()
