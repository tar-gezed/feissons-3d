"""A/B comparison of two targets (e.g. frozen archive Feissons-sur-Salins.html vs dist/) in headless Chrome (D3D11, vsync off).

For 13 poses (the 9 viewpoints and 4 free-camera poses), after 30 warm-up frames: the GPU-synchronised
frame time (60 renders, one readPixels), draw calls and triangles, and the pixel difference of B
against A next to the difference between two captures of A (the reference is not perfectly
deterministic). Usage: python tools/perf/ab_compare.py Feissons-sur-Salins.html dist/ desktop 1920x1080 1.65
                       python tools/perf/ab_compare.py Feissons-sur-Salins.html dist/ mobile 393x873 2.75
"""
import sys, json, base64, io
from pathlib import Path
from playwright.sync_api import sync_playwright
import numpy as np
from PIL import Image

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import open_target_url, with_query_params

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
A, B, q, size, dpr = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
W, H = map(int, size.split("x"))
VIEWS = ["panorama","house","church","cross","stone","chapel","mairie","hall","vanoise",[[-20,64,30],[-60,62,0],60],[[60,120,150],[-40,60,20],55],[[-30,22,230],[-80,12,190],60],[[1500,1500,1500],[0,0,0],50]]
def run(html, caps):
    with open_target_url(html) as base_url, sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=CHROME, headless=True,
            args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist","--disable-gpu-vsync","--disable-frame-rate-limit"])
        page = br.new_page(viewport={"width": W, "height": H}, device_scale_factor=dpr)
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda e: errs.append(e.text) if e.type == "error" else None)
        page.on("requestfailed", lambda req: errs.append(f"requestfailed: {req.url} ({req.failure})"))
        page.on("response", lambda res: errs.append(f"http {res.status}: {res.url}") if res.status >= 400 else None)
        page.goto(with_query_params(base_url, quality=q, debug="1"), timeout=120000)
        page.wait_for_function('(window.alpine?.ready && (window.alpine?.stage2Ready ?? true)) || document.querySelector("#loading")?.getAttribute("role")==="alert"', timeout=300000, polling=200)
        if not page.evaluate("Boolean(window.alpine?.ready)"):
            raise RuntimeError(f"scene failed to load ({html}): {errs}")
        page.wait_for_timeout(1500)
        page.evaluate('document.getElementById("chrome").hidden=true')
        page.evaluate("""window.__b=(n)=>{const r=alpine.renderer,gl=r.getContext(),px=new Uint8Array(4);
          alpine.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);r.info.autoReset=false;r.info.reset();alpine.render();const i={...r.info.render};r.info.autoReset=true;
          const t0=performance.now();for(let k=0;k<n;k++)alpine.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [(performance.now()-t0)/n,i.calls,i.triangles];};0""")
        out = []
        for v in VIEWS:
            if isinstance(v, str): page.evaluate("v=>alpine.setView(v)", v)
            else: page.evaluate("a=>alpine.pose(...a)", v)
            page.wait_for_timeout(300)
            for _ in range(30): page.evaluate("alpine.render()")
            ims = []
            for _ in range(caps):
                raw = page.evaluate("alpine.capture()")
                ims.append(np.asarray(Image.open(io.BytesIO(base64.b64decode(raw.split(',')[1]))).convert("RGB")).astype(np.int16))
                for _ in range(10): page.evaluate("alpine.render()")
            t = [page.evaluate("__b(60)") for _ in range(3)]
            out.append((ims, min(x[0] for x in t), t[0][1], t[0][2]))
        br.close()
        return out, errs
ra, ea = run(A, 2); rb, eb = run(B, 1)
ta = tb = 0
for v, a, b in zip(VIEWS, ra, rb):
    b_im = b[0][0]
    if b_im.shape != a[0][0].shape:
        b_im = np.asarray(
            Image.fromarray(b_im.astype(np.uint8)).resize(
                (a[0][0].shape[1], a[0][0].shape[0]), Image.Resampling.BILINEAR
            )
        ).astype(np.int16)
    d = np.abs(a[0][0] - b_im).max(2); nz = np.abs(a[0][0] - a[0][1]).max(2)
    ta += a[1]; tb += b[1]
    print(str(v)[:22].ljust(22), f"A {a[1]:.2f} B {b[1]:.2f} ms ({(b[1]/a[1]-1)*100:+.0f}%) calls {a[2]}->{b[2]} Mtris {a[3]/1e6:.2f}->{b[3]/1e6:.2f} | diff px {int((d>0).sum())} >2:{int((d>2).sum())} max {d.max()} | noise px {int((nz>0).sum())} max {nz.max()}", flush=True)
print(f"total A {ta:.2f} B {tb:.2f} ({(tb/ta-1)*100:+.1f}%)", "errors", ea[:2], eb[:2])
