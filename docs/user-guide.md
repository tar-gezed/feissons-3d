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
- `?view=<id>` — Start directly on a named viewpoint (`panorama`..`vanoise`)
- `?pose=x,y,z,tx,ty,tz[,fov]` or `#pose=...` — Open at an exact camera pose
- `?debug` (or `?debug=1`) — Expose raw Three.js internals (`renderer`, `scene`, `camera`, `geo`, `treeMegas`) on `window.alpine` in production builds

## Quality Profiles (`?quality=...`)

Quality selection in [`src/core/quality.js`](../src/core/quality.js) automatically picks an appropriate profile based on device GPU/screen hints, or can be overridden via `?quality=` (`desktop` aliases `pc-high`; `mobile` aliases `phone-low`):

| Profile | Target Hardware | Key Characteristics |
|---|---|---|
| `pc-high` (alias `desktop`) | Dedicated desktop GPU | `pixelRatio: 1.65`, shadow cascades `4096`/`2048`/`2048`, sun bake `8192x4096`, `terrainShaderMode: "full"`, `msaa4` + still GTAO/Contact Shadows, full `lod` distances (`treeFar: 10000`) |
| `pc-office` | Integrated laptop / office GPU | `pixelRatio: 1.25`, shadow cascades `4096`/`1536`/`2048`, sun bake `8192x4096`, `terrainShaderMode: "fast"`, `smaa` / `fxaa`, Contact Shadows only, `contextBuildingsDistance: 5000` |
| `phone-high` | Flagship mobile / tablet | `pixelRatio: 2.0`, shadow cascades `2048`/`2048`/`2048`, sun bake `8192x4096`, `terrainShaderMode: "fast"`, `msaa4` + GTAO/Contact Shadows, `releaseCpuCopies: true` |
| `phone-mid` | Mid-range smartphone | `pixelRatio: 1.65`, shadow cascades `2048`/`1536`/`2048`, sun bake `4096x4096`, `smaa` / `fxaa`, AO disabled, `treeFar: 6500`, `contextBuildingsDistance: 3000` |
| `phone-low` (alias `mobile`) | Entry-level / thermal-throttled phone | `pixelRatio: 1.35`, shadow cascades `2048`/`1024`/`2048`, sun bake `4096x4096`, `fxaa` / `none`, `contextBuildingsEnabled: false`, `treeNear: 200`, `treeFar: 5000` |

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
- `alpine.diagnostics()` — Return live counts and telemetry (`buildings`, `trees`, `architecture`, `draw`, `memory`, `quality`, `baseQuality`, `activeQuality`, `downgraded`, `qualityLocked`, `pixelRatio`, `motionScale`, `treeInstances`, `depth`).
- **Debug-only (`DEV` or `?debug=1`):** `alpine.camera()`, `alpine.renderer`, `alpine.scene`, `alpine.geo`, `alpine.treeMegas`.

See [Architecture Overview](architecture.md#runtime-bootstrap-and-world-modules) and [Maintenance & Tooling](maintenance.md#qa-and-review-tooling) for CLI scripts that drive `window.alpine` automatically.
