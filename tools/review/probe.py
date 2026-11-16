"""Evaluate JavaScript in the loaded application and print the JSON result.

  python tools/review/probe.py "alpine.ground(-105,340)"
  python tools/review/probe.py --file snippet.js
"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from common import HTML
from shoot import CHROME


def probe(expression):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 480})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HTML.resolve().as_uri(), timeout=90000)
        page.wait_for_function('window.alpine?.ready || document.querySelector("#loading")?.getAttribute("role")==="alert"', timeout=240000, polling=500)
        if not page.evaluate("Boolean(window.alpine?.ready)"):
            raise RuntimeError(errors)
        result = page.evaluate(expression)
        browser.close()
    return result


if __name__ == "__main__":
    expr = Path(sys.argv[2]).read_text(encoding="utf8") if sys.argv[1] == "--file" else sys.argv[1]
    print(json.dumps(probe(expr)))
