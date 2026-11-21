"""Shared helpers for the Street View review tools.

Scene frame (same as FRAME in the application): x = Lambert-93 easting - 978100,
z = 6492000 - Lambert-93 northing, y = IGN69 altitude - 1200.
"""
from pathlib import Path
from functools import lru_cache
import base64, gzip, json, re, subprocess

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "Feissons-sur-Salins.html"
STREET = ROOT / "street-view2"
HERE = Path(__file__).resolve().parent
INDEX = HERE / "index.json"
FRAME = {"x": 978100, "north": 6492000, "datum": 1200}
# Last commit that still embedded the per-building audit records (removed by 04e3f62).
RECORDS_COMMIT = "04e3f62^"


def html_block(text: bytes, block_id: str) -> bytes:
    i = text.find(b'id="' + block_id.encode() + b'"')
    i = text.find(b">", i) + 1
    return text[i:text.find(b"</script>", i)]


@lru_cache(maxsize=1)
def geography():
    raw = html_block(HTML.read_bytes(), "geography")
    return restore_roof_scan_meshes(json.loads(gzip.decompress(base64.b64decode(raw))))


def restore_roof_scan_meshes(geo):
    """Put back the roof-scan meshes the page never reads (moved out by tools/perf/split_roof_meshes.py)."""
    sidecar = HERE / "roof-scan-meshes.json.gz"
    if sidecar.exists():
        for fid, mesh in json.loads(gzip.decompress(sidecar.read_bytes())).items():
            geo["roofScans"].setdefault(fid, {}).setdefault("mesh", mesh)
    return geo


@lru_cache(maxsize=8)
def _grid(key):
    import numpy as np
    d = geography()["terrain"][key]
    raw = gzip.decompress(base64.b64decode(d["b64"]))
    if d.get("codec") == "grad":  # see tools/perf/pack_payload.py
        n = d["w"] * d["h"]
        b = np.frombuffer(raw, np.uint8).astype(np.int64)
        z = (b[:n] | b[n:] << 8).reshape(d["h"], d["w"])
        s = (z >> 1) ^ -(z & 1)
        v = np.zeros_like(s)
        v[0] = np.cumsum(s[0]) & 0xffff
        for j in range(1, d["h"]):
            r = s[j].copy(); r[1:] += v[j - 1, 1:] - v[j - 1, :-1]; r[0] += v[j - 1, 0]
            v[j] = np.cumsum(r) & 0xffff
        return v.astype(float) / d.get("scale", 10) - d.get("offset", 1250)
    arr = np.frombuffer(raw, dtype="<u2").reshape(d["h"], d["w"])
    return np.cumsum(arr, axis=1, dtype="uint16").astype(float) / d.get("scale", 10) - d.get("offset", 1250)


def ground(x, z):
    """Approximate terrain height (village/core grids, nearest sample)."""
    g = geography()
    for key in ("home", "village", "core", "mid"):
        d = g["terrain"][key]
        a, b, c, e = d["box"]
        if a <= x <= c and b <= z <= e:
            return float(_grid(key)[round((z - b) / (e - b) * (d["h"] - 1)), round((x - a) / (c - a) * (d["w"] - 1))])
    raise ValueError((x, z))


def building_records():
    """The 176 audited buildings (number, BD TOPO id, centre, notes) from git history."""
    text = subprocess.run(["git", "show", f"{RECORDS_COMMIT}:Feissons-sur-Salins.html"], cwd=ROOT,
                          capture_output=True, check=True).stdout
    m = re.search(rb'<script type="application/json" id="building-records">(.*?)</script>', text, re.S)
    return json.loads(m[1])["buildings"]


def load_index():
    return json.loads(INDEX.read_text(encoding="utf8"))


def write_html(data: bytes):
    """Write the application file, retrying while another process (indexer, preview server) holds it."""
    import time
    for attempt in range(12):
        try:
            HTML.write_bytes(data)
            return
        except OSError:
            time.sleep(.5)
    HTML.write_bytes(data)
