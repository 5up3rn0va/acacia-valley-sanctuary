import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');
  return [canvas, ctx];
}

export interface ProceduralTextureSet {
  zebraCoat: THREE.CanvasTexture;
  giraffeCoat: THREE.CanvasTexture;
  cheetahCoat: THREE.CanvasTexture;
  acaciaBark: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Zebra crisp organic stripes (sRGB)
  const [zCanvas, zCtx] = makeCanvas(512, 512);
  zCtx.fillStyle = '#f4f1ea';
  zCtx.fillRect(0, 0, 512, 512);
  zCtx.fillStyle = '#18181b';
  for (let x = -20; x < 540; x += 28) {
    zCtx.beginPath();
    zCtx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      const wave = Math.sin(y * 0.025 + x * 0.05) * 7;
      zCtx.lineTo(x + 12 + wave, y);
    }
    for (let y = 512; y >= 0; y -= 32) {
      const wave = Math.sin(y * 0.025 + x * 0.05) * 7;
      zCtx.lineTo(x - 1 + wave, y);
    }
    zCtx.closePath();
    zCtx.fill();
  }
  const zebraCoat = new THREE.CanvasTexture(zCanvas);
  zebraCoat.colorSpace = THREE.SRGBColorSpace;
  zebraCoat.wrapS = THREE.RepeatWrapping;
  zebraCoat.wrapT = THREE.RepeatWrapping;
  zebraCoat.anisotropy = maxAnisotropy;

  // 2. Reticulated Giraffe coat (warm cream grid + chestnut polygons, sRGB)
  const [gCanvas, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#f2e4c9';
  gCtx.fillRect(0, 0, 512, 512);

  // Voronoi-inspired cellular patches
  const seeds: { x: number; y: number; color: string }[] = [];
  const palette = ['#9c5324', '#8b461c', '#a95d2b', '#7d3e18'];
  let rng = 1337;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      seeds.push({
        x: (gx + 0.25 + rand() * 0.5) * 64,
        y: (gy + 0.25 + rand() * 0.5) * 64,
        color: palette[Math.floor(rand() * palette.length)],
      });
    }
  }
  const imgData = gCtx.getImageData(0, 0, 512, 512);
  const px = imgData.data;
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      let d1 = 1e9;
      let d2 = 1e9;
      let nearest = seeds[0];
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        // toroidal distance for seamless wrap
        let dx = Math.abs(x - s.x);
        if (dx > 256) dx = 512 - dx;
        let dy = Math.abs(y - s.y);
        if (dy > 256) dy = 512 - dy;
        const d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
          nearest = s;
        } else if (d < d2) {
          d2 = d;
        }
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const idx = (y * 512 + x) * 4;
      if (edge < 5.5) {
        // Cream reticulation line
        px[idx] = 242;
        px[idx + 1] = 226;
        px[idx + 2] = 195;
        px[idx + 3] = 255;
      } else {
        const hex = nearest.color;
        px[idx] = parseInt(hex.slice(1, 3), 16);
        px[idx + 1] = parseInt(hex.slice(3, 5), 16);
        px[idx + 2] = parseInt(hex.slice(5, 7), 16);
        px[idx + 3] = 255;
      }
    }
  }
  gCtx.putImageData(imgData, 0, 0);
  const giraffeCoat = new THREE.CanvasTexture(gCanvas);
  giraffeCoat.colorSpace = THREE.SRGBColorSpace;
  giraffeCoat.wrapS = THREE.RepeatWrapping;
  giraffeCoat.wrapT = THREE.RepeatWrapping;
  giraffeCoat.anisotropy = maxAnisotropy;

  // 3. Cheetah golden-tawny spotted coat (sRGB)
  const [cCanvas, cCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#dfb56b';
  cCtx.fillRect(0, 0, 512, 512);
  let cRng = 4242;
  const cRand = () => {
    cRng = (cRng * 16807) % 2147483647;
    return (cRng - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const sx = cRand() * 512;
    const sy = cRand() * 512;
    const rx = 3.5 + cRand() * 3.5;
    const ry = 3.0 + cRand() * 3.0;
    cCtx.fillStyle = cRand() > 0.25 ? '#201a16' : '#33281e';
    cCtx.beginPath();
    cCtx.ellipse(sx, sy, rx, ry, cRand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();
  }
  const cheetahCoat = new THREE.CanvasTexture(cCanvas);
  cheetahCoat.colorSpace = THREE.SRGBColorSpace;
  cheetahCoat.wrapS = THREE.RepeatWrapping;
  cheetahCoat.wrapT = THREE.RepeatWrapping;
  cheetahCoat.anisotropy = maxAnisotropy;

  // 4. Acacia bark texture (sRGB)
  const [bCanvas, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#534334';
  bCtx.fillRect(0, 0, 256, 256);
  let bRng = 9001;
  const bRand = () => {
    bRng = (bRng * 16807) % 2147483647;
    return (bRng - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i++) {
    const bx = bRand() * 256;
    const by = bRand() * 256;
    const w = 2 + bRand() * 5;
    const h = 24 + bRand() * 64;
    bCtx.fillStyle = bRand() > 0.45 ? '#3b2e23' : '#6b5845';
    bCtx.fillRect(bx, by, w, h);
  }
  const acaciaBark = new THREE.CanvasTexture(bCanvas);
  acaciaBark.colorSpace = THREE.SRGBColorSpace;
  acaciaBark.wrapS = THREE.RepeatWrapping;
  acaciaBark.wrapT = THREE.RepeatWrapping;
  acaciaBark.repeat.set(2, 4);
  acaciaBark.anisotropy = maxAnisotropy;

  // 5. Terrain micro-relief bump texture (Linear / NoColorSpace)
  const [tCanvas, tCtx] = makeCanvas(256, 256);
  const tImg = tCtx.createImageData(256, 256);
  let tRng = 777;
  const tRand = () => {
    tRng = (tRng * 16807) % 2147483647;
    return (tRng - 1) / 2147483646;
  };
  for (let i = 0; i < 256 * 256; i++) {
    const v = Math.floor(95 + tRand() * 120);
    tImg.data[i * 4] = v;
    tImg.data[i * 4 + 1] = v;
    tImg.data[i * 4 + 2] = v;
    tImg.data[i * 4 + 3] = 255;
  }
  tCtx.putImageData(tImg, 0, 0);
  const terrainBump = new THREE.CanvasTexture(tCanvas);
  terrainBump.wrapS = THREE.RepeatWrapping;
  terrainBump.wrapT = THREE.RepeatWrapping;
  terrainBump.repeat.set(28, 28);

  // 6. Soft radial contact shadow (sRGB)
  const [sCanvas, sCtx] = makeCanvas(128, 128);
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 12, 10, 0.72)');
  grad.addColorStop(0.55, 'rgba(10, 12, 10, 0.34)');
  grad.addColorStop(1, 'rgba(10, 12, 10, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    zebraCoat,
    giraffeCoat,
    cheetahCoat,
    acaciaBark,
    terrainBump,
    contactShadow,
    dispose: () => {
      zebraCoat.dispose();
      giraffeCoat.dispose();
      cheetahCoat.dispose();
      acaciaBark.dispose();
      terrainBump.dispose();
      contactShadow.dispose();
    },
  };
}
