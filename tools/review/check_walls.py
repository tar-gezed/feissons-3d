"""Checks the buildings of the whole village in the built page (dist/): no wall behind another one, none that ends in
the air, nothing that comes out of a roof, no chimney above its roof, no window behind its wall,
no shade that jumps in the middle of a wall, nothing that goes on far under the ground.

    python tools/review/check_walls.py        exits with 1 and lists the places when a limit is passed
    python tools/review/check_walls.py x,z,r  also lists every place less than r metres from x,z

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
WALLS = {"plaster", "aged", "limed", "roughcast", "masonry", "block", "boards", "stone", "cleanPlaster"}
VILLAGE = 420
LIMITS = {
    "touching (under 9 cm)": 45, "plates (9 to 45 cm)": 106, "hanging edges": 3.2,
    # Chimneys, and balconies, posts and upper walls that stand on a lower roof; bell openings; shutters let down.
    "pieces through a roof": 165, "stacks above their roof": 12, "windows behind a wall": 15,
    # Metres of upright cuts where the baked shade jumps: pale or dark columns under the windows, diagonals on a wall.
    "seams in the shade": 270,
    # The same, where the jump is 10 % or more: those can be seen.
    "clear seams (10 % and more)": 70,
    # Square metres drawn more than 1.5 m under the ground, where nobody sees them.
    "buried pieces": 80,
}


def main() -> int:
    here = Path(__file__).parent
    stacked = (here / "hidden_surfaces.js").read_text(encoding="utf8").replace("})(REACH)", "})(0.45)")
    hanging = (here / "hanging_walls.js").read_text(encoding="utf8")
    with open_target_url(str(ROOT / "dist")) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})

        def load(**options):
            page.goto(with_query_params(base, quality="pc-high", debug="1", **options), timeout=120000)
            page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=180000)

        # Walls in one piece: the shade divides them, and the pieces would each count.
        load(shade="none")
        places = json.loads(page.evaluate(stacked))["places"]
        edges = json.loads(page.evaluate(hanging))
        pierced, lifted = [json.loads(page.evaluate((here / f"{name}.js").read_text(encoding="utf8"))) for name in ("through_roofs", "floating_stacks")]
        load()
        blind = json.loads(page.evaluate((here / "blind_windows.js").read_text(encoding="utf8")))
        seams = json.loads(page.evaluate((here / "shade_seams.js").read_text(encoding="utf8")))
        buried = page.evaluate((here / "buried_pieces.js").read_text(encoding="utf8"))["list"]
        browser.close()
    found = {name: [] for name in LIMITS}
    for name, area, gap, y, x, z, *_ in places:
        side, pair = name.split(" @ ")[0].split(" ", 1)
        pair = pair.replace("surface detail ", "").split(" < ")
        if side == "wall" and set(pair) <= WALLS and abs(x) < VILLAGE and abs(z) < VILLAGE:
            found["touching (under 9 cm)" if gap < 0.09 else "plates (9 to 45 cm)"].append((area, f"{' < '.join(pair)}, {gap * 100:.0f} cm, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, length, x, y, z, *_, gap in edges:
        found["hanging edges"].append((length, f"{name.split(',')[2]}, {gap:.2f} m above the ground, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, _count, out, x, y, z in pierced:
        if "hedge" not in name:
            found["pieces through a roof"].append((1, f"{name}, {out:.2f} m out, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, _count, gap, x, y, z in lifted:
        if name != "alpine-fog":
            found["stacks above their roof"].append((1, f"{name}, {gap:.2f} m, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, _count, gap, x, y, z, *_ in blind:
        if name in WALLS:
            found["windows behind a wall"].append((1, f"{name}, {gap:.2f} m, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, length, jump, x, y, z in seams:
        found["seams in the shade"].append((length, f"{name}, {jump * 100:.0f} %, at {x:.0f},{y:.0f},{z:.0f}"))
        if jump >= 0.1:
            found["clear seams (10 % and more)"].append((length, f"{name}, {jump * 100:.0f} %, at {x:.1f},{y:.1f},{z:.1f}"))
    for e in buried:
        x, y, z = e["at"]
        found["buried pieces"].append((e["area"], f"{e['place'].split(',')[2]}, {e['deep']:.1f} m deep, at {x:.0f},{y:.0f},{z:.0f}"))
    near = [float(v) for v in sys.argv[1].split(",")] if len(sys.argv) > 1 else None
    failed = False
    for name, items in found.items():
        total = sum(size for size, _ in items)
        failed |= total > LIMITS[name]
        print(f"{'FAILED' if total > LIMITS[name] else 'ok':6s} {name}: {total:.0f} (limit {LIMITS[name]})")
        if near:
            for size, text in sorted(items, reverse=True):
                px, _, pz = map(float, text.rsplit("at ", 1)[1].split(","))
                if abs(px - near[0]) < near[2] and abs(pz - near[1]) < near[2]:
                    print(f"         {size:6.1f}  {text}")
        elif total > LIMITS[name]:
            for size, text in sorted(items, reverse=True)[:12]:
                print(f"         {size:6.1f}  {text}")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
