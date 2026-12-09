import * as THREE from 'three';
import type { CharacterRig } from './models';

export interface SahurRig {
  root: THREE.Group;
  batPivot: THREE.Group;
  batMesh: THREE.Group;
  auraGroup: THREE.Group;
  drumNotes: THREE.Mesh[];
  soundRings: THREE.Mesh[];
  sunCoronaGroup: THREE.Group;
  goldMat: THREE.MeshStandardMaterial;
  runeMat: THREE.MeshStandardMaterial;
}

export interface SaitamaRig {
  root: THREE.Group;
  capeGroup: THREE.Group;
  capeSegments: THREE.Mesh[];
  leftGloveCuff: THREE.Mesh;
  rightGloveCuff: THREE.Mesh;
  leftBoot: THREE.Mesh;
  rightBoot: THREE.Mesh;
  normalFacePatch: THREE.Mesh;
  seriousFacePatch: THREE.Mesh;
  eyeGlintLeft: THREE.Mesh;
  eyeGlintRight: THREE.Mesh;
  seriousAuraGroup: THREE.Group;
  seriousAuraFlames: THREE.Mesh[];
  gloveMat: THREE.MeshStandardMaterial;
  suitYellowMat: THREE.MeshStandardMaterial;
  beltMat: THREE.MeshStandardMaterial;
}

function createSahurBatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Rich carved hardwood grain
  const bg = ctx.createLinearGradient(0, 0, 256, 0);
  bg.addColorStop(0, '#5c2d0c');
  bg.addColorStop(0.5, '#9a4d17');
  bg.addColorStop(1, '#4a2107');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = 'rgba(40, 15, 3, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const x = i * 11;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 170, x - 8, 340, x + 2, 512);
    ctx.stroke();
  }

  // Glowing ancient crimson-gold rune rings & glyphs along the barrel
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 70, 240, 18);
  ctx.strokeRect(8, 320, 240, 18);

  ctx.fillStyle = '#ff3b30';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  const glyphs = ['ᛟ', 'ᛏ', 'ᚢ', 'ᚹ', 'ᛋ', 'ᚺ', 'ᚱ'];
  for (let i = 0; i < glyphs.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ef4444';
    ctx.fillText(glyphs[i], 38 + i * 28, 170);
    ctx.fillText(glyphs[(i + 3) % glyphs.length], 38 + i * 28, 255);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDrumNoteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.fillStyle = '#facc15';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 14;
  ctx.font = 'bold 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♪', 64, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSaitamaFaceTexture(serious: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Smooth Saitama skin background
  ctx.fillStyle = '#f6c89f';
  ctx.fillRect(0, 0, 256, 256);

  if (!serious) {
    // Iconic goofy blank Saitama face ("OK." expression)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    // High thin arched eyebrows
    ctx.beginPath();
    ctx.arc(88, 72, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 72, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Blank oval eyes with tiny dot pupils
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(88, 114, 22, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(168, 114, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(88, 114, 4.5, 0, Math.PI * 2);
    ctx.arc(168, 114, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Simple line nose & tiny flat mouth
    ctx.beginPath();
    ctx.moveTo(128, 118);
    ctx.lineTo(124, 146);
    ctx.lineTo(132, 146);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(112, 182);
    ctx.quadraticCurveTo(128, 188, 144, 182);
    ctx.stroke();
  } else {
    // SERIOUS MODE face: sharp angular shading, intense brows, fierce eyes & clenched jaw
    // Forehead & cheek manga shadow hatching
    const shade = ctx.createLinearGradient(0, 0, 0, 145);
    shade.addColorStop(0, 'rgba(30, 20, 16, 0.58)');
    shade.addColorStop(1, 'rgba(30, 20, 16, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 256, 145);

    ctx.strokeStyle = '#09090b';
    ctx.fillStyle = '#09090b';
    ctx.lineWidth = 6;

    // Sharp furrowed V-brows
    ctx.beginPath();
    ctx.moveTo(54, 82);
    ctx.lineTo(112, 102);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(202, 82);
    ctx.lineTo(144, 102);
    ctx.stroke();

    // Intense sharp-angled eyes + glowing crisp sclera & iris
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(62, 104);
    ctx.lineTo(110, 112);
    ctx.lineTo(104, 126);
    ctx.lineTo(66, 122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(194, 104);
    ctx.lineTo(146, 112);
    ctx.lineTo(152, 126);
    ctx.lineTo(190, 122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Piercing irises
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(90, 115, 7, 0, Math.PI * 2);
    ctx.arc(166, 115, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(88, 113, 2.2, 0, Math.PI * 2);
    ctx.arc(164, 113, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted nose shadow & grim clenched mouth
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 114);
    ctx.lineTo(121, 152);
    ctx.lineTo(135, 155);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(98, 186);
    ctx.lineTo(128, 180);
    ctx.lineTo(158, 186);
    ctx.stroke();

    // Chin/cheekbone manga shadow lines
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(68, 154);
    ctx.lineTo(86, 198);
    ctx.moveTo(188, 154);
    ctx.lineTo(170, 198);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSahurRig(
  humanGroup: THREE.Group,
  rightElbowPivot: THREE.Group,
  maxAnisotropy: number,
): SahurRig {
  const root = new THREE.Group();
  root.visible = false;
  humanGroup.add(root);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.55,
  });

  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff2e2e,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });

  // 1. Giant Wooden Sahur Bat (3x character height = ~8.4m!) held by right hand
  const batPivot = new THREE.Group();
  batPivot.position.set(0.14, -0.46, 0.16);
  // Rest carried over right shoulder/arm by default
  batPivot.rotation.set(0.45, 0, -0.22);
  batPivot.visible = false;
  rightElbowPivot.add(batPivot);

  const batMesh = new THREE.Group();
  batPivot.add(batMesh);

  const batTex = createSahurBatTexture(maxAnisotropy);
  const woodMat = new THREE.MeshStandardMaterial({
    map: batTex,
    roughness: 0.52,
    metalness: 0.12,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.22,
  });

  // Pommel + grip + massive tapered wooden barrel (~8.4m long)
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), goldMat);
  pommel.position.y = -0.35;

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.9, 12), woodMat);
  handle.position.y = 0.65;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.22, 6.2, 16), woodMat);
  barrel.position.y = 4.65;
  barrel.castShadow = true;

  const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), woodMat);
  tipCap.scale.set(1, 0.45, 1);
  tipCap.position.y = 7.75;

  // Glowing ancient red-gold rune rings wrapping the giant bat
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.065, 8, 20), runeMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 3.2;

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.075, 8, 20), goldMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 5.4;

  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.065, 8, 20), runeMat);
  ring3.rotation.x = Math.PI / 2;
  ring3.position.y = 6.9;

  batMesh.add(pommel, handle, barrel, tipCap, ring1, ring2, ring3);

  // 2. Golden Soundwave Aura + Floating Drum Notes around Sahur Warrior
  const auraGroup = new THREE.Group();
  root.add(auraGroup);

  const noteTex = createDrumNoteTexture(maxAnisotropy);
  const noteMat = new THREE.MeshBasicMaterial({
    map: noteTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const drumNotes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), noteMat);
    note.userData = { angle: (i / 8) * Math.PI * 2, radius: 1.7 + (i % 2) * 0.45, height: 1.0 + (i % 3) * 0.65 };
    auraGroup.add(note);
    drumNotes.push(note);
  }

  const soundRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sr = new THREE.Mesh(
      new THREE.TorusGeometry(1.35 + i * 0.55, 0.045, 6, 28),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfacc15 : 0xf97316,
        transparent: true,
        opacity: 0.72 - i * 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sr.rotation.x = Math.PI / 2;
    sr.position.y = 0.25 + i * 0.75;
    auraGroup.add(sr);
    soundRings.push(sr);
  }

  // 3. Supreme Sun God Awakening Corona ([V])
  const sunCoronaGroup = new THREE.Group();
  sunCoronaGroup.position.set(0, 1.75, -0.35);
  sunCoronaGroup.visible = false;
  root.add(sunCoronaGroup);

  const coronaRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.12, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    }),
  );
  sunCoronaGroup.add(coronaRing);

  for (let i = 0; i < 12; i++) {
    const ray = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1.15, 5),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xff4500 }),
    );
    const ang = (i / 12) * Math.PI * 2;
    ray.position.set(Math.cos(ang) * 2.55, Math.sin(ang) * 2.55, 0);
    ray.rotation.z = ang - Math.PI / 2;
    sunCoronaGroup.add(ray);
  }

  return {
    root,
    batPivot,
    batMesh,
    auraGroup,
    drumNotes,
    soundRings,
    sunCoronaGroup,
    goldMat,
    runeMat,
  };
}

export function createSaitamaRig(
  rig: CharacterRig,
  maxAnisotropy: number,
): SaitamaRig {
  const root = new THREE.Group();
  root.visible = false;
  rig.humanGroup.add(root);

  const suitYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.48,
    metalness: 0.08,
  });

  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x450a0a,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.25,
  });

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.35,
  });

  // 1. Glossy Red Glove Cuffs + Red Boots
  const cuffGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.34, 12);
  const leftGloveCuff = new THREE.Mesh(cuffGeo, gloveMat);
  leftGloveCuff.position.set(0, -0.35, 0);
  leftGloveCuff.visible = false;
  rig.leftElbowPivot.add(leftGloveCuff);

  const rightGloveCuff = new THREE.Mesh(cuffGeo, gloveMat);
  rightGloveCuff.position.set(0, -0.35, 0);
  rightGloveCuff.visible = false;
  rig.rightElbowPivot.add(rightGloveCuff);

  const bootGeo = new THREE.BoxGeometry(0.46, 0.52, 0.56);
  const leftBoot = new THREE.Mesh(bootGeo, gloveMat);
  leftBoot.position.set(0, -0.32, 0.04);
  leftBoot.visible = false;
  rig.leftKneePivot.add(leftBoot);

  const rightBoot = new THREE.Mesh(bootGeo, gloveMat);
  rightBoot.position.set(0, -0.32, 0.04);
  rightBoot.visible = false;
  rig.rightKneePivot.add(rightBoot);

  // 2. Dual CanvasTexture Face Patches on Bald Head (Normal goofy vs Serious sharp)
  const normalTex = createSaitamaFaceTexture(false, maxAnisotropy);
  const seriousTex = createSaitamaFaceTexture(true, maxAnisotropy);
  const faceGeo = new THREE.CylinderGeometry(0.422, 0.422, 0.57, 16, 1, true, -0.64, 1.28);

  const normalFacePatch = new THREE.Mesh(
    faceGeo,
    new THREE.MeshStandardMaterial({
      map: normalTex,
      roughness: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  normalFacePatch.visible = false;
  rig.head.add(normalFacePatch);

  const seriousFacePatch = new THREE.Mesh(
    faceGeo,
    new THREE.MeshStandardMaterial({
      map: seriousTex,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  seriousFacePatch.visible = false;
  rig.head.add(seriousFacePatch);

  // Glowing eye glint lines for Serious Mode [V]
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
  });
  const eyeGlintLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.035), glintMat);
  eyeGlintLeft.position.set(-0.15, 0.03, 0.44);
  eyeGlintLeft.visible = false;
  const eyeGlintRight = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.035), glintMat);
  eyeGlintRight.position.set(0.15, 0.03, 0.44);
  eyeGlintRight.visible = false;
  rig.head.add(eyeGlintLeft, eyeGlintRight);

  // 3. Articulated Multi-Segment White Cape billowing dynamically behind shoulders
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 2.02, -0.3);
  capeGroup.visible = false;
  root.add(capeGroup);

  const capeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.14,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });

  // Collar clasps
  const claspGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const claspL = new THREE.Mesh(claspGeo, beltMat);
  claspL.position.set(-0.42, 0.04, 0.18);
  const claspR = new THREE.Mesh(claspGeo, beltMat);
  claspR.position.set(0.42, 0.04, 0.18);
  capeGroup.add(claspL, claspR);

  const capeSegments: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const w = 1.05 + i * 0.22;
    const h = 0.56;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), capeMat);
    seg.position.set(0, -0.25 - i * 0.46, -0.06 - i * 0.08);
    seg.rotation.x = 0.18 + i * 0.08;
    seg.castShadow = true;
    capeGroup.add(seg);
    capeSegments.push(seg);
  }

  // 4. Serious Mode White-Gold Blazing Aura ([V])
  const seriousAuraGroup = new THREE.Group();
  seriousAuraGroup.visible = false;
  root.add(seriousAuraGroup);

  const seriousAuraFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.45, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xfde047,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const ang = (i / 10) * Math.PI * 2;
    flame.userData = { angle: ang, radius: 1.05 + (i % 2) * 0.35, speed: 3.5 + i * 0.4 };
    flame.position.set(Math.cos(ang) * 1.1, 0.75, Math.sin(ang) * 1.1);
    seriousAuraGroup.add(flame);
    seriousAuraFlames.push(flame);
  }

  return {
    root,
    capeGroup,
    capeSegments,
    leftGloveCuff,
    rightGloveCuff,
    leftBoot,
    rightBoot,
    normalFacePatch,
    seriousFacePatch,
    eyeGlintLeft,
    eyeGlintRight,
    seriousAuraGroup,
    seriousAuraFlames,
    gloveMat,
    suitYellowMat,
    beltMat,
  };
}

export function syncSahurAppearance(
  rig: CharacterRig,
  sahurRig: SahurRig,
  active: boolean,
  awakened: boolean,
  busoActive: boolean,
): void {
  if (!active) {
    sahurRig.root.visible = false;
    sahurRig.batPivot.visible = false;
    sahurRig.sunCoronaGroup.visible = false;
    return;
  }

  sahurRig.root.visible = true;
  sahurRig.batPivot.visible = true;
  sahurRig.sunCoronaGroup.visible = awakened;

  rig.nikaRig.strawHatBack.visible = false;
  rig.nikaRig.baseHairGroup.visible = false;
  rig.nikaRig.g5HairGroup.visible = false;
  rig.nikaRig.g5Eyes.visible = false;

  // Radiant golden Sahur warrior tones
  rig.skinMat.color.setHex(0xfef08a);
  rig.skinMat.emissive.setHex(0xf59e0b);
  rig.skinMat.emissiveIntensity = awakened ? 1.15 : 0.65;
  rig.skinMat.roughness = 0.25;

  rig.nikaRig.vestMat.color.setHex(0xfbbf24);
  rig.nikaRig.vestMat.emissive.setHex(0xd97706);
  rig.nikaRig.vestMat.emissiveIntensity = awakened ? 1.0 : 0.55;

  rig.nikaRig.sleeveMat.color.setHex(0xf59e0b);
  rig.nikaRig.sleeveMat.emissive.setHex(0xb45309);
  rig.nikaRig.sleeveMat.emissiveIntensity = awakened ? 0.95 : 0.45;

  rig.nikaRig.shortsMat.color.setHex(0x991b1b);
  rig.nikaRig.shortsMat.emissive.setHex(0x7f1d1d);
  rig.nikaRig.shortsMat.emissiveIntensity = 0.35;

  rig.nikaRig.sashMat.color.setHex(0xfef08a);
  rig.nikaRig.sashMat.emissive.setHex(0xfacc15);
  rig.nikaRig.sashMat.emissiveIntensity = 0.9;

  if (!busoActive) {
    rig.leftArmMesh.material = sahurRig.goldMat;
    rig.rightArmMesh.material = sahurRig.goldMat;
    rig.leftFistMesh.material = sahurRig.goldMat;
    rig.rightFistMesh.material = sahurRig.goldMat;
  }

  rig.humanGroup.scale.setScalar(awakened ? 4.0 : 1.0);
  rig.busoAuraRing.visible = true;
  (rig.busoAuraRing.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15);
}

export function syncSaitamaAppearance(
  rig: CharacterRig,
  saitamaRig: SaitamaRig,
  active: boolean,
  seriousMode: boolean,
  busoActive: boolean,
): void {
  if (!active) {
    saitamaRig.root.visible = false;
    saitamaRig.capeGroup.visible = false;
    saitamaRig.leftGloveCuff.visible = false;
    saitamaRig.rightGloveCuff.visible = false;
    saitamaRig.leftBoot.visible = false;
    saitamaRig.rightBoot.visible = false;
    saitamaRig.normalFacePatch.visible = false;
    saitamaRig.seriousFacePatch.visible = false;
    saitamaRig.eyeGlintLeft.visible = false;
    saitamaRig.eyeGlintRight.visible = false;
    saitamaRig.seriousAuraGroup.visible = false;
    return;
  }

  saitamaRig.root.visible = true;
  saitamaRig.capeGroup.visible = true;
  saitamaRig.leftGloveCuff.visible = true;
  saitamaRig.rightGloveCuff.visible = true;
  saitamaRig.leftBoot.visible = true;
  saitamaRig.rightBoot.visible = true;
  saitamaRig.normalFacePatch.visible = !seriousMode;
  saitamaRig.seriousFacePatch.visible = seriousMode;
  saitamaRig.eyeGlintLeft.visible = seriousMode;
  saitamaRig.eyeGlintRight.visible = seriousMode;
  saitamaRig.seriousAuraGroup.visible = seriousMode;

  // Shiny bald head (hide Luffy hat & hair)
  rig.nikaRig.strawHatBack.visible = false;
  rig.nikaRig.baseHairGroup.visible = false;
  rig.nikaRig.g5HairGroup.visible = false;
  rig.nikaRig.g5Eyes.visible = false;

  // Yellow jumpsuit + black belt + glossy red gloves
  rig.skinMat.color.setHex(0xf6c89f);
  rig.skinMat.emissive.setHex(seriousMode ? 0xfef9c3 : 0x000000);
  rig.skinMat.emissiveIntensity = seriousMode ? 0.16 : 0;
  rig.skinMat.roughness = 0.42;

  rig.nikaRig.vestMat.color.setHex(0xfacc15);
  rig.nikaRig.vestMat.emissive.setHex(seriousMode ? 0xfef08a : 0x713f12);
  rig.nikaRig.vestMat.emissiveIntensity = seriousMode ? 0.38 : 0.08;

  rig.nikaRig.sleeveMat.color.setHex(0xfacc15);
  rig.nikaRig.sleeveMat.emissive.setHex(seriousMode ? 0xfef08a : 0x713f12);
  rig.nikaRig.sleeveMat.emissiveIntensity = seriousMode ? 0.35 : 0.08;

  rig.nikaRig.shortsMat.color.setHex(0xeab308);
  rig.nikaRig.shortsMat.emissive.setHex(0x000000);
  rig.nikaRig.shortsMat.emissiveIntensity = 0;

  rig.nikaRig.sashMat.color.setHex(0x111827);
  rig.nikaRig.sashMat.emissive.setHex(0x000000);
  rig.nikaRig.sashMat.emissiveIntensity = 0;

  if (!busoActive) {
    rig.leftArmMesh.material = saitamaRig.suitYellowMat;
    rig.rightArmMesh.material = saitamaRig.suitYellowMat;
    rig.leftFistMesh.material = saitamaRig.gloveMat;
    rig.rightFistMesh.material = saitamaRig.gloveMat;
  }

  rig.busoAuraRing.visible = busoActive || seriousMode;
  (rig.busoAuraRing.material as THREE.MeshBasicMaterial).color.setHex(
    seriousMode ? 0xfef08a : 0x9333ea,
  );
}

export function animateSahurAndSaitama(
  sahurRig: SahurRig,
  saitamaRig: SaitamaRig,
  equippedFruit: string | null,
  tWorld: number,
  speedRatio: number,
  swingRatio: number,
  seriousMode: boolean,
): void {
  if (equippedFruit === 'sahur' && sahurRig.root.visible) {
    for (let i = 0; i < sahurRig.drumNotes.length; i++) {
      const n = sahurRig.drumNotes[i];
      const ang = (n.userData.angle as number) + tWorld * 2.4;
      const r = n.userData.radius as number;
      const h = n.userData.height as number;
      n.position.set(
        Math.cos(ang) * r,
        h + Math.sin(tWorld * 4.5 + i) * 0.28,
        Math.sin(ang) * r,
      );
      n.rotation.y = -ang;
    }
    for (let i = 0; i < sahurRig.soundRings.length; i++) {
      const sr = sahurRig.soundRings[i];
      const s = 1 + Math.sin(tWorld * 6 + i * 1.3) * 0.14;
      sr.scale.set(s, s, 1);
      sr.rotation.z = tWorld * (i % 2 === 0 ? 2.5 : -2.5);
    }
    if (sahurRig.sunCoronaGroup.visible) {
      sahurRig.sunCoronaGroup.rotation.z = tWorld * 1.4;
    }
    // Giant bat swing arc during M1 / skills
    if (swingRatio > 0) {
      sahurRig.batPivot.rotation.set(
        0.45 - Math.sin(swingRatio * Math.PI) * 1.9,
        Math.sin(swingRatio * Math.PI) * 0.6,
        -0.22 - Math.sin(swingRatio * Math.PI) * 0.45,
      );
    } else {
      sahurRig.batPivot.rotation.set(0.45 + Math.sin(tWorld * 3) * 0.06, 0, -0.22);
    }
  }

  if (equippedFruit === 'saitama' && saitamaRig.root.visible) {
    // Dynamic multi-segment white cape physics flapping with speed & wind
    const windAmp = 0.18 + speedRatio * 0.42 + (seriousMode ? 0.16 : 0);
    for (let i = 0; i < saitamaRig.capeSegments.length; i++) {
      const seg = saitamaRig.capeSegments[i];
      const wave = Math.sin(tWorld * (9 + speedRatio * 8) - i * 0.75) * (0.09 + i * 0.05);
      seg.rotation.x = 0.22 + speedRatio * (0.38 + i * 0.12) + wave;
      seg.position.z = -0.06 - i * (0.08 + speedRatio * 0.26) - wave * 0.12;
      seg.position.y = -0.25 - i * (0.46 - speedRatio * 0.14);
      seg.rotation.z = Math.cos(tWorld * 6.5 - i * 0.6) * windAmp * 0.22;
    }

    if (saitamaRig.seriousAuraGroup.visible) {
      for (let i = 0; i < saitamaRig.seriousAuraFlames.length; i++) {
        const fl = saitamaRig.seriousAuraFlames[i];
        const ang = (fl.userData.angle as number) + tWorld * 2.2;
        const r = fl.userData.radius as number;
        const spd = fl.userData.speed as number;
        fl.position.set(
          Math.cos(ang) * r,
          0.65 + ((tWorld * spd + i * 0.35) % 1.4),
          Math.sin(ang) * r,
        );
        const s = 0.8 + Math.sin(tWorld * 14 + i) * 0.28;
        fl.scale.set(s, 1.0 + Math.cos(tWorld * 12 + i) * 0.35, s);
      }
    }
  }
}
