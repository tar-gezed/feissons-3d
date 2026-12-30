import { MeshBasicMaterial } from "three";
import { physical } from "../materials/materials.js";
import { groundProbe } from "./groundCheck.js";
import leafFallGLSL from "../shaders/leafFall.glsl?raw";

// ?debug=ground: tries the ground's shader with one part removed at a time and writes on the page what this device draws.
// For phones, whose console is out of reach: a screenshot is enough.
export async function showGroundReport({ renderer, scene, stageGroup, landscape, material, simplerGrounds, albedo, place, level }) {
  const gl = renderer.getContext();
  const probe = groundProbe({ renderer, scene, stageGroup, landscape, material, ...place });
  const recipe = (key, edit) => {
    const m = physical({ color: 0xffffff, roughness: 0.98 });
    m.onBeforeCompile = (shader) => {
      original.onBeforeCompile(shader);
      edit(shader);
    };
    m.customProgramCacheKey = () => "ground report " + key;
    return m;
  };
  const original = simplerGrounds.full();
  const strip = (source, start, end) => {
    const a = source.indexOf(start), b = source.indexOf(end, a);
    return a < 0 || b < 0 ? source : source.slice(0, a) + source.slice(b);
  };
  const variants = [
    ["plain colour", () => new MeshBasicMaterial()],
    ["full", () => original],
    ["full + const arrays", () => recipe("arrays", (s) => (s.fragmentShader = leafFallGLSL + s.fragmentShader))],
    ["full, no environment", () => original, { environment: null }],
    ["full, no haze", () => recipe("haze", (s) => (s.fragmentShader = s.fragmentShader.replace("outgoingLight=atmosphere(outgoingLight);", "")))],
    ["full, no roads", () => recipe("roads", (s) => (s.fragmentShader = s.fragmentShader.replaceAll("texture2D(uGroundDetail", "vec4(.5);//").replace("roadWear=roadWearAt(", "roadWear=vec3(0.);//")))],
    ["light only", () => recipe("light", (s) => (s.fragmentShader = strip(s.fragmentShader, "vec2 xz=vWorld.xz;", "#ifdef USE_COLOR_ALPHA").replace(/reflectedLight\.\w+\*=t(SunVis|ValleyAo)[^;]*;/g, "").replace(/float tValleyAo=[^;]*;|float tSunVis=[^;]*;/g, "").replace(/vec3 mr0=[\s\S]*?tMicroStrength\);/, "")))],
    ["albedo only", () => albedo()],
    ...simplerGrounds.map((make, i) => ["simpler " + (i + 1), make]),
  ];
  const lines = [];
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  lines.push(String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  lines.push(navigator.userAgent.replace(/^.*?\(/, "("));
  lines.push(
    ["MAX_TEXTURE_IMAGE_UNITS", "MAX_VERTEX_TEXTURE_IMAGE_UNITS", "MAX_VARYING_VECTORS", "MAX_FRAGMENT_UNIFORM_VECTORS", "MAX_TEXTURE_SIZE"]
      .map((k) => k.replace("MAX_", "").toLowerCase() + " " + gl.getParameter(gl[k]))
      .join(", ")
  );
  lines.push(`level in use ${level}, context ${gl.isContextLost() ? "LOST" : "ok"}`);
  const box = document.createElement("pre");
  box.style.cssText =
    "position:fixed;inset:0;z-index:9999;margin:0;padding:12px;overflow:auto;background:#0b0f0ef2;color:#fff;font:12px/1.45 monospace;white-space:pre-wrap;user-select:text";
  const show = () => (box.textContent = lines.join("\n"));
  document.body.append(box);
  while (gl.getError() !== gl.NO_ERROR);
  const environment = scene.environment;
  for (const [name, make, { environment: other = environment } = {}] of variants) {
    show();
    await new Promise((done) => setTimeout(done, 60));
    const started = performance.now();
    let line;
    try {
      const m = make();
      scene.environment = other;
      const drawn = probe(m);
      const error = gl.getError();
      const program = renderer.properties.get(m).currentProgram?.program;
      const linked = program && gl.getProgramParameter(program, gl.LINK_STATUS);
      line = `${drawn ? "OK  " : "NONE"} ${name}: ${Math.round(performance.now() - started)} ms${linked ? "" : ", NOT LINKED"}${error ? ", error 0x" + error.toString(16) : ""}`;
      if (!linked && program) {
        line += "\n  " + [gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join(" | ").slice(0, 500);
      }
    } catch (error) {
      line = `FAIL ${name}: ${String(error).slice(0, 200)}`;
    } finally {
      scene.environment = environment;
    }
    lines.push(line);
  }
  lines.push(`context ${gl.isContextLost() ? "LOST" : "ok"}`, "end");
  show();
}
