import * as THREE from 'three';

export interface SkyAndLightingRig {
  update: (
    timeOfDay: number,
    elapsed: number,
    lanternLights: THREE.PointLight[],
    lanternBulbs: THREE.MeshStandardMaterial[]
  ) => void;
  dispose: () => void;
}

// Pre-allocated scratch colors to guarantee zero GC inside the animation loop
const _cZenithDay = new THREE.Color('#2a6fb8');
const _cHorizonDay = new THREE.Color('#b6d6e6');
const _cZenithGolden = new THREE.Color('#3c4f7a');
const _cHorizonGolden = new THREE.Color('#ea8b4d');
const _cZenithNight = new THREE.Color('#060b18');
const _cHorizonNight = new THREE.Color('#132138');

const _cZenith = new THREE.Color();
const _cHorizon = new THREE.Color();
const _cFog = new THREE.Color();
const _cSunWarm = new THREE.Color('#fff1d4');
const _cSunGolden = new THREE.Color('#ff8e47');
const _cMoonCool = new THREE.Color('#9ec0f0');
const _cHemiSkyDay = new THREE.Color('#9cd1f5');
const _cHemiSkyNight = new THREE.Color('#28416e');
const _cHemiGroundDay = new THREE.Color('#6b5e3e');
const _cHemiGroundNight = new THREE.Color('#11161b');

export function createSkyAndLighting(scene: THREE.Scene, isSoftwareGl: boolean): SkyAndLightingRig {
  const disposables: { dispose: () => void }[] = [];

  // 1. Procedural GLSL Sky Dome (Zenith -> Horizon gradient + Sun Glow)
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color('#2a6fb8') },
    uHorizonColor: { value: new THREE.Color('#b6d6e6') },
    uSunDirection: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
    uSunColor: { value: new THREE.Color('#fff5dd') },
    uSunStrength: { value: 1.0 },
  };

  const skyGeo = new THREE.SphereGeometry(225, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDirection;
      uniform vec3 uSunColor;
      uniform float uSunStrength;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.55));

        float sunDot = max(dot(dir, normalize(uSunDirection)), 0.0);
        float sunHalo = pow(sunDot, 16.0) * 0.45 * uSunStrength;
        float sunDisc = smoothstep(0.9975, 0.9992, sunDot) * 1.4 * uSunStrength;
        sky += uSunColor * (sunHalo + sunDisc);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Visible Moon Sphere for night sky
  const moonGeo = new THREE.SphereGeometry(4.2, 16, 14);
  const moonMat = new THREE.MeshBasicMaterial({
    color: '#e8effc',
    fog: false,
    transparent: true,
    opacity: 0.0,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  scene.add(moonMesh);
  disposables.push(moonGeo, moonMat);

  // 3. Starfield Points (fade in at twilight/night)
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.12 + Math.random() * 0.88);
    const r = 205;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#e9f1ff',
    size: 1.4,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.0,
    fog: false,
    depthWrite: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);
  disposables.push(starGeo, starMat);

  // 4. Nocturnal Fireflies drifting above grasslands & riverbanks
  const fireflyCount = 85;
  const ffBase = new Float32Array(fireflyCount * 3);
  const ffPos = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const fx = (Math.random() - 0.5) * 95;
    const fz = (Math.random() - 0.5) * 95;
    const fy = 0.9 + Math.random() * 3.0;
    ffBase[i * 3] = fx;
    ffBase[i * 3 + 1] = fy;
    ffBase[i * 3 + 2] = fz;
    ffPos[i * 3] = fx;
    ffPos[i * 3 + 1] = fy;
    ffPos[i * 3 + 2] = fz;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: '#d8ff72',
    size: 0.34,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);
  disposables.push(ffGeo, ffMat);

  // 5. Balanced Warm Key Light + Cool Hemisphere Fill + Rim Light + Horizon Fog
  const keyLight = new THREE.DirectionalLight('#fff2d6', 2.0);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 5;
  keyLight.shadow.camera.far = 175;
  const d = 58;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight('#9cd1f5', '#6b5e3e', 0.72);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight('#b9d7ff', 0.35);
  rimLight.position.set(-40, 28, -50);
  scene.add(rimLight);

  const fog = new THREE.FogExp2('#b6d6e6', 0.0046);
  scene.fog = fog;
  scene.background = new THREE.Color('#b6d6e6');

  return {
    update: (timeOfDay, elapsed, lanternLights, lanternBulbs) => {
      // Map 0..24h to solar angle: 6:00 sunrise (0), 12:00 zenith (PI/2), 18:00 sunset (PI)
      const sunAngle = ((timeOfDay - 6) / 24) * Math.PI * 2;
      const sunY = Math.sin(sunAngle);
      const sunX = Math.cos(sunAngle);
      const sunZ = 0.35;

      // Smooth day/golden/night blend factors
      const dayFactor = THREE.MathUtils.smoothstep(sunY, -0.08, 0.35);
      const goldenBand = Math.exp(-Math.pow((sunY - 0.04) / 0.19, 2));
      const nightFactor = 1 - dayFactor;

      // Sky & horizon colors
      _cZenith.copy(_cZenithNight).lerp(_cZenithDay, dayFactor).lerp(_cZenithGolden, goldenBand * 0.55);
      _cHorizon.copy(_cHorizonNight).lerp(_cHorizonDay, dayFactor).lerp(_cHorizonGolden, goldenBand * 0.85);
      _cFog.copy(_cHorizon);

      skyUniforms.uZenithColor.value.copy(_cZenith);
      skyUniforms.uHorizonColor.value.copy(_cHorizon);
      skyUniforms.uSunDirection.value.set(sunX, sunY, sunZ).normalize();
      skyUniforms.uSunColor.value.copy(_cSunWarm).lerp(_cSunGolden, goldenBand);
      skyUniforms.uSunStrength.value = THREE.MathUtils.clamp(sunY * 3.5 + 0.45, 0, 1.15);

      fog.color.copy(_cFog);
      fog.density = 0.0042 + nightFactor * 0.0022 + goldenBand * 0.0008;
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_cFog);
      }

      // Position key directional light on sun during day, moon during night
      if (sunY >= -0.05) {
        keyLight.position.set(sunX * 85, Math.max(8, sunY * 95), sunZ * 85);
        keyLight.color.copy(_cSunWarm).lerp(_cSunGolden, goldenBand * 0.85);
        keyLight.intensity = 0.35 + dayFactor * 2.15;
      } else {
        // Moon opposite sun
        const moonX = -sunX;
        const moonY = Math.max(0.25, -sunY);
        keyLight.position.set(moonX * 85, moonY * 85, -sunZ * 65);
        keyLight.color.copy(_cMoonCool);
        keyLight.intensity = 0.48 * nightFactor;
      }

      // Visible moon mesh
      const moonDirX = -sunX;
      const moonDirY = -sunY;
      moonMesh.position.set(moonDirX * 190, moonDirY * 190, -sunZ * 120);
      moonMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.15) * 1.1, 0, 0.92);

      // Hemisphere & rim lighting
      hemiLight.color.copy(_cHemiSkyNight).lerp(_cHemiSkyDay, dayFactor);
      hemiLight.groundColor.copy(_cHemiGroundNight).lerp(_cHemiGroundDay, dayFactor);
      hemiLight.intensity = 0.34 + dayFactor * 0.48;
      rimLight.intensity = 0.18 + dayFactor * 0.25;

      // Stars & Fireflies
      starMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.25) * 1.25, 0, 0.9);
      starField.rotation.y = elapsed * 0.004;

      const ffVisibility = THREE.MathUtils.clamp((nightFactor - 0.2) * 1.15, 0, 0.92);
      ffMat.opacity = ffVisibility;
      if (ffVisibility > 0.02) {
        const posArr = (ffGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
        for (let i = 0; i < fireflyCount; i++) {
          posArr[i * 3] = ffBase[i * 3] + Math.sin(elapsed * 0.7 + i) * 1.2;
          posArr[i * 3 + 1] = ffBase[i * 3 + 1] + Math.cos(elapsed * 1.1 + i * 1.7) * 0.45;
          posArr[i * 3 + 2] = ffBase[i * 3 + 2] + Math.sin(elapsed * 0.6 + i * 2.3) * 1.2;
        }
        ffGeo.attributes.position.needsUpdate = true;
      }

      // Dusk/Night Ranger Outpost Solar Lanterns
      const lanternStrength = THREE.MathUtils.smoothstep(nightFactor, 0.15, 0.75);
      lanternLights.forEach((l) => {
        l.intensity = lanternStrength * 8.5;
      });
      lanternBulbs.forEach((m) => {
        m.emissiveIntensity = lanternStrength * 2.2;
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
