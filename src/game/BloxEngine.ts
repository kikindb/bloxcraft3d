import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AppMode,
  AvatarConfig,
  BLOCK_CATALOG,
  BLOCK_SIZE_PRESETS,
  BlockData,
  EditorState,
  HudSnapshot,
  WorldData,
  WorldSkyPreset,
} from './types';
import { createProceduralTextures, ProceduralTextureBundle } from './textures';
import { AvatarRig, buildAvatarRig } from './avatarBuilder';
import { buildBlockInstance, BuiltBlockInstance } from './blockBuilder';
import { nextBlockId } from './worlds';
import { soundEngine } from './audio';

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
  size: number;
}

interface MovingPlatformState {
  blockId: string;
  baseX: number;
  baseY: number;
  baseZ: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  curX: number;
  curY: number;
  curZ: number;
  deltaX: number;
  deltaY: number;
  deltaZ: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onVictory: (stats: { time: number; coins: number; totalCoins: number; deaths: number }) => void;
  onWorldMutated: (blocks: BlockData[], canUndo: boolean, canRedo: boolean) => void;
  onTogglePause: () => void;
}

const SKY_CONFIGS: Record<
  WorldSkyPreset,
  { bg: number; fog: number; keyColor: number; keyInt: number; hemiSky: number; hemiGround: number; water: number }
> = {
  day: {
    bg: 0x7dd3fc,
    fog: 0xbae6fd,
    keyColor: 0xfff5e1,
    keyInt: 2.2,
    hemiSky: 0x93c5fd,
    hemiGround: 0x3f6212,
    water: 0x0284c7,
  },
  sunset: {
    bg: 0xfb923c,
    fog: 0xfdba74,
    keyColor: 0xffd199,
    keyInt: 2.35,
    hemiSky: 0xfde68a,
    hemiGround: 0x4c1d95,
    water: 0x1d4ed8,
  },
  twilight: {
    bg: 0x1e293b,
    fog: 0x334155,
    keyColor: 0xc7d2fe,
    keyInt: 1.85,
    hemiSky: 0x6366f1,
    hemiGround: 0x0f172a,
    water: 0x0f172a,
  },
};

// Module-level reusable math helpers (Zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _rayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _rayHit = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BloxEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private orbitControls: OrbitControls;
  private textures: ProceduralTextureBundle;
  private envTexture: THREE.Texture;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private oceanMesh: THREE.Mesh;
  private cloudsGroup: THREE.Group;
  private distantIslandsGroup: THREE.Group;

  // World state
  private currentWorld!: WorldData;
  private blockInstances = new Map<string, BuiltBlockInstance>();
  private blockGroup = new THREE.Group();
  private movingStates = new Map<string, MovingPlatformState>();

  // Avatar & Player physics state
  private avatarConfig: AvatarConfig;
  private avatarRig!: AvatarRig;
  private contactShadowMesh: THREE.Mesh;
  private avatarPedestal: THREE.Group;

  private playerPos = new THREE.Vector3(0, 0.5, 2);
  private playerVel = new THREE.Vector3();
  private playerFacing = Math.PI; // Facing -Z into the obby
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private doubleJumpUsed = false;
  private onIce = false;
  private boostTimer = 0;
  private squashY = 1;
  private squashVel = 0;
  private walkCycle = 0;
  private idleWaveTimer = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;

  // Gameplay run state
  private mode: AppMode = 'title';
  private paused = false;
  private victoryTriggered = false;
  private spawnPos = new THREE.Vector3(0, 1, 2);
  private activeCheckpointPos = new THREE.Vector3(0, 1, 2);
  private reachedCheckpoints = new Set<string>();
  private collectedCoins = new Set<string>();
  private elapsedRunSeconds = 0;
  private deaths = 0;
  private lastEventMessage: string | null = null;
  private eventMessageTimer = 0;

  // Play camera state
  private camYaw = 0; // 0 => camera behind +Z looking toward -Z
  private camPitch = 0.34;
  private camDist = 11.5;
  private camCurrentPos = new THREE.Vector3(0, 8, 14);
  private camCurrentLook = new THREE.Vector3(0, 2, 0);
  private avatarPreviewYaw = 0.35;

  // Input state
  private heldKeys = new Set<string>();
  private activeCanvasPointers = new Map<number, { x: number; y: number }>();
  private activeDragPointerId: number | null = null;
  private isDraggingPointer = false;
  private pointerDownPos = new THREE.Vector2();
  private lastPointerPos = new THREE.Vector2();
  private pointerDragDistance = 0;
  private pointerButton = 0;
  private lastPinchDist = 0;

  // Virtual touch controls state (mobile & tablet)
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private virtualSprint = false;
  private virtualEditorPanX = 0;
  private virtualEditorPanZ = 0;
  private virtualEditorPanY = 0;

  // Editor state
  private editorState: EditorState = {
    tool: 'place',
    blockType: 'stud',
    color: '#1e88e5',
    sizePresetIndex: 0,
    rotationStep: 0,
  };
  private editorGrid: THREE.GridHelper;
  private ghostMesh: THREE.Mesh;
  private ghostWireframe: THREE.LineSegments;
  private highlightBox: THREE.LineSegments;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastRaycastMs = 0;
  private hoveredBlockId: string | null = null;
  private ghostValid = false;
  private ghostPos = new THREE.Vector3();

  // Undo/Redo stack
  private undoStack: BlockData[][] = [];
  private redoStack: BlockData[][] = [];

  // Particle Pool (InstancedMesh)
  private particles: Particle[] = [];
  private particleInstanced: THREE.InstancedMesh;
  private readonly MAX_PARTICLES = 120;

  // Lifecycle & Timing
  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private simTime = 0;
  private lastHudEmit = 0;

  constructor(
    container: HTMLElement,
    initialWorld: WorldData,
    initialAvatar: AvatarConfig,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.avatarConfig = { ...initialAvatar };
    this.isSoftwareGl = detectSoftwareWebGL();

    // Renderer setup following Three.js skill standards
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    // Scene & Studio Environment Map
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.15, 360);
    this.camera.position.set(14, 10, 16);

    // OrbitControls (used in Editor mode)
    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enableDamping = !this.isSoftwareGl;
    this.orbitControls.dampingFactor = 0.08;
    this.orbitControls.maxPolarAngle = Math.PI * 0.49;
    this.orbitControls.minDistance = 4;
    this.orbitControls.maxDistance = 120;
    this.orbitControls.enabled = false;

    // Procedural Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // 3-Point Warm/Cool Studio + Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x3f6212, 0.9);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5e1, 2.2);
    this.keyLight.position.set(28, 48, 24);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -65;
    this.keyLight.shadow.camera.right = 65;
    this.keyLight.shadow.camera.top = 65;
    this.keyLight.shadow.camera.bottom = -65;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 180;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
    this.rimLight.position.set(-24, 18, -32);
    this.scene.add(this.rimLight);

    // Expansive Outdoor Ocean & Horizon Islands
    const oceanGeo = new THREE.PlaneGeometry(700, 700);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.22,
      metalness: 0.18,
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = -6.5;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    this.distantIslandsGroup = this.buildDistantArchipelago();
    this.scene.add(this.distantIslandsGroup);

    this.cloudsGroup = this.buildBlockyClouds();
    this.scene.add(this.cloudsGroup);

    // World blocks group
    this.scene.add(this.blockGroup);

    // Avatar Pedestal (shown subtly during Avatar Studio mode)
    this.avatarPedestal = this.buildAvatarPedestal();
    this.avatarPedestal.visible = false;
    this.scene.add(this.avatarPedestal);

    // Contact Shadow under Player
    const shadowGeo = new THREE.PlaneGeometry(1.5, 1.5);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.scene.add(this.contactShadowMesh);

    // Build Player Avatar
    this.rebuildAvatar(this.avatarConfig);

    // Editor Helpers (Grid + Ghost Placement Preview + Highlight Wireframe)
    this.editorGrid = new THREE.GridHelper(120, 60, 0x38bdf8, 0x1e293b);
    this.editorGrid.position.y = 0.02;
    this.editorGrid.visible = false;
    this.scene.add(this.editorGrid);

    const ghostGeo = new THREE.BoxGeometry(1, 1, 1);
    const ghostMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
    this.ghostMesh.visible = false;
    const wireGeo = new THREE.EdgesGeometry(ghostGeo);
    const wireMat = new THREE.LineBasicMaterial({ color: 0xe0f2fe });
    this.ghostWireframe = new THREE.LineSegments(wireGeo, wireMat);
    this.ghostMesh.add(this.ghostWireframe);
    this.scene.add(this.ghostMesh);

    const hlGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04));
    const hlMat = new THREE.LineBasicMaterial({ color: 0xf43f5e });
    this.highlightBox = new THREE.LineSegments(hlGeo, hlMat);
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Pooled InstancedMesh Particles
    const pGeo = new THREE.BoxGeometry(1, 1, 1);
    const pMat = new THREE.MeshStandardMaterial({
      roughness: 0.3,
      metalness: 0.1,
    });
    this.particleInstanced = new THREE.InstancedMesh(pGeo, pMat, this.MAX_PARTICLES);
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        color: new THREE.Color(0xffffff),
        life: 0,
        maxLife: 1,
        size: 0.2,
      });
      this.particleInstanced.setMatrixAt(i, zeroMat);
      this.particleInstanced.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleInstanced);

    // Load initial world
    this.loadWorld(initialWorld, false);

    // Pre-warm shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildDistantArchipelago(): THREE.Group {
    const group = new THREE.Group();
    const islandSpecs = [
      { x: -62, z: -28, r: 16, h: 7, color: 0x388e3c },
      { x: 64, z: -48, r: 22, h: 11, color: 0x2e7d32 },
      { x: -54, z: -102, r: 20, h: 14, color: 0x43a047 },
      { x: 58, z: -118, r: 18, h: 9, color: 0x388e3c },
      { x: 0, z: -175, r: 30, h: 18, color: 0x2e7d32 },
      { x: -75, z: 32, r: 19, h: 8, color: 0x43a047 },
      { x: 70, z: 26, r: 17, h: 10, color: 0x388e3c },
    ];
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });

    for (const spec of islandSpecs) {
      const isl = new THREE.Group();
      isl.position.set(spec.x, -6.5, spec.z);

      const beach = new THREE.Mesh(new THREE.BoxGeometry(spec.r * 1.3, 2.2, spec.r * 1.2), sandMat);
      beach.position.y = 1.1;

      const cliff = new THREE.Mesh(new THREE.BoxGeometry(spec.r, spec.h, spec.r * 0.95), rockMat);
      cliff.position.y = 2.2 + spec.h / 2;

      const capMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.8 });
      const cap = new THREE.Mesh(new THREE.BoxGeometry(spec.r * 1.06, 2.2, spec.r * 1.02), capMat);
      cap.position.y = 2.2 + spec.h + 1.1;

      isl.add(beach, cliff, cap);
      group.add(isl);
    }
    return group;
  }

  private buildBlockyClouds(): THREE.Group {
    const group = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    });
    const positions = [
      [-32, 34, -22, 1.2],
      [26, 38, -46, 1.5],
      [-24, 42, -88, 1.4],
      [38, 36, -110, 1.1],
      [0, 44, -64, 1.6],
      [-48, 32, 18, 1.0],
      [42, 35, 14, 1.3],
    ];
    for (const [x, y, z, s] of positions) {
      const c = new THREE.Group();
      c.position.set(x, y, z);
      const main = new THREE.Mesh(new THREE.BoxGeometry(10 * s, 2.2 * s, 5 * s), cloudMat);
      const puff1 = new THREE.Mesh(new THREE.BoxGeometry(6 * s, 2 * s, 4 * s), cloudMat);
      puff1.position.set(1.5 * s, 1.4 * s, 0.4 * s);
      const puff2 = new THREE.Mesh(new THREE.BoxGeometry(4.5 * s, 1.6 * s, 3.5 * s), cloudMat);
      puff2.position.set(-2.5 * s, 1.1 * s, -0.5 * s);
      c.add(main, puff1, puff2);
      group.add(c);
    }
    return group;
  }

  private buildAvatarPedestal(): THREE.Group {
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.35, 24), baseMat);
    base.position.y = -0.175;
    base.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.06, 8, 32), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    group.add(base, ring);
    return group;
  }

  public applySkyPreset(sky: WorldSkyPreset) {
    const cfg = SKY_CONFIGS[sky] ?? SKY_CONFIGS.day;
    this.scene.background = new THREE.Color(cfg.bg);
    this.scene.fog = new THREE.FogExp2(cfg.fog, 0.0052);
    this.keyLight.color.setHex(cfg.keyColor);
    this.keyLight.intensity = cfg.keyInt;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    (this.oceanMesh.material as THREE.MeshStandardMaterial).color.setHex(cfg.water);
    if (this.currentWorld) {
      this.currentWorld.sky = sky;
    }
  }

  public loadWorld(world: WorldData, resetUndo = true) {
    this.currentWorld = {
      ...world,
      blocks: world.blocks.map((b) => ({ ...b })),
    };

    // Clear existing block meshes
    this.blockInstances.forEach((inst) => {
      this.blockGroup.remove(inst.group);
      inst.dispose();
    });
    this.blockInstances.clear();
    this.movingStates.clear();

    // Build all blocks
    for (const bData of this.currentWorld.blocks) {
      this.mountBlock(bData);
    }

    this.applySkyPreset(this.currentWorld.sky);

    if (resetUndo) {
      this.undoStack = [];
      this.redoStack = [];
    }

    this.resetRun();
    this.emitWorldMutated();
    this.emitHud(true);
  }

  private mountBlock(bData: BlockData) {
    const inst = buildBlockInstance(bData, this.textures, this.isSoftwareGl);
    this.blockGroup.add(inst.group);
    this.blockInstances.set(bData.id, inst);

    if (bData.type === 'moving') {
      this.movingStates.set(bData.id, {
        blockId: bData.id,
        baseX: bData.x,
        baseY: bData.y,
        baseZ: bData.z,
        prevX: bData.x,
        prevY: bData.y,
        prevZ: bData.z,
        curX: bData.x,
        curY: bData.y,
        curZ: bData.z,
        deltaX: 0,
        deltaY: 0,
        deltaZ: 0,
      });
    }
  }

  private unmountBlock(blockId: string) {
    const inst = this.blockInstances.get(blockId);
    if (!inst) return;
    this.blockGroup.remove(inst.group);
    inst.dispose();
    this.blockInstances.delete(blockId);
    this.movingStates.delete(blockId);
  }

  public rebuildAvatar(config: AvatarConfig, celebrate = false) {
    this.avatarConfig = { ...config };
    if (this.avatarRig) {
      this.scene.remove(this.avatarRig.root);
      this.avatarRig.dispose();
    }
    this.avatarRig = buildAvatarRig(this.avatarConfig, this.textures);
    this.avatarRig.root.position.copy(this.playerPos);
    this.avatarRig.root.rotation.y = this.playerFacing;
    this.scene.add(this.avatarRig.root);

    if (celebrate) {
      this.squashY = 1.18;
      this.idleWaveTimer = 0.9;
      this.spawnParticles(
        this.playerPos.x,
        this.playerPos.y + 1.4,
        this.playerPos.z,
        new THREE.Color(config.accessoryColor),
        14,
        4.5
      );
    }
  }

  public setMode(newMode: AppMode) {
    this.mode = newMode;
    this.paused = false;
    this.heldKeys.clear();
    this.activeCanvasPointers.clear();
    this.activeDragPointerId = null;
    this.isDraggingPointer = false;
    this.lastPinchDist = 0;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.virtualSprint = false;
    this.virtualEditorPanX = 0;
    this.virtualEditorPanZ = 0;
    this.virtualEditorPanY = 0;

    const isEditor = newMode === 'editor';
    const isAvatar = newMode === 'avatar';

    this.orbitControls.enabled = isEditor;
    this.editorGrid.visible = isEditor;
    this.ghostMesh.visible = false;
    this.highlightBox.visible = false;
    this.avatarPedestal.visible = isAvatar;

    if (isEditor) {
      // Place editor camera looking at player/center area
      this.orbitControls.target.set(this.playerPos.x, Math.max(1, this.playerPos.y + 1), this.playerPos.z - 6);
      this.camera.position.set(this.playerPos.x + 14, this.playerPos.y + 14, this.playerPos.z + 12);
      this.orbitControls.update();
    } else if (isAvatar) {
      // Place avatar cleanly at spawn pad + show studio pedestal
      this.findSpawnPoint();
      this.playerPos.copy(this.spawnPos);
      this.playerVel.set(0, 0, 0);
      this.avatarPedestal.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      this.avatarRig.root.position.copy(this.playerPos);
      this.avatarPreviewYaw = 0.32;
      this.avatarRig.root.rotation.y = this.avatarPreviewYaw;
    } else if (newMode === 'play') {
      this.resetRun();
      this.camYaw = 0;
      this.camPitch = 0.34;
      this.camDist = 11.5;
    } else if (newMode === 'title') {
      this.findSpawnPoint();
      this.playerPos.copy(this.spawnPos);
      this.playerVel.set(0, 0, 0);
      this.avatarRig.root.position.copy(this.playerPos);
      this.avatarRig.root.rotation.y = 0.25;
    }

    this.emitHud(true);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.heldKeys.clear();
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      this.virtualEditorPanX = 0;
      this.virtualEditorPanZ = 0;
      this.virtualEditorPanY = 0;
    }
  }

  public setVirtualMove(x: number, z: number) {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public setVirtualSprint(active: boolean) {
    this.virtualSprint = active;
  }

  public triggerVirtualJump() {
    soundEngine.unlock();
    if (this.mode === 'play' && !this.paused) {
      this.jumpBufferTimer = 0.14;
    }
  }

  public zoomCamera(delta: number) {
    if (this.mode === 'play' && !this.paused) {
      this.camDist = THREE.MathUtils.clamp(this.camDist + delta, 5.5, 22);
    }
  }

  public setVirtualEditorPan(x: number, z: number, y: number) {
    this.virtualEditorPanX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualEditorPanZ = THREE.MathUtils.clamp(z, -1, 1);
    this.virtualEditorPanY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public recenterEditorCamera() {
    if (this.mode !== 'editor') return;
    this.findSpawnPoint();
    this.orbitControls.target.set(this.spawnPos.x, Math.max(1, this.spawnPos.y + 1), this.spawnPos.z - 6);
    this.camera.position.set(this.spawnPos.x + 14, this.spawnPos.y + 14, this.spawnPos.z + 12);
    this.orbitControls.update();
    soundEngine.playUiPop();
  }

  public setEditorState(next: Partial<EditorState>) {
    this.editorState = { ...this.editorState, ...next };
    this.ghostValid = false;
    this.ghostMesh.visible = false;
    this.highlightBox.visible = false;
    this.emitHud(true);
  }

  public getBlocksSnapshot(): BlockData[] {
    return this.currentWorld.blocks.map((b) => ({ ...b }));
  }

  private findSpawnPoint() {
    const spawnBlock = this.currentWorld.blocks.find((b) => b.type === 'spawn');
    if (spawnBlock) {
      this.spawnPos.set(spawnBlock.x, spawnBlock.y + spawnBlock.h + 0.02, spawnBlock.z);
    } else {
      this.spawnPos.set(0, 0.2, 0);
    }
  }

  public resetRun() {
    this.findSpawnPoint();
    this.activeCheckpointPos.copy(this.spawnPos);
    this.playerPos.copy(this.spawnPos);
    this.playerVel.set(0, 0, 0);
    this.playerFacing = Math.PI;
    this.grounded = false;
    this.doubleJumpUsed = false;
    this.boostTimer = 0;
    this.reachedCheckpoints.clear();
    this.collectedCoins.clear();
    this.elapsedRunSeconds = 0;
    this.deaths = 0;
    this.victoryTriggered = false;
    this.lastEventMessage = null;

    // Restore coin visibility & checkpoint flag colors
    this.blockInstances.forEach((inst) => {
      if (inst.data.type === 'coin') {
        inst.group.visible = true;
      }
      if (inst.data.type === 'checkpoint' && inst.flagMaterial) {
        inst.flagMaterial.color.set('#f59e0b');
        inst.flagMaterial.emissive.set('#d97706');
      }
    });

    if (this.avatarRig) {
      this.avatarRig.root.position.copy(this.playerPos);
      this.avatarRig.root.rotation.y = this.playerFacing;
    }
    this.emitHud(true);
  }

  private pushUndoState() {
    this.undoStack.push(this.getBlocksSnapshot());
    if (this.undoStack.length > 40) this.undoStack.shift();
    this.redoStack = [];
  }

  public undo() {
    if (this.undoStack.length === 0) return;
    this.redoStack.push(this.getBlocksSnapshot());
    const prev = this.undoStack.pop()!;
    this.applyBlocksFromHistory(prev);
    soundEngine.playUiPop();
  }

  public redo() {
    if (this.redoStack.length === 0) return;
    this.undoStack.push(this.getBlocksSnapshot());
    const next = this.redoStack.pop()!;
    this.applyBlocksFromHistory(next);
    soundEngine.playUiPop();
  }

  private applyBlocksFromHistory(blocks: BlockData[]) {
    this.currentWorld.blocks = blocks.map((b) => ({ ...b }));
    this.blockInstances.forEach((inst) => {
      this.blockGroup.remove(inst.group);
      inst.dispose();
    });
    this.blockInstances.clear();
    this.movingStates.clear();
    for (const bData of this.currentWorld.blocks) {
      this.mountBlock(bData);
    }
    this.emitWorldMutated();
    this.emitHud(true);
  }

  private emitWorldMutated() {
    this.callbacks.onWorldMutated(
      this.getBlocksSnapshot(),
      this.undoStack.length > 0,
      this.redoStack.length > 0
    );
  }

  private pushEventMessage(msg: string) {
    this.lastEventMessage = msg;
    this.eventMessageTimer = 2.2;
    this.emitHud(true);
  }

  private emitHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 120) return;
    this.lastHudEmit = now;

    let totalCoins = 0;
    let totalCheckpoints = 0;
    for (const b of this.currentWorld.blocks) {
      if (b.type === 'coin') totalCoins++;
      if (b.type === 'checkpoint') totalCheckpoints++;
    }
    const catItem = BLOCK_CATALOG.find((c) => c.type === this.editorState.blockType);

    this.callbacks.onHudUpdate({
      coinsCollected: this.collectedCoins.size,
      totalCoins,
      checkpointsReached: this.reachedCheckpoints.size,
      totalCheckpoints,
      elapsedSeconds: this.elapsedRunSeconds,
      deaths: this.deaths,
      speedBoostActive: this.boostTimer > 0,
      blockCount: this.currentWorld.blocks.length,
      selectedBlockLabel: catItem?.label ?? 'Bloque',
      lastEventMessage: this.lastEventMessage,
    });
  }

  private spawnParticles(x: number, y: number, z: number, color: THREE.Color, count: number, speed = 5) {
    let spawned = 0;
    for (let i = 0; i < this.MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.pos.set(x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.4);
        const angle = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.7);
        p.vel.set(Math.cos(angle) * spd, speed * (0.45 + Math.random() * 0.7), Math.sin(angle) * spd);
        p.color.copy(color);
        p.maxLife = 0.38 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.size = 0.14 + Math.random() * 0.16;
        spawned++;
      }
    }
  }

  private updateParticles(dt: number) {
    let anyChanged = false;
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleInstanced.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      const s = p.size * t;
      _scale.set(s, s, s);
      _quat.setFromEuler(new THREE.Euler(p.life * 6, p.life * 5, 0));
      _mat4.compose(p.pos, _quat, _scale);
      this.particleInstanced.setMatrixAt(i, _mat4);
      this.particleInstanced.setColorAt(i, p.color);
    }
    if (anyChanged) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  // Event bindings
  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    // Ignore keyboard shortcuts if user is typing in an input field
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    soundEngine.unlock();

    if (e.code === 'Escape') {
      if (this.mode === 'play') {
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (this.mode === 'editor') {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault();
        this.redo();
        return;
      }
      if (e.code === 'KeyR') {
        this.editorState.rotationStep = (this.editorState.rotationStep + 1) % 4;
        soundEngine.playUiPop();
        return;
      }
    }

    if (e.code === 'Space' && !e.repeat) {
      if (this.mode === 'play' && !this.paused) {
        e.preventDefault();
        this.jumpBufferTimer = 0.14;
      }
    }

    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
    this.activeCanvasPointers.clear();
    this.activeDragPointerId = null;
    this.isDraggingPointer = false;
    this.lastPinchDist = 0;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.virtualEditorPanX = 0;
    this.virtualEditorPanZ = 0;
    this.virtualEditorPanY = 0;
  };

  private onPointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    this.activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activeCanvasPointers.size === 1) {
      this.activeDragPointerId = e.pointerId;
      this.isDraggingPointer = true;
      this.pointerButton = e.button;
      this.pointerDownPos.set(e.clientX, e.clientY);
      this.lastPointerPos.set(e.clientX, e.clientY);
      this.pointerDragDistance = 0;
      this.lastPinchDist = 0;
    } else if (this.activeCanvasPointers.size === 2) {
      // Cancel single-tap editor click when starting a 2-finger pinch/pan gesture
      this.pointerDragDistance = 999;
      const pts = Array.from(this.activeCanvasPointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.activeCanvasPointers.has(e.pointerId)) {
      this.activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom in Play mode
    if (this.mode === 'play' && !this.paused && this.activeCanvasPointers.size === 2) {
      const pts = Array.from(this.activeCanvasPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.lastPinchDist > 0) {
        const delta = this.lastPinchDist - dist;
        this.camDist = THREE.MathUtils.clamp(this.camDist + delta * 0.04, 5.5, 22);
      }
      this.lastPinchDist = dist;
      return;
    }

    if (this.isDraggingPointer && e.pointerId === this.activeDragPointerId) {
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.lastPointerPos.set(e.clientX, e.clientY);
      this.pointerDragDistance += Math.hypot(dx, dy);

      if (this.mode === 'play' && !this.paused) {
        const sensitivity = e.pointerType === 'touch' ? 0.008 : 0.0065;
        this.camYaw -= dx * sensitivity;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * (sensitivity * 0.85), 0.08, 1.28);
      } else if (this.mode === 'avatar') {
        this.avatarPreviewYaw += dx * 0.011;
      }
    }

    if (this.mode === 'editor' && e.pointerType !== 'touch') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const now = performance.now();
      if (now - this.lastRaycastMs > 30) {
        this.lastRaycastMs = now;
        this.updateEditorGhost();
      }
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activeCanvasPointers.delete(e.pointerId);
    if (this.activeCanvasPointers.size < 2) {
      this.lastPinchDist = 0;
    }

    if (e.pointerId !== this.activeDragPointerId) return;

    const tapThreshold = e.pointerType === 'touch' ? 14 : 7;
    const wasClick = this.isDraggingPointer && this.pointerDragDistance < tapThreshold;
    this.isDraggingPointer = false;
    this.activeDragPointerId = null;

    if (this.mode === 'editor' && wasClick) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.updateEditorGhost();
      this.handleEditorClick(e.pointerType === 'touch' ? 0 : this.pointerButton);
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode === 'play' && !this.paused) {
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.009, 5.5, 22);
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
  }

  // Editor Raycasting & Block Operations
  private getSelectedBlockSize(): { w: number; h: number; d: number } {
    const cat = BLOCK_CATALOG.find((c) => c.type === this.editorState.blockType);
    const base = cat?.fixedSize ?? BLOCK_SIZE_PRESETS[this.editorState.sizePresetIndex]?.size ?? { w: 2, h: 1, d: 2 };
    const rotOdd = this.editorState.rotationStep % 2 === 1;
    return rotOdd ? { w: base.d, h: base.h, d: base.w } : { ...base };
  }

  private updateEditorGhost() {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hitMeshes: THREE.Object3D[] = [];
    this.blockInstances.forEach((inst) => hitMeshes.push(inst.hitMesh));

    const hits = this.raycaster.intersectObjects(hitMeshes, false);
    this.hoveredBlockId = null;
    this.ghostValid = false;
    this.ghostMesh.visible = false;
    this.highlightBox.visible = false;

    const tool = this.editorState.tool;
    const size = this.getSelectedBlockSize();

    if (tool === 'erase' || tool === 'paint') {
      if (hits.length > 0) {
        const blockId = hits[0].object.userData.blockId as string | undefined;
        if (blockId) {
          const inst = this.blockInstances.get(blockId);
          if (inst) {
            this.hoveredBlockId = blockId;
            const d = inst.data;
            this.highlightBox.scale.set(d.w, Math.max(0.5, d.h), d.d);
            this.highlightBox.position.set(d.x, d.y + Math.max(0.5, d.h) / 2, d.z);
            (this.highlightBox.material as THREE.LineBasicMaterial).color.setHex(
              tool === 'erase' ? 0xf43f5e : 0xfbbf24
            );
            this.highlightBox.visible = true;
          }
        }
      }
      return;
    }

    // Place tool
    if (hits.length > 0) {
      const hit = hits[0];
      const blockId = hit.object.userData.blockId as string | undefined;
      this.hoveredBlockId = blockId ?? null;
      const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld).round() ?? new THREE.Vector3(0, 1, 0);

      // Compute snapped placement position flush with hit surface
      const targetX = Math.round(hit.point.x + normal.x * (size.w * 0.5));
      const targetZ = Math.round(hit.point.z + normal.z * (size.d * 0.5));
      let targetY = Math.round((hit.point.y + (normal.y < 0 ? -size.h : 0)) * 2) / 2;
      if (normal.y > 0.5 && blockId) {
        const below = this.blockInstances.get(blockId)?.data;
        if (below) targetY = below.y + below.h;
      }

      this.ghostPos.set(targetX, targetY, targetZ);
      this.ghostValid = true;
    } else if (this.raycaster.ray.intersectPlane(_rayPlane, _rayHit)) {
      if (Math.abs(_rayHit.x) <= 60 && Math.abs(_rayHit.z) <= 130) {
        this.ghostPos.set(Math.round(_rayHit.x), 0, Math.round(_rayHit.z));
        this.ghostValid = true;
      }
    }

    if (this.ghostValid) {
      this.ghostMesh.scale.set(size.w, size.h, size.d);
      this.ghostMesh.position.set(this.ghostPos.x, this.ghostPos.y + size.h / 2, this.ghostPos.z);
      (this.ghostMesh.material as THREE.MeshStandardMaterial).color.set(this.editorState.color);
      this.ghostMesh.visible = true;
    }
  }

  private handleEditorClick(button: number) {
    // Right-click always erases hovered block quickly
    if (button === 2 || this.editorState.tool === 'erase') {
      if (!this.hoveredBlockId) return;
      const target = this.currentWorld.blocks.find((b) => b.id === this.hoveredBlockId);
      if (!target) return;
      this.pushUndoState();
      this.currentWorld.blocks = this.currentWorld.blocks.filter((b) => b.id !== this.hoveredBlockId);
      this.unmountBlock(this.hoveredBlockId);
      this.spawnParticles(target.x, target.y + target.h * 0.5, target.z, new THREE.Color(target.color), 10, 4);
      soundEngine.playBlockErase();
      this.hoveredBlockId = null;
      this.highlightBox.visible = false;
      this.emitWorldMutated();
      this.emitHud(true);
      return;
    }

    if (this.editorState.tool === 'paint') {
      if (!this.hoveredBlockId) return;
      const idx = this.currentWorld.blocks.findIndex((b) => b.id === this.hoveredBlockId);
      if (idx === -1) return;
      this.pushUndoState();
      const updated = { ...this.currentWorld.blocks[idx], color: this.editorState.color };
      this.currentWorld.blocks[idx] = updated;
      this.unmountBlock(updated.id);
      this.mountBlock(updated);
      this.spawnParticles(updated.x, updated.y + updated.h * 0.5, updated.z, new THREE.Color(updated.color), 8, 3.5);
      soundEngine.playBlockPlace();
      this.emitWorldMutated();
      return;
    }

    // Place tool
    if (this.editorState.tool === 'place' && this.ghostValid) {
      const size = this.getSelectedBlockSize();
      const type = this.editorState.blockType;
      const newBlock: BlockData = {
        id: nextBlockId(type),
        type,
        x: this.ghostPos.x,
        y: this.ghostPos.y,
        z: this.ghostPos.z,
        w: size.w,
        h: size.h,
        d: size.d,
        color: this.editorState.color,
        rotationY: (this.editorState.rotationStep * Math.PI) / 2,
        ...(type === 'moving' ? { moveAxis: 'x', moveRange: 5, moveSpeed: 1.5 } : {}),
      };

      this.pushUndoState();
      // If placing a new spawn pad, keep single spawn by removing old spawn
      if (type === 'spawn') {
        const oldSpawn = this.currentWorld.blocks.find((b) => b.type === 'spawn');
        if (oldSpawn) {
          this.currentWorld.blocks = this.currentWorld.blocks.filter((b) => b.id !== oldSpawn.id);
          this.unmountBlock(oldSpawn.id);
        }
      }

      this.currentWorld.blocks.push(newBlock);
      this.mountBlock(newBlock);
      this.spawnParticles(newBlock.x, newBlock.y + newBlock.h * 0.5, newBlock.z, new THREE.Color(newBlock.color), 9, 3.8);
      soundEngine.playBlockPlace();
      this.emitWorldMutated();
      this.emitHud(true);
    }
  }

  // Physics & Simulation Loop
  private updateWorldAnimations(dt: number) {
    this.simTime += dt;

    // Gentle cloud drift
    for (let i = 0; i < this.cloudsGroup.children.length; i++) {
      const c = this.cloudsGroup.children[i];
      c.position.x += dt * (0.4 + (i % 3) * 0.18);
      if (c.position.x > 75) c.position.x = -75;
    }

    // Animate moving platforms, coins, flags, trophies
    this.blockInstances.forEach((inst) => {
      const d = inst.data;
      if (d.type === 'moving') {
        const st = this.movingStates.get(d.id);
        if (st) {
          st.prevX = st.curX;
          st.prevY = st.curY;
          st.prevZ = st.curZ;
          const speed = d.moveSpeed ?? 1.5;
          const range = d.moveRange ?? 5;
          const offset = Math.sin(this.simTime * speed) * range;
          st.curX = st.baseX + (d.moveAxis === 'x' ? offset : 0);
          st.curY = st.baseY + (d.moveAxis === 'y' ? offset : 0);
          st.curZ = st.baseZ + (d.moveAxis === 'z' ? offset : 0);
          st.deltaX = st.curX - st.prevX;
          st.deltaY = st.curY - st.prevY;
          st.deltaZ = st.curZ - st.prevZ;
          inst.group.position.set(st.curX, st.curY, st.curZ);
        }
      } else if (d.type === 'coin' && inst.animTarget && inst.group.visible) {
        inst.animTarget.rotation.y += dt * 2.8;
        inst.animTarget.position.y = 0.95 + Math.sin(this.simTime * 3.4 + d.x) * 0.16;
      } else if (d.type === 'checkpoint' && inst.animTarget) {
        inst.animTarget.rotation.y = Math.sin(this.simTime * 4 + d.z) * 0.22;
      } else if (d.type === 'finish' && inst.animTarget) {
        inst.animTarget.rotation.y += dt * 1.4;
        inst.animTarget.position.y = d.h + 1.35 + Math.sin(this.simTime * 2.5) * 0.14;
      }
    });
  }

  private getBlockCurrentBounds(b: BlockData) {
    const st = b.type === 'moving' ? this.movingStates.get(b.id) : undefined;
    const cx = st ? st.curX : b.x;
    const cy = st ? st.curY : b.y;
    const cz = st ? st.curZ : b.z;
    return {
      minX: cx - b.w / 2,
      maxX: cx + b.w / 2,
      minY: cy,
      maxY: cy + b.h,
      minZ: cz - b.d / 2,
      maxZ: cz + b.d / 2,
      movingState: st,
    };
  }

  private triggerHazardRespawn() {
    this.deaths += 1;
    this.hitstopTimer = 0.06;
    this.shakeIntensity = 0.55;
    soundEngine.playHazard();
    this.spawnParticles(this.playerPos.x, this.playerPos.y + 1, this.playerPos.z, new THREE.Color('#ff5722'), 22, 7);
    this.playerPos.copy(this.activeCheckpointPos);
    this.playerVel.set(0, 2.5, 0);
    this.boostTimer = 0;
    this.squashY = 0.72;
    this.pushEventMessage('¡Cuidado! Reapareces en tu último checkpoint');
    this.emitHud(true);
  }

  private updatePlayPhysics(dt: number) {
    if (this.paused) return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (!this.victoryTriggered) {
      this.elapsedRunSeconds += dt;
    }

    if (this.eventMessageTimer > 0) {
      this.eventMessageTimer -= dt;
      if (this.eventMessageTimer <= 0) {
        this.lastEventMessage = null;
        this.emitHud(true);
      }
    }

    // Q/E keyboard camera orbit
    if (this.heldKeys.has('KeyQ')) this.camYaw += dt * 2.1;
    if (this.heldKeys.has('KeyE')) this.camYaw -= dt * 2.1;

    // Movement input relative to camera yaw (keyboard + analog virtual joystick)
    let inputX = this.virtualMoveX;
    let inputZ = this.virtualMoveZ;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inputZ -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inputZ += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inputX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inputX += 1;

    const rawMag = Math.hypot(inputX, inputZ);
    const hasInput = rawMag > 0.08;
    const isSprinting = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight') || this.virtualSprint;

    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    const baseSpeed = isSprinting ? 12.2 : 8.8;
    const maxSpeed = this.boostTimer > 0 ? 17.5 : baseSpeed;

    if (hasInput) {
      const clampedMag = Math.min(1, rawMag);
      inputX = (inputX / rawMag) * clampedMag;
      inputZ = (inputZ / rawMag) * clampedMag;

      // Rotate input by camYaw
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      const moveX = inputX * cos + inputZ * sin;
      const moveZ = -inputX * sin + inputZ * cos;

      const accel = this.grounded ? (this.onIce ? 5.5 : 42) : 20;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, moveX * maxSpeed, accel * 0.28, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, moveZ * maxSpeed, accel * 0.28, dt);

      const targetYaw = Math.atan2(moveX, moveZ);
      // Shortest angular interpolation
      let diff = targetYaw - this.playerFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerFacing += diff * (1 - Math.exp(-14 * dt));
    } else {
      const decel = this.grounded ? (this.onIce ? 1.4 : 15) : 2.5;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, decel, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, decel, dt);
    }

    // Coyote time & Jump buffering
    if (this.grounded) {
      this.coyoteTimer = 0.13;
      this.doubleJumpUsed = false;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.playerVel.y = 13.4;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashY = 1.24;
        soundEngine.playJump(false);
        this.spawnParticles(this.playerPos.x, this.playerPos.y + 0.1, this.playerPos.z, new THREE.Color('#ffffff'), 6, 3.0);
      } else if (!this.doubleJumpUsed) {
        this.playerVel.y = 12.2;
        this.doubleJumpUsed = true;
        this.jumpBufferTimer = 0;
        this.squashY = 1.22;
        soundEngine.playJump(true);
        this.spawnParticles(this.playerPos.x, this.playerPos.y + 0.15, this.playerPos.z, new THREE.Color('#38bdf8'), 9, 3.8);
      }
    }

    // Gravity
    this.playerVel.y -= 32 * dt;
    if (this.playerVel.y < -34) this.playerVel.y = -34;

    const prevY = this.playerPos.y;
    const wasGrounded = this.grounded;
    const prevVelY = this.playerVel.y;

    // Move horizontally first, then resolve X/Z collisions
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;

    const pHalfW = 0.44 * this.avatarConfig.bodyScale;
    const pHeight = 2.35 * this.avatarConfig.bodyScale;

    for (const b of this.currentWorld.blocks) {
      if (b.type === 'coin' || b.type === 'tree') continue;
      const box = this.getBlockCurrentBounds(b);

      // Vertical overlap check (skip step-ups <= 0.45)
      if (this.playerPos.y + pHeight > box.minY + 0.1 && this.playerPos.y + 0.45 < box.maxY) {
        if (
          this.playerPos.x + pHalfW > box.minX &&
          this.playerPos.x - pHalfW < box.maxX &&
          this.playerPos.z + pHalfW > box.minZ &&
          this.playerPos.z - pHalfW < box.maxZ
        ) {
          if (b.type === 'lava') {
            this.triggerHazardRespawn();
            return;
          }
          // Push out along shallowest horizontal axis
          const penLeft = this.playerPos.x + pHalfW - box.minX;
          const penRight = box.maxX - (this.playerPos.x - pHalfW);
          const penFront = this.playerPos.z + pHalfW - box.minZ;
          const penBack = box.maxZ - (this.playerPos.z - pHalfW);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);

          if (minPen === penLeft) {
            this.playerPos.x = box.minX - pHalfW;
            this.playerVel.x = Math.min(0, this.playerVel.x);
          } else if (minPen === penRight) {
            this.playerPos.x = box.maxX + pHalfW;
            this.playerVel.x = Math.max(0, this.playerVel.x);
          } else if (minPen === penFront) {
            this.playerPos.z = box.minZ - pHalfW;
            this.playerVel.z = Math.min(0, this.playerVel.z);
          } else {
            this.playerPos.z = box.maxZ + pHalfW;
            this.playerVel.z = Math.max(0, this.playerVel.z);
          }
        }
      }
    }

    // Move vertically & resolve floor/ceiling collisions
    this.playerPos.y += this.playerVel.y * dt;
    this.grounded = false;
    this.onIce = false;

    let standingBlock: BlockData | null = null;
    let standingMoving: MovingPlatformState | undefined;
    let shadowFloorY = -6.4;

    for (const b of this.currentWorld.blocks) {
      if (b.type === 'coin') {
        if (!this.collectedCoins.has(b.id)) {
          const dist = Math.hypot(
            this.playerPos.x - b.x,
            this.playerPos.y + 1.1 - (b.y + 0.95),
            this.playerPos.z - b.z
          );
          if (dist < 1.35) {
            this.collectedCoins.add(b.id);
            const inst = this.blockInstances.get(b.id);
            if (inst) inst.group.visible = false;
            soundEngine.playCoin(this.collectedCoins.size);
            this.spawnParticles(b.x, b.y + 0.95, b.z, new THREE.Color('#ffd600'), 14, 5.5);
            this.emitHud(true);
          }
        }
        continue;
      }

      if (b.type === 'tree') continue;

      const box = this.getBlockCurrentBounds(b);
      const horizOverlap =
        this.playerPos.x + pHalfW > box.minX &&
        this.playerPos.x - pHalfW < box.maxX &&
        this.playerPos.z + pHalfW > box.minZ &&
        this.playerPos.z - pHalfW < box.maxZ;

      if (!horizOverlap) continue;

      // Track floor below for contact shadow
      if (box.maxY <= this.playerPos.y + 0.25 && box.maxY > shadowFloorY) {
        shadowFloorY = box.maxY;
      }

      // Landing on top of block (including small step-ups)
      if (this.playerVel.y <= 0 && prevY >= box.maxY - 0.55 && this.playerPos.y <= box.maxY + 0.05) {
        this.playerPos.y = box.maxY;
        this.playerVel.y = 0;
        this.grounded = true;
        standingBlock = b;
        standingMoving = box.movingState;
        shadowFloorY = box.maxY;
      } else if (this.playerVel.y > 0 && prevY + pHeight <= box.minY + 0.2 && this.playerPos.y + pHeight >= box.minY) {
        // Head bump
        this.playerPos.y = box.minY - pHeight;
        this.playerVel.y = 0;
      }
    }

    // Carry player with moving platform
    if (standingMoving) {
      this.playerPos.x += standingMoving.deltaX;
      this.playerPos.y += standingMoving.deltaY;
      this.playerPos.z += standingMoving.deltaZ;
    }

    // Landing feel
    if (this.grounded && !wasGrounded && prevVelY < -6) {
      const impact = Math.min(1, Math.abs(prevVelY) / 24);
      this.squashY = 1 - impact * 0.28;
      soundEngine.playLand(impact);
      if (impact > 0.55) {
        this.spawnParticles(this.playerPos.x, this.playerPos.y + 0.08, this.playerPos.z, new THREE.Color('#e2e8f0'), 7, 3.2);
      }
    }

    // Special block triggers when standing on them
    if (standingBlock) {
      if (standingBlock.type === 'lava') {
        this.triggerHazardRespawn();
        return;
      } else if (standingBlock.type === 'ice') {
        this.onIce = true;
      } else if (standingBlock.type === 'trampoline') {
        this.playerVel.y = 22.5;
        this.grounded = false;
        this.doubleJumpUsed = false;
        this.squashY = 1.38;
        soundEngine.playBounce();
        this.spawnParticles(
          this.playerPos.x,
          this.playerPos.y + 0.2,
          this.playerPos.z,
          new THREE.Color('#00e676'),
          16,
          6.5
        );
      } else if (standingBlock.type === 'boost') {
        if (this.boostTimer < 1.2) {
          soundEngine.playBoost();
          this.spawnParticles(
            this.playerPos.x,
            this.playerPos.y + 0.3,
            this.playerPos.z,
            new THREE.Color('#ff9100'),
            10,
            5
          );
        }
        this.boostTimer = 2.0;
        // Propel forward along player facing or pad facing
        this.playerVel.x = Math.sin(this.playerFacing) * 17.5;
        this.playerVel.z = Math.cos(this.playerFacing) * 17.5;
      } else if (standingBlock.type === 'checkpoint') {
        if (!this.reachedCheckpoints.has(standingBlock.id)) {
          this.reachedCheckpoints.add(standingBlock.id);
          this.activeCheckpointPos.set(
            standingBlock.x,
            standingBlock.y + standingBlock.h + 0.05,
            standingBlock.z
          );
          const inst = this.blockInstances.get(standingBlock.id);
          if (inst?.flagMaterial) {
            inst.flagMaterial.color.set('#10b981');
            inst.flagMaterial.emissive.set('#059669');
          }
          soundEngine.playCheckpoint();
          this.spawnParticles(
            standingBlock.x,
            standingBlock.y + 2.2,
            standingBlock.z,
            new THREE.Color('#34d399'),
            22,
            6.5
          );
          this.pushEventMessage('¡Checkpoint activado!');
        }
      } else if (standingBlock.type === 'finish' && !this.victoryTriggered) {
        this.victoryTriggered = true;
        this.idleWaveTimer = 4;
        soundEngine.playVictory();
        this.spawnParticles(
          standingBlock.x,
          standingBlock.y + 2.0,
          standingBlock.z,
          new THREE.Color('#ffd54f'),
          36,
          8.5
        );
        let totalCoins = 0;
        for (const blk of this.currentWorld.blocks) {
          if (blk.type === 'coin') totalCoins++;
        }
        this.callbacks.onVictory({
          time: this.elapsedRunSeconds,
          coins: this.collectedCoins.size,
          totalCoins,
          deaths: this.deaths,
        });
      }
    }

    // Fall into ocean respawn
    if (this.playerPos.y < -6.2) {
      this.triggerHazardRespawn();
      return;
    }

    // Update contact shadow position & scale
    const heightAbove = Math.max(0, this.playerPos.y - shadowFloorY);
    this.contactShadowMesh.position.set(this.playerPos.x, shadowFloorY + 0.03, this.playerPos.z);
    const sScale = Math.max(0.35, 1.0 - heightAbove * 0.07);
    this.contactShadowMesh.scale.set(sScale, sScale, 1);
    (this.contactShadowMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0.08, 0.52 - heightAbove * 0.05);
    this.contactShadowMesh.visible = true;

    this.emitHud(false);
  }

  private updateAvatarAnimation(dt: number) {
    if (!this.avatarRig) return;

    // Spring-damper squash & stretch
    const springForce = (1 - this.squashY) * 190 - this.squashVel * 18;
    this.squashVel += springForce * dt;
    this.squashY = THREE.MathUtils.clamp(this.squashY + this.squashVel * dt, 0.65, 1.45);
    const invXZ = 1 / Math.sqrt(this.squashY);
    this.avatarRig.bodyGroup.scale.set(invXZ, this.squashY, invXZ);

    this.avatarRig.root.position.copy(this.playerPos);

    if (this.mode === 'avatar') {
      this.avatarRig.root.rotation.y = THREE.MathUtils.damp(
        this.avatarRig.root.rotation.y,
        this.avatarPreviewYaw,
        10,
        dt
      );
      this.contactShadowMesh.visible = false;
    } else if (this.mode === 'title') {
      this.avatarRig.root.rotation.y = 0.25 + Math.sin(this.simTime * 0.8) * 0.15;
      this.contactShadowMesh.position.set(this.playerPos.x, this.playerPos.y + 0.02, this.playerPos.z);
      this.contactShadowMesh.scale.set(1, 1, 1);
      this.contactShadowMesh.visible = true;
    } else {
      this.avatarRig.root.rotation.y = this.playerFacing;
    }

    const horizSpeed = this.mode === 'play' ? Math.hypot(this.playerVel.x, this.playerVel.z) : 0;

    if (this.mode === 'play' && !this.grounded) {
      // Airborne jump pose
      this.avatarRig.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.leftArmPivot.rotation.x, -2.5, 12, dt);
      this.avatarRig.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.rightArmPivot.rotation.x, -2.5, 12, dt);
      this.avatarRig.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.leftLegPivot.rotation.x, 0.42, 12, dt);
      this.avatarRig.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.rightLegPivot.rotation.x, -0.35, 12, dt);
      this.avatarRig.bodyGroup.position.y = THREE.MathUtils.damp(this.avatarRig.bodyGroup.position.y, 0, 10, dt);
    } else if (horizSpeed > 0.45) {
      // Crisp Roblox run cycle
      this.walkCycle += dt * (horizSpeed * 1.15);
      const swing = Math.sin(this.walkCycle) * Math.min(0.95, horizSpeed * 0.095);
      this.avatarRig.leftLegPivot.rotation.x = swing;
      this.avatarRig.rightLegPivot.rotation.x = -swing;
      this.avatarRig.leftArmPivot.rotation.x = -swing * 0.85;
      this.avatarRig.rightArmPivot.rotation.x = swing * 0.85;
      this.avatarRig.leftArmPivot.rotation.z = THREE.MathUtils.damp(this.avatarRig.leftArmPivot.rotation.z, 0.06, 10, dt);
      this.avatarRig.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.avatarRig.rightArmPivot.rotation.z, -0.06, 10, dt);
      this.avatarRig.bodyGroup.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.08;
    } else {
      // Idle breathing + friendly wave on title/avatar celebrate
      const breath = Math.sin(this.simTime * 2.4) * 0.03;
      this.avatarRig.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.leftLegPivot.rotation.x, 0, 10, dt);
      this.avatarRig.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.rightLegPivot.rotation.x, 0, 10, dt);
      this.avatarRig.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.leftArmPivot.rotation.x, breath, 10, dt);
      this.avatarRig.bodyGroup.position.y = THREE.MathUtils.damp(this.avatarRig.bodyGroup.position.y, 0, 10, dt);

      if (this.idleWaveTimer > 0 || this.mode === 'title') {
        if (this.idleWaveTimer > 0) this.idleWaveTimer -= dt;
        const wave = Math.sin(this.simTime * 7.5) * 0.35;
        this.avatarRig.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.rightArmPivot.rotation.x, -2.55, 10, dt);
        this.avatarRig.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.avatarRig.rightArmPivot.rotation.z, -0.35 + wave, 12, dt);
      } else {
        this.avatarRig.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.avatarRig.rightArmPivot.rotation.x, -breath, 10, dt);
        this.avatarRig.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.avatarRig.rightArmPivot.rotation.z, -0.05, 10, dt);
      }
      this.avatarRig.leftArmPivot.rotation.z = THREE.MathUtils.damp(this.avatarRig.leftArmPivot.rotation.z, 0.05, 10, dt);
    }
  }

  private updateCamera(dt: number) {
    if (this.mode === 'editor') {
      // WASD/QE free-fly camera pan for fast building
      const panSpeed = (this.heldKeys.has('ShiftLeft') ? 32 : 18) * dt;
      this.camera.getWorldDirection(_v1);
      _v1.y = 0;
      if (_v1.lengthSq() > 0.0001) _v1.normalize();
      _v2.crossVectors(_v1, this.camera.up).normalize();

      _v3.set(0, 0, 0);
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) _v3.addScaledVector(_v1, panSpeed);
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) _v3.addScaledVector(_v1, -panSpeed);
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) _v3.addScaledVector(_v2, panSpeed);
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) _v3.addScaledVector(_v2, -panSpeed);
      if (this.heldKeys.has('KeyE')) _v3.y += panSpeed * 0.7;
      if (this.heldKeys.has('KeyQ')) _v3.y -= panSpeed * 0.7;

      // Touch editor camera pan & elevation
      if (this.virtualEditorPanZ !== 0) _v3.addScaledVector(_v1, -this.virtualEditorPanZ * panSpeed);
      if (this.virtualEditorPanX !== 0) _v3.addScaledVector(_v2, this.virtualEditorPanX * panSpeed);
      if (this.virtualEditorPanY !== 0) _v3.y += this.virtualEditorPanY * panSpeed * 0.7;

      if (_v3.lengthSq() > 0) {
        this.camera.position.add(_v3);
        this.orbitControls.target.add(_v3);
      }
      this.orbitControls.update();
      return;
    }

    if (this.mode === 'title') {
      // Atmospheric slow orbit framing the island & waving avatar
      const angle = this.simTime * 0.22 + 0.55;
      const radius = 15.5;
      _v1.set(
        this.playerPos.x + Math.sin(angle) * radius,
        this.playerPos.y + 7.2 + Math.sin(this.simTime * 0.45) * 0.8,
        this.playerPos.z + Math.cos(angle) * radius
      );
      _v2.set(this.playerPos.x, this.playerPos.y + 2.0, this.playerPos.z - 4);
      this.camera.position.lerp(_v1, 1 - Math.exp(-3.5 * dt));
      this.camCurrentLook.lerp(_v2, 1 - Math.exp(-3.5 * dt));
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.mode === 'avatar') {
      // Hero studio close-up framing the avatar cleanly above bottom dock
      _v1.set(this.playerPos.x, this.playerPos.y + 1.85, this.playerPos.z + 5.6);
      _v2.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z);
      this.camera.position.lerp(_v1, 1 - Math.exp(-7 * dt));
      this.camCurrentLook.lerp(_v2, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    // Play Mode: Smooth third-person Roblox chase camera
    const targetFov = this.boostTimer > 0 ? 68 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;

    _v1.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      this.playerPos.y + 2.0 + vertDist,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist
    );

    if (this.shakeIntensity > 0.01) {
      _v1.x += (Math.random() - 0.5) * this.shakeIntensity;
      _v1.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    }

    this.camCurrentPos.lerp(_v1, 1 - Math.exp(-12 * dt));
    _v2.set(this.playerPos.x, this.playerPos.y + 1.75, this.playerPos.z);
    this.camCurrentLook.lerp(_v2, 1 - Math.exp(-14 * dt));

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    // Keep shadow frustum centered near player
    this.keyLight.position.set(this.playerPos.x + 28, this.playerPos.y + 48, this.playerPos.z + 24);
    this.keyLight.target.position.copy(this.playerPos);
    this.keyLight.target.updateMatrixWorld();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateWorldAnimations(dt);
    if (this.mode === 'play') {
      this.updatePlayPhysics(dt);
    }
    this.updateAvatarAnimation(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private startLoop() {
    this.lastFrameTime = performance.now();
    this.tick();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.orbitControls.dispose();

    this.blockInstances.forEach((inst) => inst.dispose());
    this.blockInstances.clear();
    if (this.avatarRig) this.avatarRig.dispose();
    this.textures.dispose();
    this.envTexture.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });

    this.renderer.dispose();
  }
}
