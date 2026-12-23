import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { SPECIES_STEP, TREE_SPECIES, describeTree } from "../../src/foliage/forestLayout.js";

const read = (path) => readFileSync(path, "utf8");
const raw = gunzipSync(readFileSync("assets/data/tree-models.bin.gz"));
const length = raw.readUInt32LE(0);
const models = JSON.parse(raw.subarray(4, 4 + length).toString()).species;

describe("baked trees", () => {
  it("packs every species in a byte that the shaders read back", () => {
    expect((TREE_SPECIES.length - 1) * SPECIES_STEP).toBeLessThanOrEqual(255);
    for (const file of ["treeMesh.vert.glsl", "impostor.vert.glsl"]) expect(read(`src/shaders/${file}`)).toContain(`255. / ${SPECIES_STEP}. + .5`);
    expect(read("src/shaders/bakedTree.glsl")).toContain(`uTreeSpecies[${TREE_SPECIES.length}]`);
    expect(read("tools/review/plants_in_buildings.js")).toContain(`mega.traits[i * 8] / ${SPECIES_STEP})`);
  });

  it("has a model, a sheet of views and a width for every species", () => {
    expect(models.map((m) => m.kind)).toEqual(TREE_SPECIES.map((s) => s.kind));
    TREE_SPECIES.forEach((species, i) => {
      expect(models[i].width).toBeCloseTo(species.width, 2);
      expect(existsSync(`assets/textures/tree_impostor_${i}.webp`)).toBe(true);
      expect(existsSync(`assets/textures/tree_impostor_sky_${Math.floor(i / 3)}.webp`)).toBe(true);
    });
  });

  it("stores indices that stay inside their mesh", () => {
    for (const species of models) {
      for (const level of ["near", "mid", "cast"]) {
        const m = species[level];
        const at = 4 + length + m.index;
        let top = 0;
        let low = 0;
        for (let i = 0, last = 0; i < m.indices; i++) {
          last = m.wide ? last + raw.readInt32LE(at + i * 4) : (last + raw.readUInt16LE(at + i * 2)) & 65535;
          top = Math.max(top, last);
          low = Math.min(low, last);
        }
        expect([species.name, level, low, top < m.vertices]).toEqual([species.name, level, 0, true]);
      }
    }
  });

  it("draws small bare trees as fruit trees, slender and tall ones as before", () => {
    const kind = (h, type, crown) => TREE_SPECIES[describeTree(12.3, 45.6, 0, h, type, crown, crown).species].kind;
    expect(kind(6.5, 5, 9.6)).toBe("cherry");
    expect(kind(5.6, 6, 6.2)).toBe("apple");
    expect(["cherry", "apple"]).toContain(kind(6, 3, 6));
    expect(kind(7.2, 3, 1.7)).toBe("broad"); // young ash
    expect(kind(15, 3, 11)).toBe("broad");
  });
});
