import * as THREE from 'three';
import { AvatarConfig } from './types';
import { ProceduralTextureBundle } from './textures';

export interface AvatarRig {
  root: THREE.Group; // Bottom-center grounded at y = 0
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  backAccessoryGroup: THREE.Group;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
  dispose: () => void;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  name: 'Jugador Blox',
  skinColor: '#ffd54f',
  torsoColor: '#1e88e5',
  leftArmColor: '#ffd54f',
  rightArmColor: '#ffd54f',
  legsColor: '#43a047',
  hatColor: '#e53935',
  accessoryColor: '#ffca28',
  face: 'classic',
  hat: 'cap',
  back: 'backpack',
  glasses: 'none',
  bodyScale: 1.0,
};

export const AVATAR_PRESETS: { id: string; label: string; config: AvatarConfig }[] = [
  {
    id: 'classic',
    label: 'Clásico Blox',
    config: { ...DEFAULT_AVATAR },
  },
  {
    id: 'knight',
    label: 'Rey Dorado',
    config: {
      name: 'Rey Blox',
      skinColor: '#ffcc80',
      torsoColor: '#283593',
      leftArmColor: '#90a4ae',
      rightArmColor: '#90a4ae',
      legsColor: '#37474f',
      hatColor: '#ffd54f',
      accessoryColor: '#c62828',
      face: 'cool',
      hat: 'crown',
      back: 'cape',
      glasses: 'none',
      bodyScale: 1.04,
    },
  },
  {
    id: 'astro',
    label: 'Astronauta',
    config: {
      name: 'AstroNova',
      skinColor: '#ffe0b2',
      torsoColor: '#eceff1',
      leftArmColor: '#cfd8dc',
      rightArmColor: '#cfd8dc',
      legsColor: '#b0bec5',
      hatColor: '#ffffff',
      accessoryColor: '#ff7043',
      face: 'happy',
      hat: 'helmet',
      back: 'jetpack',
      glasses: 'none',
      bodyScale: 1.0,
    },
  },
  {
    id: 'ninja',
    label: 'Ninja Sombra',
    config: {
      name: 'KuroBlox',
      skinColor: '#f5cba7',
      torsoColor: '#1e293b',
      leftArmColor: '#0f172a',
      rightArmColor: '#0f172a',
      legsColor: '#0f172a',
      hatColor: '#e11d48',
      accessoryColor: '#e11d48',
      face: 'ninja',
      hat: 'punk',
      back: 'cape',
      glasses: 'none',
      bodyScale: 0.96,
    },
  },
  {
    id: 'cyber',
    label: 'Ciber Piloto',
    config: {
      name: 'NeonBit',
      skinColor: '#cfd8dc',
      torsoColor: '#0f172a',
      leftArmColor: '#00acc1',
      rightArmColor: '#00acc1',
      legsColor: '#1e293b',
      hatColor: '#00e5ff',
      accessoryColor: '#00e5ff',
      face: 'cyber',
      hat: 'catEars',
      back: 'wings',
      glasses: 'visor',
      bodyScale: 1.0,
    },
  },
  {
    id: 'wizard',
    label: 'Mago Estelar',
    config: {
      name: 'Arcano',
      skinColor: '#ffdbac',
      torsoColor: '#5e35b1',
      leftArmColor: '#7e57c2',
      rightArmColor: '#7e57c2',
      legsColor: '#311b92',
      hatColor: '#4527a0',
      accessoryColor: '#ffd54f',
      face: 'wink',
      hat: 'wizard',
      back: 'cape',
      glasses: 'shades',
      bodyScale: 1.0,
    },
  },
];

function createRoundedBoxGeometry(w: number, h: number, d: number, bevel = 0.05): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const rw = Math.max(0.02, w / 2 - bevel);
  const rh = Math.max(0.02, h / 2 - bevel);
  shape.moveTo(-rw, -rh);
  shape.lineTo(rw, -rh);
  shape.lineTo(rw, rh);
  shape.lineTo(-rw, rh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}

export function buildAvatarRig(
  config: AvatarConfig,
  textures: ProceduralTextureBundle
): AvatarRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const makePlastic = (hex: string, roughness = 0.42, metalness = 0.05) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
      })
    );

  const root = new THREE.Group();
  root.scale.setScalar(config.bodyScale);

  // BodyGroup allows squash-and-stretch while keeping root grounded at y=0
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Proportions (Total height ~ 2.45 units)
  // Legs: 0 to 0.92
  // Torso: 0.92 to 1.80
  // Head: 1.80 to 2.40
  const legW = 0.38;
  const legH = 0.9;
  const legD = 0.4;

  const legMat = makePlastic(config.legsColor, 0.55, 0.04);
  const shoeMat = makePlastic('#1e293b', 0.35, 0.15);
  const soleMat = makePlastic('#f8fafc', 0.72, 0.0);

  const makeLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.92, 0);

    const upper = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(legW, legH - 0.16, legD, 0.04)), legMat);
    upper.position.set(0, -(legH - 0.16) / 2, 0);
    upper.castShadow = true;
    upper.receiveShadow = true;
    pivot.add(upper);

    // Sneaker shoe
    const shoe = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(legW + 0.03, 0.17, legD + 0.09, 0.03)), shoeMat);
    shoe.position.set(0, -legH + 0.12, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);

    // White sole accent
    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(legW + 0.04, 0.05, legD + 0.1)), soleMat);
    sole.position.set(0, -legH + 0.025, 0.04);
    pivot.add(sole);

    return pivot;
  };

  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Torso (Primary silhouette with beveled edges + belt + chest emblem)
  const torsoW = 0.92;
  const torsoH = 0.9;
  const torsoD = 0.48;
  const torsoMat = makePlastic(config.torsoColor, 0.46, 0.08);
  const torsoMesh = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(torsoW, torsoH, torsoD, 0.05)), torsoMat);
  torsoMesh.position.set(0, 0.92 + torsoH / 2, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);

  // Belt trim (contrasting dark leather + metallic buckle)
  const beltMat = makePlastic('#1e293b', 0.65, 0.1);
  const beltMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(torsoW + 0.03, 0.11, torsoD + 0.03)), beltMat);
  beltMesh.position.set(0, 0.98, 0);
  bodyGroup.add(beltMesh);

  const buckleMat = makePlastic(config.accessoryColor, 0.22, 0.8);
  const buckleMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.13, 0.06)), buckleMat);
  buckleMesh.position.set(0, 0.98, torsoD / 2 + 0.01);
  bodyGroup.add(buckleMesh);

  // Chest badge stud
  const chestBadge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16)), buckleMat);
  chestBadge.rotation.x = Math.PI / 2;
  chestBadge.position.set(0.22, 1.54, torsoD / 2 + 0.01);
  bodyGroup.add(chestBadge);

  // Arms (Shoulder-pivoted with sleeve cuff & rounded hand)
  const armW = 0.34;
  const armH = 0.86;
  const armD = 0.36;

  const makeArm = (side: -1 | 1, armColor: string): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (torsoW / 2 + armW / 2 + 0.03), 1.72, 0);

    const sleeveMat = makePlastic(armColor, 0.48, 0.05);
    const skinMat = makePlastic(config.skinColor, 0.42, 0.03);

    const upperArm = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(armW, armH - 0.22, armD, 0.04)), sleeveMat);
    upperArm.position.set(0, -(armH - 0.22) / 2 + 0.06, 0);
    upperArm.castShadow = true;
    pivot.add(upperArm);

    // Hand
    const hand = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(armW * 0.88, 0.22, armD * 0.88, 0.04)), skinMat);
    hand.position.set(0, -armH + 0.16, 0);
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  };

  const leftArmPivot = makeArm(-1, config.leftArmColor);
  const rightArmPivot = makeArm(1, config.rightArmColor);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Head Group (Classic Roblox rounded cylindrical-block hybrid head + procedural face decal)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.84, 0);
  bodyGroup.add(headGroup);

  const skinMat = makePlastic(config.skinColor, 0.38, 0.04);

  // Neck stud
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 14)), skinMat);
  neck.position.set(0, 0.04, 0);
  headGroup.add(neck);

  // Main head
  const headMesh = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.64, 0.62, 0.62, 0.11)), skinMat);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Top head stud (signature brick-figure detail, hidden under full hats)
  if (config.hat === 'none' || config.hat === 'catEars') {
    const topStud = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 16)), skinMat);
    topStud.position.set(0, 0.69, 0);
    headGroup.add(topStud);
  }

  // Face decal plane (offset slightly in front of +Z face to prevent z-fighting)
  const faceMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.faces[config.face],
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const facePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 0.5)), faceMat);
  facePlane.position.set(0, 0.36, 0.315);
  headGroup.add(facePlane);

  // Glasses / Visor
  if (config.glasses === 'shades') {
    const frameMat = makePlastic('#0f172a', 0.18, 0.7);
    const lensMat = makePlastic('#1e293b', 0.08, 0.9);
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.05, 0.06)), frameMat);
    bridge.position.set(0, 0.41, 0.34);
    const leftLens = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.15, 0.06)), lensMat);
    leftLens.position.set(-0.14, 0.39, 0.34);
    const rightLens = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.15, 0.06)), lensMat);
    rightLens.position.set(0.14, 0.39, 0.34);
    headGroup.add(bridge, leftLens, rightLens);
  } else if (config.glasses === 'visor') {
    const visorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: config.accessoryColor,
        emissive: config.accessoryColor,
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.6,
      })
    );
    const visor = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.68, 0.17, 0.14, 0.03)), visorMat);
    visor.position.set(0, 0.4, 0.28);
    headGroup.add(visor);
  }

  // Hat / Hair Accessories (all composite multi-part builds)
  const hatMat = makePlastic(config.hatColor, 0.45, 0.08);
  const goldMat = makePlastic('#ffd54f', 0.2, 0.85);
  const accMat = makePlastic(config.accessoryColor, 0.3, 0.4);

  if (config.hat === 'cap') {
    const dome = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.68, 0.26, 0.66, 0.08)), hatMat);
    dome.position.set(0, 0.65, -0.01);
    dome.castShadow = true;
    const brim = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.62, 0.07, 0.36, 0.02)), hatMat);
    brim.position.set(0, 0.56, 0.39);
    brim.castShadow = true;
    const button = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12)), accMat);
    button.position.set(0, 0.79, 0);
    headGroup.add(dome, brim, button);
  } else if (config.hat === 'crown') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.3, 0.18, 8)), goldMat);
    base.position.set(0, 0.72, 0);
    base.castShadow = true;
    headGroup.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.22, 4)), goldMat);
      spike.position.set(Math.cos(a) * 0.26, 0.88, Math.sin(a) * 0.26);
      headGroup.add(spike);
    }
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.07)), accMat);
    gem.position.set(0, 0.72, 0.31);
    headGroup.add(gem);
  } else if (config.hat === 'helmet') {
    const shell = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.78, 0.74, 0.76, 0.16)), hatMat);
    shell.position.set(0, 0.38, -0.02);
    shell.castShadow = true;
    const glassVisorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        metalness: 0.9,
        roughness: 0.1,
        emissive: '#0284c7',
        emissiveIntensity: 0.2,
      })
    );
    const frontVisor = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.62, 0.36, 0.16, 0.06)), glassVisorMat);
    frontVisor.position.set(0, 0.4, 0.32);
    const antennaStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8)), accMat);
    antennaStem.position.set(0.36, 0.74, -0.04);
    const antennaTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 10)), accMat);
    antennaTip.position.set(0.36, 0.91, -0.04);
    headGroup.add(shell, frontVisor, antennaStem, antennaTip);
  } else if (config.hat === 'wizard') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.62, 0.07, 16)), hatMat);
    brim.position.set(0, 0.65, 0);
    brim.castShadow = true;
    const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.33, 0.35, 0.11, 14)), accMat);
    band.position.set(0, 0.72, 0);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.34, 0.82, 12)), hatMat);
    cone.position.set(0, 1.12, -0.04);
    cone.rotation.x = -0.14;
    cone.castShadow = true;
    headGroup.add(brim, band, cone);
  } else if (config.hat === 'punk') {
    const spikes = 5;
    for (let i = 0; i < spikes; i++) {
      const zPos = 0.22 - i * 0.13;
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.34, 5)), hatMat);
      spike.position.set(0, 0.76, zPos);
      spike.rotation.x = -0.15 * (i - 1);
      spike.castShadow = true;
      headGroup.add(spike);
    }
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.66)), accMat);
    band.position.set(0, 0.56, 0);
    headGroup.add(band);
  } else if (config.hat === 'catEars') {
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.33, 0.045, 8, 20, Math.PI)), hatMat);
    band.position.set(0, 0.42, 0);
    headGroup.add(band);
    for (const side of [-1, 1]) {
      const outerEar = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.26, 4)), hatMat);
      outerEar.position.set(side * 0.23, 0.76, 0);
      outerEar.rotation.z = -side * 0.25;
      const innerEar = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.16, 4)), accMat);
      innerEar.position.set(side * 0.23, 0.74, 0.05);
      innerEar.rotation.z = -side * 0.25;
      headGroup.add(outerEar, innerEar);
    }
  }

  // Back Accessories
  const backAccessoryGroup = new THREE.Group();
  backAccessoryGroup.position.set(0, 1.4, -torsoD / 2 - 0.02);
  bodyGroup.add(backAccessoryGroup);

  if (config.back === 'backpack') {
    const pack = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.66, 0.68, 0.28, 0.06)), accMat);
    pack.position.set(0, -0.02, -0.14);
    pack.castShadow = true;
    const pocket = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.5, 0.28, 0.12, 0.03)), hatMat);
    pocket.position.set(0, -0.15, -0.29);
    const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.09, 0.3)), beltMat);
    flap.position.set(0, 0.24, -0.15);
    backAccessoryGroup.add(pack, pocket, flap);
  } else if (config.back === 'cape') {
    const capeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: config.accessoryColor,
        roughness: 0.78,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    );
    const cape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 1.15, 0.05)), capeMat);
    cape.position.set(0, -0.25, -0.08);
    cape.rotation.x = 0.16;
    cape.castShadow = true;
    const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.1, 0.09)), goldMat);
    clasp.position.set(0, 0.3, -0.02);
    backAccessoryGroup.add(cape, clasp);
  } else if (config.back === 'jetpack') {
    const metalMat = makePlastic('#94a3b8', 0.25, 0.85);
    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0ea5e9',
        emissiveIntensity: 1.2,
        roughness: 0.2,
      })
    );
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.26, 0.12)), accMat);
    bridge.position.set(0, 0.04, -0.08);
    backAccessoryGroup.add(bridge);
    for (const side of [-1, 1]) {
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.66, 14)), metalMat);
      tank.position.set(side * 0.22, 0.02, -0.18);
      tank.castShadow = true;
      const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 0.16, 12)), beltMat);
      nozzle.position.set(side * 0.22, -0.36, -0.18);
      const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.22, 8)), glowMat);
      flame.rotation.x = Math.PI;
      flame.position.set(side * 0.22, -0.52, -0.18);
      backAccessoryGroup.add(tank, nozzle, flame);
    }
  } else if (config.back === 'wings') {
    const wingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: config.accessoryColor,
        emissive: config.accessoryColor,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.4,
        transparent: true,
        opacity: 0.88,
      })
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.75, 0.42, 0.07, 0.02)), wingMat);
      wing.position.set(side * 0.56, 0.15, -0.12);
      wing.rotation.y = -side * 0.38;
      wing.rotation.z = side * 0.22;
      const lowerWing = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.52, 0.28, 0.06, 0.02)), wingMat);
      lowerWing.position.set(side * 0.42, -0.22, -0.12);
      lowerWing.rotation.y = -side * 0.42;
      lowerWing.rotation.z = -side * 0.15;
      backAccessoryGroup.add(wing, lowerWing);
    }
  }

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    backAccessoryGroup,
    disposables: { geometries, materials },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
