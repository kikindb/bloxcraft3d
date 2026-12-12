# BloxCraft 3D

A Roblox-inspired 3D platformer, live **World Editor**, and **Custom Avatar Studio** built with **React**, **TypeScript**, **Three.js**, and **Tailwind CSS**.

Everything—from PBR stud/wood/brick/metal/lava/ice textures and avatar face decals to articulated 3D character accessories and Web Audio sound effects—is generated procedurally with zero external asset dependencies.

## Features

- **Play Mode (3D Obby & Sandbox)**
  - Responsive third-person movement with camera-relative controls, sprint, coyote time, jump input buffering, and double jump.
  - Interactive gameplay blocks: **Spawn Pads**, **Checkpoints** (animated flags), **Spinning Coins**, **Trampolines**, **Speed Boost Pads**, **Slippery Ice**, **Moving Platforms**, **Lava Hazards**, and **Trophy Finish Stages**.
  - Three built-in worlds: *Isla Obby Clásica*, *Torre del Cielo*, and *Parque Sandbox*.
- **Live 3D World Editor**
  - Snap-to-grid 3D ghost preview with face-normal placement, paint tool, erase tool (plus quick right-click erase), 90° block rotation, block size presets, and Undo/Redo history (`Ctrl+Z` / `Ctrl+Y`).
  - Instant one-click playtesting (**Probar Mundo**), sky presets (*Día*, *Atardecer*, *Noche*), and automatic `localStorage` persistence for custom worlds.
- **Custom Avatar Studio**
  - Articulated multi-part blocky character with 360° interactive turntable preview.
  - Customize player name, 6 instant presets, individual colors (skin, torso, left arm, right arm, legs, hat, accessories), 6 procedural face expressions, 7 hats/headgear styles, 5 back accessories (backpack, cape, jetpack, crystal wings), eyewear, and body scale.
- **Procedural Visuals & Audio**
  - PBR materials with `RoomEnvironment` IBL reflections, bump-mapped studs, dynamic contact shadows, pooled `InstancedMesh` particle bursts, and Web Audio API synthesized sound effects with a mute toggle.

- **PWA & Mobile / Tablet Ready**
  - Installable Progressive Web App with offline service worker caching, maskable Android icons, iOS Safari home-screen support, and an in-app **Instalar App** prompt.
  - Multi-touch mobile & tablet controls: analog virtual joystick, jump/double-jump button, sprint toggle, pinch-to-zoom, touch camera orbit, and editor vertical elevation buttons (auto-enabled on touchscreens and toggleable anytime from the HUD).

## Controls

| Mode | Action | Desktop | Mobile / Tablet |
| --- | --- | --- | --- |
| **Title** | Start playing | `Enter` / `Space` or **Jugar ahora** | Tap **Jugar ahora** |
| **Play** | Move | `W A S D` or Arrow keys | Left virtual joystick |
| **Play** | Sprint | `Shift` | **Correr** toggle button |
| **Play** | Jump / Double Jump | `Space` | **Saltar** button |
| **Play** | Orbit Camera / Zoom | Drag mouse (`Q`/`E`) · Scroll wheel | Drag screen · Pinch or `−`/`+` zoom |
| **Play** | Pause | `Esc` | Pause button |
| **Editor** | Place / Paint / Erase | Left-click (Right-click erase) | Tap block or ground |
| **Editor** | Camera Orbit / Pan / Elevate | `W A S D` + `Q`/`E` + Orbit drag | 1-finger orbit · 2-finger pan/zoom · Right elevation buttons |
| **Editor** | Rotate Block 90° | `R` | Angle button in dock |
| **Editor** | Undo / Redo | `Ctrl+Z` / `Ctrl+Y` | Undo / Redo toolbar buttons |
| **Avatar** | Rotate Character 360° | Drag horizontally on canvas | Drag horizontally on canvas |

## Tech Stack

- **3D Engine**: Three.js (`WebGLRenderer`, `RoomEnvironment`, `OrbitControls`, `InstancedMesh`, procedural `CanvasTexture`s)
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & Tooling**: Vite 8, GitHub Actions (GitHub Pages)

## Getting Started

### Prerequisites

- Node.js 20+ (Node 22 recommended)
- npm

### Local Development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 3000 |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |

## Deploying to GitHub Pages

This repository includes a preconfigured workflow at `.github/workflows/deploy-pages.yml` and dynamic base-path handling in `vite.config.ts`.

1. Push your code to the `main` (or `master`) branch on GitHub.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. The workflow builds the app with the repository's Pages `base_path` and deploys `dist/` automatically on every push (or via **Actions → Run workflow**).

## Project Structure

```text
├── .github/workflows/
│   └── deploy-pages.yml       # Automated GitHub Pages CI/CD workflow
├── docs/
│   ├── architecture.md        # Engine, physics, PBR pipeline & persistence docs
│   └── world-editor-and-avatar-guide.md
├── src/
│   ├── components/
│   │   ├── TitleScreen.tsx    # Live 3D title screen & world selector
│   │   ├── PlayHud.tsx        # Perimeter gameplay HUD
│   │   ├── WorldEditorDock.tsx# Collapsible bottom studio dock
│   │   ├── AvatarStudioDock.tsx# Collapsible avatar customization dock
│   │   └── GameModals.tsx     # Pause & victory summary modals
│   ├── game/
│   │   ├── BloxEngine.ts      # Three.js scene, physics, raycasting & loop
│   │   ├── avatarBuilder.ts   # Composite articulated 3D avatar generator
│   │   ├── blockBuilder.ts    # Composite 3D block & interactive prop builder
│   │   ├── textures.ts        # Procedural PBR CanvasTextures & face decals
│   │   ├── worlds.ts          # Built-in worlds & localStorage persistence
│   │   ├── audio.ts           # Procedural Web Audio synthesizer
│   │   └── types.ts           # Shared TypeScript types, palettes & catalog
│   ├── App.tsx                # Root shell mounting isolated WebGL canvas
│   ├── index.css              # Tailwind v4 stylesheet & typography helpers
│   └── main.tsx               # React entry point
├── AGENTS.md                  # Guidelines for AI coding agents & contributors
├── index.html                 # HTML entry & Google Fonts
└── vite.config.ts             # Vite config with dynamic VITE_BASE_PATH
```

## Documentation

- [Architecture & Engine Internals](docs/architecture.md)
- [World Editor & Avatar Studio Guide](docs/world-editor-and-avatar-guide.md)
- [Contributor & Agent Guide](AGENTS.md)
