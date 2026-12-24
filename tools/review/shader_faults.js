// Runs before the page and reports on the console, as errors, the shaders a browser refuses. Three.js says nothing of them
// here (its own check is off, it slows the loading down): what they draw is missing, or drawn with the program used before.
//   - Textures: Chrome counts those a shader declares, read or not, since version 161, and refuses it above 16 (the ground of
//     Feissons, 25 December 2026). Such a shader is made to fail here as well, whatever the version of this browser.
//   - Programs that do not compile or link, with the message of the compiler (the far grass, the same day).
(() => {
  const LIMIT = 16;
  const directive = /^\s*#\s*(ifdef|ifndef|if|elif|else|endif|define|undef)\b\s*(.*)$/;
  const samplers = /uniform\s+(?:(?:highp|mediump|lowp)\s+)?[iu]?sampler\w+\s+([^;]+);/g;

  /** The lines of a shader left by its preprocessor directives, and its macros. */
  function preprocess(source) {
    const macros = new Map(), branches = [], kept = [];
    const active = () => branches.every((branch) => branch.on);
    const holds = (text) => {
      let expression = text.replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g, (_, a, b) => (macros.has(a ?? b) ? "1" : "0"));
      for (let depth = 0; depth < 6; depth++) expression = expression.replace(/[A-Za-z_]\w*/g, (name) => macros.get(name) || "0");
      return Boolean(Function(`return (${expression})`)());
    };
    for (const line of source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").replace(/\\\n/g, "").split("\n")) {
      const [, word, rest] = line.match(directive) ?? [];
      const branch = branches.at(-1);
      if (!word) active() && kept.push(line);
      else if (word === "ifdef" || word === "ifndef" || word === "if") {
        const parent = active();
        const on = parent && (word === "if" ? holds(rest) : macros.has(rest.trim()) === (word === "ifdef"));
        branches.push({ on, done: on || !parent });
      } else if (word === "elif" || word === "else") {
        branch.on = !branch.done && (word === "else" || holds(rest));
        branch.done ||= branch.on;
      } else if (word === "endif") branches.pop();
      else if (active()) {
        const [, name, , value] = rest.match(/^(\w+)(\([^)]*\))?\s*(.*)$/);
        if (word === "define") macros.set(name, value.trim());
        else macros.delete(name);
      }
    }
    return { text: kept.join("\n"), macros };
  }

  function declared(source) {
    const { text, macros } = preprocess(source), names = [];
    for (const [, list] of text.matchAll(samplers)) {
      for (const item of list.split(",")) {
        const [, name, size] = item.trim().match(/^(\w+)\s*(?:\[\s*(\w+)\s*\])?/);
        names.push(...Array(size ? Number(macros.get(size) ?? size) : 1).fill(name));
      }
    }
    return names;
  }

  const { shaderSource, useProgram } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
    const names = declared(source);
    if (names.length <= LIMIT) return shaderSource.call(this, shader, source);
    console.error(`a shader declares ${names.length} textures, ${LIMIT} at most: ${names.join(", ")}`);
    return shaderSource.call(this, shader, source + "\n#error too many textures declared\n");
  };

  const seen = new WeakSet();
  WebGL2RenderingContext.prototype.useProgram = function (program) {
    if (program && !seen.has(program)) {
      seen.add(program);
      if (!this.getProgramParameter(program, this.LINK_STATUS)) {
        const log = [this.getProgramInfoLog(program), ...this.getAttachedShaders(program).map((shader) => this.getShaderInfoLog(shader))];
        console.error(`a program is refused: ${log.join(" ").replace(/\s+/g, " ")}`);
      }
    }
    return useProgram.call(this, program);
  };
})();
