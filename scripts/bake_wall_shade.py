"""Stores the finished walls of the buildings (cuts and shade) for the two sets of materials of the profiles,
assets/data/wall-shade-rich.bin.gz and wall-shade-light.bin.gz (src/buildings/shadeStore.js). The shade, on desktops: the share of the sky seen from each vertex, traced
with rays on the graphics card (src/bake/recordShade.js, about a minute and a half). On phones and pc-low: contact with the ground, eaves and corners.

    npm run build && python scripts/bake_wall_shade.py && npm run build

The first also makes assets/textures/ground_sky.webp: the share of the sky seen from the ground of the village, past the
houses, the trees and the shrubs (src/bake/recordGround.js).

Run it after any change to the buildings or to the ground near them. The page checks the files against its geometry:
one that is out of date is left aside and everything is computed at load, 7 to 40 seconds longer (`[wall shade]` with ?debug).
It cannot see a change in the code of the cuts or of the shade: `?debug&shade=live` shows it before the next run.
`--check` only says whether both files are up to date in dist/ and with the sources. `rich` or `light`: that file only. `--if-needed`: nothing when
neither the buildings, nor the ground, nor the plants have changed since the last run.
"""
import base64
import gzip
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "scripts"))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from bake_tools import inputs, pack, stamp, stamps, wait_for, watch  # noqa: E402
from http_target import open_target_url, with_query_params  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FILES = {"rich": "pc-high", "light": "phone-low"}
ENCODE = """() => new Promise((done) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result.split(",")[1]);
  reader.readAsDataURL(new Blob([window.alpine.wallShade]));
})"""
SKY_SIZE = [2130, 2044]  # texels of 35 cm over VILLAGE_REGION
GROUND = """async ([width, height]) => {
  const map = await window.alpine.recordGround(width, height);
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.split(",")[1]);
    reader.readAsDataURL(new Blob([map]));
  });
}"""


INPUTS = ("src/buildings", "src/world", "src/foliage", "src/bake", "assets/data", "assets/terrain")


def visit(name: str, check: bool) -> bool:
    """One set of materials, in a browser of its own; True when its file is up to date."""
    with open_target_url(str(ROOT / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})
        lines = []
        page.on("console", lambda message: lines.append(message.text) if message.text.startswith("[wall shade]") else None)
        watch(page)
        page.goto(with_query_params(base, quality=FILES[name], debug="1", **({} if check else {"shade": "live"})), timeout=120000)
        wait_for(page, "window.alpine?.ready", 400)
        if check:
            print(name, *lines)
            return any("stored" in line and "computed" not in line for line in lines)
        with ThreadPoolExecutor() as pool:  # packed while the ground is traced
            packing = pool.submit(store, name, base64.b64decode(page.evaluate(ENCODE)))
            if name == "rich":
                wait_for(page, "window.alpine?.stage2Ready")
                sky = np.frombuffer(base64.b64decode(page.evaluate(GROUND, SKY_SIZE)), np.uint8).reshape(SKY_SIZE[::-1])
                image = ROOT / "assets" / "textures" / "ground_sky.webp"
                Image.fromarray(sky).convert("RGB").save(image, "WEBP", quality=88, method=6)
                print(f"{image.name}: {image.stat().st_size / 1e6:.2f} MB")
            print(packing.result())
        browser.close()
    return True


def store(name: str, raw: bytes) -> str:
    target = ROOT / "assets" / "data" / f"wall-shade-{name}.bin.gz"
    packed = pack(raw)
    changed = not target.exists() or gzip.decompress(target.read_bytes()) != raw
    if changed:
        target.write_bytes(packed)
    return f"{target.name}: {len(raw) / 1e6:.1f} MB, {len(packed) / 1e6:.2f} MB packed, {'written' if changed else 'unchanged'}"


def main() -> int:
    check, names, made_from = "--check" in sys.argv, [name for name in FILES if name in sys.argv] or list(FILES), inputs(*INPUTS)
    if "--if-needed" in sys.argv and stamps().get("wall shade") == made_from:
        print("nothing has changed")
        return 0
    with ThreadPoolExecutor() as pool:
        good = list(pool.map(lambda name: visit(name, check), names))
    if check and stamps().get("wall shade") != made_from:
        print("the sources of the buildings, the ground or the plants have changed since the last run")
        good.append(False)
    if not check:
        import build_assets

        build_assets.refresh_metadata_hashes()
        if len(names) == len(FILES):
            stamp("wall shade", made_from)
    return good.count(False)


if __name__ == "__main__":
    sys.exit(main())
