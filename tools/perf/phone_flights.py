"""Frame rate on a real Android phone during the app's own animated flights (dynamic resolution on).

The phone runs Chrome with USB or wireless debugging (Developer options; keep the screen on and Chrome in
the foreground). This script serves the given HTML files from their folder on 127.0.0.1:8765, maps
that port and Chrome's DevTools socket through adb, then for each file: loads it, flies six legs
between viewpoints and reports frames per second (frames actually rendered, from
renderer.info.render.frame / 5 passes), the 90th-percentile frame interval and the motion scale.

Usage: python tools/perf/phone_flights.py --device 192.168.1.107:41611 A.html [B.html ...]
       (adb connect to the device first; options hide=0,1,2,3 hide groups: landscape, architecture,
       foliage, ground cover, to measure what each costs.)
"""
import functools, http.server, subprocess, sys, threading
from pathlib import Path

ADB = r"C:\Android\adb.exe"
args = sys.argv[1:]
device = args[args.index("--device") + 1] if "--device" in args else None
if device:
    args = [a for a in args if a not in ("--device", device)]
files = [Path(a) for a in args if not a.startswith(("hide=", "dummy=", "cat="))]
root = files[0].resolve().parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = functools.partial(Quiet, directory=str(root))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
adb = [ADB] + (["-s", device] if device else [])
subprocess.run(adb + ["forward", "tcp:9222", "localabstract:chrome_devtools_remote"], check=True)
subprocess.run(adb + ["reverse", "tcp:8765", "tcp:8765"], check=True)
sys.argv = [sys.argv[0]] + [f.name if isinstance(f, Path) else f for f in files] + [a for a in args if a.startswith(("hide=", "dummy=", "cat="))]
import json, time
from playwright.sync_api import sync_playwright
LEGS = [("panorama","church"),("church","hall"),("hall","house"),("house","vanoise"),("vanoise","cross"),("cross","panorama")]
with sync_playwright() as pw:
    br = pw.chromium.connect_over_cdp("http://127.0.0.1:9222")
    ctx = br.contexts[0]
    hide = [a for a in sys.argv[1:] if a.startswith("hide=")]
    for name in [a for a in sys.argv[1:] if not a.startswith(("hide=","dummy=","cat="))]:
        for p in ctx.pages:
            if "8765" in p.url: p.close()
        page = ctx.new_page()
        errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
        t = time.time()
        page.goto(f"http://127.0.0.1:8765/{name}", timeout=300000, wait_until="commit")
        page.wait_for_function('window.alpine?.ready || document.querySelector("#loading")?.getAttribute("role")==="alert"', timeout=300000, polling=500)
        load = round(time.time() - t, 1)
        page.wait_for_timeout(2500)
        for a in [x for x in sys.argv[1:] if x.startswith("dummy=")]:
            page.evaluate("""(n)=>{const arch=alpine.scene.children[0].children[1];const src=arch.children.find(o=>o.isMesh);
              const G=src.geometry.constructor,A=src.geometry.attributes.position.constructor;
              for(let i=0;i<n;i++){const g=new G();g.setAttribute('position',new A(new Float32Array(9),3));
                for(const k of ['normal','uv','color'])if(src.geometry.attributes[k])g.setAttribute(k,new A(new Float32Array(3*src.geometry.attributes[k].itemSize),src.geometry.attributes[k].itemSize));
                const m=new src.constructor(g,src.material);m.frustumCulled=false;arch.add(m);}}""", int(a[6:]))
        for a in [x for x in sys.argv[1:] if x.startswith("cat=")]:
            page.evaluate("""(cat)=>{const f=alpine.scene.children[0].children[2];
              const hide=o=>{if(!o.isMesh)return;const g=o.geometry;const t=(g.index?g.index.count:g.attributes.position.count)/3;const c=t>20?'high':'low';if(c===cat)o.visible=false;};
              f.traverse(hide);window.__hidecat=setInterval(()=>f.traverse(hide),100);}""", a[4:])
        for h in hide:
            for k in h[5:].split(","): page.evaluate(f"alpine.scene.children[0].children[{k}].visible=false")
        res = {}
        for a, b in LEGS:
            page.evaluate("v=>alpine.setView(v)", a); page.wait_for_timeout(1200)
            r = page.evaluate("""(v)=>new Promise(res=>{const r=alpine.renderer;const f0=r.info.render.frame,t0=performance.now();const ts=[];let last=f0;
              alpine.setView(v,{animate:true});
              const tick=(now)=>{const f=r.info.render.frame;if(f!==last){ts.push(now);last=f;}
                if(now-t0<3000)requestAnimationFrame(tick);else{const d=ts.slice(1).map((t,i)=>t-ts[i]);d.sort((x,y)=>x-y);
                res({fps:(r.info.render.frame-f0)/5/((now-t0)/1000),p90:d[Math.floor(d.length*.9)]||0,scale:alpine.diagnostics().motionScale});}};
              requestAnimationFrame(tick);})""", b)
            res[f"{a}>{b}"] = [round(r["fps"], 1), round(r["p90"], 1), r["scale"]]
        fps = [v[0] for v in res.values()]
        print(name, hide, "load", load, "s | mean fps", round(sum(fps) / len(fps), 1), json.dumps(res), "errors", errs[:2], flush=True)
        page.close()
