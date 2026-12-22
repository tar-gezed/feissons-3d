// Boulders left showing in the render of the Maison du Villard, under its terrace (drone photo DJI_0134).
import { color, noise } from "../../core/utils.js";

/** Boulders of the wall that the render leaves bare: metres along the façade `f`, height, half sizes, colour. */
export function addBareBoulders(f, batches) {
  const batch = batches.rock ?? batches.stone;
  for (const [w, y, rw, rh, shade] of [[0.53, 7.47, 0.19, 0.09, 0xb3a98c], [1.38, 7.0, 0.2, 0.15, 0xa09a90], [4.77, 7.51, 0.17, 0.12, 0xa89c6c], [6.31, 7.27, 0.21, 0.17, 0x9c9a66], [8.89, 7.05, 0.23, 0.14, 0x9a9286]]) {
    // A broken block: straight sides of uneven length, its face a little out of the render.
    const rim = Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * Math.PI * 2 + 0.25 * noise(k * 3.1 + w * 7), r = 0.8 + 0.28 * noise(k * 5.7 + w * 11), square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      return [Math.cos(a) * rw * r * square ** 0.6, Math.sin(a) * rh * r * square ** 0.6];
    });
    const tint = color(shade), ring = (size, d) => rim.map(([x, h]) => f.at(w + x * size, y + h * size, d)), center = f.at(w, y, 0.034), inner = ring(0.7, 0.031), outer = ring(1, -0.012);
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      batch.tri(center, inner[k], inner[n], tint, uv.slice(0, 3));
      batch.quad(inner[k], outer[k], outer[n], inner[n], tint, uv);
    }
  }
}
