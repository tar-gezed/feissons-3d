"""The two files of tree models that the page reads (readModels() of src/foliage/bakedTrees.js):

  tree-models.bin.gz         `mid` and `cast`: light meshes and shadow casters, for every profile;
  tree-models-near.bin.gz    `near`: the full meshes, for the profiles whose `bakedTrees.near` is not 0.

Each one: length of the header, header (JSON: counts, and place of each array), arrays. Here, a level is a dict of
counts and of bytes: dict(vertices=, indices=, position=bytes, normal=bytes, uv=, color=, wood=, index=, wide=1).
"""
import gzip
import json
import struct
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "assets/data"
FILES = {"tree-models-near.bin.gz": ("near",), "tree-models.bin.gz": ("mid", "cast")}
ARRAYS = ("position", "normal", "uv", "color", "wood", "index")


def size_of(level, key):
    wide = level.get("wide")
    each = {"position": 6, "normal": 3, "uv": 4, "color": 4 if wide else 3, "wood": 1}
    return level["indices"] * (4 if wide else 2) if key == "index" else level["vertices"] * each[key]


def load():
    """List of species, each with its three levels."""
    species = None
    for name, levels in FILES.items():
        raw = gzip.decompress((DATA / name).read_bytes())
        size = struct.unpack("<I", raw[:4])[0]
        head, base = json.loads(raw[4:4 + size])["species"], 4 + size
        species = species or [{k: v for k, v in sp.items() if k not in levels} for sp in head]
        for sp, stored in zip(species, head):
            for lod in levels:
                m = stored[lod]
                sp[lod] = {k: raw[base + v:base + v + size_of(m, k)] if k in ARRAYS else v for k, v in m.items()}
    return species


def save(species):
    for name, levels in FILES.items():
        head, blob = [], bytearray()
        for sp in species:
            entry = {k: v for k, v in sp.items() if not isinstance(v, dict)}
            for lod in levels:
                m = entry[lod] = dict(sp[lod])
                for key in ARRAYS:
                    if key in m:
                        assert len(m[key]) == size_of(m, key), (sp["name"], lod, key)
                        blob += b"\0" * (-len(blob) % 4)
                        m[key], data = len(blob), m[key]
                        blob += data
            head.append(entry)
        h = json.dumps(dict(scale=1.25, steps=1, species=head), separators=(",", ":")).encode()
        h += b" " * (-len(h) % 4)
        raw = struct.pack("<I", len(h)) + h + blob
        packed = gzip.compress(raw, 9, mtime=0)
        (DATA / name).write_bytes(packed)
        print(name, len(raw) // 1024, "->", len(packed) // 1024, "KB")
