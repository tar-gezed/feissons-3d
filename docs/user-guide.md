# User & Viewer Guide

Interactive 3D viewer for the Alpine village of **Feissons-sur-Salins** (Tarentaise Valley, Savoie), featuring real terrain relief, reconstructed village facades/roofs, instanced Alpine forest, and responsive desktop/mobile quality scaling.

## Starting Locally

Requires **Node.js 20.19+ / 22.12+**.

```sh
npm run dev      # Development server with HMR on http://localhost:5173/
npm run build    # Production bundle into dist/
npm run preview  # Serve dist/ locally on http://localhost:4173/
npm run lint     # Run ESLint
npm test         # Run Vitest unit tests
```

## Deploying to GitHub Pages

The repository includes [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml), which builds `dist/` with `VITE_BASE="/${{ github.event.repository.name }}/"` and deploys to GitHub Pages whenever you push to `master` or `main` (or trigger `workflow_dispatch` manually).

1. Configure your GitHub `origin` remote (`https://github.com/tar-gezed/feissons-3d`):
   ```sh
   git remote add origin https://github.com/tar-gezed/feissons-3d.git
   ```
2. Push your default branch (`master` or `main`) to trigger the workflow (`https://tar-gezed.github.io/feissons-3d/`):
   ```sh
   git push -u origin master   # or: git push -u origin main
   ```
3. In GitHub, open **Settings -> Pages -> Build and deployment** and select **GitHub Actions** as the source.

For subpath testing locally (without overwriting `dist/`), see [Deployment & Maintenance](maintenance.md#github-pages-deployment).

## Loading Screen (`#loading`)

While terrain chunks, architecture payloads, and foliage buffers stream and initialize, the `#loading` overlay displays:

- **Ridge profile & altimeter:** Live altitude progress counter (`472 m` to `1 260 m` elevation across the `1 389 m` crest) and percentage completion.
- **Stage steps & Alpine quips:** Progressive milestone updates from payload fetch/worker parse through WebGL scene readiness (`alpine.ready` and `alpine.stage2Ready`).
- **Smooth fade-out:** Once initial rendering stabilizes, the overlay fades smoothly without blocking interaction.

## Controls & Navigation

### Viewpoint Presets (`1`–`9`)

Press number keys `1` through `9` (or click any preset button in the `#chrome` HUD) to smoothly fly the camera between nine curated viewpoints (`panorama`, `house`, `church`, `cross`, `stone`, `chapel`, `mairie`, `hall`, `vanoise`).

### Free Camera & Hotkeys

- **Move horizontally:** `W` / `A` / `S` / `D` or `Z` / `Q` / `S` / `D` (supports both QWERTY and AZERTY keyboards) and arrow keys
- **Change altitude:** `PageUp` (ascend) and `PageDown` (descend)
- **Speed boost:** Hold `Shift` while moving in free camera (`2.4x` speed multiplier)
- **Orbit / Look:** Left-click + drag (or single-finger drag on touch devices)
- **Pan:** Right-click + drag, `Shift` + left-drag, or two-finger drag on touch devices
- **Zoom / Dolly:** Mouse wheel (or pinch gesture on touch devices)
- **Exit / Interrupt (`Esc`):** Press `Esc` to exit free camera back to the previous viewpoint, interrupt an active camera flight, or close an open `#credits` dialog
- **Toggle HUD (`#chrome`):** Press `H` to show or hide the navigation chrome for unobstructed screenshots
- **Fullscreen:** Click the fullscreen button (`#fullscreen`) in the `#chrome` dock to toggle browser fullscreen mode
- **Geographic Labels (`#geographic-labels`):** Toggle `#show-places` and `#show-peaks` to display valley/summit markers alongside the live bearing and altitude readout
- **Credits (`#credits`):** Open or close the attribution dialog from `#sources` in the `#chrome` bar for IGN, LiDAR HD, PCRS Savoie, and Street View data sources

### Deep-Link URL Parameters

- `?quality=<profile>` — Force and lock a rendering profile (disables adaptive downgrade)
- `?bench` (or `?bench=pc-office,pc-low`) — Measure this machine: the page reloads itself once per profile of its ladder (`auto`, then `pc-high`, `pc-mid`, `pc-office`, `pc-low` on a computer or `phone-ultra`, `phone-high`, `phone-mid`, `phone-low` on a phone or tablet), flies the nine views, walks a village street and flies over the village (the bench moves the camera itself, also on touch screens), measures the GPU once with the probe used for masked GPUs, then shows a table (fps, frame-time p90, share of frames over 33 ms, GPU time) and the raw JSON to copy. Leave the window in front and untouched for the 4–6 minutes it takes.
- `?view=<id>` — Start directly on a named viewpoint (`panorama`..`vanoise`)
- `?pose=x,y,z,tx,ty,tz[,fov]` or `#pose=...` — Open at an exact camera pose
- `?debug` (or `?debug=1`) — Expose raw Three.js internals (`renderer`, `scene`, `camera`, `geo`, `treeMegas`) on `window.alpine` in production builds

## Quality Profiles (`?quality=...`)

Quality selection in [`src/core/quality.js`](../src/core/quality.js) automatically picks an appropriate profile based on device GPU/screen hints, or can be overridden via `?quality=` (`desktop` aliases `pc-high`; `mobile` aliases `phone-low`). On desktops the GPU named by WebGL gets a throughput score ([`src/core/gpuTier.js`](../src/core/gpuTier.js), ≈ 3DMark Time Spy Graphics / 1000), corrected for the screen's pixel count, and a runtime governor steps down the ladder `pc-ultra → pc-high → pc-mid → pc-office → pc-low` if frames stay too slow, and climbs back once they are fast again:

| Profile | Target Hardware | Key Characteristics |
|---|---|---|
| `pc-ultra` | RTX 3070+ / 40xx / 50xx, RX 6800 XT+, Arc A770 / B580, Apple M Max | `pc-high` with full tree models up to 76 m (light ones up to 280 m), a denser forest, denser and taller 3D grass up to 130 m, petals curved up to 8 m; 99 % of the frames under 12 ms at 1440p on an RTX 4060 Ti |
| `pc-high` (alias `desktop`) | Mid-range dedicated GPU (GTX 1660, RTX 2060 / 3060 / 4050 Laptop, RX 6600, Apple M Pro) | `pixelRatio: 1.65`, shadow clipmap `4096`/`4096`/`2048` following the camera, sun bake `8192x4096`, `terrainShaderMode: "full"`, 3D grass up to 90 m, `msaa4` + still GTAO/Contact Shadows, full `lod` distances (`treeFar: 10000`) |
| `pc-mid` | GTX 1650 / 1060, RTX 3050 Laptop, Radeon 780M / 890M, Arc A380, Intel Arc iGPU | `pixelRatio: 1.5`, clipmap `2048` (no fine level), no GTAO, lighter grass (380 blades per m2, up to 45 m), `taa`, `bakedTrees` up to 130 m, `treeFar: 9500` |
| `pc-office` | Iris Xe, Radeon 680M / Vega iGPU, Apple M1 / M2 | `pixelRatio: 1.25` (motion frames from 0.75x), clipmap refreshed when the camera stops, `terrainShaderMode: "fast"`, `smaa` / `fxaa`, half-size tree images, `treeFar: 7500`, `contextBuildingsDistance: 4000` |
| `pc-low` | UHD / HD Graphics, software rendering (SwiftShader, WARP, llvmpipe) | `pixelRatio: 1.0`, sun bake `4096x4096`, `fxaa` / `none`, half-size tree images, `treeFar: 6000`, `contextBuildingsDistance: 2500` |
| `phone-ultra` | Snapdragon 8 Elite / Dimensity 9400-class phone, 8 GB | `pixelRatio: 1.65`, 4096 shadow clipmap, full terrain shader, grass blades, GTAO, half-size tree images, no ground layers; `releaseCpuCopies: true`; steps down to `phone-high` below about 38 fps |
| `phone-high` | Flagship mobile / tablet | `pixelRatio: 2.0`, shadow cascades `2048`/`2048`/`2048`, sun bake `8192x4096`, `terrainShaderMode: "fast"`, `msaa4` + GTAO/Contact Shadows, `releaseCpuCopies: true` |
| `phone-mid` | Mid-range smartphone | `pixelRatio: 1.65`, shadow cascades `2048`/`1536`/`2048`, sun bake `4096x4096`, `smaa` / `fxaa`, AO disabled, `treeFar: 6500`, `contextBuildingsDistance: 3000` |
| `phone-low` (alias `mobile`) | Entry-level / thermal-throttled phone | `pixelRatio: 1.35`, shadow cascades `2048`/`1024`/`2048`, sun bake `4096x4096`, `fxaa` / `none`, `contextBuildingsEnabled: false`, half-size tree images, `treeFar: 5000` |

## Automation & Inspection API (`window.alpine`)

Once initialized, the viewer exposes `window.alpine` for deterministic camera positioning, visual regression captures, and runtime diagnostics:

- `alpine.ready` — Boolean indicating Stage 1 core scene and controls are ready.
- `alpine.stage2Ready` — Boolean indicating background Stage 2 streaming (roadside terrain, context buildings, masked forest) has completed.
- `alpine.whenFullReady()` — Returns a `Promise` that resolves once Stage 2 streaming finishes.
- `alpine.setView(viewId, { animate })` — Switch to one of the 9 named viewpoint presets (with optional smooth flight animation).
- `alpine.view()` / `alpine.views()` — Return the current active viewpoint ID or the list of available viewpoint IDs.
- `alpine.pose(position, target, fov, cameraUp)` — Place the camera at exact world coordinates `[x, y, z]`, look at `target`, and set vertical `fov`.
- `alpine.capture()` — Render a clean frame at `scale = 1` and return a PNG data URL.
- `alpine.render()` — Trigger an immediate synchronous frame render at `scale = 1`.
- `alpine.ground(x, z)` — Query interpolated terrain elevation (`y` in scene datum coordinates) at `(x, z)`.
- `alpine.diagnostics()` — Return live counts and telemetry (`buildings`, `trees`, `architecture`, `draw`, `memory`, `quality`, `detection` (renderer string, GPU score, pixel factor, effective score, detected / remembered profile), `baseQuality`, `activeQuality`, `downgraded`, `qualityLocked`, `pixelRatio`, `motionScale`, `treeInstances`, `depth`).
- **Debug-only (`DEV` or `?debug=1`):** `alpine.camera()`, `alpine.renderer`, `alpine.scene`, `alpine.geo`, `alpine.treeMegas`.

See [Architecture Overview](architecture.md#runtime-bootstrap-and-world-modules) and [Maintenance & Tooling](maintenance.md#qa-and-review-tooling) for CLI scripts that drive `window.alpine` automatically.
