"""Checks that no tree and no shrub of the built page (dist/) grows through a building.

    python tools/review/check_plants.py    exits with 1 and lists the places when a limit is passed

A tree never stands in a building, under a roof or against a wall, and its crown stays out of the roofs. Shrubs may
lean on a wall or grow under an eave: their number is kept as it is. Run it after a building is redrawn: the canopy
survey (src/foliage/surveyedCanopy.js) knows the buildings only as they were when it was computed.
"""
import sys

from pages import script, village

SHRUB = 2.8  # metres: below, a plant counts as a shrub
LIMITS = {"trees through a building": 0, "shrubs against a wall or under an eave": 35}


def look(page):
    return page.evaluate(script("plants_in_buildings"))


def report(found) -> bool:
    """Prints both counts beside their limits; True when they are within them."""
    failed = False
    for name, limit in LIMITS.items():
        items = [f for f in found if (f[2] >= SHRUB) == name.startswith("trees")]
        failed |= len(items) > limit
        print(f"{'FAILED' if len(items) > limit else 'ok':6s} {name}: {len(items)} (limit {limit})")
        if len(items) > limit:
            for what, _size, h, x, y, z in items:
                print(f"         {what}, {h:.1f} m high, at {x:.1f},{y:.1f},{z:.1f}")
    return not failed


def main() -> int:
    with village() as page:
        return int(not report(look(page)))


if __name__ == "__main__":
    sys.exit(main())
