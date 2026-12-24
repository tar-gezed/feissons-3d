"""The two files of flower models that the page reads (src/foliage/flowers.js), from bake_flowers.py.

  python tools/foliage/pack_flowers.py BAKE_DIR

  assets/data/flower-models.bin.gz         `mid` and `far`, for every profile;
  assets/data/flower-models-near.bin.gz    `near`, for the profiles whose `flowers.near` is not 0.

Each one: length of the header, header (JSON), then for each model and level: position, normal, uv, light (the sun for
four headings), trait (sky, takes the tint, own value, sway) and index. Columns, as steps from one value to the next.
"""
import gzip
import json
import struct
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "tools/foliage"), str(ROOT / "scripts")]
import flower_models as fm  # noqa: E402

FILES = {"flower-models-near.bin.gz": {"near": 0}, "flower-models.bin.gz": {"mid": 1, "far": 2}}


def steps(a):
    """One column after the other, each value as its distance to the one before (wraps round)."""
    a = a.reshape(len(a), -1).T
    out = a.copy()
    out[:, 1:] = a[:, 1:] - a[:, :-1]
    return out.tobytes()


def byte(a):
    return np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)


def main():
    source = Path(sys.argv[1])
    data = [np.load(source / f"flower_{k}.npz") for k in range(len(fm.MODELS))]
    for name, levels in FILES.items():
        blob, models = bytearray(), []
        for (kind, *_), d in zip(fm.MODELS, data):
            p = d["position0"]
            scale = float(np.abs(p).max() * 1.05)
            entry = dict(kind=kind, scale=round(scale, 5), height=round(float(p[:, 1].max()), 3), reach=round(float(np.hypot(p[:, 0], p[:, 2]).max()), 3))
            for level, i in levels.items():
                index, count = d[f"index{i}"], len(d[f"position{i}"])
                assert count < 65536, (kind, level)
                arrays = dict(position=np.round(d[f"position{i}"] / round(scale, 5) * 32767).astype(np.int16), normal=np.round(d[f"normal{i}"] * 127).astype(np.int8),
                              uv=np.round(np.clip(d[f"uv{i}"], 0, 1) * 65535).astype(np.uint16), light=byte(d[f"sun{i}"]),
                              trait=byte(np.column_stack([d[f"sky{i}"], d[f"extra{i}"]])), index=index.reshape(-1).astype(np.uint16))
                m = entry[level] = dict(vertices=count, indices=index.size)
                for key, a in arrays.items():
                    blob += b"\0" * (-len(blob) % 4)
                    m[key] = len(blob)
                    blob += steps(a)
            models.append(entry)
        h = json.dumps(dict(models=models), separators=(",", ":")).encode()
        h += b" " * (-len(h) % 4)
        raw = struct.pack("<I", len(h)) + h + blob
        packed = gzip.compress(raw, 9, mtime=0)
        (ROOT / "assets/data" / name).write_bytes(packed)
        print(name, len(raw) // 1024, "->", len(packed) // 1024, "KB")
    import build_assets

    build_assets.refresh_metadata_hashes()


if __name__ == "__main__":
    main()
