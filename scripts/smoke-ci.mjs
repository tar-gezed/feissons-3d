import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".gz": "application/octet-stream",
  ".bin": "application/octet-stream",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function startStaticServer(dir) {
  const baseResolved = path.resolve(dir);
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    let relPath;
    try {
      relPath = decodeURIComponent(cleanUrl).replace(/^\/+/, "");
    } catch {
      res.statusCode = 400;
      res.end("Bad Request");
      return;
    }
    let filePath = path.resolve(baseResolved, relPath || "index.html");
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    if (!filePath.startsWith(baseResolved + path.sep) && filePath !== baseResolved) {
      res.statusCode = 403;
      res.end("Forbidden");
      return;
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.statusCode = 404;
      res.end("Not Found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

async function main() {
  if (!fs.existsSync(path.join(distDir, "index.html"))) {
    throw new Error("dist/index.html missing; run npm run build first.");
  }

  const { chromium } = await import("playwright");
  const { server, url } = await startStaticServer(distDir);
  const launchOpts = {
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
  };
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    launchOpts.executablePath = process.env.CHROME_PATH;
    launchOpts.args = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
  }

  const browser = await chromium.launch(launchOpts);
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    page.on("requestfailed", (req) => errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText})`));
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`);
    });

    await page.goto(url, { timeout: 120000 });
    await page.waitForFunction(
      () => Boolean(globalThis.alpine?.ready && globalThis.alpine?.stage2Ready),
      null,
      { timeout: 120000, polling: 200 }
    );

    const check = await page.evaluate(() => ({
      ready: globalThis.alpine?.ready,
      stage2Ready: globalThis.alpine?.stage2Ready,
      hasRenderer: globalThis.alpine?.renderer !== undefined,
      hasScene: globalThis.alpine?.scene !== undefined,
      view: globalThis.alpine?.view?.(),
      viewsCount: globalThis.alpine?.views?.()?.length ?? 0,
      diag: globalThis.alpine?.diagnostics?.(),
    }));

    if (!check.ready || !check.stage2Ready) {
      throw new Error(`Scene failed readiness check: ${JSON.stringify(check)}`);
    }
    if (check.hasRenderer || check.hasScene) {
      throw new Error(`Internal handles leaked without ?debug: ${JSON.stringify(check)}`);
    }
    if (check.viewsCount !== 9 || check.view !== "panorama") {
      throw new Error(`Unexpected view helpers: ${JSON.stringify(check)}`);
    }
    if (errors.length) {
      throw new Error(`Smoke errors detected:\n${errors.join("\n")}`);
    }

    console.log("Smoke CI passed:", JSON.stringify(check));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
