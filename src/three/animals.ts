import * as THREE from 'three';
import { SPECIES_LIST, SpeciesData } from '../data/species';
import { ProceduralTextureSet } from './proceduralTextures';
import { getGroundHeight, WATER_LEVEL } from './terrain';

export interface AnimatedAnimalRig {
  species: SpeciesData;
  root: THREE.Group;
  hitProxy: THREE.Mesh;
  focusRing: THREE.Mesh;
  worldPosition: THREE.Vector3;
  parts: {
    headGroup?: THREE.Group;
    neckGroup?: THREE.Group;
    trunkGroup?: THREE.Group;
    earLeft?: THREE.Object3D;
    earRight?: THREE.Object3D;
    tailGroup?: THREE.Group;
    bodyGroup?: THREE.Group;
    extras?: THREE.Object3D[];
  };
}

export interface SanctuaryAnimalCollection {
  group: THREE.Group;
  rigs: Map<string, AnimatedAnimalRig>;
  hitProxies: THREE.Object3D[];
  setHighlighted: (selectedId: string | null, hoveredId: string | null) => void;
  animate: (elapsed: number, timeOfDay: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function buildSanctuaryAnimals(
  textures: ProceduralTextureSet
): SanctuaryAnimalCollection {
  const group = new THREE.Group();
  const rigs = new Map<string, AnimatedAnimalRig>();
  const hitProxies: THREE.Object3D[] = [];
  const disposables: { dispose: () => void }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared accessory materials (eyes, hooves, ivory/keratin, shadow)
  const eyeMat = track(
    new THREE.MeshStandardMaterial({ color: '#111113', roughness: 0.12, metalness: 0.1 })
  );
  const darkHoofMat = track(
    new THREE.MeshStandardMaterial({ color: '#221f1d', roughness: 0.45, metalness: 0.08 })
  );
  const ivoryMat = track(
    new THREE.MeshStandardMaterial({ color: '#f3ebd8', roughness: 0.28, metalness: 0.05 })
  );
  const hornMat = track(
    new THREE.MeshStandardMaterial({ color: '#463f38', roughness: 0.36, metalness: 0.08 })
  );
  const shadowGeo = track(new THREE.PlaneGeometry(1, 1));
  shadowGeo.rotateX(-Math.PI / 2);

  const ringGeo = track(new THREE.RingGeometry(0.92, 1.0, 48));
  ringGeo.rotateX(-Math.PI / 2);

  function addContactShadow(parent: THREE.Group, width: number, depth: number, y = 0.02) {
    const sMat = track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      })
    );
    const sMesh = new THREE.Mesh(shadowGeo, sMat);
    sMesh.position.y = y;
    sMesh.scale.set(width, 1, depth);
    sMesh.renderOrder = 1;
    parent.add(sMesh);
  }

  function enableShadows(obj: THREE.Object3D) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  // 1. AFRICAN SAVANNA ELEPHANT
  function buildElephant(): AnimatedAnimalRig['parts'] {
    const skinMat = track(
      new THREE.MeshStandardMaterial({ color: '#78726a', roughness: 0.88, metalness: 0.02 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.SphereGeometry(1.32, 20, 16)), skinMat);
    torso.scale.set(0.92, 0.96, 1.38);
    torso.position.set(0, 2.15, 0);
    bodyGroup.add(torso);

    const shoulderHump = new THREE.Mesh(track(new THREE.SphereGeometry(1.02, 16, 14)), skinMat);
    shoulderHump.position.set(0, 2.38, 0.78);
    bodyGroup.add(shoulderHump);

    // 4 columnar legs + toenail pads
    const legGeo = track(new THREE.CylinderGeometry(0.32, 0.28, 1.75, 12));
    const footGeo = track(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 12));
    const legOffsets: [number, number][] = [
      [-0.64, 0.95],
      [0.64, 0.95],
      [-0.6, -0.95],
      [0.6, -0.95],
    ];
    legOffsets.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, skinMat);
      leg.position.set(lx, 0.95, lz);
      bodyGroup.add(leg);
      const foot = new THREE.Mesh(footGeo, darkHoofMat);
      foot.position.set(lx, 0.11, lz);
      bodyGroup.add(foot);
    });

    // Head, ears, tusks, articulated trunk
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.55, 1.55);

    const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.84, 18, 14)), skinMat);
    cranium.scale.set(0.95, 1.05, 1.02);
    headGroup.add(cranium);

    const eyeGeo = track(new THREE.SphereGeometry(0.075, 10, 10));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.62, 0.16, 0.56);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.62, 0.16, 0.56);
    headGroup.add(eyeL, eyeR);

    // Fan ears
    const earGeo = track(new THREE.SphereGeometry(0.85, 14, 10));
    earGeo.scale(0.14, 1.05, 0.82);
    earGeo.translate(0, 0, -0.45);
    const earLeft = new THREE.Group();
    earLeft.position.set(-0.74, 0.15, 0.05);
    const earLMesh = new THREE.Mesh(earGeo, skinMat);
    earLMesh.rotation.y = -0.35;
    earLeft.add(earLMesh);

    const earRight = new THREE.Group();
    earRight.position.set(0.74, 0.15, 0.05);
    const earRMesh = new THREE.Mesh(earGeo, skinMat);
    earRMesh.rotation.y = 0.35;
    earRight.add(earRMesh);
    headGroup.add(earLeft, earRight);

    // Curved ivory tusks via TubeGeometry
    [-1, 1].forEach((side) => {
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.34, -0.34, 0.58),
        new THREE.Vector3(side * 0.42, -0.58, 1.15),
        new THREE.Vector3(side * 0.36, -0.38, 1.62),
      ]);
      const tuskGeo = track(new THREE.TubeGeometry(tuskCurve, 14, 0.085, 8, false));
      const tusk = new THREE.Mesh(tuskGeo, ivoryMat);
      headGroup.add(tusk);
    });

    // Articulated curved trunk
    const trunkGroup = new THREE.Group();
    trunkGroup.position.set(0, -0.18, 0.72);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.75, 0.28),
      new THREE.Vector3(0, -1.55, 0.12),
      new THREE.Vector3(0, -1.88, 0.44),
    ]);
    const trunkGeo = track(new THREE.TubeGeometry(trunkCurve, 18, 0.18, 10, false));
    const trunkMesh = new THREE.Mesh(trunkGeo, skinMat);
    trunkGroup.add(trunkMesh);
    headGroup.add(trunkGroup);

    bodyGroup.add(headGroup);

    // Tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 2.05, -1.72);
    const tailMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.05, 0.03, 1.15, 8)),
      skinMat
    );
    tailMesh.position.set(0, -0.52, -0.08);
    tailMesh.rotation.x = 0.22;
    const tuft = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.24, 7)), darkHoofMat);
    tuft.position.set(0, -1.12, -0.2);
    tuft.rotation.x = Math.PI;
    tailGroup.add(tailMesh, tuft);
    bodyGroup.add(tailGroup);

    return { bodyGroup, headGroup, trunkGroup, earLeft, earRight, tailGroup };
  }

  // 2. RETICULATED GIRAFFE
  function buildGiraffe(): AnimatedAnimalRig['parts'] {
    const coatMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.giraffeCoat,
        roughness: 0.74,
        metalness: 0.02,
      })
    );
    const maneMat = track(
      new THREE.MeshStandardMaterial({ color: '#4d2b16', roughness: 0.9, metalness: 0.0 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.SphereGeometry(0.85, 18, 14)), coatMat);
    torso.scale.set(0.78, 0.95, 1.48);
    torso.position.set(0, 2.38, 0);
    torso.rotation.x = -0.18;
    bodyGroup.add(torso);

    // Slender long legs
    const legGeo = track(new THREE.CylinderGeometry(0.14, 0.09, 2.15, 10));
    const hoofGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 10));
    const legs: [number, number][] = [
      [-0.36, 0.85],
      [0.36, 0.85],
      [-0.34, -0.82],
      [0.34, -0.82],
    ];
    legs.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, coatMat);
      leg.position.set(lx, 1.12, lz);
      bodyGroup.add(leg);
      const hoof = new THREE.Mesh(hoofGeo, darkHoofMat);
      hoof.position.set(lx, 0.07, lz);
      bodyGroup.add(hoof);
    });

    // Long articulated neck
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 2.65, 0.92);
    const neckMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.42, 2.45, 14)),
      coatMat
    );
    neckMesh.position.set(0, 1.15, 0.25);
    neckMesh.rotation.x = 0.22;
    neckGroup.add(neckMesh);

    const maneStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.25, 0.16)), maneMat);
    maneStrip.position.set(0, 1.15, 0.02);
    maneStrip.rotation.x = 0.22;
    neckGroup.add(maneStrip);

    // Head + muzzle + ossicones + ears
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.35, 0.56);

    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 14, 12)), coatMat);
    skull.scale.set(0.85, 0.9, 1.15);
    headGroup.add(skull);

    const muzzle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.18, 0.52, 12)),
      coatMat
    );
    muzzle.rotation.x = Math.PI / 2 + 0.15;
    muzzle.position.set(0, -0.06, 0.34);
    headGroup.add(muzzle);

    // Ossicones
    const ossGeo = track(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 8));
    [-0.1, 0.1].forEach((ox) => {
      const oss = new THREE.Mesh(ossGeo, maneMat);
      oss.position.set(ox, 0.28, -0.04);
      headGroup.add(oss);
    });

    // Ears
    const earGeo = track(new THREE.ConeGeometry(0.07, 0.24, 6));
    const earLeft = new THREE.Mesh(earGeo, coatMat);
    earLeft.position.set(-0.22, 0.14, -0.08);
    earLeft.rotation.z = 1.1;
    const earRight = new THREE.Mesh(earGeo, coatMat);
    earRight.position.set(0.22, 0.14, -0.08);
    earRight.rotation.z = -1.1;
    headGroup.add(earLeft, earRight);

    const eyeGeo = track(new THREE.SphereGeometry(0.045, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.18, 0.06, 0.15);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.18, 0.06, 0.15);
    headGroup.add(eyeL, eyeR);

    neckGroup.add(headGroup);
    bodyGroup.add(neckGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 2.2, -1.18);
    const tail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.02, 1.0, 6)), coatMat);
    tail.position.set(0, -0.48, -0.04);
    const tailTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.2, 6)), maneMat);
    tailTip.position.set(0, -1.0, -0.04);
    tailTip.rotation.x = Math.PI;
    tailGroup.add(tail, tailTip);
    bodyGroup.add(tailGroup);

    return { bodyGroup, neckGroup, headGroup, earLeft, earRight, tailGroup };
  }

  // 3. AFRICAN LION
  function buildLion(): AnimatedAnimalRig['parts'] {
    const furMat = track(
      new THREE.MeshStandardMaterial({ color: '#c99855', roughness: 0.76, metalness: 0.02 })
    );
    const maneMat = track(
      new THREE.MeshStandardMaterial({ color: '#4f321c', roughness: 0.92, metalness: 0.0 })
    );
    const noseMat = track(
      new THREE.MeshStandardMaterial({ color: '#2b1e1a', roughness: 0.35, metalness: 0.05 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.42, 0.95, 8, 14)), furMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.94, 0);
    bodyGroup.add(torso);

    const chest = new THREE.Mesh(track(new THREE.SphereGeometry(0.46, 14, 12)), maneMat);
    chest.position.set(0, 0.98, 0.56);
    bodyGroup.add(chest);

    const legGeo = track(new THREE.CylinderGeometry(0.13, 0.1, 0.85, 10));
    const pawGeo = track(new THREE.SphereGeometry(0.13, 10, 8));
    const legPos: [number, number][] = [
      [-0.25, 0.52],
      [0.25, 0.52],
      [-0.24, -0.52],
      [0.24, -0.52],
    ];
    legPos.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, 0.48, lz);
      bodyGroup.add(leg);
      const paw = new THREE.Mesh(pawGeo, furMat);
      paw.scale.set(1.0, 0.58, 1.25);
      paw.position.set(lx, 0.07, lz + 0.05);
      bodyGroup.add(paw);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.22, 0.88);

    // Sculpted layered mane ruff
    const maneCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.36, 0.16, 10, 18)), maneMat);
    maneCollar.position.set(0, 0.02, -0.08);
    headGroup.add(maneCollar);

    const maneBack = new THREE.Mesh(track(new THREE.SphereGeometry(0.44, 14, 12)), maneMat);
    maneBack.position.set(0, 0.04, -0.18);
    headGroup.add(maneBack);

    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 14, 12)), furMat);
    skull.position.set(0, 0.04, 0.08);
    headGroup.add(skull);

    const snout = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.18, 0.26)), furMat);
    snout.position.set(0, -0.04, 0.3);
    headGroup.add(snout);

    const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 8, 8)), noseMat);
    nose.position.set(0, 0.02, 0.43);
    headGroup.add(nose);

    const earGeo = track(new THREE.SphereGeometry(0.08, 8, 8));
    const earLeft = new THREE.Mesh(earGeo, furMat);
    earLeft.position.set(-0.22, 0.26, 0.02);
    const earRight = new THREE.Mesh(earGeo, furMat);
    earRight.position.set(0.22, 0.26, 0.02);
    headGroup.add(earLeft, earRight);

    const eyeGeo = track(new THREE.SphereGeometry(0.038, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.12, 0.1, 0.29);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.12, 0.1, 0.29);
    headGroup.add(eyeL, eyeR);

    bodyGroup.add(headGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.96, -0.82);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.28, -0.38),
      new THREE.Vector3(0.08, -0.45, -0.72),
    ]);
    const tailMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(tailCurve, 10, 0.035, 7, false)),
      furMat
    );
    const tailTuft = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 8)), maneMat);
    tailTuft.scale.set(0.8, 0.8, 1.4);
    tailTuft.position.set(0.08, -0.45, -0.74);
    tailGroup.add(tailMesh, tailTuft);
    bodyGroup.add(tailGroup);

    return { bodyGroup, headGroup, earLeft, earRight, tailGroup };
  }

  // 4. PLAINS ZEBRA
  function buildZebra(): AnimatedAnimalRig['parts'] {
    const coatMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.zebraCoat,
        roughness: 0.72,
        metalness: 0.02,
      })
    );
    const maneMat = track(
      new THREE.MeshStandardMaterial({ color: '#1b1b1e', roughness: 0.92, metalness: 0.0 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.44, 0.96, 10, 16)), coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 1.15, 0);
    bodyGroup.add(torso);

    const legGeo = track(new THREE.CylinderGeometry(0.095, 0.068, 0.95, 10));
    const hoofGeo = track(new THREE.CylinderGeometry(0.07, 0.085, 0.12, 10));
    const legs: [number, number][] = [
      [-0.22, 0.56],
      [0.22, 0.56],
      [-0.22, -0.56],
      [0.22, -0.56],
    ];
    legs.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, coatMat);
      leg.position.set(lx, 0.54, lz);
      bodyGroup.add(leg);
      const hoof = new THREE.Mesh(hoofGeo, darkHoofMat);
      hoof.position.set(lx, 0.06, lz);
      bodyGroup.add(hoof);
    });

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.32, 0.62);
    const neck = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.28, 0.85, 12)),
      coatMat
    );
    neck.position.set(0, 0.34, 0.18);
    neck.rotation.x = 0.45;
    neckGroup.add(neck);

    const mane = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.78, 0.14)), maneMat);
    mane.position.set(0, 0.42, 0.04);
    mane.rotation.x = 0.45;
    neckGroup.add(mane);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.7, 0.42);
    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 12, 10)), coatMat);
    headGroup.add(skull);
    const muzzle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.1, 0.16, 0.46, 12)),
      coatMat
    );
    muzzle.rotation.x = Math.PI / 2 + 0.32;
    muzzle.position.set(0, -0.1, 0.28);
    headGroup.add(muzzle);

    const snoutTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 10, 8)), darkHoofMat);
    snoutTip.position.set(0, -0.18, 0.5);
    headGroup.add(snoutTip);

    const earGeo = track(new THREE.ConeGeometry(0.055, 0.2, 6));
    const earLeft = new THREE.Mesh(earGeo, coatMat);
    earLeft.position.set(-0.12, 0.22, -0.05);
    earLeft.rotation.z = 0.25;
    const earRight = new THREE.Mesh(earGeo, coatMat);
    earRight.position.set(0.12, 0.22, -0.05);
    earRight.rotation.z = -0.25;
    headGroup.add(earLeft, earRight);

    const eyeGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.14, 0.05, 0.12);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.14, 0.05, 0.12);
    headGroup.add(eyeL, eyeR);

    neckGroup.add(headGroup);
    bodyGroup.add(neckGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 1.24, -0.84);
    const tail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.02, 0.72, 6)), coatMat);
    tail.position.set(0, -0.34, -0.06);
    tail.rotation.x = 0.18;
    const tuft = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.22, 6)), maneMat);
    tuft.position.set(0, -0.72, -0.12);
    tuft.rotation.x = Math.PI;
    tailGroup.add(tail, tuft);
    bodyGroup.add(tailGroup);

    return { bodyGroup, neckGroup, headGroup, earLeft, earRight, tailGroup };
  }

  // 5. WHITE RHINOCEROS
  function buildRhino(): AnimatedAnimalRig['parts'] {
    const hideMat = track(
      new THREE.MeshStandardMaterial({ color: '#837f78', roughness: 0.86, metalness: 0.04 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.SphereGeometry(0.95, 18, 14)), hideMat);
    torso.scale.set(0.86, 0.88, 1.48);
    torso.position.set(0, 1.28, 0);
    bodyGroup.add(torso);

    const shoulderRidge = new THREE.Mesh(track(new THREE.SphereGeometry(0.74, 14, 12)), hideMat);
    shoulderRidge.position.set(0, 1.56, 0.65);
    bodyGroup.add(shoulderRidge);

    const legGeo = track(new THREE.CylinderGeometry(0.24, 0.21, 1.0, 10));
    const footGeo = track(new THREE.CylinderGeometry(0.23, 0.26, 0.15, 10));
    const legs: [number, number][] = [
      [-0.48, 0.76],
      [0.48, 0.76],
      [-0.46, -0.76],
      [0.46, -0.76],
    ];
    legs.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, hideMat);
      leg.position.set(lx, 0.56, lz);
      bodyGroup.add(leg);
      const foot = new THREE.Mesh(footGeo, darkHoofMat);
      foot.position.set(lx, 0.075, lz);
      bodyGroup.add(foot);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 1.42);

    const skull = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.56, 0.92)), hideMat);
    skull.rotation.x = 0.22;
    headGroup.add(skull);

    const wideLip = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.24, 0.24)), hideMat);
    wideLip.position.set(0, -0.22, 0.44);
    headGroup.add(wideLip);

    // Dual curved keratin horns
    const frontHornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0.36),
      new THREE.Vector3(0, 0.42, 0.56),
      new THREE.Vector3(0, 0.74, 0.58),
    ]);
    const frontHorn = new THREE.Mesh(
      track(new THREE.TubeGeometry(frontHornCurve, 10, 0.085, 8, false)),
      hornMat
    );
    const frontTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.085, 0.22, 8)), hornMat);
    frontTip.position.set(0, 0.82, 0.57);
    headGroup.add(frontHorn, frontTip);

    const rearHorn = new THREE.Mesh(track(new THREE.ConeGeometry(0.075, 0.32, 8)), hornMat);
    rearHorn.position.set(0, 0.28, 0.14);
    headGroup.add(rearHorn);

    const earGeo = track(new THREE.ConeGeometry(0.08, 0.26, 7));
    const earLeft = new THREE.Mesh(earGeo, hideMat);
    earLeft.position.set(-0.26, 0.36, -0.25);
    earLeft.rotation.z = 0.32;
    const earRight = new THREE.Mesh(earGeo, hideMat);
    earRight.position.set(0.26, 0.36, -0.25);
    earRight.rotation.z = -0.32;
    headGroup.add(earLeft, earRight);

    const eyeGeo = track(new THREE.SphereGeometry(0.04, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.31, 0.08, 0.08);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.31, 0.08, 0.08);
    headGroup.add(eyeL, eyeR);

    bodyGroup.add(headGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 1.28, -1.36);
    const tail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.025, 0.65, 6)), hideMat);
    tail.position.set(0, -0.32, -0.05);
    tailGroup.add(tail);
    bodyGroup.add(tailGroup);

    return { bodyGroup, headGroup, earLeft, earRight, tailGroup };
  }

  // 6. NILE HIPPOPOTAMUS (Glossy wet riverine hide)
  function buildHippo(): AnimatedAnimalRig['parts'] {
    const wetSkinMat = track(
      new THREE.MeshStandardMaterial({ color: '#6b5b62', roughness: 0.28, metalness: 0.06 })
    );
    const pinkUnderMat = track(
      new THREE.MeshStandardMaterial({ color: '#a87d82', roughness: 0.35, metalness: 0.04 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.SphereGeometry(0.92, 18, 14)), wetSkinMat);
    torso.scale.set(0.95, 0.84, 1.42);
    torso.position.set(0, 0.84, 0);
    bodyGroup.add(torso);

    const legGeo = track(new THREE.CylinderGeometry(0.22, 0.19, 0.65, 10));
    [
      [-0.48, 0.65],
      [0.48, 0.65],
      [-0.48, -0.65],
      [0.48, -0.65],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, wetSkinMat);
      leg.position.set(lx, 0.34, lz);
      bodyGroup.add(leg);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.0, 1.25);

    const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.46, 14, 12)), wetSkinMat);
    headGroup.add(cranium);

    const snout = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.36, 0.56)), pinkUnderMat);
    snout.position.set(0, -0.1, 0.42);
    headGroup.add(snout);

    // Raised nostrils & eye ridges (for peeking above river water)
    const nostrilGeo = track(new THREE.SphereGeometry(0.065, 8, 8));
    const nL = new THREE.Mesh(nostrilGeo, darkHoofMat);
    nL.position.set(-0.16, 0.1, 0.64);
    const nR = new THREE.Mesh(nostrilGeo, darkHoofMat);
    nR.position.set(0.16, 0.1, 0.64);
    headGroup.add(nL, nR);

    const eyeGeo = track(new THREE.SphereGeometry(0.055, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.28, 0.28, 0.18);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.28, 0.28, 0.18);
    headGroup.add(eyeL, eyeR);

    const earGeo = track(new THREE.SphereGeometry(0.09, 8, 8));
    const earLeft = new THREE.Mesh(earGeo, wetSkinMat);
    earLeft.scale.set(0.6, 1.2, 0.6);
    earLeft.position.set(-0.34, 0.36, -0.1);
    const earRight = new THREE.Mesh(earGeo, wetSkinMat);
    earRight.scale.set(0.6, 1.2, 0.6);
    earRight.position.set(0.34, 0.36, -0.1);
    headGroup.add(earLeft, earRight);

    bodyGroup.add(headGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.85, -1.24);
    const tail = new THREE.Mesh(track(new THREE.ConeGeometry(0.05, 0.35, 6)), wetSkinMat);
    tail.rotation.x = Math.PI / 2 + 0.5;
    tailGroup.add(tail);
    bodyGroup.add(tailGroup);

    return { bodyGroup, headGroup, earLeft, earRight, tailGroup };
  }

  // 7. SAVANNA CHEETAH
  function buildCheetah(): AnimatedAnimalRig['parts'] {
    const coatMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.cheetahCoat,
        roughness: 0.68,
        metalness: 0.02,
      })
    );
    const darkMat = track(
      new THREE.MeshStandardMaterial({ color: '#1f1a17', roughness: 0.78, metalness: 0.0 })
    );
    const bodyGroup = new THREE.Group();

    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.28, 0.88, 8, 14)), coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.86, 0);
    bodyGroup.add(torso);

    const deepChest = new THREE.Mesh(track(new THREE.SphereGeometry(0.31, 12, 10)), coatMat);
    deepChest.position.set(0, 0.84, 0.42);
    bodyGroup.add(deepChest);

    const legGeo = track(new THREE.CylinderGeometry(0.075, 0.055, 0.82, 10));
    const pawGeo = track(new THREE.SphereGeometry(0.08, 8, 8));
    [
      [-0.17, 0.46],
      [0.17, 0.46],
      [-0.17, -0.46],
      [0.17, -0.46],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, coatMat);
      leg.position.set(lx, 0.44, lz);
      bodyGroup.add(leg);
      const paw = new THREE.Mesh(pawGeo, darkMat);
      paw.scale.set(1, 0.6, 1.3);
      paw.position.set(lx, 0.05, lz + 0.03);
      bodyGroup.add(paw);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.16, 0.76);

    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.18, 0.36, 10)), coatMat);
    neck.position.set(0, -0.14, -0.14);
    neck.rotation.x = 0.5;
    headGroup.add(neck);

    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 12, 10)), coatMat);
    headGroup.add(skull);

    const muzzle = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.12, 0.18)), coatMat);
    muzzle.position.set(0, -0.04, 0.18);
    headGroup.add(muzzle);

    // Tear-stripe markings
    const tearGeo = track(new THREE.BoxGeometry(0.025, 0.12, 0.04));
    [-0.07, 0.07].forEach((tx) => {
      const tear = new THREE.Mesh(tearGeo, darkMat);
      tear.position.set(tx, -0.03, 0.21);
      tear.rotation.x = -0.35;
      headGroup.add(tear);
    });

    const earGeo = track(new THREE.SphereGeometry(0.055, 8, 8));
    const earLeft = new THREE.Mesh(earGeo, coatMat);
    earLeft.position.set(-0.13, 0.16, -0.02);
    const earRight = new THREE.Mesh(earGeo, coatMat);
    earRight.position.set(0.13, 0.16, -0.02);
    headGroup.add(earLeft, earRight);

    const eyeGeo = track(new THREE.SphereGeometry(0.03, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.08, 0.04, 0.16);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.08, 0.04, 0.16);
    headGroup.add(eyeL, eyeR);

    bodyGroup.add(headGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.86, -0.64);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.22, -0.45),
      new THREE.Vector3(0, -0.15, -0.92),
    ]);
    const tailMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(tailCurve, 12, 0.032, 7, false)),
      coatMat
    );
    const tailTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 8, 8)), darkMat);
    tailTip.position.set(0, -0.15, -0.94);
    tailGroup.add(tailMesh, tailTip);
    bodyGroup.add(tailGroup);

    return { bodyGroup, headGroup, earLeft, earRight, tailGroup };
  }

  // 8. GREATER FLAMINGO FLOCK (3 composite wading birds with S-curved necks)
  function buildFlamingoFlock(): AnimatedAnimalRig['parts'] {
    const coralMat = track(
      new THREE.MeshStandardMaterial({ color: '#ef8696', roughness: 0.62, metalness: 0.02 })
    );
    const wingMat = track(
      new THREE.MeshStandardMaterial({ color: '#f6adb8', roughness: 0.68, metalness: 0.02 })
    );
    const legMat = track(
      new THREE.MeshStandardMaterial({ color: '#d87283', roughness: 0.45, metalness: 0.05 })
    );
    const billMat = track(
      new THREE.MeshStandardMaterial({ color: '#1d1c21', roughness: 0.28, metalness: 0.1 })
    );

    const bodyGroup = new THREE.Group();
    const extras: THREE.Object3D[] = [];

    const offsets: [number, number, number, number][] = [
      [0, 0, 0, 1.0],
      [-1.15, 0.0, 0.85, 0.92],
      [1.05, 0.0, -0.75, 0.96],
    ];

    offsets.forEach(([ox, oy, oz, sc], idx) => {
      const bird = new THREE.Group();
      bird.position.set(ox, oy, oz);
      bird.rotation.y = idx * 1.4 - 0.5;
      bird.scale.setScalar(sc);

      const eggBody = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 14, 12)), coralMat);
      eggBody.scale.set(0.88, 0.82, 1.45);
      eggBody.position.set(0, 0.88, 0);
      bird.add(eggBody);

      const wingL = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 10, 8)), wingMat);
      wingL.scale.set(0.32, 0.62, 1.35);
      wingL.position.set(-0.16, 0.9, -0.04);
      const wingR = wingL.clone();
      wingR.position.x = 0.16;
      bird.add(wingL, wingR);

      // Slender wading legs (one bird stands unipedal!)
      const legGeo = track(new THREE.CylinderGeometry(0.018, 0.015, 0.84, 6));
      const legL = new THREE.Mesh(legGeo, legMat);
      legL.position.set(-0.07, 0.42, 0);
      bird.add(legL);

      const legR = new THREE.Mesh(legGeo, legMat);
      if (idx === 1) {
        legR.position.set(0.07, 0.62, 0.1);
        legR.rotation.x = 1.1;
      } else {
        legR.position.set(0.07, 0.42, 0);
      }
      bird.add(legR);

      // S-curved neck + head + hooked bill
      const neckPivot = new THREE.Group();
      neckPivot.position.set(0, 0.94, 0.24);
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.25, 0.12),
        new THREE.Vector3(0, 0.52, -0.02),
        new THREE.Vector3(0, 0.68, 0.14),
      ]);
      const neckMesh = new THREE.Mesh(
        track(new THREE.TubeGeometry(neckCurve, 14, 0.032, 8, false)),
        coralMat
      );
      neckPivot.add(neckMesh);

      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 10, 8)), coralMat);
      head.position.set(0, 0.7, 0.18);
      neckPivot.add(head);

      const bill = new THREE.Mesh(track(new THREE.ConeGeometry(0.035, 0.18, 8)), billMat);
      bill.position.set(0, 0.65, 0.27);
      bill.rotation.x = Math.PI * 0.72;
      neckPivot.add(bill);

      bird.add(neckPivot);
      extras.push(neckPivot);
      bodyGroup.add(bird);
    });

    return { bodyGroup, extras };
  }

  // Assemble all 8 species onto terrain
  SPECIES_LIST.forEach((species) => {
    const root = new THREE.Group();
    const [wx, wz] = species.position;
    let gy = getGroundHeight(wx, wz);

    // Aquatic/wading placement tweaks
    if (species.id === 'hippo') {
      gy = Math.max(gy, WATER_LEVEL - 0.56);
    } else if (species.id === 'flamingo') {
      gy = WATER_LEVEL - 0.18;
    } else if (species.id === 'lion') {
      // Top of Kopje shelf
      gy = getGroundHeight(wx, wz) + 0.55;
    }

    root.position.set(wx, gy, wz);
    root.rotation.y = species.rotationY;

    let parts: AnimatedAnimalRig['parts'];
    let hitSize: [number, number, number] = [3.0, 2.5, 3.0];
    let shadowSize: [number, number] = [2.8, 3.6];
    let ringRadius = 2.4;

    switch (species.id) {
      case 'elephant':
        parts = buildElephant();
        hitSize = [3.2, 4.2, 4.8];
        shadowSize = [3.6, 5.2];
        ringRadius = 3.1;
        break;
      case 'giraffe':
        parts = buildGiraffe();
        hitSize = [2.4, 5.8, 3.2];
        shadowSize = [2.4, 3.6];
        ringRadius = 2.5;
        break;
      case 'lion':
        parts = buildLion();
        hitSize = [2.2, 2.0, 2.8];
        shadowSize = [2.0, 2.8];
        ringRadius = 2.0;
        break;
      case 'zebra':
        parts = buildZebra();
        hitSize = [1.8, 2.2, 2.6];
        shadowSize = [1.8, 2.6];
        ringRadius = 1.9;
        break;
      case 'rhino':
        parts = buildRhino();
        hitSize = [2.4, 2.4, 3.8];
        shadowSize = [2.6, 3.8];
        ringRadius = 2.4;
        break;
      case 'hippo':
        parts = buildHippo();
        hitSize = [2.4, 2.0, 3.5];
        shadowSize = [2.5, 3.4];
        ringRadius = 2.4;
        break;
      case 'cheetah':
        parts = buildCheetah();
        hitSize = [1.6, 1.8, 2.6];
        shadowSize = [1.6, 2.4];
        ringRadius = 1.8;
        break;
      case 'flamingo':
      default:
        parts = buildFlamingoFlock();
        hitSize = [3.4, 2.2, 3.4];
        shadowSize = [2.6, 2.6];
        ringRadius = 2.6;
        break;
    }

    if (parts.bodyGroup) {
      enableShadows(parts.bodyGroup);
      root.add(parts.bodyGroup);
    }

    if (species.id !== 'hippo' && species.id !== 'flamingo') {
      addContactShadow(root, shadowSize[0], shadowSize[1]);
    }

    // Ground selection / hover focus ring
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const focusRing = new THREE.Mesh(ringGeo, ringMat);
    focusRing.scale.setScalar(ringRadius);
    focusRing.position.y = species.id === 'hippo' ? 0.25 : 0.04;
    focusRing.renderOrder = 2;
    root.add(focusRing);

    // Invisible simplified raycast hit proxy on layer 1
    const hitGeo = track(new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2]));
    const hitMat = track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const hitProxy = new THREE.Mesh(hitGeo, hitMat);
    hitProxy.position.y = hitSize[1] * 0.5;
    hitProxy.layers.set(1);
    hitProxy.userData = { speciesId: species.id };
    root.add(hitProxy);
    hitProxies.push(hitProxy);

    group.add(root);

    rigs.set(species.id, {
      species,
      root,
      hitProxy,
      focusRing,
      worldPosition: new THREE.Vector3(wx, gy, wz),
      parts,
    });
  });

  return {
    group,
    rigs,
    hitProxies,
    setHighlighted: (selectedId, hoveredId) => {
      rigs.forEach((rig, id) => {
        const mat = rig.focusRing.material as THREE.MeshBasicMaterial;
        if (id === selectedId) {
          mat.color.set('#34d399');
          mat.opacity = 0.72;
        } else if (id === hoveredId) {
          mat.color.set('#fbbf24');
          mat.opacity = 0.55;
        } else {
          mat.opacity = 0.0;
        }
      });
    },
    animate: (elapsed, timeOfDay, reducedMotion) => {
      if (reducedMotion) return;
      const isNight = timeOfDay < 5.5 || timeOfDay > 19.5;
      const pace = isNight ? 0.55 : 1.0;

      rigs.forEach((rig) => {
        const { species, parts } = rig;
        const phase = species.index * 1.37;

        // Gentle breathing & tail swish on all quadrupeds
        if (parts.bodyGroup) {
          const breathe = 1 + Math.sin(elapsed * 1.4 + phase) * 0.012;
          parts.bodyGroup.scale.set(breathe, 1, 1);
        }
        if (parts.tailGroup) {
          parts.tailGroup.rotation.z = Math.sin(elapsed * 2.4 * pace + phase) * 0.18;
        }
        if (parts.earLeft && parts.earRight) {
          const flap = Math.sin(elapsed * 1.6 + phase) * 0.14;
          if (species.id === 'elephant') {
            parts.earLeft.rotation.y = -0.18 + flap;
            parts.earRight.rotation.y = 0.18 - flap;
          } else {
            parts.earLeft.rotation.x = Math.sin(elapsed * 3.1 + phase) * 0.08;
            parts.earRight.rotation.x = -Math.sin(elapsed * 3.1 + phase) * 0.08;
          }
        }

        // Species-specific lifelike motion
        if (species.id === 'elephant' && parts.trunkGroup && parts.headGroup) {
          parts.trunkGroup.rotation.x = Math.sin(elapsed * 1.15) * 0.18;
          parts.trunkGroup.rotation.z = Math.cos(elapsed * 0.85) * 0.12;
          parts.headGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.14;
        } else if (species.id === 'giraffe' && parts.neckGroup && parts.headGroup) {
          parts.neckGroup.rotation.x = Math.sin(elapsed * 0.55) * 0.09;
          parts.headGroup.rotation.y = Math.sin(elapsed * 0.75 + 1.0) * 0.22;
        } else if (species.id === 'lion' && parts.headGroup) {
          parts.headGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.25;
          parts.headGroup.rotation.x = Math.sin(elapsed * 0.6) * 0.06;
        } else if (species.id === 'zebra' && parts.neckGroup && parts.headGroup) {
          // Grazing dip cycle
          parts.neckGroup.rotation.x = 0.22 + Math.max(0, Math.sin(elapsed * 0.65)) * 0.42;
          parts.headGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.12;
        } else if (species.id === 'rhino' && parts.headGroup) {
          parts.headGroup.rotation.x = 0.1 + Math.sin(elapsed * 0.7) * 0.14;
          parts.headGroup.rotation.y = Math.cos(elapsed * 0.45) * 0.16;
        } else if (species.id === 'hippo' && parts.headGroup && parts.bodyGroup) {
          parts.bodyGroup.position.y = Math.sin(elapsed * 0.9) * 0.035;
          parts.headGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.08;
        } else if (species.id === 'cheetah' && parts.headGroup) {
          parts.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.32;
        } else if (species.id === 'flamingo' && parts.extras) {
          parts.extras.forEach((neck, i) => {
            neck.rotation.x = Math.sin(elapsed * 1.3 + i * 2.1) * 0.18;
          });
        }
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
