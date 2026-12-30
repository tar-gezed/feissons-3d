// Site of GitHub Pages: the main branch at the root, every feature branch (feat/*) under preview/<name>/, and a page
// that lists them. Pages replaces the whole site at each deployment, so all of it is built together. The branches are
// read from origin/* as last fetched (deploy-pages.yml fetches them).
//   node scripts/build-pages.mjs --out site --base /feissons-3d/ --main master [--pushed feat/photoreal]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Pages accepts 1 GB, one build weighs about 100 MB: the latest feature branches only.
const MOST = 5;
const option = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const out = path.resolve(option("out", "site")), base = option("base", "/"), main = option("main", "master"), pushed = option("pushed", "");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const slug = (branch) => branch.replace(/^feat\//, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function build(branch, target, urlBase) {
  const tree = fs.mkdtempSync(path.join(os.tmpdir(), "pages-"));
  git("worktree", "add", "--force", "--detach", tree, `refs/remotes/origin/${branch}`);
  try {
    const run = (command) => execFileSync(command, { cwd: tree, shell: true, stdio: "inherit", env: { ...process.env, VITE_BASE: urlBase } });
    run("npm ci --no-audit --no-fund");
    run("npm run build");
    fs.cpSync(path.join(tree, "dist"), target, { recursive: true });
  } finally {
    git("worktree", "remove", "--force", tree);
  }
}

// A preview stays out of the search engines and never passes for the site itself.
function markPreview(dir) {
  const file = path.join(dir, "index.html");
  const page = fs.readFileSync(file, "utf8").replace(/<meta name="robots"[^>]*>/, "").replace(/<link rel="canonical"[^>]*>/, "");
  fs.writeFileSync(file, page.replace("<head>", '<head>\n<meta name="robots" content="noindex, nofollow">'));
  for (const name of ["robots.txt", "sitemap.xml"]) fs.rmSync(path.join(dir, name), { force: true });
}

function listing(previews) {
  const items = previews.map(({ branch, name, date, subject }) =>
    `<li><a href="./${name}/">${escape(branch)}</a><small>${escape(date)} · ${escape(subject)}</small></li>`).join("\n");
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Feissons 3D : versions d'essai</title>
<style>body{font:18px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;color:#222;background:#f6f4ef}
ul{list-style:none;padding:0}li{margin:.75rem 0}a{display:block;padding:.9rem 1rem;border-radius:.6rem;background:#2f5d46;color:#fff;text-decoration:none}
small{display:block;margin:.3rem .2rem;color:#555}p a{display:inline;padding:0;background:none;color:#2f5d46;text-decoration:underline}</style></head>
<body><h1>Versions d'essai</h1><ul>
${items || "<li>Aucune pour l'instant.</li>"}
</ul><p><a href="../">Site principal</a></p></body></html>
`;
}

fs.rmSync(out, { recursive: true, force: true });
build(main, out, base);

const branches = git("for-each-ref", "--sort=-committerdate", "--format=%(refname:lstrip=3)", "refs/remotes/origin/feat/").split("\n").filter(Boolean);
const previews = [];
for (const branch of branches.slice(0, MOST)) {
  const name = slug(branch), dir = path.join(out, "preview", name);
  if (previews.some((p) => p.name === name)) throw new Error(`Two branches share the address preview/${name}/`);
  try {
    build(branch, dir, `${base}preview/${name}/`);
    markPreview(dir);
  } catch (error) {
    // Another branch that no longer builds must not stop this deployment.
    if (branch === pushed) throw error;
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`::warning::${branch} does not build, left out: ${error.message}`);
    continue;
  }
  const [date, subject] = git("log", "-1", "--format=%cs%n%s", `refs/remotes/origin/${branch}`).split("\n");
  previews.push({ branch, name, date, subject });
}
fs.mkdirSync(path.join(out, "preview"), { recursive: true });
fs.writeFileSync(path.join(out, "preview", "index.html"), listing(previews));
console.log(`Main branch and ${previews.length} preview(s): ${previews.map((p) => `${base}preview/${p.name}/`).join(", ")}`);
