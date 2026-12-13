"""Compare each building's roof tint with the median roof colour of the Savoie PCRS 5 cm.

  python tools/review/roof_colors.py [--json out.json]

The tint is resolved like the application does (reconstructed-roofs colour, then the streetFacades
"roof" key, then the survey palette, then the BD TOPO colour). The PCRS colour is the median of the
pixels inside the footprint shrunk by 0.6 m (or 30 % for small roofs).
"""
import argparse, colorsys, json, re
import numpy as np
from shapely.geometry import Polygon
from common import ROOT, geography, reconstructed_roofs
from sv import index
from pcrs import pcrs_crop

ap = argparse.ArgumentParser(); ap.add_argument("--json")
ap.add_argument("--legacy-html", action="store_true", help="Read frozen Feissons-sur-Salins.html instead of src/ + assets/")
a = ap.parse_args()
src = "html" if a.legacy_html else "assets"
g = geography(src); idx = index()
recon = reconstructed_roofs(src)["roofs"]
street_src = (ROOT / "src" / "buildings" / "facades" / "streetFacadesData.js").read_text(encoding="utf8")
street = {m[0]: int(m[1], 16) for m in re.findall(r"(BATIMENT\d+):\{number:\d+[^\n]*?roof:0x([0-9a-fA-F]{6})", street_src)}
rows = []
for b in idx["buildings"]:
    fid = b["id"]
    rec = next(x for x in g["buildings"] if x[8] == fid)
    r = recon.get(fid, {})
    if r.get("color") is not None: tint, src = r["color"], "recon"
    elif fid in street: tint, src = street[fid], "street"
    elif (g["residentialPalette"].get(fid) or {}).get("roof"): tint, src = int(g["residentialPalette"][fid]["roof"][1:], 16), "palette"
    else: tint, src = (rec[3][0] << 16) | (rec[3][1] << 8) | rec[3][2], "bdtopo"
    poly = Polygon([(p[0], p[1]) for p in rec[0][0]]).buffer(0)
    shrink = poly.buffer(-.6)
    if shrink.area < poly.area * .3: shrink = poly.buffer(-.3)
    x0, z0, x1, z1 = poly.bounds
    S = 4
    try:
        im = np.asarray(pcrs_crop([x0, z0, x1, z1], S)).reshape(-1, 3)
    except SystemExit:
        continue
    h, w = round((z1 - z0) * S), round((x1 - x0) * S)
    xs = x0 + (np.arange(w) + .5) / S; zs = z0 + (np.arange(h) + .5) / S
    X, Z = np.meshgrid(xs, zs)
    import shapely
    inside = shapely.contains_xy(shrink, X.ravel(), Z.ravel())
    px = im[:len(inside)][inside]
    if len(px) < 20: continue
    med = np.median(px, axis=0)
    tr, tg, tb = (tint >> 16) & 255, (tint >> 8) & 255, tint & 255
    hp = colorsys.rgb_to_hsv(*(med / 255)); ht = colorsys.rgb_to_hsv(tr / 255, tg / 255, tb / 255)
    red = lambda c: c[0] > c[2] + 25
    rows.append({"n": b["number"], "fid": fid, "src": src, "tint": f"{tint:06x}", "pcrs": "%02x%02x%02x" % tuple(int(v) for v in med),
                 "dv": round(hp[2] - ht[2], 2), "pcrsRed": bool(red(med)), "tintRed": bool(red((tr, tg, tb)))})
for r in sorted(rows, key=lambda r: -abs(r["dv"])):
    flag = ("HUE " if r["pcrsRed"] != r["tintRed"] else "    ") + ("VAL" if abs(r["dv"]) > .2 else "   ")
    if flag.strip(): print(f"{r['n']:>4} {r['src']:7} tint {r['tint']} pcrs {r['pcrs']} dv {r['dv']:+.2f} {flag}")
if a.json: json.dump(rows, open(a.json, "w"), indent=1)
