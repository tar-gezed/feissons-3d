import { describe, expect, it, vi } from "vitest";
import {
  createQualityGovernor,
  detectQuality,
  parseQualityParam,
  qualityProfiles,
} from "../../src/core/quality.js";

describe("detectQuality", () => {
  it("respects explicit ?quality= profile names and aliases", () => {
    expect(parseQualityParam("?quality=desktop")?.name).toBe("pc-high");
    expect(parseQualityParam("?quality=mobile")?.name).toBe("phone-low");
    expect(parseQualityParam("?quality=pc-office")?.name).toBe("pc-office");
    expect(parseQualityParam("?quality=phone-mid")?.name).toBe("phone-mid");
    expect(detectQuality({ search: "?quality=pc-office", renderer: "NVIDIA GeForce RTX 4060" }).name).toBe("pc-office");
  });

  it("classifies entry-level discrete GPUs and modern iGPUs as pc-office, not pc-high", () => {
    const officeRenderers = [
      "ANGLE (NVIDIA, NVIDIA GeForce MX450 Direct3D11 vs_5_0 ps_5_0)",
      "NVIDIA GeForce MX150",
      "NVIDIA GeForce GT 1030",
      "NVIDIA GeForce GT 730",
      "NVIDIA GeForce GTX 750 Ti",
      "NVIDIA GeForce GTX 960M",
      "NVIDIA Quadro P400",
      "AMD Radeon R5 Graphics",
      "AMD Radeon R7 240",
      "AMD Radeon HD 8570D",
      "AMD Radeon(TM) Graphics",
      "AMD Radeon Graphics",
      "Intel(R) UHD Graphics 630",
      "Intel(R) Iris(R) Xe Graphics",
      "Intel(R) Graphics",
      "Intel(R) Arc(TM) Graphics",
      "Google SwiftShader",
      "",
      "Unknown Virtual Adapter",
    ];
    for (const renderer of officeRenderers) {
      expect(detectQuality({ isMobile: false, renderer, hardwareConcurrency: 8, deviceMemory: 16 }).name).toBe(
        "pc-office"
      );
    }
  });

  it("classifies high-end discrete desktop GPUs and discrete Intel Arc as pc-high", () => {
    const highRenderers = [
      "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Ti Direct3D11 vs_5_0 ps_5_0)",
      "NVIDIA GeForce GTX 1060 6GB",
      "AMD Radeon RX 6700 XT",
      "Intel(R) Arc(TM) A770 Graphics",
      "Apple M2 Pro",
    ];
    for (const renderer of highRenderers) {
      expect(detectQuality({ isMobile: false, renderer, hardwareConcurrency: 8, deviceMemory: 16 }).name).toBe(
        "pc-high"
      );
    }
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
