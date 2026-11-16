"""Side-by-side of any local photograph and the scene rendered from a hand-given pose.

  python tools/review/photo.py PATH --eye x,y,z --target x,y,z [--hfov 69] [--out DIR] [--tag name]

For phone pictures without orientation data: start from the EXIF position (printed when present),
then adjust eye/target until landmarks line up.
"""
import argparse, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps, ExifTags
from pyproj import Transformer
from common import ROOT, FRAME
from shoot import shoot

ap = argparse.ArgumentParser()
ap.add_argument("photo"); ap.add_argument("--eye"); ap.add_argument("--target"); ap.add_argument("--hfov", type=float, default=69)
ap.add_argument("--out", default="."); ap.add_argument("--tag", default="now"); ap.add_argument("--width", type=int, default=900)
a = ap.parse_args()
path = Path(a.photo) if Path(a.photo).is_absolute() else ROOT / a.photo
source = Image.open(path)
try:
    gps = source.getexif().get_ifd(ExifTags.IFD.GPSInfo)
    lat = float(gps[2][0]) + float(gps[2][1]) / 60 + float(gps[2][2]) / 3600
    lon = float(gps[4][0]) + float(gps[4][1]) / 60 + float(gps[4][2]) / 3600
    e, n = Transformer.from_crs(4326, 2154, always_xy=True).transform(lon, lat)
    print("EXIF position in the scene frame: x=%.1f z=%.1f" % (e - FRAME["x"], FRAME["north"] - n))
except Exception:
    print("no EXIF position")
if not a.eye:
    raise SystemExit
photo = ImageOps.exif_transpose(source).convert("RGB")
size = (a.width, round(a.width * photo.height / photo.width))
photo = photo.resize(size, Image.Resampling.LANCZOS)
vfov = math.degrees(2 * math.atan(math.tan(math.radians(a.hfov / 2)) * size[1] / size[0]))
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
files, errors, _ = shoot([{"name": f"photo-{path.stem}-{a.tag}", "eye": list(map(float, a.eye.split(","))), "target": list(map(float, a.target.split(","))), "fov": vfov}], out, size)
sheet = Image.new("RGB", (size[0] * 2, size[1] + 22), "#162127"); d = ImageDraw.Draw(sheet)
font = ImageFont.truetype("arialbd.ttf", 15)
sheet.paste(photo, (0, 22)); sheet.paste(Image.open(files[0]), (size[0], 22))
d.text((5, 3), "Photo " + path.name, fill="white", font=font); d.text((size[0] + 5, 3), "3D " + a.tag, fill="white", font=font)
result = out / f"photo-{path.stem}-{a.tag}.jpg"; sheet.save(result, quality=90); print(result)
