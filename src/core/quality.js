// Rendering profile. "desktop" is the reference rendering and keeps every original setting.
// "mobile" lowers the costs that phones (Adreno/Mali/Apple GPUs sharing 6-12 GB with the OS)
// cannot afford at 60 fps: render resolution, texture filtering and the detailed-tree radius.
// Force a profile with ?quality=desktop or ?quality=mobile.
export const qualityProfiles = {
  desktop: {
    name: "desktop",
    pixelRatio: 1.65,
    motionScale: [1, 0.7, 1],
    motionFloor: 0.9,
    anisotropy: 16,
    treeNear: 370,
    treeFade: [6300, 9300],
    treeFar: 10000,
    coarseTreeFar: true,
    forestRadius: 10000,
    releaseCpuCopies: false,
  },
  mobile: {
    name: "mobile",
    pixelRatio: 1.65,
    motionScale: [0.65, 0.4, 0.85],
    motionFloor: 0.75,
    anisotropy: 4,
    treeNear: 290,
    treeFade: [4800, 6300],
    treeFar: 7000,
    coarseTreeFar: true,
    forestRadius: 7000,
    releaseCpuCopies: true,
  },
};

export const mobileDevice =
  navigator.userAgentData?.mobile ??
  (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

export function detectQuality(search = location.search) {
  return (
    qualityProfiles[new URLSearchParams(search).get("quality")] ??
    (mobileDevice ? qualityProfiles.mobile : qualityProfiles.desktop)
  );
}

export const quality = detectQuality();

// Texture anisotropy as authored, capped by the profile and the GPU.
export function createAnisotropy(renderer) {
  return (wanted) => Math.min(wanted, quality.anisotropy, renderer.capabilities.getMaxAnisotropy());
}
