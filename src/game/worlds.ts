import { AvatarConfig, BlockData, WorldData } from './types';
import { DEFAULT_AVATAR } from './avatarBuilder';

const STORAGE_WORLDS_KEY = 'bloxcraft_custom_worlds_v1';
const STORAGE_AVATAR_KEY = 'bloxcraft_avatar_v1';

let uidCounter = 1;
export function nextBlockId(prefix = 'blk'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function b(
  type: BlockData['type'],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  extra?: Partial<BlockData>
): BlockData {
  return {
    id: nextBlockId(type),
    type,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    ...extra,
  };
}

export function createStarterWorlds(): WorldData[] {
  // WORLD 1: Isla Obby Clásica (Vibrant Roblox Obby Adventure!)
  const obbyBlocks: BlockData[] = [
    // Starting Grass Island
    b('grass', 0, -1, 0, 14, 1, 14, '#43a047'),
    b('spawn', 0, 0, 2, 4, 0.4, 4, '#29b6f6'),
    b('tree', -5, 0, -4, 2, 4, 2, '#2e7d32'),
    b('tree', 5, 0, -5, 2, 4, 2, '#388e3c'),
    b('wood', -5, 0, 4, 2, 1, 2, '#a17449'),
    b('coin', 0, 0.2, -3, 1, 1, 1, '#ffd600'),
    b('coin', 0, 0.2, -5.5, 1, 1, 1, '#ffd600'),

    // Stage 1: Classic Colorful Stepping Studs
    b('stud', 0, 0, -10, 4, 1, 4, '#e53935'),
    b('stud', -2, 0.5, -15, 3, 1, 3, '#fb8c00'),
    b('coin', -2, 1.7, -15, 1, 1, 1, '#ffd600'),
    b('stud', 2, 1.0, -20, 3, 1, 3, '#fdd835'),
    b('stud', 0, 1.5, -25, 4, 1, 4, '#43a047'),
    b('coin', 0, 2.7, -25, 1, 1, 1, '#ffd600'),

    // Checkpoint 1 Island
    b('stud', 0, 1.5, -31, 8, 1, 6, '#eceff1'),
    b('checkpoint', 0, 2.5, -31, 3, 0.4, 3, '#ffca28'),

    // Stage 2: Lava Bridge with Safe Stepping Blocks
    b('lava', 0, 1.5, -42, 6, 0.6, 14, '#ff3d00'),
    b('stud', -1.5, 2.1, -37.5, 2, 0.6, 2, '#1e88e5'),
    b('stud', 1.5, 2.1, -41.5, 2, 0.6, 2, '#1e88e5'),
    b('coin', 1.5, 2.9, -41.5, 1, 1, 1, '#ffd600'),
    b('stud', -1.5, 2.1, -45.5, 2, 0.6, 2, '#1e88e5'),
    b('stud', 0, 2.0, -51, 8, 1, 6, '#78909c'),

    // Stage 3: Trampoline Sky Launch + Moving Platform
    b('trampoline', 0, 3.0, -52, 3, 0.6, 3, '#00e676'),
    b('coin', 0, 7.2, -56, 1, 1, 1, '#ffd600'),
    b('stud', 0, 6.0, -60, 6, 1, 6, '#3949ab'),
    b('checkpoint', 0, 7.0, -60, 3, 0.4, 3, '#ffca28'),

    // Moving Platform crossing
    b('moving', 0, 6.0, -68, 4, 1, 4, '#ab47bc', { moveAxis: 'x', moveRange: 5, moveSpeed: 1.5 }),
    b('coin', 0, 7.5, -68, 1, 1, 1, '#ffd600'),
    b('moving', 0, 6.5, -75, 4, 1, 4, '#ec407a', { moveAxis: 'x', moveRange: -5, moveSpeed: 1.8 }),

    // Stage 4: Speed Boost & Ice Ramp
    b('stud', 0, 6.5, -83, 6, 1, 8, '#eceff1'),
    b('boost', 0, 7.5, -83, 2, 0.4, 4, '#ff9100'),
    b('ice', 0, 6.5, -93, 4, 1, 10, '#81d4fa'),
    b('coin', 0, 7.8, -91, 1, 1, 1, '#ffd600'),
    b('coin', 0, 7.8, -95, 1, 1, 1, '#ffd600'),

    // Victory Summit Island
    b('grass', 0, 6.5, -105, 12, 1.5, 12, '#43a047'),
    b('finish', 0, 8.0, -105, 4, 0.5, 4, '#ffd54f'),
    b('tree', -4.5, 8.0, -109, 2, 4, 2, '#2e7d32'),
    b('tree', 4.5, 8.0, -109, 2, 4, 2, '#2e7d32'),
    b('coin', -3, 8.3, -102, 1, 1, 1, '#ffd600'),
    b('coin', 3, 8.3, -102, 1, 1, 1, '#ffd600'),
  ];

  // WORLD 2: Torre del Cielo (Vertical Spiral Parkour)
  const towerBlocks: BlockData[] = [
    b('grass', 0, -1, 0, 14, 1, 14, '#2e7d32'),
    b('spawn', 0, 0, 3, 4, 0.4, 4, '#29b6f6'),
    b('metal', 0, 0, -3, 4, 26, 4, '#546e7a'), // Central skyscraper core
    b('tree', -5, 0, 4, 2, 4, 2, '#388e3c'),
    b('tree', 5, 0, 4, 2, 4, 2, '#43a047'),

    // Spiral stairs & jumps up the tower
    b('stud', 4, 1, -3, 4, 1, 3, '#e53935'),
    b('coin', 4, 2.3, -3, 1, 1, 1, '#ffd600'),
    b('stud', 4, 2.5, -7, 3, 1, 3, '#fb8c00'),
    b('stud', 0, 4.0, -8, 3, 1, 3, '#fdd835'),
    b('stud', -4, 5.5, -7, 3, 1, 3, '#43a047'),
    b('coin', -4, 6.8, -7, 1, 1, 1, '#ffd600'),
    b('stud', -5, 7.0, -3, 4, 1, 4, '#00acc1'),
    b('checkpoint', -5, 8.0, -3, 3, 0.4, 3, '#ffca28'),

    // Trampoline ascent
    b('trampoline', -5, 8.0, 2, 3, 0.6, 3, '#00e676'),
    b('stud', 0, 12.5, 3, 5, 1, 4, '#1e88e5'),
    b('coin', 0, 13.8, 3, 1, 1, 1, '#ffd600'),
    b('moving', 5, 13.5, 0, 4, 1, 4, '#ab47bc', { moveAxis: 'y', moveRange: 3.5, moveSpeed: 1.5 }),
    b('stud', 5, 17.5, -6, 4, 1, 4, '#8e24aa'),
    b('coin', 5, 18.8, -6, 1, 1, 1, '#ffd600'),
    b('stud', 0, 19.0, -8, 4, 1, 3, '#ec407a'),
    b('trampoline', -5, 20.0, -6, 3, 0.6, 3, '#00e676'),
    b('coin', -2, 24.5, -4, 1, 1, 1, '#ffd600'),

    // Roof Victory Deck
    b('glass', 0, 26, -3, 10, 0.6, 10, '#80deea'),
    b('finish', 0, 26.6, -3, 4, 0.5, 4, '#ffd54f'),
  ];

  // WORLD 3: Parque Sandbox Libre (Open plaza ready to build!)
  const sandboxBlocks: BlockData[] = [
    b('grass', 0, -1, 0, 28, 1, 28, '#43a047'),
    b('spawn', 0, 0, 6, 4, 0.4, 4, '#29b6f6'),
    // Cute starter house / workshop corner
    b('wood', -8, 0, -6, 6, 1, 6, '#a17449'),
    b('brick', -10.5, 1, -6, 1, 3, 6, '#c64b3b'),
    b('brick', -8, 1, -8.5, 4, 3, 1, '#c64b3b'),
    b('glass', -5.5, 1, -6, 1, 3, 4, '#80deea'),
    b('stud', -8, 4, -6, 7, 1, 7, '#e53935'),
    // Playground fun props
    b('trampoline', 7, 0, -2, 3, 0.6, 3, '#00e676'),
    b('stud', 7, 4, -8, 4, 1, 4, '#fdd835'),
    b('coin', 7, 5.3, -8, 1, 1, 1, '#ffd600'),
    b('boost', 2, 0, -4, 2, 0.4, 6, '#ff9100'),
    b('tree', 10, 0, 8, 2, 4, 2, '#2e7d32'),
    b('tree', -10, 0, 9, 2, 4, 2, '#388e3c'),
    b('tree', 10, 0, -10, 2, 4, 2, '#2e7d32'),
    b('coin', -8, 5.2, -6, 1, 1, 1, '#ffd600'),
    b('coin', 2, 0.8, -9, 1, 1, 1, '#ffd600'),
  ];

  return [
    {
      id: 'builtin_obby_island',
      name: 'Isla Obby Clásica',
      description: 'Salta plataformas, esquiva lava, usa trampolines y conquista la meta.',
      sky: 'day',
      isBuiltIn: true,
      blocks: obbyBlocks,
    },
    {
      id: 'builtin_sky_tower',
      name: 'Torre del Cielo',
      description: 'Escala en espiral hasta la plataforma de cristal en las nubes.',
      sky: 'sunset',
      isBuiltIn: true,
      blocks: towerBlocks,
    },
    {
      id: 'builtin_sandbox_park',
      name: 'Parque Sandbox',
      description: 'Isla amplia y abierta lista para construir tu propio mundo en el editor.',
      sky: 'day',
      isBuiltIn: true,
      blocks: sandboxBlocks,
    },
  ];
}

export function createBlankWorld(name = 'Mi Nuevo Mundo'): WorldData {
  return {
    id: `custom_${Date.now().toString(36)}`,
    name,
    description: 'Mundo personalizado creado en el Editor BloxCraft.',
    sky: 'day',
    isBuiltIn: false,
    blocks: [
      b('grass', 0, -1, 0, 20, 1, 20, '#43a047'),
      b('spawn', 0, 0, 4, 4, 0.4, 4, '#29b6f6'),
      b('tree', -7, 0, -6, 2, 4, 2, '#2e7d32'),
      b('tree', 7, 0, -6, 2, 4, 2, '#388e3c'),
      b('coin', 0, 0.4, -4, 1, 1, 1, '#ffd600'),
    ],
  };
}

export function loadSavedWorlds(): WorldData[] {
  try {
    const raw = localStorage.getItem(STORAGE_WORLDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveCustomWorlds(customWorlds: WorldData[]) {
  try {
    localStorage.setItem(STORAGE_WORLDS_KEY, JSON.stringify(customWorlds));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSavedAvatar(): AvatarConfig {
  try {
    const raw = localStorage.getItem(STORAGE_AVATAR_KEY);
    if (!raw) return { ...DEFAULT_AVATAR };
    return { ...DEFAULT_AVATAR, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

export function saveAvatarConfig(avatar: AvatarConfig) {
  try {
    localStorage.setItem(STORAGE_AVATAR_KEY, JSON.stringify(avatar));
  } catch {
    // Ignore storage quota errors
  }
}
