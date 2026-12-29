"""Takes the views that the window panes and the basins of the village mirror on the desktop profiles:
assets/textures/pane_views.webp, pane_depths.webp and assets/data/pane-views.json (src/bake/recordViews.js, src/world/paneViews.js).

    npm run build && python scripts/bake_pane_views.py && npm run build

Run it after a change that shows from the windows: a building, a tree, the ground, the sun, and after the shade of the walls. About a minute.
`--if-needed`: nothing when no source and no asset has changed since the last run. Views out of date are not wrong, only old: each pane takes the nearest one that faces the same way, or the sky and the mountains.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "scripts"))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from bake_tools import inputs, stamp, stamps, wait_for, watch  # noqa: E402
from http_target import open_target_url, with_query_params  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
RECORD = """async () => {
  const { pixels, ...rest } = await window.alpine.recordViews();
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done({ ...rest, pixels: reader.result.split(",")[1] });
    reader.readAsDataURL(new Blob([pixels]));
  });
}"""


TILE, COLUMNS, DEPTH_STEP = (128, 64), 22, 8  # as VIEW_TILE, VIEW_COLUMNS and DEPTH_STEP of src/world/paneViews.js


def smooth_distances(pixels, views):
    """How far each view comes from, an eighth of its size and smoothed inside each view: with the distance of every leaf and every rail, the image
    slid by jumps along their outlines and the panes looked like rubber."""
    from scipy import ndimage

    out = np.zeros((pixels.shape[0] // DEPTH_STEP, pixels.shape[1] // DEPTH_STEP), np.uint8)
    large = sum(1 for v in views if len(v) > 6 and v[6])
    first, count = 2 * -(-large // (COLUMNS // 2)), [0, 0]
    for view in views:
        wide = 2 if len(view) > 6 and view[6] else 1
        k, per_row = count[wide - 1], COLUMNS // wide
        count[wide - 1] += 1
        w, h = TILE[0] * wide, TILE[1] * wide
        x, y = (k % per_row) * w, (k // per_row) * h + (0 if wide == 2 else first * TILE[1])
        near = pixels[y:y + h, x:x + w, 3].astype(np.float32).reshape(h // DEPTH_STEP, DEPTH_STEP, w // DEPTH_STEP, DEPTH_STEP).mean((1, 3))
        out[y // DEPTH_STEP:(y + h) // DEPTH_STEP, x // DEPTH_STEP:(x + w) // DEPTH_STEP] = np.rint(ndimage.gaussian_filter(near, 1.5 * wide, mode="nearest"))
    path = ROOT / "assets" / "textures" / "pane_depths.webp"
    Image.fromarray(out, "L").convert("RGB").save(path, "WEBP", lossless=True, method=6)
    return path


def main() -> int:
    import build_assets

    made_from = inputs("src", "assets")
    if "--if-needed" in sys.argv and stamps().get("pane views") == made_from:
        print("nothing has changed")
        return 0
    with open_target_url(str(ROOT / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})
        page.set_default_timeout(900000)
        watch(page)
        page.goto(with_query_params(base, quality="pc-ultra", debug="1", views="live"), timeout=120000)
        wait_for(page, "window.alpine?.ready && window.alpine?.stage2Ready", 300)
        made = page.evaluate(RECORD)
        browser.close()
    pixels = np.frombuffer(base64.b64decode(made["pixels"]), np.uint8).reshape(made["height"], made["width"], 4)
    image = ROOT / "assets" / "textures" / "pane_views.webp"
    Image.fromarray(pixels, "RGBA").save(image, "WEBP", quality=82, alpha_quality=100, method=5, exact=True)
    smooth_distances(pixels, made["views"])
    (ROOT / "assets" / "data" / "pane-views.json").write_text(json.dumps(made["views"], separators=(",", ":")), encoding="utf8", newline="\n")
    print(f"{len(made['views'])} views of {made['groups']} groups of panes ({made['wide']} large), {made['width']} x {made['height']}, {image.stat().st_size / 1e6:.2f} MB")
    build_assets.refresh_metadata_hashes()
    stamp("pane views", made_from)
    return 0


if __name__ == "__main__":
    sys.exit(main())
