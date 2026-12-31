"""First flight to each place, on a page just loaded: the longest frame, and what the driver was doing in it.

A material first drawn in the middle of a flight has its program built there: the page stops for as long as that takes (0.7 s for
the grass blades until December 2026). Everything must be compiled, and drawn once, under the loading screen. One page per
place, since the second flight of a page finds everything ready.

Exits with 1 when a frame lasts more than --limit, when a program is built during a flight, or when the console holds an error.

Usage:
  python tools/perf/first_flight.py                                   every place on pc-high, on dist/
  python tools/perf/first_flight.py dist/ --profiles all --places house
  python tools/perf/first_flight.py https://.../ --profiles all --places house,chapel
"""
import argparse
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools" / "review")]
from http_target import open_target_url, with_query_params  # noqa: E402
from pages import CHROME, FLAGS  # noqa: E402

PROFILES = ["pc-ultra", "pc-high", "pc-mid", "pc-office", "pc-low", "phone-ultra", "phone-high", "phone-mid", "phone-low"]
PLACES = ["house", "church", "cross", "stone", "chapel", "mairie", "hall", "vanoise"]
FLIGHT = """async (place) => {
  const { renderer } = alpine, wait = (ms) => new Promise((done) => setTimeout(done, ms)), programs = () => renderer.info.programs.length;
  await wait(1200);
  const frames = [], before = programs(), start = performance.now();
  let last = start, flying = true;
  const tick = () => { const now = performance.now(); frames.push([now - last, now - start]); last = now; if (flying) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  await wait(60);
  document.querySelector(`#views [data-view="${place}"]`).click();
  await wait(5500);
  flying = false;
  const sorted = frames.map(([ms]) => ms).sort((a, b) => a - b), [longest, at] = frames.reduce((a, b) => (b[0] > a[0] ? b : a));
  return { count: frames.length, median: sorted[sorted.length >> 1], p99: sorted[Math.floor(sorted.length * 0.99)], longest, at, built: programs() - before, view: alpine.view(), lost: renderer.getContext().isContextLost() };
}"""


def first_flight(pw, base, profile, place, size):
    browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=FLAGS)
    try:
        page, faults = browser.new_page(viewport=size), []
        page.on("pageerror", lambda error: faults.append(str(error)[:200]))
        page.on("console", lambda message: faults.append(message.text[:200]) if message.type in ("error", "warning") else None)
        page.goto(with_query_params(base, quality=profile, debug="1"), timeout=180000)
        page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=300000, polling=200)
        return page.evaluate(FLIGHT, place), faults
    finally:
        browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("target", nargs="?", default=str(ROOT / "dist"))
    parser.add_argument("--profiles", default="pc-high", help="comma-separated, or all")
    parser.add_argument("--places", default=",".join(PLACES))
    parser.add_argument("--size", default="1920x1080", help="of the desktop profiles; phones: 412x915")
    parser.add_argument("--limit", type=float, default=100, help="longest frame allowed, in ms")
    options = parser.parse_args()
    width, height = map(int, options.size.split("x"))
    failed = 0
    with open_target_url(options.target) as base, sync_playwright() as pw:
        for profile in PROFILES if options.profiles == "all" else options.profiles.split(","):
            size = {"width": 412, "height": 915} if profile.startswith("phone") else {"width": width, "height": height}
            for place in options.places.split(","):
                r, faults = first_flight(pw, base, profile, place, size)
                bad = r["longest"] > options.limit or r["built"] or r["lost"] or r["view"] != place or faults
                failed += bool(bad)
                print(f"{'FAIL' if bad else 'ok  '} {profile:11} {place:8} {r['count']:4} frames, median {r['median']:.1f}, 99 % {r['p99']:.1f}, longest {r['longest']:.0f} ms at {r['at']:.0f}, programs built {r['built']}", *faults[:3], flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
