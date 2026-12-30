// In-app benchmark: open the page with ?bench to measure this machine under each profile of its
// ladder (desktop or phone).
//
// Each profile is measured in its own page load (several settings only apply at load): the page
// reloads itself with ?quality=<profile>&benchStep=<i>, flies the nine views, walks a village street
// at eye height and flies over the village, then moves on. "auto" is the profile this machine gets
// without ?quality (with the runtime governor active). The results stay in sessionStorage across
// the reloads; the last page shows a table and the raw JSON to copy.
//
//   ?bench                    auto, then pc-ultra, pc-high, pc-mid, pc-office, pc-low (computers) or
//                             phone-ultra, phone-high, phone-mid, phone-low (phones and tablets)
//   ?bench=pc-office,pc-low   only these
//
// The GPU probe of core/gpuProbe.js also runs once, so that its score can be checked against the
// score of a named GPU (core/gpuTier.js).
//
// Frames are those the render loop draws (it draws only while something moves). GPU times come from
// EXT_disjoint_timer_query_webgl2 when the browser exposes it.

import { mobileDevice } from "./quality.js";
import { probeGpu, probeScore } from "./gpuProbe.js";

const STORE = "feissons-bench";
const DEFAULT_PROFILES = mobileDevice
  ? ["auto", "phone-ultra", "phone-high", "phone-mid", "phone-low"]
  : ["auto", "pc-ultra", "pc-high", "pc-mid", "pc-office", "pc-low"];
const ROUTE = ["house", "church", "cross", "stone", "chapel", "mairie", "hall", "vanoise", "panorama"];

function readState() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) || "null");
  } catch {
    return null;
  }
}

function writeState(state) {
  sessionStorage.setItem(STORE, JSON.stringify(state));
}

function stepUrl(state, index) {
  const url = new URL(location.href);
  url.searchParams.delete("quality");
  url.searchParams.delete("view");
  url.searchParams.set("benchStep", String(index));
  const profile = state.profiles[index];
  if (profile && profile !== "auto") url.searchParams.set("quality", profile);
  return url.toString();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function percentile(sorted, p) {
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

// Frame probe: rAF callbacks of the render loop and GPU timer queries around renderer.render().
function createProbe({ renderer, post }) {
  const gl = renderer.getContext();
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const pending = [];
  const pool = [];
  let frames = [];
  let frame = null;
  let recording = false;
  let gap = false;
  function poll() {
    if (!ext) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
    for (let i = pending.length - 1; i >= 0; i--) {
      const p = pending[i];
      if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) continue;
      if (disjoint) p.f.bad = true;
      else p.f.gpu += gl.getQueryParameter(p.q, gl.QUERY_RESULT) / 1e6;
      p.f.open--;
      pool.push(p.q);
      pending.splice(i, 1);
    }
  }
  const render = renderer.render;
  let depth = 0;
  renderer.render = function (scene, camera) {
    if (!ext || !frame || depth > 0) return render.call(this, scene, camera);
    const q = pool.pop() || gl.createQuery();
    const f = frame;
    depth++;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    try {
      return render.call(this, scene, camera);
    } finally {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      depth--;
      f.open++;
      pending.push({ q, f });
    }
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    raf((now) => {
      poll();
      if (!recording) return callback(now);
      // Callbacks of the same display frame (same timestamp) add up into one record. gap: first frame
      // after a deliberate pause (between two flights): its interval is not a frame time.
      const last = frames[frames.length - 1];
      const shared = last && last.t === now;
      const f = shared ? last : { t: now, gpu: 0, open: 0, bad: false, cpu: 0, moving: false, scale: 1, gap };
      if (!shared) gap = false;
      frame = f;
      const t0 = performance.now();
      try {
        return callback(now);
      } finally {
        f.cpu += performance.now() - t0;
        f.moving ||= Boolean(post.moving);
        if (post.moving) f.scale = post.scale;
        frame = null;
        if (!shared) frames.push(f);
      }
    });
  return {
    gpuTimer: Boolean(ext),
    start() {
      frames = [];
      gap = true;
      recording = true;
    },
    pause() {
      gap = true;
    },
    async stop() {
      recording = false;
      for (let i = 0; i < 40 && pending.length; i++) {
        await wait(25);
        poll();
      }
      const out = frames;
      frames = [];
      return out;
    },
  };
}

function summarise(frames, durationMs) {
  // Frames of the moving camera. The interval between two consecutive moving frames is a frame time,
  // hitches included; one that follows a still frame or a deliberate pause (gap) is not.
  const intervals = [];
  for (let i = 1; i < frames.length; i++) {
    const d = frames[i].t - frames[i - 1].t;
    if (frames[i].moving && frames[i - 1].moving && !frames[i].gap && d > 0) intervals.push(d);
  }
  const moving = frames.filter((f) => f.moving);
  const list = moving.length >= 10 ? moving : frames;
  intervals.sort((a, b) => a - b);
  const gpu = list.filter((f) => !f.bad && f.open === 0 && f.gpu > 0).map((f) => f.gpu);
  gpu.sort((a, b) => a - b);
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const round = (x, d = 1) => (x === null ? null : +x.toFixed(d));
  const meanInterval = mean(intervals);
  return {
    frames: list.length,
    seconds: round(durationMs / 1000),
    fps: round(meanInterval ? 1000 / meanInterval : null),
    frameMs: { p50: round(percentile(intervals, 0.5)), p90: round(percentile(intervals, 0.9)), p99: round(percentile(intervals, 0.99)) },
    over33ms: round(intervals.length ? (100 * intervals.filter((d) => d > 33.4).length) / intervals.length : null),
    gpuMs: gpu.length ? { mean: round(mean(gpu), 2), p50: round(percentile(gpu, 0.5), 2), p90: round(percentile(gpu, 0.9), 2) } : null,
    cpuMs: round(mean(list.map((f) => f.cpu)), 2),
    motionScale: round(mean(list.map((f) => f.scale)), 2),
  };
}

async function waitFlight(cameraState) {
  const t0 = performance.now();
  while (cameraState.cameraFlight && performance.now() - t0 < 15000) await wait(50);
}

async function runScenarios(ctx, probe) {
  const { setView, pose, walk, ground, cameraState } = ctx;
  const out = {};
  setView("panorama");
  await wait(1500);

  probe.start();
  let t0 = performance.now();
  for (const view of ROUTE) {
    setView(view, { animate: true });
    await wait(50);
    await waitFlight(cameraState);
    probe.pause();
    await wait(200);
  }
  out.flights = summarise(await probe.stop(), performance.now() - t0);

  // Rue principale at eye height, walking towards the church; then over the village at 150 m.
  for (const [name, start, look] of [
    ["walk", [-95, 1.7, 215], [-20, 2.5, 140]],
    ["overfly", [260, 150, 420], [-40, 20, 60]],
  ]) {
    pose([start[0], ground(start[0], start[2]) + start[1], start[2]], [look[0], ground(look[0], look[2]) + look[1], look[2]], 55);
    await wait(800);
    probe.start();
    t0 = performance.now();
    // Forward at the speed of a held W key, driven by the bench rather than by key events (on a
    // touch screen the keys do not move the camera).
    await walk(5000);
    await wait(300);
    out[name] = summarise(await probe.stop(), performance.now() - t0);
  }
  return out;
}

function machineInfo(ctx) {
  const gl = ctx.renderer.getContext();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const probe = probeGpu(gl);
  return {
    probe: probe && { ...probe, score: probeScore(probe) },
    renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    userAgent: navigator.userAgent,
    screen: `${screen.width}x${screen.height}@${devicePixelRatio}`,
    viewport: `${innerWidth}x${innerHeight}`,
    cores: navigator.hardwareConcurrency ?? null,
    memoryGB: navigator.deviceMemory ?? null,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

function showResults(state) {
  const box = document.createElement("section");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Résultats du banc de performance");
  box.style.cssText =
    "position:fixed;inset:5vh 5vw;z-index:9999;overflow:auto;padding:20px;background:rgba(14,16,22,.94);color:#eef;" +
    "font:13px/1.45 system-ui,sans-serif;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.5)";
  const rows = state.results
    .map((r) => {
      const cells = ["flights", "walk", "overfly"].map((k) => {
        const s = r.scenarios?.[k];
        if (!s) return "<td>–</td>";
        const gpu = s.gpuMs ? ` · GPU ${s.gpuMs.mean} ms` : "";
        return `<td>${s.fps ?? "–"} fps<br><small>p90 ${s.frameMs.p90} ms · &gt;33 ms ${s.over33ms} %${gpu}</small></td>`;
      });
      const name = r.requested === "auto" ? `auto → ${r.quality}${r.downgradedTo ? ` → ${r.downgradedTo}` : ""}` : r.quality;
      return `<tr><th>${name}</th>${cells.join("")}</tr>`;
    })
    .join("");
  box.innerHTML =
    "<h2 style='margin:0 0 8px;font-size:18px'>Banc de performance</h2>" +
    `<p style='margin:0 0 12px;opacity:.8'>${state.machine?.renderer ?? ""} · écran ${state.machine?.screen ?? ""}</p>` +
    "<table style='border-collapse:collapse;width:100%;text-align:left'>" +
    "<thead><tr><th>Profil</th><th>Vols entre les vues</th><th>Marche dans le village</th><th>Survol</th></tr></thead>" +
    `<tbody>${rows}</tbody></table>` +
    "<p style='margin:14px 0 6px'>Données brutes (à copier) :</p>" +
    "<textarea readonly style='width:100%;height:220px;background:#0b0d12;color:#cfe;border:1px solid #445;font:12px monospace'></textarea>" +
    "<p style='margin:10px 0 0'><button type='button' data-copy>Copier</button> <button type='button' data-close>Fermer</button></p>";
  box.querySelectorAll("th,td").forEach((c) => (c.style.cssText = "padding:6px 10px;border-bottom:1px solid #334;vertical-align:top"));
  const area = box.querySelector("textarea");
  area.value = JSON.stringify(state, null, 1);
  box.querySelector("[data-copy]").addEventListener("click", async () => {
    area.select();
    try {
      await navigator.clipboard.writeText(area.value);
    } catch {
      document.execCommand?.("copy");
    }
  });
  box.querySelector("[data-close]").addEventListener("click", () => box.remove());
  document.body.append(box);
}

function showProgress(state, index) {
  const tag = document.createElement("div");
  tag.style.cssText =
    "position:fixed;left:12px;bottom:12px;z-index:9999;padding:6px 10px;background:rgba(14,16,22,.85);color:#eef;" +
    "font:12px system-ui,sans-serif;border-radius:6px;pointer-events:none";
  tag.textContent = `Banc de performance : profil ${index + 1}/${state.profiles.length} (${state.profiles[index]}), ne touchez à rien…`;
  document.body.append(tag);
  return tag;
}

/**
 * Called once the scene is fully loaded when the URL has ?bench. ctx: { renderer, post, quality,
 * governor, cameraState, setView, pose, ground, detection }.
 */
/** Called instead of loading the scene when the URL has ?bench but no benchStep: starts a new run. */
export function startBench() {
  const requested = (new URLSearchParams(location.search).get("bench") || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const state = { version: 1, started: new Date().toISOString(), profiles: requested.length ? requested : DEFAULT_PROFILES, results: [] };
  writeState(state);
  location.replace(stepUrl(state, 0));
}

/**
 * Called before the scene loads when the URL has ?bench. Starts a new run (no benchStep, or no saved
 * run) or shows the results (past the last step) and returns true; returns false on a step page,
 * which loads the scene and then calls runBench().
 */
export function benchPage() {
  const step = new URLSearchParams(location.search).get("benchStep");
  const state = readState();
  if (step === null || !state) {
    startBench();
    return true;
  }
  if (Number(step) >= state.profiles.length) {
    const ready = () => showResults(state);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
    else ready();
    window.chargement?.terminer?.();
    return true;
  }
  return false;
}

export async function runBench(ctx) {
  const index = Number(new URLSearchParams(location.search).get("benchStep"));
  const state = readState();
  if (!state || !(index < state.profiles.length)) return;
  if (state.results.length > index) {
    location.replace(stepUrl(state, index + 1));
    return;
  }
  const tag = showProgress(state, index);
  // The machine (and the GPU probe) before the first scenarios, on a GPU that has not heated up.
  state.machine ??= machineInfo(ctx);
  const probe = createProbe(ctx);
  await wait(2000);
  const scenarios = await runScenarios(ctx, probe);
  const status = ctx.governor.getStatus();
  state.results.push({
    requested: state.profiles[index],
    quality: status.baseQuality,
    downgradedTo: status.downgraded ? status.activeQuality : null,
    detection: ctx.detection ?? null,
    pixelRatio: ctx.renderer.getPixelRatio(),
    gpuTimer: probe.gpuTimer,
    scenarios,
  });
  writeState(state);
  tag.remove();
  location.replace(stepUrl(state, index + 1));
}
