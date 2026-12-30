"""Everything to pass before a commit, at once: lint, unit tests and build, then the built page (dist/) on six
profiles: console, shaders, precomputed shade up to date, walls, plants, sun bake, size of dist/.

    python tools/review/check_all.py           checks only
    python tools/review/check_all.py --bake    first computes the shade of the walls and the views of the panes when the
                                               geometry has changed (scripts/bake_wall_shade.py, bake_pane_views.py)

Exits with 1 when something fails. Each step runs beside the others: the total is the time of the slowest one.
A page of the village takes about 5 GB: fewer are open at once when memory is short.
"""
import ctypes
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import check_plants
import check_walls
from pages import ROOT, village

START = time.perf_counter()
PROFILES = ("pc-low", "phone-low", "phone-high", "phone-ultra", "pc-ultra")


def pages_at_once() -> int:
    """How many pages fit in the free memory, one of them left for the views of the panes."""
    if os.name != "nt":
        return 7
    status = (ctypes.c_ulonglong * 8)(64)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status))
    return max(1, min(7, int(min(status[2] * 1.3, status[4]) / 5e9) - 1))


def run(name, command):
    started = time.perf_counter()
    done = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, encoding="utf8", errors="replace", shell=isinstance(command, str))
    return name, done.returncode == 0, time.perf_counter() - started, done.stdout + done.stderr


def say(name, good, seconds, text=""):
    print(f"{'ok' if good else 'FAILED':6s} {name} ({seconds:.0f} s)", flush=True)
    if text and not good:
        print("\n".join(text.strip().splitlines()[-25:]), flush=True)
    return good


def build():
    code = "import sys; sys.path.insert(0, 'scripts'); import build_assets; build_assets.refresh_metadata_hashes()"
    name, good, seconds, text = run("build", [sys.executable, "-c", code])
    return (name, good, seconds, text) if not good else run("build", "npx vite build")


def console(page):
    stale = [line for line in page.lines if line.startswith("[wall shade] computed")]
    return page.faults + ([f"the stored shade is out of date: {stale[0]}"] if stale else [])


def full():
    """pc-high as visitors see it."""
    started = time.perf_counter()
    with village() as page:
        faults, sun = console(page), next((line for line in page.lines if "[sun bake]" in line), "")
        return faults, sun, check_walls.shaded(page), check_plants.look(page), time.perf_counter() - started


def start(profile):
    """Seen from the Maison du Villard, low enough for the 3D grass, whose shaders compile only then."""
    started = time.perf_counter()
    with village(profile, view="house") as page:
        page.wait_for_timeout(2500)
        return console(page), time.perf_counter() - started


def bake(name):
    """`name` of scripts/, when something it shows has changed."""
    return run(name, [sys.executable, f"scripts/{name}.py", "--if-needed"])


def main() -> int:
    good = True
    with ThreadPoolExecutor(4) as pool, ThreadPoolExecutor(pages_at_once()) as pages:
        first = [pool.submit(run, "lint", "npx eslint . --cache --cache-location node_modules/.cache/eslint/"), pool.submit(run, "unit tests", "npx vitest run"), pool.submit(build)]
        for job in first:
            good &= say(*job.result())
        views = None
        if good and "--bake" in sys.argv:
            good = say(*bake("bake_wall_shade")) and say(*build())
            # The views do not change what the other checks look at: both at once.
            views = pool.submit(bake, "bake_pane_views") if good else None
        if not good:
            return 1
        bare, whole = pages.submit(check_walls.bare), pages.submit(full)
        others = {profile: pages.submit(start, profile) for profile in PROFILES}
        for profile, job in others.items():
            faults, seconds = job.result()
            good &= say(f"start of {profile}", not faults, seconds, "\n".join(faults))
        faults, sun, shaded, plants, seconds = whole.result()
        good &= say("start of pc-high", not faults, seconds, "\n".join(faults))
        good &= say(sun or "no sun bake", bool(sun), 0)
        good &= check_walls.report(bare.result(), shaded)
        good &= check_plants.report(plants)
        if views:
            good = say(*views.result()) and say(*build()) and good
        good &= say(*run("audit of dist/", "npm run audit:assets"))
    print(f"{'ALL CHECKED' if good else 'FAILED'} in {time.perf_counter() - START:.0f} s")
    return int(not good)


if __name__ == "__main__":
    sys.exit(main())
