"""Build index.json: audited buildings, local panorama positions and candidate views.

Usage: python tools/review/build_index.py
Reads street-view2/manifest.json (not versioned) and the building records kept in git history.
"""
import json, math
from pyproj import Transformer
from common import STREET, INDEX, FRAME, building_records, geography

to_l93 = Transformer.from_crs(4326, 2154, always_xy=True)
manifest = json.loads((STREET / "manifest.json").read_bytes().decode("cp1252"))
panos = []
for p in manifest["panoramas"]:
    if not (STREET / "web" / f"{p['id']}.jpg").exists():
        continue
    e, n = to_l93.transform(p["lon"], p["lat"])
    panos.append({"id": p["id"], "xz": [round(e - FRAME["x"], 2), round(FRAME["north"] - n, 2)],
                  "elevation": p.get("elevation"), "heading_deg": p["heading_deg"], "pitch_deg": p.get("pitch_deg") or 0,
                  "roll_deg": p.get("roll_deg") or 0, "date": p.get("date"), "kind": p.get("kind")})

footprints = {b[8]: b[0][0] for b in geography()["buildings"] if b[8]}
buildings = []
for r in building_records():
    ring = footprints.get(r["id"])
    x, z, h = r["center"]
    views = sorted(({"id": p["id"], "distance": round(math.hypot(p["xz"][0] - x, p["xz"][1] - z), 1),
                     "azimuth": round(math.degrees(math.atan2(x - p["xz"][0], -(z - p["xz"][1]))) % 360, 1)}
                    for p in panos), key=lambda v: v["distance"])
    buildings.append({"number": r["number"], "id": r["id"], "center": [round(x, 2), round(z, 2)],
                      "roof": r["roof"], "base": r["base"], "top": h,
                      "ring": [[round(a, 2), round(b, 2)] for a, b, *_ in ring] if ring else None,
                      "confirmed": r.get("confirmed", []), "uncertain": r.get("uncertain", []),
                      "views": [v for v in views if v["distance"] < 60][:14]})
INDEX.write_text(json.dumps({"panoramas": panos, "buildings": buildings}, ensure_ascii=False), encoding="utf8")
print(len(panos), "panoramas,", len(buildings), "buildings ->", INDEX)
