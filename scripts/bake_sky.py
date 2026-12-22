"""Offline bake of the clouds: assets/textures/sky_clouds.webp (4096x1024) and sky_clouds_low.webp.

The sun never moves and neither do the clouds, so they are ray-marched once, offline, at a quality no
frame could afford (cumulus with 8 shadow samples per step and several scattering orders, plus a
cirrus veil), and the page only samples a texture. Runs a WebGL2 shader in headless Chrome:

    python scripts/bake_sky.py [--preview out.jpg]

Encoding (src/shaders/sky.frag.glsl): rgb = sqrt(radiance / 2), a = opacity; u = azimuth
atan(z, x) / 2 pi (repeat), v = sqrt(elevation / 90 deg), bottom row at the horizon.
"""
import argparse, base64, io, re
from pathlib import Path

import numpy as np
from PIL import Image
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
const float R0=6371e3, B=1500., T=3600.;
float alt(vec3 p){return length(p+vec3(0.,R0,0.))-R0;}
// Cumulus: broken fields, thicker towards the far ranges, clear overhead and around the sun.
float cumulus(vec3 p,bool fine){
  float h=(alt(p)-B)/(T-B); if(h<0.||h>1.)return 0.;
  // No axis of the noise lattices may show: turn the domain, and bend it.
  vec3 q=p/1000.;
  float field=fbm(vec3(q.x*.105,q.z*.105,3.7));
  vec3 r=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60)*q;
  r+=(vec3(fbm(r*.9+3.),fbm(r*.9+31.),fbm(r*.9+57.))-.5)*1.5;
  float far=smoothstep(4.,26.,length(q.xz));
  // Domes: the cover shrinks with height, so the sides lean in.
  field-=.085*h*h+.05*(fbm(r*1.7+9.)-.5);
  float cover=smoothstep(.50-.085*far,.70-.04*far,field);
  if(cover<=0.)return 0.;
  float top=mix(.28,1.,smoothstep(.2,.9,cover));
  float profile=smoothstep(0.,.07,h)*(1.-smoothstep(top*.45,top,h));
  float billow=.50*wor(r*1.05)+.31*wor(r*2.3+5.)+.19*wor(r*4.9);
  float d=remap(billow*.72+.28*vn(r*.6),1.-cover*profile*1.02,1.12-cover*.12);
  if(d<=0.)return 0.;
  if(fine){float e=.50*wor(r*8.7)+.32*wor(r*18.)+.18*wor(r*37.);d=sat(d-(1.-e)*mix(.42,.12,sat(d*2.6))*(1.-h*.2));}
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
  t1=min(t1,t0+26000.);
  const int N=320; float dt=(t1-t0)/float(N);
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
    vec3 amb=mix(vec3(.155,.180,.215),vec3(.26,.345,.49),smoothstep(0.,.8,h));
    vec3 S=vec3(1.0,.955,.89)*sunL*powder*.255+amb*(.52+.48*h);
    float st=exp(-s*dt); L+=Tr*(1.-st)*S; dist+=Tr*(1.-st)*t; wsum+=Tr*(1.-st); Tr*=st;
  }
  float A=1.-Tr; vec3 C=A>0.?L/max(A,1e-4):vec3(0.);
  if(wsum>0.){float m=dist/wsum;vec3 tr=exp(-m*vec3(.9,1.35,2.3)*1.15e-5);C=C*tr+skyHorizonBase(normalize(vec3(d.x,max(d.y,.05),d.z)),uSunDir)*(1.-tr);A*=1.-smoothstep(60000.,125000.,m)*.8;}
  // Cirrus at 8 km: combed ice streaks, thin and very bright towards the sun.
  float H=8200.; float tc=-b+sqrt(b*b+2.*R0*H+H*H); vec3 c=d*tc/1000.;
  vec2 w=mat2(.86,.51,-.51,.86)*c.xz; 
  vec2 wp=w+vec2(fbm(vec3(w*.05,1.))*9.,fbm(vec3(w*.06,8.))*7.);
  float veil=smoothstep(.47,.78,fbm(vec3(wp*.040,2.)));
  float comb=fbm(vec3(wp.x*.055,wp.y*.42,5.)); float fib=fbm(vec3(wp.x*.20,wp.y*1.9,9.));
  float ci=veil*smoothstep(.34,.80,comb*.62+fib*.38)*.62*smoothstep(.02,.16,d.y);
  vec3 cc=vec3(.60,.66,.75)+vec3(.55,.50,.42)*pow(max(mu,0.),6.);
  float A2=A+ci*(1.-A); C=A2>0.?(C*A+cc*ci*(1.-A))/A2:vec3(.6,.66,.75);
  o=vec4(sqrt(clamp(C*.5,0.,1.)),A2);
}"""


def bake(w, h, tile=256):
    sky = (ROOT / "src/shaders/skyHorizon.glsl").read_text(encoding="utf-8")
    html = "<canvas id=c></canvas>"
    js = """([frag,w,h,sun,tile])=>{const c=document.getElementById('c');c.width=c.height=tile;
      const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false,alpha:true});
      const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x;};
      const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,`#version 300 es
      void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,0.,1.);}`));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);gl.useProgram(p);
      const u=n=>gl.getUniformLocation(p,n);gl.uniform2f(u('uSize'),w,h);gl.uniform3f(u('uSunDir'),...sun);
      const out=new Uint8Array(w*h*4),px=new Uint8Array(tile*tile*4);gl.viewport(0,0,tile,tile);
      for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){gl.uniform2f(u('uOff'),x,y);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,tile,tile,gl.RGBA,gl.UNSIGNED_BYTE,px);
        for(let r=0;r<tile;r++)out.set(px.subarray(r*tile*4,(r+1)*tile*4),((y+r)*w+x)*4);}
      let s='';for(let i=0;i<out.length;i+=32768)s+=String.fromCharCode.apply(null,out.subarray(i,i+32768));return btoa(s);}"""
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        p = b.new_page()
        p.set_content(html)
        raw = p.evaluate(js, [FRAG.replace("SKY", sky), w, h, SUN.tolist(), tile])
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
    args = ap.parse_args()
    full = bake(8192, 2048) if not args.preview else bake(4096, 1024)
    hi = downsample(full, 2)
    if args.preview:
        Image.fromarray(hi[..., :3]).save(args.preview)
    else:
        for name, img, q in (("sky_clouds", hi, 84), ("sky_clouds_low", downsample(hi, 2), 80)):
            path = ROOT / f"assets/textures/{name}.webp"
            Image.fromarray(img, "RGBA").save(path, quality=q, method=6, alpha_quality=85, exact=False)
            print(path.name, img.shape, path.stat().st_size // 1024, "KB")
        import build_assets as ba

        ba._ensure_heavy_deps()
        ba.stamp_light_bake("sky", sorted(ba.TEX_DIR.glob("sky_clouds*.webp")), "python scripts/bake_sky.py")
        ba.refresh_metadata_hashes()
