"""Per-profile GPU/CPU frame cost on real flights, free-camera walks and still views.

Runs the built app (dist/ by default) in headless Chrome (D3D11, vsync off) once per quality profile
and measures every frame the real render loop produces, with WebGL GPU timer queries
(EXT_disjoint_timer_query_webgl2) around each renderer.render() call, grouped into:
  shadow  shadow maps (clipmap levels re-rendered while moving, cascades, bakes)
  scene   the main scene pass
  post    bloom, GTAO / contact shadows, tone mapping, SMAA / FXAA
plus the CPU time of each animation frame callback and the frame interval.

Scenarios: `flights` (setView flights between the nine views: motion frames), `walk` (free camera
walking a village street at eye height, 3D grass on pc-high), `overfly` (free camera at 150 m over
the village), and `still` (still frames at the nine views and four free poses, PNG captures
written to --out for visual review).

The motion resolution scale is pinned to the profile's start value (quality.motionScale[0]) so that
profiles compare at the resolution they start a motion with; pass --dynamic to keep the loop's
dynamic resolution.

Integrated-GPU estimate: GPU ms x --gpu-factor (default 11.3 = 3DMark Time Spy Graphics of an
RTX 4060 Ti, ~13,400, over an Iris Xe G7 80 EU, ~1,180, Notebookcheck medians). It is only a guide:
check on the real machine with the in-app benchmark (?bench). A timer query measures the GPU
timeline between its begin and end, idle gaps included: on a fast GPU the main pass waits for the
page's JavaScript to submit its ~400-800 draw calls (with --cpu-throttle 2 the "GPU" time doubles),
so the figures on such a machine track submission cost as much as GPU work. Compare profiles on the
same machine; do not read the estimate as a frame rate.

Without timer queries (some software rasterisers) the frame interval is reported instead.

Software rendering (--angle swiftshader / warp) runs the GPU work on the CPU: a stand-in for the
pc-low targets (it is what those machines fall back to), not a calibrated integrated GPU. CPU
throttling (--cpu-throttle 2) slows the page's main thread like a 15 W laptop CPU.

Usage:
  python tools/perf/profile_bench.py dist/ --profiles pc-high,pc-office --size 1536x754 --dpr 1.25
  python tools/perf/profile_bench.py dist/ --profiles pc-high --scenarios still --out shots/
  python tools/perf/profile_bench.py dist/ --json results.json
"""
from __future__ import annotations

import argparse
import base64
import json
import statistics
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

TOOLS_DIR = str(Path(__file__).resolve().parents[1])
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)
from http_target import open_target_url, with_query_params  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FLIGHTS = ["house", "church", "cross", "stone", "chapel", "mairie", "hall", "vanoise", "panorama"]
STILL_VIEWS = [
    "panorama", "house", "church", "cross", "stone", "chapel", "mairie", "hall", "vanoise",
    [[-20, 64, 30], [-60, 62, 0], 60],
    [[60, 120, 150], [-40, 60, 20], 55],
    [[-30, 22, 230], [-80, 12, 190], 60],
    [[1500, 1500, 1500], [0, 0, 0], 50],
]

# Injected after load: wraps renderer.render() with GPU timer queries and requestAnimationFrame
# callbacks with CPU timing; frames are recorded while window.__bench.recording is true.
PROBE_JS = r"""
(() => {
  const a = window.alpine;
  const r = a.renderer, gl = r.getContext();
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const B = window.__bench = { ext: Boolean(ext), recording: false, frames: [], frame: null, pending: [], pool: [] };
  const scene = a.scene;
  function category(s, cam) {
    if (s !== scene) return "post";
    return cam === a.camera() ? "scene" : "shadow";
  }
  function poll() {
    if (!ext) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
    const keep = [];
    for (const p of B.pending) {
      if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) { keep.push(p); continue; }
      if (!disjoint) p.f.gpu[p.c] = (p.f.gpu[p.c] || 0) + gl.getQueryParameter(p.q, gl.QUERY_RESULT) / 1e6;
      else p.f.disjoint = true;
      p.f.open--;
      B.pool.push(p.q);
    }
    B.pending = keep;
  }
  B.poll = poll;
  const render = r.render.bind(r);
  let depth = 0;
  r.render = (s, cam) => {
    const f = B.frame;
    if (!f || depth > 0) return render(s, cam);
    if (!ext) {
      // Software rasteriser: no timer queries, but keep the call counts for the frame-interval fallback.
      const c = category(s, cam);
      f.calls[c] = (f.calls[c] || 0) + 1;
      try { return render(s, cam); }
      finally { if (c === "scene") { f.dc = r.info.render.calls; f.tris = r.info.render.triangles; } }
    }
    const q = B.pool.pop() || gl.createQuery();
    const c = category(s, cam);
    depth++;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    try { return render(s, cam); }
    finally {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      depth--;
      f.open++;
      f.calls[c] = (f.calls[c] || 0) + 1;
      if (c === "scene") { f.dc = r.info.render.calls; f.tris = r.info.render.triangles; }
      B.pending.push({ q, f, c });
    }
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((now) => {
    poll();
    if (!B.recording) return cb(now);
    const f = { t: now, gpu: {}, calls: {}, open: 0, disjoint: false, cpu: 0, moving: false, scale: 1, px: 0 };
    B.frame = f;
    const t0 = performance.now();
    try { return cb(now); }
    finally {
      f.cpu = performance.now() - t0;
      f.moving = Boolean(a.post.moving);
      f.scale = a.post.scale;
      const rt = a.post.image;
      f.px = Math.round(rt.width * rt.height * (f.moving ? f.scale * f.scale : 1));
      B.frame = null;
      if (f.calls.scene || f.calls.shadow || f.calls.post) B.frames.push(f);
    }
  });
  B.flush = async () => {
    for (let i = 0; i < 40 && B.pending.length; i++) { await new Promise((res) => setTimeout(res, 25)); poll(); }
  };
  B.take = () => {
    const out = B.frames.map((f) => ({ t: f.t, gpu: f.gpu, calls: f.calls, cpu: f.cpu, moving: f.moving, dc: f.dc || 0, tris: f.tris || 0,
      scale: f.scale, px: f.px, complete: f.open === 0 && !f.disjoint }));
    B.frames = [];
    return out;
  };
  return B.ext;
})()
"""


def pin_motion_scale(page, dynamic):
    if dynamic:
        return
    page.evaluate(
        """() => { const l = alpine.loop, q = alpine.post.quality;
        const s = Math.min(l.resolution.max, Math.max(l.resolution.min, q.motionScale[0]));
        Object.assign(l.resolution, { min: s, max: s, scale: s }); }"""
    )


def wait_idle(page, ms=400):
    page.wait_for_function("!alpine.cameraState.cameraFlight", timeout=60000, polling=50)
    page.wait_for_timeout(ms)


def run_flights(page):
    page.evaluate("alpine.setView('panorama')")
    wait_idle(page, 800)
    page.evaluate("__bench.recording = true")
    for view in FLIGHTS:
        page.evaluate("v => document.dispatchEvent(new KeyboardEvent('keydown', { key: String(alpine.views().indexOf(v) + 1) }))", view)
        page.wait_for_timeout(100)
        wait_idle(page, 250)
    page.evaluate("__bench.recording = false")


def free_walk(page, start, look, seconds, keys=("w",)):
    page.evaluate(
        """([s, l]) => { const g = alpine.ground; const p = [s[0], g(s[0], s[2]) + s[1], s[2]];
        const t = [l[0], g(l[0], l[2]) + l[1], l[2]]; alpine.pose(p, t, 55); }""",
        [start, look],
    )
    page.wait_for_timeout(500)
    page.mouse.move(10, 10)
    page.evaluate("__bench.recording = true")
    for k in keys:
        page.keyboard.down(k)
    page.wait_for_timeout(int(seconds * 1000))
    for k in keys:
        page.keyboard.up(k)
    page.wait_for_timeout(400)
    page.evaluate("__bench.recording = false")


def run_still(page, out_dir, tag):
    rows = []
    for i, v in enumerate(STILL_VIEWS):
        if isinstance(v, str):
            page.evaluate("v => alpine.setView(v)", v)
            name = v
        else:
            page.evaluate("a => alpine.pose(...a)", v)
            name = f"pose{i - 8}"
        page.wait_for_timeout(250)
        for _ in range(8):
            page.evaluate("alpine.render()")
        page.evaluate("__bench.recording = true; __bench.frame = { gpu: {}, calls: {}, open: 0, disjoint: false }")
        # alpine.render() runs outside requestAnimationFrame: time 12 renders as frames by hand.
        frames = page.evaluate(
            """async () => { const B = __bench, out = [];
            for (let i = 0; i < 12; i++) { const f = { gpu: {}, calls: {}, open: 0, disjoint: false };
              B.frame = f; const t0 = performance.now(); alpine.render(); f.cpu = performance.now() - t0; B.frame = null; out.push(f); }
            await B.flush(); B.recording = false;
            return out.map((f) => ({ gpu: f.gpu, calls: f.calls, cpu: f.cpu, dc: f.dc || 0, tris: f.tris || 0, complete: f.open === 0 && !f.disjoint })); }"""
        )
        if out_dir:
            raw = page.evaluate("alpine.capture()")
            (out_dir / f"{tag}-{name}.png").write_bytes(base64.b64decode(raw.split(",", 1)[1]))
        rows.append((name, frames))
    return rows


def summarise(frames, factor):
    done = [f for f in frames if f["complete"]]
    if not done or not any(f["gpu"] for f in done):
        # No GPU timer (software rasteriser): report the frame interval instead.
        ints = sorted(b["t"] - a["t"] for a, b in zip(frames, frames[1:]) if "t" in a and "t" in b and 0 < b["t"] - a["t"] < 5000)
        if not ints:
            return None
        return {"frames": len(frames), "interval_med": statistics.median(ints), "interval_mean": statistics.fmean(ints),
                "interval_p90": ints[min(len(ints) - 1, int(len(ints) * 0.9))],
                "cpu_med": statistics.median([f["cpu"] for f in frames]),
                "dc": statistics.median([f.get("dc", 0) for f in frames]),
                "mtris": statistics.median([f.get("tris", 0) for f in frames]) / 1e6, "gpu_mean": None}
    tot = [sum(f["gpu"].values()) for f in done]
    cats = {c: statistics.median([f["gpu"].get(c, 0) for f in done]) for c in ("shadow", "scene", "post")}
    ints = [b["t"] - a["t"] for a, b in zip(frames, frames[1:]) if "t" in a and "t" in b and 0 < b["t"] - a["t"] < 500]
    q = sorted(tot)
    p90 = q[min(len(q) - 1, int(len(q) * 0.9))]
    med = statistics.median(tot)
    shadow_frames = sum(1 for f in done if f["calls"].get("shadow"))
    return {
        "frames": len(frames),
        "gpu_med": med,
        "gpu_p90": p90,
        "gpu_mean": statistics.fmean(tot),
        "cats": cats,
        "cpu_med": statistics.median([f["cpu"] for f in done]),
        "interval_med": statistics.median(ints) if ints else None,
        "shadow_frames": shadow_frames / len(done),
        "mpx": statistics.median([f.get("px", 0) for f in done]) / 1e6 if "px" in done[0] else None,
        "dc": statistics.median([f.get("dc", 0) for f in done]),
        "mtris": statistics.median([f.get("tris", 0) for f in done]) / 1e6,
        "est_ms": statistics.fmean(tot) * factor,
        "est_p90": p90 * factor,
    }


def fmt(name, s):
    if not s:
        return f"  {name:<10} no complete GPU samples"
    if s.get("gpu_mean") is None:
        return (f"  {name:<10} n={s['frames']:<4} frame interval mean {s['interval_mean']:6.1f} med {s['interval_med']:6.1f} p90 {s['interval_p90']:6.1f} ms"
                f" (~{1000 / s['interval_mean']:4.1f} fps) CPU {s['cpu_med']:5.2f} dc {s['dc']:.0f} {s['mtris']:.1f}Mtri")
    c = s["cats"]
    mpx = f" {s['mpx']:.2f}Mpx" if s.get("mpx") else ""
    return (
        f"  {name:<10} n={s['frames']:<4} GPU mean {s['gpu_mean']:5.2f} med {s['gpu_med']:5.2f} p90 {s['gpu_p90']:5.2f} ms"
        f" [shadow {c['shadow']:4.2f} scene {c['scene']:4.2f} post {c['post']:4.2f}] (shadow re-render {s['shadow_frames'] * 100:3.0f}% of frames)"
        f" CPU {s['cpu_med']:5.2f}{mpx} dc {s['dc']:.0f} {s['mtris']:.1f}Mtri | iGPU est. {s['est_ms']:5.1f} ms (~{1000 / max(s['est_ms'], 1):4.0f} fps) p90 {s['est_p90']:5.1f}"
    )


def bench_profile(br, base_url, profile, args, out_dir):
    W, H = map(int, args.size.split("x"))
    page = br.new_page(viewport={"width": W, "height": H}, device_scale_factor=args.dpr)
    if args.cpu_throttle > 1:
        # Slows the page's main thread only (JS, three.js scene traversal and WebGL call
        # submission); the GPU process and its driver are not throttled.
        page.context.new_cdp_session(page).send("Emulation.setCPUThrottlingRate", {"rate": args.cpu_throttle})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda e: errs.append(e.text) if e.type == "error" else None)
    name, _, qset = profile.partition("+")
    params = {"quality": name, "debug": "1"}
    if qset:
        params["qset"] = qset
    page.goto(with_query_params(base_url, **params), timeout=120000)
    page.wait_for_function(
        'window.alpine?.ready || document.querySelector("#loading")?.getAttribute("role")==="alert"',
        timeout=300000, polling=200,
    )
    if not page.evaluate("Boolean(window.alpine?.ready)"):
        raise RuntimeError(f"{profile}: scene failed to load: {errs}")
    page.evaluate("alpine.whenFullReady()")
    page.wait_for_function("alpine.stage2Ready", timeout=300000, polling=200)
    page.wait_for_timeout(1000)
    page.evaluate('document.getElementById("chrome").hidden = true')
    if not page.evaluate(PROBE_JS):
        print("  EXT_disjoint_timer_query_webgl2 unavailable: no GPU timings", flush=True)
    pin_motion_scale(page, args.dynamic)
    diag = page.evaluate("alpine.diagnostics()")
    result = {"profile": profile, "quality": diag["quality"], "pixelRatio": diag["pixelRatio"], "scenarios": {}}
    print(f"{profile[:90]}: quality={diag['quality']} pixelRatio={diag['pixelRatio']} motionScale={page.evaluate('alpine.loop.resolution.scale'):.2f}", flush=True)
    for sc in args.scenarios:
        if sc == "flights":
            run_flights(page)
        elif sc == "walk":
            # Rue principale du chef-lieu, at eye height, walking towards the church.
            free_walk(page, [-95, 1.7, 215], [-20, 2.5, 140], args.seconds)
        elif sc == "overfly":
            free_walk(page, [260, 150, 420], [-40, 20, 60], args.seconds)
        elif sc == "still":
            rows = run_still(page, out_dir, args.label.get(profile) or profile.partition("+")[0])
            frames = [f for _, fr in rows for f in fr]
            s = summarise(frames, args.gpu_factor)
            result["scenarios"]["still"] = s
            result["still_views"] = {n: summarise(fr, args.gpu_factor) for n, fr in rows}
            print(fmt("still", s), flush=True)
            continue
        page.evaluate("__bench.flush()")
        frames = page.evaluate("__bench.take()")
        moving = [f for f in frames if f["moving"]]
        s = summarise(moving or frames, args.gpu_factor)
        result["scenarios"][sc] = s
        print(fmt(sc, s), flush=True)
    result["errors"] = errs[:5]
    page.close()
    return result


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("target", nargs="?", default="dist/")
    ap.add_argument("--profiles", default="pc-high,pc-office",
                    help='comma list (or "|" list when overrides hold commas); name+{"field":value} overrides fields (?qset=)')
    ap.add_argument("--repeat", type=int, default=1, help="run the profile list this many times, interleaved")
    ap.add_argument("--scenarios", default="flights,walk,overfly,still")
    ap.add_argument("--size", default="1536x754", help="CSS viewport (default: a maximised 1920x1080 laptop at 125 %%)")
    ap.add_argument("--dpr", type=float, default=1.25)
    ap.add_argument("--seconds", type=float, default=4.0)
    ap.add_argument("--gpu-factor", type=float, default=11.3)
    ap.add_argument("--dynamic", action="store_true", help="keep the loop's dynamic motion resolution")
    ap.add_argument("--angle", default="d3d11", help="ANGLE backend: d3d11 (GPU), swiftshader or warp (software)")
    ap.add_argument("--cpu-throttle", type=float, default=1.0, help="CDP CPU throttling rate of the page")
    ap.add_argument("--labels", default=None, help="comma list of capture/summary names, in --profiles order")
    ap.add_argument("--out", default=None, help="directory for still captures")
    ap.add_argument("--json", default=None)
    args = ap.parse_args(argv)
    args.scenarios = [s.strip() for s in args.scenarios.split(",") if s.strip()]
    # Optional capture names: --labels "old-office,pc-high,..." in --profiles order.
    names = [p.strip() for p in args.profiles.split("|" if "|" in args.profiles else ",") if p.strip()]
    labels = [s.strip() for s in (args.labels or "").split(",")]
    args.label = {n: (labels[i] if i < len(labels) and labels[i] else None) for i, n in enumerate(names)}
    out_dir = Path(args.out) if args.out else None
    if out_dir:
        out_dir.mkdir(parents=True, exist_ok=True)
    results = []
    with open_target_url(args.target) as base_url, sync_playwright() as pw:
        br = pw.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=[f"--use-angle={args.angle}", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"],
        )
        profiles = [p.strip() for p in args.profiles.split("|" if "|" in args.profiles else ",") if p.strip()]
        for _ in range(args.repeat):
            for profile in profiles:
                results.append(bench_profile(br, base_url, profile, args, out_dir))
        br.close()
    if args.json:
        Path(args.json).write_text(json.dumps(results, indent=1))
    # Summary over the repeats: mean GPU ms per scenario (and the scene-pass draw calls).
    print("\nsummary (GPU mean ms over repeats; iGPU est. fps)")
    names = list(dict.fromkeys(r["profile"] for r in results))
    for name in names:
        runs = [r for r in results if r["profile"] == name]
        cells = []
        for sc in args.scenarios:
            vals = [r["scenarios"][sc]["gpu_mean"] for r in runs if r["scenarios"].get(sc) and r["scenarios"][sc]["gpu_mean"] is not None]
            ivals = [r["scenarios"][sc]["interval_mean"] for r in runs if r["scenarios"].get(sc) and r["scenarios"][sc]["gpu_mean"] is None]
            if ivals:
                m = statistics.fmean(ivals)
                cells.append(f"{sc} {m:6.1f} ms/frame ({1000 / m:4.1f} fps)")
            elif vals:
                m = statistics.fmean(vals)
                cells.append(f"{sc} {m:5.2f} ({1000 / (m * args.gpu_factor):3.0f})")
        print(f"  {(args.label.get(name) or name)[:40]:<40} " + " | ".join(cells))
    for r in results:
        if r["errors"]:
            print(f"{r['profile']} errors: {r['errors']}")


if __name__ == "__main__":
    main()
