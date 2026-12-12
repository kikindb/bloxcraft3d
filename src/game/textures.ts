import * as THREE from 'three';
import { AvatarFaceType } from './types';

export interface ProceduralTextureBundle {
  studColor: THREE.CanvasTexture;
  studBump: THREE.CanvasTexture;
  grassTop: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  brickColor: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  metalColor: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  lavaColor: THREE.CanvasTexture;
  iceColor: THREE.CanvasTexture;
  trampolineTop: THREE.CanvasTexture;
  boostTop: THREE.CanvasTexture;
  spawnTop: THREE.CanvasTexture;
  finishTop: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  faces: Record<AvatarFaceType, THREE.CanvasTexture>;
  dispose: () => void;
}

function configureTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeat = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeStudTextures(anisotropy: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, size, size);

  // Subtle tile bevel border
  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#7a7a7a';
  bctx.fillRect(0, 0, size, size);

  // 2x2 Roblox-style circular studs per tile
  const centers = [
    [size * 0.25, size * 0.25],
    [size * 0.75, size * 0.25],
    [size * 0.25, size * 0.75],
    [size * 0.75, size * 0.75],
  ];
  const r = size * 0.16;

  for (const [cx, cy] of centers) {
    // Drop shadow ring
    ctx.beginPath();
    ctx.arc(cx + 3, cy + 4, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fill();

    // Raised stud body
    const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.75, '#e8ecf1');
    grad.addColorStop(1, '#cfd7e0');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner subtle ring
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bump height
    const bGrad = bctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r + 4);
    bGrad.addColorStop(0, '#ffffff');
    bGrad.addColorStop(0.85, '#e0e0e0');
    bGrad.addColorStop(1, '#7a7a7a');
    bctx.beginPath();
    bctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    bctx.fillStyle = bGrad;
    bctx.fill();
  }

  return {
    studColor: configureTex(colorCanvas, true, anisotropy, true),
    studBump: configureTex(bumpCanvas, false, anisotropy, true),
  };
}

function makeGrassTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#dde6d5';
  ctx.fillRect(0, 0, size, size);

  // Subtle organic pixel blades
  for (let i = 0; i < 380; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(20,60,20,0.14)';
    ctx.fillRect(px, py, 6, 12);
  }
  return configureTex(canvas, true, anisotropy, true);
}

function makeWoodTextures(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#e8dcc8';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#a0a0a0';
  bctx.fillRect(0, 0, size, size);

  const plankH = size / 4;
  for (let p = 0; p < 4; p++) {
    const y = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, plankH);

    // Wood grain lines
    for (let g = 0; g < 10; g++) {
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(70,40,15,0.11)' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const gy = y + (g + 0.5) * (plankH / 10);
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.33, gy + 3, size * 0.66, gy - 3, size, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(40,22,8,0.35)';
    ctx.fillRect(0, y, size, 3);
    bctx.fillStyle = '#252525';
    bctx.fillRect(0, y, size, 4);
  }

  return {
    woodColor: configureTex(canvas, true, anisotropy, true),
    woodBump: configureTex(bCanvas, false, anisotropy, true),
  };
}

function makeBrickTextures(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;

  // Mortar background
  ctx.fillStyle = '#b9c0c7';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 2;
  const bh = size / rows;
  const bw = size / cols;
  const pad = 5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + offset;
      const by = r * bh;
      const shade = 232 + ((r * 7 + c * 13) % 20) - 10;
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 8})`;
      ctx.fillRect(bx + pad, by + pad, bw - pad * 2, bh - pad * 2);
      bctx.fillStyle = '#e5e5e5';
      bctx.fillRect(bx + pad, by + pad, bw - pad * 2, bh - pad * 2);
    }
  }

  return {
    brickColor: configureTex(canvas, true, anisotropy, true),
    brickBump: configureTex(bCanvas, false, anisotropy, true),
  };
}

function makeMetalTextures(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#d8e0e8';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);

  // Brushed horizontal streaks
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, size, 1.5);
  }

  // Diamond plate ridges
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#ffffff';
  bctx.lineWidth = 5;
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      const angle = ((x + y) / 64) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
      const dx = Math.cos(angle) * 14;
      const dy = Math.sin(angle) * 14;
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(x - dx, y - dy);
      bctx.lineTo(x + dx, y + dy);
      bctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  return {
    metalColor: configureTex(canvas, true, anisotropy, true),
    metalBump: configureTex(bCanvas, false, anisotropy, true),
  };
}

function makeLavaTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#ff3d00');
  grad.addColorStop(0.5, '#ff9100');
  grad.addColorStop(1, '#dd2c00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Molten bright veins and dark crust islands
  for (let i = 0; i < 24; i++) {
    const cx = ((i * 67) % size);
    const cy = ((i * 103) % size);
    const rx = 18 + (i % 4) * 9;
    const ry = 10 + (i % 3) * 8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 241, 118, 0.7)' : 'rgba(92, 18, 8, 0.45)';
    ctx.fill();
  }
  return configureTex(canvas, true, anisotropy, true);
}

function makeIceTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#e1f5fe');
  grad.addColorStop(0.5, '#b3e5fc');
  grad.addColorStop(1, '#81d4fa');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = i * 32;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, size);
    ctx.stroke();
  }
  return configureTex(canvas, true, anisotropy, true);
}

function makeTrampolineTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b263b';
  ctx.fillRect(0, 0, size, size);

  // Outer glowing green ring
  ctx.strokeStyle = '#00e676';
  ctx.lineWidth = 18;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  // Upward chevrons
  ctx.strokeStyle = '#69f0ae';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const offsetY of [-28, 22]) {
    ctx.beginPath();
    ctx.moveTo(74, size * 0.54 + offsetY);
    ctx.lineTo(size * 0.5, size * 0.34 + offsetY);
    ctx.lineTo(size - 74, size * 0.54 + offsetY);
    ctx.stroke();
  }
  return configureTex(canvas, true, anisotropy, false);
}

function makeBoostTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#ffab00';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [70, 140, 210]) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(128, y - 42);
    ctx.lineTo(200, y);
    ctx.stroke();
  }
  return configureTex(canvas, true, anisotropy, true);
}

function makeSpawnTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Center star / compass
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 54 : 22;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const x = size / 2 + Math.cos(a) * r;
    const y = size / 2 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  return configureTex(canvas, true, anisotropy, false);
}

function makeFinishTexture(anisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cells = 8;
  const cell = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#1e293b';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  return configureTex(canvas, true, anisotropy, false);
}

function makeContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 18, 36, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 18, 36, 0.25)');
  grad.addColorStop(1, 'rgba(10, 18, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFaceTexture(face: AvatarFaceType, anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (face === 'classic') {
    // Classic Roblox smiling eyes & mouth
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(90, 108, 12, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(166, 108, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(94, 102, 4.5, 0, Math.PI * 2);
    ctx.arc(170, 102, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 134, 42, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (face === 'cool') {
    // Confident raised eyebrow + smirk
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(90, 112, 13, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(166, 112, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(68, 86);
    ctx.lineTo(110, 92);
    ctx.moveTo(146, 90);
    ctx.lineTo(188, 78);
    ctx.stroke();

    // Smirk
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(96, 164);
    ctx.quadraticCurveTo(136, 180, 174, 152);
    ctx.stroke();
  } else if (face === 'wink') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(88, 110, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(92, 104, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Winking right eye
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(168, 112, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Happy open smile
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(128, 148, 34, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(128, 172, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (face === 'cyber') {
    // Glowing cyan robotic eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(46, 84, 164, 52);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(62, 98, 48, 22);
    ctx.fillRect(146, 98, 48, 22);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(92, 166);
    ctx.lineTo(164, 166);
    ctx.stroke();
  } else if (face === 'happy') {
    // Joyful arc eyes + rosy cheeks
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.beginPath();
    ctx.ellipse(66, 142, 18, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 142, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(90, 114, 17, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(166, 114, 17, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(128, 140, 34, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (face === 'ninja') {
    // Dark ninja mask band + fierce eyes
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 128, size, 128);
    ctx.fillRect(0, 0, size, 80);

    // Fierce eyebrows & eyes
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(90, 108, 13, 11, 0.2, 0, Math.PI * 2);
    ctx.ellipse(166, 108, 13, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(93, 106, 4, 0, Math.PI * 2);
    ctx.arc(163, 106, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTex(canvas, true, anisotropy, false);
}

export function createProceduralTextures(anisotropy: number): ProceduralTextureBundle {
  const { studColor, studBump } = makeStudTextures(anisotropy);
  const grassTop = makeGrassTexture(anisotropy);
  const { woodColor, woodBump } = makeWoodTextures(anisotropy);
  const { brickColor, brickBump } = makeBrickTextures(anisotropy);
  const { metalColor, metalBump } = makeMetalTextures(anisotropy);
  const lavaColor = makeLavaTexture(anisotropy);
  const iceColor = makeIceTexture(anisotropy);
  const trampolineTop = makeTrampolineTexture(anisotropy);
  const boostTop = makeBoostTexture(anisotropy);
  const spawnTop = makeSpawnTexture(anisotropy);
  const finishTop = makeFinishTexture(anisotropy);
  const contactShadow = makeContactShadowTexture();

  const faces: Record<AvatarFaceType, THREE.CanvasTexture> = {
    classic: makeFaceTexture('classic', anisotropy),
    cool: makeFaceTexture('cool', anisotropy),
    wink: makeFaceTexture('wink', anisotropy),
    cyber: makeFaceTexture('cyber', anisotropy),
    happy: makeFaceTexture('happy', anisotropy),
    ninja: makeFaceTexture('ninja', anisotropy),
  };

  return {
    studColor,
    studBump,
    grassTop,
    woodColor,
    woodBump,
    brickColor,
    brickBump,
    metalColor,
    metalBump,
    lavaColor,
    iceColor,
    trampolineTop,
    boostTop,
    spawnTop,
    finishTop,
    contactShadow,
    faces,
    dispose() {
      studColor.dispose();
      studBump.dispose();
      grassTop.dispose();
      woodColor.dispose();
      woodBump.dispose();
      brickColor.dispose();
      brickBump.dispose();
      metalColor.dispose();
      metalBump.dispose();
      lavaColor.dispose();
      iceColor.dispose();
      trampolineTop.dispose();
      boostTop.dispose();
      spawnTop.dispose();
      finishTop.dispose();
      contactShadow.dispose();
      Object.values(faces).forEach((t) => t.dispose());
    },
  };
}
