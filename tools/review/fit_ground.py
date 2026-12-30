"""Even surface through the raw LiDAR HD cells inside an outline: terms for src/world/evenGrounds.js.

  python tools/review/fit_ground.py "x,z x,z x,z ..." [degree]

The survey grids round the ground to 10 cm; under a car park this dents the tarmac and lifts what lies on it. Cells that stand out (cars, wall
feet, kerbs) are left out. Needs mnt-village.npy in ../Feissons-3D-external-data/lidar-hd/ (0.5 m cells, altitudes)."""
import json
import sys

import numpy as np
from matplotlib.path import Path

from common import EXTERNAL_DATA


def fit(outline, degree=4):
    ground = np.load(EXTERNAL_DATA / "lidar-hd" / "mnt-village.npy") - 1200
    rows, columns = np.indices(ground.shape)
    x, z = columns * 0.5 - 329.75, rows * 0.5 - 249.75
    ring = np.array(outline)
    inside = Path(ring).contains_points(np.c_[x.ravel(), z.ravel()]).reshape(x.shape)
    x, z, level = x[inside], z[inside], ground[inside]
    origin = np.round(ring.mean(0)).tolist()
    a, b = (x - origin[0]) / 10, (z - origin[1]) / 10
    powers = [(i, j) for i in range(degree + 1) for j in range(degree + 1 - i)]
    matrix = np.stack([a**i * b**j for i, j in powers], 1)
    kept = np.ones(len(x), bool)
    for _ in range(8):
        factors = np.linalg.lstsq(matrix[kept], level[kept], rcond=None)[0]
        rest = np.abs(level - matrix @ factors)
        kept = rest < max(0.05, 2.5 * rest[kept].std())
    return origin, [[i, j, round(float(f), 4)] for (i, j), f in zip(powers, factors)], len(x), int(kept.sum()), float(np.sqrt((rest[kept] ** 2).mean()))


if __name__ == "__main__":
    line = [tuple(map(float, p.split(","))) for p in sys.argv[1].split()]
    origin, terms, cells, kept, error = fit(line, int(sys.argv[2]) if len(sys.argv) > 2 else 4)
    print(json.dumps({"origin": origin, "terms": terms}))
    print(f"{kept} of {cells} cells kept, {error * 100:.1f} cm", file=sys.stderr)
