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
    shadowMapSize: 2048,
    terrainShaderMode: "full",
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
    shadowMapSize: 1024,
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
    shadowMapSize: 1536,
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
    shadowMapSize: 1024,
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
    shadowMapSize: 1024,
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
    if (/swiftshader|llvmpipe|softpipe|powervr/i.test(gpu) || (mem !== null && mem <= 4)) {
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

  if (
    /(swiftshader|llvmpipe|softpipe|microsoft basic render|warp|intel.*(uhd|iris|hd graphics)|radeon\(tm\) graphics|vega\b)/i.test(
      gpu
    ) &&
    !/\barc\b/i.test(gpu)
  ) {
    return qualityProfiles["pc-office"];
  }
  if (/nvidia|geforce|rtx|gtx|quadro|titan|radeon\s*(rx|pro)|apple gpu|\barc\b/i.test(gpu)) {
    return qualityProfiles["pc-high"];
  }
  if (!gpu) {
    return cores <= 4 || (mem !== null && mem <= 4)
      ? qualityProfiles["pc-office"]
      : qualityProfiles["pc-high"];
  }
  return qualityProfiles["pc-high"];
}

const explicitQuality = parseQualityParam();
export const quality = {
  ...(explicitQuality ?? (mobileDevice ? qualityProfiles["phone-low"] : qualityProfiles["pc-high"])),
};

// Resolve WebGL-backed auto-detection once on the main WebGL2 context without creating a throwaway
// context at module evaluation time. No-op when ?quality= explicitly selected a valid profile.
export function resolveAutoQuality(gl) {
  if (explicitQuality) return quality;
  const detected = detectQuality({ renderer: readRendererString(gl) });
  Object.assign(quality, detected);
  return quality;
}

// Texture anisotropy as authored, capped by the profile and the GPU.
export function createAnisotropy(renderer) {
  return (wanted) => Math.min(wanted, quality.anisotropy, renderer.capabilities.getMaxAnisotropy());
}
