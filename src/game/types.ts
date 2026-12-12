export type AppMode = 'title' | 'play' | 'editor' | 'avatar';

export type PlayOverlayState = 'none' | 'paused' | 'victory';

export type BlockType =
  | 'stud'
  | 'grass'
  | 'wood'
  | 'brick'
  | 'metal'
  | 'glass'
  | 'spawn'
  | 'checkpoint'
  | 'coin'
  | 'trampoline'
  | 'lava'
  | 'ice'
  | 'boost'
  | 'moving'
  | 'tree'
  | 'finish';

export type EditorTool = 'place' | 'paint' | 'erase';

export interface BlockSize {
  w: number;
  h: number;
  d: number;
}

export interface BlockData {
  id: string;
  type: BlockType;
  x: number; // grid center X
  y: number; // bottom Y (sits flush on y)
  z: number; // grid center Z
  w: number;
  h: number;
  d: number;
  color: string;
  rotationY?: number; // radians (0, PI/2, PI, 3PI/2)
  /** Moving platform excursion metadata */
  moveAxis?: 'x' | 'y' | 'z';
  moveRange?: number;
  moveSpeed?: number;
}

export type WorldSkyPreset = 'day' | 'sunset' | 'twilight';

export interface WorldData {
  id: string;
  name: string;
  description: string;
  sky: WorldSkyPreset;
  isBuiltIn?: boolean;
  blocks: BlockData[];
}

export type AvatarFaceType = 'classic' | 'cool' | 'wink' | 'cyber' | 'happy' | 'ninja';
export type AvatarHatType = 'none' | 'cap' | 'crown' | 'helmet' | 'wizard' | 'punk' | 'catEars';
export type AvatarBackType = 'none' | 'backpack' | 'cape' | 'jetpack' | 'wings';
export type AvatarGlassesType = 'none' | 'shades' | 'visor';

export interface AvatarConfig {
  name: string;
  skinColor: string;
  torsoColor: string;
  leftArmColor: string;
  rightArmColor: string;
  legsColor: string;
  hatColor: string;
  accessoryColor: string;
  face: AvatarFaceType;
  hat: AvatarHatType;
  back: AvatarBackType;
  glasses: AvatarGlassesType;
  bodyScale: number; // 0.85 to 1.15
}

export interface HudSnapshot {
  coinsCollected: number;
  totalCoins: number;
  checkpointsReached: number;
  totalCheckpoints: number;
  elapsedSeconds: number;
  deaths: number;
  speedBoostActive: boolean;
  blockCount: number;
  selectedBlockLabel: string;
  lastEventMessage: string | null;
}

export interface EditorState {
  tool: EditorTool;
  blockType: BlockType;
  color: string;
  sizePresetIndex: number;
  rotationStep: number; // 0..3 (x 90 deg)
}

export const BLOCK_SIZE_PRESETS: { label: string; size: BlockSize }[] = [
  { label: '2×1×2', size: { w: 2, h: 1, d: 2 } },
  { label: '4×1×4', size: { w: 4, h: 1, d: 4 } },
  { label: '2×2×2', size: { w: 2, h: 2, d: 2 } },
  { label: '4×1×2', size: { w: 4, h: 1, d: 2 } },
  { label: '1×3×1', size: { w: 1, h: 3, d: 1 } },
];

export const BRICK_PALETTE: { name: string; hex: string }[] = [
  { name: 'Rojo Blox', hex: '#e53935' },
  { name: 'Naranja Solar', hex: '#fb8c00' },
  { name: 'Amarillo Oro', hex: '#fdd835' },
  { name: 'Verde Pradera', hex: '#43a047' },
  { name: 'Turquesa', hex: '#00acc1' },
  { name: 'Azul Cielo', hex: '#1e88e5' },
  { name: 'Índigo', hex: '#3949ab' },
  { name: 'Violeta', hex: '#8e24aa' },
  { name: 'Rosa Chicle', hex: '#ec407a' },
  { name: 'Madera Roble', hex: '#8d6e63' },
  { name: 'Piedra Gris', hex: '#78909c' },
  { name: 'Blanco Nube', hex: '#eceff1' },
  { name: 'Carbón', hex: '#263238' },
];

export interface BlockCatalogItem {
  type: BlockType;
  label: string;
  category: 'building' | 'gameplay';
  defaultColor: string;
  fixedSize?: BlockSize;
  hint: string;
}

export const BLOCK_CATALOG: BlockCatalogItem[] = [
  { type: 'stud', label: 'Bloque Stud', category: 'building', defaultColor: '#1e88e5', hint: 'Bloque clásico con relieves' },
  { type: 'grass', label: 'Césped', category: 'building', defaultColor: '#43a047', hint: 'Terreno natural con hierba' },
  { type: 'wood', label: 'Madera', category: 'building', defaultColor: '#a17449', hint: 'Tablones de construcción' },
  { type: 'brick', label: 'Ladrillo', category: 'building', defaultColor: '#c64b3b', hint: 'Muro de mampostería' },
  { type: 'metal', label: 'Metal', category: 'building', defaultColor: '#78909c', hint: 'Acero cepillado industrial' },
  { type: 'glass', label: 'Cristal', category: 'building', defaultColor: '#80deea', hint: 'Vidrio translúcido brillante' },
  { type: 'tree', label: 'Árbol Blox', category: 'building', defaultColor: '#2e7d32', fixedSize: { w: 2, h: 4, d: 2 }, hint: 'Árbol compuesto decorativo' },
  { type: 'spawn', label: 'Inicio', category: 'gameplay', defaultColor: '#29b6f6', fixedSize: { w: 4, h: 0.4, d: 4 }, hint: 'Punto de aparición del jugador' },
  { type: 'checkpoint', label: 'Checkpoint', category: 'gameplay', defaultColor: '#ffca28', fixedSize: { w: 3, h: 0.4, d: 3 }, hint: 'Guarda el progreso al pisarlo' },
  { type: 'coin', label: 'Moneda', category: 'gameplay', defaultColor: '#ffd600', fixedSize: { w: 1, h: 1, d: 1 }, hint: 'Coleccionable giratorio' },
  { type: 'trampoline', label: 'Trampolín', category: 'gameplay', defaultColor: '#00e676', fixedSize: { w: 3, h: 0.6, d: 3 }, hint: 'Impulsa el salto muy alto' },
  { type: 'boost', label: 'Acelerador', category: 'gameplay', defaultColor: '#ff9100', fixedSize: { w: 2, h: 0.4, d: 4 }, hint: 'Da velocidad turbo al pisarlo' },
  { type: 'ice', label: 'Hielo', category: 'gameplay', defaultColor: '#81d4fa', hint: 'Superficie muy resbaladiza' },
  { type: 'moving', label: 'Móvil', category: 'gameplay', defaultColor: '#ab47bc', fixedSize: { w: 4, h: 1, d: 4 }, hint: 'Plataforma que se desplaza sola' },
  { type: 'lava', label: 'Lava', category: 'gameplay', defaultColor: '#ff3d00', hint: 'Peligro: reinicia al último checkpoint' },
  { type: 'finish', label: 'Meta Trofeo', category: 'gameplay', defaultColor: '#ffd54f', fixedSize: { w: 4, h: 0.5, d: 4 }, hint: 'Completa el mundo al llegar' },
];
