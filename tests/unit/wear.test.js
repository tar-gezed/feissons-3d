import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WEAR } from "../../src/materials/wear.js";

// Dirty renders came back twice: these ceilings are the owner's, do not raise them.
const CEILING = { painted: 0.03, bare: 0.08, aged: 0.18 };

describe("renders stay clean", () => {
  for (const [kind, limit] of Object.entries(CEILING)) {
    it(`${kind}: no stain takes more than ${limit * 100} % of the light`, () => {
      for (const share of Object.values(WEAR[kind])) expect(Number(share)).toBeLessThanOrEqual(limit);
    });
  }

  it("the shaders take their stains from there", () => {
    const source = readFileSync(new URL("../../src/materials/materials.js", import.meta.url), "utf8");
    for (const [kind, shares] of Object.entries(WEAR)) for (const name of Object.keys(shares)) expect(source).toContain(`\${WEAR.${kind}.${name}}`);
  });
});
