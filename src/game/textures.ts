import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Classic Roblox circular-stud plastic/brick texture for buildings, steps, docks & trim.
 */
export function createRobloxStudTexture(
  baseHex: string,
  studLightHex: string,
  studShadowHex: string,
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 4,
  brickLines = false,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const cell = 32;
  for (let row = 0; row < 8; row++) {
    const y = row * cell;
    for (let col = 0; col < 8; col++) {
      const x = col * cell;
      // Subtle tile tone variation
      if ((row + col) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(x, y, cell, cell);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.04)';
        ctx.fillRect(x, y, cell, cell);
      }

      if (brickLines) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      }

      const cx = x + cell * 0.5;
      const cy = y + cell * 0.5;
      const r = 8.5;

      // Stud drop shadow
      ctx.fillStyle = studShadowHex;
      ctx.beginPath();
      ctx.arc(cx + 1.4, cy + 1.6, r, 0, Math.PI * 2);
      ctx.fill();

      // Stud base body
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Stud top bevel ring & specular rim
      ctx.strokeStyle = studLightHex;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx - 0.5, cy - 0.5, r - 1.2, Math.PI * 0.95, Math.PI * 1.95);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(cx - 2.2, cy - 2.2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeatX, repeatY);
}

/**
 * Lush Roblox-styled grass texture with subtle circular studs & organic grass tufts.
 */
export function createGrassTexture(
  baseHex: string,
  lightHex: string,
  darkHex: string,
  maxAnisotropy: number,
  repeat = 7,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Organic turf patches
  for (let i = 0; i < 64; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? lightHex : darkHex;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(x, y, 10 + (i % 4) * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Grass blade clusters
  for (let i = 0; i < 110; i++) {
    const bx = (i * 53 + 17) % 252;
    const by = (i * 97 + 11) % 252;
    ctx.strokeStyle = i % 3 === 0 ? lightHex : darkHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by + 6);
    ctx.lineTo(bx - 3, by - 3);
    ctx.moveTo(bx, by + 6);
    ctx.lineTo(bx + 1, by - 5);
    ctx.moveTo(bx, by + 6);
    ctx.lineTo(bx + 4, by - 2);
    ctx.stroke();
  }

  // Subtle Roblox stud imprint across grass terrain
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

/**
 * Warm golden beach sand texture with gentle wind ripples and tiny shell flecks.
 */
export function createSandTexture(maxAnisotropy: number, repeat = 7): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);

  // Soft wavy sand dunes
  for (let y = 0; y < 256; y += 24) {
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin((x / 256) * Math.PI * 2 + y * 0.1) * 4;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Fine sand grain & sunlit speckles
  for (let i = 0; i < 240; i++) {
    const sx = (i * 67 + 13) % 256;
    const sy = (i * 113 + 29) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#eab308' : '#fde047';
    ctx.fillRect(sx, sy, 3, 2);
  }

  // Subtle stud circles
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

/**
 * Cracked mossy stone texture for mountains, rocky islands, and ancient jungle temples.
 */
export function createStoneBrickTexture(maxAnisotropy: number, repeat = 3): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#526071';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      ctx.fillStyle = (row + col) % 2 === 0 ? '#788596' : '#64748b';
      ctx.fillRect(x + 3, y + 3, 58, 58);

      // Stone highlight edge
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 3, y + 3, 58, 4);

      // Jagged crack lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 10);
      ctx.lineTo(x + 26, y + 28);
      ctx.lineTo(x + 21, y + 46);
      ctx.stroke();

      // Mossy patches
      if ((row * 3 + col) % 2 === 0) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
        ctx.beginPath();
        ctx.arc(x + 18, y + 48, 12, 0, Math.PI * 2);
        ctx.arc(x + 34, y + 52, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

/**
 * Terracotta red shingle tile texture for Starter Harbor roofs.
 */
export function createRoofTileTexture(maxAnisotropy: number, repeat = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  const colW = 32;
  for (let r = 0; r < 8; r++) {
    const y = r * rowH;
    const off = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      const x = c * colW + off;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#dc2626' : '#991b1b';
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 3);
      ctx.fillStyle = 'rgba(254, 202, 202, 0.16)';
      ctx.fillRect(x + 3, y + 3, colW - 6, 4);
      ctx.fillStyle = 'rgba(69, 10, 10, 0.45)';
      ctx.fillRect(x, y + rowH - 3, colW, 3);
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

export function createWoodPlankTexture(maxAnisotropy: number, repeat = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    ctx.fillStyle = i % 2 === 0 ? '#9c6632' : '#7c4d23';
    ctx.fillRect(0, y + 1, 256, 30);
    // Grain streaks
    ctx.fillStyle = 'rgba(69, 39, 15, 0.25)';
    ctx.fillRect(20 + (i * 23) % 80, y + 8, 95, 3);
    ctx.fillRect(110 - (i * 13) % 60, y + 20, 75, 2);
    // Plank gap
    ctx.fillStyle = '#4a2e14';
    ctx.fillRect(0, y, 256, 2);
    // Iron nail heads
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(16, y + 16, 2.6, 0, Math.PI * 2);
    ctx.arc(240, y + 16, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

export function createSnowTexture(maxAnisotropy: number, repeat = 7): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 80; i++) {
    const x = (i * 61) % 256;
    const y = (i * 107) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#dbeafe';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, 8 + (i % 5) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sparkling frost studs
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

export function createBlockySurfaceTexture(
  baseHex: string,
  accentHex: string,
  darkHex: string,
  maxAnisotropy: number,
  repeat = 4,
): THREE.CanvasTexture {
  return createRobloxStudTexture(baseHex, accentHex, darkHex, maxAnisotropy, repeat, repeat, false);
}

/**
 * Crisp 1024x1024 expressive anime/Roblox R15 face texture (zero jagged pixels).
 */
export function createFaceTexture(
  variant: 'hero' | 'bandit' | 'monkey' | 'admiral' | 'npc',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024);
  ctx.save();
  ctx.scale(4, 4);
  const skinColors: Record<typeof variant, string> = {
    hero: '#f6c89f',
    bandit: '#eab68b',
    monkey: '#c68b59',
    admiral: '#dbeafe',
    npc: '#f5cfa8',
  };
  ctx.fillStyle = skinColors[variant];
  ctx.fillRect(0, 0, 256, 256);

  // Soft cheek blush for lively expression
  if (variant === 'hero' || variant === 'npc') {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.beginPath();
    ctx.ellipse(54, 146, 18, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(202, 146, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive oval eyes with high-res catchlights
  const drawEye = (cx: number, cy: number, irisHex: string) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = irisHex;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 8, 6, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy + 6, 2.8, 0, Math.PI * 2);
    ctx.fill();
  };

  if (variant === 'admiral') {
    drawEye(84, 112, '#38bdf8');
    drawEye(172, 112, '#38bdf8');
  } else {
    drawEye(84, 112, variant === 'bandit' ? '#dc2626' : '#1e293b');
    drawEye(172, 112, variant === 'bandit' ? '#dc2626' : '#1e293b');
  }

  if (variant === 'bandit' || variant === 'admiral') {
    ctx.strokeStyle = variant === 'admiral' ? '#1e3a8a' : '#1e293b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(54, 78);
    ctx.lineTo(104, 92);
    ctx.moveTo(202, 78);
    ctx.lineTo(152, 92);
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(92, 174);
    ctx.quadraticCurveTo(132, 188, 166, 162);
    ctx.stroke();

    if (variant === 'admiral') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.36)';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.fillRect(52, 86, 62, 46);
      ctx.strokeRect(52, 86, 62, 46);
      ctx.fillRect(142, 86, 62, 46);
      ctx.strokeRect(142, 86, 62, 46);
      ctx.fillRect(114, 102, 28, 6);
    }
  } else if (variant === 'monkey') {
    ctx.fillStyle = '#e7b589';
    ctx.beginPath();
    ctx.ellipse(128, 172, 72, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f230e';
    ctx.beginPath();
    ctx.arc(108, 154, 7, 0, Math.PI * 2);
    ctx.arc(148, 154, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f230e';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 172, 34, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(62, 82);
    ctx.quadraticCurveTo(84, 72, 106, 82);
    ctx.moveTo(150, 82);
    ctx.quadraticCurveTo(172, 72, 194, 82);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(128, 162, 34, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 162, 28, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.fill();

    if (variant === 'hero') {
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(64, 144);
      ctx.quadraticCurveTo(84, 154, 102, 146);
      ctx.moveTo(74, 142);
      ctx.lineTo(72, 154);
      ctx.moveTo(90, 144);
      ctx.lineTo(92, 155);
      ctx.stroke();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#062038');
  grad.addColorStop(0.5, '#0a3656');
  grad.addColorStop(1, '#0d4870');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp deep-ocean caustic network
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 24; i++) {
    const x = ((i * 53) % 232) + 12;
    const y = ((i * 97) % 232) + 12;
    ctx.beginPath();
    ctx.arc(x, y, 14 + (i % 4) * 7, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 48, 48);
}

/**
 * Radial repeating seafoam ring texture for animated coastal whitecaps.
 */
export function createShoreFoamTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 48; i++) {
    const x = (i * 41) % 256;
    const y = 70 + Math.sin(i * 1.7) * 45 + (i % 3) * 18;
    const rx = 18 + (i % 4) * 9;
    const ry = 8 + (i % 3) * 4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(224,242,254,0.72)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * 1024x1024 Ancient marble tile & carved gold rune texture for Temple of Time arena and island plazas.
 */
export function createTempleMarbleTexture(maxAnisotropy: number, repeat = 6): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024);
  ctx.save();
  ctx.scale(2, 2);
  ctx.fillStyle = '#c9cdd8';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(71,85,105,0.18)';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    let x = (i * 47) % 512;
    let y = (i * 89) % 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += Math.sin(i + s * 1.3) * 45;
      y += 28 + (s % 2) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tile = 128;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * tile;
      const y = row * tile;
      const shade = (row + col) % 2 === 0 ? 'rgba(241,245,249,0.22)' : 'rgba(100,116,139,0.16)';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + tile - 8);
      ctx.lineTo(x + 6, y + 6);
      ctx.lineTo(x + tile - 8, y + 6);
      ctx.stroke();

      if ((row + col) % 2 === 0) {
        ctx.strokeStyle = 'rgba(217, 155, 38, 0.58)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 18, y + 18, tile - 36, tile - 36);
        ctx.beginPath();
        ctx.arc(x + tile * 0.5, y + tile * 0.5, 18, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(217, 155, 38, 0.48)';
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 3.2, 0, Math.PI * 2);
        ctx.arc(x + tile - 16, y + tile - 16, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  return finalizeColorTexture(canvas, maxAnisotropy, repeat, repeat);
}

/**
 * 1024x1024 Emissive rune groove map paired with createTempleMarbleTexture for subtle warm golden seam glow.
 */
export function createTempleRuneEmissiveTexture(maxAnisotropy: number, repeat = 6): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024);
  ctx.save();
  ctx.scale(2, 2);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 512, 512);

  const tile = 128;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.4;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * tile;
      const y = row * tile;
      if ((row + col) % 2 === 0) {
        ctx.strokeRect(x + 18, y + 18, tile - 36, tile - 36);
        ctx.beginPath();
        ctx.arc(x + tile * 0.5, y + tile * 0.5, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Fluted classical temple column texture with vertical grooves and gold collar trim.
 */
export function createFlutedColumnTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#d4d8e2';
  ctx.fillRect(0, 0, 256, 256);

  const flutes = 16;
  const fw = 256 / flutes;
  for (let i = 0; i < flutes; i++) {
    const x = i * fw;
    const grad = ctx.createLinearGradient(x, 0, x + fw, 0);
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(0.28, '#e2e8f0');
    grad.addColorStop(0.55, '#cbd5e1');
    grad.addColorStop(1, '#64748b');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, fw, 256);
  }

  // Horizontal masonry bands + gold rune bands
  for (const y of [48, 128, 208]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.fillRect(0, y - 2, 256, 4);
  }
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 20, 256, 8);
  ctx.fillRect(0, 228, 256, 8);

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * 1024x1024 Soft cloth fold shading texture so Gear 5 / Gear 6 white-lavender fabric retains sharp depth & wrinkles.
 */
export function createClothFoldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024);
  ctx.save();
  ctx.scale(4, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 18; i++) {
    const x = (i * 29) % 256;
    const y = (i * 43) % 256;
    const grad = ctx.createLinearGradient(x, y, x + 36, y + 64);
    grad.addColorStop(0, 'rgba(139, 92, 246, 0.0)');
    grad.addColorStop(0.5, 'rgba(139, 92, 246, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 10, y - 10, 56, 84);
  }

  ctx.strokeStyle = 'rgba(100, 116, 139, 0.09)';
  ctx.lineWidth = 1;
  for (let p = 0; p < 256; p += 16) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  ctx.restore();

  return finalizeColorTexture(canvas, maxAnisotropy, 2, 2);
}

/**
 * 1024x1024 Neon-Cyan & Error-Red 0101 Binary Matrix texture for Gear 404 (Sans 404 mask & Error Panels).
 */
export function createBinaryErrorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024);
  ctx.fillStyle = '#050508';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle pixel grid
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
  ctx.lineWidth = 2;
  for (let p = 0; p < 1024; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 18; row++) {
    for (let col = 0; col < 16; col++) {
      const bit = (row * 7 + col * 13) % 3 === 0 ? '4' : (row + col) % 2 === 0 ? '0' : '1';
      const isRed = (row * 3 + col * 5) % 7 === 0;
      ctx.fillStyle = isRed ? '#ff003c' : '#00f0ff';
      ctx.globalAlpha = 0.45 + ((row + col) % 4) * 0.15;
      ctx.fillText(bit, col * 64 + 32, row * 56 + 28);
    }
  }
  ctx.globalAlpha = 1;

  // Center glitch bar
  ctx.fillStyle = 'rgba(255, 0, 60, 0.25)';
  ctx.fillRect(0, 440, 1024, 48);
  ctx.fillStyle = 'rgba(0, 240, 255, 0.85)';
  ctx.font = '900 120px monospace';
  ctx.fillText('ERR 404', 512, 512);

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * 1024x1024 Glowing Abyssal Rune shell texture for Sailor Piece Kraken Boss.
 */
export function createKrakenRuneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024);
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#120824');
  grad.addColorStop(0.5, '#1b0d38');
  grad.addColorStop(1, '#090414');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Armored shell scales + neon pink (#FF2E93) / cyan (#00F5D4) glowing runes
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 12; c++) {
      const x = c * 85 + (r % 2) * 42;
      const y = r * 85;
      ctx.strokeStyle = (r + c) % 2 === 0 ? 'rgba(255, 46, 147, 0.65)' : 'rgba(0, 245, 212, 0.6)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y + 18);
      ctx.lineTo(x + 38, y + 52);
      ctx.lineTo(x + 76, y + 18);
      ctx.stroke();

      if ((r * 5 + c * 3) % 4 === 0) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ff2e93' : '#00f5d4';
        ctx.beginPath();
        ctx.arc(x + 38, y + 26, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 2, 2);
}

/**
 * Soft radial contact shadow decal texture placed under characters.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(4, 7, 17, 0.65)');
  grad.addColorStop(0.55, 'rgba(4, 7, 17, 0.28)');
  grad.addColorStop(1, 'rgba(4, 7, 17, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Soft glowing particle sprite texture for ambient floating motes.
 */
export function createSoftMoteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(254, 240, 138, 0.72)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

