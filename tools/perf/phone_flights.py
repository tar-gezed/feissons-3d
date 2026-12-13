"""Frame rate on a real Android phone during the app's own animated flights (dynamic resolution on).

The phone runs Chrome with USB or wireless debugging (Developer options; keep the screen on and Chrome in
the foreground). This script serves HTML files or Vite dist/ directories via HTTP on 127.0.0.1, maps
the port and Chrome's DevTools socket through adb, then for each target: loads it, flies six legs
between viewpoints and reports frames per second (frames actually rendered, from
renderer.info.render.frame / 5 passes), the 90th-percentile frame interval and the motion scale.

Usage: python tools/perf/phone_flights.py --device 192.168.1.107:41611 dist/ [Feissons-sur-Salins.html ...]
       (adb connect to the device first; --quality phone-low; options hide=0,1,2,3 hide groups:
       landscape, architecture, foliage, ground cover, to measure what each costs.)
"""
import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import open_target_url, target_label, with_query_params

DEFAULT_ADB = r"C:\Android\adb.exe"
LEGS = [
    ("panorama", "church"),
    ("church", "hall"),
    ("hall", "house"),
    ("house", "vanoise"),
    ("vanoise", "cross"),
    ("cross", "panorama"),
]


def resolve_adb(explicit_adb):
    if explicit_adb:
        return explicit_adb
    if Path(DEFAULT_ADB).is_file():
        return DEFAULT_ADB
    return shutil.which("adb") or "adb"


def parse_args(argv):
    parser = argparse.ArgumentParser(
        description="Measure animated flight FPS on an Android device via Chrome DevTools + adb."
    )
    parser.add_argument("--device", default=None, help="adb device serial or IP:PORT")
    parser.add_argument("--quality", default=None, help="Optional ?quality= override (e.g. phone-low, phone-mid)")
    parser.add_argument("--adb", default=None, help=f"Path to adb binary (default: {DEFAULT_ADB} or PATH)")
    parser.add_argument("items", nargs="+", help="Targets (*.html, dist/, http:// URL) and optional hide=/dummy=/cat= flags")
    parsed = parser.parse_args(argv)
    targets = []
    options = []
    for item in parsed.items:
        if item.startswith(("hide=", "dummy=", "cat=")):
            options.append(item)
        else:
            targets.append(item)
    if not targets:
        parser.error("At least one target (*.html, dist/, or http:// URL) is required.")
    return parsed.device, parsed.quality, resolve_adb(parsed.adb), targets, options


def main():
    device, quality_opt, adb_bin, targets, options = parse_args(sys.argv[1:])
    adb = [adb_bin] + (["-s", device] if device else [])
    subprocess.run(adb + ["forward", "tcp:9222", "localabstract:chrome_devtools_remote"], check=True)

    hide = [a for a in options if a.startswith("hide=")]
    dummies = [a for a in options if a.startswith("dummy=")]
    cats = [a for a in options if a.startswith("cat=")]

    with sync_playwright() as pw:
        br = pw.chromium.connect_over_cdp("http://127.0.0.1:9222")
        ctx = br.contexts[0]
        for target in targets:
            label = target_label(target)
            with open_target_url(target, force_http=True) as base_url:
                params = {"quality": quality_opt, "debug": "1"} if quality_opt else {"debug": "1"}
                url = with_query_params(base_url, **params)
                parsed = urlsplit(url)
                reverse_spec = None
                if parsed.hostname in ("127.0.0.1", "localhost") and parsed.port:
                    reverse_spec = f"tcp:{parsed.port}"
                    subprocess.run(adb + ["reverse", reverse_spec, reverse_spec], check=True)
                try:
                    for p in list(ctx.pages):
                        if parsed.netloc and parsed.netloc in p.url:
                            p.close()
                    page = ctx.new_page()
                    errs = []
                    page.on("pageerror", lambda e: errs.append(str(e)))
                    page.on("console", lambda e: errs.append(e.text) if e.type == "error" else None)
                    page.on("requestfailed", lambda req: errs.append(f"requestfailed: {req.url} ({req.failure})"))
                    page.on("response", lambda res: errs.append(f"http {res.status}: {res.url}") if res.status >= 400 else None)

                    t = time.time()
                    page.goto(url, timeout=300000, wait_until="commit")
                    page.wait_for_function(
                        '(window.alpine?.ready && (window.alpine?.stage2Ready ?? true)) || document.querySelector("#loading")?.getAttribute("role")==="alert"',
                        timeout=300000,
                        polling=500,
                    )
                    if not page.evaluate("Boolean(window.alpine?.ready)"):
                        raise RuntimeError(f"scene failed to load ({label}): {errs}")
                    load = round(time.time() - t, 1)
                    page.wait_for_timeout(2500)

                    for a in dummies:
                        page.evaluate(
                            """(n)=>{const arch=alpine.scene.children[0].children[1];const src=arch.children.find(o=>o.isMesh);
                              const G=src.geometry.constructor,A=src.geometry.attributes.position.constructor;
                              for(let i=0;i<n;i++){const g=new G();g.setAttribute('position',new A(new Float32Array(9),3));
                                for(const k of ['normal','uv','color'])if(src.geometry.attributes[k])g.setAttribute(k,new A(new Float32Array(3*src.geometry.attributes[k].itemSize),src.geometry.attributes[k].itemSize));
                                const m=new src.constructor(g,src.material);m.frustumCulled=false;arch.add(m);}}""",
                            int(a[6:]),
                        )
                    for a in cats:
                        page.evaluate(
                            """(cat)=>{const f=alpine.scene.children[0].children[2];
                              const hide=o=>{if(!o.isMesh)return;const g=o.geometry;const t=(g.index?g.index.count:g.attributes.position.count)/3;const c=t>20?'high':'low';if(c===cat)o.visible=false;};
                              f.traverse(hide);window.__hidecat=setInterval(()=>f.traverse(hide),100);}""",
                            a[4:],
                        )
                    for h in hide:
                        for k in h[5:].split(","):
                            page.evaluate(f"alpine.scene.children[0].children[{k}].visible=false")

                    res = {}
                    for a, b in LEGS:
                        page.evaluate("v=>alpine.setView(v)", a)
                        page.wait_for_timeout(1200)
                        r = page.evaluate(
                            """(v)=>new Promise(res=>{const r=alpine.renderer;const f0=r.info.render.frame,t0=performance.now();const ts=[];let last=f0;
                              alpine.setView(v,{animate:true});
                              const tick=(now)=>{const f=r.info.render.frame;if(f!==last){ts.push(now);last=f;}
                                if(now-t0<3000)requestAnimationFrame(tick);else{const d=ts.slice(1).map((t,i)=>t-ts[i]);d.sort((x,y)=>x-y);
                                res({fps:(r.info.render.frame-f0)/5/((now-t0)/1000),p90:d[Math.floor(d.length*.9)]||0,scale:alpine.diagnostics().motionScale});}};
                              requestAnimationFrame(tick);})""",
                            b,
                        )
                        res[f"{a}>{b}"] = [round(r["fps"], 1), round(r["p90"], 1), r["scale"]]
                    fps = [v[0] for v in res.values()]
                    print(
                        label,
                        quality_opt or "auto",
                        hide,
                        "load",
                        load,
                        "s | mean fps",
                        round(sum(fps) / len(fps), 1),
                        json.dumps(res),
                        "errors",
                        errs[:4],
                        flush=True,
                    )
                    page.close()
                finally:
                    if reverse_spec:
                        subprocess.run(adb + ["reverse", "--remove", reverse_spec], check=False)


if __name__ == "__main__":
    main()
