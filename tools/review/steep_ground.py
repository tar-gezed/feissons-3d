"""Where the ground of the built village (dist/) is a bank: no road, no gravel lies there (tidy() of surfaces.py).

    python tools/review/steep_ground.py    after a change of the relief, then python tools/review/surfaces.py

The survey traces the edge of a road from above and the photo cannot tell a pale bank from the road it holds: tarmac ran
down into the meadow. Slopes narrower than 1.2 m are left out: they are the faces hidden by the retaining walls.
"""
import base64

import numpy as np
from PIL import Image
from scipy import ndimage

from common import HERE
from pages import village

BOX, CELL = (-480, -360, 410, 450), 0.5
FROM, TO = 0.5, 0.8  # rise over run: nothing is taken off below, everything above
FILE = HERE / "steep_ground.webp"

READ = """([x0, z0, w, h, cell]) => {
  const levels = new Int16Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) levels[j * w + i] = Math.round(alpine.ground(x0 + i * cell, z0 + j * cell) * 80);
  const bytes = new Uint8Array(levels.buffer), parts = [];
  for (let k = 0; k < bytes.length; k += 32768) parts.push(String.fromCharCode(...bytes.subarray(k, k + 32768)));
  return btoa(parts.join(""));
}"""


def main():
    w, h = round((BOX[2] - BOX[0]) / CELL), round((BOX[3] - BOX[1]) / CELL)
    with village() as page:
        packed = page.evaluate(READ, [BOX[0] + CELL / 2, BOX[1] + CELL / 2, w, h, CELL])
    levels = np.frombuffer(base64.b64decode(packed), np.int16).reshape(h, w) / 80
    slope = np.hypot(*np.gradient(levels, CELL))
    wide = ndimage.binary_opening(slope > FROM, np.ones((3, 3)))
    share = np.where(ndimage.binary_dilation(wide), np.clip((slope - FROM) / (TO - FROM), 0, 1), 0)
    Image.fromarray((np.round(share * 6) * 42.5).astype(np.uint8), "L").save(FILE, "WEBP", lossless=True)
    print(f"steep ground: {wide.mean() * 100:.1f} % of the village, {FILE.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
