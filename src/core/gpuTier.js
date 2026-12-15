// Desktop GPU classification for the quality profiles (core/quality.js).
//
// gpuScore() estimates the graphics throughput of the GPU named by the WebGL renderer string, on a
// scale of 3DMark Time Spy Graphics points / 1000 (an RTX 4060 Ti is ~13.4, an Iris Xe 80 EU ~1.2).
// The values are rounded medians of published results (UL, Notebookcheck, TechPowerUp): they only
// have to place a GPU in the right family, not rank neighbours. First match wins, so specific
// patterns come before the generic family fallbacks.
//
// Renderer strings seen in practice:
//   Chrome / Edge, Windows: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11)"
//   Chrome, macOS:          "ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)"
//   Firefox:                "NVIDIA GeForce GTX 980, or similar" / "Intel(R) HD Graphics, or similar" (sanitised)
//   Safari:                 "Apple GPU" (masked)
//   Software:               "Google SwiftShader", "llvmpipe", "Microsoft Basic Render Driver"

// [pattern, score]. Laptop parts are matched before the desktop part of the same name.
const NVIDIA = [
  [/rtx\s*50(90|80)\b.*laptop/, 19],
  [/rtx\s*5070\s*ti\b.*laptop/, 14],
  [/rtx\s*50(70|60)\b.*laptop/, 11],
  [/rtx\s*5050\b.*laptop/, 8],
  [/rtx\s*5090/, 48],
  [/rtx\s*5080/, 32],
  [/rtx\s*5070\s*ti/, 26],
  [/rtx\s*5070/, 22],
  [/rtx\s*5060\s*ti/, 15],
  [/rtx\s*5060/, 12.5],
  [/rtx\s*5050/, 9],
  [/rtx\s*40(90|80)\b.*laptop/, 18],
  [/rtx\s*4070\b.*laptop/, 12],
  [/rtx\s*4060\b.*laptop/, 10.5],
  [/rtx\s*4050\b.*laptop/, 8.5],
  [/rtx\s*4090/, 36],
  [/rtx\s*4080/, 28],
  [/rtx\s*4070\s*ti/, 23],
  [/rtx\s*4070/, 18],
  [/rtx\s*4060\s*ti/, 13.4],
  [/rtx\s*4060/, 10.5],
  [/rtx\s*30(80|70)\s*ti\b.*laptop/, 12],
  [/rtx\s*30(80|70)\b.*laptop/, 10.5],
  [/rtx\s*3060\b.*laptop/, 8.5],
  [/rtx\s*3050\b.*laptop/, 5],
  [/rtx\s*2050/, 3.5],
  [/rtx\s*3090/, 20],
  [/rtx\s*3080/, 18],
  [/rtx\s*3070/, 14],
  [/rtx\s*3060\s*ti/, 11.5],
  [/rtx\s*3060/, 8.8],
  [/rtx\s*3050/, 6.2],
  [/rtx\s*20[6-8]0\b.*(laptop|max-q|mobile)/, 7],
  [/rtx\s*2080\s*ti/, 14.5],
  [/rtx\s*2080/, 11.5],
  [/rtx\s*2070/, 9.5],
  [/rtx\s*2060/, 8],
  // Professional RTX / Quadro (Ampere / Ada "RTX A2000", "RTX 2000 Ada", Turing "T1000").
  [/rtx\s*a?([4-6])000/, 13],
  [/rtx\s*a?[2-3]000/, 7.5],
  [/rtx\s*a?(500|1000)\b/, 4.5],
  [/\bt(1[02]00|600|550|500)\b/, 3],
  [/quadro\s*rtx\s*[3-8]000/, 8],
  [/quadro\s*(p|m|k)?\s*\d{3,4}/, 1.5],
  [/gtx\s*16[56]0\s*ti\b.*(laptop|max-q|mobile)/, 5],
  [/gtx\s*1660/, 5.8],
  [/gtx\s*1650\s*(super|ti)/, 4.6],
  [/gtx\s*1650/, 3.6],
  [/gtx\s*1080/, 7.5],
  [/gtx\s*1070/, 6.2],
  [/gtx\s*1060/, 4.2],
  [/gtx\s*1050/, 2.2],
  [/gtx\s*[6-9]\d{2}m\b/, 1],
  [/gtx\s*980/, 4.4],
  [/gtx\s*970/, 3.6],
  [/gtx\s*9[56]0/, 2],
  [/gtx\s*[67]\d{2}/, 1.1],
  [/mx\s*5[57]0/, 2.4],
  [/mx\s*450/, 1.9],
  [/mx\s*\d{3}/, 1],
  [/gt\s*1030/, 1],
  [/\bgt\s*\d{3}/, 0.4],
  [/\bnvs\b/, 0.3],
  // Unknown NVIDIA (Firefox's "or similar" buckets keep the model): a mid-range discrete part.
  [/rtx/, 8],
  [/gtx|titan/, 4],
  [/nvidia|geforce|quadro/, 3],
];

const AMD = [
  // Integrated RDNA (Ryzen APUs); "Radeon 8060S" = Strix Halo.
  [/radeon\s*80[46]0s/, 10],
  [/radeon\s*890m/, 3.6],
  [/radeon\s*880m/, 3.1],
  [/radeon\s*780m/, 2.8],
  [/radeon\s*760m/, 2.3],
  [/radeon\s*740m/, 1.3],
  [/radeon\s*680m/, 2.3],
  [/radeon\s*660m/, 1.5],
  [/radeon\s*610m/, 0.6],
  [/rx\s*90[67]0\s*xt/, 28],
  [/rx\s*9070/, 26],
  [/rx\s*9060/, 15],
  [/rx\s*7900/, 28],
  [/rx\s*7800/, 20],
  [/rx\s*7700/, 17],
  [/rx\s*7[67]00s|rx\s*76\d0m/, 9],
  [/rx\s*7600/, 11],
  [/rx\s*69\d0/, 20.5],
  [/rx\s*6800m/, 12],
  [/rx\s*6800/, 17],
  [/rx\s*67\d0m/, 10],
  [/rx\s*67\d0/, 12.5],
  [/rx\s*66\d0m/, 8],
  [/rx\s*66\d0/, 9],
  [/rx\s*6[45]\d0m|rx\s*6[45]50s/, 4.5],
  [/rx\s*6500/, 5],
  [/rx\s*6400/, 3.9],
  [/rx\s*5[67]00/, 8.5],
  [/rx\s*5500/, 5],
  [/rx\s*5300/, 3.6],
  [/rx\s*vega\s*64|vega\s*64/, 7],
  [/rx\s*vega\s*56|vega\s*56/, 6.2],
  [/radeon\s*vii/, 8.5],
  [/rx\s*59\d/, 5],
  [/rx\s*58\d/, 4.5],
  [/rx\s*57\d/, 3.9],
  [/rx\s*56\d/, 2.3],
  [/rx\s*(5[0-5]\d|4\d\d)/, 1.3],
  [/radeon\s*pro\s*w7/, 18],
  [/radeon\s*pro\s*w6[6-9]/, 10],
  [/radeon\s*pro\s*(5[3-6]\d{2}m|w5)/, 4],
  [/radeon\s*pro/, 3],
  // Older integrated / entry parts: "Radeon R7", "Radeon HD 8570D", "Radeon 530", Vega iGPUs.
  [/radeon\s*(r[2-9]|hd|\d{3}x?\b)/, 0.6],
  // "AMD Radeon(TM) Graphics" names every Vega and RDNA2 iGPU before the model-numbered drivers.
  [/radeon\s*(\(tm\)\s*)?graphics|radeon\s*vega/, 1.1],
  [/radeon\s*rx/, 8],
];

const INTEL = [
  [/arc\s*(\(tm\)\s*)?b5[78]0/, 13.5],
  [/arc\s*(\(tm\)\s*)?a7[57]0m/, 9],
  [/arc\s*(\(tm\)\s*)?a7[57]0/, 13],
  [/arc\s*(\(tm\)\s*)?a5[58]0m|arc\s*(\(tm\)\s*)?a5\d0m/, 6],
  [/arc\s*(\(tm\)\s*)?a580/, 10.5],
  [/arc\s*(\(tm\)\s*)?a3[57]0m/, 3.5],
  [/arc\s*(\(tm\)\s*)?a3[18]0/, 4.2],
  [/arc\s*(\(tm\)\s*)?pro\s*a\d+m/, 4],
  [/arc\s*(\(tm\)\s*)?pro/, 6],
  // Integrated Arc: Panther Lake (B3x0), Lunar Lake 140V/130V, Arrow Lake 140T/130T, Meteor Lake "Arc Graphics".
  [/arc\s*(\(tm\)\s*)?b3\d0/, 6],
  [/arc\s*(\(tm\)\s*)?1[34]0[vt]/, 4],
  [/arc\s*(\(tm\)\s*)?graphics/, 3.2],
  [/iris\s*(\(r\)\s*)?xe\s*max/, 2],
  [/iris\s*(\(r\)\s*)?xe/, 1.3],
  [/iris/, 0.7],
  [/uhd\s*graphics\s*7[3-7]0/, 0.7],
  [/uhd\s*graphics\s*(6[23]0|p6[23]0)/, 0.4],
  [/uhd\s*graphics\s*6\d\d/, 0.3],
  [/uhd/, 0.5],
  [/hd\s*graphics\s*(5[0-9]{2}|6[0-9]{2}|p5)/, 0.35],
  [/hd\s*graphics/, 0.2],
  // "Intel(R) Graphics" (recent drivers before the model name) and anything else Intel.
  [/intel/, 1.3],
];

const APPLE = [
  [/m[1-9]\s*ultra/, 25],
  [/m4\s*max/, 18],
  [/m3\s*max/, 15],
  [/m[12]\s*max/, 11],
  [/m4\s*pro/, 9],
  [/m[1-3]\s*pro/, 6],
  [/m5\b/, 5.5],
  [/m4\b/, 4],
  [/m3\b/, 3.5],
  [/m2\b/, 2.6],
  [/m1\b/, 2],
];

const OTHERS = [
  // Software rasterisers: the GPU is emulated on the CPU.
  [/swiftshader|llvmpipe|softpipe|lavapipe|microsoft basic render|\bwarp\b/, 0.15],
  // Windows on Arm (Snapdragon X) and ARM Chromebooks.
  [/adreno.*x1-?85|x1e|x elite/, 2],
  [/adreno.*x1/, 1.4],
  [/adreno|mali|powervr|immortalis|videocore/, 0.6],
];

// Firefox reports coarse buckets ("…, or similar", dom/canvas/SanitizeRenderer.cpp): every NVIDIA
// GPU since Maxwell 2 is a "GTX 980", every recent AMD GPU (APUs included) an "R9 200 Series",
// every recent Intel GPU (UHD, Iris Xe, Arc) "HD Graphics". A bucket gets the score of a typical
// member; the runtime governor steps down where it is too optimistic.
const FIREFOX_BUCKETS = [
  [/geforce\s*gtx\s*980/, 8],
  [/geforce\s*gtx\s*480/, 1],
  [/geforce/, 0.4],
  [/radeon\s*r9\s*200/, 3],
  [/radeon/, 1],
  [/hd\s*graphics\s*400/, 0.2],
  [/intel|hd\s*graphics/, 1.3],
  [/apple\s*m\d/, null],
];

// Safari masks every Apple GPU as "Apple GPU": the median Mac (base or Pro M-series chip).
const MASKED_APPLE_SCORE = 4;

const SOFTWARE = /swiftshader|llvmpipe|softpipe|lavapipe|microsoft basic render|\bwarp\b/i;

/** True when the browser draws WebGL on the CPU (hardware acceleration off, blocklisted driver, VM). */
export function isSoftwareRenderer(renderer) {
  return SOFTWARE.test(String(renderer ?? ""));
}

/**
 * Estimated GPU score (≈ Time Spy Graphics / 1000) from a WebGL renderer string, or null when the
 * string names no known GPU (empty, masked by the browser, unknown vendor).
 */
export function gpuScore(renderer) {
  const s = String(renderer ?? "")
    .toLowerCase()
    .replace(/\(0x[0-9a-f]+\)/g, " ");
  if (!s.trim()) return null;
  if (/,\s*or similar\s*$/.test(s)) {
    const bucket = FIREFOX_BUCKETS.find(([pattern]) => pattern.test(s));
    if (bucket && bucket[1] !== null) return bucket[1];
  }
  const table = /swiftshader|llvmpipe|softpipe|lavapipe|basic render|\bwarp\b|adreno|mali|powervr|immortalis|videocore/.test(s)
    ? OTHERS
    : /apple\s*m\d/.test(s)
      ? APPLE
      : /nvidia|geforce|quadro|rtx|gtx|titan|\bmx\s*\d/.test(s)
        ? NVIDIA
        : /amd|radeon|\bati\b/.test(s)
          ? AMD
          : /intel/.test(s)
            ? INTEL
            : null;
  if (/^apple gpu$|metal renderer: apple gpu/.test(s.trim())) return MASKED_APPLE_SCORE;
  if (!table) return null;
  for (const [pattern, score] of table) if (pattern.test(s)) return score;
  return null;
}
