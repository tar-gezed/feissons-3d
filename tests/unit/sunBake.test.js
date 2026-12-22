// Precomputed sun shadows and light must match the geometry they were computed from.
// MANDATORY CHECK (docs/maintenance.md, "Precomputed Lighting & Shadows"): if one of these tests
// fails after a terrain, building or sun change, re-run the bake it names instead of relaxing it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { qualityProfiles } from "../../src/core/quality.js";
import { parseBuildingsHeader, parseBuildingsNear1, sunDirection } from "../../src/world/grids.js";
import { VILLAGE_REGION, WIDE_REGION } from "../../src/world/lighting.js";
import { layoutSunBake, SUN_BAKE_MAX_PAGES, sunBakePages } from "../../src/world/sunBake.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const meta = JSON.parse(read("assets/data/metadata.json"));
const stamp = JSON.parse(read("scripts/alpine-bake-stamp.json"));
const REBAKE_ALPINE = "re-run `python scripts/build_assets.py --bake-alpine` and commit the maps + stamp";

function bakePages() {
  const site = (key) => meta.landmarks[key].slice(0, 2);
  return sunBakePages({
    villageRegion: VILLAGE_REGION,
    wideRegion: WIDE_REGION,
    landmarks: { chapel: site("chapel"), cross: site("cross"), cupules: site("cupules") },
  });
}
const inside = (rect, x, z) => x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;

describe("offline alpine maps (terrain shadows + valley AO)", () => {
  it("bake for the sun of the app", () => {
    const script = read("scripts/build_assets.py").toString();
    const literal = script.match(/^SUN_DIRECTION = \(([^)]*)\)/m);
    expect(literal, "SUN_DIRECTION constant missing from scripts/build_assets.py").not.toBeNull();
    const scriptSun = literal[1].split(",").map(Number);
    expect(scriptSun, `alpine-bake-stamp.json is stale: ${REBAKE_ALPINE}`).toEqual(stamp.sun);
    const length = Math.hypot(...scriptSun);
    const appSun = [sunDirection.x, sunDirection.y, sunDirection.z];
    scriptSun.forEach((v, i) =>
      expect(v / length, "SUN_DIRECTION (build_assets.py) differs from sunDirection (src/world/grids.js)").toBeCloseTo(
        appSun[i],
        6
      )
    );
  });

  it("were baked from the current terrain grids", () => {
    for (const key of ["far", "mid", "core"]) {
      let bytes = read(`assets/terrain/${meta.terrain[key].file}`);
      if (meta.terrain[key].file.endsWith(".gz")) bytes = gunzipSync(bytes);
      expect(sha256(bytes), `terrain.${key} changed since the alpine bake: ${REBAKE_ALPINE}`).toBe(stamp.terrain[key]);
    }
  });

  it("are the maps the bake wrote", () => {
    for (const [name, hash] of Object.entries(stamp.maps)) {
      expect(sha256(read(`assets/textures/${name}`)), `${name} edited outside the bake: ${REBAKE_ALPINE}`).toBe(hash);
    }
  });
});

describe("other light baked offline (mountain relief, clouds, tree impostors)", () => {
  const stamps = JSON.parse(read("scripts/light-bake-stamp.json"));

  it.each(["relief", "sky", "trees"])("%s matches the sun, the terrain and the files of its bake", (name) => {
    const { sun, terrain, maps, redo } = stamps[name];
    const length = Math.hypot(...sun);
    [sunDirection.x, sunDirection.y, sunDirection.z].forEach((v, i) =>
      expect(sun[i] / length, `the sun moved: re-run \`${redo}\``).toBeCloseTo(v, 6)
    );
    for (const [key, hash] of Object.entries(terrain)) {
      let bytes = read(`assets/terrain/${meta.terrain[key].file}`);
      if (meta.terrain[key].file.endsWith(".gz")) bytes = gunzipSync(bytes);
      expect(sha256(bytes), `terrain.${key} changed: re-run \`${redo}\``).toBe(hash);
    }
    expect(Object.keys(maps).length).toBeGreaterThan(0);
    for (const [file, hash] of Object.entries(maps)) {
      expect(sha256(read(`assets/textures/${file}`)), `${file} edited outside its bake: re-run \`${redo}\``).toBe(hash);
    }
  });
});

describe("runtime ground sun-visibility bake (src/world/sunBake.js)", () => {
  const pages = bakePages();
  const fine = pages.filter((page) => page.replacesShade);

  it("has a fine page for the village and each remote site, within the shader's page limit", () => {
    expect(pages.length).toBeLessThanOrEqual(SUN_BAKE_MAX_PAGES);
    expect(fine.map((page) => page.id).sort()).toEqual(["chapel", "cross", "stone", "village"]);
    const sites = { chapel: "chapel", cross: "cross", stone: "cupules" };
    for (const [id, key] of Object.entries(sites)) {
      const [x, z] = meta.landmarks[key];
      expect(inside(pages.find((page) => page.id === id).rect, x, z), `${id} page misses landmark ${key}`).toBe(true);
    }
  });

  it("covers every detailed village building with a fine page", () => {
    const u8 = gunzipSync(read("assets/data/buildings.bin.gz"));
    const buffer = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
    const buildings = parseBuildingsNear1(buffer, parseBuildingsHeader(buffer));
    expect(buildings.length).toBeGreaterThan(0);
    const outside = buildings
      .filter(([rings]) => !rings[0].every(([x, z]) => fine.some((page) => inside(page.rect, x, z))))
      .map(([rings, , , , , , , , fid]) => fid || rings[0][0].slice(0, 2).map(Math.round).join(","));
    expect(outside, "buildings outside VILLAGE_REGION / site pages: extend the region or add a page").toEqual([]);
  });

  it("fits every profile's atlas at the expected resolution", () => {
    for (const [name, profile] of Object.entries(qualityProfiles)) {
      if (!profile.sunBakeSize) continue;
      const [width, height] = profile.sunBakeSize;
      const layout = layoutSunBake(pages, width, height);
      expect(layout, `${name}: bake pages do not fit ${width}x${height}`).toBeTruthy();
      const village = layout.pages.find((page) => page.id === "village");
      expect(village.texel, `${name}: village bake texel too coarse`).toBeLessThanOrEqual(0.31);
      for (const page of layout.pages) {
        expect(page.px + page.pw, `${name}: page ${page.id} overflows`).toBeLessThanOrEqual(width);
        expect(page.py + page.ph, `${name}: page ${page.id} overflows`).toBeLessThanOrEqual(height);
      }
    }
  });
});
