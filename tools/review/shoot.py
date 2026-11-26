"""Render the application from given camera poses with headless Chrome.

poses: list of {"name", "eye":[x,y,z], "target":[x,y,z], "fov": vertical degrees}
"""
import base64, os, sys, time
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from common import HTML

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import open_target_url, with_query_params

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def shoot(poses, out_dir, size=(1000, 700), html=HTML, gpu=True, diagnostics=False):
    out_dir = Path(out_dir); out_dir.mkdir(parents=True, exist_ok=True)
    target = (os.environ.get("FEISSONS_TARGET") or HTML) if (html is None or html == HTML) else html
    args = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] if gpu else \
           ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    errors, files, info = [], [], None
    with open_target_url(target) as base_url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=args)
        page = browser.new_page(viewport={"width": size[0], "height": size[1]}, device_scale_factor=1)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
        page.on("requestfailed", lambda req: errors.append(f"requestfailed: {req.url} ({req.failure})"))
        page.on("response", lambda res: errors.append(f"http {res.status}: {res.url}") if res.status >= 400 else None)
        t = time.time()
        page.goto(with_query_params(base_url, quality="desktop"), timeout=90000)
        page.wait_for_function('(window.alpine?.ready && (window.alpine?.stage2Ready ?? true)) || document.querySelector("#loading")?.getAttribute("role")==="alert"',
                               timeout=240000, polling=500)
        if not page.evaluate("Boolean(window.alpine?.ready)"):
            raise RuntimeError(f"scene failed to load: {errors}")
        print(f"loaded in {time.time() - t:.1f}s", flush=True)
        page.evaluate('for (const id of ["chrome"]) { const e = document.getElementById(id); if (e) e.hidden = true; }')
        for pose in poses:
            page.evaluate("a=>alpine.pose(...a)", [pose["eye"], pose["target"], pose["fov"], pose.get("up", [0, 1, 0])])
            raw = page.evaluate("alpine.capture()")
            path = out_dir / f"{pose['name']}.jpg"
            Image.open(BytesIO(base64.b64decode(raw.split(",")[1]))).convert("RGB").save(path, quality=92)
            files.append(path)
        if diagnostics:
            info = page.evaluate("(()=>{const d=alpine.diagnostics();return {architecture:d.architecture,calls:d.draw.calls,triangles:d.draw.triangles,geometries:d.memory.geometries,textures:d.memory.textures};})()")
        browser.close()
    if errors:
        print("CONSOLE ERRORS:", errors, flush=True)
    return files, errors, info
