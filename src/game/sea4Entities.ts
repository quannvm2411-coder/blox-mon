import * as THREE from 'three';
import { GunId, RaceId, RaceTier } from '../types/game';

export interface RaceV3Rig {
  sharkFin: THREE.Group;
  sharkShield: THREE.Mesh;
  angelWings: THREE.Group;
  angelAura: THREE.Mesh;
  minkEars: THREE.Group;
  minkAura: THREE.Mesh;
  ghoulHorns: THREE.Group;
  ghoulAura: THREE.Mesh;
  cyborgArmor: THREE.Group;
  cyborgAura: THREE.Mesh;
}

export function createRaceV3Accessories(): RaceV3Rig {
  // 1. Shark V3: 3D Dorsal Shark Fin on back + Translucent Cyan Water Sphere Shield
  const sharkFin = new THREE.Group();
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const finBlade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 4), finMat);
  finBlade.scale.set(0.32, 1.0, 1.1);
  finBlade.position.set(0, 1.72, -0.36);
  finBlade.rotation.x = -0.38;
  const finGillL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.14), finMat);
  finGillL.position.set(-0.48, 1.65, 0);
  const finGillR = finGillL.clone();
  finGillR.position.x = 0.48;
  sharkFin.add(finBlade, finGillL, finGillR);
  sharkFin.visible = false;

  const sharkShield = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.32,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  sharkShield.position.y = 1.6;
  const shieldWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.08, 1),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.45,
      wireframe: true,
    }),
  );
  sharkShield.add(shieldWire);
  sharkShield.visible = false;

  // 2. Angel V3: Glowing White 3D Angel Wings + Golden Aura Ring
  const angelWings = new THREE.Group();
  const featherMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.26, 1.85, -0.28);
    for (let f = 0; f < 5; f++) {
      const len = 1.35 - f * 0.14;
      const feather = new THREE.Mesh(new THREE.BoxGeometry(len, 0.26, 0.08), featherMat);
      feather.position.set(side * (0.48 + len * 0.4), 0.38 - f * 0.2, -f * 0.04);
      feather.rotation.z = side * (0.38 - f * 0.14);
      feather.rotation.y = -side * 0.22;
      wing.add(feather);
    }
    angelWings.add(wing);
  }
  angelWings.visible = false;

  const angelAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.06, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  angelAura.rotation.x = Math.PI / 2;
  angelAura.position.y = 3.05;
  angelAura.visible = false;

  // 3. Mink V3: White Rabbit Ears + Fluffy Tail
  const minkEars = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
  });
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.52, 4, 8), furMat);
    ear.position.set(side * 0.2, 3.05, -0.04);
    ear.rotation.z = -side * 0.22;
    ear.rotation.x = -0.1;
    const earIn = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.38, 4, 6), innerEarMat);
    earIn.position.set(0, 0, 0.05);
    ear.add(earIn);
    minkEars.add(ear);
  }
  const bunnyTail = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), furMat);
  bunnyTail.position.set(0, 1.05, -0.34);
  minkEars.add(bunnyTail);
  minkEars.visible = false;

  const minkAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.07, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 }),
  );
  minkAura.rotation.x = Math.PI / 2;
  minkAura.position.y = 0.25;
  minkAura.visible = false;

  // 4. Ghoul V3: Black-Red Curved Horns + Crimson Rage Aura
  const ghoulHorns = new THREE.Group();
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0xef4444,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  for (const side of [-1, 1] as const) {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), hornMat);
    hornBase.position.set(side * 0.26, 2.94, 0.08);
    hornBase.rotation.z = -side * 0.45;
    hornBase.rotation.x = 0.28;
    ghoulHorns.add(hornBase);
  }
  ghoulHorns.visible = false;

  const ghoulAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.09, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.82 }),
  );
  ghoulAura.rotation.x = Math.PI / 2;
  ghoulAura.position.y = 0.3;
  ghoulAura.visible = false;

  // 5. Cyborg V3: Metallic Shoulder Plates + Glowing Purple Visor + Energy Core
  const cyborgArmor = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.9,
    roughness: 0.2,
  });
  const neonPurpleMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.56), metalMat);
    pauldron.position.set(side * 0.68, 2.02, 0);
    pauldron.rotation.z = -side * 0.22;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.58), neonPurpleMat);
    strip.position.y = 0.08;
    pauldron.add(strip);
    cyborgArmor.add(pauldron);
  }
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.24), neonPurpleMat);
  visor.position.set(0, 2.54, 0.34);
  const coreChest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), neonPurpleMat);
  coreChest.position.set(0, 1.68, 0.29);
  cyborgArmor.add(visor, coreChest);
  cyborgArmor.visible = false;

  const cyborgAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.09, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.82 }),
  );
  cyborgAura.rotation.x = Math.PI / 2;
  cyborgAura.position.y = 0.35;
  cyborgAura.visible = false;

  return {
    sharkFin,
    sharkShield,
    angelWings,
    angelAura,
    minkEars,
    minkAura,
    ghoulHorns,
    ghoulAura,
    cyborgArmor,
    cyborgAura,
  };
}

export function attachRaceV3ToHumanGroup(humanGroup: THREE.Group, rig: RaceV3Rig): void {
  Object.values(rig).forEach((obj) => {
    obj.userData.isBuddhaSkip = true;
    humanGroup.add(obj);
  });
}

export function syncRaceV3Visibility(
  rig: RaceV3Rig,
  race: RaceId,
  raceTier: RaceTier,
  activeTimer: number,
  showHuman: boolean,
): void {
  const showV2Body = showHuman && raceTier >= 2;
  const showV3Aura = showHuman && raceTier >= 3 && activeTimer > 0;
  rig.sharkFin.visible = showV2Body && race === 'shark';
  rig.sharkShield.visible = showV3Aura && race === 'shark';
  rig.angelWings.visible = showV2Body && race === 'angel';
  rig.angelAura.visible = showV3Aura && race === 'angel';
  rig.minkEars.visible = showV2Body && race === 'mink';
  rig.minkAura.visible = showV3Aura && race === 'mink';
  rig.ghoulHorns.visible = showV2Body && race === 'ghoul';
  rig.ghoulAura.visible = showV3Aura && race === 'ghoul';
  rig.cyborgArmor.visible = showV2Body && race === 'cyborg';
  rig.cyborgAura.visible = showV3Aura && race === 'cyborg';
}

export function createGunGroup(gunId: GunId): THREE.Group {
  const grp = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.78 });

  if (gunId === 'acidum_rifle') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.25), darkMetal);
    body.position.set(0, 0.3, 0.45);
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10),
      new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    );
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.48, 0.38);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.7, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.34, 1.25);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.14), gripMat);
    grip.position.set(0, 0.1, 0.05);
    grp.add(body, tank, barrel, grip);
  } else if (gunId === 'kabucha') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.48, 8), gripMat);
    handle.position.set(0, 0.22, 0.08);
    const forkMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.22,
    });
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.6, 8), forkMat);
    forkL.position.set(-0.22, 0.62, 0.25);
    forkL.rotation.z = 0.42;
    const forkR = forkL.clone();
    forkR.position.x = 0.22;
    forkR.rotation.z = -0.42;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    orb.position.set(0, 0.72, 0.35);
    grp.add(handle, forkL, forkR, orb);
  } else if (gunId === 'soul_guitar') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.14, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35, metalness: 0.4 }),
    );
    body.position.set(0, 0.3, 0.25);
    const skull = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xc084fc }),
    );
    skull.position.set(0, 0.38, 0.32);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 1.05), darkMetal);
    neck.position.set(0, 0.32, 1.0);
    const tip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
    );
    tip.position.set(0, 0.32, 1.55);
    grp.add(body, skull, neck, tip);
  } else {
    // bizarre_rifle
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.15), darkMetal);
    chassis.position.set(0, 0.3, 0.42);
    const glowCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.62),
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    );
    glowCore.position.set(0, 0.35, 0.55);
    for (const bx of [-0.07, 0.07]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.8, 8), darkMetal);
      b.rotation.x = Math.PI / 2;
      b.position.set(bx, 0.32, 1.18);
      grp.add(b);
    }
    grp.add(chassis, glowCore);
  }

  return grp;
}

export interface SeaBeastRig {
  root: THREE.Group;
  segments: THREE.Group[];
  headGroup: THREE.Group;
  jawPivot: THREE.Group;
  muzzleAnchor: THREE.Object3D;
  fins: THREE.Mesh[];
}

export function createSeaBeastModel(): SeaBeastRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x312e81,
    emissiveIntensity: 0.45,
    roughness: 0.38,
    metalness: 0.25,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const spineMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const segments: THREE.Group[] = [];
  const fins: THREE.Mesh[] = [];

  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group();
    const radius = 3.2 - i * 0.22;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius, 5.4, 10), bodyMat);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.1, 4.8, radius * 0.45), bellyMat);
    belly.position.z = radius * 0.65;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 4), spineMat);
    spike.rotation.x = -Math.PI / 2;
    spike.position.z = -radius * 1.05;
    seg.add(body, belly, spike);

    if (i === 2 || i === 4) {
      for (const side of [-1, 1] as const) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.8, 4), bellyMat);
        fin.rotation.z = side * Math.PI * 0.42;
        fin.position.set(side * (radius + 1.4), 0, 0);
        seg.add(fin);
        fins.push(fin);
      }
    }

    seg.position.set(0, 2.5 + i * 3.8, -i * 0.4);
    root.add(seg);
    segments.push(seg);
  }

  // Head + Opening Jaw
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 25.5, 1.2);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.0, 6.8), bodyMat);
  skull.position.z = 1.6;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 4.8), bodyMat);
  snout.position.set(0, 0.2, 5.2);

  for (const side of [-1, 1] as const) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 4.6, 5), spineMat);
    horn.position.set(side * 2.1, 2.6, -1.2);
    horn.rotation.x = -0.55;
    horn.rotation.z = -side * 0.35;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.58, 8, 8), eyeMat);
    eye.position.set(side * 2.55, 0.85, 3.8);
    headGroup.add(horn, eye);
  }

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -1.1, 1.6);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 5.4), bellyMat);
  lowerJaw.position.set(0, -0.4, 2.6);
  jawPivot.add(lowerJaw);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, -0.4, 6.4);
  headGroup.add(skull, snout, jawPivot, muzzleAnchor);
  root.add(headGroup);

  return { root, segments, headGroup, jawPivot, muzzleAnchor, fins };
}

export function animateSeaBeast(rig: SeaBeastRig, time: number, phaseOffset: number, jawOpen: number): void {
  for (let i = 0; i < rig.segments.length; i++) {
    const s = rig.segments[i];
    s.position.x = Math.sin(time * 2.3 + phaseOffset + i * 0.55) * (0.4 + i * 0.25);
    s.rotation.z = Math.cos(time * 2.3 + phaseOffset + i * 0.55) * 0.09;
  }
  rig.headGroup.position.x = Math.sin(time * 2.3 + phaseOffset + 3.2) * 1.4;
  rig.headGroup.rotation.y = Math.cos(time * 1.8 + phaseOffset) * 0.14;
  rig.jawPivot.rotation.x = THREE.MathUtils.lerp(0.08, 0.68, jawOpen);
  for (let f = 0; f < rig.fins.length; f++) {
    rig.fins[f].rotation.y = Math.sin(time * 3.5 + f) * 0.28;
  }
}

export function createQuestExclamationMark(): THREE.Group {
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), goldMat);
  bar.position.y = 0.45;
  const dot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), goldMat);
  dot.position.y = -0.14;
  grp.add(bar, dot);
  grp.name = 'npcMarker';
  return grp;
}
