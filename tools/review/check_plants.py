"""Checks that no tree and no shrub of the built page (dist/) grows through a building.

    python tools/review/check_plants.py    exits with 1 and lists the places when a limit is passed

A tree never stands in a building, under a roof or against a wall, and its crown stays out of the roofs. Shrubs may
lean on a wall or grow under an eave: their number is kept as it is. Run it after a building is redrawn: the canopy
survey (src/foliage/surveyedCanopy.js) knows the buildings only as they were when it was computed.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from http_target import open_target_url, with_query_params  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SHRUB = 2.8  # metres: below, a plant counts as a shrub
LIMITS = {"trees through a building": 0, "shrubs against a wall or under an eave": 36}


def main() -> int:
    with open_target_url(str(ROOT / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})
        page.goto(with_query_params(base, quality="pc-high", debug="1"), timeout=120000)
        page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=180000)
        found = page.evaluate((Path(__file__).parent / "plants_in_buildings.js").read_text(encoding="utf8"))
        browser.close()
    failed = False
    for name, limit in LIMITS.items():
        items = [f for f in found if (f[2] >= SHRUB) == name.startswith("trees")]
        failed |= len(items) > limit
        print(f"{'FAILED' if len(items) > limit else 'ok':6s} {name}: {len(items)} (limit {limit})")
        if len(items) > limit:
            for what, _size, h, x, y, z in items:
                print(f"         {what}, {h:.1f} m high, at {x:.1f},{y:.1f},{z:.1f}")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
