"""Side-by-side comparison of a DJI photo with the 3D scene rendered from the recorded pose.

  python tools/review/drone.py DJI_0050.JPG --out DIR [--takeoff Y] [--dx 0 --dz 0 --dyaw 0 --dpitch 0]
      [--crop x0,y0,x1,y1]   fraction of the frame to keep (both images), e.g. 0.3,0.2,0.8,0.8
      [--tag name] [--only photo|scene]

The pose comes from the XMP block written by the aircraft (GPS, relative altitude, gimbal yaw/pitch).
Relative altitude counts from the take-off point: --takeoff gives its scene height (default: the model
ground under the aircraft). The FC3170 camera has a 24 mm equivalent lens: 71.6 x 56.8 degrees in 4:3.
Gimbal yaw is a true bearing; the scene uses Lambert-93 grid north (convergence 2.58 degrees).
"""
import argparse, math, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
from pyproj import Transformer
from common import FRAME, external_data_dir, ground
from sv import CONVERGENCE
from shoot import shoot

Image.MAX_IMAGE_PIXELS = None
ap = argparse.ArgumentParser()
ap.add_argument("photo"); ap.add_argument("--out", default="."); ap.add_argument("--takeoff", type=float)
ap.add_argument("--dx", type=float, default=0); ap.add_argument("--dz", type=float, default=0); ap.add_argument("--dy", type=float, default=0)
ap.add_argument("--dyaw", type=float, default=0); ap.add_argument("--dpitch", type=float, default=0)
ap.add_argument("--crop"); ap.add_argument("--tag", default="now"); ap.add_argument("--only")
ap.add_argument("--width", type=int, default=1200)
ap.add_argument("--target", default=None, help="Target dist/ (default), http(s):// URL, or archive HTML")
a = ap.parse_args()
path = external_data_dir("drone-feissons-et-maison") / a.photo
raw = path.read_bytes()[:300000]
meta = {k.decode(): float(v) for k, v in re.findall(rb'drone-dji:(\w+)="([-+\d.]+)"', raw)}
lon = meta.get("GpsLongitude", meta.get("GpsLongtitude"))
e, n = Transformer.from_crs(4326, 2154, always_xy=True).transform(lon, meta["GpsLatitude"])
x, z = e - FRAME["x"] + a.dx, FRAME["north"] - n + a.dz
takeoff = a.takeoff if a.takeoff is not None else ground(x, z)
y = takeoff + meta["RelativeAltitude"] + a.dy
yaw = math.radians(meta["GimbalYawDegree"] - CONVERGENCE + a.dyaw)
pitch = math.radians(meta["GimbalPitchDegree"] + a.dpitch)
direction = [math.sin(yaw) * math.cos(pitch), math.sin(pitch), -math.cos(yaw) * math.cos(pitch)]
target = [x + direction[0] * 50, y + direction[1] * 50, z + direction[2] * 50]
up = [math.sin(yaw), 0, -math.cos(yaw)] if abs(meta["GimbalPitchDegree"] + a.dpitch) > 80 else [0, 1, 0]
size = (a.width, round(a.width * 3 / 4))
vfov = math.degrees(2 * math.atan(12.98 / 24))
print("eye", [round(v, 2) for v in (x, y, z)], "yaw", round(math.degrees(yaw), 1), "pitch", round(math.degrees(pitch), 1), "takeoff", round(takeoff, 2))
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
stem = Path(a.photo).stem
tiles = []
if a.only != "scene":
    photo = ImageOps.exif_transpose(Image.open(path)).convert("RGB").resize(size, Image.Resampling.LANCZOS)
    tiles.append(("Photo " + stem, photo))
if a.only != "photo":
    files, errors, _ = shoot([{"name": f"drone-{stem}-{a.tag}", "eye": [x, y, z], "target": target, "fov": vfov, "up": up}], out, size, html=a.target)
    tiles.append(("3D " + a.tag, Image.open(files[0])))
if a.crop:
    c = list(map(float, a.crop.split(",")))
    tiles = [(t, im.crop((round(c[0] * size[0]), round(c[1] * size[1]), round(c[2] * size[0]), round(c[3] * size[1])))) for t, im in tiles]
w, h = tiles[0][1].size
scale = min(1.0, 900 / w) if len(tiles) > 1 else 1.0
sheet = Image.new("RGB", (round(w * scale) * len(tiles), round(h * scale) + 22), "#162127"); d = ImageDraw.Draw(sheet)
font = ImageFont.truetype("arialbd.ttf", 15)
for i, (title, im) in enumerate(tiles):
    sheet.paste(im.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS), (i * round(w * scale), 22))
    d.text((i * round(w * scale) + 5, 3), title, fill="white", font=font)
result = out / f"drone-{stem}-{a.tag}.jpg"; sheet.save(result, quality=90); print(result)
