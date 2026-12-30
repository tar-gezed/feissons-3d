"""Offline bake of the clouds: assets/textures/sky_clouds.webp (8192x2048) and sky_clouds_low.webp.

The sun never moves and neither do the clouds, so they are ray-marched once, offline, at a quality no
frame could afford (cumulus with 8 shadow samples per step and several scattering orders, plus a
cirrus veil), and the page only samples a texture. Runs a WebGL2 shader in headless Chrome:

    python scripts/bake_sky.py [--preview out.jpg | --shadows]

It also writes scripts/cloud-shadow.png: the sunlight that passes these same cumulus, over the far terrain
grid, on the level y = 0 along the sun's rays. `cloud_light()` of build_assets.py reads it for the sun
visibility of the mountains (alpine_*.webp, relief_*.webp), so the page pays nothing for the shadows.
After a change of the clouds: this script, `build_assets.py --bake-alpine`, `bake_relief.py --relief`.

Encoding (src/shaders/sky.frag.glsl): rgb = sqrt(radiance / 2), a = opacity; u = azimuth
atan(z, x) / 2 pi (repeat), v = sqrt(elevation / 90 deg), bottom row at the horizon.
"""
import argparse, base64, io, re
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SUN = re.search(r"SUN_DIRECTION[^=]*=\s*(.+)", (ROOT / "scripts/build_assets.py").read_text(encoding="utf-8")).group(1)
SUN = np.array([float(v) for v in re.findall(r"-?\d+\.\d+", SUN)[:3]])
SUN /= np.linalg.norm(SUN)

FRAG = r"""#version 300 es
precision highp float; precision highp int;
out vec4 o; uniform vec2 uSize; uniform vec2 uOff; uniform vec3 uSunDir;
const float PI=3.14159265359;
SKY
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
vec3 h3(ivec3 p){uint a=pcg(uint(p.x)+pcg(uint(p.y)+pcg(uint(p.z))));uint b=pcg(a),c=pcg(b);return vec3(a,b,c)/4294967295.;}
float vn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 float r=0.;for(int k=0;k<8;k++){ivec3 q=ivec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,vec3(q));r+=h3(i+q).x*w.x*w.y*w.z;}return r;}
float wor(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h3(i+ivec3(x,y,z))-f;d=min(d,dot(r,r));}return 1.-min(1.,sqrt(d));}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s/.97;}
float sat(float x){return clamp(x,0.,1.);}
float remap(float v,float a,float b){return sat((v-a)/(b-a));}
const float R0=6371e3, B=1900., T=4000., CELL=6.;
float alt(vec3 p){return length(p+vec3(0.,R0,0.))-R0;}
// Fair-weather cumulus, one by one: a cell of 6 km holds one cloud or none, a heap of puffs that rise towards its middle
// and stop on a flat condensation level. None within 7 km of the village, few in front of the sun.
float heap(vec3 q){ // 0 at the skin of the puffs, 1 at their heart
  ivec2 i=ivec2(floor(q.xz/CELL)); float best=-1.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){
    ivec2 n=i+ivec2(x,y); vec3 r=h3(ivec3(n,11)),r2=h3(ivec3(n,29));
    vec2 o=(vec2(n)+.5+(r.xy-.5)*.8)*CELL; float far=length(o);
    float chance=.60*smoothstep(6.5,9.,far)*(1.-.55*smoothstep(30.,60.,far));
    if(dot(o/far,normalize(uSunDir.xz))>.90)chance*=.3;
    if(r.z>chance)continue;
    float R=mix(.45,2.6,pow(r2.x,1.7)); vec3 k=q-vec3(o.x,(r2.z-.5)*.16,o.y);
    if(length(k.xz)>R*1.5||k.y>R*1.6)continue;
    float a=r2.y*2.*PI; k.xz=vec2(cos(a)*k.x+sin(a)*k.z,cos(a)*k.z-sin(a)*k.x);
    int count=6+int(R*7.); float lean=(r.x-.5)*.8, own=-1.;
    for(int m=0;m<count;m++){
      vec3 u=h3(ivec3(n*37+m,53)); float along=2.*u.x-1., side=(u.y-.5)*1.15*sqrt(1.-along*along*.8);
      float mid=max(0.,1.-pow(abs(along-lean),1.4)-side*side*1.4), w=R*mix(.17,.40,u.z)*(.45+.55*mid);
      vec3 e=(k-vec3(along*R,w*.15+mid*R*.42*fract(u.z*7.3+u.x*3.1),side*R))/w; e.y*=e.y<0.?.8:1.08;
      float f=1.-length(e); if(f>-.6)own=max(own,f)+max(0.,min(own,f)+.25)*.10;
    }
    best=max(best,min(min(own,1.),(k.y+.08)*3.4));
  }
  return best;
}
float cumulus(vec3 p,bool fine){
  float y=alt(p)-B; if(y<-300.||y>T-B)return 0.;
  vec3 q=vec3(p.x,y,p.z)/1000.;
  // No axis of the noise lattices may show: turn the domain, and bend it.
  vec3 r=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60)*q;
  vec3 bend=vec3(fbm(r*1.3+3.),fbm(r*1.3+31.),fbm(r*1.3+57.))-.5;
  float v=heap(q+bend*vec3(.75,.16,.75)); if(v<-.55)return 0.;
  r+=bend*.4;
  float billow=.50*wor(r*2.1)+.31*wor(r*4.6+5.)+.19*wor(r*9.7);
  float d=remap(v*1.15+(billow-.56)*1.35,.0,.55);
  if(d<=0.)return 0.;
  if(fine){vec3 k=r*14.+(vec3(vn(r*23.),vn(r*23.+40.),vn(r*23.+80.))-.5)*1.6;float e=.42*wor(k)+.30*wor(k*2.17)+.18*wor(k*4.6)+.10*wor(k*9.7);d=sat(d-(1.-e)*mix(.62,.12,sat(d*1.8)));}
  return d;
}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*k*sqrt(k));}
void main(){
  vec2 uv=(gl_FragCoord.xy+uOff)/uSize;
  float az=uv.x*2.*PI, el=uv.y*uv.y*PI*.5;
  vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
  float mu=dot(d,uSunDir);
  // Enter and leave the spherical shell.
  float b=R0*d.y; float t0=-b+sqrt(b*b+2.*R0*B+B*B), t1=-b+sqrt(b*b+2.*R0*T+T*T);
  t1=min(t1,t0+70000.);
  const int N=900; float dt=(t1-t0)/float(N);
  float t=t0+dt*h3(ivec3(gl_FragCoord.xy+uOff,1)).x, Tr=1.; vec3 L=vec3(0.); float dist=0.,wsum=0.;
  const float SIG=.030;
  for(int i=0;i<N&&Tr>.004;i++,t+=dt){
    vec3 p=d*t; float den=cumulus(p,true); if(den<=.001)continue;
    float s=den*SIG;
    float od=0.; float ls=24.; vec3 lp=p; 
    for(int j=0;j<9;j++){lp+=uSunDir*ls;od+=cumulus(lp,j<4)*SIG*ls;ls*=1.62;}
    float h=(alt(p)-B)/(T-B);
    // Scattering orders: each deeper, dimmer and more isotropic.
    float sunL=0.,a=1.,ex=1.,g=.80;
    for(int k=0;k<5;k++){sunL+=a*exp(-od*ex)*mix(hg(mu,g),hg(mu,-.18),.28)*4.*PI;a*=.60;ex*=.36;g*=.55;}
    float powder=1.-.45*exp(-s*70.-od*1.4);
    vec3 amb=mix(vec3(.115,.138,.172),vec3(.20,.270,.390),smoothstep(0.,.55,h));
    vec3 S=vec3(1.0,.955,.89)*sunL*powder*.262+amb*(.52+.48*h);
    float st=exp(-s*dt); L+=Tr*(1.-st)*S; dist+=Tr*(1.-st)*t; wsum+=Tr*(1.-st); Tr*=st;
  }
  float A=1.-Tr; vec3 C=A>0.?L/max(A,1e-4):vec3(0.);
  if(wsum>0.){float m=dist/wsum;vec3 tr=exp(-m*vec3(.9,1.35,2.3)*1.15e-5);C=C*tr+skyHorizonBase(normalize(vec3(d.x,max(d.y,.05),d.z)),uSunDir)*(1.-tr);A*=1.-smoothstep(60000.,125000.,m)*.8;}
  // Cirrus at 8 km: combed ice streaks, thin and very bright towards the sun.
  float H=8200.; float tc=-b+sqrt(b*b+2.*R0*H+H*H); vec3 c=d*tc/1000.;
  vec2 w=mat2(.86,.51,-.51,.86)*c.xz; 
  vec2 wp=w+vec2(fbm(vec3(w*.035,1.))*7.,fbm(vec3(w*.040,8.))*5.)+vec2(0.,fbm(vec3(w*.16,4.))*.9);
  float veil=smoothstep(.47,.78,fbm(vec3(wp*.040,2.)));
  float comb=fbm(vec3(wp.x*.055,wp.y*.42,5.)); float fib=.62*fbm(vec3(wp.x*.13,wp.y*1.5,9.))+.38*fbm(vec3(wp.x*.34,wp.y*5.2,3.));
  float ci=veil*smoothstep(.36,.78,comb*.55+fib*.45)*.50*smoothstep(.02,.16,d.y);
  vec3 cc=vec3(.60,.66,.75)+vec3(.55,.50,.42)*pow(max(mu,0.),6.);
  float A2=A+ci*(1.-A); C=A2>0.?(C*A+cc*ci*(1.-A))/A2:vec3(.6,.66,.75);
  o=vec4(sqrt(clamp(C*.5,0.,1.)),A2);
}"""


SHADOW = r"""
uniform vec4 uBox;
void main(){
  vec3 p=vec3(mix(uBox.xy,uBox.zw,(gl_FragCoord.xy+uOff)/uSize),0.).xzy, d=uSunDir/uSunDir.y;
  float od=0.; const float N=110.,DY=(T-B+300.)/N;
  for(float i=0.;i<N;i++)od+=cumulus(p+d*(B-300.+(i+.5)*DY),false)*DY*length(d)*.030;
  o=vec4(vec3(exp(-od*.45)),1.);
}"""


def bake_shadow(res=2048):
    """Share of the sunlight left by the clouds over the far grid, first row at its smallest z."""
    import json
    box = json.loads((ROOT / "assets/data/metadata.json").read_text(encoding="utf-8"))["terrain"]["far"]["box"]
    out = bake(res, res, 128, FRAG[:FRAG.index("float hg(")] + SHADOW, box)[::-1, :, 0]
    path = ROOT / "scripts/cloud-shadow.png"
    # The sun is not a point: 2 km under a cloud its edge is some twenty metres wide, more through its fringes.
    Image.fromarray(out).filter(ImageFilter.GaussianBlur(1.1)).save(path, optimize=True)
    print(path.name, f"{(out < 128).mean():.1%} in shade, {path.stat().st_size // 1024} KB")


def bake(w, h, tile=256, frag=FRAG, box=(0, 0, 1, 1)):
    sky = (ROOT / "src/shaders/skyHorizon.glsl").read_text(encoding="utf-8")
    html = "<canvas id=c></canvas>"
    js = """([frag,w,h,sun,tile,box])=>{const c=document.getElementById('c');c.width=c.height=tile;
      const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false,alpha:true});
      const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x;};
      const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,`#version 300 es
      void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,0.,1.);}`));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);gl.useProgram(p);
      const u=n=>gl.getUniformLocation(p,n);gl.uniform2f(u('uSize'),w,h);gl.uniform3f(u('uSunDir'),...sun);gl.uniform4f(u('uBox'),...box);
      const out=new Uint8Array(w*h*4),px=new Uint8Array(tile*tile*4);gl.viewport(0,0,tile,tile);
      for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){gl.uniform2f(u('uOff'),x,y);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,tile,tile,gl.RGBA,gl.UNSIGNED_BYTE,px);
        for(let r=0;r<tile;r++)out.set(px.subarray(r*tile*4,(r+1)*tile*4),((y+r)*w+x)*4);}
      let s='';for(let i=0;i<out.length;i+=32768)s+=String.fromCharCode.apply(null,out.subarray(i,i+32768));return btoa(s);}"""
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        p = b.new_page()
        p.set_content(html)
        raw = p.evaluate(js, [frag.replace("SKY", sky), w, h, SUN.tolist(), tile, list(box)])
        b.close()
    return np.frombuffer(base64.b64decode(raw), np.uint8).reshape(h, w, 4)[::-1].copy()  # top row = zenith


def downsample(a, k):
    f = a.astype(np.float32) / 255
    rgb = (f[..., :3] ** 2) * f[..., 3:]
    acc = np.concatenate([rgb, f[..., 3:]], -1).reshape(a.shape[0] // k, k, a.shape[1] // k, k, 4).mean((1, 3))
    col = np.sqrt(acc[..., :3] / np.maximum(acc[..., 3:], 1e-3))
    return (np.clip(np.concatenate([col, acc[..., 3:]], -1), 0, 1) * 255 + 0.5).astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview")
    ap.add_argument("--shadows", action="store_true", help="only scripts/cloud-shadow.png")
    args = ap.parse_args()
    if args.shadows:
        bake_shadow()
        raise SystemExit
    full = bake(16384, 4096, 128) if not args.preview else bake(8192, 2048, 128)
    hi = downsample(full, 2)
    if args.preview:
        Image.fromarray(hi[..., :3]).save(args.preview)
    else:
        # High quality on purpose: at 84 the smooth undersides broke up into visible blocks of 16 pixels.
        for name, img, q in (("sky_clouds", hi, 95), ("sky_clouds_low", downsample(hi, 4), 92)):
            path = ROOT / f"assets/textures/{name}.webp"
            Image.fromarray(img, "RGBA").save(path, quality=q, method=5, alpha_quality=100, exact=False)
            print(path.name, img.shape, path.stat().st_size // 1024, "KB")
        bake_shadow()
        import build_assets as ba

        ba._ensure_heavy_deps()
        ba.stamp_light_bake("sky", sorted(ba.TEX_DIR.glob("sky_clouds*.webp")), "python scripts/bake_sky.py")
        ba.refresh_metadata_hashes()
