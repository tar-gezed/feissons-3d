import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { defineConfig } from "vite";
import { compression, defineAlgorithm } from "vite-plugin-compression2";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(rootDir, "assets");

const MIME_TYPES = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".gz": "application/octet-stream",
  ".bin": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function walkFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full, base));
    } else if (entry.isFile()) {
      files.push({
        fullPath: full,
        relPath: path.relative(base, full).replace(/\\/g, "/"),
      });
    }
  }
  return files;
}

function createAssetsMiddleware(baseDir) {
  const baseResolved = path.resolve(baseDir);
  return (req, res, next) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(cleanUrl).replace(/^\/+/, "");
    } catch {
      res.statusCode = 400;
      res.end("Bad Request");
      return;
    }
    const resolved = path.resolve(baseResolved, decodedPath);
    if (!resolved.startsWith(baseResolved + path.sep) && resolved !== baseResolved) {
      res.statusCode = 403;
      res.end("Forbidden");
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      next();
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_TYPES[ext] || "application/octet-stream";
    res.setHeader("Content-Type", mime);
    res.setHeader("Cache-Control", "no-cache");
    // NEVER set Content-Encoding: gzip on .json.gz / .rg.gz so DecompressionStream('gzip') receives raw gzip bytes
    fs.createReadStream(resolved).pipe(res);
  };
}

function feissonsAssetsPlugin() {
  let resolvedOutDir = path.join(rootDir, "dist");
  return {
    name: "feissons-assets",
    configResolved(config) {
      resolvedOutDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      const basePrefix = server.config.base.endsWith("/") ? server.config.base : `${server.config.base}/`;
      server.middlewares.use(`${basePrefix}assets`, createAssetsMiddleware(assetsDir));
    },
    configurePreviewServer(server) {
      const basePrefix = server.config.base.endsWith("/") ? server.config.base : `${server.config.base}/`;
      server.middlewares.use(`${basePrefix}assets`, createAssetsMiddleware(path.join(resolvedOutDir, "assets")));
    },
    generateBundle() {
      for (const { fullPath, relPath } of walkFiles(assetsDir)) {
        this.emitFile({
          type: "asset",
          fileName: `assets/${relPath}`,
          source: fs.readFileSync(fullPath),
        });
      }
    },
  };
}

function computeMetadataHash() {
  const metaPath = path.join(assetsDir, "data", "metadata.json");
  if (!fs.existsSync(metaPath)) return "";
  return crypto.createHash("sha256").update(fs.readFileSync(metaPath)).digest("hex").slice(0, 10);
}

export default defineConfig(() => {
  const plugins = [feissonsAssetsPlugin()];
  if (process.env.VITE_PRECOMPRESS === "1") {
    plugins.push(
      compression({
        algorithms: [
          "gzip",
          defineAlgorithm("brotliCompress", {
            params: { [zlib.constants.BROTLI_PARAM_LGWIN]: 24 },
          }),
        ],
        include: /\.(html|xml|css|json|js|mjs|svg|yaml|yml|toml|bin)$/i,
        exclude: [/\.(gz|br|png|jpe?g|webp)$/i],
        deleteOriginalAssets: false,
      })
    );
  }
  return {
    base: process.env.VITE_BASE || "./",
    publicDir: "public",
    define: {
      __METADATA_HASH__: JSON.stringify(computeMetadataHash()),
    },
    plugins,
    worker: {
      format: "es",
    },
    build: {
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          entryFileNames: "chunks/[name]-[hash].js",
          chunkFileNames: "chunks/[name]-[hash].js",
          assetFileNames: "chunks/[name]-[hash][extname]",
          manualChunks(id) {
            if (id.includes("node_modules/three") || id.includes("node_modules\\three")) {
              return "three";
            }
          },
        },
      },
    },
  };
});
