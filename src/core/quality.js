import { gpuScore } from "./gpuTier.js";
import { probeGpu, probeScore } from "./gpuProbe.js";

// Rendering profiles. Desktops: "pc-high" ("desktop") is the reference rendering and keeps every
// original setting; "pc-ultra" is identical for now and reserved for the costlier additions to come
// (lightmaps, planar reflections); "pc-mid", "pc-office" and "pc-low" lighten it step by step for
// entry-level discrete GPUs, integrated GPUs and very weak or software renderers. Phones:
// "phone-high", "phone-mid" and "phone-low" ("mobile"). Force any profile with ?quality=<name>.
//
// Where a frame's GPU time goes (tools/perf/profile_bench.py, docs/maintenance.md#quality-profiles--
// adaptive-governor): the close trees and the buildings, then the shadow clipmap re-rendered while
// the camera moves, then the pixels. The lighter profiles trade, cheapest visual loss first:
//   bakedTrees         distance of the tree models, impostors beyond; `half`: images of half the size;
//   leafTufts          leaves of the hedges: tufts per square metre, half size in metres; `plain`: images of half the
//                      size and no relief;
//   detailShadowFollow "still": the clipmap levels wait for the camera to stop (no shadow-map
//                      render during motion) and the cascades take one hardware 2x2 PCF fetch;
//   motionScale / motionFloor: resolution of the frames drawn while the camera moves.
const PC_HIGH = {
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
  skyDetail: "high",
  // 3D grass blades around a camera near the ground (foliage/grass.js).
  grassBlades: { radius: 90, density: 2400, full: 3, height: 0.3, fall: 1.3 },
  // Fallen leaves around the cupule stone (foliage/leafLitter.js).
  leafLitter: 110000,
  // Broken stone above the boulder wall of the south road (world/scree.js).
  scree: 62000,
  // Tiling ground and wall layers, carved mountain relief (scripts/bake_relief.py).
  groundLayers: true,
  // Path-traced trees (foliage/bakedTrees.js): full mesh up to `near` metres, light mesh up to `light`, the lightest one
  // up to `mid` (no `light`: the light mesh all the way), impostors beyond; `forestStep`: spacing of the forest around
  // the surveyed area; `half`: images of half the size (tools/foliage/half_sheets.py). `near: 0`: the light mesh up to
  // the camera.
  bakedTrees: { near: 55, light: 125, mid: 190, forestStep: 12.5 },
  leafTufts: { density: 190, size: 0.085 },
  // Flowers (foliage/flowers.js): every petal curved up to `near` metres, flat up to `mid`, flower heads beyond;
  // `half`: images of half the size.
  flowers: { near: 5, mid: 18 },
  treeFade: [6300, 9300],
  treeFar: 10000,
  forestRadius: 10000,
  contextBuildingsEnabled: true,
  contextBuildingsDistance: Infinity,
  contextBuildingsShadow: true,
  releaseCpuCopies: false,
  aaMode: "taa",
  motionAaMode: "taa",
  gtaoEnabled: true,
  contactShadowsEnabled: true,
};

export const qualityProfiles = {
  // RTX 4060 Ti class and up: full tree models further, a denser forest, more grass. 76 m and not 90: same picture, and
  // every frame of a walk through the village stays under 12 ms at 1440p.
  "pc-ultra": {
    ...PC_HIGH,
    name: "pc-ultra",
    grassBlades: { radius: 130, density: 3000, full: 3.6, height: 0.32, fall: 1.3 },
    bakedTrees: { near: 76, light: 170, mid: 280, forestStep: 11.5 },
    leafTufts: { density: 190, size: 0.085 },
    flowers: { near: 8, mid: 30 },
  },
  "pc-high": PC_HIGH,
  // GTX 1650 / RTX 3050 Laptop / Radeon 780M class: pc-high without GTAO and the fine clipmap level,
  // with 2048 clipmap levels, fewer grass blades and the full tree models closer to the camera.
  "pc-mid": {
    name: "pc-mid",
    pixelRatio: 1.5,
    motionScale: [0.9, 0.65, 1],
    motionFloor: 0.85,
    anisotropy: 16,
    shadowMapSize: 4096,
    detailShadowMapSize: 2048,
    nearShadowHalf: 32,
    midShadowMapSize: 2048,
    midShadowHalf: 128,
    wideShadowMapSize: 2048,
    detailShadowFollow: "continuous",
    sunBakeSize: [8192, 4096],
    terrainShaderMode: "full",
    skyDetail: "high",
    grassBlades: { radius: 70, density: 1300, full: 2.8, height: 0.28, broad: 1.2, fall: 1.3 },
    leafLitter: 60000,
    scree: 23000,
    bakedTrees: { near: 35, light: 85, mid: 130, forestStep: 14 },
    leafTufts: { density: 190, size: 0.085 },
    flowers: { near: 3.5, mid: 14 },
    groundLayers: true,
    treeFade: [6000, 8800],
    treeFar: 9500,
    forestRadius: 9500,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 8000,
    contextBuildingsShadow: false,
    releaseCpuCopies: false,
    aaMode: "taa",
    motionAaMode: "taa",
    gtaoEnabled: false,
    contactShadowsEnabled: true,
  },
  // Integrated GPUs (Iris Xe, Radeon 680M, Apple M1/M2): native resolution when still, lower while
  // moving; clipmap shadows refreshed when the camera stops.
  "pc-office": {
    name: "pc-office",
    pixelRatio: 1.25,
    motionScale: [0.75, 0.55, 0.95],
    motionFloor: 0.7,
    anisotropy: 8,
    shadowMapSize: 4096,
    detailShadowMapSize: 2048,
    nearShadowHalf: 32,
    midShadowMapSize: 2048,
    midShadowHalf: 128,
    wideShadowMapSize: 2048,
    detailShadowFollow: "still",
    sunBakeSize: [8192, 4096],
    terrainShaderMode: "fast",
    skyDetail: "low",
    bakedTrees: { near: 0, mid: 90, forestStep: 16, half: true },
    leafTufts: { density: 78, size: 0.12, plain: true },
    flowers: { near: 0, mid: 12, half: true },
    treeFade: [5000, 7000],
    treeFar: 7500,
    forestRadius: 7500,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 4000,
    contextBuildingsShadow: false,
    releaseCpuCopies: false,
    aaMode: "taa",
    motionAaMode: "taa",
    gtaoEnabled: false,
    contactShadowsEnabled: false,
  },
  // UHD / HD Graphics, software rendering (SwiftShader, llvmpipe, WARP): close to phone-mid.
  "pc-low": {
    name: "pc-low",
    pixelRatio: 1.0,
    motionScale: [0.7, 0.5, 0.85],
    motionFloor: 0.6,
    anisotropy: 4,
    shadowMapSize: 2048,
    detailShadowMapSize: 1536,
    nearShadowHalf: 28,
    midShadowMapSize: 2048,
    midShadowHalf: 112,
    wideShadowMapSize: 2048,
    detailShadowFollow: "still",
    sunBakeSize: [4096, 4096],
    terrainShaderMode: "fast",
    skyDetail: "low",
    bakedTrees: { near: 0, mid: 60, forestStep: 18, half: true },
    leafTufts: { density: 78, size: 0.12, plain: true },
    flowers: { near: 0, mid: 8, half: true },
    treeFade: [4000, 5600],
    treeFar: 6000,
    forestRadius: 6000,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 2500,
    contextBuildingsShadow: false,
    releaseCpuCopies: false,
    aaMode: "taa",
    motionAaMode: "taa",
    gtaoEnabled: false,
    contactShadowsEnabled: false,
  },
  // Flagship phones (Snapdragon 8 Elite, Dimensity 9400 and up): close to the desktop rendering, on a
  // budget of its own. No ground layers (texture memory); the CPU copies of the geometry are
  // dropped once uploaded (a lost context then reloads).
  "phone-ultra": {
    name: "phone-ultra",
    pixelRatio: 1.65,
    motionScale: [1, 0.7, 1],
    motionFloor: 0.9,
    anisotropy: 16,
    shadowMapSize: 4096,
    detailShadowMapSize: 4096,
    nearShadowHalf: 40,
    midShadowMapSize: 4096,
    midShadowHalf: 160,
    fineShadowMapSize: 2048,
    fineShadowHalf: 12,
    wideShadowMapSize: 2048,
    detailShadowFollow: "continuous",
    sunBakeSize: [8192, 4096],
    terrainShaderMode: "full",
    skyDetail: "high",
    bakedTrees: { near: 0, mid: 110, forestStep: 14, half: true },
    leafTufts: { density: 78, size: 0.12, plain: true },
    flowers: { near: 0, mid: 16, half: true },
    treeFade: [6300, 9300],
    treeFar: 10000,
    forestRadius: 10000,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: Infinity,
    contextBuildingsShadow: true,
    gtaoEnabled: true,
    contactShadowsEnabled: true,
    grassBlades: { radius: 65, density: 640, full: 4.2, height: 0.28, broad: 1.5, fall: 1.3 },
    aaMode: "taa",
    motionAaMode: "taa",
    releaseCpuCopies: true,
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
    skyDetail: "low",
    bakedTrees: { near: 0, mid: 85, forestStep: 16, half: true },
    leafTufts: { density: 78, size: 0.12, plain: true },
    flowers: { near: 0, mid: 12, half: true },
    treeFade: [5200, 7400],
    treeFar: 8000,
    forestRadius: 8000,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 4500,
    contextBuildingsShadow: false,
    releaseCpuCopies: true,
    aaMode: "taa",
    motionAaMode: "taa",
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
    skyDetail: "low",
    bakedTrees: { near: 0, mid: 65, forestStep: 18, half: true },
    leafTufts: { density: 78, size: 0.12, plain: true },
    flowers: { near: 0, mid: 9, half: true },
    treeFade: [4200, 5800],
    treeFar: 6500,
    forestRadius: 6500,
    contextBuildingsEnabled: true,
    contextBuildingsDistance: 3000,
    contextBuildingsShadow: false,
    releaseCpuCopies: true,
    aaMode: "taa",
    motionAaMode: "taa",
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
    skyDetail: "low",
    bakedTrees: { near: 0, mid: 50, forestStep: 20, half: true },
    leafTufts: { density: 78, size: 0.12, plain: true },
    flowers: { near: 0, mid: 6, half: true },
    treeFade: [3200, 4600],
    treeFar: 5000,
    forestRadius: 5000,
    contextBuildingsEnabled: false,
    contextBuildingsDistance: 0,
    contextBuildingsShadow: false,
    releaseCpuCopies: true,
    aaMode: "taa",
    motionAaMode: "taa",
    gtaoEnabled: false,
    contactShadowsEnabled: false,
  },
};

// Best first. The governor steps down a ladder, never across.
export const QUALITY_LADDERS = {
  desktop: ["pc-ultra", "pc-high", "pc-mid", "pc-office", "pc-low"],
  mobile: ["phone-ultra", "phone-high", "phone-mid", "phone-low"],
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

// Tuning aid (tools/perf/): ?qset={"terrainShaderMode":"fast",...} overrides single fields of the
// selected profile, JSON-encoded. Only fields the profiles define are taken.
export function parseQualityOverrides(search = typeof location !== "undefined" ? location.search : "") {
  const raw = new URLSearchParams(search).get("qset");
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    const known = new Set(Object.values(qualityProfiles).flatMap((profile) => Object.keys(profile)));
    return Object.fromEntries(Object.entries(parsed).filter(([key]) => known.has(key) && key !== "name"));
  } catch {
    return {};
  }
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

// Desktop tiers by GPU score (core/gpuTier.js, ≈ 3DMark Time Spy Graphics / 1000) for a
// 1920x1080 screen: pc-ultra from an RTX 3070 / RX 6800 XT, pc-high for mid-range discrete GPUs
// (GTX 1660, RTX 2060 / 3060, RX 6600), pc-mid for the GTX 1650 / RTX 3050 Laptop / Radeon 780M /
// Arc A380 class, pc-office for Iris Xe / Radeon 680M / Apple M1-M2, pc-low below (UHD Graphics,
// software rendering).
export const DESKTOP_TIER_SCORES = [
  ["pc-ultra", 12],
  ["pc-high", 5.5],
  ["pc-mid", 2.4],
  ["pc-office", 0.9],
  ["pc-low", 0],
];
// A screen with more physical pixels than 1920x1080 (counted at most at the highest pixel ratio a
// profile renders, 1.65) lowers the effective score, a smaller one raises it. Exponent below 1:
// the tree geometry, the shadow maps and the fixed passes do not grow with the pixel count.
const REFERENCE_PIXELS = 1920 * 1080;
const PIXEL_EXPONENT = 0.75;
const MAX_RENDER_DPR = 1.65;

export function screenPixels({
  width = typeof screen !== "undefined" ? screen.width : 1920,
  height = typeof screen !== "undefined" ? screen.height : 1080,
  dpr = typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1,
} = {}) {
  const d = Math.min(Math.max(dpr || 1, 1), MAX_RENDER_DPR);
  return Math.max(1, (width || 1920) * (height || 1080) * d * d);
}

/**
 * Desktop profile for a WebGL renderer string and a screen size in physical pixels. Also returns
 * why: the GPU score (null for an unknown or masked GPU), the pixel factor and the effective score.
 */
export function classifyDesktop({ renderer = "", pixels = REFERENCE_PIXELS, measuredScore = null } = {}) {
  const score = gpuScore(renderer) ?? measuredScore;
  const pixelFactor = +Math.min(2.2, Math.max(0.6, (pixels / REFERENCE_PIXELS) ** PIXEL_EXPONENT)).toFixed(2);
  if (score === null) {
    // Unknown GPU: conservative, since the governor only steps down.
    return { profile: "pc-office", tier: "pc-office", score: null, pixelFactor, effectiveScore: null };
  }
  const effectiveScore = +(score / pixelFactor).toFixed(2);
  const tier = DESKTOP_TIER_SCORES.find(([, min]) => effectiveScore >= min)[0];
  return { profile: tier, tier, score, pixelFactor, effectiveScore };
}

// Phones by GPU score (core/gpuTier.js): phone-ultra from the Snapdragon 8 Elite / Dimensity 9400
// class (an Adreno 840 holds pc-high's 60 fps with the dynamic resolution at 98 %, tools/perf and
// the ?bench of a Find X9 Ultra); the other tiers are first chosen by GPU family (below), the
// scores only place GPUs no pattern names and the GPUs measured by core/gpuProbe.js.
export const MOBILE_TIER_SCORES = [
  ["phone-ultra", 2.5],
  ["phone-high", 1],
  ["phone-mid", 0.4],
  ["phone-low", 0],
];
// phone-ultra keeps pc-high's 4096 shadow maps and 8192 sun atlas: not below 8 GB (the most
// navigator.deviceMemory reports).
const PHONE_ULTRA_MIN_MEMORY = 8;

/** Renderer strings that name no GPU: masked by the browser (Brave, Safari on iOS) or unknown. */
export function rendererNeedsProbe(renderer, mobile = mobileDevice) {
  const gpu = String(renderer ?? "").trim();
  if (/swiftshader|llvmpipe|softpipe|lavapipe|basic render|\bwarp\b/i.test(gpu)) return false;
  if (/^apple gpu$|metal renderer: apple gpu/i.test(gpu)) return mobile;
  return gpuScore(gpu) === null;
}

function classifyMobile({ gpu, uaStr, mem, cores, dpr, measuredScore }) {
  if (/swiftshader|llvmpipe|softpipe/i.test(gpu) || (mem !== null && mem <= 4)) return "phone-low";
  const named = !rendererNeedsProbe(gpu, true);
  const score = named ? gpuScore(gpu) : measuredScore;
  const byScore = () => {
    const tier = MOBILE_TIER_SCORES.find(([, min]) => score >= min)[0];
    return tier === "phone-ultra" && mem !== null && mem < PHONE_ULTRA_MIN_MEMORY ? "phone-high" : tier;
  };
  if (!named) {
    // Masked GPU: its measured score, else the former rules (an iPhone is a phone-mid).
    if (score !== null && score !== undefined) return byScore();
    if (/apple\s*gpu/i.test(gpu) && /iphone|ipad/i.test(uaStr) && (dpr >= 3 || cores >= 6)) return "phone-mid";
    return "phone-low";
  }
  if (
    /powervr|\bmali-t|\bmali-g(31|52|57|68|71|72|76)\b|\badreno\b[^0-9]*([1-5]\d\d|6[0-4]\d)\b|\bxclipse\s*5\d\d\b/i.test(gpu) &&
    !/powervr.*(dxt|d-series)/i.test(gpu)
  ) {
    return "phone-low";
  }
  if (
    /\bimmortalis\b|\bmali-g(715|720|725|925)\b|\badreno\b[^0-9]*(74\d|7[5-9]\d|8\d\d)\b|\bxclipse\s*(940|950)\b/i.test(gpu)
  ) {
    return score >= MOBILE_TIER_SCORES[0][1] ? byScore() : "phone-high";
  }
  if (/\badreno\b[^0-9]*(6[5-9]\d|7[0-3]\d)\b|\bmali-g(77|78|610|710)\b|\bxclipse\s*920\b/i.test(gpu)) {
    return "phone-mid";
  }
  // A known GPU no family pattern names (Mali-G1, Tensor G5's PowerVR DXT…): by its score.
  return score !== null ? byScore() : "phone-low";
}

export function detectQuality({
  search = typeof location !== "undefined" ? location.search : "",
  ua,
  isMobile,
  renderer,
  deviceMemory,
  hardwareConcurrency,
  dpr = typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1,
  pixels,
  measuredScore = null,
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
  // Brave randomises navigator.deviceMemory and hardwareConcurrency per site (a Find X9 Ultra with
  // 16 GB reads 4 GB and 4 cores on one site, 8 and 8 on another): unknown there.
  const farbled = /^brave$/i.test(gpu) || (typeof navigator !== "undefined" && Boolean(navigator.brave));
  const mem =
    deviceMemory !== undefined
      ? deviceMemory
      : typeof navigator !== "undefined" && !farbled
        ? navigator.deviceMemory ?? null
        : null;
  const cores =
    hardwareConcurrency ??
    (typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4);

  if (mobile) return qualityProfiles[classifyMobile({ gpu, uaStr, mem, cores, dpr, measuredScore })];

  return qualityProfiles[classifyDesktop({ renderer: gpu, pixels: pixels ?? screenPixels({ dpr }), measuredScore }).profile];
}

// Remembered governor fallbacks. The runtime governor only changes what a profile sets at run time
// (resolution, shadow map sizes, antialiasing, tree distances); a page loaded in the lower profile
// also gets its load-time settings (terrain shader, PCF taps, sun bake, forest radius). A fallback
// is only remembered once confirmed: after two separate visits on the same GPU stepped down, the
// following visits start at the higher of the two tiers reached, for two days: another program may have been using the
// GPU, and a PC should not lose its grass and its shadows for a month because of it.
const MEMORY_KEY = "feissons-quality-step-down";
const MEMORY_MAX_AGE = 2 * 24 * 3600 * 1000;
const MEMORY_CONFIRMATIONS = 2;
const sessionId = Math.random().toString(36).slice(2);

function ladderOf(name) {
  return Object.values(QUALITY_LADDERS).find((ladder) => ladder.includes(name)) ?? null;
}

function readMemory(storage, renderer, now) {
  try {
    const entry = JSON.parse(storage?.getItem(MEMORY_KEY) ?? "null");
    if (!entry || entry.renderer !== renderer || !qualityProfiles[entry.tier]) return null;
    if (!(now - entry.at >= 0 && now - entry.at < MEMORY_MAX_AGE)) return null;
    return entry;
  } catch {
    return null;
  }
}

/** Records a governor step down to `tier` on the GPU named `renderer`. */
export function recordFallback({
  renderer,
  tier,
  storage = globalThis.localStorage,
  now = Date.now(),
  session = sessionId,
}) {
  const ladder = ladderOf(tier);
  if (!storage || !ladder) return null;
  const previous = readMemory(storage, renderer, now);
  let entry;
  if (!previous || ladderOf(previous.tier) !== ladder) {
    entry = { renderer, tier, confirmations: 1, at: now, session };
  } else if (previous.session === session) {
    // A further step in the same visit: still one confirmation, now of the lower tier.
    const lower = ladder.indexOf(tier) > ladder.indexOf(previous.tier) ? tier : previous.tier;
    entry = { ...previous, tier: lower, at: now };
  } else {
    // Another visit stepped down too: confirmed down to the higher of the two tiers reached.
    const higher = ladder.indexOf(tier) < ladder.indexOf(previous.tier) ? tier : previous.tier;
    entry = { renderer, tier: higher, confirmations: previous.confirmations + 1, at: now, session };
  }
  try {
    storage.setItem(MEMORY_KEY, JSON.stringify(entry));
  } catch {
    return null;
  }
  return entry;
}

/** The confirmed fallback tier for this GPU, or null. */
export function rememberedFallback({ renderer, storage = globalThis.localStorage, now = Date.now() }) {
  const entry = readMemory(storage, renderer, now);
  return entry && entry.confirmations >= MEMORY_CONFIRMATIONS ? entry.tier : null;
}

const explicitQuality = parseQualityParam();
const qualityOverrides = parseQualityOverrides();
export const quality = {
  ...(explicitQuality ?? (mobileDevice ? qualityProfiles["phone-low"] : qualityProfiles["pc-high"])),
  ...qualityOverrides,
};

/**
 * Makes `quality` exactly `profile` (plus the ?qset= overrides). Fields the profile does not define
 * are removed rather than kept from the previous profile: merging used to leave pc-high's fine
 * shadow level and grass blades on an auto-detected pc-office.
 */
export function applyQualityProfile(profile, target = quality) {
  for (const key of Object.keys(target)) if (!(key in profile)) delete target[key];
  return Object.assign(target, profile, qualityOverrides);
}
let detection = { profile: quality.name, locked: Boolean(explicitQuality) };

export function isQualityLocked() {
  return Boolean(explicitQuality);
}

/** How the profile was chosen: renderer, GPU score, pixel factor, remembered fallback. */
export function qualityDetection() {
  return { ...detection };
}

// GPU probe results (core/gpuProbe.js) are kept for 30 days per device and browser. A phone GPU
// that has just woken up measures low (its clock rises under load): the first PROBE_SAMPLES visits
// each measure again (about 0.8 s while the scene loads) and the best result counts; later visits
// reuse it. The key leaves out navigator.hardwareConcurrency, which Brave randomises.
const PROBE_KEY = "feissons-gpu-probe";
const PROBE_MAX_AGE = 30 * 24 * 3600 * 1000;
const PROBE_SAMPLES = 3;

function probeCacheKey(renderer) {
  if (typeof navigator === "undefined") return renderer;
  const s = typeof screen !== "undefined" ? `${screen.width}x${screen.height}` : "";
  return [renderer, navigator.userAgent, s].join("|");
}

/**
 * The measured GPU score for a renderer string that names no GPU: the best of the samples kept
 * for this device, measuring on `gl` (`measure`) while there are fewer than PROBE_SAMPLES. null
 * when the probe could not run and nothing is kept.
 */
export function measuredGpuScore({ renderer, gl, storage = globalThis.localStorage, now = Date.now(), measure = probeGpu }) {
  const key = probeCacheKey(renderer);
  let cached = null;
  try {
    const entry = JSON.parse(storage?.getItem(PROBE_KEY) ?? "null");
    // The score is recomputed from the kept rates, so that a new calibration applies at once.
    const score = probeScore(entry?.result);
    if (entry?.key === key && now - entry.at >= 0 && now - entry.at < PROBE_MAX_AGE && score !== null) cached = { ...entry, score };
  } catch {
    // unreadable entry: measure again
  }
  if (cached && cached.samples >= PROBE_SAMPLES) return { ...cached.result, score: cached.score, samples: cached.samples, cached: true };
  const result = gl ? measure(gl) : null;
  const score = probeScore(result);
  if (score === null) return cached ? { ...cached.result, score: cached.score, samples: cached.samples, cached: true } : null;
  const best = cached && cached.score >= score ? { score: cached.score, result: cached.result } : { score, result };
  const samples = (cached?.samples ?? 0) + 1;
  try {
    storage?.setItem(PROBE_KEY, JSON.stringify({ key, ...best, samples, at: cached?.at ?? now }));
  } catch {
    // storage full or blocked: measured again next time
  }
  return { ...best.result, score: best.score, measured: score, samples, cached: false };
}

// Resolve WebGL-backed auto-detection once on the main WebGL2 context without creating a throwaway
// context at module evaluation time. No-op when ?quality= explicitly selected a valid profile.
// When the renderer string names no GPU, the GPU is measured on `gl` first (core/gpuProbe.js, which
// restores the context state it changes).
export function resolveAutoQuality(gl, { storage = globalThis.localStorage } = {}) {
  const renderer = readRendererString(gl);
  if (explicitQuality) {
    detection = { profile: quality.name, locked: true, renderer };
    return quality;
  }
  const probe = rendererNeedsProbe(renderer) ? measuredGpuScore({ renderer, gl, storage }) : null;
  const measuredScore = probe?.score ?? null;
  const detected = detectQuality({ renderer, measuredScore });
  const ladder = ladderOf(detected.name);
  const remembered = rememberedFallback({ renderer, storage });
  const useRemembered = Boolean(
    remembered && ladder?.includes(remembered) && ladder.indexOf(remembered) > ladder.indexOf(detected.name)
  );
  const profile = useRemembered ? qualityProfiles[remembered] : detected;
  applyQualityProfile(profile);
  const desktop = mobileDevice ? {} : classifyDesktop({ renderer, pixels: screenPixels(), measuredScore });
  detection = {
    renderer,
    score: mobileDevice ? (rendererNeedsProbe(renderer) ? measuredScore : gpuScore(renderer)) : desktop.score ?? null,
    pixelFactor: desktop.pixelFactor ?? null,
    effectiveScore: desktop.effectiveScore ?? null,
    tier: desktop.tier ?? null,
    probe,
    detected: detected.name,
    remembered: useRemembered ? remembered : null,
    profile: profile.name,
    locked: false,
  };
  return quality;
}

// Per-tier budget of the frame-time EMA (ms) before the governor steps down. The last tier of a
// ladder has none. pc-ultra and pc-high keep the original pc-high budget (about 38 fps).
const GOVERNOR_BUDGETS = {
  "pc-ultra": { budgetMs: 26, badStreakNeeded: 45, stillCpuMinMs: 22 },
  // Steps down to phone-high below about 38 fps, like pc-high (a phone that heats up).
  "phone-ultra": { budgetMs: 26, badStreakNeeded: 14, stillCpuMinMs: 24 },
  "pc-high": { budgetMs: 26, badStreakNeeded: 45, stillCpuMinMs: 22 },
  "pc-mid": { budgetMs: 30, badStreakNeeded: 18, stillCpuMinMs: 26 },
  "pc-office": { budgetMs: 36, badStreakNeeded: 18, stillCpuMinMs: 30 },
  // Phones below phone-ultra aim for 30 fps or more: they step down once the EMA passes 35 ms
  // (about 29 fps). Frames come in vsync steps of 16.7 ms, so that EMA means most frames at 30 fps
  // and some at 20 fps (an Adreno 642L in phone-mid: 28 fps over the village, 1 frame in 10 at 20).
  "phone-high": { budgetMs: 35, badStreakNeeded: 14, stillCpuMinMs: 28 },
  "phone-mid": { budgetMs: 35, badStreakNeeded: 14, stillCpuMinMs: 30 },
};

// The way back up: frames under COMFORT_MS for RECOVERY_MS of movement, twice as long after each climb that failed.
const COMFORT_MS = 19, RECOVERY_MS = 8000;

// Two profiles that differ only by name render the same frame: stepping between them would gain nothing.
function sameSettings(a, b) {
  const strip = ({ name: _name, ...rest }) => JSON.stringify(rest);
  return strip(a) === strip(b);
}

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
  const ladder = ladderOf(baseQuality) ?? QUALITY_LADDERS.desktop;

  let emaMs = 0;
  let badStreak = 0;
  let warmupRemaining = warmupFrames;
  let cooldownRemaining = 0;
  const left = []; // tiers left on the way down
  let comfortMs = 0, recoveryMs = RECOVERY_MS, climbed = false;

  function change(tier) {
    activeQuality = tier;
    emaMs = badStreak = comfortMs = 0;
    cooldownRemaining = cooldownFrames;
    const profile = qualityProfiles[tier];
    onTierChange?.(profile);
    return profile;
  }

  // The next tier down that renders differently.
  function nextLowerTier() {
    let idx = ladder.indexOf(activeQuality);
    if (idx < 0) return null;
    while (++idx < ladder.length) {
      if (!sameSettings(qualityProfiles[ladder[idx]], qualityProfiles[activeQuality])) return ladder[idx];
    }
    return null;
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
    if (!left.length && (!cfg || !nextTier)) return null;

    let sampleMs = null;
    if (isContinuous && intervalMs > 0 && intervalMs < maxSampleMs) {
      sampleMs = Math.max(intervalMs, renderCpuMs || 0);
    } else if (renderCpuMs >= (cfg?.stillCpuMinMs ?? Infinity) && renderCpuMs < maxSampleMs) {
      sampleMs = renderCpuMs;
    }
    if (sampleMs === null) return null;

    emaMs = emaMs > 0 ? emaMs * (1 - emaAlpha) + sampleMs * emaAlpha : sampleMs;
    if (left.length && isContinuous) {
      comfortMs = emaMs < COMFORT_MS ? comfortMs + sampleMs : 0;
      if (comfortMs >= recoveryMs) {
        climbed = true;
        return change(left.pop());
      }
    }
    if (!cfg || !nextTier) return null;
    if (emaMs > cfg.budgetMs) {
      badStreak++;
    } else {
      badStreak = Math.max(0, badStreak - 2);
    }

    if (badStreak >= cfg.badStreakNeeded) {
      if (climbed) recoveryMs *= 2;
      climbed = false;
      left.push(activeQuality);
      return change(nextTier);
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
