import * as THREE from 'three';
import { BlockData } from './types';
import { ProceduralTextureBundle } from './textures';

export interface BuiltBlockInstance {
  data: BlockData;
  group: THREE.Group;
  hitMesh: THREE.Mesh; // Simplified collider & raycast mesh
  animTarget?: THREE.Object3D; // Rotating coin, flag, trophy, etc.
  flagMaterial?: THREE.MeshStandardMaterial; // Checkpoint turns green when activated
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
  dispose: () => void;
}

function tileTex(tex: THREE.CanvasTexture, repeatX: number, repeatY: number): THREE.CanvasTexture {
  const cloned = tex.clone();
  cloned.needsUpdate = true;
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(Math.max(0.5, repeatX), Math.max(0.5, repeatY));
  return cloned;
}

export function buildBlockInstance(
  data: BlockData,
  textures: ProceduralTextureBundle,
  isSoftwareGl: boolean
): BuiltBlockInstance {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    ownedTextures.push(t);
    return t;
  };

  const group = new THREE.Group();
  group.position.set(data.x, data.y, data.z);
  group.rotation.y = data.rotationY ?? 0;

  let animTarget: THREE.Object3D | undefined;
  let flagMaterial: THREE.MeshStandardMaterial | undefined;
  let hitMesh: THREE.Mesh;

  const { w, h, d, type, color } = data;

  if (type === 'coin') {
    const spinner = new THREE.Group();
    spinner.position.set(0, 0.95, 0);

    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffd600',
        metalness: 0.85,
        roughness: 0.18,
        emissive: '#f59e0b',
        emissiveIntensity: 0.25,
      })
    );
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fff176',
        metalness: 0.92,
        roughness: 0.14,
      })
    );

    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 18)), goldMat);
    disc.rotation.z = Math.PI / 2;
    disc.castShadow = true;

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.06, 8, 20)), rimMat);
    ring.rotation.y = Math.PI / 2;

    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2)), rimMat);
    star.scale.set(0.4, 1, 1);

    spinner.add(disc, ring, star);
    group.add(spinner);
    animTarget = spinner;

    // Invisible simplified box for editor raycast picking
    hitMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.1, 1.5, 1.1)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitMesh.position.set(0, 0.85, 0);
    group.add(hitMesh);
  } else if (type === 'tree') {
    // Composite 4-part Blox Tree (trunk, roots collar, 3 tiered blocky foliage crowns)
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#795548',
        map: trackTex(tileTex(textures.woodColor, 1, 2)),
        roughness: 0.85,
        metalness: 0.02,
      })
    );
    const leafMat1 = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        map: trackTex(tileTex(textures.studColor, 2, 2)),
        bumpMap: textures.studBump,
        bumpScale: 0.03,
        roughness: 0.58,
        metalness: 0.02,
      })
    );
    const leafColor2 = new THREE.Color(color).offsetHSL(0.02, 0.05, 0.08);
    const leafMat2 = trackMat(
      new THREE.MeshStandardMaterial({
        color: leafColor2,
        roughness: 0.68,
        metalness: 0.02,
      })
    );

    const rootBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.4, 1.05)), trunkMat);
    rootBase.position.set(0, 0.2, 0);
    rootBase.castShadow = true;
    rootBase.receiveShadow = true;

    const trunk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 2.2, 0.75)), trunkMat);
    trunk.position.set(0, 1.1, 0);
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    const tier1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.2, 2.6)), leafMat1);
    tier1.position.set(0, 2.6, 0);
    tier1.castShadow = true;
    tier1.receiveShadow = true;

    const tier2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.0, 1.9)), leafMat2);
    tier2.position.set(0, 3.6, 0);
    tier2.castShadow = true;

    const tier3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.7, 1.1)), leafMat1);
    tier3.position.set(0, 4.35, 0);
    tier3.castShadow = true;

    group.add(rootBase, trunk, tier1, tier2, tier3);
    hitMesh = trunk;
  } else if (type === 'checkpoint') {
    // Base pad + metal pole + waving flag
    const padMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.45,
        metalness: 0.35,
      })
    );
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        roughness: 0.28,
        metalness: 0.7,
      })
    );
    const poleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.2,
        metalness: 0.85,
      })
    );
    flagMaterial = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.25,
        roughness: 0.45,
        side: THREE.DoubleSide,
      })
    );

    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), padMat);
    pad.position.set(0, h / 2, 0);
    pad.castShadow = true;
    pad.receiveShadow = true;

    const innerPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.76, 0.06, d * 0.76)), rimMat);
    innerPlate.position.set(0, h + 0.03, 0);
    innerPlate.receiveShadow = true;

    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 3.0, 12)), poleMat);
    pole.position.set(-w * 0.34, h + 1.5, -d * 0.34);
    pole.castShadow = true;

    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 12)), rimMat);
    finial.position.set(-w * 0.34, h + 3.05, -d * 0.34);

    const flagPivot = new THREE.Group();
    flagPivot.position.set(-w * 0.34, h + 2.55, -d * 0.34);
    const flagMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.68, 0.06)), flagMaterial);
    flagMesh.position.set(0.6, 0, 0);
    flagMesh.castShadow = true;
    flagPivot.add(flagMesh);
    animTarget = flagPivot;

    group.add(pad, innerPlate, pole, finial, flagPivot);
    hitMesh = pad;
  } else if (type === 'finish') {
    // Checkered Victory Stage + Golden Trophy Pedestal
    const sideMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.3 }));
    const topMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.finishTop,
        roughness: 0.35,
        metalness: 0.1,
      })
    );
    const pad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    pad.position.set(0, h / 2, 0);
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);

    // Floating rotating golden trophy above pad
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, h + 1.35, 0);
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffd54f',
        metalness: 0.9,
        roughness: 0.15,
        emissive: '#f59e0b',
        emissiveIntensity: 0.3,
      })
    );
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 16)), sideMat);
    base.position.set(0, -0.5, 0);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.45, 12)), goldMat);
    stem.position.set(0, -0.18, 0);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.24, 0.72, 16)), goldMat);
    cup.position.set(0, 0.36, 0);
    cup.castShadow = true;
    const handleL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.06, 8, 16, Math.PI)), goldMat);
    handleL.position.set(-0.46, 0.38, 0);
    handleL.rotation.z = Math.PI / 2;
    const handleR = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.06, 8, 16, Math.PI)), goldMat);
    handleR.position.set(0.46, 0.38, 0);
    handleR.rotation.z = -Math.PI / 2;

    trophyGroup.add(base, stem, cup, handleL, handleR);
    group.add(trophyGroup);
    animTarget = trophyGroup;
    hitMesh = pad;
  } else if (type === 'trampoline') {
    // Composite trampoline: frame + 4 corner spring struts + glowing bounce top
    const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.6 }));
    const springMat = trackMat(new THREE.MeshStandardMaterial({ color: '#00e676', roughness: 0.25, metalness: 0.4, emissive: '#00c853', emissiveIntensity: 0.25 }));
    const topMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.trampolineTop,
        roughness: 0.32,
        metalness: 0.1,
        emissive: '#00e676',
        emissiveIntensity: 0.15,
      })
    );

    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h * 0.35, d)), frameMat);
    basePlate.position.set(0, h * 0.175, 0);
    basePlate.receiveShadow = true;

    const topPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.96, h * 0.45, d * 0.96)),
      [springMat, springMat, topMat, frameMat, springMat, springMat]
    );
    topPad.position.set(0, h * 0.78, 0);
    topPad.castShadow = true;
    topPad.receiveShadow = true;

    const sx = w * 0.36;
    const sz = d * 0.36;
    for (const px of [-sx, sx]) {
      for (const pz of [-sz, sz]) {
        const coil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, h * 0.45, 10)), springMat);
        coil.position.set(px, h * 0.45, pz);
        group.add(coil);
      }
    }

    group.add(basePlate, topPad);
    hitMesh = topPad;
  } else if (type === 'spawn') {
    const sideMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4, metalness: 0.3 }));
    const topMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.spawnTop,
        roughness: 0.35,
        metalness: 0.15,
      })
    );
    const pad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    pad.position.set(0, h / 2, 0);
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);
    hitMesh = pad;
  } else if (type === 'boost') {
    const sideMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4, metalness: 0.5 }));
    const topTex = trackTex(tileTex(textures.boostTop, Math.max(1, w / 2), Math.max(1, d / 2)));
    const topMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: topTex,
        emissive: '#ff9100',
        emissiveIntensity: 0.25,
        roughness: 0.3,
      })
    );
    const pad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    pad.position.set(0, h / 2, 0);
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);
    hitMesh = pad;
  } else if (type === 'lava') {
    const lavaTex = trackTex(tileTex(textures.lavaColor, w / 2, d / 2));
    const lavaMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: lavaTex,
        emissive: '#ff3d00',
        emissiveIntensity: 0.75,
        roughness: 0.3,
        metalness: 0.05,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), lavaMat);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
    hitMesh = mesh;
  } else if (type === 'ice') {
    const iceTex = trackTex(tileTex(textures.iceColor, w / 2, d / 2));
    const iceMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color,
        map: iceTex,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.88,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), iceMat);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    hitMesh = mesh;
  } else if (type === 'glass') {
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        transmission: isSoftwareGl ? 0 : 0.72,
        thickness: 0.5,
        ior: 1.5,
        transparent: true,
        opacity: isSoftwareGl ? 0.45 : 0.92,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), glassMat);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    hitMesh = mesh;
  } else if (type === 'grass') {
    const grassTex = trackTex(tileTex(textures.grassTop, w / 2, d / 2));
    const topMat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        map: grassTex,
        roughness: 0.78,
        metalness: 0.0,
      })
    );
    const dirtMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8d6e63',
        map: trackTex(tileTex(textures.woodColor, w / 2, h / 2)),
        roughness: 0.88,
        metalness: 0.0,
      })
    );
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [dirtMat, dirtMat, topMat, dirtMat, dirtMat, dirtMat]
    );
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    hitMesh = mesh;
  } else if (type === 'wood') {
    const woodTex = trackTex(tileTex(textures.woodColor, w / 2, d / 2));
    const woodBump = trackTex(tileTex(textures.woodBump, w / 2, d / 2));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        map: woodTex,
        bumpMap: woodBump,
        bumpScale: 0.04,
        roughness: 0.72,
        metalness: 0.02,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    hitMesh = mesh;
  } else if (type === 'brick') {
    const brickTex = trackTex(tileTex(textures.brickColor, w / 2, h / 2));
    const brickBump = trackTex(tileTex(textures.brickBump, w / 2, h / 2));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        map: brickTex,
        bumpMap: brickBump,
        bumpScale: 0.06,
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    hitMesh = mesh;
  } else if (type === 'metal') {
    const metalTex = trackTex(tileTex(textures.metalColor, w / 2, d / 2));
    const metalBump = trackTex(tileTex(textures.metalBump, w / 2, d / 2));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        map: metalTex,
        bumpMap: metalBump,
        bumpScale: 0.04,
        roughness: 0.24,
        metalness: 0.84,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    hitMesh = mesh;
  } else {
    // Classic Stud Block or Moving Platform
    const topStudTex = trackTex(tileTex(textures.studColor, w / 2, d / 2));
    const topStudBump = trackTex(tileTex(textures.studBump, w / 2, d / 2));
    const topMat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        map: topStudTex,
        bumpMap: topStudBump,
        bumpScale: 0.055,
        roughness: 0.36,
        metalness: type === 'moving' ? 0.25 : 0.05,
        emissive: type === 'moving' ? color : '#000000',
        emissiveIntensity: type === 'moving' ? 0.14 : 0,
      })
    );
    const sideMat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.42,
        metalness: type === 'moving' ? 0.28 : 0.05,
      })
    );
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, d)),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    mesh.position.set(0, h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Moving platform gets sleek metallic thruster trim underneath
    if (type === 'moving') {
      const trimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#e2e8f0',
          metalness: 0.8,
          roughness: 0.22,
        })
      );
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.14, 0.2, d + 0.14)), trimMat);
      trim.position.set(0, 0.15, 0);
      group.add(trim);
    }

    hitMesh = mesh;
  }

  // Tag hitMesh for fast editor raycasting
  hitMesh.userData.blockId = data.id;
  group.traverse((obj) => {
    obj.userData.blockId = data.id;
  });

  return {
    data,
    group,
    hitMesh,
    animTarget,
    flagMaterial,
    disposables: { geometries, materials },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      ownedTextures.forEach((t) => t.dispose());
    },
  };
}
