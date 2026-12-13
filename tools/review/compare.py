"""Side-by-side Street View / 3D comparison for one audited building.

  python tools/review/compare.py 56 --sheet               contact sheet of the nearest panoramas
  python tools/review/compare.py 56 --views 0,2 --tag before
  python tools/review/compare.py 56 --pano ID --target x,y,z --hfov 60 [--app TARGET]

Views are indexes into the building's panorama list (nearest first). Output goes to --out.
"""
import argparse, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from sv import index, view, vfov, eye_of
from shoot import shoot

ap = argparse.ArgumentParser()
ap.add_argument("number", type=int)
ap.add_argument("--views", default="0,1,2")
ap.add_argument("--pano", action="append", default=[])
ap.add_argument("--target")
ap.add_argument("--hfov", type=float, default=0)
ap.add_argument("--tag", default="now")
ap.add_argument("--out", default=".")
ap.add_argument("--sheet", action="store_true")
ap.add_argument("--size", default="900x640")
ap.add_argument("--reduce", type=int, default=2)
ap.add_argument("--only", choices=["street", "scene"], default=None)
ap.add_argument("--app", "--url", "--html", dest="app_target", default=None, help="Target dist/ (default), http(s):// URL, or archive HTML")
a = ap.parse_args()
idx = index(); b = idx["by_number"][a.number]
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
size = tuple(map(int, a.size.split("x")))
font = ImageFont.truetype("arialbd.ttf", 15)
cx, cz = b["center"]
target = list(map(float, a.target.split(","))) if a.target else [cx, max(b["base"] + 1.6, (b["base"] + b["top"]) / 2), cz]

if a.sheet:
    cols, tw, th = 4, 480, 340
    views = b["views"][:12]
    sheet = Image.new("RGB", (cols * tw, math.ceil(len(views) / cols) * (th + 22)), "#162127"); d = ImageDraw.Draw(sheet)
    for i, v in enumerate(views):
        p = idx["by_id"][v["id"]]
        im, eye = view(p, target, (tw, th), 85 if v["distance"] < 14 else 70 if v["distance"] < 30 else 50, 4)
        x, y = (i % cols) * tw, (i // cols) * (th + 22)
        sheet.paste(im, (x, y + 22))
        d.text((x + 4, y + 3), f"#{i} {v['id'][:10]} d={v['distance']}m az={v['azimuth']:.0f} {str(p['date'])[9:13]}", fill="white", font=font)
    path = out / f"sheet-{a.number}.jpg"; sheet.save(path, quality=88); print(path)
    raise SystemExit

chosen = [idx["by_id"][i] for i in a.pano] or [idx["by_id"][b["views"][int(i)]["id"]] for i in a.views.split(",")]
poses, refs = [], []
for k, p in enumerate(chosen):
    eye = eye_of(p)
    dist = math.hypot(eye[0] - target[0], eye[2] - target[2])
    hfov = a.hfov or (86 if dist < 13 else 74 if dist < 22 else 60 if dist < 35 else 46)
    if a.only != "scene":
        im, eye = view(p, target, size, hfov, a.reduce)
        refs.append(im)
    poses.append({"name": f"scene-{a.number}-{a.tag}-{k}", "eye": eye, "target": target, "fov": vfov(hfov, size)})
    print(k, p["id"], "eye", [round(v, 2) for v in eye], "target", [round(v, 2) for v in target], "hfov", hfov, flush=True)
files = []
if a.only != "street":
    files, errors, _ = shoot(poses, out, size, html=a.app_target)
columns = ([("Street View", refs)] if refs else []) + ([("3D " + a.tag, [Image.open(f) for f in files])] if files else [])
sheet = Image.new("RGB", (size[0] * len(columns), (size[1] + 24) * len(chosen)), "#162127"); d = ImageDraw.Draw(sheet)
for j, (label, images) in enumerate(columns):
    for k, im in enumerate(images):
        sheet.paste(im, (j * size[0], k * (size[1] + 24) + 24))
        d.text((j * size[0] + 5, k * (size[1] + 24) + 4), f"{a.number} - {label} - {chosen[k]['id'][:10]}", fill="white", font=font)
path = out / f"compare-{a.number}-{a.tag}.jpg"; sheet.save(path, quality=90); print(path)
