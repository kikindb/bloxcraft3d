# Architecture & Engine Internals

This document describes how **BloxCraft 3D** structures its rendering pipeline, platformer physics, live 3D editor, procedural assets, and browser persistence.

## High-Level Data Flow

```text
React Shell (src/App.tsx)
 ├── Isolated WebGL Container (<div ref={canvasMountRef} />)
 │    └── BloxEngine (src/game/BloxEngine.ts)
 │         ├── Three.js Renderer + RoomEnvironment + 3-Point Lighting
 │         ├── Block Instances (src/game/blockBuilder.ts)
 │         ├── Articulated Avatar Rig (src/game/avatarBuilder.ts)
 │         ├── Procedural Textures (src/game/textures.ts)
 │         ├── Pooled InstancedMesh Particles (120 cubes)
 │         └── Web Audio Synth (src/game/audio.ts)
 └── Perimeter / Collapsible Overlays (pointer-events-none wrappers)
      ├── TitleScreen
      ├── PlayHud + GameModals
      ├── WorldEditorDock
      └── AvatarStudioDock
```

React never drives animation frames. `BloxEngine` runs its own frame-rate independent simulation loop (`dt = Math.min(rawDt, 0.05)`) and pushes throttled `HudSnapshot` updates and discrete events (`onVictory`, `onWorldMutated`, `onTogglePause`) back to React.

## Rendering & PBR Pipeline

- **Tone Mapping & Color Management**: `ACESFilmicToneMapping` (`exposure: 1.08`) with `SRGBColorSpace` output.
- **Studio Environment Reflections**: Generated at startup via `THREE.PMREMGenerator` + `RoomEnvironment`, giving metallic props (coins, trophy, crown, jetpack, diamond-plate metal) authentic specular reflections without external HDR files.
- **Lighting & Atmosphere**:
  - Warm directional key light with tight orthographic shadow frustum following the player.
  - Cool `HemisphereLight` sky/ground fill + rear rim light.
  - Horizon-matched `THREE.FogExp2`, animated cloud drift, ocean plane, and distant low-poly archipelago islands across three sky presets (`day`, `sunset`, `twilight`).
- **Procedural Textures (`src/game/textures.ts`)**:
  - Generated on offscreen HTML5 2D canvases with max anisotropic filtering.
  - Color maps use `THREE.SRGBColorSpace`; bump maps (studs, wood planks, masonry bricks, metal diamond plate) remain linear (`THREE.NoColorSpace`).
- **Software WebGL Guard**:
  - Probes `WEBGL_debug_renderer_info` (and frees the temporary probe context) to detect SwiftShader / llvmpipe / software renderers.
  - Scales down only rendering cost (pixel ratio, shadows, antialiasing, glass transmission) and schedules frames using `gl.fenceSync` (`afterDraw`) so headless or CPU-rendered browsers remain responsive.

## Physics, Platforming & Game Feel

- **Axis-Separated AABB Resolution**:
  - Horizontal (`X`, `Z`) motion is integrated and resolved against solid blocks first, ignoring step-ups `<= 0.45` units.
  - Vertical (`Y`) motion is integrated next for reliable landing, head-bonk detection, and contact-shadow floor projection.
- **Responsive Platforming Controls**:
  - **Coyote Time**: `130 ms` grace window after leaving a ledge.
  - **Jump Input Buffering**: `140 ms` pre-landing jump buffer.
  - **Double Jump**: Available once per airborne phase and refreshed upon landing or hitting a trampoline.
  - **Moving Platforms**: Each moving block stores previous and current world coordinates per tick; when the player stands on a moving platform, the platform's per-frame delta `(deltaX, deltaY, deltaZ)` is applied directly to the player position.
- **Kinematics & Feedback**:
  - Second-order spring-damper squash-and-stretch on `avatarRig.bodyGroup.scale`.
  - Brief `60 ms` hitstop and decaying camera shake on lava/void hazards.
  - Dynamic FOV widening (`58°` → `68°`) during speed-boost pads.

## World Editor & Raycasting

- Switches camera control to `OrbitControls` augmented with `WASD` / `Q` / `E` free-fly panning.
- Throttles pointer raycasting (~33 Hz) against simplified per-block `hitMesh` proxies and an `y = 0` ground plane.
- Snaps placement coordinates cleanly along the hit face normal and aligns top placements directly onto `below.y + below.h`.
- Maintains an immutable snapshot stack (up to 40 states) for `undo()` and `redo()`.

## Persistence Schema (`localStorage`)

All persistence lives in `src/game/worlds.ts`:

- `bloxcraft_custom_worlds_v1`: JSON array of custom `WorldData` objects (`id`, `name`, `description`, `sky`, `blocks[]`). Built-in worlds are regenerated from code and saving edits to a built-in world automatically clones it into a new custom world entry.
- `bloxcraft_avatar_v1`: JSON `AvatarConfig` object storing colors, name, face, hat, back gear, glasses, and `bodyScale`.

## Build & Deployment

- `vite.config.ts` resolves `base` from `process.env.VITE_BASE_PATH` (defaulting to `'/'` locally and normalized with a trailing slash).
- `.github/workflows/deploy-pages.yml` runs `actions/configure-pages@v5`, passes `steps.pages.outputs.base_path` into `VITE_BASE_PATH`, builds `dist/`, and deploys via `actions/deploy-pages@v4`.
