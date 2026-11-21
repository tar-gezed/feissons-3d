"""Move the LiDAR roof-scan meshes that the page never reads out of Feissons-sur-Salins.html.

Most surveyed buildings now draw a reconstructed roof (or a profile, or a dedicated model), so
geo.roofScans[fid].mesh is only read for a minority of them. This script loads the page in headless
Chrome (desktop and mobile profiles), records which scans' "mesh" the module reads while building
the scene, and moves every other mesh to tools/review/roof-scan-meshes.json.gz ({fid: mesh}),
merged with what is already there. tools/review/common.py and the roof scripts put them back when
they load the geography, so the review and reconstruction tools see the full survey.

Idempotent. Usage: python tools/perf/split_roof_meshes.py
"""
import base64, gzip, json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "Feissons-sur-Salins.html"
SIDECAR = ROOT / "tools" / "review" / "roof-scan-meshes.json.gz"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
HOOK = """(()=>{const json=Response.prototype.json;window.__meshReads=new Set();window.__missing=new Set();
Response.prototype.json=async function(){const o=await json.call(this);
  if(o&&o.roofScans)for(const [id,scan] of Object.entries(o.roofScans)){let mesh=scan.mesh;
    Object.defineProperty(scan,"mesh",{get(){window.__meshReads.add(id);if(mesh===undefined)window.__missing.add(id);return mesh;},
      set(v){mesh=v;},enumerable:true,configurable:true});}
  return o;};})()"""


def block(text, block_id):
    i = text.find(b'id="' + block_id.encode() + b'"')
    i = text.find(b">", i) + 1
    return i, text.find(b"</script>", i)


def meshes_read():
    reads = set()
    with sync_playwright() as pw:
        for quality in ("desktop", "mobile"):
            browser = pw.chromium.launch(executable_path=CHROME, headless=True,
                                         args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
            page = browser.new_page(viewport={"width": 800, "height": 500})
            page.add_init_script(HOOK)
            page.goto(HTML.resolve().as_uri() + "?quality=" + quality, timeout=120000)
            page.wait_for_function('window.alpine?.ready || document.querySelector("#loading")?.getAttribute("role")==="alert"',
                                   timeout=300000, polling=200)
            if not page.evaluate("Boolean(window.alpine?.ready)"):
                sys.exit(f"the page did not load ({quality})")
            result = page.evaluate("({reads:[...__meshReads],missing:[...__missing]})")
            browser.close()
            if result["missing"]:
                sys.exit(f"the page reads meshes that were moved out: {result['missing']}; "
                         f"put them back from {SIDECAR.name}")
            reads |= set(result["reads"])
    return reads


def main():
    reads = meshes_read()
    text = HTML.read_bytes()
    i, j = block(text, "geography")
    geo = json.loads(gzip.decompress(base64.b64decode(json.loads(text[i:j]))))
    moved = json.loads(gzip.decompress(SIDECAR.read_bytes())) if SIDECAR.exists() else {}
    count = 0
    for fid, scan in geo["roofScans"].items():
        if fid not in reads and "mesh" in scan:
            moved[fid] = scan.pop("mesh"); count += 1
    if not count:
        print("nothing to move"); return
    SIDECAR.write_bytes(gzip.compress(json.dumps(moved, separators=(",", ":"), sort_keys=True).encode(), 9, mtime=0))
    packed = json.dumps(base64.b64encode(gzip.compress(json.dumps(geo, separators=(",", ":")).encode(), 9, mtime=0)).decode())
    text = text[:i] + packed.encode() + text[j:]
    for attempt in range(20):
        try:
            HTML.write_bytes(text); break
        except OSError:
            time.sleep(.5)
    print(f"moved {count} roof-scan meshes to {SIDECAR.relative_to(ROOT)}; {HTML.name}: {len(text) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
