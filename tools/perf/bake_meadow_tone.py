"""[FROZEN ARCHIVE LEGACY TOOL] Bake the meadow tone texture once, in Chrome, and embed it in Feissons-sur-Salins.html.

NOTE: src/ + assets/ is now the single source of truth (meadowTone.webp in assets/textures/).
Pass `--allow-legacy-html` only if explicitly maintaining the frozen archive Feissons-sur-Salins.html.
"""
import base64, gzip, json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "Feissons-sur-Salins.html"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

# Same code as the former meadowToneTexture() in the application.
BAKE = """async (url) => {
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const image=new Image(); image.src=url; await image.decode();
  const w=1024,h=714;
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.filter="blur(1.1px)";
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const data=new Uint8Array(w*h*2);
  for(let i=0,j=0;i<pixels.length;i+=4,j+=2){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    const luma=.25*r+.59*g+.16*b;
    const groundTone=smooth(48,79,luma)*(1-smooth(156,198,luma))*smooth(2,15,g-b);
    const dry=smooth(-18,8,r-g);
    data[j]=clamp(128+(luma-102)*3.7,0,255)*groundTone+128*(1-groundTone);
    data[j+1]=mix(128,clamp(dry*255,0,255),groundTone);
  }
  let s="";for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode.apply(null,data.subarray(i,i+8192));
  return [w,h,btoa(s)];
}"""


def block(text, block_id):
    i = text.find(b'id="' + block_id.encode() + b'"')
    i = text.find(b">", i) + 1
    return i, text.find(b"</script>", i)


def main():
    if "--allow-legacy-html" not in sys.argv and os.environ.get("FEISSONS_ALLOW_LEGACY_HTML") != "1":
        raise SystemExit(
            "Feissons-sur-Salins.html is a frozen historical archive. "
            "Pass --allow-legacy-html only to maintain the frozen archive."
        )
    text = HTML.read_bytes()
    i, j = block(text, "orthophotos")
    textures = json.loads(text[i:j])
    if "reference" not in textures:
        print("no reference orthophoto left in the page: nothing to bake"); return
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, headless=True,
                                     args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = browser.new_page()
        page.set_content("<!doctype html><title>bake</title>")
        w, h, b64 = page.evaluate(BAKE, textures["reference"])
        browser.close()
    raw = base64.b64decode(b64)
    textures["meadowTone"] = {"w": w, "h": h, "b64": base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()}
    text = text[:i] + json.dumps(textures, separators=(",", ":")).encode() + text[j:]
    HTML.write_bytes(text)
    print(f"meadowTone {w}x{h}: {len(textures['meadowTone']['b64'])} base64 chars")


if __name__ == "__main__":
    main()
