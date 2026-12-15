import { describe, expect, it } from "vitest";
import { gpuScore, isSoftwareRenderer } from "../../src/core/gpuTier.js";

const angle = (vendor, name, id = "0x00001234") =>
  `ANGLE (${vendor}, ${name} (${id}) Direct3D11 vs_5_0 ps_5_0, D3D11)`;

describe("gpuScore", () => {
  it("returns null for empty, masked-generic or unknown strings", () => {
    for (const s of ["", "   ", null, undefined, "WebKit WebGL", "Unknown Virtual Adapter", "Mozilla"]) {
      expect(gpuScore(s)).toBeNull();
    }
  });

  it("orders GPU families by throughput", () => {
    const order = [
      "Google SwiftShader",
      angle("Intel", "Intel(R) UHD Graphics 620"),
      angle("Intel", "Intel(R) UHD Graphics 770"),
      angle("Intel", "Intel(R) Iris(R) Xe Graphics", "0x0000A7A1"),
      angle("AMD", "AMD Radeon 680M"),
      angle("AMD", "AMD Radeon 780M Graphics"),
      angle("NVIDIA", "NVIDIA GeForce GTX 1650"),
      angle("NVIDIA", "NVIDIA GeForce RTX 3050 Laptop GPU"),
      angle("NVIDIA", "NVIDIA GeForce RTX 3060"),
      angle("NVIDIA", "NVIDIA GeForce RTX 4060 Ti"),
      angle("NVIDIA", "NVIDIA GeForce RTX 4090"),
    ].map(gpuScore);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
  });

  it("scores phone GPUs on the same scale, in order", () => {
    const gles = (vendor, name) => `ANGLE (${vendor}, ${name}, OpenGL ES 3.2)`;
    const order = [
      gles("ARM", "Mali-G52 MC2"),
      gles("Qualcomm", "Adreno (TM) 619"),
      gles("Qualcomm", "Adreno (TM) 642L"),
      gles("Qualcomm", "Adreno (TM) 650"),
      gles("ARM", "Mali-G710 MC10"),
      gles("Qualcomm", "Adreno (TM) 740"),
      gles("Qualcomm", "Adreno (TM) 750"),
      gles("Qualcomm", "Adreno (TM) 830"),
      gles("Qualcomm", "Adreno (TM) 840"),
    ].map(gpuScore);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
    // An Adreno 840 sits with an Apple M2, an Adreno 642L below an Iris Xe.
    expect(gpuScore(gles("Qualcomm", "Adreno (TM) 840"))).toBeGreaterThan(gpuScore("Apple M2"));
    expect(gpuScore(gles("Qualcomm", "Adreno (TM) 642L"))).toBeLessThan(gpuScore(angle("Intel", "Intel(R) Iris(R) Xe Graphics")));
    // Windows on Arm keeps its own scores.
    expect(gpuScore("Qualcomm(R) Adreno(TM) X1-85 GPU")).toBe(2);
  });

  it("tells laptop parts from desktop parts of the same name", () => {
    expect(gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 4070 Laptop GPU"))).toBeLessThan(
      gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 4070"))
    );
    expect(gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 3050 Ti Laptop GPU"))).toBeLessThan(
      gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 3050"))
    );
    expect(gpuScore(angle("NVIDIA", "NVIDIA GeForce GTX 960M"))).toBeLessThan(
      gpuScore(angle("NVIDIA", "NVIDIA GeForce GTX 960"))
    );
    expect(gpuScore(angle("AMD", "AMD Radeon RX 6800M"))).toBeLessThan(gpuScore(angle("AMD", "AMD Radeon RX 6800")));
  });

  it("does not take a device id or a model number for another model", () => {
    // "(0x00002560)" must not read as an RTX 2560, nor "RTX 4060 Ti" as an RTX 4060.
    expect(gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 3060 Laptop GPU", "0x00002560"))).toBe(8.5);
    expect(gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 4060 Ti"))).toBeGreaterThan(
      gpuScore(angle("NVIDIA", "NVIDIA GeForce RTX 4060"))
    );
    expect(gpuScore(angle("NVIDIA", "NVIDIA RTX A2000 12GB"))).toBeLessThan(
      gpuScore(angle("NVIDIA", "NVIDIA RTX A4000"))
    );
  });

  it("reads Chrome on macOS, Firefox and Safari strings", () => {
    expect(gpuScore("ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)")).toBe(2);
    expect(gpuScore("ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)")).toBe(6);
    expect(gpuScore("ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)")).toBe(15);
    expect(gpuScore("Apple GPU")).toBeGreaterThan(2);
    // Firefox buckets: a modern NVIDIA GPU, any recent Intel GPU, any recent AMD GPU.
    expect(gpuScore("NVIDIA GeForce GTX 980, or similar")).toBe(8);
    expect(gpuScore("Intel(R) HD Graphics, or similar")).toBe(1.3);
    expect(gpuScore("Intel(R) HD Graphics 400, or similar")).toBeLessThan(0.5);
    expect(gpuScore("Radeon R9 200 Series, or similar")).toBe(3);
    expect(gpuScore("ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar")).toBe(8);
    expect(gpuScore("ANGLE (Intel, Intel(R) HD Graphics 620 Direct3D11 vs_5_0 ps_5_0)")).toBeLessThan(0.5);
  });

  it("scores software renderers and integrated Arm GPUs low", () => {
    for (const s of ["Google SwiftShader", "llvmpipe (LLVM 15.0.7, 256 bits)", "Microsoft Basic Render Driver"]) {
      expect(gpuScore(s)).toBeLessThan(0.5);
    }
    expect(gpuScore(angle("Qualcomm", "Qualcomm(R) Adreno(TM) X1-85 GPU"))).toBe(2);
  });

  it("knows the integrated Intel generations apart", () => {
    const xe = gpuScore(angle("Intel", "Intel(R) Iris(R) Xe Graphics"));
    const mtl = gpuScore(angle("Intel", "Intel(R) Arc(TM) Graphics"));
    const lnl = gpuScore(angle("Intel", "Intel(R) Arc(TM) 140V GPU (16GB)"));
    const a770 = gpuScore(angle("Intel", "Intel(R) Arc(TM) A770 Graphics"));
    expect(xe).toBeLessThan(mtl);
    expect(mtl).toBeLessThan(lnl);
    expect(lnl).toBeLessThan(a770);
  });
});

describe("isSoftwareRenderer", () => {
  it("flags CPU rasterisers only", () => {
    for (const s of [
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
      "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "llvmpipe (LLVM 15.0.7, 256 bits)",
    ]) {
      expect(isSoftwareRenderer(s)).toBe(true);
    }
    for (const s of [angle("Intel", "Intel(R) Iris(R) Xe Graphics"), angle("NVIDIA", "NVIDIA GeForce RTX 4060 Ti"), "Apple GPU", "", null]) {
      expect(isSoftwareRenderer(s)).toBe(false);
    }
  });
});
