"""Pages of the built site (dist/) opened by the checks, several at a time: one Chrome each, one thread each."""
import contextlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from http_target import open_target_url, with_query_params  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FLAGS = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]


def script(name: str) -> str:
    return (Path(__file__).parent / f"{name}.js").read_text(encoding="utf8")


@contextlib.contextmanager
def village(quality="pc-high", dist=ROOT / "dist", **options):
    """The page once everything stands; `page.lines`: its console, `page.faults`: errors and warnings, the
    shaders a browser refuses among them (shader_faults.js)."""
    with open_target_url(str(dist)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=FLAGS)
        try:
            page = browser.new_page(viewport={"width": 640, "height": 400})
            page.add_init_script(script("shader_faults"))
            page.lines, page.faults = [], []
            page.on("pageerror", lambda error: page.faults.append(str(error)[:300]))
            page.on("console", lambda message: (page.faults if message.type in ("error", "warning") else page.lines).append(message.text[:300]))
            page.goto(with_query_params(base, quality=quality, debug="1", **options), timeout=120000)
            page.wait_for_function("window.alpine?.ready && window.alpine?.stage2Ready", timeout=300000, polling=200)
            yield page
        finally:
            browser.close()
