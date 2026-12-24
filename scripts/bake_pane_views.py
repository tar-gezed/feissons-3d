"""Takes the views that the window panes and the basins of the village mirror on the desktop profiles:
assets/textures/pane_views.webp and assets/data/pane-views.json (src/bake/recordViews.js, src/world/paneViews.js).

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
from bake_tools import inputs, stamp, stamps  # noqa: E402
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
        page.on("pageerror", lambda error: print("ERROR", str(error)[:300]))
        page.goto(with_query_params(base, quality="pc-ultra", debug="1", views="live"), timeout=120000)
        page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=300000)
        made = page.evaluate(RECORD)
        browser.close()
    pixels = np.frombuffer(base64.b64decode(made["pixels"]), np.uint8).reshape(made["height"], made["width"], 4)
    image = ROOT / "assets" / "textures" / "pane_views.webp"
    Image.fromarray(pixels, "RGBA").save(image, "WEBP", quality=82, alpha_quality=100, method=5, exact=True)
    (ROOT / "assets" / "data" / "pane-views.json").write_text(json.dumps(made["views"], separators=(",", ":")), encoding="utf8", newline="\n")
    print(f"{len(made['views'])} views of {made['groups']} groups of panes ({made['wide']} large), {made['width']} x {made['height']}, {image.stat().st_size / 1e6:.2f} MB")
    build_assets.refresh_metadata_hashes()
    stamp("pane views", made_from)
    return 0


if __name__ == "__main__":
    sys.exit(main())
