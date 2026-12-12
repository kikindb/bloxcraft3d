# AGENTS.md

Instructions and architectural invariants for AI coding agents and contributors working on **BloxCraft 3D**.

## Project Summary

BloxCraft 3D is a client-side Three.js + React 19 + TypeScript 3D platformer, live voxel/block world editor, and avatar customizer. All textures, 3D geometries, and sound effects are generated procedurally in code; user worlds and avatars persist in `localStorage`.

## Verification Commands

Always run both commands after making code changes:

```bash
npm run lint   # tsc --noEmit
npm run build  # vite build
```

Dev server runs on port `3000` (`npm run dev`). Do not start long-lived dev servers inside non-interactive automation steps.

## Architecture & Module Boundaries

- **React UI vs. Imperative 3D Engine**:
  - `src/App.tsx` mounts `BloxEngine` **once** inside an isolated `<div ref={canvasMountRef} />`.
  - Never couple React state dependencies to the engine mount `useEffect`; pass updates imperatively via `engineRef.current` methods (`setMode`, `loadWorld`, `rebuildAvatar`, `setEditorState`, `applySkyPreset`, `undo`, `redo`, `resetRun`).
  - Keep HUD callbacks throttled inside `BloxEngine` (`emitHud`) so 60fps simulation ticks never spam React re-renders.
- **Core Modules (`src/game/`)**:
  - `BloxEngine.ts`: Owns `WebGLRenderer`, `Scene`, `PerspectiveCamera`, `OrbitControls`, physics loop, AABB collision, raycasting, undo/redo history, and pooled particle `InstancedMesh`.
  - `avatarBuilder.ts`: Builds articulated `THREE.Group` character rigs grounded at `y = 0` with tracked geometry/material disposal.
  - `blockBuilder.ts`: Builds composite meshes (`coin`, `tree`, `checkpoint`, `finish`, `trampoline`, `spawn`, `boost`, `lava`, `ice`, `glass`, `stud`, `grass`, `wood`, `brick`, `metal`, `moving`) with a simplified `hitMesh` tagged with `userData.blockId`.
  - `textures.ts`: Procedurally generates all `CanvasTexture` albedo maps (`THREE.SRGBColorSpace`) and bump maps (`THREE.NoColorSpace`).
  - `worlds.ts`: Built-in starter worlds and `localStorage` read/write helpers.
  - `audio.ts`: Zero-asset Web Audio API synthesizer (`soundEngine`).
  - `types.ts`: Single source of truth for `BlockType`, `BlockData`, `WorldData`, `AvatarConfig`, `BLOCK_CATALOG`, and `BRICK_PALETTE`.

## Non-Negotiable Technical Invariants

1. **Zero External Assets / 404 Safety**:
   - Do not add unhosted URLs or external `.png`/`.glb`/`.mp3` fetches. Generate all textures on `<canvas>`, models procedurally in Three.js, and audio via Web Audio API.
2. **Software WebGL Compatibility (`isSoftwareGl`)**:
   - Preserve `detectSoftwareWebGL()` in `BloxEngine.ts`. On software WebGL (SwiftShader/llvmpipe), keep `pixelRatio = 1`, disable shadows/antialiasing/transmission pass, skip `renderer.compile`, and pace frames via `afterDraw(tick)` (`gl.fenceSync` + poll + 80ms delay).
   - Never change scene content, layout, or gameplay logic based on `isSoftwareGl`—only rendering cost.
3. **Zero GC in the Render Loop**:
   - Reuse module-level math helpers (`_v1`, `_v2`, `_v3`, `_mat4`, `_quat`, `_scale`) inside `tick()`, `updateCamera()`, and `updateParticles()`. Do not allocate `new THREE.Vector3()` or geometries/materials every frame.
4. **Resource Disposal**:
   - Any dynamically created geometry, material, or cloned texture (e.g., per-block tiled textures, rebuilt avatars) must be tracked and disposed when unmounted or replaced.
5. **UI / HUD Rules over WebGL**:
   - Never apply CSS `backdrop-filter` / `backdrop-blur` over the active WebGL canvas (use solid or semi-opaque `rgba`/Tailwind `/90`–`/95` surfaces).
   - Keep HUD wrappers `pointer-events-none` and interactive controls consolidated in perimeter bars or collapsible bottom docks so the center viewport stays unobstructed.
   - Keep visible UI copy in natural Spanish to match the app's user-facing language, unless the user explicitly asks to switch languages.
6. **GitHub Pages Base Path**:
   - Preserve dynamic `base` resolution from `process.env.VITE_BASE_PATH` in `vite.config.ts` so both local root hosting (`/`) and GitHub Pages subpath hosting (`/<repo>/`) work cleanly.

## Extending the Game

### Adding a New Block Type
1. Add the new union member to `BlockType` and an entry to `BLOCK_CATALOG` in `src/game/types.ts`.
2. Add any procedural texture needed in `src/game/textures.ts` and dispose of it in `dispose()`.
3. Render the composite mesh and assign `hitMesh` + `userData.blockId` in `src/game/blockBuilder.ts`.
4. Add collision or standing trigger behavior in `BloxEngine.updatePlayPhysics()` if it has gameplay effects.

### Adding a New Avatar Accessory or Face
1. Extend the relevant union type (`AvatarFaceType`, `AvatarHatType`, `AvatarBackType`, or `AvatarGlassesType`) in `src/game/types.ts`.
2. Implement the procedural decal in `src/game/textures.ts` or multi-part geometry in `src/game/avatarBuilder.ts` (tracking all created geometries/materials via `trackGeo`/`trackMat`).
3. Expose the option in `src/components/AvatarStudioDock.tsx`.
