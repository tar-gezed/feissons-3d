"""Cut the surveyed basin 140 terrace into the otherwise exposed 1 m LiDAR grid.

The roof and retaining wall are visible in local Street View and in the Savoie PCRS
orthophoto, but the bare-earth grid continues the steep bank through the interior
of the open wash shelter. The edit is limited to the footprint and a short bank
behind it. It is recorded in geography.terrainEdits so reruns are idempotent.
"""
import base64
import gzip
import json
import math
import re

import numpy as np

from common import HTML, write_html


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def main():
    raw = HTML.read_bytes()
    match = re.search(rb'(<script type="application/json" id="geography">)(.*?)(</script>)', raw, re.S)
    if match is None:
        raise RuntimeError("geography block missing")
    payload = json.loads(match.group(2))
    data = json.loads(gzip.decompress(base64.b64decode(payload)))
    if "basin140" in data.get("terrainEdits", {}):
        print("basin 140 terrain already cut")
        return
    grid = data["terrain"]["village"]
    x0, z0, x1, z1 = grid["box"]
    width, height = grid["w"], grid["h"]
    encoded = np.frombuffer(gzip.decompress(base64.b64decode(grid["b64"])), dtype="<u2").reshape(height, width)
    quantized = np.cumsum(encoded, axis=1, dtype="uint16")
    original = quantized.astype(np.float64) / grid.get("scale", 10) - grid.get("offset", 1250)
    X, Z = np.meshgrid(np.linspace(x0, x1, width), np.linspace(z0, z1, height))
    length = math.hypot(5.9, 3.1)
    along_x, along_z = -5.9 / length, -3.1 / length
    normal_x, normal_z = along_z, -along_x
    u = (X - 4.0) * along_x + (Z - 75.8) * along_z
    d = (X - 4.0) * normal_x + (Z - 75.8) * normal_z
    weight = smooth(-1.6, 0.0, u) * (1 - smooth(length, length + 1.6, u))
    weight *= smooth(-4.6, -2.7, d) * (1 - smooth(-.1, .8, d))
    terrace = 34.6 + .98 * np.clip(u / length, 0, 1)
    edited = original + (np.minimum(original, terrace) - original) * weight
    mask = weight > 0
    print("basin 140 grid nodes", int(mask.sum()), "max cut", round(float(np.max(original - edited)), 2), "m")
    revised = np.rint((edited + grid.get("offset", 1250)) * grid.get("scale", 10)).astype("uint16")
    diff = np.empty_like(revised)
    diff[:, 0] = revised[:, 0]
    diff[:, 1:] = revised[:, 1:] - revised[:, :-1]
    grid["b64"] = base64.b64encode(gzip.compress(diff.tobytes(), compresslevel=9, mtime=0)).decode("ascii")
    data.setdefault("terrainEdits", {})["basin140"] = "Open wash shelter terrace, Street View October 2024 / Savoie PCRS 5 cm"
    packed = base64.b64encode(gzip.compress(json.dumps(data, separators=(",", ":")).encode(), compresslevel=9, mtime=0))
    write_html(raw[:match.start(2)] + json.dumps(packed.decode("ascii")).encode() + raw[match.end(2):])


if __name__ == "__main__":
    main()
