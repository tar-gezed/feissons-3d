// Rendering profiles. "pc-high" ("desktop") is the reference rendering and keeps every original setting.
// "pc-office" targets integrated / office GPUs; "phone-high", "phone-mid", and "phone-low" ("mobile")
// scale resolution, texture filtering, shadow map size, tree distances, terrain shader complexity, and
// context buildings for mobile GPUs. Force any profile with ?quality=<name>.
export const qualityProfiles = {
  "pc-high": {
    name: "pc-high",
    pixelRatio: 1.65,
    motionScale: [1, 0.7, 1],
    motionFloor: 0.9,
    anisotropy: 16,
    shadowMapSize: 4096,
    detailShadowMapSize: 4096,
    // Camera-centred shadow clipmap (world/lighting.js): near and mid levels of fixed size and
    // resolution (half-side in metres), so a shadow never changes with the camera framing.
    nearShadowHalf: 40,
    midShadowMapSize: 4096,
    midShadowHalf: 160,
    fineShadowMapSize: 2048,
    fineShadowHalf: 12,
    wideShadowMapSize: 2048,
    detailShadowFollow: "continuous",
    // Ground sun-visibility atlas (world/sunBake.js), single channel.
    sunBakeSize: [8192, 4096],
    terrainShaderMode: "full",
    // 3D grass blades around a camera near the ground (foliage/grass.js).
    grassBlades: true,
    treeNear: 370,
    treeFade: [6300, 9300],
    treeFar: 10000,
    coarseTreeFar: true,
    forestRadius: 10000,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: Infinity,
    contextBuildingsShadow: true,
    releaseCpuCopies: false,
    aaMode: "msaa4",
    motionAaMode: "smaa",
    gtaoEnabled: true,
    contactShadowsEnabled: true,
  },
  "pc-office": {
    name: "pc-office",
    pixelRatio: 1.25,
    motionScale: [0.85, 0.55, 1],
    motionFloor: 0.85,
    anisotropy: 4,
    shadowMapSize: 4096,
    detailShadowMapSize: 2048,
    nearShadowHalf: 32,
    midShadowMapSize: 2048,
    midShadowHalf: 128,
    wideShadowMapSize: 2048,
    detailShadowFollow: "continuous",
    // Ground sun-visibility atlas (world/sunBake.js), single channel.
    sunBakeSize: [8192, 4096],
    terrainShaderMode: "fast",
    treeNear: 310,
    treeFade: [5200, 7400],
    treeFar: 8000,
    coarseTreeFar: true,
    forestRadius: 8000,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 5000,
    contextBuildingsShadow: false,
    releaseCpuCopies: false,
    aaMode: "smaa",
    motionAaMode: "fxaa",
    gtaoEnabled: false,
    contactShadowsEnabled: true,
  },
  "phone-high": {
    name: "phone-high",
    pixelRatio: 2.0,
    motionScale: [0.8, 0.5, 0.95],
    motionFloor: 0.75,
    anisotropy: 8,
    shadowMapSize: 2048,
    detailShadowMapSize: 2048,
    nearShadowHalf: 32,
    midShadowMapSize: 2048,
    midShadowHalf: 128,
    wideShadowMapSize: 2048,
    detailShadowFollow: "still",
    // Ground sun-visibility atlas (world/sunBake.js), single channel.
    sunBakeSize: [8192, 4096],
    terrainShaderMode: "fast",
    treeNear: 310,
    treeFade: [5200, 7400],
    treeFar: 8000,
    coarseTreeFar: true,
    forestRadius: 8000,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 4500,
    contextBuildingsShadow: false,
    releaseCpuCopies: true,
    aaMode: "msaa4",
    motionAaMode: "fxaa",
    gtaoEnabled: true,
    contactShadowsEnabled: true,
  },
  "phone-mid": {
    name: "phone-mid",
    pixelRatio: 1.65,
    motionScale: [0.7, 0.45, 0.85],
    motionFloor: 0.75,
    anisotropy: 4,
    shadowMapSize: 2048,
    detailShadowMapSize: 1536,
    nearShadowHalf: 28,
    midShadowMapSize: 2048,
    midShadowHalf: 112,
    wideShadowMapSize: 2048,
    detailShadowFollow: "still",
    // Ground sun-visibility atlas (world/sunBake.js), single channel.
    sunBakeSize: [4096, 4096],
    terrainShaderMode: "fast",
    treeNear: 260,
    treeFade: [4200, 5800],
    treeFar: 6500,
    coarseTreeFar: true,
    forestRadius: 6500,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 3000,
    contextBuildingsShadow: false,
    releaseCpuCopies: true,
    aaMode: "smaa",
    motionAaMode: "fxaa",
    gtaoEnabled: false,
    contactShadowsEnabled: false,
  },
  "phone-low": {
    name: "phone-low",
    pixelRatio: 1.35,
    motionScale: [0.6, 0.4, 0.75],
    motionFloor: 0.75,
    anisotropy: 2,
    shadowMapSize: 2048,
    detailShadowMapSize: 1024,
    nearShadowHalf: 24,
    midShadowMapSize: 1536,
    midShadowHalf: 96,
    wideShadowMapSize: 2048,
    detailShadowFollow: "still",
    // Ground sun-visibility atlas (world/sunBake.js), single channel.
    sunBakeSize: [4096, 4096],
    terrainShaderMode: "fast",
    treeNear: 200,
    treeFade: [3200, 4600],
    treeFar: 5000,
    coarseTreeFar: true,
    forestRadius: 5000,
    contextBuildingsEnabled: false,
    contextBuildingsDistance: 0,
    contextBuildingsShadow: false,
    releaseCpuCopies: true,
    aaMode: "fxaa",
    motionAaMode: "none",
    gtaoEnabled: false,
    contactShadowsEnabled: false,
  },
};

export const QUALITY_LADDERS = {
  desktop: ["pc-high", "pc-office"],
  mobile: ["phone-high", "phone-mid", "phone-low"],
};

const QUALITY_ALIASES = {
  desktop: "pc-high",
  mobile: "phone-low",
};

function isMobileUserAgent(ua, maxTouchPoints = 0) {
  return (
    /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
    (/Macintosh/.test(ua) && maxTouchPoints > 1)
  );
}

export const mobileDevice = (() => {
  if (typeof navigator === "undefined") return false;
  if (navigator.userAgentData?.mobile) return true;
  if (isMobileUserAgent(navigator.userAgent || "", navigator.maxTouchPoints || 0)) return true;
  if (typeof matchMedia === "function" && matchMedia("(pointer: coarse) and (hover: none)").matches) {
    return true;
  }
  return false;
})();

export function parseQualityParam(search = typeof location !== "undefined" ? location.search : "") {
  const raw = new URLSearchParams(search).get("quality");
  const key = raw ? raw.trim().toLowerCase() : "";
  const resolved = QUALITY_ALIASES[key] || key;
  return qualityProfiles[resolved] ?? null;
}

export function readRendererString(gl) {
  if (!gl) return "";
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const unmasked = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
    return String(unmasked || gl.getParameter(gl.RENDERER) || "");
  } catch {
    return "";
  }
}

const DESKTOP_OFFICE_RE =
  /(swiftshader|llvmpipe|softpipe|microsoft basic render|warp|mali|adreno|powervr|geforce\s*(?:mx\s*\d+|gt\s*\d+|[6-9]\d0m)|\bnvs\s*\d+|\bgtx\s*(?:6[0-4]0|7[0-4]0|745|750(?:\s*ti)?|[6-9]\d{2}m)\b|\bquadro\s*(?:k\d{3,4}|[pmt][456]00)\b|\bradeon(?:\(tm\))?\s*(?:r[357]|hd\b|graphics|vega|\d{3}m)|\bradeon\s*rx\s*(?:5[2-6]0|6400)\b|\bintel\b.*(?:uhd|iris|hd\s*graphics|\bgraphics\b))/i;
const DESKTOP_DISCRETE_ARC_RE = /\bintel\b.*\barc\b(?:\(tm\))?\s*[ab]\d{3}/i;
const DESKTOP_HIGH_RE =
  /(\brtx\b|\bgtx\b|\btitan\b|\bquadro\b|\bgeforce\b|\bnvidia\b|\bradeon\s*(?:rx|pro)\b|\bapple\s*gpu\b|\bapple\s*m\d)/i;

export function detectQuality({
  search = typeof location !== "undefined" ? location.search : "",
  ua,
  isMobile,
  renderer,
  deviceMemory,
  hardwareConcurrency,
  dpr = typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1,
} = {}) {
  const explicit = parseQualityParam(search);
  if (explicit) return explicit;

  const uaStr = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent || "" : "");
  const mobile =
    isMobile ??
    (ua !== undefined
      ? isMobileUserAgent(uaStr, typeof navigator !== "undefined" ? navigator.maxTouchPoints || 0 : 0)
      : mobileDevice);

  const gpu = String(renderer ?? "").trim();
  const mem =
    deviceMemory !== undefined
      ? deviceMemory
      : typeof navigator !== "undefined"
        ? navigator.deviceMemory ?? null
        : null;
  const cores =
    hardwareConcurrency ??
    (typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4);

  if (mobile) {
    if (
      /swiftshader|llvmpipe|softpipe|powervr|\bmali-t|\bmali-g(31|52|57|68|71|72|76)\b|\badreno\b[^0-9]*([1-5]\d\d|6[0-4]\d)\b|\bxclipse\s*5\d\d\b/i.test(
        gpu
      ) ||
      (mem !== null && mem <= 4)
    ) {
      return qualityProfiles["phone-low"];
    }
    if (
      /\bimmortalis\b|\bmali-g(715|720|725|925)\b|\badreno\b[^0-9]*(74\d|7[5-9]\d|8\d\d)\b|\bxclipse\s*(940|950)\b/i.test(
        gpu
      )
    ) {
      return qualityProfiles["phone-high"];
    }
    if (
      /\badreno\b[^0-9]*(6[5-9]\d|7[0-3]\d)\b|\bmali-g(77|78|610|710)\b|\bxclipse\s*920\b/i.test(gpu) ||
      (/apple\s*gpu/i.test(gpu) && /iphone|ipad/i.test(uaStr) && (dpr >= 3 || cores >= 6))
    ) {
      return qualityProfiles["phone-mid"];
    }
    return qualityProfiles["phone-low"];
  }

  if (DESKTOP_DISCRETE_ARC_RE.test(gpu)) {
    return qualityProfiles["pc-high"];
  }
  if (DESKTOP_OFFICE_RE.test(gpu)) {
    return qualityProfiles["pc-office"];
  }
  if (DESKTOP_HIGH_RE.test(gpu)) {
    return qualityProfiles["pc-high"];
  }
  // Empty or unrecognized generic desktop GPU strings stay conservative to avoid overloading weak/virtual GPUs.
  return qualityProfiles["pc-office"];
}

const explicitQuality = parseQualityParam();
export const quality = {
  ...(explicitQuality ?? (mobileDevice ? qualityProfiles["phone-low"] : qualityProfiles["pc-high"])),
};

export function isQualityLocked() {
  return Boolean(explicitQuality);
}

// Resolve WebGL-backed auto-detection once on the main WebGL2 context without creating a throwaway
// context at module evaluation time. No-op when ?quality= explicitly selected a valid profile.
export function resolveAutoQuality(gl) {
  if (explicitQuality) return quality;
  const detected = detectQuality({ renderer: readRendererString(gl) });
  Object.assign(quality, detected);
  return quality;
}

const GOVERNOR_BUDGETS = {
  "pc-high": { budgetMs: 26, badStreakNeeded: 18, stillCpuMinMs: 22 },
  "phone-high": { budgetMs: 36, badStreakNeeded: 14, stillCpuMinMs: 28 },
  "phone-mid": { budgetMs: 40, badStreakNeeded: 14, stillCpuMinMs: 32 },
};

export function createQualityGovernor({
  initialProfile = quality.name,
  locked = isQualityLocked(),
  onTierChange = null,
  warmupFrames = 6,
  cooldownFrames = 30,
  emaAlpha = 0.15,
  maxSampleMs = 250,
} = {}) {
  const baseQuality = qualityProfiles[initialProfile]?.name ?? "pc-high";
  let activeQuality = baseQuality;
  const isMobileLadder = QUALITY_LADDERS.mobile.includes(baseQuality);
  const ladder = isMobileLadder ? QUALITY_LADDERS.mobile : QUALITY_LADDERS.desktop;

  let emaMs = 0;
  let badStreak = 0;
  let warmupRemaining = warmupFrames;
  let cooldownRemaining = 0;

  function nextLowerTier() {
    const idx = ladder.indexOf(activeQuality);
    if (idx < 0 || idx + 1 >= ladder.length) return null;
    return ladder[idx + 1];
  }

  function onVisibilityChange(hidden) {
    if (hidden) {
      badStreak = 0;
      warmupRemaining = Math.max(warmupRemaining, 4);
    }
  }

  function recordFrame({ intervalMs = 0, renderCpuMs = 0, isContinuous = false, hidden = false } = {}) {
    if (locked) return null;
    if (hidden) {
      onVisibilityChange(true);
      return null;
    }
    if (warmupRemaining > 0) {
      warmupRemaining--;
      return null;
    }
    if (cooldownRemaining > 0) {
      cooldownRemaining--;
      return null;
    }

    const cfg = GOVERNOR_BUDGETS[activeQuality];
    const nextTier = nextLowerTier();
    if (!cfg || !nextTier) return null;

    let sampleMs = null;
    if (isContinuous && intervalMs > 0 && intervalMs < maxSampleMs) {
      sampleMs = Math.max(intervalMs, renderCpuMs || 0);
    } else if (renderCpuMs >= cfg.stillCpuMinMs && renderCpuMs < maxSampleMs) {
      sampleMs = renderCpuMs;
    }
    if (sampleMs === null) return null;

    emaMs = emaMs > 0 ? emaMs * (1 - emaAlpha) + sampleMs * emaAlpha : sampleMs;
    if (emaMs > cfg.budgetMs) {
      badStreak++;
    } else {
      badStreak = Math.max(0, badStreak - 2);
    }

    if (badStreak >= cfg.badStreakNeeded) {
      activeQuality = nextTier;
      emaMs = 0;
      badStreak = 0;
      cooldownRemaining = cooldownFrames;
      const profile = qualityProfiles[activeQuality];
      onTierChange?.(profile);
      return profile;
    }
    return null;
  }

  function getStatus() {
    return {
      baseQuality,
      activeQuality,
      downgraded: activeQuality !== baseQuality,
      qualityLocked: Boolean(locked),
      emaMs: +emaMs.toFixed(2),
      badStreak,
    };
  }

  return {
    recordFrame,
    onVisibilityChange,
    getStatus,
  };
}

// Texture anisotropy as authored, capped by the profile and the GPU.
export function createAnisotropy(renderer) {
  return (wanted) => Math.min(wanted, quality.anisotropy, renderer.capabilities.getMaxAnisotropy());
}
