# Feissons-3D

Interactive Three.js (`0.179.1`) 3D web reconstruction of **Feissons-sur-Salins** (Savoie, France), built from IGN terrain and BD TOPO data, Savoie PCRS 5 cm orthophotos, LiDAR HD roof profiles, and Street View street-level references.

## Key Features

- **Real Alpine Relief & Multi-LOD Terrain (`src/world/`, `assets/terrain/`)** — Streamed binary terrain patches (`grad` codec) with pre-baked alpine shadow/horizon and valley AO maps, micro-relief, pasture, scree, and `road` detail textures blended through custom GLSL shaders (`src/shaders/`).
- **Surveyed & Procedural Village Architecture (`src/buildings/`)** — 176 detailed village buildings (plus 8,453 context buildings), barns, chapels, fountains, retaining walls, and stone/timber `facade` compositions paired with LiDAR-reconstructed `roof` meshes (`src/buildings/roofs.js`), analytic vertex ambient occlusion (`bakeArchitectureAO`), and calibrated PBR materials (`src/materials/`).
- **Instanced Alpine Forest & Ground Cover (`src/foliage/`)** — Over 137,000 trees rendered via `InstancedMesh` LOD batches (`treeFade.glsl`, spherical crown normals, cutout LOD0 + detailed LOD1 with `alphaToCoverage` + `uA2c` on still `msaa4` frames) plus roadside props, boulders, and vegetation.
- **Responsive Quality Scaling (`src/core/quality.js`)** — Automatic GPU/viewport profile selection across five tiers (`pc-high`, `pc-office`, `phone-high`, `phone-mid`, `phone-low`) controlling pixel ratio caps, `lod` thresholds, `shader` complexity, GTAO/Contact Shadows, and `post`-processing passes (`src/core/postprocessing.js`).
- **Non-Blocking Worker Loading (`src/workers/`)** — Dedicated Web Workers (`terrainWorker.js`, `forestWorker.js`) decode terrain and tree binary payloads off the main thread while `#loading` animates an Alpine ridge profile and altimeter.
- **Portable Static Output & GitHub Pages CI (`.github/workflows/deploy-pages.yml`)** — Vite bundles chunks and `.gz`/`.br` precompressed payloads into `dist/` with configurable `VITE_BASE`.

## Quick Start

Requires **Node.js 20+** (or 22 LTS) and Python 3 (only for optional `scripts/` and `tools/` audits).

```sh
npm install
npm run dev      # Local dev server with HMR (http://127.0.0.1:5173/)
npm run build    # Production bundle + compressed assets into dist/
npm run preview  # Preview dist/ locally (http://127.0.0.1:4173/)
```

### Quality Profiles via URL

Append `?quality=<profile>` to force a specific preset defined in [`src/core/quality.js`](src/core/quality.js):

- **Desktop:** `pc-high` (alias `desktop`), `pc-office`
- **Mobile:** `phone-high`, `phone-mid`, `phone-low` (alias `mobile`)

## Controls & Runtime API

- **Viewpoint presets (`1`–`9`):** Smooth camera flights across nine curated viewpoints (`#chrome` HUD bar).
- **Free camera:** `W` / `A` / `S` / `D`, `Z` / `Q` / `S` / `D`, or arrow keys to move; `PageUp` / `PageDown` for altitude; `Shift` to boost speed; mouse drag to look/orbit (right-click + drag or `Shift` + drag to pan); scroll wheel to zoom; `Esc` to exit free camera / interrupt a flight / close `#credits`; `H` to toggle HUD visibility.
- **Overlays:** Live `#geographic-labels` bearing/altitude readout and `#credits` attribution dialog.
- **Automation (`window.alpine`):** `ready`, `stage2Ready`, `whenFullReady`, `setView`, `pose`, `capture`, `render`, `ground`, `camera`, `renderer`, `scene`, `geo`, and `diagnostics` expose deterministic camera control, Stage 2 completion, and telemetry (`stageGroup.children[0..3]`: landscape, architecture, foliage, groundCover).

For full control details and camera coordinates, see the [User & Viewer Guide](docs/user-guide.md).

## Project Structure

```text
Feissons-3D/
├── index.html                  # App shell, #loading SVG overlay, #chrome HUD, #credits dialog
├── vite.config.js              # Base path (VITE_BASE), asset copy, gzip/Brotli compression
├── package.json                # Runtime dependencies (three@0.179.1) & dev/build/preview scripts
├── src/
│   ├── main.js                 # Bootstrap, worker orchestration, stageGroup assembly, window.alpine
│   ├── core/                   # quality.js, loop.js, postprocessing.js, camera.js, flights.js, controls.js, renderer.js, utils.js
│   ├── world/                  # terrain.js, terrainMath.js, grids.js, edits.js, transport.js, sky.js, lighting.js, environment.js, labels.js
│   ├── buildings/              # builder.js, roofs.js, batch.js, primitives.js, context.js, landmarks/, facades/
│   ├── foliage/                # trees.js, treeGeometry.js (instanced forest & crown LOD)
│   ├── materials/              # materials.js PBR texture loading & GLSL material hooks
│   ├── shaders/                # Custom GLSL vertex/fragment/chunk programs
│   ├── workers/                # workerPool.js, terrainWorker.js, forestWorker.js
│   └── ui/                     # loading.js, chrome.js, credits.js
├── assets/                     # Binary terrain/data payloads & baked WebP textures
├── docs/                       # Detailed architecture, user, and maintenance guides
├── scripts/                    # Offline asset baking & Brotli budget audit (build_assets.py)
├── tools/
│   ├── perf/                   # fingerprint.py, ab_compare.py, phone_flights.py, split_roof_meshes.py
│   └── review/                 # surfaces.py, probe.py, shoot.py, compare.py, structural audits
└── .github/workflows/          # GitHub Pages CI deployment (deploy-pages.yml)
```

## Documentation

- [**Architecture Overview**](docs/architecture.md) — Module responsibilities, `stageGroup` contract, shaders, `lod`, `post` pipeline, and worker streaming.
- [**User & Viewer Guide**](docs/user-guide.md) — Controls, `#loading` lifecycle, quality profiles, and `window.alpine` API reference.
- [**Maintenance, Tooling & Deployment**](docs/maintenance.md) — Adding features, updating every 3D world subsystem, tuning performance & visuals, GitHub Pages `VITE_BASE` deployment, and QA workflows.
- [**Web Workers**](src/workers/README.md) — Off-thread `terrainWorker.js` and `forestWorker.js` pool design.

## GitHub Pages Deployment

Builds default to `base: "./"` for portable relative paths inside `dist/`. The workflow in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) automatically builds `dist/` with `VITE_BASE="/${{ github.event.repository.name }}/"` and publishes it to **GitHub Pages** on pushes to `main`. See [GitHub Pages Deployment](docs/maintenance.md#github-pages-deployment) for local subpath testing instructions.

## Audits & Benchmarking

```sh
python scripts/build_assets.py --audit-dist
python tools/review/surfaces.py --check --target dist/
python tools/review/probe.py --target dist/ "alpine.diagnostics()"
python tools/perf/fingerprint.py dist/
python tools/perf/ab_compare.py Feissons-sur-Salins.html dist/ desktop 1920x1080 1.65
```

See [Maintenance, Tooling & Deployment](docs/maintenance.md#qa-and-review-tooling) for full verification workflows.
