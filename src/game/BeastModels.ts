import * as THREE from 'three';
import { RAID_ISLAND_X, RAID_ISLAND_Z } from '../data/gameData';
import { RaidType } from '../types/game';
import { getBeastTextures } from './beastTextures';
import { createRobloxStudTexture, createStoneBrickTexture } from './textures';

export interface KitsuneRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  legs: THREE.Group[];
  tailRoots: THREE.Group[];
  tailSegments: THREE.Group[][];
  tailTipAnchors: THREE.Object3D[];
}

export interface LeopardRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tailSegments: THREE.Group[];
  heatAuraGroup: THREE.Group;
}

export interface RaidArenaVisuals {
  group: THREE.Group;
  barriers: THREE.Mesh[];
  bridges: THREE.Mesh[];
  islandTops: THREE.Mesh[];
  beaconCrystals: THREE.Mesh[];
  victoryPedestal: THREE.Group;
}

/**
 * Helper: Creates a curved Bezier flame ribbon geometry for Kitsune's flowing silk tails
 */
function createCurvedTailRibbonGeometry(length: number, width: number): THREE.BufferGeometry {
  const segsU = 18;
  const segsV = 2;
  const geo = new THREE.PlaneGeometry(length, width, segsU, segsV);
  // Orient along -Z (0 -> -length), width along X
  geo.rotateY(Math.PI / 2);
  geo.translate(0, 0, -length * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -z / length));
    // Natural S-curve elevation + tapered ribbon profile
    const archY = Math.sin(t * Math.PI * 1.15) * (length * 0.18) + t * t * (length * 0.22);
    const swayX = Math.sin(t * Math.PI * 1.5) * (width * 0.14);
    const taper = Math.sin(Math.pow(t, 0.72) * Math.PI) * 1.15 + 0.12 * (1 - t);
    pos.setX(i, pos.getX(i) * taper + swayX);
    pos.setY(i, pos.getY(i) * taper + archY);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Giant 3D Nine-Tailed Fox (Kitsune Beast Form - Scale 2.2)
 * Sculpted fox silhouette with Cyan-to-Purple luminous Canvas fur, sharp head,
 * glowing eyes, and 9 giant fanning Bezier silk-flame tails.
 */
export function createKitsuneModel(): KitsuneRig {
  const tex = getBeastTextures(8);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(2.2);
  root.add(body);

  const furMat = new THREE.MeshStandardMaterial({
    map: tex.kitsuneFurMap,
    emissiveMap: tex.kitsuneFurEmissive,
    emissive: 0xffffff,
    emissiveIntensity: 0.62,
    roughness: 0.28,
    metalness: 0.08,
  });

  const deepBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const purpleTipMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.35,
    roughness: 0.18,
  });

  const cyanFlameAdditiveMat = new THREE.MeshBasicMaterial({
    map: tex.kitsuneTailRibbonTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const coreWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const eyeCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeHaloMat = new THREE.MeshBasicMaterial({
    color: 0x00f2ff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Sculpted athletic Fox torso using Lathe profile (narrow waist -> broad chest)
  const torsoPts = [
    new THREE.Vector2(0.05, -0.95),
    new THREE.Vector2(0.36, -0.78),
    new THREE.Vector2(0.42, -0.35),
    new THREE.Vector2(0.48, 0.15),
    new THREE.Vector2(0.62, 0.62),
    new THREE.Vector2(0.48, 0.96),
    new THREE.Vector2(0.08, 1.08),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
  torsoGeo.rotateX(Math.PI / 2);
  const torsoMesh = new THREE.Mesh(torsoGeo, furMat);
  torsoMesh.position.set(0, 1.18, 0.05);
  torsoMesh.scale.set(0.92, 1.05, 1.05);
  torsoMesh.castShadow = true;
  body.add(torsoMesh);

  // Flowing multi-tuft chest & neck mane (sleek spiked fox fur collar)
  const maneGroup = new THREE.Group();
  maneGroup.position.set(0, 1.34, 0.82);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.62, 5),
      i % 2 === 0 ? furMat : purpleTipMat,
    );
    tuft.position.set(Math.sin(ang) * 0.42, Math.cos(ang) * 0.34, -0.14);
    tuft.rotation.x = -Math.PI * 0.68;
    tuft.rotation.z = -ang;
    maneGroup.add(tuft);
  }
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.06, 6, 22),
    new THREE.MeshBasicMaterial({
      color: 0x00f2ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    }),
  );
  collarRing.rotation.x = 0.68;
  maneGroup.add(collarRing);
  body.add(maneGroup);

  // Sharp, majestic Fox Head Group (Angular Skull, Tapered Snout, Cheek Tufts, Long Ears, Glowing Eyes)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 1.24);
  body.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.92, 6), furMat);
  cranium.rotation.x = Math.PI / 2;
  cranium.scale.set(1.08, 1.0, 0.86);
  cranium.position.set(0, 0.02, 0.18);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.66, 6), furMat);
  muzzle.rotation.x = Math.PI / 2 + 0.08;
  muzzle.position.set(0, -0.09, 0.62);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), deepBlueMat);
  nose.position.set(0, -0.09, 0.94);
  headGroup.add(nose);

  for (const side of [-1, 1] as const) {
    // Sleek sweeping cheek fur blade
    const cheekTuft = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 4), purpleTipMat);
    cheekTuft.position.set(side * 0.42, -0.04, 0.05);
    cheekTuft.rotation.z = side * 1.15;
    cheekTuft.rotation.y = -side * 0.38;

    // Long pointed Fox Ear (Cyan body + glowing violet tip)
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.82, 5), furMat);
    earOuter.position.set(side * 0.27, 0.56, -0.05);
    earOuter.rotation.z = -side * 0.3;
    earOuter.rotation.x = 0.16;

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.54, 4), purpleTipMat);
    earInner.position.set(side * 0.31, 0.66, -0.01);
    earInner.rotation.z = -side * 0.3;
    earInner.rotation.x = 0.16;

    // Piercing glowing Cyan-White Fox Eye + Halo
    const eyeCore = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.08), eyeCoreMat);
    eyeCore.position.set(side * 0.21, 0.08, 0.43);
    eyeCore.rotation.y = side * 0.34;
    eyeCore.rotation.z = -side * 0.26;

    const eyeHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), eyeHaloMat);
    eyeHalo.position.set(side * 0.22, 0.08, 0.47);
    eyeHalo.rotation.y = side * 0.34;
    eyeHalo.rotation.z = -side * 0.26;

    headGroup.add(cheekTuft, earOuter, earInner, eyeCore, eyeHalo);
  }

  // Mystic glowing forehead diamond seal
  const browSeal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), purpleTipMat);
  browSeal.position.set(0, 0.22, 0.41);
  browSeal.scale.set(0.75, 1.5, 0.35);
  headGroup.add(browSeal);

  // 4 Fox Legs with cyan-to-purple gradient + glowing spirit paw flames
  const legOffsets: Array<[number, number]> = [
    [-0.4, 0.68],
    [0.4, 0.68],
    [-0.4, -0.68],
    [0.4, -0.68],
  ];
  const legs: THREE.Group[] = [];
  for (const [lx, lz] of legOffsets) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.94, lz);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 5, 8), furMat);
    upper.position.y = -0.24;
    upper.castShadow = true;

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.35, 5, 8), deepBlueMat);
    lower.position.y = -0.62;

    const paw = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 6), purpleTipMat);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(0, -0.88, 0.1);

    const pawAura = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.28, 16),
      new THREE.MeshBasicMaterial({
        color: 0x00f2ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    pawAura.rotation.x = -Math.PI / 2;
    pawAura.position.set(0, -0.92, 0.08);

    legPivot.add(upper, lower, paw, pawAura);
    body.add(legPivot);
    legs.push(legPivot);
  }

  // 9 Giant Fanning Bezier Silk-Flame Tails (Deep Blue Root -> Cyan Body -> Purple Aura -> White-Cyan Tip)
  const tailRoots: THREE.Group[] = [];
  const tailSegments: THREE.Group[][] = [];
  const tailTipAnchors: THREE.Object3D[] = [];
  const hipAnchor = new THREE.Group();
  hipAnchor.position.set(0, 1.32, -0.88);
  body.add(hipAnchor);

  const ribbonGeo = createCurvedTailRibbonGeometry(1.45, 0.68);
  const segSplineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 0.12, -0.45),
    new THREE.Vector3(-0.04, 0.28, -0.95),
    new THREE.Vector3(0, 0.5, -1.42),
  ]);
  const segSplineGeo = new THREE.TubeGeometry(segSplineCurve, 14, 0.075, 6, false);

  for (let i = 0; i < 9; i++) {
    const fanFrac = (i - 4) / 4; // -1 .. +1
    const tailRoot = new THREE.Group();
    tailRoot.rotation.y = fanFrac * 1.12;
    tailRoot.rotation.x = 0.32 + (1 - Math.abs(fanFrac)) * 0.42;
    hipAnchor.add(tailRoot);
    tailRoots.push(tailRoot);

    const segs: THREE.Group[] = [];
    let parent: THREE.Object3D = tailRoot;

    // 3 articulated curved silk-flame segments forming a flowing S-curve tail
    for (let s = 0; s < 3; s++) {
      const seg = new THREE.Group();
      if (s > 0) seg.position.set(0, 0.24, -0.88);

      const scaleSeg = s === 0 ? 0.72 : s === 1 ? 1.0 : 0.84;
      seg.scale.setScalar(scaleSeg);

      // Inner luminous spline tube (Blue root -> Cyan -> White core)
      const spineMat = s === 0 ? deepBlueMat : s === 1 ? furMat : coreWhiteMat;
      const spineMesh = new THREE.Mesh(segSplineGeo, spineMat);

      // Cross-angled CanvasTexture silk flame ribbons (layered additive glow!)
      const ribbonA = new THREE.Mesh(ribbonGeo, cyanFlameAdditiveMat);
      const ribbonB = new THREE.Mesh(ribbonGeo, cyanFlameAdditiveMat);
      ribbonB.rotation.z = Math.PI / 2;

      seg.add(spineMesh, ribbonA, ribbonB);

      if (s === 2) {
        // Blazing white-cyan & purple spirit tip flare + anchor for wisp particles
        const tipFlare = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 6), coreWhiteMat);
        tipFlare.rotation.x = -Math.PI / 2 + 0.35;
        tipFlare.position.set(0, 0.56, -1.55);
        const tipAnchor = new THREE.Object3D();
        tipAnchor.position.set(0, 0.62, -1.68);
        seg.add(tipFlare, tipAnchor);
        tailTipAnchors.push(tipAnchor);
      }

      parent.add(seg);
      segs.push(seg);
      parent = seg;
    }
    tailSegments.push(segs);
  }

  return { root, body, headGroup, legs, tailRoots, tailSegments, tailTipAnchors };
}

export function animateKitsuneModel(
  rig: KitsuneRig,
  opts: { time: number; dt: number; isMoving: boolean; attackSwingT: number },
): void {
  const { time, isMoving, attackSwingT } = opts;
  const runBob = isMoving ? Math.sin(time * 14) * 0.12 : Math.sin(time * 3.2) * 0.04;
  rig.body.position.y = Math.max(0, runBob);
  rig.headGroup.rotation.x = isMoving ? 0.08 : Math.sin(time * 2.5) * 0.06;

  if (attackSwingT > 0) {
    const slashAng = Math.sin(attackSwingT * Math.PI);
    rig.body.rotation.x = -0.18 * slashAng;
    rig.legs[0].rotation.x = -1.1 * slashAng;
    rig.legs[1].rotation.x = -1.1 * slashAng;
  } else {
    rig.body.rotation.x = 0;
    const stride = isMoving ? Math.sin(time * 13) * 0.72 : 0;
    rig.legs[0].rotation.x = stride;
    rig.legs[1].rotation.x = -stride;
    rig.legs[2].rotation.x = -stride;
    rig.legs[3].rotation.x = stride;
  }

  // Flowing multi-harmonic Bezier silk wave across all 9 giant tails
  for (let i = 0; i < rig.tailSegments.length; i++) {
    const segs = rig.tailSegments[i];
    const phase = i * 0.68;
    const fanFrac = (i - 4) / 4;
    rig.tailRoots[i].rotation.y = fanFrac * 1.12 + Math.sin(time * 3.6 + phase) * 0.09;
    rig.tailRoots[i].rotation.x =
      0.32 + (1 - Math.abs(fanFrac)) * 0.42 + Math.cos(time * 3.1 + phase) * 0.06;
    for (let s = 0; s < segs.length; s++) {
      segs[s].rotation.y =
        Math.sin(time * (isMoving ? 8.2 : 4.8) - s * 0.75 + phase) * (0.16 + s * 0.06);
      segs[s].rotation.x =
        0.08 + Math.cos(time * 4.4 - s * 0.55 + phase) * (0.08 + s * 0.03);
    }
  }
}

/**
 * 9 glowing curved silk-flame tails mounted onto human back (visible as Kitsune Tails Meter climbs 1 -> 9)
 */
export function createKitsuneHumanTails(): THREE.Group {
  const tex = getBeastTextures(8);
  const group = new THREE.Group();
  group.position.set(0, 1.15, -0.34);

  const ribbonMat = new THREE.MeshBasicMaterial({
    map: tex.kitsuneTailRibbonTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x00f2ff,
    emissiveIntensity: 1.35,
    roughness: 0.16,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.18, -0.48),
    new THREE.Vector3(0, 0.46, -0.98),
    new THREE.Vector3(0, 0.85, -1.45),
  ]);
  const spineGeo = new THREE.TubeGeometry(curve, 12, 0.065, 5, false);
  const ribbonGeo = createCurvedTailRibbonGeometry(1.55, 0.58);

  for (let i = 0; i < 9; i++) {
    const tailPivot = new THREE.Group();
    const fanFrac = (i - 4) / 4;
    tailPivot.rotation.y = fanFrac * 1.02;
    tailPivot.rotation.x = 0.22 + (1 - Math.abs(fanFrac)) * 0.32;

    const spine = new THREE.Mesh(spineGeo, spineMat);
    const bladeA = new THREE.Mesh(ribbonGeo, ribbonMat);
    const bladeB = new THREE.Mesh(ribbonGeo, ribbonMat);
    bladeB.rotation.z = Math.PI / 2;

    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), coreMat);
    tip.position.set(0, 0.86, -1.46);

    tailPivot.add(spine, bladeA, bladeB, tip);
    tailPivot.visible = false;
    group.add(tailPivot);
  }

  return group;
}

export function animateKitsuneHumanTails(tailsGroup: THREE.Group, tailCount: number, time: number): void {
  const children = tailsGroup.children;
  for (let i = 0; i < children.length; i++) {
    const tail = children[i];
    const active = i < tailCount;
    tail.visible = active;
    if (active) {
      const fanOffset = tailCount <= 1 ? 0 : (i - (tailCount - 1) / 2) * 0.26;
      tail.rotation.y = fanOffset + Math.sin(time * 5.6 + i * 0.72) * 0.16;
      tail.rotation.x = 0.24 + Math.cos(time * 4.6 + i * 0.58) * 0.11;
    }
  }
}

/**
 * Muscular Golden-Orange Spotted Leopard Beast-Warrior Form (Scale 1.55)
 * Canvas-painted Leopard Fur + Neon-Red-Glowing Black Rosette Spots,
 * pointed ears, golden piercing eyes, long dual-layer claws, smooth wave tail & rising heat aura.
 */
export function createLeopardModel(): LeopardRig {
  const tex = getBeastTextures(8);
  const root = new THREE.Group();
  const torsoGroup = new THREE.Group();
  torsoGroup.scale.setScalar(1.55);
  root.add(torsoGroup);

  const coatMat = new THREE.MeshStandardMaterial({
    map: tex.leopardFurMap,
    emissiveMap: tex.leopardFurEmissive,
    emissive: 0xff3b00,
    emissiveIntensity: 1.2,
    roughness: 0.42,
    metalness: 0.08,
  });

  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.18,
    roughness: 0.55,
  });

  const darkManeMat = new THREE.MeshStandardMaterial({
    color: 0x1c0a04,
    emissive: 0xdc2626,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });

  const clawCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const clawAuraMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Sculpted broad muscular V-tapered Warrior Torso (Upper Chest, Pecs, Abs, Waist)
  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.86, 10), coatMat);
  upperChest.position.y = 1.76;
  upperChest.scale.set(1.06, 1.0, 0.66);
  upperChest.castShadow = true;

  const bellyAbs = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.39, 0.86, 10), creamMat);
  bellyAbs.position.set(0, 1.58, 0.11);
  bellyAbs.scale.set(0.95, 1.0, 0.62);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.42, 10), coatMat);
  waist.position.y = 1.18;
  waist.scale.set(1.0, 1.0, 0.64);

  // Muscular shoulder traps & wild orange-red neck fur collar
  for (const side of [-1, 1] as const) {
    const trap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), coatMat);
    trap.position.set(side * 0.48, 2.15, -0.02);
    trap.scale.set(1.1, 0.85, 0.9);
    torsoGroup.add(trap);
  }
  torsoGroup.add(upperChest, bellyAbs, waist);

  // Fierce Feline Head + Pointed Leopard Ears + Snout + Piercing Glowing Golden Eyes
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), coatMat);
  head.position.set(0, 2.52, 0.04);
  head.scale.set(1.04, 0.96, 1.08);
  head.castShadow = true;

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.36), creamMat);
  snout.position.set(0, 2.41, 0.38);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.11, 4), darkManeMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.49, 0.56);

  const eyeCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const eyeHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const side of [-1, 1] as const) {
    // Sharp pointed leopard ear + glowing inner ear
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 5), coatMat);
    ear.position.set(side * 0.29, 2.9, -0.02);
    ear.rotation.z = -side * 0.34;
    ear.rotation.x = 0.12;

    const earGlow = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.26, 4),
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    );
    earGlow.position.set(side * 0.31, 2.91, 0.03);
    earGlow.rotation.z = -side * 0.34;
    earGlow.rotation.x = 0.12;

    // Cheek fur spikes
    const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 4), coatMat);
    cheek.position.set(side * 0.4, 2.44, 0.08);
    cheek.rotation.z = side * 1.25;

    // Piercing glowing golden eyes (white-gold core + additive halo)
    const eyeCore = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.07), eyeCoreMat);
    eyeCore.position.set(side * 0.17, 2.58, 0.39);
    eyeCore.rotation.z = -side * 0.22;
    eyeCore.rotation.y = side * 0.22;

    const eyeHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), eyeHaloMat);
    eyeHalo.position.set(side * 0.18, 2.58, 0.44);
    eyeHalo.rotation.z = -side * 0.22;
    eyeHalo.rotation.y = side * 0.22;

    torsoGroup.add(ear, earGlow, cheek, eyeCore, eyeHalo);
  }
  torsoGroup.add(head, snout, nose);

  // Muscular Arms with Long Razor-Sharp Dual-Layer Glowing Claws
  const makeBeastArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.82, 2.04, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), coatMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.34, 5, 10), coatMat);
    upper.position.y = -0.26;
    upper.castShadow = true;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 5, 10), coatMat);
    forearm.position.set(0, -0.68, 0.07);
    forearm.rotation.x = -0.22;

    // 3 Long glowing claws per hand (White-hot core + Orange-red outer energy sheath)
    for (let c = -1; c <= 1; c++) {
      const clawCore = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.56, 5), clawCoreMat);
      clawCore.position.set(c * 0.105, -1.1, 0.26);
      clawCore.rotation.x = 2.42;

      const clawAura = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.64, 5), clawAuraMat);
      clawAura.position.set(c * 0.105, -1.11, 0.27);
      clawAura.rotation.x = 2.42;

      pivot.add(clawAura, clawCore);
    }

    pivot.add(shoulder, upper, forearm);
    return pivot;
  };
  const leftArm = makeBeastArm(-1);
  const rightArm = makeBeastArm(1);
  torsoGroup.add(leftArm, rightArm);

  // Muscular Digitigrade Legs
  const makeBeastLeg = (x: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.0, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.34, 5, 10), coatMat);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 5, 10), coatMat);
    shin.position.set(0, -0.68, -0.04);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.52), creamMat);
    foot.position.set(0, -0.92, 0.08);
    pivot.add(thigh, shin, foot);
    return pivot;
  };
  const leftLeg = makeBeastLeg(-0.28);
  const rightLeg = makeBeastLeg(0.28);
  torsoGroup.add(leftLeg, rightLeg);

  // Smooth Long Articulated Leopard Tail (7 segments with spotted fur coat + glowing tip)
  const tailSegments: THREE.Group[] = [];
  let tailParent: THREE.Object3D = torsoGroup;
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Group();
    if (i === 0) seg.position.set(0, 1.08, -0.32);
    else seg.position.set(0, 0, -0.32);

    const radius = Math.max(0.045, 0.092 - i * 0.007);
    const cyl = new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, 0.26, 5, 8),
      i === 6 ? darkManeMat : coatMat,
    );
    cyl.rotation.x = Math.PI / 2;
    cyl.position.z = -0.16;
    seg.add(cyl);
    tailParent.add(seg);
    tailSegments.push(seg);
    tailParent = seg;
  }

  // Rising Orange-Red Heat Aura Group around Leopard Warrior
  const heatAuraGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95 + i * 0.24, 0.038, 6, 28),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xfacc15 : i === 1 ? 0xf97316 : 0xef4444,
        transparent: true,
        opacity: 0.48 - i * 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.35 + i * 0.72;
    heatAuraGroup.add(auraRing);
  }
  torsoGroup.add(heatAuraGroup);

  return {
    root,
    torsoGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tailSegments,
    heatAuraGroup,
  };
}

export function animateLeopardModel(
  rig: LeopardRig,
  opts: { time: number; isMoving: boolean; attackSwingT: number; comboStep: number },
): void {
  const { time, isMoving, attackSwingT, comboStep } = opts;

  if (isMoving) {
    const sw = Math.sin(time * 16) * 0.85;
    rig.leftLeg.rotation.x = sw;
    rig.rightLeg.rotation.x = -sw;
    rig.torsoGroup.rotation.x = 0.16;
    if (attackSwingT <= 0) {
      rig.leftArm.rotation.x = -sw * 0.85;
      rig.rightArm.rotation.x = sw * 0.85;
    }
  } else {
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.torsoGroup.rotation.x = 0;
    if (attackSwingT <= 0) {
      rig.leftArm.rotation.x = Math.sin(time * 2.5) * 0.06;
      rig.rightArm.rotation.x = -Math.sin(time * 2.5) * 0.06;
    }
  }

  if (attackSwingT > 0) {
    const arc = Math.sin(attackSwingT * Math.PI);
    if (comboStep % 2 === 0) {
      rig.rightArm.rotation.x = -Math.PI * 0.95 * arc;
      rig.rightArm.rotation.z = -0.45 * arc;
      rig.leftArm.rotation.z = 0;
    } else {
      rig.leftArm.rotation.x = -Math.PI * 0.95 * arc;
      rig.leftArm.rotation.z = 0.45 * arc;
      rig.rightArm.rotation.z = 0;
    }
  } else {
    rig.leftArm.rotation.z = 0;
    rig.rightArm.rotation.z = 0;
  }

  // Natural smooth S-wave tail motion using multi-harmonic sin/cos
  for (let i = 0; i < rig.tailSegments.length; i++) {
    const phase = i * 0.58;
    rig.tailSegments[i].rotation.y =
      Math.sin(time * (isMoving ? 8.2 : 5.4) - phase) * (0.18 + i * 0.025);
    rig.tailSegments[i].rotation.x =
      0.08 + Math.cos(time * 4.2 - phase * 0.8) * (0.06 + i * 0.015);
  }

  // Rising & pulsing heat aura rings
  rig.heatAuraGroup.children.forEach((child, idx) => {
    const cycle = (time * 1.35 + idx * 0.33) % 1;
    child.position.y = 0.25 + cycle * 2.35;
    const sc = 0.92 + Math.sin(cycle * Math.PI) * 0.28;
    child.scale.set(sc, sc, 1);
    child.rotation.z = time * (idx % 2 === 0 ? 2.4 : -2.1);
  });
}

/**
 * Giant Golden Buddhist Dharma Halo (attached behind humanGroup back in Buddha 4.0x form)
 */
export function createBuddhaHalo(): THREE.Group {
  const halo = new THREE.Group();
  halo.position.set(0, 1.95, -0.55);
  halo.visible = false;
  halo.userData.isBuddhaSkip = true;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    metalness: 0.85,
    roughness: 0.15,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.11, 8, 32), goldMat);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.07, 6, 28), goldMat);
  halo.add(outerRing, innerRing);

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), goldMat);
    spoke.position.set(Math.cos(ang) * 1.48, Math.sin(ang) * 1.48, 0);
    spoke.rotation.z = ang + Math.PI / 2;
    halo.add(spoke);

    const flameBead = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
    flameBead.position.set(Math.cos(ang) * 1.92, Math.sin(ang) * 1.92, 0);
    halo.add(flameBead);
  }

  return halo;
}

const _buddhaGoldMat = new THREE.MeshStandardMaterial({
  color: 0xffd700,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.85,
  metalness: 0.88,
  roughness: 0.18,
});

/**
 * Swaps non-weapon human meshes to glowing golden metallic Buddha material and restores cleanly on revert
 */
export function setGoldenBuddhaMaterial(humanGroup: THREE.Group, enabled: boolean): void {
  const traverseSet = (obj: THREE.Object3D, skipSubtree: boolean) => {
    const skip =
      skipSubtree ||
      Boolean(obj.userData.isBuddhaSkip) ||
      obj.name === 'hybridLimbPart' ||
      obj.name === 'dragonHandClaw';
    if (!skip && obj instanceof THREE.Mesh) {
      if (enabled) {
        if (!obj.userData.buddhaOrigMat) {
          obj.userData.buddhaOrigMat = obj.material;
        }
        obj.material = _buddhaGoldMat;
      } else if (obj.userData.buddhaOrigMat) {
        obj.material = obj.userData.buddhaOrigMat as THREE.Material;
      }
    }
    for (const child of obj.children) {
      traverseSet(child, skip);
    }
  };
  traverseSet(humanGroup, false);
}

/**
 * Giant Spiked Mochi Wheel for Dough V2 [C] Piercing Clothesline & [F] Scorching Donut
 */
export function createMochiV2Wheel(): THREE.Group {
  const wheel = new THREE.Group();
  wheel.visible = false;
  wheel.userData.isBuddhaSkip = true;

  const mochiMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const flameRingMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88,
  });

  const torus = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.75, 10, 24), mochiMat);
  torus.rotation.y = Math.PI / 2;
  wheel.add(torus);

  const fireRim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.14, 6, 28), flameRingMat);
  fireRim.rotation.y = Math.PI / 2;
  wheel.add(fireRim);

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 5), mochiMat);
    spike.position.set(0, Math.cos(ang) * 3.05, Math.sin(ang) * 3.05);
    spike.rotation.x = ang;
    wheel.add(spike);
  }

  return wheel;
}

/**
 * Raid Lab Building on Frozen Island beside Mysterious Scientist & Awakening Expert
 */
export function createFrozenLabBuilding(maxAnisotropy: number): THREE.Group {
  const lab = new THREE.Group();
  const wallTex = createRobloxStudTexture('#e2e8f0', 'rgba(255,255,255,0.45)', 'rgba(15,23,42,0.18)', maxAnisotropy, 4, 3, true);
  const darkMetalTex = createRobloxStudTexture('#1e293b', 'rgba(255,255,255,0.16)', 'rgba(0,0,0,0.38)', maxAnisotropy, 3, 2, true);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ map: darkMetalTex, roughness: 0.45, metalness: 0.4 });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.12,
  });
  const purpleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xc026d3,
    emissiveIntensity: 1.45,
    roughness: 0.15,
  });

  // Base sci-fi deck
  const base = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.8, 7.2), darkMat);
  base.position.y = 0.4;
  base.receiveShadow = true;

  // Lab chamber shell behind NPCs
  const mainRoom = new THREE.Mesh(new THREE.BoxGeometry(10.2, 5.4, 5.2), wallMat);
  mainRoom.position.set(0, 3.4, -1.0);
  mainRoom.castShadow = true;
  mainRoom.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.8, 6.2), darkMat);
  roof.position.set(0, 6.4, -1.0);
  roof.castShadow = true;

  // Glowing Raid Pod Tubes flanking the doorway
  for (const px of [-3.4, 3.4]) {
    const podCapB = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.4, 12), darkMat);
    podCapB.position.set(px, 1.0, 2.1);
    const podTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 3.6, 12),
      px < 0 ? purpleGlowMat : cyanGlowMat,
    );
    podTube.position.set(px, 2.9, 2.1);
    const podCapT = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.95, 0.4, 12), darkMat);
    podCapT.position.set(px, 4.8, 2.1);
    lab.add(podCapB, podTube, podCapT);
  }

  // Holographic Raid Sign Panel on roof
  const signPanel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, 0.25), cyanGlowMat);
  signPanel.position.set(0, 7.6, 1.2);

  lab.add(base, mainRoom, roof, signPanel);
  return lab;
}

/**
 * Builds the 5-Island Raid Arena at z = -620 with 4 Energy Barrier Gates & 4 Glowing Light Bridges
 */
export function createRaidArenaGroup(maxAnisotropy: number): RaidArenaVisuals {
  const group = new THREE.Group();
  const barriers: THREE.Mesh[] = [];
  const bridges: THREE.Mesh[] = [];
  const islandTops: THREE.Mesh[] = [];
  const beaconCrystals: THREE.Mesh[] = [];

  const stoneTex = createStoneBrickTexture(maxAnisotropy, 3);
  const baseRockMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0x334155,
    roughness: 0.86,
  });

  // 5 Raid Platforms along X = [-180, -90, 0, 90, 180], Z = -620
  for (let i = 0; i < RAID_ISLAND_X.length; i++) {
    const cx = RAID_ISLAND_X[i];
    const isBossIsland = i === 4;
    const rad = isBossIsland ? 34 : 28;

    const rockBase = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad + 4, 4.2, 24),
      baseRockMat,
    );
    rockBase.position.set(cx, 0.8, RAID_ISLAND_Z);
    rockBase.receiveShadow = true;
    group.add(rockBase);

    const topMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.72,
    });
    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(rad - 2.2, rad - 1.2, 1.2, 24), topMat);
    topDisc.position.set(cx, 2.6, RAID_ISLAND_Z);
    topDisc.receiveShadow = true;
    group.add(topDisc);
    islandTops.push(topDisc);

    // 4 Corner Obelisk Pillars + Glowing Crystals on each Raid Island
    const pillarOffsets: Array<[number, number]> = [
      [-rad * 0.55, -rad * 0.55],
      [rad * 0.55, -rad * 0.55],
      [-rad * 0.55, rad * 0.55],
      [rad * 0.55, rad * 0.55],
    ];
    for (const [ox, oz] of pillarOffsets) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, isBossIsland ? 10 : 7, 2.2),
        baseRockMat,
      );
      pillar.position.set(cx + ox, 3.2 + (isBossIsland ? 5 : 3.5), RAID_ISLAND_Z + oz);
      pillar.castShadow = true;

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf97316,
        emissiveIntensity: 1.4,
        roughness: 0.15,
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), crystalMat);
      crystal.position.set(cx + ox, 3.2 + (isBossIsland ? 11.4 : 8.4), RAID_ISLAND_Z + oz);
      group.add(pillar, crystal);
      beaconCrystals.push(crystal);
    }
  }

  // 4 Light Bridges + 4 Barrier Gates between adjacent Raid Islands
  for (let b = 0; b < 4; b++) {
    const startX = RAID_ISLAND_X[b] + 26;
    const endX = RAID_ISLAND_X[b + 1] - (b === 3 ? 32 : 26);
    const midX = (startX + endX) * 0.5;
    const bridgeLen = endX - startX;

    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.25,
      roughness: 0.15,
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.55, 8.8), bridgeMat);
    bridge.position.set(midX, 2.55, RAID_ISLAND_Z);
    bridge.visible = false;
    group.add(bridge);
    bridges.push(bridge);

    const barrierMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(1.0, 14, 14), barrierMat);
    barrier.position.set(startX - 0.5, 9.5, RAID_ISLAND_Z);
    group.add(barrier);
    barriers.push(barrier);
  }

  // Awakening Expert Hologram Pedestal on Island 5 (revealed upon Boss defeat)
  const victoryPedestal = new THREE.Group();
  victoryPedestal.position.set(RAID_ISLAND_X[4] + 18, 3.2, RAID_ISLAND_Z);
  victoryPedestal.visible = false;
  const pedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.8, 0.9, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.35 }),
  );
  pedBase.position.y = 0.45;
  const pedOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.15, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      emissive: 0xd946ef,
      emissiveIntensity: 1.6,
      roughness: 0.12,
    }),
  );
  pedOrb.position.y = 3.2;
  pedOrb.name = 'npcMarker';
  const pedRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.14, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xe879f9 }),
  );
  pedRing.rotation.x = Math.PI / 2;
  pedRing.position.y = 0.95;
  victoryPedestal.add(pedBase, pedOrb, pedRing);
  group.add(victoryPedestal);

  group.visible = false;
  return { group, barriers, bridges, islandTops, beaconCrystals, victoryPedestal };
}

export function themeRaidArena(arena: RaidArenaVisuals, raidType: RaidType): void {
  const palette =
    raidType === 'flame'
      ? { top: 0x7c2d12, crystal: 0xf97316, bridge: 0xfbbf24 }
      : raidType === 'ice'
        ? { top: 0x0c4a6e, crystal: 0x38bdf8, bridge: 0x7dd3fc }
        : { top: 0x581c87, crystal: 0xf5d0fe, bridge: 0xe879f9 };

  for (const top of arena.islandTops) {
    (top.material as THREE.MeshStandardMaterial).color.setHex(palette.top);
  }
  for (const cry of arena.beaconCrystals) {
    const mat = cry.material as THREE.MeshStandardMaterial;
    mat.color.setHex(palette.crystal);
    mat.emissive.setHex(palette.crystal);
  }
  for (const br of arena.bridges) {
    const mat = br.material as THREE.MeshStandardMaterial;
    mat.color.setHex(palette.bridge);
    mat.emissive.setHex(palette.bridge);
  }
}

export function disposeRaidArenaGroup(arena: RaidArenaVisuals | null | undefined): void {
  if (!arena) return;
  arena.group.parent?.remove(arena.group);
  arena.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material?.dispose();
      }
    }
  });
}

