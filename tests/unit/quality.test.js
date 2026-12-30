import { describe, expect, it, vi } from "vitest";
import {
  applyQualityProfile,
  classifyDesktop,
  createQualityGovernor,
  detectQuality,
  parseQualityOverrides,
  parseQualityParam,
  qualityProfiles,
  QUALITY_LADDERS,
  recordFallback,
  measuredGpuScore,
  rememberedFallback,
  rendererNeedsProbe,
  screenPixels,
} from "../../src/core/quality.js";
import { probeScore, PROBE_REFERENCES } from "../../src/core/gpuProbe.js";

const FHD = 1920 * 1080;
const desktop = (renderer, pixels = FHD) =>
  detectQuality({ search: "", isMobile: false, renderer, hardwareConcurrency: 8, deviceMemory: 16, pixels }).name;
// Tier of the GPU on the ladder (pc-ultra GPUs get the pc-high profile while pc-ultra is a copy of it).
const tierOf = (renderer, pixels = FHD) => classifyDesktop({ renderer, pixels }).tier;

describe("detectQuality", () => {
  it("respects explicit ?quality= profile names and aliases", () => {
    expect(parseQualityParam("?quality=desktop")?.name).toBe("pc-high");
    expect(parseQualityParam("?quality=mobile")?.name).toBe("phone-low");
    for (const name of QUALITY_LADDERS.desktop) expect(parseQualityParam(`?quality=${name}`)?.name).toBe(name);
    expect(parseQualityParam("?quality=phone-mid")?.name).toBe("phone-mid");
    expect(detectQuality({ search: "?quality=pc-office", renderer: "NVIDIA GeForce RTX 4060" }).name).toBe("pc-office");
  });

  it("places desktop GPUs on the five-tier ladder (1920x1080)", () => {
    const expected = {
      "pc-ultra": [
        "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)",
        "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Ti Direct3D11 vs_5_0 ps_5_0)",
        "NVIDIA GeForce RTX 4080 SUPER",
        "AMD Radeon RX 6800 XT",
        "Intel(R) Arc(TM) A770 Graphics",
        "ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)",
      ],
      "pc-high": [
        "NVIDIA GeForce RTX 3060",
        "NVIDIA GeForce GTX 1660 SUPER",
        "NVIDIA GeForce RTX 2060",
        "NVIDIA GeForce RTX 4050 Laptop GPU",
        "AMD Radeon RX 6600",
        "NVIDIA GeForce GTX 1070",
        "Apple M2 Pro",
        "NVIDIA GeForce GTX 980, or similar",
      ],
      "pc-mid": [
        "NVIDIA GeForce GTX 1650",
        "NVIDIA GeForce GTX 1060 6GB",
        "NVIDIA GeForce RTX 3050 Laptop GPU",
        "AMD Radeon 780M Graphics",
        "AMD Radeon 890M",
        "Intel(R) Arc(TM) A380 Graphics",
        "Intel(R) Arc(TM) Graphics",
        "Intel(R) Arc(TM) 140V GPU (16GB)",
        "Apple M4",
        "Apple GPU",
        "Radeon R9 200 Series, or similar",
      ],
      "pc-office": [
        "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x0000A7A1) Direct3D11 vs_5_0 ps_5_0, D3D11)",
        "AMD Radeon 680M",
        "AMD Radeon(TM) Graphics",
        "ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)",
        "NVIDIA GeForce MX450",
        "NVIDIA GeForce MX150",
        "NVIDIA GeForce GT 1030",
        "NVIDIA GeForce GTX 750 Ti",
        "NVIDIA GeForce GTX 960M",
        "NVIDIA Quadro P400",
        "Intel(R) Graphics",
        "Intel(R) HD Graphics, or similar",
        "Qualcomm(R) Adreno(TM) X1-85 GPU",
        "",
        "Unknown Virtual Adapter",
      ],
      "pc-low": [
        "Intel(R) UHD Graphics 620",
        "Intel(R) UHD Graphics 630",
        "Intel(R) UHD Graphics 770",
        "Intel(R) HD Graphics 520",
        "AMD Radeon R5 Graphics",
        "AMD Radeon R7 240",
        "AMD Radeon HD 8570D",
        "NVIDIA GeForce GT 730",
        "Google SwiftShader",
        "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
        "llvmpipe (LLVM 15.0.7, 256 bits)",
        "Microsoft Basic Render Driver",
      ],
    };
    for (const [tier, renderers] of Object.entries(expected)) {
      for (const renderer of renderers) expect([renderer, tierOf(renderer)]).toEqual([renderer, tier]);
    }
  });

  it("gives each GPU class its own profile, pc-ultra included", () => {
    const rtx = "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Ti (0x00002805) Direct3D11 vs_5_0 ps_5_0, D3D11)";
    expect(tierOf(rtx)).toBe("pc-ultra");
    expect(desktop(rtx)).toBe("pc-ultra");
    expect(classifyDesktop({ renderer: "NVIDIA GeForce RTX 3060" })).toMatchObject({ tier: "pc-high", profile: "pc-high" });
  });

  it("lowers the tier on screens with many more pixels, raises it on small ones", () => {
    const xe = "Intel(R) Iris(R) Xe Graphics";
    // 4K at 150 % renders up to 1.65x: far too many pixels for an Iris Xe.
    expect(desktop(xe, screenPixels({ width: 2560, height: 1440, dpr: 1.5 }))).toBe("pc-low");
    // A 1920x1080 laptop at 125 % (1536x864 CSS pixels) is the reference.
    expect(desktop(xe, screenPixels({ width: 1536, height: 864, dpr: 1.25 }))).toBe("pc-office");
    const rtx = "NVIDIA GeForce RTX 4060 Ti";
    expect(desktop(rtx, screenPixels({ width: 2560, height: 1440, dpr: 1 }))).toBe("pc-high");
    // Apple M1 / M2 on their MacBook Air Retina screens (1470x956 CSS pixels at 2x).
    const air = screenPixels({ width: 1470, height: 956, dpr: 2 });
    expect(desktop("ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)", air)).toBe("pc-office");
    expect(desktop("ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)", air)).toBe("pc-office");
    // A GTX 1650 on a 1366x768 screen can afford pc-high's settings.
    expect(desktop("NVIDIA GeForce GTX 1650 SUPER", screenPixels({ width: 1366, height: 768, dpr: 1 }))).toBe("pc-high");
    // The pixel factor is bounded: a tiny window never promotes software rendering.
    expect(classifyDesktop({ renderer: "Google SwiftShader", pixels: 320 * 240 }).profile).toBe("pc-low");
    expect(classifyDesktop({ renderer: "Intel(R) Iris(R) Xe Graphics", pixels: 1e9 }).pixelFactor).toBe(2.2);
  });

  it("explains its choice", () => {
    expect(classifyDesktop({ renderer: "Intel(R) Iris(R) Xe Graphics", pixels: FHD })).toEqual({
      profile: "pc-office",
      tier: "pc-office",
      score: 1.3,
      pixelFactor: 1,
      effectiveScore: 1.3,
    });
    expect(classifyDesktop({ renderer: "", pixels: FHD })).toMatchObject({ profile: "pc-office", score: null });
  });

  it("classifies mobile GPUs accurately across phone-low, phone-mid, and phone-high", () => {
    expect(detectQuality({ isMobile: true, renderer: "Adreno (TM) 642L", deviceMemory: 8 }).name).toBe("phone-low");
    expect(detectQuality({ isMobile: true, renderer: "Mali-G57 MC2", deviceMemory: 6 }).name).toBe("phone-low");
    expect(detectQuality({ isMobile: true, renderer: "Mali-G68 MP4", deviceMemory: 8 }).name).toBe("phone-low");
    expect(detectQuality({ isMobile: true, renderer: "Xclipse 530", deviceMemory: 8 }).name).toBe("phone-low");
    expect(detectQuality({ isMobile: true, renderer: "Adreno (TM) 740", deviceMemory: 4 }).name).toBe("phone-low");

    expect(detectQuality({ isMobile: true, renderer: "Adreno (TM) 710", deviceMemory: 8 }).name).toBe("phone-mid");
    expect(detectQuality({ isMobile: true, renderer: "Mali-G78 MP14", deviceMemory: 8 }).name).toBe("phone-mid");

    expect(detectQuality({ isMobile: true, renderer: "Adreno (TM) 750", deviceMemory: 12 }).name).toBe("phone-high");
    expect(detectQuality({ isMobile: true, renderer: "Immortalis-G720 MC12", deviceMemory: 12 }).name).toBe(
      "phone-high"
    );
  });
});

describe("phone-ultra and masked GPUs", () => {
  const phone = (renderer, deviceMemory = 8, measuredScore = null, ua = "Mozilla/5.0 (Linux; Android 10; K)") =>
    detectQuality({ search: "", isMobile: true, renderer, deviceMemory, measuredScore, ua }).name;

  it("gives the flagship GPUs phone-ultra, from 8 GB", () => {
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 840, OpenGL ES 3.2)")).toBe("phone-ultra");
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 830, OpenGL ES 3.2)")).toBe("phone-ultra");
    expect(phone("ANGLE (ARM, Immortalis-G925 MC12, OpenGL ES 3.2)")).toBe("phone-ultra");
    expect(phone("ANGLE (ARM, Mali-G1-Ultra MC12, OpenGL ES 3.2)")).toBe("phone-ultra");
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 840, OpenGL ES 3.2)", null)).toBe("phone-ultra");
    // Below 8 GB the flagships stay at phone-high, below 6 GB (reported as 4) at phone-low.
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 840, OpenGL ES 3.2)", 6)).toBe("phone-high");
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 840, OpenGL ES 3.2)", 4)).toBe("phone-low");
    // The previous flagships keep phone-high.
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 750, OpenGL ES 3.2)")).toBe("phone-high");
    expect(phone("ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)")).toBe("phone-high");
    expect(phone("ANGLE (ARM, Immortalis-G720 MC12, OpenGL ES 3.2)")).toBe("phone-high");
    expect(phone("ANGLE (Samsung Electronics Co., Ltd., Xclipse 940, OpenGL ES 3.2)")).toBe("phone-high");
  });

  it("places GPUs no family pattern names by their score", () => {
    expect(phone("ANGLE (ARM, Mali-G1-Premium MC10, OpenGL ES 3.2)")).toBe("phone-high");
    expect(phone("ANGLE (ARM, Mali-G1-Pro MC6, OpenGL ES 3.2)")).toBe("phone-mid");
    expect(phone("ANGLE (Imagination Technologies, PowerVR D-Series DXT-48-1536, OpenGL ES 3.2)")).toBe("phone-high");
    expect(phone("ANGLE (Imagination Technologies, PowerVR Rogue GE8320, OpenGL ES 3.2)")).toBe("phone-low");
  });

  it("measures the GPUs the browser does not name", () => {
    expect(rendererNeedsProbe("Brave", true)).toBe(true);
    expect(rendererNeedsProbe("", true)).toBe(true);
    expect(rendererNeedsProbe("Apple GPU", true)).toBe(true);
    expect(rendererNeedsProbe("Apple GPU", false)).toBe(false);
    expect(rendererNeedsProbe("ANGLE (Qualcomm, Adreno (TM) 642L, OpenGL ES 3.2)", true)).toBe(false);
    expect(rendererNeedsProbe("Google SwiftShader", true)).toBe(false);
    // A masked GPU is placed by its measured score, and without one as before (phone-low, iPhone mid).
    expect(phone("Brave", 8, 3)).toBe("phone-ultra");
    expect(phone("Brave", 8, 1.5)).toBe("phone-high");
    expect(phone("Brave", 8, 0.5)).toBe("phone-mid");
    expect(phone("Brave", 8, 0.2)).toBe("phone-low");
    expect(phone("Brave", 4, 3)).toBe("phone-low");
    expect(phone("Brave")).toBe("phone-low");
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";
    expect(detectQuality({ isMobile: true, renderer: "Apple GPU", deviceMemory: null, ua: iphone, dpr: 3 }).name).toBe("phone-mid");
    expect(phone("Apple GPU", null, 2.6, iphone)).toBe("phone-ultra");
    // On a computer a masked GPU gets its measured score instead of the unknown-GPU default.
    expect(classifyDesktop({ renderer: "Brave", pixels: FHD, measuredScore: 1.2 })).toMatchObject({ profile: "pc-office", score: 1.2 });
    expect(classifyDesktop({ renderer: "Brave", pixels: FHD, measuredScore: 13 })).toMatchObject({ profile: "pc-ultra", tier: "pc-ultra" });
  });

  it("turns a probe result into a score on the gpuTier scale", () => {
    expect(probeScore(null)).toBeNull();
    expect(probeScore({ geometry: 0, fill: 10 })).toBeNull();
    // Each reference maps back to its own score; faster probes score higher.
    for (const [throughput, score] of PROBE_REFERENCES) {
      expect(probeScore({ geometry: throughput, fill: throughput })).toBeCloseTo(score, 1);
    }
    const scores = [10, 100, 1000, 10000, 100000].map((t) => probeScore({ geometry: t, fill: t }));
    for (let i = 1; i < scores.length; i++) expect(scores[i]).toBeGreaterThan(scores[i - 1]);
  });

  it("measures on the first three visits, keeps the best, then reuses it for 30 days", () => {
    const store = new Map();
    const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    const [throughput] = PROBE_REFERENCES[PROBE_REFERENCES.length - 1];
    // A GPU that warms up from one visit to the next: 50 %, 100 %, then 80 % of the reference.
    const rates = [0.5, 1, 0.8, 0.9].map((f) => throughput * f);
    let runs = 0;
    const measure = () => ({ geometry: rates[runs], fill: rates[runs++], ms: 800 });
    const visit = (now) => measuredGpuScore({ renderer: "Brave", gl: {}, storage, now, measure });
    const first = visit(1000);
    expect(first).toMatchObject({ cached: false, samples: 1 });
    const second = visit(2000);
    expect(second).toMatchObject({ cached: false, samples: 2 });
    expect(second.score).toBeGreaterThan(first.score);
    const third = visit(3000);
    expect(third).toMatchObject({ cached: false, samples: 3, score: second.score });
    expect(visit(4000)).toMatchObject({ cached: true, samples: 3, score: second.score });
    // The kept rates are scored with the current calibration, not the score stored with them.
    store.set("feissons-gpu-probe", JSON.stringify({ ...JSON.parse(store.get("feissons-gpu-probe")), score: 99 }));
    expect(visit(4500).score).toBe(second.score);
    expect(runs).toBe(3);
    // After 30 days the samples start again.
    expect(visit(1000 + 31 * 24 * 3600 * 1000)).toMatchObject({ cached: false, samples: 1 });
    // A failed probe gives no score and caches nothing; no storage still measures.
    expect(measuredGpuScore({ renderer: "Other", gl: {}, storage: new Map(), measure: () => null })).toBeNull();
    expect(measuredGpuScore({ renderer: "Brave", gl: {}, storage: null, now: 1000, measure: () => ({ geometry: throughput, fill: throughput }) })).toMatchObject({ cached: false, samples: 1 });
  });

  it("ignores the memory Brave reports", () => {
    // Brave randomises navigator.deviceMemory: a masked "Brave" renderer reading 4 GB is not held to phone-low.
    expect(detectQuality({ search: "", isMobile: true, renderer: "Brave", measuredScore: 3 }).name).toBe("phone-ultra");
  });
});


describe("quality profiles", () => {
  it("keeps pc-high as the reference; pc-ultra only adds geometry to it", () => {
    const { name: _u, bakedTrees: trees, grassBlades: grass, flowers, ...ultra } = qualityProfiles["pc-ultra"];
    const high = qualityProfiles["pc-high"];
    const { name: _h, bakedTrees: highTrees, grassBlades: highGrass, flowers: highFlowers, ...rest } = high;
    expect(ultra).toEqual(rest);
    expect(trees.near).toBeGreaterThan(highTrees.near);
    expect(trees.mid).toBeGreaterThan(highTrees.mid);
    expect(trees.forestStep).toBeLessThan(highTrees.forestStep);
    expect(grass.density).toBeGreaterThan(highGrass.density);
    expect(flowers.near).toBeGreaterThan(highFlowers.near);
    expect(flowers.mid).toBeGreaterThan(highFlowers.mid);
    expect(high).toMatchObject({
      pixelRatio: 1.65,
      shadowMapSize: 4096,
      detailShadowMapSize: 4096,
      midShadowMapSize: 4096,
      fineShadowMapSize: 2048,
      detailShadowFollow: "continuous",
      groundLayers: true,
      contextBuildingsDistance: Infinity,
      aaMode: "taa",
      motionAaMode: "taa",
      gtaoEnabled: true,
    });
  });

  it("keeps the desktop-only options off the phones and the light computers", () => {
    for (const name of [...QUALITY_LADDERS.mobile, "pc-office", "pc-low"]) {
      const profile = qualityProfiles[name];
      // The same trees everywhere, from images of half the size there.
      expect([name, profile.bakedTrees.half, profile.groundLayers]).toEqual([name, true, undefined]);
      // The same flowers too, without the file of the curved petals.
      expect([name, profile.flowers.half, profile.flowers.near]).toEqual([name, true, 0]);
    }
    // phone-ultra has a budget of its own: changes to pc-high must not reach it.
    expect(qualityProfiles["phone-ultra"]).toMatchObject({
      pixelRatio: 1.65,
      detailShadowMapSize: 4096,
      terrainShaderMode: "full",
      grassBlades: { radius: 65, density: 640, full: 4.2, height: 0.28, broad: 1.5, fall: 1.3 },
      treeFar: 10000,
      aaMode: "taa",
      motionAaMode: "taa",
      gtaoEnabled: true,
      releaseCpuCopies: true,
    });
  });

  // Without it, balusters and roof edges break into dots and dashes while the camera moves.
  it("keeps the temporal anti-aliasing on every profile, at rest and in motion", () => {
    for (const [name, profile] of Object.entries(qualityProfiles)) expect([name, profile.aaMode, profile.motionAaMode]).toEqual([name, "taa", "taa"]);
  });

  it("hands the trees over from one model to the next in order", () => {
    for (const [name, { bakedTrees: { near, mid, light = mid } }] of Object.entries(qualityProfiles)) expect([name, near < light, light <= mid]).toEqual([name, true, true]);
  });

  it("lightens monotonically down the desktop ladder", () => {
    const ladder = QUALITY_LADDERS.desktop.map((name) => qualityProfiles[name]);
    for (let i = 1; i < ladder.length; i++) {
      const [hi, lo] = [ladder[i - 1], ladder[i]];
      expect(lo.pixelRatio).toBeLessThanOrEqual(hi.pixelRatio);
      expect(lo.motionScale[0]).toBeLessThanOrEqual(hi.motionScale[0]);
      expect(lo.treeFar).toBeLessThanOrEqual(hi.treeFar);
      expect(lo.bakedTrees.near).toBeLessThanOrEqual(hi.bakedTrees.near);
      expect(lo.bakedTrees.mid).toBeLessThanOrEqual(hi.bakedTrees.mid);
      expect(lo.flowers.near).toBeLessThanOrEqual(hi.flowers.near);
      expect(lo.flowers.mid).toBeLessThanOrEqual(hi.flowers.mid);
      expect(lo.bakedTrees.forestStep).toBeGreaterThanOrEqual(hi.bakedTrees.forestStep);
      expect(lo.contextBuildingsDistance).toBeLessThanOrEqual(hi.contextBuildingsDistance);
      expect(lo.detailShadowMapSize).toBeLessThanOrEqual(hi.detailShadowMapSize);
      expect(lo.anisotropy).toBeLessThanOrEqual(hi.anisotropy);
    }
  });

  it("applies a profile exactly, without fields left over from the previous one", () => {
    const target = { ...qualityProfiles["pc-high"] };
    applyQualityProfile(qualityProfiles["pc-office"], target);
    expect(target).toEqual(qualityProfiles["pc-office"]);
    expect(target.grassBlades).toBeUndefined();
    expect(target.fineShadowMapSize).toBeUndefined();
  });

  it("reads ?qset= overrides of known fields only", () => {
    expect(parseQualityOverrides('?qset={"treeFar":2000,"bogus":1,"name":"x"}')).toEqual({
      treeFar: 2000,
    });
    expect(parseQualityOverrides("?qset=not-json")).toEqual({});
  });
});

describe("createQualityGovernor", () => {
  it("skips warmup and hidden frames and rejects single-frame spikes", () => {
    const onTierChange = vi.fn();
    const gov = createQualityGovernor({
      initialProfile: "pc-high",
      locked: false,
      onTierChange,
      warmupFrames: 4,
    });

    for (let i = 0; i < 4; i++) {
      expect(gov.recordFrame({ intervalMs: 60, renderCpuMs: 45, isContinuous: true })).toBeNull();
    }
    expect(gov.recordFrame({ intervalMs: 80, renderCpuMs: 60, isContinuous: true, hidden: true })).toBeNull();
    expect(gov.getStatus().badStreak).toBe(0);

    // After hidden reset, warmup is re-applied; then one spike shouldn't downgrade.
    for (let i = 0; i < 4; i++) {
      gov.recordFrame({ intervalMs: 16, renderCpuMs: 6, isContinuous: true });
    }
    expect(gov.recordFrame({ intervalMs: 120, renderCpuMs: 80, isContinuous: true })).toBeNull();
    for (let i = 0; i < 10; i++) {
      gov.recordFrame({ intervalMs: 16, renderCpuMs: 6, isContinuous: true });
    }
    expect(onTierChange).not.toHaveBeenCalled();
    expect(gov.getStatus().activeQuality).toBe("pc-high");
  });

  it("steps down monotonically on sustained budget overruns and ignores idle click gaps", () => {
    const onTierChange = vi.fn();
    const gov = createQualityGovernor({
      initialProfile: "phone-high",
      locked: false,
      onTierChange,
      warmupFrames: 2,
      cooldownFrames: 10,
    });

    // Warmup
    gov.recordFrame({ intervalMs: 16, renderCpuMs: 5, isContinuous: true });
    gov.recordFrame({ intervalMs: 16, renderCpuMs: 5, isContinuous: true });

    // Non-continuous low-CPU idle frames must NOT trigger downgrade even if intervalMs is huge
    for (let i = 0; i < 30; i++) {
      expect(gov.recordFrame({ intervalMs: 5000, renderCpuMs: 10, isContinuous: false })).toBeNull();
    }
    expect(gov.getStatus().activeQuality).toBe("phone-high");

    // Sustained slow continuous frames -> phone-high -> phone-mid
    let stepped = null;
    for (let i = 0; i < 35; i++) {
      stepped = gov.recordFrame({ intervalMs: 50, renderCpuMs: 42, isContinuous: true }) ?? stepped;
    }
    expect(stepped?.name).toBe("phone-mid");
    expect(gov.getStatus()).toMatchObject({
      baseQuality: "phone-high",
      activeQuality: "phone-mid",
      downgraded: true,
      qualityLocked: false,
    });

    // Sustained slow heavy still frames -> phone-mid -> phone-low
    for (let i = 0; i < 45; i++) {
      gov.recordFrame({ intervalMs: 0, renderCpuMs: 55, isContinuous: false });
    }
    expect(gov.getStatus().activeQuality).toBe("phone-low");
    expect(onTierChange).toHaveBeenCalledTimes(2);
    expect(onTierChange).toHaveBeenNthCalledWith(1, qualityProfiles["phone-mid"]);
    expect(onTierChange).toHaveBeenNthCalledWith(2, qualityProfiles["phone-low"]);
  });

  it("walks the whole desktop ladder", () => {
    const onTierChange = vi.fn();
    const gov = createQualityGovernor({ initialProfile: "pc-ultra", locked: false, onTierChange, warmupFrames: 0, cooldownFrames: 5 });
    for (let i = 0; i < 400; i++) gov.recordFrame({ intervalMs: 80, renderCpuMs: 20, isContinuous: true });
    expect(onTierChange.mock.calls.map(([p]) => p.name)).toEqual(["pc-high", "pc-mid", "pc-office", "pc-low"]);
    expect(gov.getStatus().activeQuality).toBe("pc-low");
  });

  it("climbs back once the GPU is free again, and waits longer after a climb that failed", () => {
    const onTierChange = vi.fn();
    const gov = createQualityGovernor({ initialProfile: "pc-high", locked: false, onTierChange, warmupFrames: 0, cooldownFrames: 5 });
    const run = (intervalMs, seconds) => {
      for (let t = 0; t < seconds * 1000; t += intervalMs) gov.recordFrame({ intervalMs, renderCpuMs: 5, isContinuous: true });
      return gov.getStatus().activeQuality;
    };
    expect(run(60, 1)).toBe("pc-high"); // a short hitch
    expect(run(16.7, 2)).toBe("pc-high");
    expect(run(60, 3)).toBe("pc-mid");
    expect(run(16.7, 5)).toBe("pc-mid");
    expect(run(16.7, 5)).toBe("pc-high");
    expect(run(60, 3)).toBe("pc-mid");
    expect(run(16.7, 11)).toBe("pc-mid");
    expect(run(16.7, 8)).toBe("pc-high");
    expect(run(25, 60)).toBe("pc-high"); // never above the profile of the page
  });

  it("keeps a tier whose frames fit its budget", () => {
    const onTierChange = vi.fn();
    // 31 ms frames: over pc-mid's 30 ms budget, within pc-office's 36 ms.
    const gov = createQualityGovernor({ initialProfile: "pc-mid", locked: false, onTierChange, warmupFrames: 0, cooldownFrames: 5 });
    for (let i = 0; i < 300; i++) gov.recordFrame({ intervalMs: 31, renderCpuMs: 10, isContinuous: true });
    expect(onTierChange.mock.calls.map(([p]) => p.name)).toEqual(["pc-office"]);
  });

  it("steps phones down below about 29 fps", () => {
    const run = (intervalMs) => {
      const onTierChange = vi.fn();
      const gov = createQualityGovernor({ initialProfile: "phone-mid", locked: false, onTierChange, warmupFrames: 0, cooldownFrames: 5 });
      for (let i = 0; i < 300; i++) gov.recordFrame({ intervalMs, renderCpuMs: 9, isContinuous: true });
      return onTierChange.mock.calls.map(([p]) => p.name);
    };
    // 30 fps holds phone-mid; 34 ms frames (29.4 fps) do not, nor do 30 fps frames mixed with a 20 fps one in five.
    expect(run(33.3)).toEqual([]);
    expect(run(34)).toEqual([]);
    expect(run(36)).toEqual(["phone-low"]);
    const onTierChange = vi.fn();
    const gov = createQualityGovernor({ initialProfile: "phone-high", locked: false, onTierChange, warmupFrames: 0, cooldownFrames: 5 });
    for (let i = 0; i < 300; i++) gov.recordFrame({ intervalMs: i % 5 ? 33.3 : 50, renderCpuMs: 9, isContinuous: true });
    expect(onTierChange.mock.calls.map(([p]) => p.name)[0]).toBe("phone-mid");
  });

  it("never downgrades when locked by ?quality=", () => {
    const onTierChange = vi.fn();
    const gov = createQualityGovernor({
      initialProfile: "pc-high",
      locked: true,
      onTierChange,
      warmupFrames: 0,
    });
    for (let i = 0; i < 50; i++) {
      expect(gov.recordFrame({ intervalMs: 100, renderCpuMs: 90, isContinuous: true })).toBeNull();
    }
    expect(onTierChange).not.toHaveBeenCalled();
    expect(gov.getStatus()).toMatchObject({
      baseQuality: "pc-high",
      activeQuality: "pc-high",
      downgraded: false,
      qualityLocked: true,
    });
  });
});

describe("remembered fallbacks", () => {
  const memoryStorage = () => {
    const data = new Map();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
  };
  const gpu = "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)";
  const DAY = 24 * 3600 * 1000;

  it("needs two separate visits that stepped down before starting lower", () => {
    const storage = memoryStorage();
    recordFallback({ renderer: gpu, tier: "pc-office", storage, now: 0, session: "a" });
    // A further step in the same visit is not a confirmation.
    recordFallback({ renderer: gpu, tier: "pc-low", storage, now: 1000, session: "a" });
    expect(rememberedFallback({ renderer: gpu, storage, now: 2000 })).toBeNull();
    // Another visit stepped down to pc-office only: confirmed down to pc-office, not pc-low.
    recordFallback({ renderer: gpu, tier: "pc-office", storage, now: DAY, session: "b" });
    expect(rememberedFallback({ renderer: gpu, storage, now: DAY + 1 })).toBe("pc-office");
  });

  it("forgets after two days or on another GPU", () => {
    const storage = memoryStorage();
    recordFallback({ renderer: gpu, tier: "pc-mid", storage, now: 0, session: "a" });
    recordFallback({ renderer: gpu, tier: "pc-mid", storage, now: DAY, session: "b" });
    expect(rememberedFallback({ renderer: gpu, storage, now: 2 * DAY })).toBe("pc-mid");
    expect(rememberedFallback({ renderer: "NVIDIA GeForce RTX 3060", storage, now: 2 * DAY })).toBeNull();
    expect(rememberedFallback({ renderer: gpu, storage, now: 3 * DAY + 1 })).toBeNull();
  });

  it("survives a missing or broken storage", () => {
    expect(recordFallback({ renderer: gpu, tier: "pc-mid", storage: null })).toBeNull();
    const broken = { getItem: () => "{oops", setItem: () => { throw new Error("quota"); } };
    expect(rememberedFallback({ renderer: gpu, storage: broken })).toBeNull();
    expect(recordFallback({ renderer: gpu, tier: "pc-mid", storage: broken })).toBeNull();
  });
});
