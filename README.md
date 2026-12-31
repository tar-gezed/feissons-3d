# Feissons-3D

Interactive Three.js (`0.179.1`) 3D web reconstruction of **Feissons-sur-Salins** (Savoie, France), built from IGN terrain and BD TOPO data, Savoie PCRS 5 cm orthophotos, LiDAR HD roof profiles, and Street View street-level references.

## Key Features

- **Real Alpine Relief & Multi-LOD Terrain (`src/world/`, `assets/terrain/`)** — Streamed gzip-compressed binary terrain patches (`*.bin.gz`, `grad` codec, native browser `DecompressionStream('gzip')`) with pre-baked alpine shadow/horizon and valley AO maps, micro-relief, pasture, scree, and `road` detail textures blended through custom GLSL shaders (`src/shaders/`).
- **Fixed-Sun Shadows, Precomputed (`src/world/lighting.js`, `src/world/sunBake.js`)** — The sun never moves: buildings and trees cast shadows through three fixed cascades rendered once (plus a detail cascade following the camera focus), and the ground reads a sun-visibility atlas baked at load for the village, its surroundings, La Salette, the Croix de Feissons and the pierre à cupules. **After any terrain, building, tree or sun change, the precomputed shadows must be regenerated and checked** ([mandatory checklist](docs/maintenance.md#precomputed-lighting--shadows--mandatory-check), enforced in part by `npm test`).
- **Surveyed & Procedural Village Architecture (`src/buildings/`)** — 176 detailed village buildings (plus 8,453 context buildings), barns, chapels, fountains, retaining walls, and stone/timber `facade` compositions paired with LiDAR-reconstructed `roof` meshes (`src/buildings/roofs.js`), analytic vertex ambient occlusion (`bakeArchitectureAO`), and calibrated PBR materials (`src/materials/`).
- **Alpine Forest, Meadows & Flowers (`src/foliage/`)** — Over 137,000 trees path-traced in Blender (`bakedTrees.js`: models close by, impostors beyond), 3D grass (`grass.js`), and the flowers of the village modelled petal by petal (`flowers.js`), on every quality profile.
- **Responsive Quality Scaling (`src/core/quality.js`, `src/core/loop.js`)** — Automatic GPU/viewport profile selection across nine tiers (`pc-ultra`, `pc-high`, `pc-mid`, `pc-office`, `pc-low`, `phone-ultra`, `phone-high`, `phone-mid`, `phone-low`), chosen from a GPU throughput score (corrected for screen pixels on desktops; measured by a short GPU probe (≈ 0.8 s on the first visits) when the browser hides the GPU's name, as Brave and Safari on iOS do), plus a runtime adaptive quality governor (`createQualityGovernor`) that steps down smoothly on sustained frame overruns and climbs back when the GPU is free again, alongside dynamic monitor DPI detection (`matchMedia` DPR watcher).
- **Resilient Worker Loading, Retries & Code Splitting (`src/workers/`, `src/world/fetchBinary.js`)** — Dedicated Web Workers (`terrainWorker.js`, `forestWorker.js`) fetch and decompress `.bin.gz` payloads off the main thread via `fetchWithRetry` + `DecompressionStream('gzip')`, terminate cleanly upon Stage 2 completion (`pool.terminate()`), surface a non-blocking French retry toast (`#stage2-toast`) on transient failures, and lazy-load heavy `facades/*` & `landmarks/*` chunks.
- **Lean Static Output & CI (`.github/workflows/ci.yml`, `deploy-pages.yml`)** — Vite builds lean `dist/` (~134 MB on disk for all the profiles together, ceiling 150 MB; optional `.gz`/`.br` sidecars via `VITE_PRECOMPRESS=1`), verified by ESLint, Vitest unit tests, asset budget audit, and headless Playwright smoke checks.

## Quick Start

Requires **Node.js 20.19+ / 22.12+** (see `engines` in `package.json`) and Python 3 (only for optional `scripts/` and `tools/` audits).

```sh
npm install
npm run dev          # Local dev server with HMR (http://localhost:5173/)
npm run build        # Production bundle + compressed assets into dist/
npm run preview      # Preview dist/ locally (http://localhost:4173/)
npm run lint         # ESLint check
npm test             # Vitest unit tests (tests/unit/)
npm run audit:assets # Verify dist/ disk/wire budget & SHA-256 assetHashes
```

### Quality Profiles via URL

Append `?quality=<profile>` to force a specific preset defined in [`src/core/quality.js`](src/core/quality.js):

- **Desktop:** `pc-ultra`, `pc-high` (alias `desktop`), `pc-mid`, `pc-office`, `pc-low`
- **Mobile:** `phone-ultra` (the `pc-high` rendering, for Snapdragon 8 Elite / Dimensity 9400-class phones), `phone-high`, `phone-mid`, `phone-low` (alias `mobile`)

Append `?bench` to measure the current machine across the profiles of its ladder (desktop or phone) (the page reloads once per profile and ends with a table and JSON to copy).

## Controls & Runtime API

- **Viewpoint presets (`1`–`9`):** Smooth camera flights across nine curated viewpoints (`#chrome` HUD bar).
- **Free camera:** `W` / `A` / `S` / `D`, `Z` / `Q` / `S` / `D`, or arrow keys to move; `PageUp` / `PageDown` for altitude; `Shift` to boost speed; mouse drag to look/orbit (right-click + drag or `Shift` + drag to pan); scroll wheel to zoom; `Esc` to exit free camera / interrupt a flight / close `#credits`; `H` to toggle HUD visibility.
- **Overlays:** Live `#geographic-labels` bearing/altitude readout and `#credits` attribution dialog.
- **Automation (`window.alpine`):** Public API (`ready`, `stage2Ready`, `whenFullReady`, `setView`, `view`, `views`, `pose`, `capture`, `render`, `ground`, `diagnostics`) exposes deterministic camera control, Stage 2 completion, and runtime telemetry. Raw internal handles (`renderer`, `scene`, `camera`, `geo`, `treeMegas`) are exposed only in `DEV` mode or with `?debug=1`.

For full control details and camera coordinates, see the [User & Viewer Guide](docs/user-guide.md).

## Project Structure

```text
feissons-3d/
├── index.html                  # App shell, #loading SVG overlay, #chrome HUD, #credits dialog
├── vite.config.js              # Base path (VITE_BASE), __METADATA_HASH__, asset copy, optional VITE_PRECOMPRESS=1
├── package.json                # Runtime dependencies (three@0.179.1) & dev/build/preview scripts
├── src/                        # Single source of truth (modular ES modules + GLSL)
│   ├── main.js                 # Bootstrap, worker orchestration, stageGroup assembly, window.alpine
│   ├── core/                   # quality.js, loop.js, postprocessing.js, threeCompat.js, camera.js, flights.js, controls.js, renderer.js, utils.js
│   ├── world/                  # terrain.js, terrainMath.js, grids.js, fetchBinary.js, edits.js, transport.js, sky.js, lighting.js, environment.js, labels.js
│   ├── buildings/              # builder.js, roofs.js, batch.js, primitives.js, context.js, landmarks/, facades/
│   ├── foliage/                # bakedTrees.js, grass.js, flowers.js, forestLayout.js, gardenShrubs.js
│   ├── materials/              # materials.js PBR texture loading & GLSL material hooks
│   ├── shaders/                # Custom GLSL vertex/fragment/chunk programs
│   ├── workers/                # workerPool.js, terrainWorker.js, forestWorker.js
│   └── ui/                     # loading.js, chrome.js, credits.js, stage2Toast.js
├── assets/                     # Single source of truth data: .bin.gz terrain/entity payloads, metadata.json, .webp textures
├── docs/                       # Detailed architecture, user, and maintenance guides
├── scripts/                    # Offline asset baking, .bin.gz packing, SHA-256 hashing & wire audit (build_assets.py)
├── tools/
│   ├── perf/                   # fingerprint.py, ab_compare.py, first_flight.py, phone_flights.py
│   └── review/                 # surfaces.py, probe.py, shoot.py, compare.py, structural audits (default: dist/ & assets/)
├── Feissons-sur-Salins.html    # Frozen historical monolith archive (read-only reference; never edit for new fixes)
└── .github/workflows/          # GitHub Pages CI deployment (deploy-pages.yml)
```

## Documentation

- [**Architecture Overview**](docs/architecture.md) — Module responsibilities, `stageGroup` contract, shaders, `lod`, `post` pipeline, and worker streaming.
- [**User & Viewer Guide**](docs/user-guide.md) — Controls, `#loading` lifecycle, quality profiles, and `window.alpine` API reference.
- [**Maintenance, Tooling & Deployment**](docs/maintenance.md) — Adding features, updating every 3D world subsystem, tuning performance & visuals, GitHub Pages `VITE_BASE` deployment, and QA workflows.
- [**Web Workers**](src/workers/README.md) — Off-thread `terrainWorker.js` and `forestWorker.js` pool design.

## Single Source of Truth & Frozen Archive

`src/` + `assets/` is the **single source of truth** for all runtime code, shaders, terrain, architecture, and textures. `Feissons-sur-Salins.html` is retained strictly as a **frozen historical archive** for baseline comparisons (`ab_compare.py`, `fingerprint.py`) and source extraction (`--rebuild-surfaces`). Never edit `Feissons-sur-Salins.html` for new features or fixes; preserve an archive tag when merging:

```sh
git tag archive/monolith-v1
```

## GitHub Pages Deployment

Builds default to `base: "./"` for portable relative paths inside `dist/`. The workflow in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) automatically builds `dist/` with `VITE_BASE="/${{ github.event.repository.name }}/"` and publishes it to **GitHub Pages** on pushes to `master` or `main` (and via manual `workflow_dispatch`). Feature branches (`feat/*`) are published beside it, each at its own address: `https://tar-gezed.github.io/feissons-3d/preview/<name>/`.

To configure the GitHub `origin` remote and trigger deployment (`https://tar-gezed.github.io/feissons-3d/`):

```sh
git remote add origin https://github.com/tar-gezed/feissons-3d.git
git push -u origin master   # or: git push -u origin main
```

In your GitHub repository, set **Settings -> Pages -> Build and deployment -> Source** to **GitHub Actions**. See [GitHub Pages Deployment](docs/maintenance.md#github-pages-deployment) and [User & Viewer Guide](docs/user-guide.md#deploying-to-github-pages) for subpath verification instructions.

## External Reference Media (Outside Git)

Private and non-redistributable visual verification archives (Street View panoramas `street-view2/`, drone photographs `drone-feissons-et-maison/`, surface comparison plates `comparatifs-surfaces/`, and miscellaneous captures `autres-images/`) are **excluded from Git** and stored locally in a sibling directory next to the repository:

```text
../Feissons-3D-external-data/
├── street-view2/               # Local Street View captures & web exports
├── drone-feissons-et-maison/   # Local DJI drone photos
├── comparatifs-surfaces/       # Local comparison collages & plates
└── autres-images/              # Miscellaneous local reference images
```

- The modular application (`src/` + `assets/`) and GitHub Pages build (`dist/`) are 100% self-contained and require **none** of these external files.
- Local review tools (`tools/review/common.py`, `tools/review/drone.py`) automatically look in `../Feissons-3D-external-data/` (or `$FEISSONS_EXTERNAL_DATA` if set).

## Audits & Benchmarking

```sh
python scripts/build_assets.py --audit-dist
python tools/review/surfaces.py --check
python tools/review/probe.py "alpine.diagnostics()"
python tools/perf/fingerprint.py dist/
python tools/perf/ab_compare.py Feissons-sur-Salins.html dist/ desktop 1920x1080 1.65
```

See [Maintenance, Tooling & Deployment](docs/maintenance.md#qa-and-review-tooling) for full verification workflows.
