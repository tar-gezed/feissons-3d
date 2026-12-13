import { describe, expect, it, vi } from "vitest";
import {
  disableMultisampledRTT,
  enableCameraReversedDepth,
  getSmaaLookupUrls,
  isReversedDepth,
  patchShaderSource,
} from "../../src/core/threeCompat.js";

describe("threeCompat", () => {
  it("patchShaderSource replaces matching anchors and warns loudly on mismatch", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const patched = patchShaderSource("void main() {\n#include <opaque_fragment>\n}", "#include <opaque_fragment>", "/*ok*/", "test");
    expect(patched).toContain("/*ok*/");
    expect(warn).not.toHaveBeenCalled();

    const unchanged = patchShaderSource("void main() {}", "#include <missing>", "/*x*/", "testMissing");
    expect(unchanged).toBe("void main() {}");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("testMissing"));
    warn.mockRestore();
  });

  it("isReversedDepth prefers public capabilities.reversedDepthBuffer", () => {
    expect(isReversedDepth({ capabilities: { reversedDepthBuffer: true } })).toBe(true);
    expect(isReversedDepth({ capabilities: { reversedDepthBuffer: false } })).toBe(false);
  });

  it("getSmaaLookupUrls and disableMultisampledRTT handle missing private APIs gracefully with console.warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getSmaaLookupUrls({ prototype: {} })).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("SMAAPass"));

    const fakeTarget = {};
    disableMultisampledRTT({}, fakeTarget);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("renderer.properties.get"));

    const propsMap = new WeakMap();
    propsMap.set(fakeTarget, {});
    disableMultisampledRTT({ properties: { get: (k) => propsMap.get(k) } }, fakeTarget);
    expect(propsMap.get(fakeTarget).__useRenderToTexture).toBe(false);
    warn.mockRestore();
  });

  it("enableCameraReversedDepth sets _reversedDepth and updates projection", () => {
    const updateProjectionMatrix = vi.fn();
    const cam = { _reversedDepth: false, reversedDepth: false, updateProjectionMatrix };
    enableCameraReversedDepth(cam, true);
    expect(cam._reversedDepth).toBe(true);
    expect(updateProjectionMatrix).toHaveBeenCalledTimes(1);
  });
});
