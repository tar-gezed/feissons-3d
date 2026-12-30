// Eagle of cast stone with raised wings on its rock: model sculpted by scripts/build_eagle.py, half a metre high.
import * as T from "three";
import { object } from "./primitives.js";
import packed from "./eagleModel.json" with { type: "json" };

const numbers = (text) => new Uint16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
let model = null;

/** Statue standing at `foot`, its beak towards the direction `looks` of the plan. */
export function castEagle([x, y, z], looks, shade = 0xd2c6ab) {
  if (!model) {
    const from = numbers(packed.points), points = Float32Array.from(from, (v, i) => packed.low[i % 3] + (packed.size[i % 3] * v) / 65535);
    model = new T.BufferGeometry();
    model.setAttribute("position", new T.BufferAttribute(points, 3));
    model.setIndex(new T.BufferAttribute(numbers(packed.faces), 1));
    model.computeVertexNormals();
    model.userData.turned = true; // soft normals of the sculpture kept in the batch
  }
  object(model, "plaster", x, y, z, 0.95, 0.95, 0.95, Math.atan2(-looks[1], looks[0]), shade);
}
