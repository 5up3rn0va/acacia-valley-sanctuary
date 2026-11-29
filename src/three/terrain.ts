import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';

export const WATER_LEVEL = -0.35;

export function getRiverCenterX(z: number): number {
  return Math.sin(z * 0.032) * 18 - 6;
}

/**
 * Deterministic continuous ground height at world (x, z) so every animal,
 * tree, rock, grass tuft, and observation post sits flush on the terrain.
 */
export function getGroundHeight(x: number, z: number): number {
  // Base gentle rolling savanna undulations
  let h =
    Math.sin(x * 0.038) * Math.cos(z * 0.034) * 1.15 +
    Math.sin(x * 0.085 + z * 0.06) * 0.35 +
    0.35;

  // Winding river carving
  const rx = getRiverCenterX(z);
  const distToRiver = Math.abs(x - rx);
  const riverWidth = 8.5 + Math.sin(z * 0.07) * 1.8;
  if (distToRiver < riverWidth + 10) {
    const t = Math.max(0, 1 - distToRiver / (riverWidth + 10));
    const smooth = t * t * (3 - 2 * t);
    h -= smooth * 1.65;
  }

  // Central waterhole lagoon near (-6, 5)
  const dxPool = x - -6;
  const dzPool = z - 5;
  const distPool = Math.sqrt(dxPool * dxPool + dzPool * dzPool);
  if (distPool < 21) {
    const t = Math.max(0, 1 - distPool / 21);
    const smooth = t * t * (3 - 2 * t);
    h -= smooth * 1.45;
  }

  // Rocky Kopje plateau rise near (6, -34)
  const dxKopje = x - 6;
  const dzKopje = z - -34;
  const distKopje = Math.sqrt(dxKopje * dxKopje + dzKopje * dzKopje);
  if (distKopje < 19) {
    const t = Math.max(0, 1 - distKopje / 19);
    const smooth = t * t * (3 - 2 * t);
    h += smooth * 3.4;
  }

  // Gentle cheetah termite-mound overlook near (18, 34)
  const dxMound = x - 18;
  const dzMound = z - 34;
  const distMound = Math.sqrt(dxMound * dxMound + dzMound * dzMound);
  if (distMound < 10) {
    const t = Math.max(0, 1 - distMound / 10);
    h += t * t * 1.3;
  }

  // Distant natural mountain rim (r > 86) to frame the sanctuary horizon organically
  const radial = Math.sqrt(x * x + z * z);
  if (radial > 86) {
    const rimT = Math.min(1, (radial - 86) / 48);
    const ridgeNoise =
      1 + 0.38 * Math.sin(Math.atan2(z, x) * 7) + 0.22 * Math.cos(Math.atan2(z, x) * 13);
    h += rimT * rimT * 18.0 * ridgeNoise;
  }

  return h;
}

export interface SanctuaryEnvironment {
  group: THREE.Group;
  lanternLights: THREE.PointLight[];
  lanternBulbs: THREE.MeshStandardMaterial[];
  updateWater: (elapsed: number) => void;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildSanctuaryEnvironment(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): SanctuaryEnvironment {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternBulbs: THREE.MeshStandardMaterial[] = [];

  // 1. Expansive displaced terrain mesh with biome vertex colors
  const terrainSize = 270;
  const segs = 160;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cGrassWarm = new THREE.Color('#7a8446');
  const cGrassLush = new THREE.Color('#5a7540');
  const cSandBank = new THREE.Color('#c3ad81');
  const cRiverSilt = new THREE.Color('#6b5e49');
  const cKopjeRock = new THREE.Color('#777066');
  const cRimHill = new THREE.Color('#4c5c44');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getGroundHeight(x, z);
    posAttr.setY(i, y);

    const radial = Math.sqrt(x * x + z * z);
    const distKopje = Math.hypot(x - 6, z + 34);

    if (y < WATER_LEVEL - 0.15) {
      tmpColor.copy(cRiverSilt);
    } else if (y < WATER_LEVEL + 0.42) {
      const t = THREE.MathUtils.clamp((y - (WATER_LEVEL - 0.15)) / 0.57, 0, 1);
      tmpColor.copy(cRiverSilt).lerp(cSandBank, t);
    } else if (distKopje < 14 && y > 1.7) {
      const t = THREE.MathUtils.clamp((y - 1.7) / 2.2, 0, 1);
      tmpColor.copy(cGrassWarm).lerp(cKopjeRock, t);
    } else if (radial > 92) {
      const t = THREE.MathUtils.clamp((radial - 92) / 36, 0, 1);
      tmpColor.copy(cGrassLush).lerp(cRimHill, t);
    } else {
      // Blend savanna golden grass and riverine lush green
      const lushFactor = THREE.MathUtils.clamp(
        1 - Math.abs(x - getRiverCenterX(z)) / 36,
        0,
        1
      );
      const patch = 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.08);
      tmpColor.copy(cGrassWarm).lerp(cGrassLush, Math.max(lushFactor * 0.75, patch * 0.45));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
    bumpMap: textures.terrainBump,
    bumpScale: 0.18,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 2. River & Waterhole surface with animated PBR ripple shader extension
  const waterGeo = new THREE.PlaneGeometry(180, 260, 64, 96);
  waterGeo.rotateX(-Math.PI / 2);
  const waterUniforms = { uTime: { value: 0 } };

  const waterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#285e68'),
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.84,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float waveA = sin(position.x * 0.55 + uTime * 1.4) * 0.025;
        float waveB = cos(position.z * 0.45 - uTime * 1.1) * 0.025;
        transformed.y += waveA + waveB;
        `
      );
  };

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(-6, WATER_LEVEL, 0);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);
  disposables.push(waterGeo, waterMat);

  // 3. Kopje Multi-Rock Shelf at (6, -34) for Lion overlook
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#797166',
    roughness: 0.88,
    metalness: 0.04,
    bumpMap: textures.terrainBump,
    bumpScale: 0.25,
  });
  disposables.push(rockMat);

  const kopjeGroup = new THREE.Group();
  const shelfParts = [
    { pos: [6, -34], rx: 5.5, ry: 1.1, rz: 4.8, rot: 0.2 },
    { pos: [2.2, -36.5], rx: 3.4, ry: 1.5, rz: 3.0, rot: -0.4 },
    { pos: [10.4, -32.2], rx: 3.2, ry: 1.2, rz: 2.8, rot: 0.8 },
    { pos: [5.8, -38.5], rx: 4.2, ry: 2.1, rz: 3.1, rot: 0.15 },
  ];
  const shelfGeo = new THREE.DodecahedronGeometry(1, 1);
  disposables.push(shelfGeo);
  shelfParts.forEach((p) => {
    const mesh = new THREE.Mesh(shelfGeo, rockMat);
    const baseY = getGroundHeight(p.pos[0], p.pos[1]);
    mesh.position.set(p.pos[0], baseY - p.ry * 0.35, p.pos[1]);
    mesh.scale.set(p.rx, p.ry, p.rz);
    mesh.rotation.y = p.rot;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    kopjeGroup.add(mesh);
  });
  group.add(kopjeGroup);

  // 4. Instanced Granite Boulders scattered naturally around kopje & banks
  const rand = seededRand(2026);
  const rockCount = 120;
  const rockInstGeo = new THREE.DodecahedronGeometry(0.9, 1);
  const rockInst = new THREE.InstancedMesh(rockInstGeo, rockMat, rockCount);
  rockInst.castShadow = !isSoftwareGl;
  rockInst.receiveShadow = true;
  disposables.push(rockInstGeo);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let rIdx = 0;
  for (let i = 0; i < rockCount; i++) {
    let rx: number;
    let rz: number;
    if (i < 48) {
      // Around kopje
      const ang = rand() * Math.PI * 2;
      const dist = 6 + rand() * 16;
      rx = 6 + Math.cos(ang) * dist;
      rz = -34 + Math.sin(ang) * dist;
    } else {
      rx = (rand() - 0.5) * 165;
      rz = (rand() - 0.5) * 165;
    }
    const gy = getGroundHeight(rx, rz);
    if (gy < WATER_LEVEL + 0.05 && i >= 48) {
      rx += 22;
    }
    const gyFinal = getGroundHeight(rx, rz);
    const sx = 0.6 + rand() * 1.9;
    const sy = 0.45 + rand() * 1.25;
    const sz = 0.6 + rand() * 1.8;
    dummy.position.set(rx, gyFinal + sy * 0.25, rz);
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(rIdx, dummy.matrix);
    cTmp.setHSL(0.09, 0.08 + rand() * 0.06, 0.36 + rand() * 0.14);
    rockInst.setColorAt(rIdx, cTmp);
    rIdx++;
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // 5. Instanced Savanna Grass Tufts (> 600 tufts with +-15% scale & color tint variation)
  const grassCount = 650;
  // Build a multi-blade cluster geometry merged cleanly via manual buffer or crossed planes
  const bladeGeo = new THREE.ConeGeometry(0.16, 0.95, 4, 1);
  bladeGeo.translate(0, 0.47, 0);
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.85,
    metalness: 0.0,
  });
  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  grassInst.receiveShadow = true;
  disposables.push(bladeGeo, grassMat);

  let gPlaced = 0;
  let attempts = 0;
  while (gPlaced < grassCount && attempts < 3000) {
    attempts++;
    const gx = (rand() - 0.5) * 150;
    const gz = (rand() - 0.5) * 150;
    const gy = getGroundHeight(gx, gz);
    if (gy < WATER_LEVEL + 0.25 || gy > 4.2) continue;
    // Keep immediate animal hero spots clear of tall grass clipping
    if (Math.hypot(gx - 11, gz - 12) < 4.5) continue;
    if (Math.hypot(gx + 30, gz - 22) < 3.5) continue;
    if (Math.hypot(gx + 28, gz + 20) < 3.8) continue;

    const sc = 0.85 + rand() * 0.35; // +-15% natural variation
    dummy.position.set(gx, gy - 0.04, gz);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
    dummy.scale.set(sc * (0.9 + rand() * 0.4), sc * (0.7 + rand() * 0.65), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(gPlaced, dummy.matrix);

    const nearWater = gy < WATER_LEVEL + 1.0;
    cTmp.setHSL(
      nearWater ? 0.24 + rand() * 0.04 : 0.14 + rand() * 0.06,
      0.38 + rand() * 0.16,
      0.3 + rand() * 0.15
    );
    grassInst.setColorAt(gPlaced, cTmp);
    gPlaced++;
  }
  grassInst.count = gPlaced;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  group.add(grassInst);

  // 6. Composite Multi-Part Acacia Trees (Primary trunk + root flare + 3 limbs + 2–3 layered flat canopies)
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.acaciaBark,
    roughness: 0.9,
    metalness: 0.02,
  });
  const canopyMatA = new THREE.MeshStandardMaterial({
    color: '#466734',
    roughness: 0.78,
    metalness: 0.0,
  });
  const canopyMatB = new THREE.MeshStandardMaterial({
    color: '#5a783b',
    roughness: 0.82,
    metalness: 0.0,
  });
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 4.2, 8);
  trunkGeo.translate(0, 2.1, 0);
  const rootGeo = new THREE.ConeGeometry(0.68, 0.9, 7);
  rootGeo.translate(0, 0.45, 0);
  const branchGeo = new THREE.CylinderGeometry(0.09, 0.18, 2.8, 6);
  branchGeo.translate(0, 1.4, 0);
  const canopyGeo = new THREE.CylinderGeometry(3.2, 2.1, 0.68, 11);
  disposables.push(barkMat, canopyMatA, canopyMatB, trunkGeo, rootGeo, branchGeo, canopyGeo);

  const treeCoords: [number, number, number][] = [
    [25, -18, 1.25],
    [37, -11, 1.32],
    [35, -24, 1.1],
    [22, -4, 0.95],
    [45, -17, 1.2],
    [42, 4, 1.15],
    [26, 22, 1.05],
    [-20, -32, 1.15],
    [-38, -12, 1.2],
    [-42, 12, 1.05],
    [-22, 36, 1.1],
    [-46, 32, 1.25],
    [16, -48, 1.18],
    [-12, -46, 1.08],
    [52, -32, 1.3],
    [-54, -26, 1.2],
    [30, 44, 1.12],
    [-4, 48, 1.05],
  ];

  treeCoords.forEach(([tx, tz, scale], idx) => {
    const tree = new THREE.Group();
    const gy = getGroundHeight(tx, tz);
    tree.position.set(tx, gy - 0.08, tz);
    tree.scale.setScalar(scale);
    tree.rotation.y = idx * 1.1;

    const root = new THREE.Mesh(rootGeo, barkMat);
    root.castShadow = true;
    root.receiveShadow = true;
    tree.add(root);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.06;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    // 3 angled upper limbs supporting umbrella canopies
    for (let b = 0; b < 3; b++) {
      const ang = (b * Math.PI * 2) / 3 + 0.3;
      const limb = new THREE.Mesh(branchGeo, barkMat);
      limb.position.set(0, 3.6, 0);
      limb.rotation.y = ang;
      limb.rotation.z = 0.62;
      limb.castShadow = true;
      tree.add(limb);

      const leafPad = new THREE.Mesh(canopyGeo, b % 2 === 0 ? canopyMatA : canopyMatB);
      leafPad.position.set(Math.cos(ang) * 1.55, 5.75 + (b === 0 ? 0.35 : 0), Math.sin(ang) * 1.55);
      leafPad.scale.set(0.85 + b * 0.08, 0.8 + (b % 2) * 0.25, 0.82);
      leafPad.castShadow = true;
      leafPad.receiveShadow = true;
      tree.add(leafPad);
    }

    // Central crown umbrella layer
    const crown = new THREE.Mesh(canopyGeo, canopyMatA);
    crown.position.set(0, 6.25, 0);
    crown.scale.set(1.22, 0.9, 1.18);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);

    group.add(tree);
  });

  // 7. Ranger Observation Deck & Dusk Solar Beacon Lanterns (composite 6-part props)
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#6e4f34',
    roughness: 0.86,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#2d3330',
    roughness: 0.38,
    metalness: 0.82,
  });
  const deckGeo = new THREE.BoxGeometry(4.4, 0.22, 3.4);
  const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.9, 8);
  const railGeo = new THREE.BoxGeometry(4.4, 0.1, 0.1);
  const lanternCapGeo = new THREE.ConeGeometry(0.24, 0.18, 6);
  const lanternGlassGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.26, 8);
  disposables.push(woodMat, ironMat, deckGeo, postGeo, railGeo, lanternCapGeo, lanternGlassGeo);

  const outpostLocations: [number, number, number][] = [
    [2.5, 25.5, -0.35],
    [-21, -5, 0.95],
  ];

  outpostLocations.forEach(([ox, oz, rot]) => {
    const postGroup = new THREE.Group();
    const gy = getGroundHeight(ox, oz);
    postGroup.position.set(ox, gy, oz);
    postGroup.rotation.y = rot;

    const deck = new THREE.Mesh(deckGeo, woodMat);
    deck.position.y = 0.55;
    deck.castShadow = true;
    deck.receiveShadow = true;
    postGroup.add(deck);

    const corners = [
      [-2.0, -1.5],
      [2.0, -1.5],
      [-2.0, 1.5],
      [2.0, 1.5],
    ];
    corners.forEach(([cx, cz]) => {
      const pillar = new THREE.Mesh(postGeo, woodMat);
      pillar.position.set(cx, 0.95, cz);
      pillar.castShadow = true;
      postGroup.add(pillar);
    });

    const frontRail = new THREE.Mesh(railGeo, woodMat);
    frontRail.position.set(0, 1.65, -1.5);
    frontRail.castShadow = true;
    postGroup.add(frontRail);

    // Solar beacon lantern atop right front post
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#ffdf9e',
      emissive: '#ff9d3b',
      emissiveIntensity: 0.0,
      roughness: 0.2,
      metalness: 0.1,
    });
    lanternBulbs.push(bulbMat);
    disposables.push(bulbMat);

    const glass = new THREE.Mesh(lanternGlassGeo, bulbMat);
    glass.position.set(2.0, 2.04, -1.5);
    postGroup.add(glass);

    const cap = new THREE.Mesh(lanternCapGeo, ironMat);
    cap.position.set(2.0, 2.24, -1.5);
    postGroup.add(cap);

    const pLight = new THREE.PointLight('#ffaa4c', 0, 22, 1.8);
    pLight.position.set(2.0, 2.1, -1.5);
    postGroup.add(pLight);
    lanternLights.push(pLight);

    group.add(postGroup);
  });

  return {
    group,
    lanternLights,
    lanternBulbs,
    updateWater: (elapsed: number) => {
      waterUniforms.uTime.value = elapsed;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
