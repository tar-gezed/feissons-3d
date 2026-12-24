import { expect, test } from "vitest";
import { ensureGround } from "../../src/world/groundCheck.js";

const shader = (name) => ({ onBeforeCompile: () => name, customProgramCacheKey: () => name });

/** A driver that draws only the shaders listed in `draws`. */
function driver(draws, readsBack = true) {
  const material = { ...shader("full"), needsUpdate: false };
  return { material, probe: (plain) => readsBack && (Boolean(plain) || draws.includes(material.customProgramCacheKey())), simpler: ["baked sun", "fast", "far"].map((name) => () => shader(name)) };
}

test("a ground that draws keeps its shader", () => {
  const phone = driver(["full", "far"]);
  expect(ensureGround(phone)).toBe(0);
  expect(phone.material.customProgramCacheKey()).toBe("full");
  expect(phone.material.needsUpdate).toBe(false);
});

test("a driver that draws nothing gets the first simpler ground that shows", () => {
  const phone = driver(["fast", "far"]);
  expect(ensureGround(phone)).toBe(2);
  expect(phone.material.customProgramCacheKey()).toBe("fast");
  expect(phone.material.onBeforeCompile()).toBe("fast");
  expect(phone.material.needsUpdate).toBe(true);
});

test("the shader of the far relief stays when nothing passes the check", () => {
  const phone = driver([]);
  expect(ensureGround(phone)).toBe(4);
  expect(phone.material.customProgramCacheKey()).toBe("far");
});

test("a device that cannot read its pixels back keeps the full ground", () => {
  const phone = driver(["full"], false);
  expect(ensureGround(phone)).toBe(0);
  expect(phone.material.customProgramCacheKey()).toBe("full");
});
