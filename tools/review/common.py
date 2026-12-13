"""Shared helpers for the Street View review tools.

Single source of truth: modular `src/` + `assets/` (`metadata.json`, `*.bin.gz`, `*.webp`)
and built `dist/`. Legacy `Feissons-sur-Salins.html` is kept only as a frozen historical archive.

Scene frame (same as FRAME in the application): x = Lambert-93 easting - 978100,
z = 6492000 - Lambert-93 northing, y = IGN69 altitude - 1200.
"""
from pathlib import Path
from functools import lru_cache
import base64, gzip, json, os, re, struct, subprocess

ROOT = Path(__file__).resolve().parents[2]
EXTERNAL_DATA = ROOT.parent / "Feissons-3D-external-data"


def external_data_dir(name: str) -> Path:
    """Resolve an external reference-media folder outside Git (sibling folder by default)."""
    env = os.environ.get("FEISSONS_EXTERNAL_DATA")
    if env:
        candidate = Path(env) / name
        if candidate.exists():
            return candidate
    sibling = EXTERNAL_DATA / name
    if sibling.exists():
        return sibling
    local = ROOT / name
    if local.exists():
        return local
    return sibling


DIST = ROOT / "dist"
ASSETS_DIR = ROOT / "assets"
DATA_DIR = ASSETS_DIR / "data"
TERRAIN_DIR = ASSETS_DIR / "terrain"
HTML = ROOT / "Feissons-sur-Salins.html"
STREET = external_data_dir("street-view2")
HERE = Path(__file__).resolve().parent
INDEX = HERE / "index.json"
FRAME = {"x": 978100, "north": 6492000, "datum": 1200}
# Last commit that still embedded the per-building audit records (removed by 9eb2277).
RECORDS_COMMIT = "9eb2277^"
_LANDMARK_INV = {0: "", 1: "church", 2: "chapel", 3: "mairie"}
_ROOF_MAT_INV = {0: None, 1: "zinc", 2: "rustedZinc", 3: "streakedZinc", 4: "slate", 5: "timber", 6: "plaster"}


def default_app_target() -> Path:
    env = os.environ.get("FEISSONS_TARGET")
    if env:
        return Path(env)
    if (DIST / "index.html").is_file():
        return DIST
    raise FileNotFoundError(
        f"Built app not found at {DIST}. Run `npm run build` first, or pass --target http://127.0.0.1:5173/ (or --target Feissons-sur-Salins.html for the frozen archive)."
    )


def _read_bin_or_gz(path: Path) -> bytes:
    if path.name.endswith(".gz"):
        if path.is_file():
            return gzip.decompress(path.read_bytes())
        raw = path.with_name(path.name[:-3])
        if raw.is_file():
            return raw.read_bytes()
    else:
        gz = path.with_name(path.name + ".gz")
        if gz.is_file():
            return gzip.decompress(gz.read_bytes())
        if path.is_file():
            return path.read_bytes()
    raise FileNotFoundError(f"Missing binary asset: {path}")


def unpack_buildings_bin(buf: bytes) -> list:
    magic, version, near1_count, near0_count, near1_len, near0_len = struct.unpack_from("<4sIIIII", buf, 0)
    if magic != b"FBLD" or version != 2 or 24 + near1_len + near0_len != len(buf):
        raise ValueError(f"Invalid buildings.bin payload (magic={magic!r}, version={version})")
    records = []
    pos = 24
    n1_hdr_sz = struct.calcsize("<BBBBf2fBB")
    for _ in range(near1_count):
        flags, r, g, b, base, ax, az, ring_count, fid_len = struct.unpack_from("<BBBBf2fBB", buf, pos)
        pos += n1_hdr_sz
        near = flags & 1
        style = (flags >> 1) & 3
        landmark = _LANDMARK_INV.get((flags >> 3) & 3, "")
        fid = buf[pos : pos + fid_len].decode("ascii") if fid_len else ""
        pos += fid_len
        rings = []
        for _ in range(ring_count):
            (n_pts,) = struct.unpack_from("<H", buf, pos)
            pos += 2
            pts = [list(struct.unpack_from("<3f", buf, pos + 12 * k)) for k in range(n_pts)]
            pos += 12 * n_pts
            rings.append(pts)
        n_verts, n_tris = struct.unpack_from("<HH", buf, pos)
        pos += 4
        verts = [struct.unpack_from("<3f", buf, pos + 12 * k) for k in range(n_verts)]
        pos += 12 * n_verts
        idx_list = struct.unpack_from(f"<{n_tris * 3}H", buf, pos) if n_tris else ()
        pos += 6 * n_tris
        roof = [coord for vi in idx_list for coord in verts[vi]]
        records.append([rings, roof, base, [r, g, b], style, near, landmark, [ax, az], fid])

    n0_hdr_sz = struct.calcsize("<4B3f2hB")
    for _ in range(near0_count):
        flags, r, g, b, base, ox, oz, ax_q, az_q, ring_count = struct.unpack_from("<4B3f2hB", buf, pos)
        pos += n0_hdr_sz
        style = (flags >> 1) & 3
        rings = []
        for _ in range(ring_count):
            (n_pts,) = struct.unpack_from("<H", buf, pos)
            pos += 2
            pts = []
            for _ in range(n_pts):
                dx, dz, dy = struct.unpack_from("<3h", buf, pos)
                pos += 6
                pts.append([ox + dx * 0.01, oz + dz * 0.01, base + dy * 0.01])
            rings.append(pts)
        n_verts, n_tris = struct.unpack_from("<HH", buf, pos)
        pos += 4
        verts = []
        for _ in range(n_verts):
            dx, dz, dy = struct.unpack_from("<3h", buf, pos)
            pos += 6
            verts.append((ox + dx * 0.01, oz + dz * 0.01, base + dy * 0.01))
        idx_list = struct.unpack_from(f"<{n_tris * 3}H", buf, pos) if n_tris else ()
        pos += 6 * n_tris
        roof = [coord for vi in idx_list for coord in verts[vi]]
        records.append([rings, roof, base, [r, g, b], style, 0, "", [ax_q / 32767.0, az_q / 32767.0], ""])
    return records


def unpack_roofs_bin(buf: bytes) -> dict:
    roof_count, patch_count = struct.unpack_from("<HH", buf, 0)
    pos = 4
    roofs = {}
    for _ in range(roof_count):
        fid_len, flags = struct.unpack_from("<BB", buf, pos)
        pos += 2
        fid = buf[pos : pos + fid_len].decode("ascii")
        pos += fid_len
        roof = {}
        mat = _ROOF_MAT_INV.get((flags >> 2) & 7)
        if mat is not None:
            roof["material"] = mat
        if flags & 1:
            roof["minHeight"], roof["maxHeight"] = struct.unpack_from("<ff", buf, pos)
            pos += 8
        if flags & 2:
            (roof["color"],) = struct.unpack_from("<I", buf, pos)
            pos += 4
        (m_len,) = struct.unpack_from("<I", buf, pos)
        pos += 4
        roof["mesh"] = list(struct.unpack_from(f"<{m_len}f", buf, pos)) if m_len else []
        pos += 4 * m_len
        (e_len,) = struct.unpack_from("<I", buf, pos)
        pos += 4
        if e_len:
            roof["eaves"] = list(struct.unpack_from(f"<{e_len}f", buf, pos))
        pos += 4 * e_len
        (s_cnt,) = struct.unpack_from("<H", buf, pos)
        pos += 2
        if s_cnt:
            steps = []
            for _ in range(s_cnt):
                pt_cnt = buf[pos]
                pos += 1
                face = [list(struct.unpack_from("<3f", buf, pos + 12 * k)) for k in range(pt_cnt)]
                pos += 12 * pt_cnt
                steps.append(face)
            roof["steps"] = steps
        (run_cnt,) = struct.unpack_from("<H", buf, pos)
        pos += 2
        if run_cnt:
            runs = []
            for _ in range(run_cnt):
                tri_idx, mat_enum, col = struct.unpack_from("<HBI", buf, pos)
                pos += 7
                runs.append([tri_idx, _ROOF_MAT_INV.get(mat_enum), col])
            roof["materialRuns"] = runs
        ring_cnt = buf[pos]
        pos += 1
        if ring_cnt:
            rings = []
            for _ in range(ring_cnt):
                (pt_cnt,) = struct.unpack_from("<H", buf, pos)
                pos += 2
                ring = [list(struct.unpack_from("<3f", buf, pos + 12 * k)) for k in range(pt_cnt)]
                pos += 12 * pt_cnt
                rings.append(ring)
            roof["rings"] = rings
        wj_cnt = buf[pos]
        pos += 1
        if wj_cnt:
            wj = []
            for _ in range(wj_cnt):
                (edge_cnt,) = struct.unpack_from("<H", buf, pos)
                pos += 2
                ring = []
                for _ in range(edge_cnt):
                    span_cnt = buf[pos]
                    pos += 1
                    edge = [list(struct.unpack_from("<4f", buf, pos + 16 * k)) for k in range(span_cnt)]
                    pos += 16 * span_cnt
                    ring.append(edge)
                wj.append(ring)
            roof["wallJoins"] = wj
        roofs[fid] = roof
    patches = {}
    for _ in range(patch_count):
        fid_len, f_cnt = struct.unpack_from("<BI", buf, pos)
        pos += 5
        fid = buf[pos : pos + fid_len].decode("ascii")
        pos += fid_len
        patches[fid] = list(struct.unpack_from(f"<{f_cnt}f", buf, pos)) if f_cnt else []
        pos += 4 * f_cnt
    return {"roofs": roofs, "patches": patches}


def html_block(text: bytes, block_id: str) -> bytes:
    i = text.find(b'id="' + block_id.encode() + b'"')
    i = text.find(b">", i) + 1
    return text[i:text.find(b"</script>", i)]


@lru_cache(maxsize=2)
def geography(source: str | None = None):
    src = source or os.environ.get("FEISSONS_SOURCE", "assets")
    if src == "html":
        raw = html_block(HTML.read_bytes(), "geography")
        return restore_roof_scan_meshes(json.loads(gzip.decompress(base64.b64decode(raw))))
    meta = json.loads((DATA_DIR / "metadata.json").read_text(encoding="utf8"))
    meta["buildings"] = unpack_buildings_bin(_read_bin_or_gz(DATA_DIR / "buildings.bin.gz"))
    return restore_roof_scan_meshes(meta)


@lru_cache(maxsize=2)
def reconstructed_roofs(source: str | None = None):
    src = source or os.environ.get("FEISSONS_SOURCE", "assets")
    if src == "html":
        return json.loads(gzip.decompress(base64.b64decode(json.loads(html_block(HTML.read_bytes(), "reconstructed-roofs")))))
    return unpack_roofs_bin(_read_bin_or_gz(DATA_DIR / "roofs.bin.gz"))


def restore_roof_scan_meshes(geo):
    """Put back the roof-scan meshes the page never reads (moved out by tools/perf/split_roof_meshes.py)."""
    sidecar = HERE / "roof-scan-meshes.json.gz"
    if sidecar.exists():
        for fid, mesh in json.loads(gzip.decompress(sidecar.read_bytes())).items():
            geo["roofScans"].setdefault(fid, {}).setdefault("mesh", mesh)
    return geo


def _decode_grad_bytes(raw: bytes, w: int, h: int):
    import numpy as np
    n = w * h
    b = np.frombuffer(raw, np.uint8).astype(np.int64)
    z = (b[:n] | b[n:] << 8).reshape(h, w)
    s = (z >> 1) ^ -(z & 1)
    v = np.zeros_like(s)
    v[0] = np.cumsum(s[0]) & 0xffff
    for j in range(1, h):
        r = s[j].copy(); r[1:] += v[j - 1, 1:] - v[j - 1, :-1]; r[0] += v[j - 1, 0]
        v[j] = np.cumsum(r) & 0xffff
    return v


@lru_cache(maxsize=16)
def _grid(key):
    import numpy as np
    d = geography()["terrain"][key]
    if "file" in d:
        raw_all = _read_bin_or_gz(TERRAIN_DIR / d["file"])
        off = d.get("byteOffset", 0)
        ln = d.get("byteLength", len(raw_all) - off)
        raw = raw_all[off : off + ln]
        v = _decode_grad_bytes(raw, d["w"], d["h"])
        return v.astype(float) / d.get("scale", 10) - d.get("offset", 1250)
    raw = gzip.decompress(base64.b64decode(d["b64"]))
    if d.get("codec") == "grad":  # see tools/perf/pack_payload.py
        return _decode_grad_bytes(raw, d["w"], d["h"]).astype(float) / d.get("scale", 10) - d.get("offset", 1250)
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


def write_html(data: bytes, allow_legacy: bool = False):
    """Legacy HTML writer (frozen archive guard: refuses to mutate Feissons-sur-Salins.html unless allow_legacy=True)."""
    if not allow_legacy and os.environ.get("FEISSONS_ALLOW_LEGACY_HTML") != "1":
        raise RuntimeError(
            "Feissons-sur-Salins.html is a frozen historical archive (src/ + assets/ is the single source of truth). "
            "Pass --allow-legacy-html (or set FEISSONS_ALLOW_LEGACY_HTML=1) only if explicitly maintaining the archive."
        )
    import time
    for attempt in range(12):
        try:
            HTML.write_bytes(data)
            return
        except OSError:
            time.sleep(.5)
    HTML.write_bytes(data)
