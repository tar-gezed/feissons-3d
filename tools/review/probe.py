"""Evaluate JavaScript in the loaded application and print the JSON result.

  python tools/review/probe.py "alpine.ground(-105,340)"
  python tools/review/probe.py --file snippet.js
  python tools/review/probe.py --target dist/ "alpine.diagnostics()"
  python tools/review/probe.py --target http://127.0.0.1:5173/ "alpine.diagnostics()"
"""
import argparse, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from common import default_app_target
from shoot import CHROME

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import open_target_url


def probe(expression, target=None):
    resolved_target = target or default_app_target()
    with open_target_url(resolved_target) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 480})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
        page.on("requestfailed", lambda req: errors.append(f"requestfailed: {req.url} ({req.failure})"))
        page.on("response", lambda res: errors.append(f"http {res.status}: {res.url}") if res.status >= 400 else None)
        page.goto(url, timeout=90000)
        page.wait_for_function('(window.alpine?.ready && (window.alpine?.stage2Ready ?? true)) || document.querySelector("#loading")?.getAttribute("role")==="alert"', timeout=240000, polling=500)
        if not page.evaluate("Boolean(window.alpine?.ready)"):
            raise RuntimeError(errors)
        result = page.evaluate(expression)
        browser.close()
    return result


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Evaluate JS in the loaded Feissons-3D scene.")
    ap.add_argument("--target", "--url", "--html", dest="target", default=None, help="Target dist/ directory (default), http(s):// dev/preview URL, or archive HTML file")
    ap.add_argument("--file", dest="file_path", default=None, help="Read JS expression from file")
    ap.add_argument("expr", nargs="?", help="JS expression to evaluate")
    args = ap.parse_args()
    if args.file_path:
        expr = Path(args.file_path).read_text(encoding="utf8")
    elif args.expr is not None:
        expr = args.expr
    else:
        ap.error("provide an expression or --file PATH")
    print(json.dumps(probe(expr, target=args.target)))
