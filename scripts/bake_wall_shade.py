"""Stores the shade of the buildings for the two sets of materials of the profiles, assets/data/wall-shade-rich.bin.gz
and wall-shade-light.bin.gz (src/buildings/shadeStore.js). Desktops: the share of the sky seen from each vertex, traced
with rays (src/bake/recordShade.js, 2 to 3 minutes). Phones and pc-low: contact with the ground, eaves and corners.

    npm run build && python scripts/bake_wall_shade.py && npm run build

Run it after any change to the buildings or to the ground near them. The page checks the files against its geometry:
one that is out of date is left aside and the shade is computed at load, seconds longer (`[wall shade]` with ?debug).
`--check` only says whether both files are up to date in dist/. `rich` or `light`: that file only.
"""
import base64
import gzip
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "scripts"))
from http_target import open_target_url, with_query_params  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FILES = {"rich": "pc-high", "light": "phone-low"}
ENCODE = """() => new Promise((done) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result.split(",")[1]);
  reader.readAsDataURL(new Blob([window.alpine.wallShade]));
})"""


def main() -> int:
    check, late = "--check" in sys.argv, 0
    with open_target_url(str(ROOT / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        for name, profile in FILES.items():
            if any(only in FILES and name not in sys.argv for only in sys.argv):
                continue
            page = browser.new_page(viewport={"width": 640, "height": 400})
            lines = []
            page.on("console", lambda message: lines.append(message.text) if message.text.startswith("[wall shade]") else None)
            page.goto(with_query_params(base, quality=profile, debug="1", **({} if check else {"shade": "live"})), timeout=120000)
            page.wait_for_function("window.alpine?.ready", timeout=900000)
            if check:
                print(name, *lines)
                late += not any("stored" in line and "computed" not in line for line in lines)
            else:
                raw = base64.b64decode(page.evaluate(ENCODE))
                target = ROOT / "assets" / "data" / f"wall-shade-{name}.bin.gz"
                packed = gzip.compress(raw, 9, mtime=0)
                changed = not target.exists() or target.read_bytes() != packed
                if changed:
                    target.write_bytes(packed)
                print(f"{target.name}: {len(raw) / 1e6:.1f} MB, {len(packed) / 1e6:.2f} MB packed, {'written' if changed else 'unchanged'}")
            page.close()
        browser.close()
    if not check:
        import build_assets

        build_assets.refresh_metadata_hashes()
    return late


if __name__ == "__main__":
    sys.exit(main())
