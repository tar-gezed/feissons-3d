"""Checks the walls of the whole village in the built page (dist/): no wall behind another one, none that ends in the air.

    python tools/review/check_walls.py        exits with 1 and lists the places when a limit is passed

The limits are what remains today (thick free-standing walls, jetties, laps round the panels). Lower them when a
building is redrawn; never raise them to let a stacked piece through.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from http_target import open_target_url, with_query_params  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
WALLS = {"plaster", "aged", "limed", "masonry", "block", "boards", "stone", "cleanPlaster"}
VILLAGE = 420
LIMITS = {"touching (under 9 cm)": 106, "plates (9 to 45 cm)": 256, "hanging edges": 8}


def main() -> int:
    here = Path(__file__).parent
    stacked = (here / "hidden_surfaces.js").read_text(encoding="utf8").replace("})(REACH)", "})(0.45)")
    hanging = (here / "hanging_walls.js").read_text(encoding="utf8")
    with open_target_url(str(ROOT / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})
        page.goto(with_query_params(base, quality="pc-high", debug="1"), timeout=120000)
        page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=180000)
        places = json.loads(page.evaluate(stacked))["places"]
        edges = json.loads(page.evaluate(hanging))
        browser.close()
    found = {name: [] for name in LIMITS}
    for name, area, gap, y, x, z, *_ in places:
        side, pair = name.split(" @ ")[0].split(" ", 1)
        pair = pair.replace("surface detail ", "").split(" < ")
        if side == "wall" and set(pair) <= WALLS and abs(x) < VILLAGE and abs(z) < VILLAGE:
            found["touching (under 9 cm)" if gap < 0.09 else "plates (9 to 45 cm)"].append((area, f"{' < '.join(pair)}, {gap * 100:.0f} cm, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, length, x, y, z, *_, gap in edges:
        found["hanging edges"].append((length, f"{name.split(',')[2]}, {gap:.2f} m above the ground, at {x:.0f},{y:.0f},{z:.0f}"))
    failed = False
    for name, items in found.items():
        total = sum(size for size, _ in items)
        failed |= total > LIMITS[name]
        print(f"{'FAILED' if total > LIMITS[name] else 'ok':6s} {name}: {total:.0f} (limit {LIMITS[name]})")
        if total > LIMITS[name]:
            for size, text in sorted(items, reverse=True)[:12]:
                print(f"         {size:6.1f}  {text}")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
