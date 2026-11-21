"""Shrink the data embedded in Feissons-sur-Salins.html without changing what the scene draws.

Idempotent; run from the repository root:  python tools/perf/pack_payload.py

1. The large terrain grids "far", "mid" and "core" are re-encoded
   losslessly with the "grad" codec: each 16-bit sample is predicted from its west, north and
   north-west neighbours (left + up - upleft), the residual is taken modulo 65536, zigzag-mapped
   and stored as two byte planes (low bytes, then high bytes) before gzip. The decoded heights are
   bit-identical to the former row-delta encoding (checked here before writing).
2. The two surface models "surfaceCore" (1 m) and "surfaceVillage" (0.5 m) only bound the camera
   height during the animated flights between viewpoints (flightSurface). They are replaced by
   conservative grids, 4 m and 1 m: every node keeps the maximum of the original surface over a
   window of +/- one node spacing, so a bilinear sample anywhere is never below the original
   surface. Nothing drawn reads them.
3. Orthophoto entries that the module never reads ("map", "pavedGround") are dropped. The JPEG
   "reference" orthophoto was only decoded to build the meadow tone texture: that texture is now
   baked by tools/perf/bake_meadow_tone.py (stored under "meadowTone") and the JPEG is kept for the
   review tools in tools/review/reference-ortho.jpg.
"""
import base64, gzip, json, sys, time
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "Feissons-sur-Salins.html"
REFERENCE = ROOT / "tools" / "review" / "reference-ortho.jpg"
SURFACE_STEP = {"surfaceCore": 4, "surfaceVillage": 2}  # in source cells (1 m and 0.5 m)
# The other grids keep the row-delta codec: they are small, and tools/review/terrain140.py rewrites
# the "village" grid in that format.
GRAD_GRIDS = ("far", "mid", "core")


def block(text, block_id):
    i = text.find(b'id="' + block_id.encode() + b'"')
    i = text.find(b">", i) + 1
    return i, text.find(b"</script>", i)


def decode_legacy(entry):
    delta = np.frombuffer(gzip.decompress(base64.b64decode(entry["b64"])), "<u2").reshape(entry["h"], entry["w"])
    return np.cumsum(delta, axis=1, dtype=np.uint16).astype(np.int64)


def encode_grad(v):
    p = np.zeros_like(v)
    p[0, 1:] = v[0, :-1]
    p[1:, 0] = v[:-1, 0]
    p[1:, 1:] = v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1]
    s = (v - p) % 65536
    s = np.where(s >= 32768, s - 65536, s)
    z = ((s << 1) ^ (s >> 63)) & 0xffff
    planes = np.frombuffer(z.astype("<u2").tobytes(), np.uint8).reshape(-1, 2)
    return base64.b64encode(gzip.compress(planes[:, 0].tobytes() + planes[:, 1].tobytes(), 9, mtime=0)).decode()


def decode_grad(entry):
    raw = np.frombuffer(gzip.decompress(base64.b64decode(entry["b64"])), np.uint8)
    n = entry["w"] * entry["h"]
    z = (raw[:n].astype(np.int64) | (raw[n:].astype(np.int64) << 8)).reshape(entry["h"], entry["w"])
    s = (z >> 1) ^ -(z & 1)
    v = np.zeros_like(s)
    h, w = s.shape
    v[0] = np.cumsum(s[0]) & 0xffff
    for j in range(1, h):  # row j from row j-1: v[j,i] = v[j,i-1] + v[j-1,i] - v[j-1,i-1] + s
        d = s[j].copy(); d[1:] += v[j - 1, 1:] - v[j - 1, :-1]; d[0] += v[j - 1, 0]
        v[j] = np.cumsum(d) & 0xffff
    return v


def decode(entry):
    return decode_grad(entry) if entry.get("codec") == "grad" else decode_legacy(entry)


def conservative(entry, step):
    """Max-pooled copy of a surface grid: node i keeps the max over [i*step - step, i*step + step]."""
    from scipy.ndimage import maximum_filter
    v = decode(entry)
    h, w = v.shape
    nw, nh = -(-(w - 1) // step) + 1, -(-(h - 1) // step) + 1
    padded = np.pad(v, ((0, (nh - 1) * step + 1 - h), (0, (nw - 1) * step + 1 - w)), mode="edge")
    pooled = maximum_filter(padded, size=2 * step + 1, mode="nearest")[::step, ::step]
    x0, z0, x1, z1 = entry["box"]
    cx, cz = (x1 - x0) / (w - 1), (z1 - z0) / (h - 1)
    out = {k: val for k, val in entry.items() if k not in ("b64", "w", "h", "box")}
    out.update(box=[x0, z0, x0 + (nw - 1) * step * cx, z0 + (nh - 1) * step * cz], w=nw, h=nh, codec="grad",
               b64=encode_grad(pooled), pooledFrom=[w, h, step])
    # Bilinear samples between nodes stay above the source: both nodes' windows cover the point.
    return out


def main():
    text = HTML.read_bytes()
    i, j = block(text, "geography")
    geo = json.loads(gzip.decompress(base64.b64decode(json.loads(text[i:j]))))
    terrain = geo["terrain"]
    for key, entry in terrain.items():
        if key in SURFACE_STEP:
            if "pooledFrom" not in entry:
                terrain[key] = conservative(entry, SURFACE_STEP[key])
                print(f"{key}: {entry['w']}x{entry['h']} -> {terrain[key]['w']}x{terrain[key]['h']} (max-pooled)")
        elif key in GRAD_GRIDS and entry.get("codec") != "grad":
            v = decode_legacy(entry)
            new = dict(entry, codec="grad", b64=encode_grad(v))
            assert np.array_equal(decode_grad(new), v), key
            print(f"{key}: {len(entry['b64'])} -> {len(new['b64'])} base64 chars (lossless)")
            terrain[key] = new
    packed = json.dumps(base64.b64encode(gzip.compress(json.dumps(geo, separators=(",", ":")).encode(), 9, mtime=0)).decode())
    text = text[:i] + packed.encode() + text[j:]

    i, j = block(text, "orthophotos")
    textures = json.loads(text[i:j])
    for key in ("map", "pavedGround"):
        textures.pop(key, None)
    if "reference" in textures:
        if "meadowTone" not in textures:
            sys.exit("run tools/perf/bake_meadow_tone.py first: the meadow tone is baked from the reference")
        REFERENCE.write_bytes(base64.b64decode(textures.pop("reference").split(",", 1)[1]))
    text = text[:i] + json.dumps(textures, separators=(",", ":")).encode() + text[j:]
    for attempt in range(20):  # an indexer or the preview server may hold the file for a moment
        try:
            HTML.write_bytes(text); break
        except OSError:
            time.sleep(.5)
    else:
        HTML.write_bytes(text)
    print(f"{HTML.name}: {len(text) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
