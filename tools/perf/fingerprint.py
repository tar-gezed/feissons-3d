"""Order-independent fingerprint of what Feissons-3D draws, to prove an optimisation
leaves the geometry unchanged.

Static groups (landscape, architecture, ground cover): triangle count and two commutative sums of
per-triangle hashes over position, normal, uv and colour, salted with the material id and the shadow
flags, so splitting, merging, indexing or reordering meshes keeps the same result while any changed
vertex, attribute or material changes it. Trees: every InstancedMesh (geometry de-indexed, instance
matrices and colours, material, shadow flags), after visiting three views so that the lazily built
detailed tiles exist. Runs the desktop profile (it keeps the CPU copies of the buffers).

Usage: python tools/perf/fingerprint.py [dist/ ...]   (defaults to dist/; identical lines = identical geometry)
"""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import open_target_url, target_label, with_query_params

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
STATIC = """(()=>{const groups=alpine.scene.children[0].children;const out={};
 [0,1,3].forEach(k=>{let n=0,s1=0,s2=0,meshes=0;
  groups[k].traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;meshes++;const g=o.geometry,ix=g.index?g.index.array:null;
   const names=['position','normal','uv','color'].filter(a=>g.attributes[a]);
   const views=names.map(a=>{const x=g.attributes[a];return [new Uint32Array(x.array.buffer,x.array.byteOffset,x.array.length),x.itemSize];});
   const cnt=(ix?ix.length:g.attributes.position.count)/3;const salt=(o.material.id*2654435761+(o.castShadow?7:0)+(o.receiveShadow?13:0))>>>0;
   for(let t=0;t<cnt;t++){let h=salt^2166136261,h2=salt+97;
    for(let v=0;v<3;v++){const i=ix?ix[3*t+v]:3*t+v;for(const [a,s] of views)for(let c=0;c<s;c++){const w=a[i*s+c];h=Math.imul(h^w,16777619);h2=Math.imul(h2+w,2246822519)^(h2>>>13);}}
    n++;s1=(s1+(h>>>0))%4294967296;s2=(s2+((h2>>>0)^(h>>>16)))%4294967296;}});
  out[k]={meshes,n,s1,s2};});return out;})()"""
TREES = """(()=>{const f=alpine.scene.children[0].children[2];let meshes=0,s1=0,s2=0,tri=0;const geo=new Map();
 const hashGeom=(g)=>{if(geo.has(g))return geo.get(g);const ix=g.index?g.index.array:null;const names=['position','normal','uv','color'];
  const views=names.map(a=>{const x=g.attributes[a];return [new Uint32Array(x.array.buffer,x.array.byteOffset,x.array.length),x.itemSize];});
  const cnt=ix?ix.length:g.attributes.position.count;let h=2166136261;
  for(let k=0;k<cnt;k++){const i=ix?ix[k]:k;for(const [a,s] of views)for(let c=0;c<s;c++)h=Math.imul(h^a[i*s+c],16777619);}
  const r=[h>>>0,cnt/3];geo.set(g,r);return r;};
 f.traverse(o=>{if(!o.isInstancedMesh)return;meshes++;const [gh,t]=hashGeom(o.geometry);tri+=t*o.count;
  let h=(gh^Math.imul(o.material.id,2654435761))>>>0;
  for(const arr of [o.instanceMatrix.array,o.instanceColor.array]){const u=new Uint32Array(arr.buffer,arr.byteOffset,arr.length);for(let k=0;k<u.length;k++)h=Math.imul(h^u[k],16777619);}
  h=Math.imul(h^(o.castShadow?1:0)^(o.receiveShadow?2:0),16777619);
  s1=(s1+(h>>>0))%4294967296;s2=(s2+Math.imul(h>>>0,2246822519)>>>0)%4294967296;});
 return {meshes,tri,s1,s2};})()"""

targets = sys.argv[1:] or ["dist/"]
for html in targets:
    with open_target_url(html) as base_url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 400})
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda e: errs.append(e.text) if e.type == "error" else None)
        page.on("requestfailed", lambda req: errs.append(f"requestfailed: {req.url} ({req.failure})"))
        page.on("response", lambda res: errs.append(f"http {res.status}: {res.url}") if res.status >= 400 else None)
        page.goto(with_query_params(base_url, quality="desktop", debug="1"), timeout=120000)
        page.wait_for_function('(window.alpine?.ready && (window.alpine?.stage2Ready ?? true)) || document.querySelector("#loading")?.getAttribute("role")==="alert"', timeout=300000, polling=200)
        if not page.evaluate("Boolean(window.alpine?.ready)"):
            raise RuntimeError(f"scene failed to load ({html}): {errs}")
        static = page.evaluate(STATIC)
        for view in ["church", "house", "cross"]:
            page.evaluate("v=>alpine.setView(v)", view); page.evaluate("alpine.render()")
        print(target_label(html), json.dumps({"static": static, "trees": page.evaluate(TREES)}))
        browser.close()
