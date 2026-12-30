"""Checks the buildings of the whole village in the built page (dist/): no wall behind another one, none that ends in
the air, nothing that comes out of a roof, no chimney above its roof, no window behind its wall, no sliver of wall
left across a pane, no shade that jumps in the middle of a wall, nothing that goes on far under the ground, no slit
between two meshes of the ground, no sign crossed or covered by a post, a frame, a roof or a creeper.

    python tools/review/check_walls.py        exits with 1 and lists the places when a limit is passed
    python tools/review/check_walls.py x,z,r  also lists every place less than r metres from x,z

The limits are what remains today (thick free-standing walls, jetties, laps round the panels). Lower them when a
building is redrawn; never raise them to let a stacked piece through.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor

from pages import script, village

WALLS = {"plaster", "aged", "limed", "roughcast", "masonry", "block", "boards", "stone", "cleanPlaster"}
VILLAGE = 420
LIMITS = {
    "touching (under 9 cm)": 40, "plates (9 to 45 cm)": 60, "hanging edges": 3.2,
    # Chimneys, and balconies, posts and upper walls that stand on a lower roof; bell openings; shutters let down.
    "pieces through a roof": 120, "stacks above their roof": 6, "windows behind a wall": 5,
    # Metres of slivers thinner than 6 mm across a pane: a badly cut opening, seen as a pale line on the glass.
    "slivers across a pane": 1,
    # Metres of upright cuts where the baked shade jumps: pale or dark columns under the windows, diagonals on a wall.
    "seams in the shade": 173,
    # The same, where the jump is 10 % or more: those can be seen.
    "clear seams (10 % and more)": 40,
    # Square metres drawn more than 1.5 m under the ground, where nobody sees them.
    "buried pieces": 80,
    # Places of 4 m where two meshes of the ground leave a gap of more than 2 cm between them: the sky shows through.
    "slits in the ground": 0,
    # Signs, plates and notices with a piece that comes out of their face. What remains is seen on the photos: flags before the shield of the
    # school, bars and frames of the glazed notice boards, post of the mission cross, styles of the sundials, sheets that overlap.
    "signs crossed by a piece": 14,
}


def bare():
    """Walls in one piece: the shade divides them, and the pieces would each count."""
    with village(shade="none") as page:
        stacked = script("hidden_surfaces").replace("})(REACH)", "})(0.45)")
        return json.loads(page.evaluate(stacked))["places"], *(json.loads(page.evaluate(script(name))) for name in ("hanging_walls", "through_roofs", "floating_stacks"))


def shaded(page):
    return *(json.loads(page.evaluate(script(name))) for name in ("blind_windows", "shade_seams", "pane_slivers")), page.evaluate(script("buried_pieces"))["list"], json.loads(page.evaluate(script("ground_slits"))), json.loads(page.evaluate(script("pierced_signs")))


def report(without, with_shade, near=None) -> bool:
    """Prints each count beside its limit; True when all are within them."""
    (places, edges, pierced, lifted), (blind, seams, slivers, buried, slits, crossed) = without, with_shade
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
        if not name.startswith("painted"):
            found["stacks above their roof"].append((1, f"{name}, {gap:.2f} m, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, _count, gap, x, y, z, *_ in blind:
        if name in WALLS:
            found["windows behind a wall"].append((1, f"{name}, {gap:.2f} m, at {x:.0f},{y:.0f},{z:.0f}"))
    for name, length, jump, x, y, z in seams:
        found["seams in the shade"].append((length, f"{name}, {jump * 100:.0f} %, at {x:.0f},{y:.0f},{z:.0f}"))
        if jump >= 0.1:
            found["clear seams (10 % and more)"].append((length, f"{name}, {jump * 100:.0f} %, at {x:.1f},{y:.1f},{z:.1f}"))
    for name, length, wide, x, y, z in slivers:
        found["slivers across a pane"].append((length, f"{name}, {wide:.1f} mm wide, at {x:.1f},{y:.1f},{z:.1f}"))
    for e in buried:
        x, y, z = e["at"]
        found["buried pieces"].append((e["area"], f"{e['place'].split(',')[2]}, {e['deep']:.1f} m deep, at {x:.0f},{y:.0f},{z:.0f}"))
    for gap, x, y, z, meshes in slits:
        # An edge that hangs over another mesh lets nothing through.
        if meshes < 2:
            found["slits in the ground"].append((1, f"{gap:.2f} m, at {x:.1f},{y:.1f},{z:.1f}"))
    for name, count, out, x, y, z, *_ in crossed:
        found["signs crossed by a piece"].append((1, f"{name}, {out * 100:.1f} cm before the face, {count} points, at {x:.1f},{y:.1f},{z:.1f}"))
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
    return not failed


def look():
    with village() as page:
        return shaded(page)


def main() -> int:
    with ThreadPoolExecutor() as pool:
        halves = [pool.submit(job) for job in (bare, look)]
        return int(not report(*(half.result() for half in halves), [float(v) for v in sys.argv[1].split(",")] if len(sys.argv) > 1 else None))


if __name__ == "__main__":
    sys.exit(main())
