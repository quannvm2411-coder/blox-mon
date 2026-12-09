import * as THREE from 'three';

export interface BeastTextureSet {
  leopardFurMap: THREE.CanvasTexture;
  leopardFurEmissive: THREE.CanvasTexture;
  leopardRoarSprite: THREE.CanvasTexture;
  leopardClawSlashTex: THREE.CanvasTexture;
  leopardTornadoSwirlTex: THREE.CanvasTexture;
  lavaCracksTex: THREE.CanvasTexture;
  orangeLightningTex: THREE.CanvasTexture;
  kitsuneFurMap: THREE.CanvasTexture;
  kitsuneFurEmissive: THREE.CanvasTexture;
  kitsuneTailRibbonTex: THREE.CanvasTexture;
  kitsuneFoxHeadSprite: THREE.CanvasTexture;
  kitsuneFlameSlashTex: THREE.CanvasTexture;
  kitsuneArcaneSealTex: THREE.CanvasTexture;
  kitsuneWaveVortexTex: THREE.CanvasTexture;
  cyanWaterRippleTex: THREE.CanvasTexture;
  cyanLightningTex: THREE.CanvasTexture;
}

let cachedSet: BeastTextureSet | null = null;

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function toSrgbTex(
  canvas: HTMLCanvasElement,
  anisotropy = 8,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Leopard Coat & Emissive Neon-Red-Rimmed Rosette Spots
 */
function buildLeopardFurPair(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 512;
  const [cColor, ctxC] = createCanvas(size, size);
  const [cEmissive, ctxE] = createCanvas(size, size);

  // Rich golden-orange coat gradient
  const grad = ctxC.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#fbbf24');
  grad.addColorStop(0.5, '#f97316');
  grad.addColorStop(1, '#ea580c');
  ctxC.fillStyle = grad;
  ctxC.fillRect(0, 0, size, size);

  // Dark base for emissive map so only neon red rims & warm fur streaks glow
  ctxE.fillStyle = '#090200';
  ctxE.fillRect(0, 0, size, size);

  // Fine fur brush strokes using Bezier curves
  for (let i = 0; i < 420; i++) {
    const x = ((i * 97) % size);
    const y = ((i * 173) % size);
    const len = 14 + (i % 12);
    ctxC.strokeStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.28)' : 'rgba(154, 52, 18, 0.25)';
    ctxC.lineWidth = 2;
    ctxC.beginPath();
    ctxC.moveTo(x, y);
    ctxC.quadraticCurveTo(x + 4, y + len * 0.5, x + ((i % 3) - 1) * 3, y + len);
    ctxC.stroke();
  }

  // Organic Leopard rosette spots: black core + neon crimson-red shadowBlur outline
  const spots: Array<[number, number, number]> = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const jitterX = Math.sin(row * 3.1 + col * 1.7) * 20;
      const jitterY = Math.cos(row * 2.3 + col * 4.1) * 20;
      spots.push([
        (col + 0.5) * (size / 6) + jitterX,
        (row + 0.5) * (size / 6) + jitterY,
        14 + ((row + col) % 3) * 5,
      ]);
    }
  }

  for (const [sx, sy, sr] of spots) {
    // Draw Bezier irregular rosette on both color and emissive canvases
    const drawRosettePath = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      const lobes = 7;
      for (let k = 0; k <= lobes; k++) {
        const a0 = (k / lobes) * Math.PI * 2;
        const a1 = ((k + 0.5) / lobes) * Math.PI * 2;
        const a2 = ((k + 1) / lobes) * Math.PI * 2;
        const r0 = sr * (0.85 + 0.22 * Math.sin(k * 2.1 + sx));
        const rCtrl = sr * (1.18 + 0.16 * Math.cos(k * 1.7 + sy));
        const r2 = sr * (0.85 + 0.22 * Math.sin((k + 1) * 2.1 + sx));
        if (k === 0) ctx.moveTo(sx + Math.cos(a0) * r0, sy + Math.sin(a0) * r0);
        ctx.quadraticCurveTo(
          sx + Math.cos(a1) * rCtrl,
          sy + Math.sin(a1) * rCtrl,
          sx + Math.cos(a2) * r2,
          sy + Math.sin(a2) * r2,
        );
      }
      ctx.closePath();
    };

    // Color canvas: neon red rim + black spot interior
    ctxC.save();
    drawRosettePath(ctxC);
    ctxC.shadowColor = '#ff2a00';
    ctxC.shadowBlur = 14;
    ctxC.strokeStyle = '#ff3b1d';
    ctxC.lineWidth = 4.5;
    ctxC.stroke();
    ctxC.shadowBlur = 0;
    ctxC.fillStyle = '#140c08';
    ctxC.fill();
    ctxC.restore();

    // Emissive canvas: bright neon red-orange halo rim
    ctxE.save();
    drawRosettePath(ctxE);
    ctxE.shadowColor = '#ff2200';
    ctxE.shadowBlur = 18;
    ctxE.strokeStyle = '#ff4500';
    ctxE.lineWidth = 5.5;
    ctxE.stroke();
    ctxE.fillStyle = '#000000';
    ctxE.fill();
    ctxE.restore();
  }

  return {
    map: toSrgbTex(cColor, anisotropy, true),
    emissive: toSrgbTex(cEmissive, anisotropy, true),
  };
}

/**
 * 2. Roaring Leopard Head Sprite for [Z] Finger Revolver
 */
function buildLeopardRoarSprite(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  // Outer fiery glow aura
  const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 122);
  aura.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  aura.addColorStop(0.32, 'rgba(250, 204, 21, 0.85)');
  aura.addColorStop(0.68, 'rgba(249, 115, 22, 0.55)');
  aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.shadowColor = '#ff5500';
  ctx.shadowBlur = 20;

  // Roaring Leopard silhouette with pointed ears & spiky cheek mane
  const headGrad = ctx.createLinearGradient(cx, 38, cx, 212);
  headGrad.addColorStop(0, '#fef08a');
  headGrad.addColorStop(0.45, '#f97316');
  headGrad.addColorStop(1, '#dc2626');
  ctx.fillStyle = headGrad;

  ctx.beginPath();
  ctx.moveTo(cx, 54);
  // Right ear
  ctx.lineTo(cx + 38, 28);
  ctx.quadraticCurveTo(cx + 62, 52, cx + 58, 92);
  // Right mane spikes
  ctx.lineTo(cx + 86, 108);
  ctx.lineTo(cx + 68, 134);
  ctx.lineTo(cx + 76, 166);
  // Lower jaw
  ctx.quadraticCurveTo(cx + 34, 216, cx, 214);
  ctx.quadraticCurveTo(cx - 34, 216, cx - 76, 166);
  // Left mane spikes
  ctx.lineTo(cx - 68, 134);
  ctx.lineTo(cx - 86, 108);
  // Left ear
  ctx.lineTo(cx - 58, 92);
  ctx.quadraticCurveTo(cx - 62, 52, cx - 38, 28);
  ctx.closePath();
  ctx.fill();

  // Dark neon-red spots on forehead & cheeks
  ctx.fillStyle = '#1c0a04';
  ctx.strokeStyle = '#ff3b1d';
  ctx.lineWidth = 2.5;
  for (const [ox, oy, r] of [
    [0, 74, 8],
    [-22, 84, 6],
    [22, 84, 6],
    [-46, 132, 7],
    [46, 132, 7],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Roaring open mouth & sharp white fangs
  ctx.fillStyle = '#2b0404';
  ctx.beginPath();
  ctx.moveTo(cx - 34, 152);
  ctx.quadraticCurveTo(cx, 134, cx + 34, 152);
  ctx.quadraticCurveTo(cx + 28, 198, cx, 198);
  ctx.quadraticCurveTo(cx - 28, 198, cx - 34, 152);
  ctx.closePath();
  ctx.fill();

  // Inner roaring energy core in mouth
  const mouthCore = ctx.createRadialGradient(cx, 168, 2, cx, 168, 24);
  mouthCore.addColorStop(0, '#ffffff');
  mouthCore.addColorStop(0.5, '#fef08a');
  mouthCore.addColorStop(1, 'rgba(249,115,22,0)');
  ctx.fillStyle = mouthCore;
  ctx.beginPath();
  ctx.arc(cx, 168, 24, 0, Math.PI * 2);
  ctx.fill();

  // Sharp white fangs
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  for (const side of [-1, 1]) {
    // Upper fang
    ctx.beginPath();
    ctx.moveTo(cx + side * 22, 146);
    ctx.lineTo(cx + side * 14, 170);
    ctx.lineTo(cx + side * 8, 147);
    ctx.closePath();
    ctx.fill();
    // Lower fang
    ctx.beginPath();
    ctx.moveTo(cx + side * 19, 190);
    ctx.lineTo(cx + side * 13, 172);
    ctx.lineTo(cx + side * 7, 192);
    ctx.closePath();
    ctx.fill();
  }

  // Fierce glowing golden-white eyes
  ctx.shadowColor = '#fef08a';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * 14, 114);
    ctx.quadraticCurveTo(cx + side * 32, 102, cx + side * 44, 106);
    ctx.quadraticCurveTo(cx + side * 32, 122, cx + side * 14, 114);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 3. Layered Bezier 3-Claw Crescent Slash Texture (reused for Leopard Orange & Kitsune Cyan)
 */
function buildClawCrescentTexture(
  anisotropy: number,
  outerGlowHex: string,
  midGradA: string,
  midGradB: string,
  coreHex: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);

  const drawClaw = (yOffset: number, thickness: number, spanScale: number) => {
    const startX = 256 - 210 * spanScale;
    const endX = 256 + 210 * spanScale;
    const midY = 128 + yOffset;
    const arch = 76;

    const pathTrace = () => {
      ctx.beginPath();
      ctx.moveTo(startX, midY + 46);
      ctx.bezierCurveTo(
        startX + 90 * spanScale,
        midY - arch,
        endX - 90 * spanScale,
        midY - arch,
        endX,
        midY + 46,
      );
      ctx.bezierCurveTo(
        endX - 95 * spanScale,
        midY - arch + thickness,
        startX + 95 * spanScale,
        midY - arch + thickness,
        startX,
        midY + 46,
      );
      ctx.closePath();
    };

    // Layer 1: Wide soft outer aura with shadowBlur
    ctx.save();
    pathTrace();
    ctx.shadowColor = outerGlowHex;
    ctx.shadowBlur = 30;
    const g = ctx.createLinearGradient(startX, midY, endX, midY);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.25, midGradA);
    g.addColorStop(0.5, midGradB);
    g.addColorStop(0.75, midGradA);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    // Layer 2: Razor-sharp blinding white inner core
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(startX + 24, midY + 34);
    ctx.bezierCurveTo(
      startX + 100 * spanScale,
      midY - arch + thickness * 0.25,
      endX - 100 * spanScale,
      midY - arch + thickness * 0.25,
      endX - 24,
      midY + 34,
    );
    ctx.bezierCurveTo(
      endX - 102 * spanScale,
      midY - arch + thickness * 0.62,
      startX + 102 * spanScale,
      midY - arch + thickness * 0.62,
      startX + 24,
      midY + 34,
    );
    ctx.closePath();
    ctx.shadowColor = coreHex;
    ctx.shadowBlur = 12;
    ctx.fillStyle = coreHex;
    ctx.fill();
    ctx.restore();
  };

  drawClaw(-42, 24, 0.88);
  drawClaw(0, 32, 1.0);
  drawClaw(42, 24, 0.88);

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 4. Leopard Spiraling Tornado Cone Swirl Texture
 */
function buildTornadoSwirlTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  for (let i = 0; i < 18; i++) {
    const y = (i / 18) * 512;
    const grad = ctx.createLinearGradient(0, y, 512, y + 36);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    grad.addColorStop(0.25, 'rgba(249, 115, 22, 0.88)');
    grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.95)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(1, 'rgba(249, 115, 22, 0)');

    ctx.save();
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = grad;
    ctx.lineWidth = 10 + (i % 3) * 5;
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.bezierCurveTo(160, y - 48, 340, y + 48, 532, y - 14);
    ctx.stroke();
    ctx.restore();
  }

  return toSrgbTex(canvas, anisotropy, true);
}

/**
 * 5. Lava Ground Cracks Texture for Leopard [C] Final Slam
 */
function buildLavaCracksTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Outer volcanic crater heat glow
  const heat = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
  heat.addColorStop(0, 'rgba(255, 255, 200, 0.95)');
  heat.addColorStop(0.22, 'rgba(249, 115, 22, 0.72)');
  heat.addColorStop(0.58, 'rgba(220, 38, 38, 0.35)');
  heat.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = heat;
  ctx.fillRect(0, 0, 512, 512);

  // Radiating jagged Bezier lava fissures (outer red-orange glow + inner yellow-white magma core)
  const branches = 11;
  for (let b = 0; b < branches; b++) {
    const baseAng = (b / branches) * Math.PI * 2 + 0.17;
    const pts: Array<[number, number]> = [[cx, cy]];
    let r = 18;
    let ang = baseAng;
    for (let seg = 0; seg < 5; seg++) {
      r += 34 + ((b * 13 + seg * 7) % 18);
      ang += Math.sin(b * 2.7 + seg * 1.9) * 0.28;
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }

    const traceBranch = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const mx = (prev[0] + curr[0]) * 0.5 + Math.sin(i * 3 + b) * 8;
        const my = (prev[1] + curr[1]) * 0.5 + Math.cos(i * 2 + b) * 8;
        ctx.quadraticCurveTo(mx, my, curr[0], curr[1]);
      }
    };

    // Layer 1: Wide glowing crimson-orange aura
    ctx.save();
    traceBranch();
    ctx.shadowColor = '#ff2200';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // Layer 2: Blinding white-yellow magma core
    ctx.save();
    traceBranch();
    ctx.shadowColor = '#fef08a';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 6. Sharp Diagonal Lightning Streak Texture (Leopard Orange & Kitsune Cyan)
 */
function buildLightningStreakTexture(
  anisotropy: number,
  glowColor: string,
  coreColor: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 128);

  const traceBolt = () => {
    ctx.beginPath();
    ctx.moveTo(14, 64);
    const knots = [
      [84, 34],
      [154, 88],
      [230, 26],
      [308, 96],
      [388, 36],
      [498, 64],
    ];
    for (let i = 0; i < knots.length; i++) {
      const [kx, ky] = knots[i];
      const prev = i === 0 ? [14, 64] : knots[i - 1];
      ctx.quadraticCurveTo((prev[0] + kx) * 0.5, ky, kx, ky);
    }
  };

  // Outer wide glow
  ctx.save();
  traceBolt();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 26;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // Inner blinding white core
  ctx.save();
  traceBolt();
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 7. Kitsune Cyan-to-Purple Luminous Fur Texture
 */
function buildKitsuneFurPair(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 256;
  const [cColor, ctxC] = createCanvas(size, size);
  const [cEmissive, ctxE] = createCanvas(size, size);

  const furGrad = ctxC.createLinearGradient(0, 0, 0, size);
  furGrad.addColorStop(0, '#f0f9ff');
  furGrad.addColorStop(0.45, '#67e8f9');
  furGrad.addColorStop(0.8, '#00f2ff');
  furGrad.addColorStop(1, '#a855f7');
  ctxC.fillStyle = furGrad;
  ctxC.fillRect(0, 0, size, size);

  const emGrad = ctxE.createLinearGradient(0, 0, 0, size);
  emGrad.addColorStop(0, '#0c4a6e');
  emGrad.addColorStop(0.55, '#00f2ff');
  emGrad.addColorStop(1, '#a855f7');
  ctxE.fillStyle = emGrad;
  ctxE.fillRect(0, 0, size, size);

  // Flowing luminous fur wisps
  for (let i = 0; i < 160; i++) {
    const x = (i * 53) % size;
    const y = (i * 89) % size;
    ctxC.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.5)' : 'rgba(168,85,247,0.35)';
    ctxC.lineWidth = 2;
    ctxC.beginPath();
    ctxC.moveTo(x, y);
    ctxC.quadraticCurveTo(x + 6, y + 14, x - 2, y + 26);
    ctxC.stroke();
  }

  return {
    map: toSrgbTex(cColor, anisotropy, true),
    emissive: toSrgbTex(cEmissive, anisotropy, true),
  };
}

/**
 * 8. Kitsune Silk Flame Tail Ribbon Texture (Deep Blue Root -> Cyan Body -> Violet Aura -> White-Cyan Tip)
 */
function buildKitsuneTailRibbonTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 160);

  // Flowing undulating silk flame shape along X (0 = root, 512 = tip)
  const traceRibbon = () => {
    ctx.beginPath();
    ctx.moveTo(0, 80);
    ctx.bezierCurveTo(110, 12, 240, 14, 375, 42);
    ctx.bezierCurveTo(445, 56, 488, 68, 512, 80);
    ctx.bezierCurveTo(488, 92, 445, 104, 375, 118);
    ctx.bezierCurveTo(240, 146, 110, 148, 0, 80);
    ctx.closePath();
  };

  // Layer 1: Outer glowing aura (Blue root -> Cyan body -> Purple mist -> White-cyan flame tip)
  ctx.save();
  traceRibbon();
  ctx.shadowColor = '#00f2ff';
  ctx.shadowBlur = 24;
  const grad = ctx.createLinearGradient(0, 80, 512, 80);
  grad.addColorStop(0, '#1d4ed8');
  grad.addColorStop(0.28, '#0284c7');
  grad.addColorStop(0.55, '#00f2ff');
  grad.addColorStop(0.78, '#c084fc');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Layer 2: Inner luminous silk spine
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(16, 80);
  ctx.bezierCurveTo(130, 48, 280, 44, 498, 80);
  ctx.bezierCurveTo(280, 116, 130, 112, 16, 80);
  ctx.closePath();
  const coreGrad = ctx.createLinearGradient(16, 80, 500, 80);
  coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  coreGrad.addColorStop(0.5, 'rgba(165, 243, 252, 0.85)');
  coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
  ctx.shadowColor = '#e0f2fe';
  ctx.shadowBlur = 12;
  ctx.fillStyle = coreGrad;
  ctx.fill();
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 9. Sharp Glowing Kitsune Fox Head Sprite for [Z] Accursed Enchantment
 */
function buildKitsuneFoxHeadSprite(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  // Mystical cyan-purple spirit halo
  const halo = ctx.createRadialGradient(cx, cy, 14, cx, cy, 122);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  halo.addColorStop(0.32, 'rgba(0, 242, 255, 0.82)');
  halo.addColorStop(0.7, 'rgba(168, 85, 247, 0.48)');
  halo.addColorStop(1, 'rgba(29, 78, 216, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.shadowColor = '#00f2ff';
  ctx.shadowBlur = 20;

  // Sleek pointed Fox skull & long ears
  const furGrad = ctx.createLinearGradient(cx, 24, cx, 224);
  furGrad.addColorStop(0, '#a855f7');
  furGrad.addColorStop(0.35, '#00f2ff');
  furGrad.addColorStop(0.75, '#e0f2fe');
  furGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = furGrad;

  ctx.beginPath();
  ctx.moveTo(cx, 66);
  // Long right ear
  ctx.lineTo(cx + 46, 18);
  ctx.quadraticCurveTo(cx + 58, 66, cx + 52, 98);
  // Sharp right cheekbone
  ctx.lineTo(cx + 76, 124);
  ctx.quadraticCurveTo(cx + 36, 174, cx, 222);
  // Sharp left cheekbone & snout
  ctx.quadraticCurveTo(cx - 36, 174, cx - 76, 124);
  // Long left ear
  ctx.lineTo(cx - 52, 98);
  ctx.quadraticCurveTo(cx - 58, 66, cx - 46, 18);
  ctx.closePath();
  ctx.fill();

  // Mystic violet-blue cheek markings
  ctx.strokeStyle = '#6d28d9';
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * 22, 134);
    ctx.quadraticCurveTo(cx + side * 42, 142, cx + side * 56, 128);
    ctx.stroke();
  }

  // Glowing forehead foxfire crest
  ctx.fillStyle = '#a855f7';
  ctx.beginPath();
  ctx.moveTo(cx, 72);
  ctx.quadraticCurveTo(cx + 12, 92, cx, 110);
  ctx.quadraticCurveTo(cx - 12, 92, cx, 72);
  ctx.fill();

  // Piercing blazing cyan-white fox eyes
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * 12, 126);
    ctx.quadraticCurveTo(cx + side * 30, 112, cx + side * 46, 112);
    ctx.quadraticCurveTo(cx + side * 32, 132, cx + side * 12, 126);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 10. Rotating Arcane Kitsune Seal / Rune Circle Texture for [Z] Ground Zone
 */
function buildKitsuneArcaneSealTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Base cyan-purple spirit glow
  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 245);
  glow.addColorStop(0, 'rgba(0, 242, 255, 0.45)');
  glow.addColorStop(0.55, 'rgba(168, 85, 247, 0.25)');
  glow.addColorStop(1, 'rgba(29, 78, 216, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  ctx.shadowColor = '#00f2ff';
  ctx.shadowBlur = 20;

  // Outer dual arcane rings
  ctx.strokeStyle = '#00f2ff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 218, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.stroke();

  // 9 Curved Bezier Fox Tail petals around the magic seal
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -142);
    ctx.bezierCurveTo(22, -172, 18, -206, 0, -214);
    ctx.bezierCurveTo(-18, -206, -22, -172, 0, -142);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 242, 255, 0.72)' : 'rgba(192, 132, 252, 0.72)';
    ctx.fill();
    ctx.restore();
  }

  // Inner 9-pointed Kitsune star seal
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let i = 0; i <= 9; i++) {
    const idx = (i * 4) % 9;
    const a = (idx / 9) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * 140;
    const py = cy + Math.sin(a) * 140;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Center luminous orb
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 11. Kitsune Swirling Crescent Flame Wave Pattern Texture for [X]
 */
function buildKitsuneWaveVortexTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(29, 78, 216, 0)');
  grad.addColorStop(0.2, 'rgba(0, 242, 255, 0.85)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
  grad.addColorStop(0.8, 'rgba(168, 85, 247, 0.88)');
  grad.addColorStop(1, 'rgba(29, 78, 216, 0)');

  ctx.save();
  ctx.shadowColor = '#00f2ff';
  ctx.shadowBlur = 26;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(20, 210);
  ctx.bezierCurveTo(120, 24, 392, 24, 492, 210);
  ctx.bezierCurveTo(380, 128, 132, 128, 20, 210);
  ctx.closePath();
  ctx.fill();

  // Internal swirling vortex tendrils inside the crescent
  for (let i = 0; i < 6; i++) {
    const x0 = 90 + i * 64;
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#c084fc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x0, 140);
    ctx.bezierCurveTo(x0 + 18, 85, x0 + 42, 92, x0 + 52, 126);
    ctx.stroke();
  }
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

/**
 * 12. Cyan Fire Water Ripple Texture for Kitsune Water Running
 */
function buildCyanWaterRippleTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  ctx.save();
  ctx.shadowColor = '#00f2ff';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#00f2ff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  return toSrgbTex(canvas, anisotropy);
}

export function getBeastTextures(maxAnisotropy = 8): BeastTextureSet {
  if (cachedSet) return cachedSet;

  const leopardFur = buildLeopardFurPair(maxAnisotropy);
  const kitsuneFur = buildKitsuneFurPair(maxAnisotropy);

  cachedSet = {
    leopardFurMap: leopardFur.map,
    leopardFurEmissive: leopardFur.emissive,
    leopardRoarSprite: buildLeopardRoarSprite(maxAnisotropy),
    leopardClawSlashTex: buildClawCrescentTexture(
      maxAnisotropy,
      '#ff3b00',
      'rgba(239, 68, 68, 0.92)',
      'rgba(249, 115, 22, 0.98)',
      '#ffffff',
    ),
    leopardTornadoSwirlTex: buildTornadoSwirlTexture(maxAnisotropy),
    lavaCracksTex: buildLavaCracksTexture(maxAnisotropy),
    orangeLightningTex: buildLightningStreakTexture(maxAnisotropy, '#f97316', '#fef08a'),
    kitsuneFurMap: kitsuneFur.map,
    kitsuneFurEmissive: kitsuneFur.emissive,
    kitsuneTailRibbonTex: buildKitsuneTailRibbonTexture(maxAnisotropy),
    kitsuneFoxHeadSprite: buildKitsuneFoxHeadSprite(maxAnisotropy),
    kitsuneFlameSlashTex: buildClawCrescentTexture(
      maxAnisotropy,
      '#00f2ff',
      'rgba(168, 85, 247, 0.88)',
      'rgba(0, 242, 255, 0.98)',
      '#ffffff',
    ),
    kitsuneArcaneSealTex: buildKitsuneArcaneSealTexture(maxAnisotropy),
    kitsuneWaveVortexTex: buildKitsuneWaveVortexTexture(maxAnisotropy),
    cyanWaterRippleTex: buildCyanWaterRippleTexture(maxAnisotropy),
    cyanLightningTex: buildLightningStreakTexture(maxAnisotropy, '#00f2ff', '#ffffff'),
  };

  return cachedSet;
}
