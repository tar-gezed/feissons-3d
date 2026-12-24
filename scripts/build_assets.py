"""Offline binary & WebP asset packer for Feissons-3D (M2a).

Deterministic, standalone generator reading transitional M1 payloads
(`assets/data/{geography.json.gz,reconstructed-roofs.json.gz,orthophotos.json,road-detail.json}`),
existing raster textures (`assets/textures/*.png`, `assets/textures/meadowTone.rg.gz`),
and runtime procedural recipes (`src/core/utils.js`, `src/materials/materials.js`,
`src/foliage/treeGeometry.js`) to produce:

  1. Binary terrain grids in `assets/terrain/*.bin.gz` (gzipped 2-plane `grad` codec):
     - Stage 1 priority: `terrain.{far,mid,core,village,surfaceVillage,surfaceCore,cross,stone,chapel,home,crossDetail}.bin.gz`
       (`terrain.far.bin.gz` bilinearly resampled from 1761x1761 to 979x979 ~90 m step;
        `terrain.village.bin.gz` and others converted from `row` to `grad` codec)
     - Stage 2 secondary: `terrain.roadside.bin.gz` (concatenation of all 68 `roadside*` grids in `grad`)
  2. Binary entity payloads in `assets/data/`:
     - `trees.bin.gz`: 137,346 x 6 B `<hhBB` (`qx, qz, qh, type`)
     - `tree-canopy.bin.gz`: 18,775 x 8 B `<IBBh` (`treeIdx, major_dm, minor_dm, bearing_e4`)
     - `buildings.bin.gz`: `FBLD` schema with 176 `near=1` buildings contiguously before 8,453 `near=0`
     - `roofs.bin.gz`: 136 reconstructed roofs + 1 patch (`Float32` parity, 9 audit keys stripped)
     - `metadata.json`: compact runtime metadata, headers & SHA-256 `assetHashes`
  3. Pre-baked WebP textures in `assets/textures/*.webp`:
     - 6 `foliage_{0,1,2}_{0,1}.webp` (1536x1024 RGBA via headless Playwright Chromium)
     - 10 `{type}_albedo.webp` (512x512 RGB via headless Playwright Chromium)
     - 10 `{type}_normal.webp` & 10 `{type}_roughness.webp` (512x512 `NoColorSpace`, lossless WebP, periodic)
     - 8 lossless WebP masks (`forestFar`, `ignRoadCore`, `ignRoadVillage`, `landMid`, `landCore`,
       `landVillage`, `roadDetailAtlas`, `roadDetailIndex`)
     - `meadowTone.webp` (RGB `(R, G, 128)`, high-quality WebP)

Usage:
    python scripts/build_assets.py
"""
from __future__ import annotations

import base64
import gzip
import hashlib
import io
import json
import math
import os
import re
import struct
import subprocess
import sys
from pathlib import Path

np = None
Image = None
sync_playwright = None
distance_transform_edt = None
gaussian_filter = None
maximum_filter = None


def _ensure_heavy_deps() -> None:
    global np, Image, sync_playwright, distance_transform_edt, gaussian_filter, maximum_filter
    if np is not None:
        return
    import numpy as _np
    from PIL import Image as _Image
    from playwright.sync_api import sync_playwright as _sync_playwright
    from scipy.ndimage import (
        distance_transform_edt as _edt,
        gaussian_filter as _gaussian_filter,
        maximum_filter as _maximum_filter,
    )

    np = _np
    Image = _Image
    sync_playwright = _sync_playwright
    distance_transform_edt = _edt
    gaussian_filter = _gaussian_filter
    maximum_filter = _maximum_filter

ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "assets"
TERRAIN_DIR = ASSETS_DIR / "terrain"
DATA_DIR = ASSETS_DIR / "data"
TEX_DIR = ASSETS_DIR / "textures"

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

STAGE1_GRIDS = [
    "far",
    "mid",
    "core",
    "village",
    "surfaceVillage",
    "surfaceCore",
    "cross",
    "stone",
    "chapel",
    "home",
    "crossDetail",
]

CANVAS_TYPES = [
    "plaster",
    "stone",
    "block",
    "timber",
    "freshTimber",
    "zinc",
    "slate",
    "asphalt",
    "dirt",
    "sandstone",
]

LANDMARK_ENUM = {"": 0, "church": 1, "chapel": 2, "mairie": 3}
ROOF_MAT_ENUM = {
    None: 0,
    "zinc": 1,
    "rustedZinc": 2,
    "streakedZinc": 3,
    "slate": 4,
    "timber": 5,
    "plaster": 6,
}

TREES_HEADER = {
    "count": 137346,
    "xOffset": -105.0,
    "zOffset": -209.0,
    "xzScale": 0.2,
    "hMin": 4.5,
    "hScale": 0.2,
}

TREE_CANOPY_HEADER = {
    "count": 18775,
    "diameterScale": 0.1,
    "bearingScale": 0.0001,
}

# Tunable WebP quality knobs (masks are always lossless=True)
FOLIAGE_WEBP_QUALITY = 85
ALBEDO_WEBP_QUALITY = 87
MEADOW_WEBP_QUALITY = 90

ROOF_AUDIT_KEYS = {
    "stats",
    "returns",
    "medianResidual",
    "p90Residual",
    "cadastreIds",
    "cadastreCoverage",
    "bdTopoIoU",
    "rebuilt",
    "reference",
}

ROOF_SCAN_AUDIT_KEYS = {"fitted", "jointRoofEvidence", "returns"}

# ---------------------------------------------------------------------------
# Terrain codec & packing
# ---------------------------------------------------------------------------

def decode_legacy_raw(raw_bytes: bytes, w: int, h: int) -> np.ndarray:
    delta = np.frombuffer(raw_bytes, "<u2", count=w * h).reshape(h, w)
    return np.cumsum(delta, axis=1, dtype=np.uint16).astype(np.int64)


def decode_grad_raw(raw_bytes: bytes, w: int, h: int) -> np.ndarray:
    raw = np.frombuffer(raw_bytes, np.uint8)
    n = w * h
    assert len(raw) == 2 * n, f"Expected {2*n} grad bytes, got {len(raw)}"
    z = (raw[:n].astype(np.int64) | (raw[n:].astype(np.int64) << 8)).reshape(h, w)
    s = (z >> 1) ^ -(z & 1)
    v = np.zeros_like(s)
    v[0] = np.cumsum(s[0]) & 0xFFFF
    for j in range(1, h):
        d = s[j].copy()
        d[1:] += v[j - 1, 1:] - v[j - 1, :-1]
        d[0] += v[j - 1, 0]
        v[j] = np.cumsum(d) & 0xFFFF
    return v


def encode_grad_raw(v: np.ndarray) -> bytes:
    v = v.astype(np.int64)
    p = np.zeros_like(v)
    p[0, 1:] = v[0, :-1]
    p[1:, 0] = v[:-1, 0]
    p[1:, 1:] = v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1]
    s = (v - p) % 65536
    s = np.where(s >= 32768, s - 65536, s)
    z = ((s << 1) ^ (s >> 63)) & 0xFFFF
    planes = np.frombuffer(z.astype("<u2").tobytes(), np.uint8).reshape(-1, 2)
    return planes[:, 0].tobytes() + planes[:, 1].tobytes()


def decode_legacy_entry(entry: dict) -> np.ndarray:
    raw = gzip.decompress(base64.b64decode(entry["b64"]))
    if entry.get("codec") == "grad":
        return decode_grad_raw(raw, entry["w"], entry["h"])
    return decode_legacy_raw(raw, entry["w"], entry["h"])


def bilinear_resample_grid(src_vals: np.ndarray, scale: float, offset: float, new_w: int, new_h: int) -> tuple[np.ndarray, np.ndarray]:
    old_h, old_w = src_vals.shape
    src_heights = src_vals.astype(np.float64) / scale - offset

    gx = np.linspace(0.0, old_w - 1, new_w)
    gz = np.linspace(0.0, old_h - 1, new_h)
    i = np.minimum(old_w - 2, np.floor(gx).astype(np.int64))
    j = np.minimum(old_h - 2, np.floor(gz).astype(np.int64))
    fx = (gx - i)[None, :]
    fz = (gz - j)[:, None]

    h00 = src_heights[np.ix_(j, i)]
    h10 = src_heights[np.ix_(j, i + 1)]
    h01 = src_heights[np.ix_(j + 1, i)]
    h11 = src_heights[np.ix_(j + 1, i + 1)]

    top = h00 + (h10 - h00) * fx
    bot = h01 + (h11 - h01) * fx
    resampled_heights = top + (bot - top) * fz
    q_vals = np.clip(np.rint((resampled_heights + offset) * scale), 0, 65535).astype(np.int64)
    return q_vals, resampled_heights


def build_terrain_binaries(geo: dict) -> dict:
    TERRAIN_DIR.mkdir(parents=True, exist_ok=True)
    terrain_src = geo["terrain"]
    roadside_keys = list(geo["roadsideTerrain"])
    assert len(roadside_keys) == 68, f"Expected 68 roadside grids, got {len(roadside_keys)}"
    assert len(terrain_src) == 79, f"Expected 79 total terrain grids, got {len(terrain_src)}"

    terrain_meta = {}

    # Stage 1 priority grids
    for key in STAGE1_GRIDS:
        entry = terrain_src[key]
        scale = entry.get("scale") or 10
        offset = entry.get("offset") if entry.get("offset") is not None else 1250
        src_vals = decode_legacy_entry(entry)

        if key == "far":
            new_w, new_h = 979, 979
            q_vals, expected_heights = bilinear_resample_grid(src_vals, scale, offset, new_w, new_h)
            raw_grad = encode_grad_raw(q_vals)
            decoded_vals = decode_grad_raw(raw_grad, new_w, new_h)
            assert np.array_equal(decoded_vals, q_vals), "far grad round-trip mismatch"
            decoded_heights = decoded_vals.astype(np.float64) / scale - offset
            max_err = float(np.max(np.abs(decoded_heights - expected_heights)))
            assert max_err <= (0.5 / scale) + 1e-9, f"far quantization error {max_err}"
            out_w, out_h = new_w, new_h
            print(f"  terrain.far.bin: {entry['w']}x{entry['h']} -> {out_w}x{out_h} grad ({len(raw_grad):,} B), bilinear quantization max_err={max_err:.4f} m")
        elif key in ("surfaceCore", "surfaceVillage") and "pooledFrom" not in entry:
            # Flight ceiling surface grids (never rendered): conservative max-pool at scale=10 (10 cm)
            step = 4 if key == "surfaceCore" else 5
            src_heights = src_vals.astype(np.float64) / scale - offset
            new_scale = 10
            q10 = np.clip(np.ceil((src_heights + offset) * new_scale), 0, 65535).astype(np.int64)
            old_h, old_w = q10.shape
            out_w = -(-(old_w - 1) // step) + 1
            out_h = -(-(old_h - 1) // step) + 1
            pad_h = (out_h - 1) * step + 1 - old_h
            pad_w = (out_w - 1) * step + 1 - old_w
            padded = np.pad(q10, ((0, pad_h), (0, pad_w)), mode="edge")
            pooled = maximum_filter(padded, size=2 * step + 1, mode="nearest")[::step, ::step]
            raw_grad = encode_grad_raw(pooled)
            decoded_vals = decode_grad_raw(raw_grad, out_w, out_h)
            assert np.array_equal(decoded_vals, pooled), f"{key} grad round-trip mismatch"
            pooled_heights = decoded_vals.astype(np.float64) / new_scale - offset
            # Verify conservative upper bound on all coarse sample nodes
            assert np.all(pooled_heights >= src_heights[::step, ::step] - 1e-9), f"{key} conservative surface check failed"
            scale = new_scale
            entry = dict(entry)
            x0, z0, x1, z1 = entry["box"]
            cx, cz = (x1 - x0) / (old_w - 1), (z1 - z0) / (old_h - 1)
            entry["box"] = [x0, z0, x0 + (out_w - 1) * step * cx, z0 + (out_h - 1) * step * cz]
            entry["pooledFrom"] = [old_w, old_h, step]
            print(f"  terrain.{key}.bin: {old_w}x{old_h} -> {out_w}x{out_h} max-pooled grad scale=10 ({len(raw_grad):,} B)")
        else:
            out_w, out_h = entry["w"], entry["h"]
            raw_grad = encode_grad_raw(src_vals)
            decoded_vals = decode_grad_raw(raw_grad, out_w, out_h)
            assert np.array_equal(decoded_vals, src_vals), f"{key} lossless grad round-trip mismatch"
            # Verify Float32 height equality matching grids.js decodeGrid
            h_legacy = (src_vals.astype(np.float64) / scale - offset).astype(np.float32)
            h_new = (decoded_vals.astype(np.float64) / scale - offset).astype(np.float32)
            assert np.array_equal(h_legacy, h_new), f"{key} Float32 height mismatch"

        fname = f"terrain.{key}.bin.gz"
        gz_bytes = write_gz_binary(TERRAIN_DIR / fname, raw_grad)
        meta_entry = {
            "w": out_w,
            "h": out_h,
            "box": entry["box"],
            "scale": scale,
            "offset": offset,
            "codec": "grad",
            "file": fname,
            "byteOffset": 0,
            "byteLength": len(raw_grad),
            "gzByteLength": len(gz_bytes),
        }
        if "pooledFrom" in entry:
            meta_entry["pooledFrom"] = entry["pooledFrom"]
        terrain_meta[key] = meta_entry

    # Stage 2 roadside concatenated pack
    roadside_chunks = []
    byte_offset = 0
    for key in roadside_keys:
        entry = terrain_src[key]
        scale = entry.get("scale") or 10
        offset = entry.get("offset") if entry.get("offset") is not None else 1250
        src_vals = decode_legacy_entry(entry)
        raw_grad = encode_grad_raw(src_vals)
        decoded_vals = decode_grad_raw(raw_grad, entry["w"], entry["h"])
        assert np.array_equal(decoded_vals, src_vals), f"{key} lossless grad round-trip mismatch"
        h_legacy = (src_vals.astype(np.float64) / scale - offset).astype(np.float32)
        h_new = (decoded_vals.astype(np.float64) / scale - offset).astype(np.float32)
        assert np.array_equal(h_legacy, h_new), f"{key} Float32 height mismatch"

        roadside_chunks.append(raw_grad)
        terrain_meta[key] = {
            "w": entry["w"],
            "h": entry["h"],
            "box": entry["box"],
            "scale": scale,
            "offset": offset,
            "codec": "grad",
            "file": "terrain.roadside.bin.gz",
            "byteOffset": byte_offset,
            "byteLength": len(raw_grad),
        }
        byte_offset += len(raw_grad)

    roadside_blob = b"".join(roadside_chunks)
    roadside_gz = write_gz_binary(TERRAIN_DIR / "terrain.roadside.bin.gz", roadside_blob)
    print(f"  terrain.roadside.bin.gz: {len(roadside_keys)} grids packed ({len(roadside_blob):,} B raw -> {len(roadside_gz):,} B gz), 76/76 drawn non-far grids bit-exact")
    return terrain_meta


# ---------------------------------------------------------------------------
# Entity binary packing: trees.bin, tree-canopy.bin, buildings.bin, roofs.bin
# ---------------------------------------------------------------------------

def build_trees_binaries(trees: list) -> None:
    count = len(trees)
    assert count == TREES_HEADER["count"], f"Expected {TREES_HEADER['count']} trees, got {count}"

    x0 = TREES_HEADER["xOffset"]
    z0 = TREES_HEADER["zOffset"]
    xz_s = TREES_HEADER["xzScale"]
    h0 = TREES_HEADER["hMin"]
    hs = TREES_HEADER["hScale"]

    tree_buf = bytearray(count * 6)
    canopy_records = []

    max_dx = max_dz = max_dh = 0.0
    for idx, t in enumerate(trees):
        x, z, h, ttype = t[0], t[1], t[2], t[3]
        qx = int(round((x - x0) / xz_s))
        qz = int(round((z - z0) / xz_s))
        qh = int(round((h - h0) / hs))
        assert -32768 <= qx <= 32767, f"qx overflow at {idx}: {qx}"
        assert -32768 <= qz <= 32767, f"qz overflow at {idx}: {qz}"
        assert 0 <= qh <= 255, f"qh overflow at {idx}: {qh}"
        assert ttype in (0, 1, 2), f"unexpected tree type {ttype}"
        struct.pack_into("<hhBB", tree_buf, idx * 6, qx, qz, qh, ttype)

        if len(t) == 7:
            major, minor, bearing = t[4], t[5], t[6]
            major_dm = int(round(major / TREE_CANOPY_HEADER["diameterScale"]))
            minor_dm = int(round(minor / TREE_CANOPY_HEADER["diameterScale"]))
            bearing_e4 = int(round(bearing / TREE_CANOPY_HEADER["bearingScale"]))
            assert 0 <= major_dm <= 255 and 0 <= minor_dm <= 255, f"canopy overflow {major}, {minor}"
            assert -32768 <= bearing_e4 <= 32767, f"bearing overflow {bearing}"
            canopy_records.append((idx, major_dm, minor_dm, bearing_e4, major, minor, bearing))

    raw_trees = bytes(tree_buf)
    gz_trees = write_gz_binary(DATA_DIR / "trees.bin.gz", raw_trees)
    assert len(canopy_records) == TREE_CANOPY_HEADER["count"], f"Expected {TREE_CANOPY_HEADER['count']} canopy records, got {len(canopy_records)}"

    canopy_buf = bytearray(len(canopy_records) * 8)
    for k, (idx, major_dm, minor_dm, bearing_e4, _, _, _) in enumerate(canopy_records):
        struct.pack_into("<IBBh", canopy_buf, k * 8, idx, major_dm, minor_dm, bearing_e4)
    raw_canopy = bytes(canopy_buf)
    gz_canopy = write_gz_binary(DATA_DIR / "tree-canopy.bin.gz", raw_canopy)

    # Round-trip verification
    assert len(raw_trees) == 824076
    for idx in range(count):
        qx, qz, qh, ttype = struct.unpack_from("<hhBB", raw_trees, idx * 6)
        dx = abs((x0 + qx * xz_s) - trees[idx][0])
        dz = abs((z0 + qz * xz_s) - trees[idx][1])
        dh = abs((h0 + qh * hs) - trees[idx][2])
        max_dx = max(max_dx, dx)
        max_dz = max(max_dz, dz)
        max_dh = max(max_dh, dh)
        assert ttype == trees[idx][3]
    assert max_dx <= 0.10 + 1e-9 and max_dz <= 0.10 + 1e-9 and max_dh <= 0.10 + 1e-9

    max_dmaj = max_dmin = max_dbear = 0.0
    for k, expected in enumerate(canopy_records):
        t_idx, maj_dm, min_dm, b_e4 = struct.unpack_from("<IBBh", raw_canopy, k * 8)
        assert t_idx == expected[0]
        max_dmaj = max(max_dmaj, abs(maj_dm * 0.1 - expected[4]))
        max_dmin = max(max_dmin, abs(min_dm * 0.1 - expected[5]))
        max_dbear = max(max_dbear, abs(b_e4 * 0.0001 - expected[6]))
    assert max_dmaj <= 0.05 + 1e-9 and max_dmin <= 0.05 + 1e-9 and max_dbear <= 5e-5 + 1e-9
    print(f"  trees.bin.gz: {count} trees ({len(raw_trees):,} B raw -> {len(gz_trees):,} B gz), max |dx|={max_dx:.4f}, |dz|={max_dz:.4f}, |dh|={max_dh:.4f} m")
    print(f"  tree-canopy.bin.gz: {len(canopy_records)} canopy ({len(raw_canopy):,} B raw -> {len(gz_canopy):,} B gz), max |dmaj|={max_dmaj:.4f}, |dmin|={max_dmin:.4f}, |dbear|={max_dbear:.6f}")


def pack_building_record(b: list) -> bytes:
    rings, roof, base, rgb, style, near, landmark, axis, fid = b
    assert near in (0, 1) and style in (0, 1, 2, 3)
    lm_code = LANDMARK_ENUM[landmark]
    flags = (near & 1) | ((style & 3) << 1) | ((lm_code & 3) << 3)
    fid_bytes = fid.encode("ascii")
    assert len(fid_bytes) <= 255
    assert len(rings) <= 255

    # Deduplicate roof triangle vertices into Float32 vertex table + Uint16 indices
    assert len(roof) % 9 == 0
    n_tris = len(roof) // 9
    vert_map = {}
    verts = []
    indices = []
    for k in range(0, len(roof), 3):
        vx = struct.unpack("<f", struct.pack("<f", roof[k]))[0]
        vz = struct.unpack("<f", struct.pack("<f", roof[k + 1]))[0]
        vy = struct.unpack("<f", struct.pack("<f", roof[k + 2]))[0]
        key = (vx, vz, vy)
        idx = vert_map.get(key)
        if idx is None:
            idx = len(verts)
            vert_map[key] = idx
            verts.append(key)
        indices.append(idx)
    n_verts = len(verts)
    assert n_verts <= 65535 and n_tris <= 65535

    out = bytearray()
    out.extend(struct.pack("<BBBBf2fBB", flags, rgb[0], rgb[1], rgb[2], base, axis[0], axis[1], len(rings), len(fid_bytes)))
    if fid_bytes:
        out.extend(fid_bytes)
    for ring in rings:
        assert len(ring) <= 65535
        out.extend(struct.pack("<H", len(ring)))
        for pt in ring:
            out.extend(struct.pack("<3f", pt[0], pt[1], pt[2]))
    out.extend(struct.pack("<HH", n_verts, n_tris))
    for vx, vz, vy in verts:
        out.extend(struct.pack("<3f", vx, vz, vy))
    if indices:
        out.extend(struct.pack(f"<{len(indices)}H", *indices))
    return bytes(out)


def pack_near0_building_record(b: list) -> bytes:
    rings, roof, base, rgb, style, near, landmark, axis, fid = b
    assert near == 0 and style in (0, 1) and landmark == "" and fid == ""
    assert len(rings) <= 255
    assert len(roof) % 9 == 0

    pts = [p for r in rings for p in r]
    ox = struct.unpack("<f", struct.pack("<f", round((min(p[0] for p in pts) + max(p[0] for p in pts)) * 0.5, 2)))[0]
    oz = struct.unpack("<f", struct.pack("<f", round((min(p[1] for p in pts) + max(p[1] for p in pts)) * 0.5, 2)))[0]
    base_f = struct.unpack("<f", struct.pack("<f", base))[0]
    flags = (style & 3) << 1
    ax_q = int(round(max(-1.0, min(1.0, axis[0])) * 32767))
    az_q = int(round(max(-1.0, min(1.0, axis[1])) * 32767))

    out = bytearray()
    out.extend(struct.pack("<4B3f2hB", flags, rgb[0], rgb[1], rgb[2], base_f, ox, oz, ax_q, az_q, len(rings)))
    for r in rings:
        assert len(r) <= 65535
        out.extend(struct.pack("<H", len(r)))
        for pt in r:
            dx = int(round((pt[0] - ox) * 100.0))
            dz = int(round((pt[1] - oz) * 100.0))
            dy = int(round((pt[2] - base_f) * 100.0))
            assert -32768 <= dx <= 32767 and -32768 <= dz <= 32767 and -32768 <= dy <= 32767
            out.extend(struct.pack("<3h", dx, dz, dy))

    n_tris = len(roof) // 9
    vert_map = {}
    verts = []
    indices = []
    for k in range(0, len(roof), 3):
        dx = int(round((roof[k] - ox) * 100.0))
        dz = int(round((roof[k + 1] - oz) * 100.0))
        dy = int(round((roof[k + 2] - base_f) * 100.0))
        assert -32768 <= dx <= 32767 and -32768 <= dz <= 32767 and -32768 <= dy <= 32767
        key = (dx, dz, dy)
        idx = vert_map.get(key)
        if idx is None:
            idx = len(verts)
            vert_map[key] = idx
            verts.append(key)
        indices.append(idx)
    n_verts = len(verts)
    assert n_verts <= 65535 and n_tris <= 65535
    out.extend(struct.pack("<HH", n_verts, n_tris))
    for vx, vz, vy in verts:
        out.extend(struct.pack("<3h", vx, vz, vy))
    if indices:
        out.extend(struct.pack(f"<{len(indices)}H", *indices))
    return bytes(out)


def unpack_all_buildings(buf: bytes) -> tuple[dict, list]:
    magic, version, near1_count, near0_count, near1_len, near0_len = struct.unpack_from("<4sIIIII", buf, 0)
    assert magic == b"FBLD" and version == 2
    assert 24 + near1_len + near0_len == len(buf)
    inv_lm = {v: k for k, v in LANDMARK_ENUM.items()}

    records = []
    pos = 24
    # Near=1 Float32 records
    for _ in range(near1_count):
        flags, r, g, b, base, ax, az, ring_count, fid_len = struct.unpack_from("<BBBBf2fBB", buf, pos)
        pos += struct.calcsize("<BBBBf2fBB")
        near = flags & 1
        assert near == 1
        style = (flags >> 1) & 3
        landmark = inv_lm[(flags >> 3) & 3]
        fid = buf[pos : pos + fid_len].decode("ascii") if fid_len else ""
        pos += fid_len
        rings = []
        for _ in range(ring_count):
            (n_pts,) = struct.unpack_from("<H", buf, pos)
            pos += 2
            pts = []
            for _ in range(n_pts):
                pts.append(list(struct.unpack_from("<3f", buf, pos)))
                pos += 12
            rings.append(pts)
        n_verts, n_tris = struct.unpack_from("<HH", buf, pos)
        pos += 4
        verts = []
        for _ in range(n_verts):
            verts.append(struct.unpack_from("<3f", buf, pos))
            pos += 12
        idx_list = struct.unpack_from(f"<{n_tris * 3}H", buf, pos) if n_tris else ()
        pos += n_tris * 6
        roof = []
        for vi in idx_list:
            roof.extend(verts[vi])
        records.append([rings, roof, base, [r, g, b], style, near, landmark, [ax, az], fid])
    assert pos == 24 + near1_len

    # Near=0 compact 0.01 m Int16 local-offset records
    n0_hdr_sz = struct.calcsize("<4B3f2hB")
    for _ in range(near0_count):
        flags, r, g, b, base, ox, oz, ax_q, az_q, ring_count = struct.unpack_from("<4B3f2hB", buf, pos)
        pos += n0_hdr_sz
        near = flags & 1
        assert near == 0
        style = (flags >> 1) & 3
        ax = ax_q / 32767.0
        az = az_q / 32767.0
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
        pos += n_tris * 6
        roof = []
        for vi in idx_list:
            roof.extend(verts[vi])
        records.append([rings, roof, base, [r, g, b], style, 0, "", [ax, az], ""])

    assert pos == len(buf)
    header = {
        "version": version,
        "near1Count": near1_count,
        "near0Count": near0_count,
        "near1ByteLength": near1_len,
        "near0ByteLength": near0_len,
        "near0CoordScale": 0.01,
    }
    return header, records


def build_buildings_binary(buildings: list) -> dict:
    near1 = [b for b in buildings if b[5] == 1]
    near0 = [b for b in buildings if b[5] == 0]
    assert len(near1) == 176 and len(near0) == 8453 and len(near1) + len(near0) == len(buildings)

    near1_bytes = b"".join(pack_building_record(b) for b in near1)
    near0_bytes = b"".join(pack_near0_building_record(b) for b in near0)
    header_bytes = struct.pack("<4sIIIII", b"FBLD", 2, len(near1), len(near0), len(near1_bytes), len(near0_bytes))
    blob = header_bytes + near1_bytes + near0_bytes
    gz_blob = write_gz_binary(DATA_DIR / "buildings.bin.gz", blob)

    # Round-trip verification
    b_hdr, decoded = unpack_all_buildings(blob)
    expected_order = near1 + near0
    assert len(decoded) == len(expected_order)
    max_err_n1 = 0.0
    max_err_n0 = 0.0
    for idx, (src, dec) in enumerate(zip(expected_order, decoded)):
        assert src[3] == dec[3], "rgb mismatch"
        assert src[4] == dec[4], "style mismatch"
        assert src[5] == dec[5], "near mismatch"
        assert src[6] == dec[6], "landmark mismatch"
        assert src[8] == dec[8], "fid mismatch"
        assert len(src[0]) == len(dec[0]), "ringCount mismatch"
        assert len(src[1]) == len(dec[1]), "roof len mismatch"
        err = max(abs(src[2] - dec[2]), abs(src[7][0] - dec[7][0]), abs(src[7][1] - dec[7][1]))
        for sr, dr in zip(src[0], dec[0]):
            assert len(sr) == len(dr)
            for sp, dp in zip(sr, dr):
                for a, c in zip(sp, dp):
                    err = max(err, abs(a - c))
        for a, c in zip(src[1], dec[1]):
            err = max(err, abs(a - c))
        if idx < len(near1):
            max_err_n1 = max(max_err_n1, err)
        else:
            max_err_n0 = max(max_err_n0, err)
    assert max_err_n1 < 1e-3, f"buildings near=1 Float32 error too large: {max_err_n1}"
    assert max_err_n0 <= 0.0051, f"buildings near=0 1cm error too large: {max_err_n0}"
    print(
        f"  buildings.bin.gz (v2): {len(near1)} near=1 ({len(near1_bytes):,} B, err={max_err_n1:.6f}m) + "
        f"{len(near0)} near=0 ({len(near0_bytes):,} B, err={max_err_n0:.4f}m) = {len(blob):,} B raw -> {len(gz_blob):,} B gz"
    )
    return b_hdr


def build_roofs_binary(roof_data: dict) -> None:
    roofs = roof_data["roofs"]
    patches = roof_data["patches"]
    roof_items = sorted(roofs.items())
    patch_items = sorted(patches.items())
    assert len(roof_items) == 136 and len(patch_items) == 1

    out = bytearray(struct.pack("<HH", len(roof_items), len(patch_items)))
    for fid, r in roof_items:
        fid_b = fid.encode("ascii")
        has_mm = ("minHeight" in r) and ("maxHeight" in r)
        has_col = "color" in r and r["color"] is not None
        mat_enum = ROOF_MAT_ENUM[r.get("material")]
        flags = (1 if has_mm else 0) | (2 if has_col else 0) | ((mat_enum & 7) << 2)
        out.extend(struct.pack("<BB", len(fid_b), flags))
        out.extend(fid_b)
        if has_mm:
            out.extend(struct.pack("<ff", r["minHeight"], r["maxHeight"]))
        if has_col:
            out.extend(struct.pack("<I", r["color"]))

        mesh = r.get("mesh", [])
        out.extend(struct.pack("<I", len(mesh)))
        if mesh:
            out.extend(struct.pack(f"<{len(mesh)}f", *mesh))

        eaves = r.get("eaves", [])
        out.extend(struct.pack("<I", len(eaves)))
        if eaves:
            out.extend(struct.pack(f"<{len(eaves)}f", *eaves))

        steps = r.get("steps", [])
        out.extend(struct.pack("<H", len(steps)))
        for face in steps:
            out.extend(struct.pack("<B", len(face)))
            for pt in face:
                out.extend(struct.pack("<3f", pt[0], pt[1], pt[2]))

        runs = r.get("materialRuns", [])
        out.extend(struct.pack("<H", len(runs)))
        for tri_idx, mat_name, col in runs:
            out.extend(struct.pack("<HBI", tri_idx, ROOF_MAT_ENUM[mat_name], col))

        rings = r.get("rings", [])
        out.extend(struct.pack("<B", len(rings)))
        for ring in rings:
            out.extend(struct.pack("<H", len(ring)))
            for pt in ring:
                out.extend(struct.pack("<3f", pt[0], pt[1], pt[2]))

        wj = r.get("wallJoins", [])
        out.extend(struct.pack("<B", len(wj)))
        for ring in wj:
            out.extend(struct.pack("<H", len(ring)))
            for edge in ring:
                out.extend(struct.pack("<B", len(edge)))
                for span in edge:
                    out.extend(struct.pack("<4f", span[0], span[1], span[2], span[3]))

    for fid, floats in patch_items:
        fid_b = fid.encode("ascii")
        out.extend(struct.pack("<BI", len(fid_b), len(floats)))
        out.extend(fid_b)
        if floats:
            out.extend(struct.pack(f"<{len(floats)}f", *floats))

    blob = bytes(out)
    gz_blob = write_gz_binary(DATA_DIR / "roofs.bin.gz", blob)

    # Round-trip verification
    inv_mat = {v: k for k, v in ROOF_MAT_ENUM.items()}
    pos = 0
    r_cnt, p_cnt = struct.unpack_from("<HH", blob, pos)
    pos += 4
    assert r_cnt == len(roof_items) and p_cnt == len(patch_items)
    max_err = 0.0
    for fid, orig in roof_items:
        fid_len, flags = struct.unpack_from("<BB", blob, pos)
        pos += 2
        d_fid = blob[pos : pos + fid_len].decode("ascii")
        pos += fid_len
        assert d_fid == fid
        has_mm = bool(flags & 1)
        has_col = bool(flags & 2)
        d_mat = inv_mat[(flags >> 2) & 7]
        assert d_mat == orig.get("material")
        if has_mm:
            d_min, d_max = struct.unpack_from("<ff", blob, pos)
            pos += 8
            max_err = max(max_err, abs(d_min - orig["minHeight"]), abs(d_max - orig["maxHeight"]))
        if has_col:
            (d_col,) = struct.unpack_from("<I", blob, pos)
            pos += 4
            assert d_col == orig["color"]
        (m_len,) = struct.unpack_from("<I", blob, pos)
        pos += 4
        d_mesh = struct.unpack_from(f"<{m_len}f", blob, pos) if m_len else ()
        pos += m_len * 4
        for a, c in zip(orig.get("mesh", []), d_mesh):
            max_err = max(max_err, abs(a - c))
        (e_len,) = struct.unpack_from("<I", blob, pos)
        pos += 4
        d_eaves = struct.unpack_from(f"<{e_len}f", blob, pos) if e_len else ()
        pos += e_len * 4
        for a, c in zip(orig.get("eaves", []), d_eaves):
            max_err = max(max_err, abs(a - c))
        (s_cnt,) = struct.unpack_from("<H", blob, pos)
        pos += 2
        assert s_cnt == len(orig.get("steps", []))
        for face in orig.get("steps", []):
            (pt_cnt,) = struct.unpack_from("<B", blob, pos)
            pos += 1
            assert pt_cnt == len(face)
            for pt in face:
                dp = struct.unpack_from("<3f", blob, pos)
                pos += 12
                for a, c in zip(pt, dp):
                    max_err = max(max_err, abs(a - c))
        (run_cnt,) = struct.unpack_from("<H", blob, pos)
        pos += 2
        assert run_cnt == len(orig.get("materialRuns", []))
        for tri_idx, mat_name, col in orig.get("materialRuns", []):
            dt, dm, dc = struct.unpack_from("<HBI", blob, pos)
            pos += 7
            assert dt == tri_idx and inv_mat[dm] == mat_name and dc == col
        (ring_cnt,) = struct.unpack_from("<B", blob, pos)
        pos += 1
        assert ring_cnt == len(orig.get("rings", []))
        for ring in orig.get("rings", []):
            (pt_cnt,) = struct.unpack_from("<H", blob, pos)
            pos += 2
            assert pt_cnt == len(ring)
            for pt in ring:
                dp = struct.unpack_from("<3f", blob, pos)
                pos += 12
                for a, c in zip(pt, dp):
                    max_err = max(max_err, abs(a - c))
        (wj_cnt,) = struct.unpack_from("<B", blob, pos)
        pos += 1
        assert wj_cnt == len(orig.get("wallJoins", []))
        for ring in orig.get("wallJoins", []):
            (edge_cnt,) = struct.unpack_from("<H", blob, pos)
            pos += 2
            assert edge_cnt == len(ring)
            for edge in ring:
                (span_cnt,) = struct.unpack_from("<B", blob, pos)
                pos += 1
                assert span_cnt == len(edge)
                for span in edge:
                    ds = struct.unpack_from("<4f", blob, pos)
                    pos += 16
                    for a, c in zip(span, ds):
                        max_err = max(max_err, abs(a - c))
    for fid, floats in patch_items:
        fid_len, f_cnt = struct.unpack_from("<BI", blob, pos)
        pos += 5
        d_fid = blob[pos : pos + fid_len].decode("ascii")
        pos += fid_len
        assert d_fid == fid and f_cnt == len(floats)
        df = struct.unpack_from(f"<{f_cnt}f", blob, pos)
        pos += f_cnt * 4
        for a, c in zip(floats, df):
            max_err = max(max_err, abs(a - c))
    assert pos == len(blob)
    assert max_err < 1e-4, f"roofs Float32 error too large: {max_err}"
    print(f"  roofs.bin.gz: {r_cnt} roofs + {p_cnt} patch ({len(blob):,} B raw -> {len(gz_blob):,} B gz), Float32 max_err={max_err:.6g}")


def build_metadata_json(
    geo: dict,
    terrain_meta: dict,
    buildings_hdr: dict,
    orthophotos: dict,
    road_detail: dict,
    include_roads: bool = True,
) -> bytes:
    cleaned_scans = {}
    for fid, scan in geo["roofScans"].items():
        cleaned_scans[fid] = {k: v for k, v in scan.items() if k not in ROOF_SCAN_AUDIT_KEYS}

    webp_orthophotos = {
        "landCore": "/assets/textures/landCore.webp",
        "landVillage": "/assets/textures/landVillage.webp",
        "landMid": "/assets/textures/landMid.webp",
        "ignRoadCore": "/assets/textures/ignRoadCore.webp",
        "ignRoadVillage": "/assets/textures/ignRoadVillage.webp",
        "forestFar": "/assets/textures/forestFar.webp",
        "meadowTone": {
            "w": orthophotos["meadowTone"]["w"],
            "h": orthophotos["meadowTone"]["h"],
            "url": "/assets/textures/meadowTone.webp",
        },
    }
    webp_road_detail = {
        "atlas": "/assets/textures/roadDetailAtlas.webp",
        "index": "/assets/textures/roadDetailIndex.webp",
        "grid": road_detail["grid"],
        "size": road_detail["size"],
    }

    metadata = {
        "terrain": terrain_meta,
        "treesHeader": TREES_HEADER,
        "treeCanopyHeader": TREE_CANOPY_HEADER,
        "buildingsHeader": buildings_hdr,
        "roadsideTerrain": geo["roadsideTerrain"],
        "texturesBox": geo["texturesBox"],
        "orthophotos": webp_orthophotos,
        "roadDetail": webp_road_detail,
        "water": geo["water"],
        "rivers": geo["rivers"],
        "fixtures": geo["fixtures"],
        "landmarks": geo["landmarks"],
        "statistics": geo["statistics"],
        "targetHouse": geo["targetHouse"],
        "stoneSurvey": geo["stoneSurvey"],
        "residentialPalette": geo["residentialPalette"],
        "roofScans": cleaned_scans,
        "civicSurvey": geo["civicSurvey"],
        "roofProfiles": geo["roofProfiles"],
        "lowCanopy": geo["lowCanopy"],
        "toponyms": geo["toponyms"],
        "villardComplex": geo["villardComplex"],
        "josephBarn": geo["josephBarn"],
        "farm101": geo["farm101"],
        "surveyedVacantFootprints": geo["surveyedVacantFootprints"],
        "survey": geo["survey"],
        "terrainEdits": geo["terrainEdits"],
    }
    if include_roads:
        metadata["roads"] = geo["roads"]
    metadata["assetHashes"] = compute_asset_hashes()

    encoded = json.dumps(metadata, separators=(",", ":"), sort_keys=True, ensure_ascii=False).encode("utf-8")
    (DATA_DIR / "metadata.json").write_bytes(encoded)
    assert b'"b64"' not in encoded
    print(f"  metadata.json: {len(encoded):,} B raw (include_roads={include_roads}, assetHashes={len(metadata['assetHashes'])})")
    return encoded


# ---------------------------------------------------------------------------
# Procedural Texture Baking via Playwright Chromium + M4 Normal/Roughness Maps
# ---------------------------------------------------------------------------

def _extract_js_recipes() -> str:
    utils_src = (ROOT / "src" / "core" / "utils.js").read_text(encoding="utf-8")
    mats_src = (ROOT / "src" / "materials" / "materials.js").read_text(encoding="utf-8")
    tree_src = (ROOT / "src" / "foliage" / "treeGeometry.js").read_text(encoding="utf-8")
    legacy_path = ROOT / "Feissons-sur-Salins.html"
    legacy_src = legacy_path.read_text(encoding="utf-8") if legacy_path.exists() else ""

    utils_clean = re.sub(r"export\s+", "", utils_src)
    utils_clean = re.sub(r'import\s+\*\s+as\s+T\s+from\s+"three";\s*', "", utils_clean)
    utils_clean = utils_clean.replace("export const up = vector(0, 1, 0);", "")
    utils_clean = utils_clean.replace("const up = vector(0, 1, 0);", "")
    utils_clean = utils_clean.replace("const fallbackYield =", "const fallbackYield_unused =")

    # Extract canvasMap from src/materials/materials.js, falling back to Feissons-sur-Salins.html
    m_cm = re.search(r"(?:export\s+)?function\s+canvasMap\(.*?\n\}", mats_src, re.S)
    if not m_cm and legacy_src:
        m_cm = re.search(r"^function\s+canvasMap\(.*?\n\}", legacy_src, re.M | re.S)
    assert m_cm, "Could not locate canvasMap in src/materials/materials.js or Feissons-sur-Salins.html"
    cm_src = re.sub(r"^export\s+function\s+canvasMap", "function canvasMap", m_cm.group(0))

    # Inject companion height+mask canvas drawing inside canvasMap("stone")
    stone_hook = """
    hCanvas = document.createElement("canvas");
    hCanvas.width = hCanvas.height = size;
    const hCtx = hCanvas.getContext("2d");
    hCtx.fillStyle = "rgb(38, 0, 0)";
    hCtx.fillRect(0, 0, size, size);
    """
    stone_draw_hook = """
          hCtx.beginPath();
          pts.forEach(([u, v], i) => {
            const px = x + dx + u * w;
            const py = y + dy + v * h;
            i ? hCtx.lineTo(px, py) : hCtx.moveTo(px, py);
          });
          hCtx.closePath();
          const hVal = Math.round((0.68 + 0.20 * r) * 255);
          hCtx.fillStyle = "rgb(" + hVal + ", 255, 0)";
          hCtx.fill();
          hCtx.strokeStyle = "rgb(38, 0, 0)";
          hCtx.lineWidth = 2.0;
          hCtx.stroke();
    """
    cm_instrumented, n_stone_start = re.subn(
        r'if\s*\(\s*type\s*===\s*"stone"\s*\)\s*\{',
        'let hCanvas = null;\n  if (type === "stone") {\n' + stone_hook,
        cm_src,
        count=1,
    )
    assert n_stone_start == 1, "Failed to inject stone_hook into canvasMap"

    cm_instrumented, n_stone_draw = re.subn(
        r"(ctx\.restore\(\);)(\s*\}\s*\}\s*\}\s*\n\s*const\s+tex\s*=\s*new\s+T\.CanvasTexture\(canvas\);)",
        r"\1\n" + stone_draw_hook + r"\2",
        cm_instrumented,
        count=1,
    )
    assert n_stone_draw == 1, "Failed to inject stone_draw_hook into canvasMap"

    cm_instrumented, n_tex = re.subn(
        r"(const\s+tex\s*=\s*new\s+T\.CanvasTexture\(canvas\);)",
        "window.__stoneHeightDataUrl = type === 'stone' ? hCanvas.toDataURL('image/png') : null;\n  \\1",
        cm_instrumented,
        count=1,
    )
    assert n_tex == 1, "Failed to inject __stoneHeightDataUrl into canvasMap"

    # Extract foliageAtlas from src/foliage/treeGeometry.js, falling back to Feissons-sur-Salins.html
    m_fa = re.search(r"(?:export\s+)?async\s+function\s+foliageAtlas\(.*?\n\}", tree_src, re.S)
    if not m_fa and legacy_src:
        m_fa = re.search(r"^async\s+function\s+foliageAtlas\(.*?\n\}", legacy_src, re.M | re.S)
    assert m_fa, "Could not locate foliageAtlas in src/foliage/treeGeometry.js or Feissons-sur-Salins.html"
    fa_src = re.sub(r"^export\s+async\s+function\s+foliageAtlas", "async function foliageAtlas", m_fa.group(0))

    stub = """
    const anisotropy = (n) => n;
    const T = {
      CanvasTexture: class { constructor(c) { this.image = c; } },
      RepeatWrapping: 1000,
      SRGBColorSpace: "srgb",
      Color: class { constructor(v) { this.v = v; } },
      Vector3: class { constructor(x,y,z) { this.x=x;this.y=y;this.z=z; } },
    };
    """
    return "\n".join([stub, utils_clean, cm_instrumented, fa_src])


def _psnr_rgb(arr_a: np.ndarray, arr_b: np.ndarray) -> float:
    mse = float(np.mean((arr_a.astype(np.float64) - arr_b.astype(np.float64)) ** 2))
    if mse == 0.0:
        return 99.99
    return 10.0 * math.log10((255.0 * 255.0) / mse)


def _normal_from_height(H: np.ndarray, strength: float) -> np.ndarray:
    """Tangent-space OpenGL (+Y up) normal map with periodic wrap for Three.js flipY=true."""
    dx = (np.roll(H, -1, axis=1) - np.roll(H, 1, axis=1)) * 0.5
    dy = (np.roll(H, -1, axis=0) - np.roll(H, 1, axis=0)) * 0.5
    nx = -strength * dx
    ny = +strength * dy
    nz = np.ones_like(H)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nx *= inv_len
    ny *= inv_len
    nz *= inv_len
    rgb = np.stack([nx * 0.5 + 0.5, ny * 0.5 + 0.5, nz * 0.5 + 0.5], axis=-1)
    return np.clip(np.rint(rgb * 255.0), 0, 255).astype(np.uint8)


def _synthesize_normal_and_roughness(ctype: str, albedo_rgb: np.ndarray, stone_hm: np.ndarray | None) -> tuple[np.ndarray, np.ndarray]:
    """Deterministic periodic height & roughness synthesis per material type."""
    size = 512
    yy, xx = np.mgrid[0:size, 0:size]
    rng = np.random.default_rng(1000 + sum(ord(ch) * (i + 1) for i, ch in enumerate(ctype)))
    # Periodic fine grain
    fine = gaussian_filter(rng.normal(0.0, 1.0, (size, size)), sigma=0.8, mode="wrap")
    fine = fine / (np.std(fine) + 1e-8)
    med = gaussian_filter(rng.normal(0.0, 1.0, (size, size)), sigma=4.0, mode="wrap")
    med = med / (np.std(med) + 1e-8)

    if ctype == "stone":
        assert stone_hm is not None
        raw_h = stone_hm[:, :, 0].astype(np.float64) / 255.0
        mask = stone_hm[:, :, 1].astype(np.float64) / 255.0
        bevel_mask = gaussian_filter(mask, sigma=1.2, mode="wrap")
        H = 0.15 + bevel_mask * (raw_h - 0.15 + 0.05 * fine + 0.04 * med)
        H = np.clip(H, 0.0, 1.0)
        normal = _normal_from_height(H, strength=6.0)
        R = 0.95 * (1.0 - bevel_mask) + bevel_mask * np.clip(0.79 + 0.03 * med + 0.02 * fine, 0.74, 0.85)
    elif ctype == "block":
        row = yy // 32
        shifted = (xx + (row % 2) * 51) % 512
        mortar = ((yy % 32) < 2) | ((shifted % 102.4) < 2)
        H = np.where(mortar, 0.25, np.clip(0.75 + 0.03 * fine + 0.02 * med, 0.0, 1.0))
        H = gaussian_filter(H, sigma=0.6, mode="wrap")
        normal = _normal_from_height(H, strength=4.5)
        R = np.where(mortar, 0.95, np.clip(0.89 + 0.015 * fine + 0.015 * med, 0.86, 0.92))
    elif ctype in ("timber", "freshTimber"):
        seam = (xx % 43) < 2
        chamfer = ((xx % 43) == 2) | ((xx % 43) == 42)
        grain_wave = np.sin(xx * 0.45 + 1.5 * np.sin(yy * 0.04)) * 0.5 + 0.5 * np.sin(xx * 1.1 + yy * 0.05)
        H = np.where(seam, 0.10, np.where(chamfer, 0.45, np.clip(0.78 + 0.06 * grain_wave + 0.03 * fine, 0.0, 1.0)))
        H = gaussian_filter(H, sigma=0.5, mode="wrap")
        normal = _normal_from_height(H, strength=4.0)
        base_r = 0.86 if ctype == "timber" else 0.805
        lo_r, hi_r = (0.82, 0.90) if ctype == "timber" else (0.76, 0.85)
        R = np.where(seam, 0.96, np.clip(base_r + 0.025 * grain_wave + 0.015 * fine, lo_r, hi_r))
    elif ctype == "zinc":
        rib = (xx % 30) < 2
        rib_edge = ((xx % 30) == 2) | ((xx % 30) == 29)
        cross_seam = (yy % 169) < 2
        oil_canning = np.sin(yy * (2 * np.pi / 128.0)) * 0.5 + 0.5 * med * 0.3
        H = np.where(rib, 0.92, np.where(rib_edge, 0.55, np.where(cross_seam, 0.45, np.clip(0.30 + 0.04 * oil_canning + 0.015 * fine, 0.0, 1.0))))
        H = gaussian_filter(H, sigma=0.55, mode="wrap")
        normal = _normal_from_height(H, strength=4.5)
        R = np.where(rib | cross_seam, 0.61, np.clip(0.67 + 0.03 * med + 0.02 * fine, 0.58, 0.72))
    elif ctype == "slate":
        course = yy // 21
        slot = (xx + (course % 2) * 24) % 48
        joint = ((yy % 21) < 2) | (slot < 2)
        sloped = 0.45 + 0.45 * ((yy % 21) / 21.0) + 0.03 * fine + 0.02 * med
        H = np.where(joint, 0.20, np.clip(sloped, 0.0, 1.0))
        H = gaussian_filter(H, sigma=0.55, mode="wrap")
        normal = _normal_from_height(H, strength=5.0)
        R = np.where(joint, 0.94, np.clip(0.83 + 0.025 * med + 0.02 * fine, 0.78, 0.88))
    elif ctype == "plaster":
        luma = (albedo_rgb.mean(axis=-1) - 206.0) / 255.0
        H = gaussian_filter(np.clip(0.55 + 0.35 * luma + 0.04 * med + 0.03 * fine, 0.0, 1.0), sigma=0.8, mode="wrap")
        normal = _normal_from_height(H, strength=2.2)
        R = np.clip(0.92 + 0.02 * med + 0.015 * fine, 0.88, 0.96)
    elif ctype == "asphalt":
        luma = (albedo_rgb.mean(axis=-1) - 176.0) / 255.0
        H = gaussian_filter(np.clip(0.50 + 0.40 * luma + 0.06 * fine, 0.0, 1.0), sigma=0.7, mode="wrap")
        normal = _normal_from_height(H, strength=2.5)
        R = np.clip(0.94 + 0.02 * fine + 0.015 * med, 0.90, 0.98)
    elif ctype == "dirt":
        fbm = 0.6 * med + 0.4 * fine
        H = gaussian_filter(np.clip(0.50 + 0.14 * fbm, 0.0, 1.0), sigma=0.8, mode="wrap")
        normal = _normal_from_height(H, strength=3.8)
        R = np.clip(0.965 + 0.015 * fbm, 0.94, 0.99)
    elif ctype == "sandstone":
        bedding = np.sin(yy * (2 * np.pi / 64.0) + 0.4 * med) * 0.5
        H = gaussian_filter(np.clip(0.50 + 0.06 * bedding + 0.04 * fine, 0.0, 1.0), sigma=0.7, mode="wrap")
        normal = _normal_from_height(H, strength=1.4)
        R = np.clip(0.915 + 0.015 * fine + 0.015 * med, 0.88, 0.95)
    else:
        raise ValueError(f"Unknown material type: {ctype}")

    # Sanity checks for tangent-space normal map and roughness map
    dx_chk = (np.roll(H, -1, axis=1) - np.roll(H, 1, axis=1)) * 0.5
    dy_chk = (np.roll(H, -1, axis=0) - np.roll(H, 1, axis=0)) * 0.5
    assert abs(float(np.mean(dx_chk))) < 1e-7 and abs(float(np.mean(dy_chk))) < 1e-7, f"{ctype} non-periodic gradient"
    n_vec = (normal.astype(np.float64) / 255.0) * 2.0 - 1.0
    norm_len = np.linalg.norm(n_vec, axis=-1)
    assert np.max(np.abs(norm_len - 1.0)) < 0.03, f"{ctype} normal not unit length"
    assert np.all(normal[:, :, 2] > 128), f"{ctype} normal nz <= 0"
    assert abs(float(np.mean(normal[:, :, 0])) - 127.5) < 5.0, f"{ctype} normal X bias"
    y_tol = 25.0 if ctype == "slate" else 5.0
    assert abs(float(np.mean(normal[:, :, 1])) - 127.5) < y_tol, f"{ctype} normal Y bias ({np.mean(normal[:, :, 1]):.1f})"

    r_u8 = np.clip(np.rint(R * 255.0), 0, 255).astype(np.uint8)
    rough_rgb = np.stack([r_u8, r_u8, r_u8], axis=-1)
    return normal, rough_rgb


SMOOTH_NORMAL_TYPES = {"plaster", "sandstone", "asphalt", "dirt"}
NORMAL_WEBP_QUALITY = 92
ROUGHNESS_WEBP_QUALITY = 85
ALPINE_WEBP_QUALITY = 88
# Fixed sun direction (x, y, z), un-normalised: MUST equal `sunDirection` in src/world/grids.js
# (tests/unit/sunBake.test.js checks it). The alpine maps bake the terrain's own shadows for it.
SUN_DIRECTION = (-0.77, 0.60, 0.50)
# Records what alpine_{core,mid,far}.webp were baked from; tests/unit/sunBake.test.js fails when the
# terrain grids or the sun change without `python scripts/build_assets.py --bake-alpine`.
ALPINE_BAKE_STAMP = ROOT / "scripts" / "alpine-bake-stamp.json"
# The same, for the other light baked offline (relief shade, clouds, tree impostors): see stamp_light_bake.
LIGHT_BAKE_STAMP = ROOT / "scripts" / "light-bake-stamp.json"
M4A_HTTP_BUDGET_BYTES = 10 * 1024 * 1024  # Historical M4a Brotli ceiling (before .bin.gz on GH Pages)
M5E_WIRE_BUDGET_BYTES = 56 * 1024 * 1024  # 56 MB GH Pages wire ceiling (gzip text + .bin.gz + WebP)
M5E_DISK_BUDGET_BYTES = 100 * 1024 * 1024  # 100 MB lean dist/ disk ceiling (no .br/.gz sidecar bloat)
ASSET_HASH_LEN = 10


def short_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:ASSET_HASH_LEN]


def write_gz_binary(gz_path: Path, raw_bytes: bytes) -> bytes:
    """Write deterministic gzip (level=9, mtime=0) and remove any stale uncompressed .bin sibling."""
    gz_bytes = gzip.compress(raw_bytes, compresslevel=9, mtime=0)
    gz_path.write_bytes(gz_bytes)
    assert gzip.decompress(gz_bytes) == raw_bytes, f"gzip round-trip mismatch for {gz_path.name}"
    if gz_path.name.endswith(".gz"):
        stale_raw = gz_path.with_name(gz_path.name[:-3])
        if stale_raw.exists():
            stale_raw.unlink()
    return gz_bytes


def read_bin_or_gz(path: Path) -> bytes:
    """Read binary payload from path or path.gz, transparently decompressing .gz."""
    if path.name.endswith(".gz"):
        if path.exists():
            return gzip.decompress(path.read_bytes())
        raw_path = path.with_name(path.name[:-3])
        if raw_path.exists():
            return raw_path.read_bytes()
        raise FileNotFoundError(f"Missing binary asset: {path} (or {raw_path})")
    gz_path = path.with_name(path.name + ".gz")
    if gz_path.exists():
        return gzip.decompress(gz_path.read_bytes())
    if path.exists():
        return path.read_bytes()
    raise FileNotFoundError(f"Missing binary asset: {gz_path} (or {path})")


def compute_asset_hashes() -> dict[str, str]:
    """Compute short SHA-256 content hashes for all runtime files under assets/ (excluding metadata.json)."""
    hashes: dict[str, str] = {}
    for p in sorted(ASSETS_DIR.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(ASSETS_DIR).as_posix()
        if rel == "data/metadata.json":
            continue
        if rel.endswith(".bin") and p.with_name(p.name + ".gz").exists():
            continue
        hashes[rel] = short_sha256(p.read_bytes())
    return hashes


def refresh_metadata_hashes() -> bytes:
    """Recompute assetHashes in assets/data/metadata.json after any texture/binary update."""
    meta_path = DATA_DIR / "metadata.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    meta["assetHashes"] = compute_asset_hashes()
    encoded = json.dumps(meta, separators=(",", ":"), sort_keys=True, ensure_ascii=False).encode("utf-8")
    meta_path.write_bytes(encoded)
    print(f"  metadata.json assetHashes updated: {len(meta['assetHashes'])} assets, hash={short_sha256(encoded)}")
    return encoded


def _save_normal_and_roughness(ctype: str, norm_arr: np.ndarray, rough_arr: np.ndarray) -> tuple[Path, Path]:
    norm_path = TEX_DIR / f"{ctype}_normal.webp"
    rough_path = TEX_DIR / f"{ctype}_roughness.webp"
    if ctype in SMOOTH_NORMAL_TYPES:
        Image.fromarray(norm_arr, mode="RGB").save(norm_path, "WEBP", quality=NORMAL_WEBP_QUALITY, method=6)
    else:
        # 2x2 box-average normal vectors -> renormalize -> 256x256 lossless WebP (zero YUV 4:2:0 seam blur)
        n_vec = (norm_arr.astype(np.float64) / 255.0) * 2.0 - 1.0
        n_half = n_vec.reshape(256, 2, 256, 2, 3).mean(axis=(1, 3))
        n_half_len = np.linalg.norm(n_half, axis=-1, keepdims=True)
        n_half /= np.maximum(n_half_len, 1e-8)
        n_half_u8 = np.clip(np.rint((n_half * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
        Image.fromarray(n_half_u8, mode="RGB").save(norm_path, "WEBP", lossless=True, exact=True, method=6)

    Image.fromarray(rough_arr, mode="RGB").save(rough_path, "WEBP", quality=ROUGHNESS_WEBP_QUALITY, method=6)

    # Validate decoded WebP normal maps (nz > 0, unit length)
    dec_norm = np.asarray(Image.open(norm_path).convert("RGB"))
    dec_vec = (dec_norm.astype(np.float64) / 255.0) * 2.0 - 1.0
    dec_len = np.linalg.norm(dec_vec, axis=-1)
    assert np.all(dec_norm[:, :, 2] > 128), f"{norm_path.name} decoded nz <= 0 (min={dec_norm[:, :, 2].min()})"
    max_len_err = float(np.max(np.abs(dec_len - 1.0)))
    mean_len_err = float(np.mean(np.abs(dec_len - 1.0)))
    tol = 0.16 if ctype in SMOOTH_NORMAL_TYPES else 0.03
    assert max_len_err < tol and mean_len_err < 0.02, (
        f"{norm_path.name} decoded normal len err max={max_len_err:.4f}, mean={mean_len_err:.4f}"
    )
    return norm_path, rough_path


def bake_normals_webp() -> None:
    """Standalone baker for the 10 canvasMap *_normal.webp & *_roughness.webp (and *_albedo.webp)."""
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    js_lib = _extract_js_recipes()
    launch_kwargs = {"headless": True, "args": ["--disable-gpu", "--disable-accelerated-2d-canvas"]}
    if os.path.exists(CHROME_PATH):
        launch_kwargs["executable_path"] = CHROME_PATH

    total_norm = 0
    total_rough = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**launch_kwargs)
        page = browser.new_page()
        page.set_content("<!doctype html><title>bake-normals</title>")
        page.add_script_tag(content=js_lib)
        for ctype in CANVAS_TYPES:
            res = page.evaluate(
                """(ctype) => {
                    const tex = canvasMap(ctype);
                    return {
                        albedo: tex.image.toDataURL("image/png"),
                        stoneHM: window.__stoneHeightDataUrl || null
                    };
                }""",
                ctype,
            )
            png_bytes = base64.b64decode(res["albedo"].split(",", 1)[1])
            src_img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
            assert src_img.size == (512, 512)
            src_arr = np.asarray(src_img)
            albedo_path = TEX_DIR / f"{ctype}_albedo.webp"
            if not albedo_path.exists():
                src_img.save(albedo_path, "WEBP", quality=ALBEDO_WEBP_QUALITY, method=6)
            stone_hm = None
            if res["stoneHM"]:
                hm_bytes = base64.b64decode(res["stoneHM"].split(",", 1)[1])
                stone_hm = np.asarray(Image.open(io.BytesIO(hm_bytes)).convert("RGB"))
            norm_arr, rough_arr = _synthesize_normal_and_roughness(ctype, src_arr, stone_hm)
            norm_path, rough_path = _save_normal_and_roughness(ctype, norm_arr, rough_arr)
            nsz = norm_path.stat().st_size
            rsz = rough_path.stat().st_size
            total_norm += nsz
            total_rough += rsz
            mode_tag = f"512 q={NORMAL_WEBP_QUALITY}" if ctype in SMOOTH_NORMAL_TYPES else "256 lossless"
            print(f"  {ctype}: normal={nsz:,} B ({mode_tag}) | rough={rsz:,} B (512 q={ROUGHNESS_WEBP_QUALITY})")
        browser.close()
    print(f"  Total normals={total_norm:,} B, roughness={total_rough:,} B, combined={total_norm + total_rough:,} B ({(total_norm + total_rough)/1048576:.3f} MB)")


def _load_terrain_grid(meta_terrain: dict, key: str) -> dict:
    entry = meta_terrain[key]
    raw = read_bin_or_gz(TERRAIN_DIR / entry["file"])
    vals = decode_grad_raw(raw, entry["w"], entry["h"])
    scale = entry.get("scale") or 10
    offset = entry.get("offset") if entry.get("offset") is not None else 1250
    heights = vals.astype(np.float64) / scale - offset
    return {"w": entry["w"], "h": entry["h"], "box": entry["box"], "heights": heights}


def _sample_grid_vec(grid: dict, qx: np.ndarray, qz: np.ndarray) -> np.ndarray:
    x0, z0, x1, z1 = grid["box"]
    w, h = grid["w"], grid["h"]
    gx = np.clip((qx - x0) / (x1 - x0), 0.0, 1.0) * (w - 1)
    gz = np.clip((qz - z0) / (z1 - z0), 0.0, 1.0) * (h - 1)
    i = np.minimum(w - 2, np.floor(gx).astype(np.int32))
    j = np.minimum(h - 2, np.floor(gz).astype(np.int32))
    fx = gx - i
    fz = gz - j
    H = grid["heights"]
    h00 = H[j, i]
    h10 = H[j, i + 1]
    h01 = H[j + 1, i]
    h11 = H[j + 1, i + 1]
    return (h00 + (h10 - h00) * fx) * (1.0 - fz) + (h01 + (h11 - h01) * fx) * fz


def bake_terrain_micro_relief() -> Path:
    """Bake tileable 256x256 terrain_micro_relief.webp (R=-dh/dx, G=-dh/dz, B=microAO)."""
    res = 256
    h_broad = _periodic_fbm(res, base_cells=8, seed=707)
    h_fine = _periodic_fbm(res, base_cells=32, seed=808)
    H = 0.60 * h_broad + 0.40 * h_fine
    dx = (np.roll(H, -1, axis=1) - np.roll(H, 1, axis=1)) * 0.5
    dz = (np.roll(H, -1, axis=0) - np.roll(H, 1, axis=0)) * 0.5
    max_g = max(float(np.max(np.abs(dx))), float(np.max(np.abs(dz))), 1e-6)
    g_scale = 0.46 / max_g
    micro_ao = np.clip(0.86 + 0.14 * np.tanh((H - float(np.mean(H))) * 3.0), 0.5, 1.0)
    rgb = np.empty((res, res, 3), dtype=np.uint8)
    rgb[:, :, 0] = np.clip(np.rint((-dx * g_scale + 0.5) * 255.0), 0, 255).astype(np.uint8)
    rgb[:, :, 1] = np.clip(np.rint((-dz * g_scale + 0.5) * 255.0), 0, 255).astype(np.uint8)
    rgb[:, :, 2] = np.clip(np.rint(micro_ao * 255.0), 0, 255).astype(np.uint8)

    for ch_idx, ch_name in ((0, "dHdx"), (1, "dHdz"), (2, "microAO")):
        arr_f = rgb[:, :, ch_idx].astype(np.float64) / 255.0
        ix = float(np.max(np.abs(arr_f[:, 1:] - arr_f[:, :-1])))
        iy = float(np.max(np.abs(arr_f[1:, :] - arr_f[:-1, :])))
        wx = float(np.max(np.abs(arr_f[:, 0] - arr_f[:, -1])))
        wy = float(np.max(np.abs(arr_f[0, :] - arr_f[-1, :])))
        assert wx <= ix + 2.0 / 255.0, f"micro_relief {ch_name} X wrap {wx} > {ix}"
        assert wy <= iy + 2.0 / 255.0, f"micro_relief {ch_name} Y wrap {wy} > {iy}"

    out_path = TEX_DIR / "terrain_micro_relief.webp"
    Image.fromarray(rgb, mode="RGB").save(out_path, "WEBP", quality=ALPINE_WEBP_QUALITY, method=6)
    dec = np.asarray(Image.open(out_path).convert("RGB"))
    mae_r = float(np.mean(np.abs(rgb[:, :, 0].astype(np.float64) - dec[:, :, 0].astype(np.float64))))
    mae_g = float(np.mean(np.abs(rgb[:, :, 1].astype(np.float64) - dec[:, :, 1].astype(np.float64))))
    print(f"  terrain_micro_relief.webp: {out_path.stat().st_size:,} B (q={ALPINE_WEBP_QUALITY}, MAE_RG={mae_r:.2f},{mae_g:.2f}/255)")
    return out_path


def cloud_light(x: np.ndarray, z: np.ndarray, height: np.ndarray, box: list[float]) -> np.ndarray:
    """Sunlight left by the clouds of the sky (scripts/bake_sky.py) at points of the terrain; `box`: far grid."""
    light = np.asarray(Image.open(ROOT / "scripts/cloud-shadow.png")).astype(np.float32) / 255.0
    res = light.shape[0]
    # The map lies on y = 0: follow the sun's ray down or up to it.
    u = (x - SUN_DIRECTION[0] / SUN_DIRECTION[1] * height - box[0]) / (box[2] - box[0]) * res - 0.5
    v = (z - SUN_DIRECTION[2] / SUN_DIRECTION[1] * height - box[1]) / (box[3] - box[1]) * res - 0.5
    u, v = np.clip(u, 0, res - 1.001), np.clip(v, 0, res - 1.001)
    i, j = u.astype(int), v.astype(int)
    fu, fv = u - i, v - j
    lit = (light[j, i] * (1 - fu) + light[j, i + 1] * fu) * (1 - fv) + (light[j + 1, i] * (1 - fu) + light[j + 1, i + 1] * fu) * fv
    # The highest summits stand in the clouds' own layer (base 1900 m above the village).
    return 1.0 - (1.0 - lit) * 0.86 * np.clip((2700.0 - height) / 800.0, 0.0, 1.0)


def bake_alpine_maps() -> list[Path]:
    """Bake 512x512 alpine_{core,mid,far}.webp (R=sun_vis, G=valley_ao, B=128) + micro-relief."""
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    meta = json.loads((DATA_DIR / "metadata.json").read_text(encoding="utf-8"))
    t_meta = meta["terrain"]
    grids = {k: _load_terrain_grid(t_meta, k) for k in ("far", "mid", "core")}
    far_g, mid_g, core_g = grids["far"], grids["mid"], grids["core"]
    mb = mid_g["box"]
    cb = core_g["box"]

    def sample_composite(qx: np.ndarray, qz: np.ndarray) -> np.ndarray:
        h = _sample_grid_vec(far_g, qx, qz)
        in_mid = (qx >= mb[0]) & (qx <= mb[2]) & (qz >= mb[1]) & (qz <= mb[3])
        if np.any(in_mid):
            h[in_mid] = _sample_grid_vec(mid_g, qx[in_mid], qz[in_mid])
        in_core = (qx >= cb[0]) & (qx <= cb[2]) & (qz >= cb[1]) & (qz <= cb[3])
        if np.any(in_core):
            h[in_core] = _sample_grid_vec(core_g, qx[in_core], qz[in_core])
        return h

    sun = np.array(SUN_DIRECTION, dtype=np.float64)
    sun /= np.linalg.norm(sun)
    horiz_len = math.hypot(sun[0], sun[2])
    sun_dx = sun[0] / horiz_len
    sun_dz = sun[2] / horiz_len
    sun_slope = sun[1] / horiz_len

    res = 512
    cascades = [
        ("core", 24.0, 18000.0),
        ("mid", 24.0, 22000.0),
        ("far", 90.0, 28000.0),
    ]
    out_paths: list[Path] = []
    for name, step_base, max_dist in cascades:
        x0, z0, x1, z1 = grids[name]["box"]
        xs = x0 + (np.arange(res, dtype=np.float64) + 0.5) / res * (x1 - x0)
        zs = z0 + (np.arange(res, dtype=np.float64) + 0.5) / res * (z1 - z0)
        X, Z = np.meshgrid(xs, zs)
        h0 = sample_composite(X, Z)

        # Sun horizon raymarch
        max_tan = np.full_like(h0, -10.0)
        d = step_base
        while d <= max_dist:
            hs = sample_composite(X + sun_dx * d, Z + sun_dz * d)
            tan_h = (hs - h0) / d
            max_tan = np.maximum(max_tan, tan_h)
            d = d * 1.18 + step_base * 0.25
        sun_vis = np.clip((sun_slope - max_tan + 0.03) / 0.06, 0.0, 1.0) * cloud_light(X, Z, h0, far_g["box"])

        # 8-azimuth macro valley sky-view factor AO
        ao_sum = np.zeros_like(h0)
        ao_dists = []
        ad = max(25.0, step_base)
        ao_max = min(8800.0, max_dist)
        while ad <= ao_max:
            ao_dists.append(ad)
            ad = ad * 1.32 + 12.0
        for k in range(8):
            ang = k * (math.pi * 0.25)
            ax, az = math.cos(ang), math.sin(ang)
            k_tan = np.zeros_like(h0)
            for d_ao in ao_dists:
                hs = sample_composite(X + ax * d_ao, Z + az * d_ao)
                k_tan = np.maximum(k_tan, (hs - h0) / d_ao)
            ao_sum += 1.0 / (1.0 + k_tan * k_tan)
        raw_ao = ao_sum / 8.0
        valley_ao = np.clip(0.25 + 0.75 * raw_ao, 0.25, 1.0)

        rgb = np.empty((res, res, 3), dtype=np.uint8)
        rgb[:, :, 0] = np.clip(np.rint(sun_vis * 255.0), 0, 255).astype(np.uint8)
        rgb[:, :, 1] = np.clip(np.rint(valley_ao * 255.0), 0, 255).astype(np.uint8)
        rgb[:, :, 2] = 128

        out_path = TEX_DIR / f"alpine_{name}.webp"
        Image.fromarray(rgb, mode="RGB").save(out_path, "WEBP", quality=ALPINE_WEBP_QUALITY, method=6)
        dec = np.asarray(Image.open(out_path).convert("RGB"))
        dec_sv = dec[:, :, 0].astype(np.float64) / 255.0
        dec_ao = dec[:, :, 1].astype(np.float64) / 255.0
        assert 0.0 <= dec_sv.min() and dec_sv.max() <= 1.0
        assert 0.20 <= dec_ao.min() and dec_ao.max() <= 1.0
        print(
            f"  alpine_{name}.webp: {out_path.stat().st_size:,} B | "
            f"sunVis min={dec_sv.min():.3f} mean={dec_sv.mean():.3f} frac<0.5={np.mean(dec_sv < 0.5)*100:.1f}% | "
            f"valleyAO min={dec_ao.min():.3f} mean={dec_ao.mean():.3f}"
        )
        out_paths.append(out_path)

    bake_terrain_micro_relief()
    write_alpine_bake_stamp(t_meta, out_paths)
    return out_paths


def write_alpine_bake_stamp(meta_terrain: dict, out_paths: list[Path]) -> None:
    """SHA-256 of the decompressed terrain grids and of the baked maps, plus the sun direction."""
    stamp = {
        "note": "Written by `python scripts/build_assets.py --bake-alpine`; checked by tests/unit/sunBake.test.js.",
        "sun": list(SUN_DIRECTION),
        "terrain": {
            key: hashlib.sha256(read_bin_or_gz(TERRAIN_DIR / meta_terrain[key]["file"])).hexdigest()
            for key in ("far", "mid", "core")
        },
        "maps": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in out_paths},
    }
    ALPINE_BAKE_STAMP.write_text(json.dumps(stamp, indent=2) + "\n", encoding="utf-8")
    print(f"  {ALPINE_BAKE_STAMP.relative_to(ROOT)} written")


def stamp_light_bake(name: str, outputs: list[Path], redo: str, terrain: tuple[str, ...] = ()) -> None:
    """Records the sun, terrain grids and output files of one offline light bake (checked by sunBake.test.js)."""
    meta_terrain = json.loads((DATA_DIR / "metadata.json").read_text(encoding="utf-8"))["terrain"]
    stamps = json.loads(LIGHT_BAKE_STAMP.read_text(encoding="utf-8")) if LIGHT_BAKE_STAMP.exists() else {}
    stamps[name] = {
        "redo": redo,
        "sun": list(SUN_DIRECTION),
        "terrain": {
            key: hashlib.sha256(read_bin_or_gz(TERRAIN_DIR / meta_terrain[key]["file"])).hexdigest() for key in terrain
        },
        "maps": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(outputs)},
    }
    LIGHT_BAKE_STAMP.write_text(json.dumps(stamps, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"  {LIGHT_BAKE_STAMP.relative_to(ROOT)}: {name}")


def bake_textures_webp() -> None:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    js_lib = _extract_js_recipes()

    # Software Skia Canvas2D ensures bit-for-bit deterministic rasterization across runs
    launch_kwargs = {"headless": True, "args": ["--disable-gpu", "--disable-accelerated-2d-canvas"]}
    if os.path.exists(CHROME_PATH):
        launch_kwargs["executable_path"] = CHROME_PATH

    with sync_playwright() as pw:
        browser = pw.chromium.launch(**launch_kwargs)
        page = browser.new_page()
        page.set_content("<!doctype html><title>bake</title>")
        page.add_script_tag(content=js_lib)

        # 1. Bake 6 foliage atlases (1536x1024 RGBA)
        for ftype in (0, 1, 2):
            for variant in (0, 1):
                data_url = page.evaluate(
                    """async ([t, v]) => {
                        const tex = await foliageAtlas(t, v);
                        return tex.image.toDataURL("image/png");
                    }""",
                    [ftype, variant],
                )
                png_bytes = base64.b64decode(data_url.split(",", 1)[1])
                src_img = Image.open(io.BytesIO(png_bytes)).convert("RGBA")
                assert src_img.size == (1536, 1024)
                src_arr = np.asarray(src_img)
                # Dilate nearest opaque RGB into alpha==0 pixels to prevent dark mipmap fringes and improve WebP chroma
                pad_arr = src_arr.copy()
                opaque_px = src_arr[:, :, 3] > 0
                _, nn_idx = distance_transform_edt(~opaque_px, return_indices=True)
                pad_arr[~opaque_px, :3] = src_arr[nn_idx[0][~opaque_px], nn_idx[1][~opaque_px], :3]
                out_path = TEX_DIR / f"foliage_{ftype}_{variant}.webp"
                Image.fromarray(pad_arr, mode="RGBA").save(
                    out_path, "WEBP", quality=FOLIAGE_WEBP_QUALITY, alpha_quality=100, method=6
                )

                dec_img = Image.open(out_path).convert("RGBA")
                dec_arr = np.asarray(dec_img)
                # Alpha IoU at alphaTest = 0.38 (~97/255)
                src_mask = src_arr[:, :, 3] >= 97
                dec_mask = dec_arr[:, :, 3] >= 97
                iou = np.sum(src_mask & dec_mask) / max(1, np.sum(src_mask | dec_mask))
                full_psnr = _psnr_rgb(pad_arr[:, :, :3], dec_arr[:, :, :3])
                masked_psnr = _psnr_rgb(src_arr[src_mask][:, :3], dec_arr[src_mask][:, :3])
                assert iou > 0.998, f"{out_path.name} alpha IoU too low: {iou:.5f}"
                assert masked_psnr > 32.5, f"{out_path.name} mask RGB PSNR too low: {masked_psnr:.2f} dB"
                print(f"  {out_path.name}: {out_path.stat().st_size:,} B (q={FOLIAGE_WEBP_QUALITY}, aq=100, mask_PSNR={masked_psnr:.2f} dB, IoU={iou*100:.3f}%)")

        # 2. Bake 10 canvasMap albedos + companion normal & roughness maps
        for ctype in CANVAS_TYPES:
            res = page.evaluate(
                """(ctype) => {
                    const tex = canvasMap(ctype);
                    return {
                        albedo: tex.image.toDataURL("image/png"),
                        stoneHM: window.__stoneHeightDataUrl || null
                    };
                }""",
                ctype,
            )
            png_bytes = base64.b64decode(res["albedo"].split(",", 1)[1])
            src_img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
            assert src_img.size == (512, 512)
            albedo_path = TEX_DIR / f"{ctype}_albedo.webp"
            src_img.save(albedo_path, "WEBP", quality=ALBEDO_WEBP_QUALITY, method=6)

            src_arr = np.asarray(src_img)
            dec_arr = np.asarray(Image.open(albedo_path).convert("RGB"))
            psnr = _psnr_rgb(src_arr, dec_arr)
            assert psnr > 39.0, f"{albedo_path.name} PSNR too low: {psnr:.2f} dB"

            stone_hm = None
            if res["stoneHM"]:
                hm_bytes = base64.b64decode(res["stoneHM"].split(",", 1)[1])
                stone_hm = np.asarray(Image.open(io.BytesIO(hm_bytes)).convert("RGB"))

            norm_arr, rough_arr = _synthesize_normal_and_roughness(ctype, src_arr, stone_hm)
            norm_path, rough_path = _save_normal_and_roughness(ctype, norm_arr, rough_arr)
            print(f"  {ctype}_albedo.webp: {albedo_path.stat().st_size:,} B (q={ALBEDO_WEBP_QUALITY}, PSNR={psnr:.2f} dB) | normal={norm_path.stat().st_size:,} B | rough={rough_path.stat().st_size:,} B")

        browser.close()

    # 3. Convert 8 hard-edged/channel-packed masks to lossless WebP
    lossless_masks = [
        "forestFar",
        "ignRoadCore",
        "ignRoadVillage",
        "landMid",
        "landCore",
        "landVillage",
        "roadDetailAtlas",
        "roadDetailIndex",
    ]
    for name in lossless_masks:
        src_png = TEX_DIR / f"{name}.png"
        dst_webp = TEX_DIR / f"{name}.webp"
        img = Image.open(src_png)
        target_mode = "RGBA" if img.mode in ("RGBA", "LA") or "transparency" in img.info else "RGB"
        img_conv = img.convert(target_mode)
        img_conv.save(dst_webp, "WEBP", lossless=True, exact=True, method=6)

        src_arr = np.asarray(img_conv)
        dec_arr = np.asarray(Image.open(dst_webp).convert(target_mode))
        max_diff = int(np.max(np.abs(src_arr.astype(np.int16) - dec_arr.astype(np.int16))))
        assert max_diff == 0, f"{dst_webp.name} lossless diff {max_diff} != 0"
        print(f"  {dst_webp.name}: {dst_webp.stat().st_size:,} B (lossless vs {src_png.stat().st_size:,} B PNG, max_err=0)")

    # 4. Convert meadowTone.rg.gz -> meadowTone.webp RGB (R, G, 128)
    raw_mt = gzip.decompress((TEX_DIR / "meadowTone.rg.gz").read_bytes())
    mt_rg = np.frombuffer(raw_mt, dtype=np.uint8).reshape(714, 1024, 2)
    mt_rgb = np.empty((714, 1024, 3), dtype=np.uint8)
    mt_rgb[:, :, 0] = mt_rg[:, :, 0]
    mt_rgb[:, :, 1] = mt_rg[:, :, 1]
    mt_rgb[:, :, 2] = 128
    mt_path = TEX_DIR / "meadowTone.webp"
    Image.fromarray(mt_rgb, mode="RGB").save(mt_path, "WEBP", quality=MEADOW_WEBP_QUALITY, method=6)
    dec_mt = np.asarray(Image.open(mt_path).convert("RGB"))
    psnr_mt = _psnr_rgb(mt_rgb[:, :, :2], dec_mt[:, :, :2])
    print(f"  meadowTone.webp: {mt_path.stat().st_size:,} B (q={MEADOW_WEBP_QUALITY}, RG PSNR={psnr_mt:.2f} dB)")

    bake_wide_patches_webp()
    bake_alpine_maps()


def _periodic_fbm(res: int, base_cells: int, seed: int) -> np.ndarray:
    """Periodic 4-octave Hermite-smoothstep FBM in [0, 1] matching noise.glsl octave weights."""
    rng = np.random.default_rng(seed)
    weights = (0.56, 0.27, 0.12, 0.05)
    coords = np.arange(res, dtype=np.float64) / res
    yy, xx = np.meshgrid(coords, coords, indexing="ij")
    out = np.zeros((res, res), dtype=np.float64)
    for k, w in enumerate(weights):
        n = base_cells * (1 << k)
        grid = rng.random((n, n), dtype=np.float64)
        ux = xx * n
        uy = yy * n
        ix = np.floor(ux).astype(np.int32) % n
        iy = np.floor(uy).astype(np.int32) % n
        jx = (ix + 1) % n
        jy = (iy + 1) % n
        fx = ux - np.floor(ux)
        fy = uy - np.floor(uy)
        fx = fx * fx * (3.0 - 2.0 * fx)
        fy = fy * fy * (3.0 - 2.0 * fy)
        v00 = grid[iy, ix]
        v10 = grid[iy, jx]
        v01 = grid[jy, ix]
        v11 = grid[jy, jx]
        val = (v00 * (1.0 - fx) + v10 * fx) * (1.0 - fy) + (v01 * (1.0 - fx) + v11 * fx) * fy
        out += w * val
    return np.clip(out, 0.0, 1.0)


GROUND_DETAIL_RES = 512  # one tile = 1 / 0.42 m = 2.38 m (asphalt.glsl groundGrains), 4.65 mm per texel
GROUND_DETAIL_SS = 4     # blades are drawn at 4x and box-filtered down


def _value_noise_tile(rng, res: int, cells: int) -> np.ndarray:
    """Periodic smoothstep value noise in [-0.5, 0.5] with `cells` lattice cells across the tile."""
    grid = rng.random((cells, cells))
    c = np.arange(res, dtype=np.float64) * cells / res
    i = np.floor(c).astype(np.int64)
    f = c - i
    f = f * f * (3.0 - 2.0 * f)
    i0, i1 = i % cells, (i + 1) % cells
    a = grid[np.ix_(i0, i0)] * (1 - f)[None, :] + grid[np.ix_(i0, i1)] * f[None, :]
    b = grid[np.ix_(i1, i0)] * (1 - f)[None, :] + grid[np.ix_(i1, i1)] * f[None, :]
    return a * (1 - f)[:, None] + b * f[:, None] - 0.5


def _grass_blades(rng, res: int) -> tuple[np.ndarray, np.ndarray]:
    """Top-down meadow sward: clumps of tapered blades over dark thatch.

    Returns (luminance, dryness) in [0, 1] at `res`, tileable. Blades are drawn back to front, each
    darker at its base (self-occlusion inside the sward) and brighter at its tip.
    """
    import cv2

    S = res * GROUND_DETAIL_SS
    lum = np.zeros((S, S), np.float32)
    dry = np.zeros((S, S), np.float32)
    # Thatch: dead matter between the blades, mottled at the clump scale.
    lum += 0.16 + 0.10 * cv2.resize(_value_noise_tile(rng, res, 40).astype(np.float32), (S, S))
    dry += 0.55 + 0.6 * cv2.resize(_value_noise_tile(rng, res, 24).astype(np.float32), (S, S))
    px = S / (1 / 0.42)  # texels per metre at the supersampled size
    clumps = 2600
    blades = []
    for _ in range(clumps):
        cx, cy = rng.random() * S, rng.random() * S
        spread = (0.012 + 0.03 * rng.random()) * px
        clump_dry = rng.random() ** 3  # most clumps green, a few dead/yellow
        lean = rng.random() * 2 * np.pi
        for _ in range(int(8 + rng.random() * 22)):
            h = rng.random()  # blade height in the sward: draw order and brightness
            ang = lean + rng.normal(0, 0.9)
            length = (0.025 + 0.07 * rng.random()) * px * (0.6 + 0.4 * h)
            bx = cx + rng.normal(0, spread)
            by = cy + rng.normal(0, spread)
            d = min(1.0, clump_dry + (0.8 if rng.random() < 0.06 else 0.0))
            blades.append((h, bx, by, ang, length, d))
    blades.sort(key=lambda b: b[0])
    width = max(1, int(round(0.0035 * px)))
    for h, bx, by, ang, length, d in blades:
        ex, ey = np.cos(ang), np.sin(ang)
        bend = rng.normal(0, 0.35)
        pts = []
        for t in np.linspace(0, 1, 4):
            a = ang + bend * t
            pts.append((bx + np.cos(a) * length * t, by + np.sin(a) * length * t))
        base = 0.30 + 0.45 * h
        for k in range(3):
            v = base + (0.25 + 0.1 * h) * (k / 2)
            th = max(1, int(round(width * (1.4 - 0.35 * k))))
            (x0, y0), (x1, y1) = pts[k], pts[k + 1]
            for ox in (-S, 0, S):
                for oy in (-S, 0, S):
                    if ox and not (min(x0, x1) + ox < S and max(x0, x1) + ox > 0):
                        continue
                    if oy and not (min(y0, y1) + oy < S and max(y0, y1) + oy > 0):
                        continue
                    p0 = (int(round((x0 + ox) * 4)), int(round((y0 + oy) * 4)))
                    p1 = (int(round((x1 + ox) * 4)), int(round((y1 + oy) * 4)))
                    cv2.line(lum, p0, p1, float(v), th, cv2.LINE_AA, 2)
                    cv2.line(dry, p0, p1, float(d), th, cv2.LINE_AA, 2)
    lum = cv2.resize(lum, (res, res), interpolation=cv2.INTER_AREA)
    dry = cv2.resize(dry, (res, res), interpolation=cv2.INTER_AREA)
    return np.clip(lum, 0, 1), np.clip(dry, 0, 1)


def bake_grass_blades_webp() -> Path:
    """Bake tileable grass_blades.webp: top-down meadow sward luminance, one 2.38 m tile (512 px).

    terrain.js packs it into the G channel of the runtime ground-detail texture (asphalt.glsl
    groundGrains). Grey only: lossy WebP keeps it within 2/255 because there is no chroma to subsample.
    Centred on 128 so it only modulates the macro meadow colour and its mipmaps fade to neutral.
    """
    res = GROUND_DETAIL_RES
    rng = np.random.default_rng(620849)
    lum, _ = _grass_blades(rng, res)
    g = np.clip(np.rint(128 + (lum - lum.mean()) / (lum.std() + 1e-6) * 46), 0, 255).astype(np.uint8)
    out_path = TEX_DIR / "grass_blades.webp"
    Image.fromarray(g, mode="L").save(out_path, "WEBP", quality=90, method=6)
    dec = np.asarray(Image.open(out_path).convert("L")).astype(np.float64)
    mae = float(np.abs(dec - g).mean())
    assert mae < 2.5, f"grass_blades.webp decoded MAE too high: {mae:.2f}"
    print(f"  grass_blades.webp: {out_path.stat().st_size:,} B (MAE={mae:.2f}/255, mean={g.mean():.1f})")
    return out_path


def bake_wide_patches_webp() -> Path:
    """Bake tileable 512x512 wide_patches.webp (R=wide 1777.78m period, G=patches 150m period, B=128)."""
    res = 512
    wide = _periodic_fbm(res, base_cells=32, seed=101)
    patches = _periodic_fbm(res, base_cells=24, seed=202)
    rgb = np.empty((res, res, 3), dtype=np.uint8)
    rgb[:, :, 0] = np.rint(wide * 255.0).astype(np.uint8)
    rgb[:, :, 1] = np.rint(patches * 255.0).astype(np.uint8)
    rgb[:, :, 2] = 128
    # Pre-compression wrap step across periodic border must stay within smooth 1-texel gradient bounds
    for ch_idx, ch_name in ((0, "wide"), (1, "patches")):
        arr_f = rgb[:, :, ch_idx].astype(np.float64) / 255.0
        interior_step_x = float(np.max(np.abs(arr_f[:, 1:] - arr_f[:, :-1])))
        interior_step_y = float(np.max(np.abs(arr_f[1:, :] - arr_f[:-1, :])))
        wrap_step_x = float(np.max(np.abs(arr_f[:, 0] - arr_f[:, -1])))
        wrap_step_y = float(np.max(np.abs(arr_f[0, :] - arr_f[-1, :])))
        assert wrap_step_x <= interior_step_x + 1.0 / 255.0, f"{ch_name} X wrap step {wrap_step_x} > interior {interior_step_x}"
        assert wrap_step_y <= interior_step_y + 1.0 / 255.0, f"{ch_name} Y wrap step {wrap_step_y} > interior {interior_step_y}"

    out_path = TEX_DIR / "wide_patches.webp"
    Image.fromarray(rgb, mode="RGB").save(out_path, "WEBP", quality=80, method=6)
    dec = np.asarray(Image.open(out_path).convert("RGB"))
    mae_r = float(np.mean(np.abs(rgb[:, :, 0].astype(np.float64) - dec[:, :, 0].astype(np.float64))))
    mae_g = float(np.mean(np.abs(rgb[:, :, 1].astype(np.float64) - dec[:, :, 1].astype(np.float64))))
    assert mae_r < 5.0 and mae_g < 5.0, f"wide_patches.webp decoded MAE too high: R={mae_r:.2f}, G={mae_g:.2f}"
    print(f"  wide_patches.webp: {out_path.stat().st_size:,} B (q=80, MAE_R={mae_r:.2f}/255, MAE_G={mae_g:.2f}/255)")
    return out_path


# ---------------------------------------------------------------------------
# Budget audit helper
# ---------------------------------------------------------------------------

def _brotli_and_gzip_sizes(paths: list[Path]) -> tuple[int, int, dict[str, tuple[int, int, int]]]:
    """Return (total_br, total_gz, per_file_dict[name -> (raw, br, gz)]) using dist sidecars or Node zlib."""
    missing = [p for p in paths if not p.with_name(p.name + ".br").exists()]
    computed: dict[str, tuple[int, int]] = {}
    if missing:
        js = (
            "const fs=require('fs'),z=require('zlib');const out={};"
            "const opts={params:{[z.constants.BROTLI_PARAM_LGWIN]:24}};"
            "for(const p of JSON.parse(process.argv[1])){"
            "const b=fs.readFileSync(p);"
            "out[p]=[z.brotliCompressSync(b,opts).length,z.gzipSync(b,{level:9}).length];}"
            "process.stdout.write(JSON.stringify(out));"
        )
        res = subprocess.run(
            ["node", "-e", js, json.dumps([str(p) for p in missing])],
            capture_output=True,
            text=True,
            check=True,
        )
        computed = {k: tuple(v) for k, v in json.loads(res.stdout).items()}

    total_br = 0
    total_gz = 0
    details = {}
    for p in paths:
        raw = p.stat().st_size
        br_p = p.with_name(p.name + ".br")
        gz_p = p.with_name(p.name + ".gz")
        if br_p.exists() and gz_p.exists():
            br, gz = br_p.stat().st_size, gz_p.stat().st_size
        else:
            br, gz = computed[str(p)]
        total_br += br
        total_gz += gz
        details[p.name] = (raw, br, gz)
    return total_br, total_gz, details


def measure_dist_budget() -> int:
    dist_dir = ROOT / "dist"
    if not dist_dir.exists():
        print("dist/ not found; skipping dist budget audit")
        return -1

    shell_files = [dist_dir / "index.html"] + sorted((dist_dir / "chunks").glob("*.js"))
    worker_files = sorted((dist_dir / "assets").glob("*.js"))
    stage1_terrain = [dist_dir / "assets" / "terrain" / f"terrain.{k}.bin.gz" for k in STAGE1_GRIDS]
    stage2_terrain = [dist_dir / "assets" / "terrain" / "terrain.roadside.bin.gz"]
    data_files = [
        dist_dir / "assets" / "data" / "buildings.bin.gz",
        dist_dir / "assets" / "data" / "roofs.bin.gz",
        dist_dir / "assets" / "data" / "metadata.json",
        dist_dir / "assets" / "data" / "trees.bin.gz",
        dist_dir / "assets" / "data" / "tree-canopy.bin.gz",
    ]
    missing_assets = [p for p in (stage1_terrain + stage2_terrain + data_files) if not p.exists()]
    assert not missing_assets, f"Missing expected .bin.gz/json assets in dist/: {missing_assets}"
    stale_bins = list((dist_dir / "assets").rglob("*.bin"))
    assert not stale_bins, f"Unexpected uncompressed .bin files in dist/: {stale_bins}"

    meta = json.loads((dist_dir / "assets" / "data" / "metadata.json").read_text(encoding="utf-8"))
    asset_hashes = meta.get("assetHashes", {})
    assert asset_hashes, "metadata.json missing assetHashes"

    all_webp = sorted((dist_dir / "assets" / "textures").glob("*.webp"))
    m4_pbr_webp = [p for p in all_webp if p.name.endswith("_normal.webp") or p.name.endswith("_roughness.webp")]
    m4_alpine_webp = [p for p in all_webp if p.name.startswith("alpine_") or p.name == "terrain_micro_relief.webp"]
    m3_webp = [p for p in all_webp if p not in m4_pbr_webp and p not in m4_alpine_webp]

    for p in stage1_terrain + stage2_terrain + [f for f in data_files if f.name != "metadata.json"] + all_webp:
        rel = p.relative_to(dist_dir / "assets").as_posix()
        assert rel in asset_hashes, f"Missing assetHashes entry for {rel}"
        assert asset_hashes[rel] == short_sha256(p.read_bytes()), f"assetHashes mismatch for {rel}"

    b_shell, g_shell, d_shell = _brotli_and_gzip_sizes(shell_files)
    b_workers, g_workers, d_workers = _brotli_and_gzip_sizes(worker_files)
    raw_shell = sum(p.stat().st_size for p in shell_files)
    raw_workers = sum(p.stat().st_size for p in worker_files)
    raw_t1 = sum(p.stat().st_size for p in stage1_terrain)
    raw_t2 = sum(p.stat().st_size for p in stage2_terrain)
    raw_data_bin = sum(p.stat().st_size for p in data_files if p.name != "metadata.json")
    meta_path = dist_dir / "assets" / "data" / "metadata.json"
    _, g_meta_dict, d_meta = _brotli_and_gzip_sizes([meta_path])
    raw_meta = meta_path.stat().st_size
    g_meta = g_meta_dict
    b_tex_m3 = sum(p.stat().st_size for p in m3_webp)
    b_tex_pbr = sum(p.stat().st_size for p in m4_pbr_webp)
    b_tex_alp = sum(p.stat().st_size for p in m4_alpine_webp)
    b_tex = b_tex_m3 + b_tex_pbr + b_tex_alp

    disk_total = sum(p.stat().st_size for p in dist_dir.rglob("*") if p.is_file())
    # Real wire transfer on static hosts with HTTP gzip on text (HTML/JS/JSON) & zero Content-Encoding on .bin.gz / .webp:
    gh_pages_wire_gz = g_shell + g_workers + g_meta + raw_t1 + raw_t2 + raw_data_bin + b_tex
    # Worst-case raw wire transfer (no server compression at all):
    raw_wire_total = raw_shell + raw_workers + raw_meta + raw_t1 + raw_t2 + raw_data_bin + b_tex

    print("\n=== Active Dist Disk & GitHub Pages Wire Audit (.bin.gz + WebP) ===")
    print(f"  App Shell (index.html + chunks/*.js):       raw={raw_shell:>9,} B | gz={g_shell:>9,} B | br={b_shell:>9,} B")
    print(f"  Workers (assets/*.js):                      raw={raw_workers:>9,} B | gz={g_workers:>9,} B | br={b_workers:>9,} B")
    for k, (raw, br, gz) in d_workers.items():
        print(f"    - {k:<28} raw={raw:>9,} B  gz={gz:>9,} B  br={br:>9,} B")
    print(f"  Stage 1 Terrain (11 .bin.gz):               {raw_t1:>10,} B ({raw_t1/1048576:.3f} MB)")
    for p in stage1_terrain:
        print(f"    - {p.name:<28} {p.stat().st_size:>9,} B")
    print(f"  Stage 2 Terrain (terrain.roadside.bin.gz):  {raw_t2:>10,} B ({raw_t2/1048576:.3f} MB)")
    print(f"  Binary Data (4 .bin.gz):                    {raw_data_bin:>10,} B ({raw_data_bin/1048576:.3f} MB)")
    for p in data_files:
        if p.name != "metadata.json":
            print(f"    - {p.name:<28} {p.stat().st_size:>9,} B")
    print(f"  metadata.json:                              raw={raw_meta:>9,} B | gz={g_meta:>9,} B ({len(asset_hashes)} assetHashes verified)")
    print(f"  WebP Textures (M3 base, {len(m3_webp)} files):       {b_tex_m3:>10,} B ({b_tex_m3/1048576:.3f} MB)")
    print(f"  WebP Textures (M4a norm/rough, {len(m4_pbr_webp)} files): {b_tex_pbr:>10,} B ({b_tex_pbr/1048576:.3f} MB)")
    print(f"  WebP Textures (M4a alpine/micro, {len(m4_alpine_webp)} files):{b_tex_alp:>10,} B ({b_tex_alp/1048576:.3f} MB)")
    print(f"  All Active WebP Textures ({len(all_webp)} files):      {b_tex:>10,} B ({b_tex/1048576:.3f} MB)")
    print(f"  TOTAL dist/ SIZE ON DISK:                   {disk_total:>10,} B ({disk_total/1048576:.3f} MB / {M5E_DISK_BUDGET_BYTES/1048576:.3f} MB)")
    print(f"  TOTAL WIRE (0 server compression):          {raw_wire_total:>10,} B ({raw_wire_total/1048576:.3f} MB)")
    print(f"  TOTAL WIRE (GH Pages gzip text + .bin.gz):  {gh_pages_wire_gz:>10,} B ({gh_pages_wire_gz/1048576:.3f} MB / {M5E_WIRE_BUDGET_BYTES/1048576:.3f} MB)")
    assert disk_total <= M5E_DISK_BUDGET_BYTES, f"dist/ disk size {disk_total} > {M5E_DISK_BUDGET_BYTES}!"
    return gh_pages_wire_gz


def rebuild_flight_surfaces_from_html() -> None:
    """Restore 1:1 surfaceCore & surfaceVillage from Feissons-sur-Salins.html without double max-pooling."""
    html_path = ROOT / "Feissons-sur-Salins.html"
    raw = html_path.read_bytes()
    i = raw.find(b'id="geography"')
    assert i != -1, "Could not locate id=\"geography\" in Feissons-sur-Salins.html"
    i = raw.find(b">", i) + 1
    j = raw.find(b"</script>", i)
    geo = json.loads(gzip.decompress(base64.b64decode(json.loads(raw[i:j]))))
    terrain_src = geo["terrain"]

    meta_path = DATA_DIR / "metadata.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))

    for key in ("surfaceCore", "surfaceVillage"):
        entry = terrain_src[key]
        assert "pooledFrom" in entry, f"Expected pre-pooled surface grid for {key} in Feissons-sur-Salins.html"
        scale = entry.get("scale") or 10
        offset = entry.get("offset") if entry.get("offset") is not None else 1250
        out_w, out_h = entry["w"], entry["h"]
        src_vals = decode_legacy_entry(entry)
        raw_grad = encode_grad_raw(src_vals)
        decoded_vals = decode_grad_raw(raw_grad, out_w, out_h)
        assert np.array_equal(decoded_vals, src_vals), f"{key} lossless grad round-trip mismatch"
        h_legacy = (src_vals.astype(np.float64) / scale - offset).astype(np.float32)
        h_new = (decoded_vals.astype(np.float64) / scale - offset).astype(np.float32)
        assert np.array_equal(h_legacy, h_new), f"{key} Float32 height mismatch"

        fname = f"terrain.{key}.bin.gz"
        gz_bytes = write_gz_binary(TERRAIN_DIR / fname, raw_grad)
        meta["terrain"][key] = {
            "w": out_w,
            "h": out_h,
            "box": entry["box"],
            "scale": scale,
            "offset": offset,
            "codec": "grad",
            "file": fname,
            "byteOffset": 0,
            "byteLength": len(raw_grad),
            "gzByteLength": len(gz_bytes),
            "pooledFrom": entry["pooledFrom"],
        }
        print(f"  terrain.{key}.bin.gz: {out_w}x{out_h} lossless grad scale={scale} ({len(raw_grad):,} B -> {len(gz_bytes):,} B gz), pooledFrom={entry['pooledFrom']}")

    encoded = json.dumps(meta, separators=(",", ":"), sort_keys=True, ensure_ascii=False).encode("utf-8")
    meta_path.write_bytes(encoded)
    refresh_metadata_hashes()


def repack_existing_assets_to_gz() -> None:
    """Repack existing assets/data/*.bin and assets/terrain/*.bin to .bin.gz and update metadata.json assetHashes."""
    meta_path = DATA_DIR / "metadata.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    terrain_meta = meta["terrain"]

    # 1. Stage 1 standalone terrain grids
    for key in STAGE1_GRIDS:
        entry = terrain_meta[key]
        raw_grad = read_bin_or_gz(TERRAIN_DIR / entry["file"])
        vals = decode_grad_raw(raw_grad, entry["w"], entry["h"])
        assert len(raw_grad) == 2 * entry["w"] * entry["h"]
        assert np.array_equal(decode_grad_raw(encode_grad_raw(vals), entry["w"], entry["h"]), vals)
        fname = f"terrain.{key}.bin.gz"
        gz_bytes = write_gz_binary(TERRAIN_DIR / fname, raw_grad)
        entry["file"] = fname
        entry["byteOffset"] = 0
        entry["byteLength"] = len(raw_grad)
        entry["gzByteLength"] = len(gz_bytes)
        print(f"  {fname}: {len(raw_grad):,} B raw -> {len(gz_bytes):,} B gz")

    # 2. Stage 2 packed roadside terrain grids
    roadside_entries = [(k, e) for k, e in terrain_meta.items() if k not in STAGE1_GRIDS]
    assert len(roadside_entries) == 68, f"Expected 68 roadside grids, got {len(roadside_entries)}"
    roadside_src_file = roadside_entries[0][1]["file"]
    roadside_blob = read_bin_or_gz(TERRAIN_DIR / roadside_src_file)
    for k, e in roadside_entries:
        chunk = roadside_blob[e["byteOffset"] : e["byteOffset"] + e["byteLength"]]
        vals = decode_grad_raw(chunk, e["w"], e["h"])
        assert len(vals) == e["h"]
        e["file"] = "terrain.roadside.bin.gz"
    roadside_gz = write_gz_binary(TERRAIN_DIR / "terrain.roadside.bin.gz", roadside_blob)
    print(f"  terrain.roadside.bin.gz: {len(roadside_blob):,} B raw -> {len(roadside_gz):,} B gz")

    # 3. Entity binaries: trees, tree-canopy, buildings, roofs
    for name in ("trees.bin", "tree-canopy.bin", "buildings.bin", "roofs.bin"):
        raw = read_bin_or_gz(DATA_DIR / name)
        if name == "buildings.bin":
            hdr, recs = unpack_all_buildings(raw)
            assert hdr["near1Count"] == 176 and hdr["near0Count"] == 8453 and len(recs) == 8629
        elif name == "trees.bin":
            assert len(raw) == TREES_HEADER["count"] * 6
        elif name == "tree-canopy.bin":
            assert len(raw) == TREE_CANOPY_HEADER["count"] * 8
        elif name == "roofs.bin":
            r_cnt, p_cnt = struct.unpack_from("<HH", raw, 0)
            assert r_cnt == 136 and p_cnt == 1
        gz_bytes = write_gz_binary(DATA_DIR / f"{name}.gz", raw)
        print(f"  {name}.gz: {len(raw):,} B raw -> {len(gz_bytes):,} B gz")

    # 4. Write updated metadata.json with SHA-256 assetHashes
    encoded = json.dumps(meta, separators=(",", ":"), sort_keys=True, ensure_ascii=False).encode("utf-8")
    meta_path.write_bytes(encoded)
    refresh_metadata_hashes()


def main() -> None:
    args = set(sys.argv[1:])
    if "--audit-dist" in args:
        total = measure_dist_budget()
        assert total <= M5E_WIRE_BUDGET_BYTES, f"Active GH Pages wire transfer {total} > {M5E_WIRE_BUDGET_BYTES}!"
        return

    _ensure_heavy_deps()

    ran_partial = False
    if "--repack-gz" in args or "--hash-assets" in args:
        print("[M5e] Repacking binary assets to .bin.gz & refreshing SHA-256 assetHashes...")
        repack_existing_assets_to_gz()
        ran_partial = True
    if "--rebuild-surfaces" in args:
        print("[M5a] Rebuilding 1:1 surfaceCore & surfaceVillage from Feissons-sur-Salins.html...")
        rebuild_flight_surfaces_from_html()
        ran_partial = True
    if "--bake-grass-blades" in args:
        bake_grass_blades_webp()
        refresh_metadata_hashes()
        ran_partial = True
    if "--bake-wide-patches" in args:
        bake_wide_patches_webp()
        refresh_metadata_hashes()
        ran_partial = True
    if "--bake-normals" in args:
        print("[M4a] Baking hybrid normal & roughness WebP maps...")
        bake_normals_webp()
        refresh_metadata_hashes()
        ran_partial = True
    if "--bake-alpine" in args:
        print("[M4a] Raymarching alpine shadow/valley AO maps & terrain micro-relief...")
        bake_alpine_maps()
        refresh_metadata_hashes()
        ran_partial = True
    if ran_partial:
        return

    if not (DATA_DIR / "geography.json.gz").exists():
        print("[M5e] Transitional M1 JSONs not present; running lossless .bin.gz repack & SHA-256 hashing from assets/...")
        repack_existing_assets_to_gz()
        return

    print("[1/5] Loading transitional payloads...")
    with gzip.open(DATA_DIR / "geography.json.gz", "rb") as f:
        geo = json.load(f)
    with gzip.open(DATA_DIR / "reconstructed-roofs.json.gz", "rb") as f:
        roof_data = json.load(f)
    orthophotos = json.loads((DATA_DIR / "orthophotos.json").read_text(encoding="utf-8"))
    road_detail = json.loads((DATA_DIR / "road-detail.json").read_text(encoding="utf-8"))

    print("[2/5] Packing binary terrain grids...")
    terrain_meta = build_terrain_binaries(geo)

    print("[3/5] Packing trees, buildings, roofs & metadata...")
    build_trees_binaries(geo["trees"])
    b_hdr = build_buildings_binary(geo["buildings"])
    build_roofs_binary(roof_data)
    build_metadata_json(geo, terrain_meta, b_hdr, orthophotos, road_detail, include_roads=True)

    print("[4/5] Pre-baking WebP textures & M4 normal/roughness maps...")
    bake_textures_webp()
    refresh_metadata_hashes()

    print("[5/5] Done generating M2a/M5e assets.")


if __name__ == "__main__":
    main()
