import * as THREE from 'three';

export interface DragonSegmentMeta {
  group: THREE.Group;
  baseY: number;
  baseZ: number;
  radius: number;
}

export interface DragonRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  lowerJawPivot: THREE.Group;
  throatFireball: THREE.Mesh;
  throatGlowMat: THREE.MeshStandardMaterial;
  mouthMuzzleAnchor: THREE.Object3D;
  tailTipAnchor: THREE.Object3D;
  tailPlumeGroup: THREE.Group;
  whiskers: [THREE.Group, THREE.Group];
  maneSpikes: THREE.Mesh[];
  segments: DragonSegmentMeta[];
  legs: THREE.Group[];
  ankleFlames: THREE.Group[];
  flameClouds: THREE.Group[];
  mouthOpenAmount: number;
  // Head-leading trail / path-history state (world-space)
  positionHistory: THREE.Vector3[];
  headPos: THREE.Vector3;
  headDir: THREE.Vector3;
  headRoll: number;
  idleBlend: number;
  idlePhase: number;
  idleBaseYaw: number;
  trailInitialized: boolean;
}

export interface DragonAnimateOptions {
  time: number;
  dt: number;
  anchorPos: THREE.Vector3;
  yaw: number;
  isMoving: boolean;
  isAiming: boolean;
  aimDir?: THREE.Vector3;
  mouthOpenTarget: number;
  throatChargeRatio: number;
  isKinematics?: boolean;
  isCycloneSpin?: boolean;
}

const SEGMENT_COUNT = 30;
const SEGMENT_SPACING = 0.78;
const NECK_START_Z = 2.45;
const HISTORY_CAPACITY = 320;
const SAMPLE_STEP = 0.22;
const NECK_SOCKET_OFFSET = 0.68;

// Pre-allocated math temporaries (zero per-frame GC allocations)
const _targetHeadPos = new THREE.Vector3();
const _prevHeadPos = new THREE.Vector3();
const _prevHeadDir = new THREE.Vector3();
const _vel = new THREE.Vector3();
const _desiredDir = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _neckSocket = new THREE.Vector3();
const _stepPoint = new THREE.Vector3();
const _prevJoint = new THREE.Vector3();
const _segWalkA = new THREE.Vector3();
const _segWalkB = new THREE.Vector3();
const _candPos = new THREE.Vector3();
const _lockedPos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3();

/**
 * Computes muscular Eastern Dragon torso radius profile across 30 segments:
 * swells across neck/chest (seg 2..7), then tapers gracefully to a whip-like tail (seg 29).
 */
function getBodyRadius(index: number): number {
  const t = index / (SEGMENT_COUNT - 1);
  if (t < 0.16) {
    // Neck into broad muscular chest
    const u = t / 0.16;
    return THREE.MathUtils.lerp(0.84, 1.18, Math.sin(u * Math.PI * 0.5));
  }
  // Smooth continuous taper from chest (1.18) down to tail tip (0.14)
  const u = (t - 0.16) / 0.84;
  return THREE.MathUtils.lerp(1.18, 0.14, Math.pow(u, 0.82));
}

export function createDragonModel(): DragonRig {
  const root = new THREE.Group();

  // ==================== SHARED PBR MATERIALS ====================
  const crimsonScaleMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x3b0707,
    emissiveIntensity: 0.22,
    roughness: 0.36,
    metalness: 0.28,
  });

  const deepCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0x2a0505,
    emissiveIntensity: 0.2,
    roughness: 0.44,
    metalness: 0.22,
  });

  const paleBellyMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x713f12,
    emissiveIntensity: 0.15,
    roughness: 0.48,
    metalness: 0.12,
  });

  const antlerGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    metalness: 0.84,
    roughness: 0.18,
  });

  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfacc15,
    emissiveIntensity: 2.1,
    roughness: 0.1,
  });

  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.2,
  });

  const fangMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.1,
  });

  const throatGlowMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff3300,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const spineFlameMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xff5500,
    emissiveIntensity: 1.15,
    roughness: 0.22,
  });

  const maneOuterMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xea580c,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  const maneInnerMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf97316,
    emissiveIntensity: 1.2,
    roughness: 0.18,
  });

  const whiskerMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    metalness: 0.45,
    roughness: 0.25,
  });

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.82,
    roughness: 0.35,
  });

  // ==================== 1. SCULPTED FIERCE DRAGON HEAD (45+ PARTS) ====================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 3.05, NECK_START_Z + 1.85);
  root.add(headGroup);

  // (1) Main Tapered Cranium
  const craniumGeo = new THREE.CylinderGeometry(0.84, 1.04, 1.85, 8);
  craniumGeo.rotateX(Math.PI / 2);
  const cranium = new THREE.Mesh(craniumGeo, crimsonScaleMat);
  cranium.scale.set(1.12, 0.88, 1.0);
  cranium.position.set(0, 0.12, -0.15);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // (2-3) Sculpted Cheek / Jaw Armor Plates
  const cheekGeo = new THREE.ConeGeometry(0.42, 1.35, 5);
  cheekGeo.rotateX(-Math.PI / 2);
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(cheekGeo, deepCrimsonMat);
    cheek.position.set(side * 0.95, -0.08, -0.2);
    cheek.rotation.y = side * 0.28;
    cheek.castShadow = true;
    headGroup.add(cheek);
  }

  // (4-5) Angry Armored Brow Ridges
  const browBridgeGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.05, 6);
  browBridgeGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1] as const) {
    const brow = new THREE.Mesh(browBridgeGeo, crimsonScaleMat);
    brow.position.set(side * 0.62, 0.56, 0.42);
    brow.rotation.z = side * -0.32;
    brow.rotation.y = side * -0.12;
    headGroup.add(brow);
  }

  // (6) Elongated Upper Snout (beveled 6-sided tapered cylinder)
  const upperSnoutGeo = new THREE.CylinderGeometry(0.44, 0.78, 1.85, 6);
  upperSnoutGeo.rotateX(Math.PI / 2);
  const upperSnout = new THREE.Mesh(upperSnoutGeo, crimsonScaleMat);
  upperSnout.scale.set(1.06, 0.78, 1.0);
  upperSnout.position.set(0, 0.08, 1.45);
  upperSnout.castShadow = true;
  headGroup.add(upperSnout);

  // (7) Flared Snout Tip / Muzzle Cap
  const snoutTipGeo = new THREE.ConeGeometry(0.52, 0.88, 6);
  snoutTipGeo.rotateX(Math.PI / 2);
  const snoutTip = new THREE.Mesh(snoutTipGeo, crimsonScaleMat);
  snoutTip.scale.set(1.04, 0.76, 1.0);
  snoutTip.position.set(0, 0.08, 2.55);
  headGroup.add(snoutTip);

  // (8-9) Nasal Ridge Crest & Tip Horn
  const nasalCrestGeo = new THREE.ConeGeometry(0.24, 1.45, 5);
  nasalCrestGeo.rotateX(Math.PI / 2);
  const nasalCrest = new THREE.Mesh(nasalCrestGeo, deepCrimsonMat);
  nasalCrest.position.set(0, 0.48, 1.35);
  headGroup.add(nasalCrest);

  const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 5), antlerGoldMat);
  noseHorn.position.set(0, 0.46, 2.38);
  noseHorn.rotation.x = 0.45;
  headGroup.add(noseHorn);

  // (10-11) Flared Nostrils
  const nostrilGeo = new THREE.TorusGeometry(0.11, 0.045, 6, 10);
  for (const side of [-1, 1] as const) {
    const nostril = new THREE.Mesh(nostrilGeo, deepCrimsonMat);
    nostril.position.set(side * 0.27, 0.25, 2.35);
    nostril.rotation.y = side * 0.55;
    headGroup.add(nostril);
  }

  // (12-13) Glowing Red Inner Mouth & Throat Cavity (emissive: 0xff3300)
  const palate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.56, 1.55, 6),
    throatGlowMat,
  );
  palate.rotation.x = Math.PI / 2;
  palate.scale.set(0.95, 1.0, 0.35);
  palate.position.set(0, -0.1, 1.25);
  headGroup.add(palate);

  const innerThroat = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), throatGlowMat);
  innerThroat.position.set(0, -0.06, 0.45);
  headGroup.add(innerThroat);

  // (14) Throat Charge Fireball (glows & swells inside open jaws during Z / C)
  const throatFireball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.45, 1),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xff5500,
      emissiveIntensity: 2.2,
      roughness: 0.1,
      transparent: true,
      opacity: 0.95,
    }),
  );
  throatFireball.position.set(0, -0.14, 1.45);
  throatFireball.visible = false;
  headGroup.add(throatFireball);

  const mouthMuzzleAnchor = new THREE.Object3D();
  mouthMuzzleAnchor.position.set(0, -0.12, 2.65);
  headGroup.add(mouthMuzzleAnchor);

  // (15-18) 4 Upper White Sharp Fangs (pointing downward from upper jaw)
  const bigFangGeo = new THREE.ConeGeometry(0.085, 0.46, 5);
  const smallFangGeo = new THREE.ConeGeometry(0.065, 0.34, 5);
  const upperFangSpots: Array<[number, number, boolean]> = [
    [-0.36, 2.15, true],
    [0.36, 2.15, true],
    [-0.48, 1.48, false],
    [0.48, 1.48, false],
  ];
  for (const [fx, fz, big] of upperFangSpots) {
    const fang = new THREE.Mesh(big ? bigFangGeo : smallFangGeo, fangMat);
    fang.position.set(fx, -0.22, fz);
    fang.rotation.x = Math.PI + 0.12;
    headGroup.add(fang);
  }

  // (19-25) Articulated Lower Jaw Pivot + Chin Spike + 4 Lower Fangs (total 8 fangs!)
  const lowerJawPivot = new THREE.Group();
  lowerJawPivot.position.set(0, -0.24, 0.35);
  headGroup.add(lowerJawPivot);

  const lowerJawGeo = new THREE.CylinderGeometry(0.32, 0.62, 1.72, 6);
  lowerJawGeo.rotateX(Math.PI / 2);
  const lowerJawMesh = new THREE.Mesh(lowerJawGeo, crimsonScaleMat);
  lowerJawMesh.scale.set(1.0, 0.65, 1.0);
  lowerJawMesh.position.set(0, -0.1, 0.95);
  lowerJawMesh.castShadow = true;
  lowerJawPivot.add(lowerJawMesh);

  const lowerJawPlateGeo = new THREE.CylinderGeometry(0.24, 0.48, 1.5, 6);
  lowerJawPlateGeo.rotateX(Math.PI / 2);
  const lowerJawPlate = new THREE.Mesh(lowerJawPlateGeo, paleBellyMat);
  lowerJawPlate.scale.set(1.0, 0.45, 1.0);
  lowerJawPlate.position.set(0, -0.24, 0.92);
  lowerJawPivot.add(lowerJawPlate);

  const lowerTongue = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 1.3, 5),
    throatGlowMat,
  );
  lowerTongue.rotation.x = Math.PI / 2;
  lowerTongue.scale.set(1.0, 1.0, 0.35);
  lowerTongue.position.set(0, 0.04, 0.95);
  lowerJawPivot.add(lowerTongue);

  const chinSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 5), paleBellyMat);
  chinSpike.rotation.x = Math.PI / 2 + 0.35;
  chinSpike.position.set(0, -0.28, 1.85);
  lowerJawPivot.add(chinSpike);

  const lowerFangSpots: Array<[number, number, boolean]> = [
    [-0.28, 1.62, true],
    [0.28, 1.62, true],
    [-0.4, 1.0, false],
    [0.4, 1.0, false],
  ];
  for (const [fx, fz, big] of lowerFangSpots) {
    const fang = new THREE.Mesh(big ? bigFangGeo : smallFangGeo, fangMat);
    fang.position.set(fx, 0.14, fz);
    fang.rotation.x = -0.14;
    lowerJawPivot.add(fang);
  }

  // (26-29) Fierce Narrow Slanted Glowing Yellow Eyes + Vertical Slit Pupils
  for (const side of [-1, 1] as const) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.72, 0.34, 0.68);
    eyeGroup.rotation.y = side * 0.36;
    eyeGroup.rotation.z = side * -0.26;

    const eyeLens = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), eyeGlowMat);
    eyeLens.scale.set(0.55, 0.42, 1.55);

    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.19, 0.07), pupilMat);
    pupil.position.set(side * 0.06, 0, 0.06);
    pupil.rotation.y = Math.PI / 2;

    eyeGroup.add(eyeLens, pupil);
    headGroup.add(eyeGroup);
  }

  // (30-35) Pair of Sweeping Fiery Eyebrows (3 layered sharp flame cones per side)
  const browSpikeGeo = new THREE.ConeGeometry(0.14, 0.85, 5);
  for (const side of [-1, 1] as const) {
    for (let b = 0; b < 3; b++) {
      const browFlame = new THREE.Mesh(browSpikeGeo, b === 1 ? maneInnerMat : spineFlameMat);
      browFlame.position.set(
        side * (0.64 + b * 0.11),
        0.64 + b * 0.12,
        0.38 - b * 0.3,
      );
      browFlame.rotation.x = -0.95 - b * 0.15;
      browFlame.rotation.z = side * (-0.38 - b * 0.14);
      browFlame.scale.setScalar(1.0 - b * 0.14);
      headGroup.add(browFlame);
    }
  }

  // (36-45) Pair of Golden Stag Antlers (metalness > 0.8, 3 sharp backward-curving branches each)
  for (const side of [-1, 1] as const) {
    const antlerGroup = new THREE.Group();
    antlerGroup.position.set(side * 0.56, 0.65, -0.35);

    // Sculpted base collar
    const baseCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.32, 7),
      antlerGoldMat,
    );
    baseCollar.rotation.x = -0.35;
    baseCollar.rotation.z = side * -0.25;
    antlerGroup.add(baseCollar);

    // Sweeping main antler beam via CatmullRomCurve3 + TubeGeometry
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.45, 0.95, -0.75),
      new THREE.Vector3(side * 0.82, 1.85, -1.95),
      new THREE.Vector3(side * 0.68, 2.55, -3.25),
    ]);
    const mainTube = new THREE.Mesh(
      new THREE.TubeGeometry(mainCurve, 14, 0.13, 7, false),
      antlerGoldMat,
    );
    mainTube.castShadow = true;
    antlerGroup.add(mainTube);

    // Branch 1 (Lower forward-outward tine curving back)
    const branch1Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.38, 0.78, -0.6),
      new THREE.Vector3(side * 0.95, 1.35, -0.95),
      new THREE.Vector3(side * 1.15, 1.85, -1.55),
    ]);
    antlerGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(branch1Curve, 8, 0.085, 6, false), antlerGoldMat),
    );
    const tip1 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.45, 6), antlerGoldMat);
    tip1.position.set(side * 1.19, 1.98, -1.72);
    tip1.rotation.x = -0.65;
    tip1.rotation.z = side * -0.28;
    antlerGroup.add(tip1);

    // Branch 2 (Middle sweeping dorsal prong)
    const branch2Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.68, 1.55, -1.48),
      new THREE.Vector3(side * 0.35, 2.25, -2.05),
      new THREE.Vector3(side * 0.25, 2.75, -2.65),
    ]);
    antlerGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(branch2Curve, 8, 0.08, 6, false), antlerGoldMat),
    );
    const tip2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 6), antlerGoldMat);
    tip2.position.set(side * 0.22, 2.9, -2.82);
    tip2.rotation.x = -0.75;
    antlerGroup.add(tip2);

    // Branch 3 (Upper crown rear tip)
    const tip3 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 6), antlerGoldMat);
    tip3.position.set(side * 0.62, 2.72, -3.52);
    tip3.rotation.x = -0.95;
    tip3.rotation.z = side * 0.12;
    antlerGroup.add(tip3);

    headGroup.add(antlerGroup);
  }

  // (46-61) 16-Piece Layered Flame Mane around Head & Neck Collar
  const maneSpikes: THREE.Mesh[] = [];
  const maneGeoOuter = new THREE.ConeGeometry(0.32, 1.65, 5);
  const maneGeoInner = new THREE.ConeGeometry(0.24, 1.35, 5);
  for (let m = 0; m < 16; m++) {
    const isInner = m % 2 === 1;
    const angle = (m / 16) * Math.PI * 2;
    const ringR = isInner ? 0.92 : 1.08;
    const spike = new THREE.Mesh(
      isInner ? maneGeoInner : maneGeoOuter,
      isInner ? maneInnerMat : maneOuterMat,
    );
    spike.position.set(
      Math.sin(angle) * ringR,
      Math.cos(angle) * ringR * 0.88 + 0.08,
      -0.95 - (isInner ? 0.15 : 0),
    );
    // Fan outward and backward around the neck
    spike.rotation.order = 'YXZ';
    spike.rotation.z = -angle;
    spike.rotation.x = -0.95 - (isInner ? 0.15 : 0);
    headGroup.add(spike);
    maneSpikes.push(spike);
  }

  // (62-63) 2 Long Flowing Dragon Whiskers (TubeGeometry + CatmullRomCurve3)
  const whiskers: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const wPivot = new THREE.Group();
    wPivot.position.set(side * 0.46, 0.04, 2.08);

    const wCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.85, 0.25, 0.55),
      new THREE.Vector3(side * 1.65, -0.15, -0.35),
      new THREE.Vector3(side * 2.05, 0.32, -1.65),
      new THREE.Vector3(side * 1.85, -0.18, -3.15),
    ]);
    const wMesh = new THREE.Mesh(
      new THREE.TubeGeometry(wCurve, 22, 0.055, 6, false),
      whiskerMat,
    );
    const wTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.35, 5), whiskerMat);
    wTip.position.set(side * 1.82, -0.22, -3.32);
    wTip.rotation.x = -Math.PI / 2;
    wPivot.add(wMesh, wTip);

    headGroup.add(wPivot);
    whiskers.push(wPivot);
  }

  // ==================== 2. 30-SEGMENT TAPERED SERPENTINE BODY ====================
  const segments: DragonSegmentMeta[] = [];
  const spineGeoBase = new THREE.ConeGeometry(1, 1, 5);

  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const segGroup = new THREE.Group();
    const rFront = getBodyRadius(i);
    const rBack = getBodyRadius(Math.min(SEGMENT_COUNT - 1, i + 1));
    const segLen = SEGMENT_SPACING * 1.26; // Overlap keeps body continuous during wave undulation

    // Sculpted 8-sided muscular torso shell
    const torsoGeo = new THREE.CylinderGeometry(rFront, rBack, segLen, 8);
    torsoGeo.rotateX(Math.PI / 2);
    const torsoMesh = new THREE.Mesh(torsoGeo, i % 3 === 0 ? deepCrimsonMat : crimsonScaleMat);
    torsoMesh.scale.set(1.06, 0.92, 1.0);
    torsoMesh.castShadow = true;
    segGroup.add(torsoMesh);

    // Pale-Yellow Overlapping Ventral Belly Scale Plate
    const bellyPlateGeo = new THREE.CylinderGeometry(
      rFront * 0.86,
      rBack * 0.86,
      segLen * 0.9,
      6,
      1,
      false,
      -Math.PI * 0.42,
      Math.PI * 0.84,
    );
    bellyPlateGeo.rotateX(Math.PI / 2);
    const bellyPlate = new THREE.Mesh(bellyPlateGeo, paleBellyMat);
    bellyPlate.position.y = -rFront * 0.16;
    segGroup.add(bellyPlate);

    // Lateral armored rib ridge on muscular chest & mid-body
    if (i >= 2 && i <= 16 && i % 2 === 0) {
      for (const side of [-1, 1] as const) {
        const rib = new THREE.Mesh(
          new THREE.ConeGeometry(rFront * 0.18, rFront * 0.68, 4),
          deepCrimsonMat,
        );
        rib.position.set(side * rFront * 0.92, 0.05, 0);
        rib.rotation.z = side * -1.15;
        rib.rotation.x = -0.35;
        segGroup.add(rib);
      }
    }

    // Glowing Orange Sharp Dorsal Spine Fin running from neck to tail
    const finRadius = Math.max(0.08, rFront * 0.24);
    const finHeight = Math.max(0.35, rFront * 1.08);
    const dorsalFin = new THREE.Mesh(spineGeoBase, spineFlameMat);
    dorsalFin.scale.set(finRadius * 0.65, finHeight, finRadius * 1.35);
    dorsalFin.position.set(0, rFront * 0.86 + finHeight * 0.34, -0.08);
    dorsalFin.rotation.x = -0.46;
    segGroup.add(dorsalFin);

    const baseY = 2.95 - (i / SEGMENT_COUNT) * 0.35;
    const baseZ = NECK_START_Z - i * SEGMENT_SPACING;
    segGroup.position.set(0, baseY, baseZ);
    root.add(segGroup);
    segments.push({ group: segGroup, baseY, baseZ, radius: rFront });
  }

  // Blazing Multi-Layered Tail Flame Plume on Segment 29
  const tailPlumeGroup = new THREE.Group();
  tailPlumeGroup.position.set(0, 0.05, -0.48);
  segments[SEGMENT_COUNT - 1].group.add(tailPlumeGroup);

  const tailCoreFlame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.75, 6), maneInnerMat);
  tailCoreFlame.rotation.x = -Math.PI / 2;
  tailCoreFlame.position.z = -1.25;
  tailPlumeGroup.add(tailCoreFlame);

  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2;
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.1, 5), maneOuterMat);
    tongue.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, -0.95);
    tongue.rotation.order = 'YXZ';
    tongue.rotation.x = -Math.PI / 2 + Math.sin(a) * 0.28;
    tongue.rotation.y = Math.cos(a) * 0.28;
    tailPlumeGroup.add(tongue);
  }

  const tailTipAnchor = new THREE.Object3D();
  tailTipAnchor.position.set(0, 0, -2.1);
  tailPlumeGroup.add(tailTipAnchor);

  // ==================== 3. FOUR MUSCULAR CLAWED LEGS + ANKLE FLAMES ====================
  const legs: THREE.Group[] = [];
  const ankleFlames: THREE.Group[] = [];

  const makeDragonLeg = (side: -1 | 1, isFront: boolean): THREE.Group => {
    const legRoot = new THREE.Group();
    const scale = isFront ? 1.05 : 0.94;

    // Shoulder / Hip Muscle Cap
    const shoulderCap = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.48 * scale, 1),
      crimsonScaleMat,
    );
    legRoot.add(shoulderCap);

    // Muscular Upper Thigh
    const upperLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36 * scale, 0.27 * scale, 1.32 * scale, 7),
      crimsonScaleMat,
    );
    upperLeg.position.set(side * 0.42, -0.45, -0.1);
    upperLeg.rotation.z = side * 0.62;
    upperLeg.rotation.x = 0.25;
    upperLeg.castShadow = true;
    legRoot.add(upperLeg);

    // Elbow / Knee Pivot & Joint
    const kneePos = new THREE.Vector3(side * 0.78, -0.94, -0.22);
    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 * scale, 8, 8),
      deepCrimsonMat,
    );
    kneeJoint.position.copy(kneePos);
    legRoot.add(kneeJoint);

    // Bent Forearm / Shin angled forward like gripping claws
    const shinPivot = new THREE.Group();
    shinPivot.position.copy(kneePos);
    legRoot.add(shinPivot);

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25 * scale, 0.19 * scale, 1.18 * scale, 7),
      crimsonScaleMat,
    );
    shin.position.set(side * 0.08, -0.48, 0.36);
    shin.rotation.x = -0.62;
    shin.rotation.z = side * -0.15;
    shin.castShadow = true;
    shinPivot.add(shin);

    // Ankle Flame Collar (cluster of small flames wrapping wrist/ankle)
    const anklePos = new THREE.Vector3(side * 0.16, -0.95, 0.72);
    const flameCollar = new THREE.Group();
    flameCollar.position.copy(anklePos);
    for (let fl = 0; fl < 5; fl++) {
      const ang = (fl / 5) * Math.PI * 2;
      const fCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.11 * scale, 0.56 * scale, 4),
        fl % 2 === 0 ? spineFlameMat : maneInnerMat,
      );
      fCone.position.set(Math.cos(ang) * 0.18, 0.12, Math.sin(ang) * 0.18);
      fCone.rotation.x = -0.35 + Math.sin(ang) * 0.32;
      fCone.rotation.z = -Math.cos(ang) * 0.38;
      flameCollar.add(fCone);
    }
    shinPivot.add(flameCollar);
    ankleFlames.push(flameCollar);

    // Sculpted Paw + 4 Splayed Metallic Golden Talons
    const pawGroup = new THREE.Group();
    pawGroup.position.copy(anklePos);
    shinPivot.add(pawGroup);

    const palm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.3 * scale, 0.24 * scale, 6),
      deepCrimsonMat,
    );
    palm.position.set(0, -0.08, 0.12);
    pawGroup.add(palm);

    // 3 Forward Splayed Claws + 1 Inner Dewclaw = 4 sharp golden talons
    const clawSpecs: Array<{ x: number; y: number; z: number; yaw: number; pitch: number; len: number }> = [
      { x: -0.22 * scale, y: -0.14, z: 0.36 * scale, yaw: -0.38, pitch: 1.74, len: 0.54 * scale },
      { x: 0, y: -0.14, z: 0.42 * scale, yaw: 0, pitch: 1.78, len: 0.6 * scale },
      { x: 0.22 * scale, y: -0.14, z: 0.36 * scale, yaw: 0.38, pitch: 1.74, len: 0.54 * scale },
      { x: -side * 0.28 * scale, y: -0.1, z: 0.02, yaw: -side * 1.15, pitch: 1.68, len: 0.44 * scale },
    ];
    for (const c of clawSpecs) {
      const talon = new THREE.Mesh(
        new THREE.ConeGeometry(0.068 * scale, c.len, 5),
        antlerGoldMat,
      );
      talon.position.set(c.x, c.y, c.z);
      talon.rotation.order = 'YXZ';
      talon.rotation.y = c.yaw;
      talon.rotation.x = c.pitch;
      pawGroup.add(talon);
    }

    return legRoot;
  };

  // Mount Front Legs on Chest Segment 4 & Rear Legs on Hip Segment 15
  const legMounts: Array<{ segIdx: number; isFront: boolean }> = [
    { segIdx: 4, isFront: true },
    { segIdx: 15, isFront: false },
  ];
  for (const mount of legMounts) {
    const segMeta = segments[mount.segIdx];
    for (const side of [-1, 1] as const) {
      const leg = makeDragonLeg(side, mount.isFront);
      leg.position.set(side * (segMeta.radius * 0.85), -segMeta.radius * 0.25, 0);
      segMeta.group.add(leg);
      legs.push(leg);
    }
  }

  // ==================== 4. KAIDO-STYLE FLAME CLOUDS (HOMURAGUMO) ====================
  const flameClouds: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const cloud = new THREE.Group();
    cloud.position.set(side * 1.55, 0.55, 0);
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.45 - p * 0.06, 1),
        cloudMat,
      );
      puff.position.set(side * p * 0.35, Math.sin(p * 1.4) * 0.22, -p * 0.55);
      cloud.add(puff);
    }
    segments[4].group.add(cloud);
    flameClouds.push(cloud);
  }

  const positionHistory: THREE.Vector3[] = [];
  for (let i = 0; i < HISTORY_CAPACITY; i++) {
    positionHistory.push(new THREE.Vector3(0, 3.05, NECK_START_Z - i * SAMPLE_STEP));
  }

  return {
    root,
    headGroup,
    lowerJawPivot,
    throatFireball,
    throatGlowMat,
    mouthMuzzleAnchor,
    tailTipAnchor,
    tailPlumeGroup,
    whiskers: [whiskers[0], whiskers[1]],
    maneSpikes,
    segments,
    legs,
    ankleFlames,
    flameClouds,
    mouthOpenAmount: 0,
    positionHistory,
    headPos: new THREE.Vector3(0, 3.05, NECK_START_Z + 1.85),
    headDir: new THREE.Vector3(0, 0, 1),
    headRoll: 0,
    idleBlend: 0,
    idlePhase: 0,
    idleBaseYaw: 0,
    trailInitialized: false,
  };
}

/**
 * Solves and locks all 30 body segments along `rig.positionHistory` from `_neckSocket`,
 * orienting each segment (`lookAt`) directly into its preceding segment with fixed spacing.
 */
function solveDragonSpineAlongHistory(rig: DragonRig, time: number): void {
  _neckSocket.copy(rig.headPos).addScaledVector(rig.headDir, -NECK_SOCKET_OFFSET);
  _prevJoint.copy(_neckSocket);

  let hIdx = 0;
  const segStart = _segWalkA.copy(_neckSocket);
  const segEnd = _segWalkB.copy(rig.positionHistory[0]);
  let segRem = segStart.distanceTo(segEnd);

  for (let i = 0; i < rig.segments.length; i++) {
    let need = SEGMENT_SPACING;
    while (need > segRem && hIdx < HISTORY_CAPACITY - 1) {
      need -= segRem;
      segStart.copy(segEnd);
      hIdx++;
      segEnd.copy(rig.positionHistory[hIdx]);
      segRem = segStart.distanceTo(segEnd);
    }

    if (segRem > 1e-5 && need <= segRem) {
      const frac = need / segRem;
      _candPos.lerpVectors(segStart, segEnd, frac);
      segStart.copy(_candPos);
      segRem -= need;
    } else {
      _candPos.copy(segEnd);
    }

    // Strict joint lock: fixed SEGMENT_SPACING regardless of turn sharpness or flight speed
    _dir.subVectors(_prevJoint, _candPos);
    const dSq = _dir.lengthSq();
    if (dSq < 1e-6) {
      _dir.copy(rig.headDir);
    } else {
      _dir.divideScalar(Math.sqrt(dSq));
    }
    _lockedPos.copy(_prevJoint).addScaledVector(_dir, -SEGMENT_SPACING);

    const seg = rig.segments[i];
    seg.group.position.copy(_lockedPos);

    // Prevent gimbal flip during steep vertical climbs or meteor dives
    if (Math.abs(_dir.y) > 0.94) {
      _up.set(0, 0, _dir.y > 0 ? -1 : 1);
    } else {
      _up.set(0, 1, 0);
    }
    seg.group.up.copy(_up);
    seg.group.lookAt(_prevJoint);

    // Subtle organic spine roll ripple
    seg.group.rotateZ(Math.sin(time * 4.5 - i * 0.25) * 0.08);

    _prevJoint.copy(_lockedPos);
  }
}

/**
 * Seeds the Dragon's world-space path history cleanly behind the head at `anchorPos`
 * (called on Dragon transformation or long teleport).
 */
export function resetDragonPath(rig: DragonRig, anchorPos: THREE.Vector3, yaw: number): void {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const rightX = cosY;
  const rightZ = -sinY;

  rig.headDir.set(sinY, 0, cosY).normalize();
  rig.headPos.set(anchorPos.x, anchorPos.y + 3.15, anchorPos.z);
  rig.headRoll = 0;
  rig.idleBlend = 0;
  rig.idlePhase = 0;
  rig.idleBaseYaw = yaw;
  rig.trailInitialized = true;

  _neckSocket.copy(rig.headPos).addScaledVector(rig.headDir, -NECK_SOCKET_OFFSET);

  for (let i = 0; i < HISTORY_CAPACITY; i++) {
    const dist = (i + 1) * SAMPLE_STEP;
    const wave = Math.sin(dist * 0.35) * 1.1;
    const bob = Math.cos(dist * 0.32) * 0.35;
    rig.positionHistory[i].set(
      _neckSocket.x - sinY * dist + rightX * wave,
      _neckSocket.y + bob,
      _neckSocket.z - cosY * dist + rightZ * wave,
    );
  }

  _lookTarget.copy(rig.headPos).add(rig.headDir);
  rig.headGroup.position.copy(rig.headPos);
  rig.headGroup.up.set(0, 1, 0);
  rig.headGroup.lookAt(_lookTarget);
  solveDragonSpineAlongHistory(rig, 0);
}

export function animateDragonModel(rig: DragonRig, opts: DragonAnimateOptions): void {
  const {
    time,
    dt,
    anchorPos,
    yaw,
    isMoving,
    isAiming,
    aimDir,
    mouthOpenTarget,
    throatChargeRatio,
    isKinematics,
    isCycloneSpin,
  } = opts;

  // Initialize or reset path cleanly on transform / sudden island teleport
  if (!rig.trailInitialized || rig.headPos.distanceToSquared(anchorPos) > 1600) {
    resetDragonPath(rig, anchorPos, yaw);
  }

  // 1. Blend between Active Flight Undulation and Idle Figure-8 Sky Coiling
  const targetIdle = isMoving || isKinematics || isCycloneSpin ? 0 : 1;
  rig.idleBlend = THREE.MathUtils.damp(rig.idleBlend, targetIdle, 3.8, dt);
  rig.idlePhase += dt * (1.65 * rig.idleBlend + 0.35 * (1 - rig.idleBlend));

  if (isMoving && !isKinematics && !isCycloneSpin) {
    // Track latest flight heading smoothly as orientation base for the idle figure-8
    let yawDiff = yaw - rig.idleBaseYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    rig.idleBaseYaw += yawDiff * Math.min(1, dt * 6);
  }

  // Active flight subtle S-swim lead so even straight lines trace a natural wave
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const rx = cosY;
  const rz = -sinY;

  if (isCycloneSpin) {
    // [F] Dragon Cyclone: Continuous flat horizontal spiral around anchorPos (around vertical Y axis)
    const spinAng = time * 6.6;
    const spinRadius = 5.8;
    _targetHeadPos.set(
      anchorPos.x + Math.cos(spinAng) * spinRadius,
      anchorPos.y + 3.05 + Math.sin(time * 4.5) * 0.28,
      anchorPos.z + Math.sin(spinAng) * spinRadius,
    );
  } else {
    const swimLat = Math.sin(time * 4.6) * 0.95;
    const swimVert = Math.cos(time * 3.8) * 0.38;

    // Idle figure-8 orbit around anchorPos so head continuously swims and coils the 30-segment body
    const lx = Math.sin(rig.idlePhase) * 6.2;
    const lz = Math.sin(rig.idlePhase * 2.0) * 4.0;
    const ly = Math.cos(rig.idlePhase * 2.0) * 1.55;
    const sinBase = Math.sin(rig.idleBaseYaw);
    const cosBase = Math.cos(rig.idleBaseYaw);
    const idleWorldX = lx * cosBase + lz * sinBase;
    const idleWorldZ = -lx * sinBase + lz * cosBase;

    const actW = 1 - rig.idleBlend;
    const idlW = rig.idleBlend * (isAiming ? 0.22 : 1.0);

    _targetHeadPos.set(
      anchorPos.x + rx * swimLat * actW + idleWorldX * idlW,
      anchorPos.y + 3.15 + swimVert * actW + ly * idlW,
      anchorPos.z + rz * swimLat * actW + idleWorldZ * idlW,
    );
  }

  // 2. Advance Dragon Head smoothly toward target position
  _prevHeadPos.copy(rig.headPos);
  const posLambda = isCycloneSpin ? 28 : isKinematics ? 26 : 11;
  rig.headPos.x = THREE.MathUtils.damp(rig.headPos.x, _targetHeadPos.x, posLambda, dt);
  rig.headPos.y = THREE.MathUtils.damp(rig.headPos.y, _targetHeadPos.y, posLambda, dt);
  rig.headPos.z = THREE.MathUtils.damp(rig.headPos.z, _targetHeadPos.z, posLambda, dt);

  // 3. Orient Dragon Head along actual 3D trajectory (or aimDir during Z / C beams)
  _prevHeadDir.copy(rig.headDir);
  _vel.subVectors(rig.headPos, _prevHeadPos);
  const distMoved = _vel.length();

  if (isAiming && aimDir && aimDir.lengthSq() > 0.001 && !isCycloneSpin) {
    _desiredDir.copy(aimDir).normalize();
  } else if (distMoved > 0.012) {
    _desiredDir.copy(_vel).divideScalar(distMoved);
  } else {
    _desiredDir.set(sinY, 0, cosY);
  }

  const dirAlpha = 1 - Math.exp(-(isCycloneSpin ? 22 : isKinematics || isAiming ? 18 : 10) * dt);
  rig.headDir.lerp(_desiredDir, dirAlpha).normalize();

  // Banking roll proportional to horizontal turn angular velocity (steady inward bank during horizontal cyclone spin)
  const turnCross = _prevHeadDir.x * rig.headDir.z - _prevHeadDir.z * rig.headDir.x;
  const targetRoll = isCycloneSpin
    ? -0.34
    : THREE.MathUtils.clamp((turnCross / Math.max(dt, 0.008)) * 0.24, -0.56, 0.56);
  rig.headRoll = THREE.MathUtils.damp(rig.headRoll, targetRoll, 8, dt);

  _lookTarget.copy(rig.headPos).add(rig.headDir);
  if (Math.abs(rig.headDir.y) > 0.94) {
    _up.set(0, 0, rig.headDir.y > 0 ? -1 : 1);
  } else {
    _up.set(0, 1, 0);
  }
  rig.headGroup.position.copy(rig.headPos);
  rig.headGroup.up.copy(_up);
  rig.headGroup.lookAt(_lookTarget);
  rig.headGroup.rotateZ(rig.headRoll);

  // 4. Record Head Neck-Socket into `positionHistory` at consistent arc-length resolution
  _neckSocket.copy(rig.headPos).addScaledVector(rig.headDir, -NECK_SOCKET_OFFSET);
  let distToNewest = _neckSocket.distanceTo(rig.positionHistory[0]);
  let stepsInserted = 0;
  while (distToNewest >= SAMPLE_STEP && stepsInserted < 24) {
    const frac = SAMPLE_STEP / distToNewest;
    _stepPoint.lerpVectors(rig.positionHistory[0], _neckSocket, frac);
    const recycled = rig.positionHistory.pop()!;
    recycled.copy(_stepPoint);
    rig.positionHistory.unshift(recycled);
    distToNewest = _neckSocket.distanceTo(rig.positionHistory[0]);
    stepsInserted++;
  }

  // 5. Follow Path History & Lock All 30 Body Segments
  solveDragonSpineAlongHistory(rig, time);

  // 6. Jaw Opening & Throat Fireball Charge Animation (Z / C skills)
  rig.mouthOpenAmount = THREE.MathUtils.damp(rig.mouthOpenAmount, mouthOpenTarget, 14, dt);
  rig.lowerJawPivot.rotation.x = 0.08 + rig.mouthOpenAmount * 0.62;

  const showFireball = throatChargeRatio > 0.02 || rig.mouthOpenAmount > 0.22;
  rig.throatFireball.visible = showFireball;
  if (showFireball) {
    const pulse = 1 + Math.sin(time * 24) * 0.12;
    const sc = (0.45 + Math.max(throatChargeRatio, rig.mouthOpenAmount * 0.6) * 1.45) * pulse;
    rig.throatFireball.scale.setScalar(sc);
    rig.throatFireball.rotation.y += dt * 9;
    rig.throatFireball.rotation.x += dt * 6;
    rig.throatGlowMat.emissiveIntensity = 1.85 + Math.max(throatChargeRatio, rig.mouthOpenAmount) * 2.2;
  } else {
    rig.throatGlowMat.emissiveIntensity = 1.85;
  }

  // 7. Flowing TubeGeometry Dragon Whiskers wave motion
  rig.whiskers[0].rotation.y = Math.sin(time * 5 - 0.25) * 0.16;
  rig.whiskers[0].rotation.x = Math.cos(time * 4.4) * 0.12;
  rig.whiskers[1].rotation.y = Math.sin(time * 5 - 0.25) * 0.16;
  rig.whiskers[1].rotation.x = Math.cos(time * 4.4 + 0.4) * 0.12;

  // 8. Tail Flame Plume flicker
  const flamePulse = 1 + Math.sin(time * 14) * 0.12;
  rig.tailPlumeGroup.scale.set(flamePulse, flamePulse, 1 + Math.cos(time * 11) * 0.14);

  // 9. Muscular Clawed Legs sky-treading motion & ankle flame shimmer
  rig.legs.forEach((leg, idx) => {
    const phaseOff = idx * 1.35;
    leg.rotation.x = Math.sin(time * 5 - phaseOff) * 0.22;
    leg.rotation.z = Math.cos(time * 4 + phaseOff) * 0.08;
  });
  rig.ankleFlames.forEach((collar, idx) => {
    collar.rotation.y = time * 4 * (idx % 2 === 0 ? 1 : -1);
  });

  // 10. Homuragumo shoulder flame clouds drift
  rig.flameClouds.forEach((cloud, idx) => {
    cloud.position.y = 0.55 + Math.sin(time * 3.5 + idx * 1.8) * 0.18;
    cloud.rotation.z = Math.sin(time * 2.5 + idx) * 0.1;
  });
}
