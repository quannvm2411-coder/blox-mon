import * as THREE from 'three';
import { GomuGear } from '../types/game';
import { applyCinematicFresnel } from './cinematicShader';
import { createBinaryErrorTexture } from './textures';

export interface NikaTextures {
  boundmanHakiTex: THREE.CanvasTexture;
  seismicCrackTex: THREE.CanvasTexture;
  lavaCrackTex: THREE.CanvasTexture;
  moonTex: THREE.CanvasTexture;
  binaryErrorTex: THREE.CanvasTexture;
}

export interface SpringNodeState {
  offset: THREE.Vector3;
  vel: THREE.Vector3;
}

export interface NikaRig {
  textures: NikaTextures;
  vestMat: THREE.MeshStandardMaterial;
  vestTrimMat: THREE.MeshStandardMaterial;
  shortsMat: THREE.MeshStandardMaterial;
  sashMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  baseHairMat: THREE.MeshStandardMaterial;
  g4HakiMat: THREE.MeshStandardMaterial;
  g5WhiteMat: THREE.MeshStandardMaterial;
  busoMat: THREE.MeshStandardMaterial;
  strawHatBack: THREE.Group;
  baseHairGroup: THREE.Group;
  g5HairGroup: THREE.Group;
  g5HairTufts: THREE.Mesh[];
  g5Eyes: THREE.Group;
  g6BlackEyes: THREE.Group;
  g6MistMouth: THREE.Mesh;
  g5LaughMouth: THREE.Group;
  g6ChestOverlay: THREE.Group;
  g404FaceGroup: THREE.Group;
  g404ChestScar: THREE.Group;
  g404OrbitGroup: THREE.Group;
  g404OrbitNodes: THREE.Mesh[];
  g5LongSleeves: THREE.Mesh[];
  g5ShortsCuffs: THREE.Group[];
  hagoromoScarf: THREE.Group;
  hagoromoPuffs: THREE.Mesh[];
  conquerorAuraGroup: THREE.Group;
  conquerorGroundRing: THREE.Mesh;
  conquerorVortexRings: THREE.Mesh[];
  g4Torso: THREE.Group;
  g4OrganArms: THREE.Group[];
  g3LeftFist: THREE.Group;
  g3RightFist: THREE.Group;
  g3Foot: THREE.Group;
  kingKongFist: THREE.Group;
  kingKongVortexRings: THREE.Mesh[];
  redHawkArmAura: THREE.Group;
  stretchLeftArm: THREE.Group;
  stretchRightArm: THREE.Group;
  stretchLeg: THREE.Group;
  culverinGroup: THREE.Group;
  culverinSegments: THREE.Mesh[];
  culverinGlowSegments: THREE.Mesh[];
  culverinFist: THREE.Group;
  kaminariBoltGroup: THREE.Group;
  bajrangFistGroup: THREE.Group;
  bajrangHaloRing: THREE.Mesh;
  nikaMoon: THREE.Group;
}

function createBoundmanHakiTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#07030b';
  ctx.fillRect(0, 0, 256, 256);

  // Crimson-black Gear 4 Haki flame bands
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ef4444');
  grad.addColorStop(0.45, '#991b1b');
  grad.addColorStop(0.7, '#18061c');
  grad.addColorStop(1, '#07030b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 176);

  ctx.fillStyle = '#f43f5e';
  for (let i = 0; i < 8; i++) {
    const x = i * 32;
    ctx.beginPath();
    ctx.moveTo(x, 140);
    ctx.quadraticCurveTo(x + 16, 215, x + 32, 140);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#0e0512';
  for (let i = 0; i < 8; i++) {
    const x = i * 32 + 6;
    ctx.beginPath();
    ctx.moveTo(x, 125);
    ctx.quadraticCurveTo(x + 10, 190, x + 20, 125);
    ctx.lineTo(x + 20, 0);
    ctx.lineTo(x, 0);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  return tex;
}

function createSeismicCrackTexture(
  maxAnisotropy: number,
  fissureColorA: string,
  fissureColorB: string,
  coreColor: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Scorched/cratered dark base
  const rad = ctx.createRadialGradient(cx, cy, 16, cx, cy, 242);
  rad.addColorStop(0, coreColor);
  rad.addColorStop(0.4, 'rgba(18, 8, 16, 0.85)');
  rad.addColorStop(0.82, 'rgba(12, 10, 18, 0.35)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, 245, 0, Math.PI * 2);
  ctx.fill();

  // Radial jagged cracks + glowing magma/haki inner fissures
  for (let b = 0; b < 16; b++) {
    const baseAngle = (b / 16) * Math.PI * 2 + (b % 2) * 0.12;
    ctx.strokeStyle = '#07050c';
    ctx.lineWidth = 8 + (b % 3) * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 1; s <= 6; s++) {
      const dist = s * 37;
      const jitter = Math.sin(b * 3.1 + s * 2.3) * 0.21;
      ctx.lineTo(
        cx + Math.cos(baseAngle + jitter) * dist,
        cy + Math.sin(baseAngle + jitter) * dist,
      );
    }
    ctx.stroke();

    ctx.strokeStyle = b % 2 === 0 ? fissureColorA : fissureColorB;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  return tex;
}

function createMoonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(116, 108, 12, 128, 128, 124);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#f8faff');
  grad.addColorStop(0.88, '#e2e8f0');
  grad.addColorStop(1, '#d6bcfa');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const craters = [
    [82, 92, 26],
    [164, 78, 18],
    [146, 162, 30],
    [76, 168, 14],
    [192, 134, 16],
  ];
  for (const [x, y, r] of craters) {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  return tex;
}

function makeGiantHakiFist(
  mat: THREE.Material,
  knuckleMat: THREE.Material,
  rimColor?: number,
): THREE.Group {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), mat);
  palm.scale.set(1.06, 0.96, 1.12);
  g.add(palm);

  for (let k = -1.5; k <= 1.5; k += 1) {
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), knuckleMat);
    knuckle.position.set(k * 0.25, -0.45, 0.38);
    g.add(knuckle);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 4, 8), knuckleMat);
  thumb.position.set(0.55, -0.18, 0.28);
  thumb.rotation.z = 0.65;
  g.add(thumb);

  if (rimColor !== undefined) {
    const rimMat = new THREE.MeshBasicMaterial({
      color: rimColor,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 6, 20), rimMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.1;
    const cuffGlow = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 10), rimMat);
    cuffGlow.scale.set(1.05, 0.96, 1.12);
    cuffGlow.material = rimMat.clone();
    cuffGlow.material.opacity = 0.22;
    g.add(rimRing, cuffGlow);
  }
  return g;
}

function makeStretchLimb(mat: THREE.Material, capMat: THREE.Material, isLeg = false): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(isLeg ? 0.17 : 0.15, isLeg ? 0.19 : 0.16, 1, 12),
    mat,
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.5;
  shaft.name = 'shaft';

  const cap = new THREE.Mesh(
    isLeg ? new THREE.BoxGeometry(0.46, 0.28, 0.52) : new THREE.SphereGeometry(0.26, 12, 10),
    capMat,
  );
  cap.position.z = 1.0;
  cap.name = 'cap';

  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const trailCone = new THREE.Mesh(
    new THREE.ConeGeometry(isLeg ? 0.42 : 0.36, 1.45, 12, 1, true),
    trailMat,
  );
  trailCone.rotation.x = -Math.PI / 2;
  trailCone.position.z = 0.55;
  trailCone.name = 'trail';

  g.add(shaft, cap, trailCone);
  g.visible = false;
  return g;
}

export function createNikaRig(
  humanGroup: THREE.Group,
  root: THREE.Group,
  leftElbowPivot: THREE.Group,
  rightElbowPivot: THREE.Group,
  leftLegPivot: THREE.Group,
  rightLegPivot: THREE.Group,
  rightKneePivot: THREE.Group,
  head: THREE.Mesh,
  materials: {
    vestMat: THREE.MeshStandardMaterial;
    vestTrimMat: THREE.MeshStandardMaterial;
    shortsMat: THREE.MeshStandardMaterial;
    sashMat: THREE.MeshStandardMaterial;
    sleeveMat: THREE.MeshStandardMaterial;
    skinMat: THREE.MeshStandardMaterial;
    busoMat: THREE.MeshStandardMaterial;
  },
  maxAnisotropy: number,
): NikaRig {
  const textures: NikaTextures = {
    boundmanHakiTex: createBoundmanHakiTexture(maxAnisotropy),
    seismicCrackTex: createSeismicCrackTexture(
      maxAnisotropy,
      'rgba(192, 132, 252, 0.85)',
      'rgba(250, 204, 21, 0.82)',
      'rgba(18, 8, 35, 0.94)',
    ),
    lavaCrackTex: createSeismicCrackTexture(
      maxAnisotropy,
      'rgba(255, 65, 30, 0.95)',
      'rgba(255, 200, 50, 0.88)',
      'rgba(255, 45, 15, 0.65)',
    ),
    moonTex: createMoonTexture(maxAnisotropy),
    binaryErrorTex: createBinaryErrorTexture(maxAnisotropy),
  };

  const baseHairMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.7,
    metalness: 0.08,
  });
  applyCinematicFresnel(baseHairMat, {
    rimColor: 0x94a3b8,
    rimPower: 2.8,
    rimStrength: 0.35,
    shadowColor: 0x020617,
    shadowStrength: 0.4,
  });

  const g4HakiMat = new THREE.MeshStandardMaterial({
    map: textures.boundmanHakiTex,
    color: 0xffffff,
    emissive: 0xe53e3e,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.78,
  });
  applyCinematicFresnel(g4HakiMat, {
    rimColor: 0xe53e3e,
    rimPower: 2.2,
    rimStrength: 0.65,
    shadowColor: 0x090a0f,
    shadowStrength: 0.5,
  });

  const g5WhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf0eefc,
    emissive: 0x9f7aea,
    emissiveIntensity: 0.14,
    roughness: 0.44,
    metalness: 0.06,
  });
  applyCinematicFresnel(g5WhiteMat, {
    rimColor: 0xffffff,
    rimPower: 2.1,
    rimStrength: 0.68,
    shadowColor: 0x6b46c1,
    shadowStrength: 0.58,
  });

  // 1. Straw Hat slung behind Luffy's shoulders/back (Gear 1 - Gear 5)
  const strawHatBack = new THREE.Group();
  strawHatBack.position.set(0, 1.88, -0.34);
  strawHatBack.rotation.x = 1.18;
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.78 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.06, 20), strawMat);
  const brimRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.032, 6, 22),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 }),
  );
  brimRim.rotation.x = Math.PI / 2;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.28, 18), strawMat);
  crown.position.y = 0.16;
  const crownDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    strawMat,
  );
  crownDome.position.y = 0.29;
  crownDome.scale.set(1, 0.34, 1);
  const redRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.425, 0.435, 0.09, 18),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52 }),
  );
  redRibbon.position.y = 0.08;
  const neckCord = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.025, 6, 18, Math.PI * 1.4),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
  );
  neckCord.position.set(0, 0.14, 0.35);
  neckCord.rotation.x = -0.7;
  strawHatBack.add(brim, brimRim, crown, crownDome, redRibbon, neckCord);
  humanGroup.add(strawHatBack);

  // 2. Spiky Dark Luffy Hair (Gear 1-4)
  const baseHairGroup = new THREE.Group();
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.435, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    baseHairMat,
  );
  hairCap.position.y = 0.06;
  baseHairGroup.add(hairCap);
  const tuftSpecs: Array<[number, number, number, number, number, number]> = [
    [0, 0.34, 0.28, 0.55, 0, 0.32],
    [-0.22, 0.32, 0.24, 0.45, 0.3, 0.28],
    [0.22, 0.32, 0.24, 0.45, -0.3, 0.28],
    [-0.36, 0.24, 0.04, 0.1, 0.65, 0.28],
    [0.36, 0.24, 0.04, 0.1, -0.65, 0.28],
    [-0.24, 0.28, -0.28, -0.5, 0.45, 0.32],
    [0.24, 0.28, -0.28, -0.5, -0.45, 0.32],
    [0, 0.36, -0.3, -0.65, 0, 0.34],
    [0, 0.44, -0.02, -0.1, 0, 0.34],
  ];
  for (const [x, y, z, rx, rz, h] of tuftSpecs) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, h, 6), baseHairMat);
    tuft.position.set(x, y, z);
    tuft.rotation.set(rx, 0, rz);
    baseHairGroup.add(tuft);
  }
  head.add(baseHairGroup);

  // 3. Gear 5 Flowing Pure-White Cloud-Flame Hair + Spiral Eyebrows + Double-Ring Crimson Eyes
  const g5HairGroup = new THREE.Group();
  g5HairGroup.visible = false;
  const g5HairTufts: THREE.Mesh[] = [];
  const g5Cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    g5WhiteMat,
  );
  g5Cap.position.y = 0.07;
  g5HairGroup.add(g5Cap);

  // Billowing cloud-flame lobes & wavy upward curls (move continuously like ocean waves)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const isCrown = i % 2 === 0;
    const lobe = new THREE.Mesh(
      new THREE.SphereGeometry(isCrown ? 0.22 : 0.18, 10, 8),
      g5WhiteMat,
    );
    const r = isCrown ? 0.24 : 0.39;
    const baseY = isCrown ? 0.44 : 0.26;
    lobe.scale.set(1.05, 1.48, 0.95);
    lobe.position.set(Math.cos(a) * r, baseY, Math.sin(a) * r);
    lobe.rotation.set(Math.sin(a) * 0.55 - 0.18, 0, -Math.cos(a) * 0.55);
    lobe.userData.basePos = lobe.position.clone();
    lobe.userData.baseRotX = lobe.rotation.x;
    lobe.userData.baseRotZ = lobe.rotation.z;
    lobe.userData.phase = i * 0.52;
    lobe.userData.spring = {
      offset: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    } satisfies SpringNodeState;
    g5HairGroup.add(lobe);
    g5HairTufts.push(lobe);

    if (isCrown) {
      const flameCurl = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.48, 8), g5WhiteMat);
      flameCurl.position.set(Math.cos(a) * 0.27, 0.64, Math.sin(a) * 0.27 - 0.06);
      flameCurl.rotation.set(Math.sin(a) * 0.42 - 0.35, 0, -Math.cos(a) * 0.48);
      flameCurl.userData.basePos = flameCurl.position.clone();
      flameCurl.userData.baseRotX = flameCurl.rotation.x;
      flameCurl.userData.baseRotZ = flameCurl.rotation.z;
      flameCurl.userData.phase = i * 0.52 + 1.1;
      flameCurl.userData.spring = {
        offset: new THREE.Vector3(),
        vel: new THREE.Vector3(),
      } satisfies SpringNodeState;
      g5HairGroup.add(flameCurl);
      g5HairTufts.push(flameCurl);
    }
  }
  head.add(g5HairGroup);

  // Ruby-Red Eyes (#C53030) + Amber-Gold Pupils (#F6AD55) + Swirled Nika Eyebrows
  const g5Eyes = new THREE.Group();
  g5Eyes.visible = false;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc53030 });
  const eyeOuterRingMat = new THREE.MeshBasicMaterial({ color: 0xf6ad55 });
  const eyeInnerRingMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const eyeCenterMat = new THREE.MeshBasicMaterial({ color: 0x3b0012 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), eyeMat);
    eye.scale.set(1.15, 0.9, 0.55);
    eye.position.set(side * 0.145, 0.065, 0.405);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 6, 16), eyeOuterRingMat);
    outerRing.position.set(side * 0.145, 0.065, 0.422);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.009, 6, 14), eyeInnerRingMat);
    innerRing.position.set(side * 0.145, 0.065, 0.425);
    const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.015, 10), eyeCenterMat);
    centerDot.position.set(side * 0.145, 0.065, 0.427);

    // Signature swirled spiral Nika eyebrow
    const browArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.017, 6, 14, Math.PI * 0.85),
      g5WhiteMat,
    );
    browArc.position.set(side * 0.14, 0.135, 0.415);
    browArc.rotation.z = side > 0 ? 0.25 : 0.65;
    const browSpiralOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.013, 6, 14, Math.PI * 1.75),
      g5WhiteMat,
    );
    browSpiralOuter.position.set(side * 0.215, 0.17, 0.416);
    browSpiralOuter.rotation.z = side * 0.4;
    const browSpiralInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.01, 6, 10, Math.PI * 1.5),
      g5WhiteMat,
    );
    browSpiralInner.position.set(side * 0.215, 0.17, 0.418);
    browSpiralInner.rotation.z = side * 1.9;

    g5Eyes.add(eye, outerRing, innerRing, centerDot, browArc, browSpiralOuter, browSpiralInner);
  }
  head.add(g5Eyes);

  // Soulless Pitch-Black Eyes (#0B0D13) + Faint Parted Mist Mouth for Gear 6 Cutscene Phase 1
  const g6BlackEyes = new THREE.Group();
  g6BlackEyes.visible = false;
  const blackEyeMat = new THREE.MeshBasicMaterial({ color: 0x0b0d13 });
  for (const side of [-1, 1]) {
    const blackEye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), blackEyeMat);
    blackEye.scale.set(1.22, 0.9, 0.56);
    blackEye.position.set(side * 0.145, 0.04, 0.408);
    g6BlackEyes.add(blackEye);
  }
  head.add(g6BlackEyes);

  const g6MistMouth = new THREE.Mesh(
    new THREE.CircleGeometry(0.055, 12),
    new THREE.MeshBasicMaterial({ color: 0x0b0d13, side: THREE.DoubleSide }),
  );
  g6MistMouth.scale.set(1.4, 0.55, 1);
  g6MistMouth.position.set(0, -0.15, 0.422);
  g6MistMouth.visible = false;
  head.add(g6MistMouth);

  // Laughing Wide-Open Nika Mouth ("AHAHAHA!") for Gear 5 & Gear 6 Cutscenes
  const g5LaughMouth = new THREE.Group();
  g5LaughMouth.visible = false;
  const mouthVoid = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 16, Math.PI, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x450a18, side: THREE.DoubleSide }),
  );
  mouthVoid.position.set(0, -0.14, 0.422);
  mouthVoid.scale.set(1.25, 1.1, 1);
  const mouthTeethTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.038, 0.018),
    new THREE.MeshBasicMaterial({ color: 0xf8faff }),
  );
  mouthTeethTop.position.set(0, -0.145, 0.424);
  g5LaughMouth.add(mouthVoid, mouthTeethTop);
  head.add(g5LaughMouth);

  // 3A. Sculpted 6-Pack Abs + #9E3B3B X-Scar Overlay on Open Chest (Gear 5 & Gear 6)
  const g6ChestOverlay = new THREE.Group();
  g6ChestOverlay.visible = false;
  const abBumpMat = new THREE.MeshStandardMaterial({
    color: 0xf5c6a5,
    roughness: 0.52,
    metalness: 0.02,
  });
  applyCinematicFresnel(abBumpMat, {
    rimColor: 0xffedd5,
    rimPower: 2.5,
    rimStrength: 0.35,
    shadowColor: 0xc9826b,
    shadowStrength: 0.55,
  });
  for (let row = 0; row < 3; row++) {
    for (const side of [-1, 1]) {
      const ab = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), abBumpMat);
      ab.scale.set(1.05, 0.85, 0.52);
      ab.position.set(side * 0.068, 1.38 - row * 0.115, 0.258);
      g6ChestOverlay.add(ab);
    }
  }
  const chestScarMat = new THREE.MeshStandardMaterial({ color: 0x9e3b3b, roughness: 0.6 });
  const chestScarA = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.042, 0.035), chestScarMat);
  chestScarA.position.set(0, 1.66, 0.262);
  chestScarA.rotation.z = 0.72;
  const chestScarB = chestScarA.clone();
  chestScarB.rotation.z = -0.72;
  g6ChestOverlay.add(chestScarA, chestScarB);
  humanGroup.add(g6ChestOverlay);

  // 3A-404: Half-Face Pitch-Black / Neon-Cyan / Error-Red Data Mask + Blazing Left Sans 404 Eye Flame + Glowing X-Scar
  const g404FaceGroup = new THREE.Group();
  g404FaceGroup.visible = false;
  // Half cylinder covering full character-left (+X) side of face from nose bridge to back of head
  const halfMaskGeo = new THREE.CylinderGeometry(0.426, 0.426, 0.59, 24, 1, true, 0, Math.PI * 0.62);
  const halfMaskMat = new THREE.MeshStandardMaterial({
    map: textures.binaryErrorTex,
    color: 0x050914,
    emissive: 0x00f0ff,
    emissiveMap: textures.binaryErrorTex,
    emissiveIntensity: 1.55,
    roughness: 0.22,
    transparent: true,
    opacity: 0.96,
  });
  const halfMaskMesh = new THREE.Mesh(halfMaskGeo, halfMaskMat);
  const halfMaskRedSeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.56, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xff003c }),
  );
  halfMaskRedSeam.position.set(0.01, 0, 0.425);

  // Sans 404 Blazing Cyan-White Flame on Character's Left Eye (+X) with elongated trailing light streak
  const sansCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const sansWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sansRedMat = new THREE.MeshBasicMaterial({ color: 0xff003c });

  const sansEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), sansCyanMat);
  sansEyeR.scale.set(1.25, 0.96, 0.52);
  sansEyeR.position.set(0.145, 0.065, 0.418);
  const sansEyeRCore = new THREE.Mesh(new THREE.CircleGeometry(0.054, 14), sansWhiteMat);
  sansEyeRCore.position.set(0.145, 0.065, 0.448);
  const sansEyeFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.082, 0.62, 8),
    new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sansEyeFlame.position.set(0.32, 0.22, 0.445);
  sansEyeFlame.rotation.z = -0.82;
  const sansEyeFlameCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.042, 0.46, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sansEyeFlameCore.position.set(0.28, 0.19, 0.452);
  sansEyeFlameCore.rotation.z = -0.82;

  const sansEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), sansRedMat);
  sansEyeL.scale.set(1.1, 0.85, 0.5);
  sansEyeL.position.set(-0.145, 0.065, 0.415);

  g404FaceGroup.add(halfMaskMesh, halfMaskRedSeam, sansEyeR, sansEyeRCore, sansEyeFlame, sansEyeFlameCore, sansEyeL);
  head.add(g404FaceGroup);

  const g404ChestScar = new THREE.Group();
  g404ChestScar.visible = false;
  const scar404Mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const scar404RedMat = new THREE.MeshBasicMaterial({
    color: 0xff003c,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const scar404GlowMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (const ang of [0.72, -0.72]) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.048, 0.045), scar404Mat);
    core.position.set(0, 1.66, 0.272);
    core.rotation.z = ang;
    const redEdge = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.068, 0.048), scar404RedMat);
    redEdge.position.set(0, 1.66, 0.268);
    redEdge.rotation.z = ang;
    const aura = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.105, 0.056), scar404GlowMat);
    aura.position.set(0, 1.66, 0.27);
    aura.rotation.z = ang;
    g404ChestScar.add(core, redEdge, aura);
  }
  humanGroup.add(g404ChestScar);

  const g404OrbitGroup = new THREE.Group();
  g404OrbitGroup.visible = false;
  const g404OrbitNodes: THREE.Mesh[] = [];
  const blockGeo = new THREE.BoxGeometry(0.28, 0.28, 0.12);
  const chainLinkGeo = new THREE.TorusGeometry(0.18, 0.045, 6, 12);
  for (let i = 0; i < 10; i++) {
    const isBlock = i % 2 === 0;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xff003c : 0x00f0ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const node = new THREE.Mesh(isBlock ? blockGeo : chainLinkGeo, mat);
    const a = (i / 10) * Math.PI * 2;
    node.position.set(Math.cos(a) * 1.48, 1.2 + (i % 3) * 0.45, Math.sin(a) * 1.48);
    node.userData.phase = a;
    node.userData.radius = 1.35 + (i % 2) * 0.32;
    node.userData.baseY = 1.15 + (i % 4) * 0.34;
    g404OrbitGroup.add(node);
    g404OrbitNodes.push(node);
  }
  const g404ChainHalo = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.04, 6, 36),
    new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  g404ChainHalo.rotation.x = Math.PI / 2;
  g404ChainHalo.position.y = 1.45;
  g404OrbitGroup.add(g404ChainHalo);
  humanGroup.add(g404OrbitGroup);

  // 3B. Gear 5 Long White Coat Sleeves + Fluffy White Shorts Cuffs
  const g5LongSleeves: THREE.Mesh[] = [];
  for (const elbow of [leftElbowPivot, rightElbowPivot]) {
    const sleeveWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.172, 0.195, 0.34, 12),
      g5WhiteMat,
    );
    sleeveWrap.position.y = -0.22;
    sleeveWrap.visible = false;
    elbow.add(sleeveWrap);
    g5LongSleeves.push(sleeveWrap);
  }

  const g5ShortsCuffs: THREE.Group[] = [];
  for (const legPivot of [leftLegPivot, rightLegPivot]) {
    const cuff = new THREE.Group();
    cuff.position.y = -0.43;
    cuff.visible = false;
    for (let c = 0; c < 7; c++) {
      const ang = (c / 7) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), g5WhiteMat);
      puff.position.set(Math.cos(ang) * 0.175, (c % 2) * 0.025, Math.sin(ang) * 0.175);
      cuff.add(puff);
    }
    legPivot.add(cuff);
    g5ShortsCuffs.push(cuff);
  }

  // 4. Giant Artistic Swirling White Cloud-Silk Hagoromo Ribbon (Gear 4 & Gear 5)
  const hagoromoScarf = new THREE.Group();
  hagoromoScarf.visible = false;
  const hagoromoPuffs: THREE.Mesh[] = [];
  const cloudScarfMat = new THREE.MeshStandardMaterial({
    color: 0xf8faff,
    emissive: 0xd6bcfa,
    emissiveIntensity: 0.72,
    roughness: 0.28,
  });
  applyCinematicFresnel(cloudScarfMat, {
    rimColor: 0xf8faff,
    rimPower: 2.1,
    rimStrength: 0.78,
    shadowColor: 0xd6bcfa,
    shadowStrength: 0.55,
  });
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, 2.55, -0.92),
    new THREE.Vector3(-1.25, 2.78, -0.35),
    new THREE.Vector3(-0.85, 2.38, 0.15),
    new THREE.Vector3(-0.46, 2.15, -0.34),
    new THREE.Vector3(0.0, 2.2, -0.52),
    new THREE.Vector3(0.46, 2.15, -0.34),
    new THREE.Vector3(0.85, 2.38, 0.15),
    new THREE.Vector3(1.25, 2.78, -0.35),
    new THREE.Vector3(1.45, 2.55, -0.92),
  ]);
  const ribbonTube = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurve, 36, 0.21, 10, false),
    cloudScarfMat,
  );
  const ribbonGlowMat = new THREE.MeshBasicMaterial({
    color: 0xd6bcfa,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ribbonHalo = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurve, 32, 0.32, 8, false),
    ribbonGlowMat,
  );
  hagoromoScarf.add(ribbonTube, ribbonHalo);

  // Artistic spiral cloud curls at both trailing Hagoromo tips
  for (const side of [-1, 1]) {
    const spiral = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.115, 8, 20, Math.PI * 1.65),
      cloudScarfMat,
    );
    spiral.position.set(side * 1.56, 2.52, -0.98);
    spiral.rotation.set(0.25, side * 0.65, side * 0.9);
    spiral.userData.basePos = spiral.position.clone();
    spiral.userData.phase = side > 0 ? 0.5 : 2.1;
    spiral.userData.spring = {
      offset: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    } satisfies SpringNodeState;
    hagoromoScarf.add(spiral);
    hagoromoPuffs.push(spiral);
  }

  for (let i = 0; i < 18; i++) {
    const pt = ribbonCurve.getPoint(i / 17);
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(i === 0 || i === 17 ? 0.24 : 0.3, 1),
      cloudScarfMat,
    );
    puff.position.copy(pt);
    puff.userData.basePos = pt.clone();
    puff.userData.phase = i * 0.42;
    puff.userData.spring = {
      offset: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    } satisfies SpringNodeState;
    hagoromoScarf.add(puff);
    hagoromoPuffs.push(puff);
  }
  humanGroup.add(hagoromoScarf);

  // 4B. Conqueror's Haki Overwhelming Field (Gear 4 & Gear 5)
  const conquerorAuraGroup = new THREE.Group();
  conquerorAuraGroup.visible = false;

  const conqGroundMat = new THREE.MeshBasicMaterial({
    color: 0xff1e38,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const conquerorGroundRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.6, 32), conqGroundMat);
  conquerorGroundRing.rotation.x = -Math.PI / 2;
  conquerorGroundRing.position.y = 0.08;

  const conqDarkCoreRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 2.25, 28),
    new THREE.MeshBasicMaterial({
      color: 0x070208,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  conqDarkCoreRing.rotation.x = -Math.PI / 2;
  conqDarkCoreRing.position.y = 0.06;
  conquerorAuraGroup.add(conquerorGroundRing, conqDarkCoreRing);

  const conquerorVortexRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const isCrimson = i % 2 === 0;
    const vortexMat = new THREE.MeshBasicMaterial({
      color: isCrimson ? 0xff1a30 : 0x16040b,
      transparent: true,
      opacity: isCrimson ? 0.62 : 0.72,
      blending: isCrimson ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35 + i * 0.38, 0.055, 6, 28, Math.PI * 1.45), vortexMat);
    ring.position.y = 0.45 + i * 0.55;
    ring.rotation.set(Math.PI * 0.42 + (i % 2) * 0.25, i * 1.2, (i - 1.5) * 0.22);
    ring.userData.baseY = ring.position.y;
    ring.userData.speed = (i % 2 === 0 ? 1 : -1) * (4.5 + i * 1.4);
    conquerorAuraGroup.add(ring);
    conquerorVortexRings.push(ring);
  }
  humanGroup.add(conquerorAuraGroup);

  // 5. Gear 4 Boundman Muscular Inflated Torso + X Chest Scar
  const g4Torso = new THREE.Group();
  g4Torso.visible = false;
  const g4Chest = new THREE.Mesh(new THREE.SphereGeometry(0.84, 16, 12), g4HakiMat);
  g4Chest.position.set(0, 1.72, 0.03);
  g4Chest.scale.set(1.18, 0.92, 0.9);
  const g4Ab = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 10), materials.skinMat);
  g4Ab.position.set(0, 1.38, 0.04);
  g4Ab.scale.set(1.1, 0.85, 0.85);
  const scarMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
  const scarA = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.06), scarMat);
  scarA.position.set(0, 1.66, 0.72);
  scarA.rotation.z = 0.75;
  const scarB = scarA.clone();
  scarB.rotation.z = -0.75;
  g4Torso.add(g4Chest, g4Ab, scarA, scarB);
  humanGroup.add(g4Torso);

  // 6. Gear 4 Phantom Kong Organ Arms (4 extra glowing crimson-black Haki arms)
  const g4OrganArms: THREE.Group[] = [];
  const organGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2238,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? -1 : 1;
    const tier = i % 2;
    const arm = new THREE.Group();
    arm.position.set(side * (0.98 + tier * 0.24), 1.98 - tier * 0.42, 0.14);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 6, 10), g4HakiMat);
    forearm.rotation.x = Math.PI / 2;
    forearm.position.z = 0.42;
    const auraShell = new THREE.Mesh(new THREE.CapsuleGeometry(0.29, 0.58, 6, 10), organGlowMat);
    auraShell.rotation.x = Math.PI / 2;
    auraShell.position.z = 0.42;
    const fist = makeGiantHakiFist(g4HakiMat, g4HakiMat, 0xff2238);
    fist.scale.setScalar(0.58);
    fist.position.z = 0.86;
    arm.add(forearm, auraShell, fist);
    arm.visible = false;
    humanGroup.add(arm);
    g4OrganArms.push(arm);
  }

  // 7. Gear 3 Giant Glossy Black-Purple Haki Fists & Giant Foot (with glowing rim aura)
  const g3LeftFist = makeGiantHakiFist(materials.busoMat, materials.busoMat, 0xc026d3);
  g3LeftFist.position.set(0, -0.58, 0.08);
  g3LeftFist.visible = false;
  leftElbowPivot.add(g3LeftFist);

  const g3RightFist = makeGiantHakiFist(materials.busoMat, materials.busoMat, 0xc026d3);
  g3RightFist.position.set(0, -0.58, 0.08);
  g3RightFist.visible = false;
  rightElbowPivot.add(g3RightFist);

  const g3Foot = new THREE.Group();
  const giantShin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.8, 10), materials.busoMat);
  giantShin.position.y = -0.3;
  const giantSandal = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 1.55), materials.busoMat);
  giantSandal.position.set(0, -0.78, 0.2);
  const footAuraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.06, 6, 20),
    new THREE.MeshBasicMaterial({
      color: 0xc026d3,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  footAuraRing.rotation.x = Math.PI / 2;
  footAuraRing.position.set(0, -0.78, 0.2);
  g3Foot.add(giantShin, giantSandal, footAuraRing);
  g3Foot.position.set(0, -0.35, 0.05);
  g3Foot.visible = false;
  rightKneePivot.add(g3Foot);

  // 8. Gear 4 King Kong Gun Colossal Fist + Spinning Crimson Wind Vortex Rings
  const kingKongFist = makeGiantHakiFist(g4HakiMat, g4HakiMat, 0xff1e38);
  kingKongFist.position.set(0, -0.68, 0.16);
  kingKongFist.visible = false;
  const kingKongVortexRings: THREE.Mesh[] = [];
  for (let v = 0; v < 3; v++) {
    const vRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95 + v * 0.26, 0.055, 6, 24, Math.PI * 1.65),
      new THREE.MeshBasicMaterial({
        color: v === 1 ? 0xfacc15 : 0xff2238,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    vRing.rotation.set(Math.PI * 0.5 + (v - 1) * 0.22, v * 0.9, 0);
    vRing.position.y = -0.15 + v * 0.22;
    kingKongFist.add(vRing);
    kingKongVortexRings.push(vRing);
  }
  rightElbowPivot.add(kingKongFist);

  // 8B. Red Hawk 3-Layer Fire Aura mounted on Right Forearm
  const redHawkArmAura = new THREE.Group();
  redHawkArmAura.visible = false;
  redHawkArmAura.position.set(0, -0.45, 0.08);
  const rhCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rhMidMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rhOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff3b00,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rhCore = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), rhCoreMat);
  const rhMid = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), rhMidMat);
  const rhOuter = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.85, 10, 1, true), rhOuterMat);
  rhOuter.rotation.x = Math.PI;
  rhOuter.position.y = 0.4;
  redHawkArmAura.add(rhCore, rhMid, rhOuter);
  rightElbowPivot.add(redHawkArmAura);

  // 9. Elastic Stretch Meshes (world/root space)
  const stretchLeftArm = makeStretchLimb(materials.skinMat, materials.skinMat, false);
  const stretchRightArm = makeStretchLimb(materials.skinMat, materials.skinMat, false);
  const stretchLeg = makeStretchLimb(materials.shortsMat, materials.skinMat, true);
  root.add(stretchLeftArm, stretchRightArm, stretchLeg);

  // 10. Gear 4 Culverin (Python) 90-degree bending homing arm + Glowing Crimson Ribbon Sheath
  const culverinGroup = new THREE.Group();
  culverinGroup.visible = false;
  const culverinSegments: THREE.Mesh[] = [];
  const culverinGlowSegments: THREE.Mesh[] = [];
  const culverinRibbonMat = new THREE.MeshBasicMaterial({
    color: 0xff1e38,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10), g4HakiMat);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1, 10, 1, true), culverinRibbonMat);
    culverinSegments.push(seg);
    culverinGlowSegments.push(glow);
    culverinGroup.add(seg, glow);
  }
  const culverinFist = makeGiantHakiFist(g4HakiMat, g4HakiMat, 0xff1e38);
  culverinFist.scale.setScalar(1.1);
  culverinGroup.add(culverinFist);

  // 11. Gear 5 Kaminari Curved Golden Rubber Sky Lightning Bolt
  const kaminariBoltGroup = new THREE.Group();
  kaminariBoltGroup.visible = false;
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const boltCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const kaminariCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 2.8, 0.2),
    new THREE.Vector3(-2.1, 1.3, 0.65),
    new THREE.Vector3(-0.3, 2.35, -0.35),
    new THREE.Vector3(1.4, 0.35, 0.55),
    new THREE.Vector3(2.9, 1.25, -0.25),
    new THREE.Vector3(4.8, -2.5, 0.1),
  ]);
  const rubberOuterBolt = new THREE.Mesh(
    new THREE.TubeGeometry(kaminariCurve, 34, 0.36, 8, false),
    boltMat,
  );
  const rubberInnerBolt = new THREE.Mesh(
    new THREE.TubeGeometry(kaminariCurve, 34, 0.14, 8, false),
    boltCoreMat,
  );
  kaminariBoltGroup.add(rubberOuterBolt, rubberInnerBolt);

  // 12. Gear 5 Bajrang Gun Colossal Island-Sized Conqueror's Haki Fist + Blazing White Nika Fire
  const bajrangFistGroup = new THREE.Group();
  bajrangFistGroup.visible = false;
  const bajrangHakiMat = new THREE.MeshStandardMaterial({
    color: 0x070311,
    emissive: 0xa855f7,
    emissiveIntensity: 1.15,
    roughness: 0.12,
    metalness: 0.92,
  });
  const bajrangFist = makeGiantHakiFist(bajrangHakiMat, bajrangHakiMat, 0xc026d3);
  bajrangFist.scale.setScalar(11.2);
  const bajrangArm = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, 17, 14), bajrangHakiMat);
  bajrangArm.position.y = 11.5;

  const bajrangFireMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bajrangVioletFlameMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bajrangFireCrown = new THREE.Mesh(new THREE.ConeGeometry(9.6, 18, 12, 1, true), bajrangFireMat);
  bajrangFireCrown.position.y = 8.5;
  const bajrangVioletCrown = new THREE.Mesh(new THREE.ConeGeometry(11.2, 20, 12, 1, true), bajrangVioletFlameMat);
  bajrangVioletCrown.position.y = 9.0;

  const bajrangHaloRing = new THREE.Mesh(
    new THREE.TorusGeometry(9.2, 1.05, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  bajrangHaloRing.rotation.x = Math.PI / 2;
  bajrangHaloRing.position.y = 5.5;
  bajrangFistGroup.add(bajrangFist, bajrangArm, bajrangFireCrown, bajrangVioletCrown, bajrangHaloRing);

  // 13. Gear 5 Giant Full Moon behind Luffy
  const nikaMoon = new THREE.Group();
  nikaMoon.visible = false;
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(48, 36),
    new THREE.MeshBasicMaterial({ map: textures.moonTex, fog: false }),
  );
  const moonGlow = new THREE.Mesh(
    new THREE.RingGeometry(48, 68, 36),
    new THREE.MeshBasicMaterial({
      color: 0xd6bcfa,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      fog: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  nikaMoon.add(moonDisc, moonGlow);

  return {
    textures,
    vestMat: materials.vestMat,
    vestTrimMat: materials.vestTrimMat,
    shortsMat: materials.shortsMat,
    sashMat: materials.sashMat,
    sleeveMat: materials.sleeveMat,
    baseHairMat,
    g4HakiMat,
    g5WhiteMat,
    busoMat: materials.busoMat,
    strawHatBack,
    baseHairGroup,
    g5HairGroup,
    g5HairTufts,
    g5Eyes,
    g6BlackEyes,
    g6MistMouth,
    g5LaughMouth,
    g6ChestOverlay,
    g404FaceGroup,
    g404ChestScar,
    g404OrbitGroup,
    g404OrbitNodes,
    g5LongSleeves,
    g5ShortsCuffs,
    hagoromoScarf,
    hagoromoPuffs,
    conquerorAuraGroup,
    conquerorGroundRing,
    conquerorVortexRings,
    g4Torso,
    g4OrganArms,
    g3LeftFist,
    g3RightFist,
    g3Foot,
    kingKongFist,
    kingKongVortexRings,
    redHawkArmAura,
    stretchLeftArm,
    stretchRightArm,
    stretchLeg,
    culverinGroup,
    culverinSegments,
    culverinGlowSegments,
    culverinFist,
    kaminariBoltGroup,
    bajrangFistGroup,
    bajrangHaloRing,
    nikaMoon,
  };
}

const _springLocalVel = new THREE.Vector3();
const _springTarget = new THREE.Vector3();
const _springForce = new THREE.Vector3();
const _springInvQuat = new THREE.Quaternion();

/**
 * Multi-segment Spring-Damper Physics for Gear 5 & Gear 6 flame-cloud hair and Hagoromo scarf.
 * Zero per-frame allocations.
 */
export function updateNikaSpringPhysics(
  rig: NikaRig,
  worldVel: THREE.Vector3,
  humanQuat: THREE.Quaternion,
  dt: number,
  tWorld: number,
  energyScale = 1.0,
): void {
  const safeDt = Math.min(dt, 0.04);
  _springInvQuat.copy(humanQuat).invert();
  _springLocalVel.copy(worldVel).applyQuaternion(_springInvQuat);

  const stiffness = 68;
  const damping = 9.2;

  // Hair flame-cloud tufts spring-damper response
  for (let i = 0; i < rig.g5HairTufts.length; i++) {
    const tuft = rig.g5HairTufts[i];
    const base = tuft.userData.basePos as THREE.Vector3 | undefined;
    const sp = tuft.userData.spring as SpringNodeState | undefined;
    if (!base || !sp) continue;

    const phase = (tuft.userData.phase as number) || 0;
    const waveX = Math.sin(tWorld * 7.2 + phase) * 0.045 * energyScale;
    const waveY = Math.cos(tWorld * 8.4 + phase) * 0.055 * energyScale;

    _springTarget.set(
      THREE.MathUtils.clamp(-_springLocalVel.x * 0.008, -0.14, 0.14) + waveX,
      THREE.MathUtils.clamp(-_springLocalVel.y * 0.009 + 0.025, -0.16, 0.18) + waveY,
      THREE.MathUtils.clamp(-_springLocalVel.z * 0.009 - 0.02, -0.16, 0.14),
    );

    _springForce
      .subVectors(_springTarget, sp.offset)
      .multiplyScalar(stiffness)
      .addScaledVector(sp.vel, -damping);
    sp.vel.addScaledVector(_springForce, safeDt);
    sp.offset.addScaledVector(sp.vel, safeDt);

    tuft.position.copy(base).add(sp.offset);
    tuft.rotation.x = ((tuft.userData.baseRotX as number) || 0) + sp.offset.z * 1.4;
    tuft.rotation.z = ((tuft.userData.baseRotZ as number) || 0) - sp.offset.x * 1.4;
  }

  // Hagoromo cloud-ribbon segments spring-damper response
  for (let i = 0; i < rig.hagoromoPuffs.length; i++) {
    const puff = rig.hagoromoPuffs[i];
    const base = puff.userData.basePos as THREE.Vector3 | undefined;
    const sp = puff.userData.spring as SpringNodeState | undefined;
    if (!base || !sp) continue;

    const phase = (puff.userData.phase as number) || 0;
    const tailWeight = 0.65 + (i % 5) * 0.14;
    const floatY = Math.sin(tWorld * 5.6 + phase) * 0.095 * energyScale;
    const floatZ = Math.cos(tWorld * 4.8 + phase) * 0.065 * energyScale;

    _springTarget.set(
      THREE.MathUtils.clamp(-_springLocalVel.x * 0.015 * tailWeight, -0.35, 0.35),
      THREE.MathUtils.clamp(-_springLocalVel.y * 0.016 * tailWeight, -0.32, 0.36) + floatY,
      THREE.MathUtils.clamp(-_springLocalVel.z * 0.018 * tailWeight, -0.38, 0.25) + floatZ,
    );

    _springForce
      .subVectors(_springTarget, sp.offset)
      .multiplyScalar(54)
      .addScaledVector(sp.vel, -8.0);
    sp.vel.addScaledVector(_springForce, safeDt);
    sp.offset.addScaledVector(sp.vel, safeDt);

    puff.position.copy(base).add(sp.offset);
  }
}

export function syncNikaGearAppearance(
  rig: NikaRig,
  skinMat: THREE.MeshStandardMaterial,
  torso: THREE.Mesh,
  armMeshes: { left: THREE.Mesh; right: THREE.Mesh; leftFist: THREE.Mesh; rightFist: THREE.Mesh },
  gear: GomuGear,
  busoActive: boolean,
  opts?: { blackEyes?: boolean; g404HalfMask?: boolean },
): void {
  const isG2 = gear === 2;
  const isG4 = gear === 4;
  const isG5 = gear === 5;
  const isG6 = gear === 6;
  const isG404 = gear === 404;
  const isWhiteNika = isG5 || isG6;
  const blackEyes = Boolean(opts?.blackEyes);
  const g404HalfMask = Boolean(opts?.g404HalfMask);

  if (isG404) {
    skinMat.color.setHex(0x0b0e17);
    skinMat.emissive.setHex(0x00f0ff);
    skinMat.emissiveIntensity = 0.24;
    skinMat.roughness = 0.25;
  } else if (isG2) {
    skinMat.color.setHex(0xfb7185);
    skinMat.emissive.setHex(0xe11d48);
    skinMat.emissiveIntensity = 0.48;
    skinMat.roughness = 0.22;
  } else if (isG6) {
    skinMat.color.setHex(0xf5c6a5);
    skinMat.emissive.setHex(0xd6bcfa);
    skinMat.emissiveIntensity = 0.1;
    skinMat.roughness = 0.54;
  } else if (isG5) {
    skinMat.color.setHex(0xfff5f5);
    skinMat.emissive.setHex(0xe0e7ff);
    skinMat.emissiveIntensity = 0.22;
    skinMat.roughness = 0.45;
  } else {
    skinMat.color.setHex(0xf5c6a5);
    skinMat.emissive.setHex(0x000000);
    skinMat.emissiveIntensity = 0;
    skinMat.roughness = 0.62;
  }

  if (isG404) {
    rig.vestMat.color.setHex(0x050508);
    rig.vestMat.emissive.setHex(0x00f0ff);
    rig.vestMat.emissiveIntensity = 0.22;
    rig.sleeveMat.color.setHex(0x050508);
    rig.sleeveMat.emissive.setHex(0xff003c);
    rig.sleeveMat.emissiveIntensity = 0.25;
    rig.shortsMat.color.setHex(0x090b14);
    rig.shortsMat.emissive.setHex(0x00f0ff);
    rig.shortsMat.emissiveIntensity = 0.18;
    rig.sashMat.color.setHex(0x00f0ff);
    rig.sashMat.emissive.setHex(0x00f0ff);
    rig.sashMat.emissiveIntensity = 0.65;
  } else if (isG6) {
    rig.vestMat.color.setHex(0xebe8fa);
    rig.vestMat.emissive.setHex(0x805ad5);
    rig.vestMat.emissiveIntensity = 0.09;
    rig.sleeveMat.color.setHex(0xebe8fa);
    rig.sleeveMat.emissive.setHex(0x805ad5);
    rig.sleeveMat.emissiveIntensity = 0.09;
    rig.shortsMat.color.setHex(0xe4dff7);
    rig.shortsMat.emissive.setHex(0x6b46c1);
    rig.shortsMat.emissiveIntensity = 0.07;
    rig.sashMat.color.setHex(0xf3f0ff);
    rig.sashMat.emissive.setHex(0x9f7aea);
    rig.sashMat.emissiveIntensity = 0.12;
  } else if (isG5) {
    rig.vestMat.color.setHex(0xf4f4fb);
    rig.vestMat.emissive.setHex(0xc4b5fd);
    rig.vestMat.emissiveIntensity = 0.12;
    rig.sleeveMat.color.setHex(0xf4f4fb);
    rig.sleeveMat.emissive.setHex(0xc4b5fd);
    rig.sleeveMat.emissiveIntensity = 0.12;
    rig.shortsMat.color.setHex(0xede9fe);
    rig.shortsMat.emissive.setHex(0xa78bfa);
    rig.shortsMat.emissiveIntensity = 0.08;
    rig.sashMat.color.setHex(0xf8faff);
    rig.sashMat.emissive.setHex(0xc4b5fd);
    rig.sashMat.emissiveIntensity = 0.14;
  } else {
    rig.vestMat.color.setHex(0xdc2626);
    rig.vestMat.emissive.setHex(isG2 ? 0x991b1b : 0x000000);
    rig.vestMat.emissiveIntensity = isG2 ? 0.24 : 0;
    rig.sleeveMat.color.setHex(0xdc2626);
    rig.sleeveMat.emissive.setHex(isG2 ? 0x991b1b : 0x000000);
    rig.sleeveMat.emissiveIntensity = isG2 ? 0.24 : 0;
    rig.shortsMat.color.setHex(0x1e3a8a);
    rig.shortsMat.emissive.setHex(0x000000);
    rig.shortsMat.emissiveIntensity = 0;
    rig.sashMat.color.setHex(0xfacc15);
    rig.sashMat.emissive.setHex(0x000000);
    rig.sashMat.emissiveIntensity = 0;
  }

  const armMat = isG4 ? rig.g4HakiMat : busoActive ? rig.busoMat : skinMat;
  armMeshes.left.material = armMat;
  armMeshes.right.material = armMat;
  armMeshes.leftFist.material = armMat;
  armMeshes.rightFist.material = armMat;

  torso.visible = !isG4;
  rig.g4Torso.visible = isG4;
  rig.g6ChestOverlay.visible = !isG4 && !blackEyes && !isG404;
  rig.g404ChestScar.visible = isG404;
  rig.g404OrbitGroup.visible = isG404;
  rig.hagoromoScarf.visible = isG4 || isWhiteNika || isG404;
  rig.conquerorAuraGroup.visible = (isG4 || isWhiteNika || isG404) && !blackEyes;
  (rig.conquerorGroundRing.material as THREE.MeshBasicMaterial).color.setHex(
    isG404 ? 0x00f0ff : isG6 ? 0x805ad5 : isG5 ? 0xd8b4fe : 0xe53e3e,
  );
  rig.baseHairGroup.visible = (!isWhiteNika && !isG404) || blackEyes;
  rig.g5HairGroup.visible = (isWhiteNika || isG404) && !blackEyes && !g404HalfMask;
  rig.g5Eyes.visible = isWhiteNika && !blackEyes && !g404HalfMask;
  rig.g404FaceGroup.visible = isG404 || g404HalfMask;
  rig.g6BlackEyes.visible = blackEyes && !g404HalfMask;
  rig.g6MistMouth.visible = blackEyes && !g404HalfMask;
  rig.g5LongSleeves.forEach((s) => (s.visible = (isWhiteNika || isG404) && !busoActive && !blackEyes));
  rig.g5ShortsCuffs.forEach((c) => (c.visible = isWhiteNika || isG404));
}
