import * as THREE from 'three';
import { EnemyTypeDef, FruitId, GunId, NpcDef } from '../types/game';
import {
  createBuddhaHalo,
  createFrozenLabBuilding,
  createKitsuneHumanTails,
  createKitsuneModel,
  createLeopardModel,
  createMochiV2Wheel,
  KitsuneRig,
  LeopardRig,
  RaidArenaVisuals,
} from './BeastModels';
import {
  attachMeleeAndSwordModels,
  MeleeAndSwordRig,
} from './MeleeAndSwordModels';
import { createNikaRig, NikaRig } from './nikaRig';
import { buildSea1AndForgottenWorld, ForgottenGravityVisuals } from './sea1WorldBuilder';
import {
  createSahurRig,
  createSaitamaRig,
  SahurRig,
  SaitamaRig,
} from './SahurAndSaitamaModels';
import {
  createRaceV4Rig,
  createTempleOfTimeArena,
  RaceV4Rig,
  TempleArenaVisuals,
} from './RaceV4AndTitan';
import {
  attachRaceV3ToHumanGroup,
  createGunGroup,
  createQuestExclamationMark,
  createRaceV3Accessories,
  RaceV3Rig,
} from './sea4Entities';
import {
  createClothFoldTexture,
  createContactShadowTexture,
  createFaceTexture,
  createGrassTexture,
  createRobloxStudTexture,
  createRoofTileTexture,
  createSandTexture,
  createShoreFoamTexture,
  createSnowTexture,
  createStoneBrickTexture,
  createTempleMarbleTexture,
  createTempleRuneEmissiveTexture,
  createWoodPlankTexture,
} from './textures';
import { applyCinematicFresnel } from './cinematicShader';

export interface CharacterRig {
  root: THREE.Group;
  humanGroup: THREE.Group;
  nikaRig: NikaRig;
  raceRig: RaceV3Rig;
  raceV4Rig: RaceV4Rig;
  torso: THREE.Mesh;
  head: THREE.Mesh;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftArmMesh: THREE.Mesh;
  rightArmMesh: THREE.Mesh;
  leftFistMesh: THREE.Mesh;
  rightFistMesh: THREE.Mesh;
  weaponMount: THREE.Group;
  gunMeshes: Record<GunId, THREE.Group>;
  fruitOrb: THREE.Mesh;
  busoAuraRing: THREE.Mesh;
  skinMat: THREE.MeshStandardMaterial;
  hakiMat: THREE.MeshStandardMaterial;
  kitsuneRig: KitsuneRig;
  leopardRig: LeopardRig;
  kitsuneHumanTails: THREE.Group;
  buddhaHalo: THREE.Group;
  mochiWheel: THREE.Group;
  sahurRig: SahurRig;
  saitamaRig: SaitamaRig;
  meleeSwordRig: MeleeAndSwordRig;
}

export interface WorldEnvironmentResult {
  world: THREE.Group;
  flags: THREE.Mesh[];
  mooredShip: THREE.Group;
  clouds: THREE.Group;
  shoreFoamRings: THREE.Mesh[];
  foamTex: THREE.CanvasTexture;
  snowCrystals: THREE.Mesh[];
  gears: THREE.Mesh[];
  laughTaleBarrier: THREE.Mesh;
  raidArena: RaidArenaVisuals | null;
  templeArena: TempleArenaVisuals;
  forgottenGravity: ForgottenGravityVisuals;
}

function createR15Head(
  faceVariant: 'hero' | 'bandit' | 'monkey' | 'admiral' | 'npc',
  skinColor: number,
  maxAnisotropy: number,
): { headMesh: THREE.Mesh; skinMat: THREE.MeshStandardMaterial } {
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  applyCinematicFresnel(skinMat, {
    rimColor: 0xffedd5,
    rimPower: 2.6,
    rimStrength: 0.42,
    shadowColor: 0xc9826b,
    shadowStrength: 0.45,
  });

  // Ultra-smooth 32-segment rounded cylindrical head profile using LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, -0.38),
    new THREE.Vector2(0.28, -0.38),
    new THREE.Vector2(0.39, -0.31),
    new THREE.Vector2(0.41, -0.18),
    new THREE.Vector2(0.41, 0.18),
    new THREE.Vector2(0.39, 0.31),
    new THREE.Vector2(0.28, 0.38),
    new THREE.Vector2(0.0, 0.38),
  ];
  const headGeo = new THREE.LatheGeometry(pts, 32);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;

  // Expressive 1024px front face decal curved cleanly across +Z face
  const faceTex = createFaceTexture(faceVariant, maxAnisotropy);
  const facePatchGeo = new THREE.CylinderGeometry(0.416, 0.416, 0.56, 32, 1, true, -0.62, 1.24);
  const facePatchMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.58,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const facePatch = new THREE.Mesh(facePatchGeo, facePatchMat);
  headMesh.add(facePatch);

  return { headMesh, skinMat };
}

export function createCharacterModel(maxAnisotropy: number): CharacterRig {
  const root = new THREE.Group();
  const humanGroup = new THREE.Group();
  root.add(humanGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf5c6a5,
    roughness: 0.62,
    metalness: 0.02,
  });
  applyCinematicFresnel(skinMat, {
    rimColor: 0xffedd5,
    rimPower: 2.6,
    rimStrength: 0.42,
    shadowColor: 0xc9826b,
    shadowStrength: 0.45,
  });
  const hakiMat = new THREE.MeshStandardMaterial({
    color: 0x06040b,
    emissive: 0xa855f7,
    emissiveIntensity: 0.98,
    roughness: 0.1,
    metalness: 0.94,
  });

  const clothFoldTex = createClothFoldTexture(maxAnisotropy);
  // Luffy Blue Shorts + Sandals
  const shortsMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    map: clothFoldTex,
    roughness: 0.72,
  });
  applyCinematicFresnel(shortsMat, {
    rimColor: 0xd6bcfa,
    rimPower: 2.4,
    rimStrength: 0.36,
    shadowColor: 0x1e1b4b,
    shadowStrength: 0.42,
  });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
  const jointDarkMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.72 });

  const makeR15Leg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.06, 0);

    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 16), jointDarkMat);
    const upperLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.28, 10, 24), shortsMat);
    upperLeg.position.y = -0.24;
    upperLeg.castShadow = true;

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.5, 0);
    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), skinMat);
    const lowerLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 10, 24), skinMat);
    lowerLeg.position.y = -0.2;
    lowerLeg.castShadow = true;

    const sandal = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 8, 16), skinMat);
    sandal.rotation.x = Math.PI / 2;
    sandal.scale.set(1.22, 1.0, 0.72);
    sandal.position.set(0, -0.44, 0.04);
    sandal.castShadow = true;
    const sandalSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 8, 16), sandalMat);
    sandalSole.rotation.x = Math.PI / 2;
    sandalSole.scale.set(1.26, 1.0, 0.34);
    sandalSole.position.set(0, -0.52, 0.04);

    kneePivot.add(kneeBall, lowerLeg, sandal, sandalSole);
    pivot.add(hipBall, upperLeg, kneePivot);
    return { pivot, kneePivot };
  };
  const leftLeg = makeR15Leg(-0.23);
  const rightLeg = makeR15Leg(0.23);
  humanGroup.add(leftLeg.pivot, rightLeg.pivot);

  // Luffy Red Vest + Open Chest + Gold Sash
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    map: clothFoldTex,
    roughness: 0.65,
  });
  applyCinematicFresnel(vestMat, {
    rimColor: 0xfef2f2,
    rimPower: 2.3,
    rimStrength: 0.45,
    shadowColor: 0x7f1d1d,
    shadowStrength: 0.48,
  });
  const vestTrimMat = new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.72 });
  const sashMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    map: clothFoldTex,
    roughness: 0.38,
    metalness: 0.25,
  });

  // Smooth beveled torso via ExtrudeGeometry (zero sharp boxy corners)
  const torsoShape = new THREE.Shape();
  const tw = 0.41;
  const th = 0.46;
  const tr = 0.1;
  torsoShape.moveTo(-tw + tr, -th);
  torsoShape.lineTo(tw - tr, -th);
  torsoShape.quadraticCurveTo(tw, -th, tw, -th + tr);
  torsoShape.lineTo(tw, th - tr);
  torsoShape.quadraticCurveTo(tw, th, tw - tr, th);
  torsoShape.lineTo(-tw + tr, th);
  torsoShape.quadraticCurveTo(-tw, th, -tw, th - tr);
  torsoShape.lineTo(-tw, -th + tr);
  torsoShape.quadraticCurveTo(-tw, -th, -tw + tr, -th);
  const torsoGeo = new THREE.ExtrudeGeometry(torsoShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    curveSegments: 12,
  });
  torsoGeo.center();

  const torso = new THREE.Mesh(torsoGeo, vestMat);
  torso.position.y = 1.58;
  torso.castShadow = true;
  humanGroup.add(torso);

  const vestOpenChest = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.64, 8, 16), skinMat);
  vestOpenChest.scale.set(1.02, 1.0, 1.62);
  vestOpenChest.position.set(0, 0, 0.02);
  torso.add(vestOpenChest);

  const vestButtonL = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.78, 6, 12), vestTrimMat);
  vestButtonL.position.set(-0.18, 0, 0.23);
  const vestButtonR = vestButtonL.clone();
  vestButtonR.position.x = 0.18;
  torso.add(vestButtonL, vestButtonR);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.5, 0.2, 24), sashMat);
  sash.scale.set(1.04, 1, 0.58);
  sash.position.y = 1.15;
  sash.castShadow = true;
  humanGroup.add(sash);

  // Soft Grounded Contact Shadow directly beneath character feet
  const contactShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.y = 0.05;
  humanGroup.add(contactShadowMesh);

  // R15 Rounded Head + Expressive 256px Face (no hat on head; hat rests behind back in NikaRig)
  const { headMesh: head } = createR15Head('hero', 0xf5c6a5, maxAnisotropy);
  head.position.y = 2.48;
  humanGroup.add(head);

  // R15 Articulated Arms (Red short sleeves + bare rubber forearms + fists)
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    map: clothFoldTex,
    roughness: 0.68,
  });
  applyCinematicFresnel(sleeveMat, {
    rimColor: 0xfef2f2,
    rimPower: 2.3,
    rimStrength: 0.42,
    shadowColor: 0x7f1d1d,
    shadowStrength: 0.45,
  });
  const makeR15Arm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 2.0, 0);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.195, 18, 16), sleeveMat);
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 10, 24), sleeveMat);
    upperArm.position.y = -0.2;
    upperArm.castShadow = true;

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.44, 0);
    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), skinMat);

    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 10, 24), skinMat);
    armMesh.position.y = -0.22;
    armMesh.castShadow = true;

    const fistMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), skinMat);
    fistMesh.position.y = -0.48;
    fistMesh.scale.set(1.0, 1.08, 1.0);

    elbowPivot.add(elbowBall, armMesh, fistMesh);
    pivot.add(shoulderBall, upperArm, elbowPivot);
    return { pivot, elbowPivot, armMesh, fistMesh };
  };

  const leftArm = makeR15Arm(-0.67);
  const rightArm = makeR15Arm(0.67);
  humanGroup.add(leftArm.pivot, rightArm.pivot);

  // Weapon mount attached to right forearm/fist (holds Guns in Slot 2)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.48, 0.18);
  rightArm.elbowPivot.add(weaponMount);

  const gunMeshes: Record<GunId, THREE.Group> = {
    acidum_rifle: createGunGroup('acidum_rifle'),
    kabucha: createGunGroup('kabucha'),
    soul_guitar: createGunGroup('soul_guitar'),
    bizarre_rifle: createGunGroup('bizarre_rifle'),
  };
  (Object.values(gunMeshes) as THREE.Group[]).forEach((g) => {
    g.visible = false;
    weaponMount.add(g);
  });

  const fruitOrb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24, 1),
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
  );
  fruitOrb.position.set(0, -0.52, 0.18);
  fruitOrb.visible = false;
  rightArm.elbowPivot.add(fruitOrb);

  // Buso Haki ground aura ring
  const busoAuraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.25, 24),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    }),
  );
  busoAuraRing.rotation.x = -Math.PI / 2;
  busoAuraRing.position.y = 0.08;
  busoAuraRing.visible = false;
  humanGroup.add(busoAuraRing);

  // ==================== RACE V3 & V4 3D ACCESSORIES ====================
  const raceRig = createRaceV3Accessories();
  attachRaceV3ToHumanGroup(humanGroup, raceRig);

  const raceV4Rig = createRaceV4Rig();
  humanGroup.add(raceV4Rig.root);

  // ==================== GOMU / NIKA GEAR 1-5 RIG ====================
  const nikaRig = createNikaRig(
    humanGroup,
    root,
    leftArm.elbowPivot,
    rightArm.elbowPivot,
    leftLeg.pivot,
    rightLeg.pivot,
    rightLeg.kneePivot,
    head,
    {
      vestMat,
      vestTrimMat,
      shortsMat,
      sashMat,
      sleeveMat,
      skinMat,
      busoMat: hakiMat,
    },
    maxAnisotropy,
  );

  // ==================== BEAST TRANSFORMATION RIGS & ACCESSORIES ====================
  const kitsuneRig = createKitsuneModel();
  kitsuneRig.root.visible = false;
  root.add(kitsuneRig.root);

  const leopardRig = createLeopardModel();
  leopardRig.root.visible = false;
  root.add(leopardRig.root);

  const kitsuneHumanTails = createKitsuneHumanTails();
  kitsuneHumanTails.visible = false;
  kitsuneHumanTails.userData.isBuddhaSkip = true;
  humanGroup.add(kitsuneHumanTails);

  const buddhaHalo = createBuddhaHalo();
  buddhaHalo.visible = false;
  humanGroup.add(buddhaHalo);

  const mochiWheel = createMochiV2Wheel();
  mochiWheel.visible = false;
  humanGroup.add(mochiWheel);

  const rigOut: CharacterRig = {
    root,
    humanGroup,
    nikaRig,
    raceRig,
    raceV4Rig,
    torso,
    head,
    leftArmPivot: leftArm.pivot,
    rightArmPivot: rightArm.pivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftLegPivot: leftArm ? leftLeg.pivot : leftLeg.pivot,
    rightLegPivot: rightLeg.pivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    leftArmMesh: leftArm.armMesh,
    rightArmMesh: rightArm.armMesh,
    leftFistMesh: leftArm.fistMesh,
    rightFistMesh: rightArm.fistMesh,
    weaponMount,
    gunMeshes,
    fruitOrb,
    busoAuraRing,
    skinMat,
    hakiMat,
    kitsuneRig,
    leopardRig,
    kitsuneHumanTails,
    buddhaHalo,
    mochiWheel,
    sahurRig: null as unknown as SahurRig,
    saitamaRig: null as unknown as SaitamaRig,
    meleeSwordRig: null as unknown as MeleeAndSwordRig,
  };

  rigOut.sahurRig = createSahurRig(humanGroup, rightArm.elbowPivot, maxAnisotropy);
  rigOut.saitamaRig = createSaitamaRig(rigOut, maxAnisotropy);
  rigOut.meleeSwordRig = attachMeleeAndSwordModels({
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    head,
  });

  return rigOut;
}

export interface EnemyRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  iceCage: THREE.Mesh;
}

export function createEnemyModel(
  def: EnemyTypeDef,
  maxAnisotropy: number,
): EnemyRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(def.scale);
  root.add(bodyGroup);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: def.primaryColor,
    roughness: 0.7,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: def.secondaryColor,
    roughness: 0.76,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.32,
    metalness: 0.45,
  });

  const makeEnemyLeg = (x: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, 1.0, 0);
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), secondaryMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.25, 5, 8), secondaryMat);
    upper.position.y = -0.25;
    upper.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), secondaryMat);
    knee.position.y = -0.48;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.24, 5, 8), secondaryMat);
    lower.position.y = -0.72;
    lower.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.44), primaryMat);
    boot.position.set(0, -0.9, 0.04);
    legPivot.add(hip, upper, knee, lower, boot);
    return legPivot;
  };

  const leftLeg = makeEnemyLeg(-0.23);
  const rightLeg = makeEnemyLeg(0.23);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.02, 0.5), primaryMat);
  torso.position.y = 1.5;
  torso.castShadow = true;

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 0.53), accentMat);
  belt.position.y = 1.1;

  const variant =
    def.id === 'fire_dragon_king' || def.id === 'mech_thunder_god' ? 'admiral' : 'bandit';
  const skinCol =
    def.id === 'fire_dragon_king'
      ? 0xfca5a5
      : def.id === 'mech_thunder_god'
        ? 0xe0f2fe
        : def.id === 'mech_warrior'
          ? 0x94a3b8
          : 0xeab68b;
  const { headMesh: head, skinMat } = createR15Head(variant, skinCol, maxAnisotropy);
  head.position.y = 2.42;

  const makeEnemyArm = (x: number): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(x, 1.92, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), primaryMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.22, 5, 8), primaryMat);
    upper.position.y = -0.2;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skinMat);
    elbow.position.y = -0.42;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.22, 5, 8), skinMat);
    lower.position.y = -0.62;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.165, 8, 8), skinMat);
    hand.position.y = -0.85;
    armPivot.add(shoulder, upper, elbow, lower, hand);
    return armPivot;
  };

  const leftArm = makeEnemyArm(-0.66);
  const rightArm = makeEnemyArm(0.66);

  bodyGroup.add(leftLeg, rightLeg, torso, belt, head, leftArm, rightArm);

  // Distinct accessories per Sea 4 enemy / boss type
  if (def.id === 'elite_pirate') {
    const hat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.92), accentMat);
    hat.position.y = 2.86;
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.16), accentMat);
    sword.position.set(0, -0.85, 0.55);
    sword.rotation.x = Math.PI / 2;
    rightArm.add(sword);
    bodyGroup.add(hat);
  } else if (def.id === 'marine_captain') {
    const coat = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.38, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }),
    );
    coat.position.set(0, 1.45, -0.34);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.48, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
    );
    cap.position.y = 2.82;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.34), secondaryMat);
    visor.position.set(0, 2.7, 0.34);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.45, 0.2), accentMat);
    blade.position.set(0, -0.82, 0.65);
    blade.rotation.x = Math.PI / 2;
    rightArm.add(blade);
    bodyGroup.add(coat, cap, visor);
  } else if (def.id === 'dragon_guard') {
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 5), cyanGlow);
      horn.position.set(side * 0.28, 2.9, 0);
      horn.rotation.z = -side * 0.35;
      bodyGroup.add(horn);
    }
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), accentMat);
    spear.rotation.x = Math.PI / 2;
    spear.position.set(0, -0.82, 0.85);
    rightArm.add(spear);
  } else if (def.id === 'fire_dragon_king') {
    const cyanFire = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const magmaGlow = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 5), cyanFire);
      horn.position.set(side * 0.36, 3.1, -0.08);
      horn.rotation.z = -side * 0.42;
      horn.rotation.x = -0.35;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 0.1), magmaGlow);
      wing.position.set(side * 1.05, 1.95, -0.45);
      wing.rotation.z = side * 0.28;
      wing.rotation.y = -side * 0.32;
      bodyGroup.add(horn, wing);
    }
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cyanFire);
    chestCore.position.set(0, 1.68, 0.32);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.34), cyanFire);
    blade.position.set(0, -0.82, 0.95);
    blade.rotation.x = Math.PI / 2;
    rightArm.add(blade);
    bodyGroup.add(chestCore);
  } else if (def.id === 'mech_warrior') {
    const laserMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.25), laserMat);
    visor.position.set(0, 2.48, 0.34);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.15, 8), accentMat);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(0, -0.82, 0.55);
    rightArm.add(cannon);
    bodyGroup.add(visor);
  } else if (def.id === 'mech_thunder_god' || def.bossKind === 'thunder_god') {
    const thunderGold = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.09, 6, 24), thunderGold);
    halo.position.set(0, 2.25, -0.48);
    bodyGroup.add(halo);
    for (let d = 0; d < 4; d++) {
      const ang = -Math.PI * 0.45 + (d / 3) * Math.PI * 0.9;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10), thunderGold);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(Math.sin(ang) * 1.35, 2.25 + Math.cos(ang) * 1.35, -0.48);
      bodyGroup.add(drum);
    }
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), thunderGold);
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0, -0.85, 0.95);
    rightArm.add(staff);
  } else if (def.bossKind === 'gorilla_king' || def.id === 'monkey' || def.id === 'gorilla') {
    const furMat = new THREE.MeshStandardMaterial({ color: def.primaryColor, roughness: 0.9 });
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), furMat);
      ear.position.set(side * 0.44, 2.46, 0);
      bodyGroup.add(ear);
    }
    if (def.bossKind === 'gorilla_king') {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.36, 0.36, 8),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }),
      );
      crown.position.y = 2.96;
      bodyGroup.add(crown);
    }
  } else if (def.bossKind === 'bobby') {
    const clownNose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), secondaryMat);
    clownNose.position.set(0, 2.42, 0.44);
    const hat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.85), primaryMat);
    hat.position.y = 2.86;
    const knife = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.18), accentMat);
    knife.position.set(0, -0.85, 0.45);
    knife.rotation.x = Math.PI / 2;
    rightArm.add(knife);
    bodyGroup.add(clownNose, hat);
  } else if (def.bossKind === 'yeti') {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 6), hornMat);
      horn.position.set(side * 0.32, 2.95, 0);
      horn.rotation.z = -side * 0.4;
      bodyGroup.add(horn);
    }
  } else if (def.bossKind === 'vice_admiral') {
    const coat = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 1.5, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
    );
    coat.position.set(0, 1.48, -0.35);
    for (const side of [-1, 1] as const) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.34), accentMat);
      ep.position.set(side * 0.65, 2.08, 0);
      bodyGroup.add(ep);
    }
    const saber = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.75, 0.24), accentMat);
    saber.position.set(0, -0.85, 0.72);
    saber.rotation.x = Math.PI / 2;
    rightArm.add(saber);
    bodyGroup.add(coat);
  } else if (def.bossKind === 'warden' || def.bossKind === 'chief_warden') {
    const hornMat = new THREE.MeshStandardMaterial({
      color: def.bossKind === 'chief_warden' ? 0xd946ef : 0x64748b,
      roughness: 0.4,
    });
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.68, 6), hornMat);
      horn.position.set(side * 0.28, 2.96, 0.06);
      horn.rotation.z = -side * 0.25;
      bodyGroup.add(horn);
    }
    if (def.bossKind === 'chief_warden') {
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 });
      for (const side of [-1, 1] as const) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.12), wingMat);
        wing.position.set(side * 0.85, 1.75, -0.38);
        wing.rotation.z = side * 0.32;
        bodyGroup.add(wing);
      }
    }
  } else if (def.bossKind === 'swan') {
    const featherMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });
    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.14), featherMat);
      wing.position.set(side * 0.9, 1.9, -0.34);
      wing.rotation.z = side * 0.45;
      bodyGroup.add(wing);
    }
  } else if (def.bossKind === 'colosseum_boss') {
    const crestMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.35, 0.9), accentMat);
    helm.position.y = 2.84;
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.95), crestMat);
    plume.position.set(0, 3.22, -0.05);
    const gladius = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 0.28), accentMat);
    gladius.position.set(0, -0.82, 0.78);
    gladius.rotation.x = Math.PI / 2;
    rightArm.add(gladius);
    bodyGroup.add(helm, plume);
  } else if (def.bossKind === 'cyborg_boss') {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.18, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    visor.position.set(0, 2.48, 0.35);
    const armCannon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 1.35, 10), accentMat);
    armCannon.rotation.x = Math.PI / 2;
    armCannon.position.set(0, -0.82, 0.62);
    rightArm.add(armCannon);
    bodyGroup.add(visor);
  } else if (def.id === 'dough_king') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.16, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 }),
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.08;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.42, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }),
    );
    crown.position.y = 2.95;
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 6, 24),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xe879f9,
        emissiveIntensity: 1.25,
        roughness: 0.15,
      }),
    );
    haloRing.position.set(0, 2.2, -0.45);
    bodyGroup.add(scarf, crown, haloRing);
  } else if (def.id === 'raid_flame_boss' || def.id === 'raid_ice_boss') {
    const auraColor = def.id === 'raid_flame_boss' ? 0xf97316 : 0x38bdf8;
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 0.7, 6),
      new THREE.MeshStandardMaterial({
        color: auraColor,
        emissive: auraColor,
        emissiveIntensity: 1.25,
        roughness: 0.15,
      }),
    );
    crown.position.y = 3.05;
    bodyGroup.add(crown);
  } else {
    const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.16, 14), accentMat);
    bandana.position.y = 2.72;
    bodyGroup.add(bandana);
  }

  // Freeze block visual (shown when hit by Ice Fruit Z)
  const iceCage = new THREE.Mesh(
    new THREE.BoxGeometry(1.6 * def.scale, 3.2 * def.scale, 1.6 * def.scale),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.58,
      roughness: 0.1,
    }),
  );
  iceCage.position.y = 1.6 * def.scale;
  iceCage.visible = false;
  root.add(iceCage);

  return { root, bodyGroup, head, leftArm, rightArm, leftLeg, rightLeg, iceCage };
}

export function createNpcModel(npc: NpcDef, maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const colors: Record<NpcDef['type'], { shirt: number; hat: number; marker: number }> = {
    quest: { shirt: 0x2563eb, hat: 0xfacc15, marker: 0xfacc15 },
    boat: { shirt: 0x0ea5e9, hat: 0xf8fafc, marker: 0x38bdf8 },
    gun: { shirt: 0x334155, hat: 0xf97316, marker: 0xfb923c },
    gacha: { shirt: 0x7e22ce, hat: 0xe879f9, marker: 0xc084fc },
    scientist: { shirt: 0xf8fafc, hat: 0x06b6d4, marker: 0x22d3ee },
    race: { shirt: 0x0f766e, hat: 0x67e8f9, marker: 0x22d3ee },
    awakener: { shirt: 0x581c87, hat: 0xf0abfc, marker: 0xe879f9 },
    v4_archmage: { shirt: 0xf8fafc, hat: 0xfacc15, marker: 0xfacc15 },
    melee_master: { shirt: 0x0f172a, hat: 0xf97316, marker: 0x38bdf8 },
    sword_master: { shirt: 0x3b0764, hat: 0xe879f9, marker: 0x34d399 },
    race_alchemist: { shirt: 0x065f46, hat: 0x34d399, marker: 0x10b981 },
  };
  const pal = colors[npc.type];

  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: pal.shirt, roughness: 0.65 });

  // R15 Articulated NPC Legs
  for (const lx of [-0.23, 0.23]) {
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), legMat);
    hip.position.set(lx, 0.96, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.24, 5, 8), legMat);
    thigh.position.set(lx, 0.72, 0);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), legMat);
    knee.position.set(lx, 0.48, 0);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 5, 8), legMat);
    shin.position.set(lx, 0.24, 0);
    group.add(hip, thigh, knee, shin);
  }

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.02, 0.5), shirtMat);
  torso.position.y = 1.5;
  torso.castShadow = true;

  // R15 Rounded Head + Expressive NPC Face
  const { headMesh: head, skinMat } = createR15Head('npc', 0xf5cfa8, maxAnisotropy);
  head.position.y = 2.42;

  // R15 Rounded NPC Arms
  for (const ax of [-0.66, 0.66]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), shirtMat);
    shoulder.position.set(ax, 1.9, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.22, 5, 8), shirtMat);
    upper.position.set(ax, 1.7, 0);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skinMat);
    elbow.position.set(ax, 1.48, 0);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.22, 5, 8), skinMat);
    lower.position.set(ax, 1.28, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.165, 8, 8), skinMat);
    hand.position.set(ax, 1.05, 0);
    group.add(shoulder, upper, elbow, lower, hand);
  }

  // NPC Wide-Brim Hat
  const hatMat = new THREE.MeshStandardMaterial({ color: pal.hat, roughness: 0.42 });
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.08, 16), hatMat);
  hatBrim.position.y = 2.82;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.28, 16), hatMat);
  hatCrown.position.y = 2.98;

  // NPC Cape
  const npcCape = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 1.15, 0.07),
    new THREE.MeshStandardMaterial({ color: pal.hat, roughness: 0.8 }),
  );
  npcCape.position.set(0, 1.42, -0.3);
  npcCape.rotation.x = 0.12;

  group.add(torso, head, hatBrim, hatCrown, npcCape);

  if (npc.type === 'quest') {
    const qMark = createQuestExclamationMark();
    qMark.position.y = 3.95;
    group.add(qMark);
  } else {
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color: pal.marker,
        emissive: pal.marker,
        emissiveIntensity: 1.35,
        roughness: 0.15,
      }),
    );
    marker.position.y = 3.78;
    marker.name = 'npcMarker';
    group.add(marker);
  }

  if (npc.type === 'gacha') {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.75, 1.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 }),
    );
    pedestal.position.set(1.5, 0.55, 0.3);
    const swirlFruit = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa855f7,
        emissiveIntensity: 1.25,
        roughness: 0.2,
      }),
    );
    swirlFruit.position.set(1.5, 1.48, 0.3);
    swirlFruit.name = 'npcMarker';
    group.add(pedestal, swirlFruit);
  } else if (npc.type === 'v4_archmage') {
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      metalness: 0.85,
      roughness: 0.2,
    });
    const robeSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.76, 1.05, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }),
    );
    robeSkirt.position.y = 0.55;
    const goldHem = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 16), goldTrimMat);
    goldHem.rotation.x = Math.PI / 2;
    goldHem.position.y = 0.08;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 20), goldTrimMat);
    halo.position.set(0, 2.25, -0.38);
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.2, 8), goldTrimMat);
    staffShaft.position.set(0.92, 1.6, 0.25);
    const staffGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    staffGem.position.set(0.92, 3.35, 0.25);
    staffGem.name = 'npcMarker';
    group.add(robeSkirt, goldHem, halo, staffShaft, staffGem);
  } else if (npc.type === 'melee_master') {
    const auraColor = npc.meleeId === 'sanguine_art' ? 0xef4444 : npc.meleeId === 'dragon_talon' ? 0xf97316 : npc.meleeId === 'electric_claw' ? 0xc084fc : 0x38bdf8;
    const fistOrb = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color: auraColor }),
    );
    fistOrb.position.set(0, 1.7, -0.36);
    group.add(fistOrb);
  } else if (npc.type === 'sword_master') {
    const bladeColor = npc.swordId === 'ttk' ? 0x34d399 : npc.swordId === 'kraken_trident' ? 0x22d3ee : 0xe879f9;
    const bladeMat = new THREE.MeshBasicMaterial({ color: bladeColor });
    for (const s of [-1, 1]) {
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.14), bladeMat);
      hilt.position.set(0, 1.85, -0.36);
      hilt.rotation.z = s * 0.55;
      group.add(hilt);
    }
  }

  return group;
}

export function createBoatModel(maxAnisotropy: number, withWindSail = false): THREE.Group {
  const boat = new THREE.Group();
  const woodTex = createWoodPlankTexture(maxAnisotropy);
  const hullMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x92400e,
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.75,
    roughness: 0.25,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  // Main hull + pointed bow
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.25, 8.2), hullMat);
  hull.position.y = 0.45;
  hull.castShadow = true;
  hull.receiveShadow = true;

  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.35, 3.2, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.25, 1, 0.55);
  bow.position.set(0, 0.45, 5.6);
  bow.castShadow = true;

  // Raised stern cabin platform
  const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.85, 2.4), hullMat);
  sternDeck.position.set(0, 1.25, -2.8);
  sternDeck.castShadow = true;

  // Deck gunwales
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, 8.2), trimMat);
  railL.position.set(-2.0, 1.25, 0);
  const railR = railL.clone();
  railR.position.x = 2.0;

  // Helm / steering wheel
  const helmPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 0.45), hullMat);
  helmPost.position.set(0, 1.85, -2.1);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 8, 14), trimMat);
  wheel.position.set(0, 2.3, -1.8);

  // Mast + Yardarm + Curved Wind-Filled Sail + Pirate Flag
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 8.6, 10), hullMat);
  mast.position.set(0, 5.1, 0.4);
  mast.castShadow = true;

  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.6, 8), hullMat);
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, 7.9, 0.55);

  let sail: THREE.Mesh;
  if (withWindSail) {
    // Wind-inflated curved cylinder segment sail!
    const curvedGeo = new THREE.CylinderGeometry(3.2, 3.2, 4.6, 14, 1, true, -0.82, 1.64);
    sail = new THREE.Mesh(curvedGeo, sailMat);
    sail.position.set(0, 5.4, -1.65);
  } else {
    sail = new THREE.Mesh(new THREE.BoxGeometry(4.9, 4.4, 0.14), sailMat);
    sail.position.set(0, 5.4, 0.62);
  }
  sail.castShadow = true;

  const emblem = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }),
  );
  emblem.scale.set(1, 1, 0.25);
  emblem.position.set(0, 5.4, withWindSail ? 1.56 : 0.72);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.92, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 }),
  );
  flag.position.set(0.95, 9.1, 0.4);

  // Warm glowing bow lantern
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  );
  lantern.position.set(0, 1.4, 6.75);

  boat.add(hull, bow, sternDeck, railL, railR, helmPost, wheel, mast, yard, sail, emblem, flag, lantern);
  return boat;
}

function createPalmTree(maxAnisotropy: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.88,
    map: createWoodPlankTexture(maxAnisotropy),
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });

  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.03, 0.4 - i * 0.03, 2.2, 7), trunkMat);
    seg.position.set(i * 0.22, 1.0 + i * 2.0, 0);
    seg.rotation.z = -0.08 * i;
    seg.castShadow = true;
    tree.add(seg);
  }

  const topX = 0.66;
  const topY = 8.1;
  for (let a = 0; a < 7; a++) {
    const ang = (a / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 0.95), leafMat);
    frond.position.set(
      topX + Math.cos(ang) * 1.48,
      topY - 0.12,
      Math.sin(ang) * 1.48,
    );
    frond.rotation.y = -ang;
    frond.rotation.z = -0.25;
    frond.castShadow = true;
    tree.add(frond);
  }
  tree.scale.setScalar(scale);
  return tree;
}

function createJungleTree(maxAnisotropy: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    map: createWoodPlankTexture(maxAnisotropy, 3),
    roughness: 0.9,
  });
  const canopyDark = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.78 });
  const canopyMid = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.74 });
  const canopyBright = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.2, 10.2, 9), barkMat);
  trunk.position.y = 5.1;
  trunk.castShadow = true;

  // Buttress roots at base
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.6, 1.4), barkMat);
    root.position.set(Math.cos(ang) * 1.05, 1.0, Math.sin(ang) * 1.05);
    root.rotation.y = -ang;
    root.rotation.x = 0.35;
    tree.add(root);
  }

  // Multi-layered lush foliage canopies (4 distinct tiers)
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, 6.6), canopyDark);
  c1.position.y = 9.2;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.1, 5.2), canopyMid);
  c2.position.set(0.4, 11.1, -0.3);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 3.8), canopyBright);
  c3.position.set(-0.2, 12.8, 0.2);
  c3.castShadow = true;
  const c4 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 2.2), canopyBright);
  c4.position.y = 14.1;

  // Hanging jungle vines
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75 });
  for (let v = 0; v < 4; v++) {
    const ang = (v / 4) * Math.PI * 2;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 5), vineMat);
    vine.position.set(Math.cos(ang) * 2.5, 6.8, Math.sin(ang) * 2.5);
    tree.add(vine);
  }

  tree.add(trunk, c1, c2, c3, c4);
  tree.scale.setScalar(scale);
  return tree;
}

function createSnowPine(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.5, 3.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }),
  );
  trunk.position.y = 1.6;
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

  for (let i = 0; i < 3; i++) {
    const r = 2.6 - i * 0.6;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 2.8, 7), pineMat);
    cone.position.y = 3.8 + i * 2.0;
    cone.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.65, 1.1, 7), snowMat);
    cap.position.y = 4.7 + i * 2.0;
    tree.add(cone, cap);
  }
  tree.add(trunk);
  tree.scale.setScalar(scale);
  return tree;
}

function createWoodenCrateAndBarrels(woodMat: THREE.Material): THREE.Group {
  const stack = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.35 });

  const makeCrate = (size: number) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), woodMat);
    c.castShadow = true;
    c.receiveShadow = true;
    return c;
  };

  const c1 = makeCrate(1.3);
  c1.position.set(0, 0.65, 0);
  const c2 = makeCrate(1.25);
  c2.position.set(1.4, 0.625, 0.15);
  c2.rotation.y = 0.25;
  const c3 = makeCrate(1.1);
  c3.position.set(0.65, 1.85, 0.05);
  c3.rotation.y = -0.3;

  // Barrel with iron hoops
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.52, 1.35, 10), woodMat);
  barrel.position.set(-1.3, 0.675, 0.25);
  barrel.castShadow = true;
  const hoop1 = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.1, 10), ironMat);
  hoop1.position.set(-1.3, 1.05, 0.25);
  const hoop2 = hoop1.clone();
  hoop2.position.y = 0.35;

  stack.add(c1, c2, c3, barrel, hoop1, hoop2);
  return stack;
}

function createDockMesh(maxAnisotropy: number, withCrates = false): THREE.Group {
  const dock = new THREE.Group();
  const woodTex = createWoodPlankTexture(maxAnisotropy);
  const studWoodTex = createRobloxStudTexture('#92400e', 'rgba(255,255,255,0.2)', 'rgba(0,0,0,0.28)', maxAnisotropy, 3, 6);
  const plankMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });
  const railMat = new THREE.MeshStandardMaterial({ map: studWoodTex, roughness: 0.75 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.6, 24), plankMat);
  deck.position.set(0, 1.4, 12);
  deck.receiveShadow = true;
  deck.castShadow = true;
  dock.add(deck);

  // Curb beams along dock edges
  for (const x of [-4.05, 4.05]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 24), railMat);
    curb.position.set(x, 1.82, 12);
    curb.castShadow = true;
    dock.add(curb);
  }

  // Mooring posts & glowing lanterns lined along the entire pier!
  for (let z = 4; z <= 22; z += 6) {
    for (const x of [-3.85, 3.85]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 5.2, 8), postMat);
      post.position.set(x, 0.8, z);
      post.castShadow = true;
      dock.add(post);

      const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.14), postMat);
      lampArm.position.set(x * 0.92, 3.35, z);

      const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 4), postMat);
      lampCap.position.set(x, 3.68, z);
      lampCap.rotation.y = Math.PI / 4;

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.46), lampGlowMat);
      lamp.position.set(x, 3.32, z);
      dock.add(lampArm, lampCap, lamp);
    }
  }

  if (withCrates) {
    const dockCrates = createWoodenCrateAndBarrels(plankMat);
    dockCrates.position.set(-2.3, 1.7, 7.5);
    dockCrates.scale.setScalar(0.85);
    dock.add(dockCrates);
  }

  return dock;
}

function createStarterHarborBuilding(
  maxAnisotropy: number,
  flagsOut: THREE.Mesh[],
): THREE.Group {
  const bldg = new THREE.Group();
  const wallTex = createRobloxStudTexture('#e2e8f0', 'rgba(255,255,255,0.45)', 'rgba(15,23,42,0.18)', maxAnisotropy, 4, 3, true);
  const stoneStudTex = createRobloxStudTexture('#64748b', 'rgba(255,255,255,0.22)', 'rgba(15,23,42,0.28)', maxAnisotropy, 4, 2, true);
  const roofTex = createRoofTileTexture(maxAnisotropy, 4);
  const woodTex = createWoodPlankTexture(maxAnisotropy, 2);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneStudTex, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });
  const glowWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.45,
    roughness: 0.12,
  });

  // 1. Stone foundation plinth + front porch steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.8, 9.8), stoneMat);
  plinth.position.y = 0.4;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 2.4), stoneMat);
  porchStep.position.set(0, 0.22, 5.8);
  porchStep.receiveShadow = true;
  bldg.add(plinth, porchStep);

  // 2. Ground Floor (Floor 1)
  const floor1 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.4, 8.6), wallMat);
  floor1.position.y = 3.0;
  floor1.castShadow = true;
  floor1.receiveShadow = true;
  bldg.add(floor1);

  // Wooden corner pillars + door frame
  for (const px of [-5.7, 5.7]) {
    for (const pz of [-4.3, 4.3]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.6, 0.55), woodMat);
      col.position.set(px, 5.1, pz);
      col.castShadow = true;
      bldg.add(col);
    }
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.1, 0.22), woodMat);
  door.position.set(0, 2.35, 4.32);
  bldg.add(door);

  // 3. Second Floor (Floor 2) + Balcony overhang roof
  const eavesRoof = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.42, 10.0), roofMat);
  eavesRoof.position.y = 5.35;
  eavesRoof.castShadow = true;
  const floor2 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.8, 7.8), wallMat);
  floor2.position.y = 7.45;
  floor2.castShadow = true;
  floor2.receiveShadow = true;
  bldg.add(eavesRoof, floor2);

  // Glowing Glass Windows on Floor 1 & Floor 2
  const winSpots: Array<[number, number, number, number, number]> = [
    [-3.4, 3.1, 4.34, 1.6, 1.5],
    [3.4, 3.1, 4.34, 1.6, 1.5],
    [-2.8, 7.5, 3.94, 1.5, 1.5],
    [0.0, 7.5, 3.94, 1.5, 1.5],
    [2.8, 7.5, 3.94, 1.5, 1.5],
    [-5.34, 3.1, 0, 0.22, 1.5],
    [5.34, 3.1, 0, 0.22, 1.5],
  ];
  for (const [wx, wy, wz, ww, wh] of winSpots) {
    const isSide = Math.abs(wx) > 5;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(isSide ? 0.26 : ww + 0.25, wh + 0.25, isSide ? 1.85 : 0.22),
      woodMat,
    );
    frame.position.set(wx, wy, wz);
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(isSide ? 0.3 : ww, wh, isSide ? 1.6 : 0.25),
      glowWindowMat,
    );
    pane.position.set(wx, wy, wz);
    bldg.add(frame, pane);
  }

  // 4. Red Tile Pitched Roof (2nd floor main roof)
  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.4, 4), roofMat);
  mainRoof.position.y = 11.05;
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.18, 1.0, 0.92);
  mainRoof.castShadow = true;
  bldg.add(mainRoof);

  // 5. Watchtower (Tháp canh hải tặc) attached on back-right corner + Waving Pirate Flag!
  const tower = new THREE.Group();
  tower.position.set(4.5, 0.8, -2.5);
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 11.5, 3.4), stoneMat);
  towerBase.position.y = 5.75;
  towerBase.castShadow = true;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.45, 4.3), woodMat);
  deck.position.y = 11.7;
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.3, 4), roofMat);
  towerRoof.position.y = 14.3;
  towerRoof.rotation.y = Math.PI / 4;
  // Observation posts
  for (const cx of [-1.7, 1.7]) {
    for (const cz of [-1.7, 1.7]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.7, 0.28), woodMat);
      post.position.set(cx, 12.6, cz);
      tower.add(post);
    }
  }
  // Watchtower lantern
  const towerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), glowWindowMat);
  towerLamp.position.set(0, 12.65, 1.9);

  // Flagpole + Animated Waving Pirate Flag
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 3.8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.3 }),
  );
  pole.position.y = 16.8;
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.35, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 }),
  );
  flag.position.set(1.25, 17.9, 0);
  // White skull emblem on flag
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
  );
  skull.scale.set(1, 1, 0.35);
  flag.add(skull);
  flagsOut.push(flag);

  tower.add(towerBase, deck, towerRoof, towerLamp, pole, flag);
  bldg.add(tower);

  // Stacked crates & barrels right beside harbor porch
  const harborCrates = createWoodenCrateAndBarrels(woodMat);
  harborCrates.position.set(-6.8, 0, 3.6);
  bldg.add(harborCrates);

  return bldg;
}

export function createWorldEnvironment(maxAnisotropy: number): WorldEnvironmentResult {
  const world = new THREE.Group();
  const flags: THREE.Mesh[] = [];
  const shoreFoamRings: THREE.Mesh[] = [];
  const snowCrystals: THREE.Mesh[] = [];
  const gears: THREE.Mesh[] = [];

  const sandTex = createSandTexture(maxAnisotropy, 7);
  const grassTex = createGrassTexture('#22c55e', '#4ade80', '#16a34a', maxAnisotropy, 7);
  const stoneTex = createStoneBrickTexture(maxAnisotropy, 3);
  const studStoneTex = createRobloxStudTexture('#64748b', 'rgba(255,255,255,0.22)', 'rgba(15,23,42,0.28)', maxAnisotropy, 4, 2, true);
  const marbleTex = createRobloxStudTexture('#e2e8f0', 'rgba(255,255,255,0.4)', 'rgba(148,163,184,0.25)', maxAnisotropy, 4, 2, true);
  const ancientPlazaTex = createTempleMarbleTexture(maxAnisotropy, 4);
  const ancientPlazaRuneTex = createTempleRuneEmissiveTexture(maxAnisotropy, 4);
  const foamTex = createShoreFoamTexture(maxAnisotropy);

  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.88 });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.84 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 });
  const studStoneMat = new THREE.MeshStandardMaterial({
    map: ancientPlazaTex,
    emissive: 0xd97706,
    emissiveMap: ancientPlazaRuneTex,
    emissiveIntensity: 0.22,
    roughness: 0.62,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: ancientPlazaTex,
    roughness: 0.45,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.24 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34 });
  const cyanLavaMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.2,
  });

  const foamMat = new THREE.MeshBasicMaterial({
    map: foamTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const addShoreFoam = (cx: number, cz: number, innerR: number, outerR: number) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 48, 1), foamMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cx, 0.16, cz);
    world.add(ring);
    shoreFoamRings.push(ring);
  };

  // ==================== 1. ĐẢO TRUNG TÂM (0, 0) ====================
  const central = new THREE.Group();
  const cBeach = new THREE.Mesh(new THREE.CylinderGeometry(58, 64, 4.4, 28), sandMat);
  cBeach.position.y = 0.05;
  cBeach.receiveShadow = true;
  const cGrass = new THREE.Mesh(new THREE.CylinderGeometry(46, 48, 3.6, 24), grassMat);
  cGrass.position.y = 1.65;
  cGrass.receiveShadow = true;
  const cPlaza = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 3.6, 24), studStoneMat);
  cPlaza.position.set(0, 3.45, -12);
  cPlaza.receiveShadow = true;

  // Pirate Harbor Building (West Side) + Marine White Fortress (East Side)
  const pirateHarbor = createStarterHarborBuilding(maxAnisotropy, flags);
  pirateHarbor.position.set(-28, 3.35, -16);
  pirateHarbor.rotation.y = 0.42;
  central.add(pirateHarbor);

  // White Marine Fortress on the East Side
  const marineFort = new THREE.Group();
  marineFort.position.set(30, 3.35, -16);
  marineFort.rotation.y = -0.4;
  const fortBase = new THREE.Mesh(new THREE.BoxGeometry(15, 7.5, 11), marbleMat);
  fortBase.position.y = 3.75;
  fortBase.castShadow = true;
  fortBase.receiveShadow = true;
  const fortKeep = new THREE.Mesh(new THREE.BoxGeometry(7.5, 12.5, 7.5), marbleMat);
  fortKeep.position.set(0, 6.25, -1);
  fortKeep.castShadow = true;
  const marineTrim = new THREE.Mesh(
    new THREE.BoxGeometry(15.4, 0.9, 11.4),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }),
  );
  marineTrim.position.y = 7.6;
  const marineFlag = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.4, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
  );
  marineFlag.position.set(1.4, 15.2, -1);
  const marinePole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8), goldMat);
  marinePole.position.set(0, 14.2, -1);
  flags.push(marineFlag);
  marineFort.add(fortBase, fortKeep, marineTrim, marineFlag, marinePole);
  central.add(marineFort);

  const centralLab = createFrozenLabBuilding(maxAnisotropy);
  centralLab.position.set(0, 5.2, -26);
  centralLab.scale.setScalar(0.82);
  central.add(centralLab);

  const centralDock = createDockMesh(maxAnisotropy, true);
  centralDock.position.set(0, 0, 46);
  const mooredShip = createBoatModel(maxAnisotropy, true);
  mooredShip.position.set(-18, 0.14, 72);
  mooredShip.rotation.y = 0.35;
  world.add(mooredShip);

  for (const [px, pz, sc] of [
    [-34, 28, 1.0],
    [34, 28, 0.95],
    [-40, 2, 1.05],
    [40, 4, 1.0],
    [-14, 34, 0.88],
    [16, 34, 0.9],
  ] as Array<[number, number, number]>) {
    const p = createPalmTree(maxAnisotropy, sc);
    p.position.set(px, 3.3, pz);
    central.add(p);
  }
  central.add(cBeach, cGrass, cPlaza, centralDock);
  world.add(central);
  addShoreFoam(0, 0, 58.5, 65.5);

  // ==================== 2. ĐẢO LONG TỘC CỔ ĐẠI (290, -290) ====================
  const dragonIsle = new THREE.Group();
  dragonIsle.position.set(290, 0, -290);

  const dBeach = new THREE.Mesh(new THREE.CylinderGeometry(60, 66, 4.4, 28), stoneMat);
  dBeach.position.y = 0.05;
  dBeach.receiveShadow = true;
  const dPlateau = new THREE.Mesh(
    new THREE.CylinderGeometry(48, 50, 3.8, 24),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.78 }),
  );
  dPlateau.position.y = 1.9;
  dPlateau.receiveShadow = true;
  const dArena = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 4.8, 20), marbleMat);
  dArena.position.set(4, 3.8, -22);
  dArena.receiveShadow = true;

  // Marble Temple Pillars
  for (const [ox, oz] of [
    [-11, -11],
    [11, -11],
    [-11, 11],
    [11, 11],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 9.5, 10), marbleMat);
    p.position.set(4 + ox, 10.5, -22 + oz);
    p.castShadow = true;
    const rune = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.45, 10), cyanLavaMat);
    rune.position.set(4 + ox, 9.5, -22 + oz);
    dragonIsle.add(p, rune);
  }

  // Giant Volcano Erupting Glowing Cyan-Blue Lava
  const volcano = new THREE.Mesh(
    new THREE.ConeGeometry(18, 24, 10, 1, false),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }),
  );
  volcano.position.set(-24, 14, -22);
  volcano.castShadow = true;
  const craterLava = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.2, 2.2, 12), cyanLavaMat);
  craterLava.position.set(-24, 25.2, -22);
  const lavaStream = new THREE.Mesh(new THREE.BoxGeometry(3.4, 20, 1.8), cyanLavaMat);
  lavaStream.position.set(-18.5, 14.5, -16.5);
  lavaStream.rotation.z = -0.52;
  lavaStream.rotation.x = 0.42;
  dragonIsle.add(volcano, craterLava, lavaStream);

  for (let c = 0; c < 6; c++) {
    const ang = (c / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), cyanLavaMat);
    shard.position.set(-24 + Math.cos(ang) * 14, 7.5 + (c % 2) * 2.5, -22 + Math.sin(ang) * 14);
    snowCrystals.push(shard);
    dragonIsle.add(shard);
  }

  // Volcano Crater Rim Platform + Obsidian Ramp for Dragon Talon Master (276, -314)
  const craterDeck = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 2.2, 14), stoneMat);
  craterDeck.position.set(-14, 10.4, -24);
  craterDeck.receiveShadow = true;
  const craterRing = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.26, 6, 18), cyanLavaMat);
  craterRing.rotation.x = Math.PI / 2;
  craterRing.position.set(-14, 11.55, -24);
  for (let s = 0; s < 8; s++) {
    const tS = (s + 0.5) / 8;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 5.2), stoneMat);
    step.position.set(THREE.MathUtils.lerp(0, -14, tS), THREE.MathUtils.lerp(6.2, 11.5, tS) - 0.6, -24);
    dragonIsle.add(step);
  }
  dragonIsle.add(craterDeck, craterRing);

  const dragonDock = createDockMesh(maxAnisotropy, false);
  dragonDock.position.set(242 - 290, 0, -242 - -290);
  dragonDock.rotation.y = Math.atan2(-0.71, 0.71);
  dragonIsle.add(dBeach, dPlateau, dArena, dragonDock);
  world.add(dragonIsle);
  addShoreFoam(290, -290, 60.5, 67.5);

  // ==================== 3. THÀNH PHỐ BÁNH RĂNG (-290, -280) ====================
  const gearCity = new THREE.Group();
  gearCity.position.set(-290, 0, -280);

  const gBase = new THREE.Mesh(new THREE.CylinderGeometry(58, 63, 4.4, 24), darkSteelMat);
  gBase.position.y = 0.4;
  gBase.receiveShadow = true;
  const gDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(46, 48, 4.0, 22),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.4 }),
  );
  gDeck.position.y = 2.2;
  gDeck.receiveShadow = true;
  const gBossPad = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 4.8, 20), brassMat);
  gBossPad.position.set(-2, 4.1, -24);
  gBossPad.receiveShadow = true;

  // Cloud support rings around Gear City
  const cloudRingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(7.2, 10, 8), cloudRingMat);
    puff.scale.set(1.4, 0.55, 1.2);
    puff.position.set(Math.cos(a) * 52, 1.8, Math.sin(a) * 52);
    gearCity.add(puff);
  }

  // 5 Giant Rotating Golden 3D Gears
  const makeGoldenGear = (radius: number, thick: number): THREE.Mesh => {
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thick, 12), brassMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.4, radius * 0.4, thick + 0.5, 10), darkSteelMat);
    gear.add(hub);
    for (let t = 0; t < 8; t++) {
      const ang = (t / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.34, thick * 0.9, radius * 0.42), goldMat);
      tooth.position.set(Math.cos(ang) * radius * 1.05, 0, Math.sin(ang) * radius * 1.05);
      tooth.rotation.y = -ang;
      gear.add(tooth);
    }
    return gear;
  };

  const gearSpecs: Array<{ x: number; y: number; z: number; r: number; rx: number; rz: number }> = [
    { x: -24, y: 12, z: -26, r: 8.5, rx: Math.PI / 2, rz: 0 },
    { x: 24, y: 14, z: -24, r: 7.5, rx: Math.PI / 2, rz: 0.35 },
    { x: -2, y: 20, z: -44, r: 10.5, rx: Math.PI / 2, rz: 0 },
    { x: -34, y: 8.5, z: 12, r: 6.5, rx: 0, rz: 0 },
    { x: 30, y: 9.0, z: 8, r: 7.0, rx: 0, rz: 0 },
  ];
  for (const gs of gearSpecs) {
    const g = makeGoldenGear(gs.r, 1.4);
    g.position.set(gs.x, gs.y, gs.z);
    g.rotation.set(gs.rx, 0, gs.rz);
    gearCity.add(g);
    gears.push(g);
  }

  // Highest Cloud Spire for Electric Claw Master (-268, -308) -> local (22, 14, -28)
  const elecSpire = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 8.2, 2.2, 16), cloudRingMat);
  elecSpire.position.set(22, 12.9, -28);
  elecSpire.receiveShadow = true;
  const elecRing = new THREE.Mesh(
    new THREE.TorusGeometry(7.2, 0.25, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xc084fc }),
  );
  elecRing.rotation.x = Math.PI / 2;
  elecRing.position.set(22, 14.05, -28);
  for (let s = 0; s < 10; s++) {
    const tS = (s + 0.5) / 10;
    const stair = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 2.2), s % 2 === 0 ? goldMat : cloudRingMat);
    stair.position.set(THREE.MathUtils.lerp(10, 22, tS), THREE.MathUtils.lerp(4.2, 14.0, tS) - 0.55, THREE.MathUtils.lerp(-14, -28, tS));
    stair.rotation.y = -0.7;
    gearCity.add(stair);
  }
  gearCity.add(elecSpire, elecRing);

  const gearDock = createDockMesh(maxAnisotropy, false);
  gearDock.position.set(-244 - -290, 0, -234 - -280);
  gearDock.rotation.y = Math.atan2(0.71, 0.71);
  gearCity.add(gBase, gDeck, gBossPad, gearDock);
  world.add(gearCity);
  addShoreFoam(-290, -280, 58.5, 65.5);

  // ==================== 4. LAUGH TALE — ĐẢO KHO BÁU TẬN CÙNG (0, 350) ====================
  const laughTale = new THREE.Group();
  laughTale.position.set(0, 0, 350);

  const lBeach = new THREE.Mesh(new THREE.CylinderGeometry(50, 56, 4.2, 28), sandMat);
  lBeach.position.y = 0.05;
  lBeach.receiveShadow = true;
  const lGrass = new THREE.Mesh(new THREE.CylinderGeometry(38, 40, 3.6, 24), grassMat);
  lGrass.position.y = 1.8;
  lGrass.receiveShadow = true;
  const lHill = new THREE.Mesh(new THREE.CylinderGeometry(16, 18, 3.6, 18), goldMat);
  lHill.position.set(0, 3.6, 12);

  // Giant Glowing Golden 3D Tree
  const treeTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 3.8, 18, 10),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 }),
  );
  treeTrunk.position.set(0, 14, 12);
  const treeCrown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(9.5, 1), goldMat);
  treeCrown1.position.set(0, 24, 12);
  const treeCrown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 1), goldMat);
  treeCrown2.position.set(-5, 21, 9);
  const treeCrown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 1), goldMat);
  treeCrown3.position.set(5, 21, 15);
  laughTale.add(treeTrunk, treeCrown1, treeCrown2, treeCrown3);

  // Golden Treasure Piles
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const mound = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.2, 6), goldMat);
    mound.position.set(Math.cos(ang) * 14, 5.4, 12 + Math.sin(ang) * 14);
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.4, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 }),
    );
    chest.position.set(Math.cos(ang + 0.35) * 18, 4.3, 12 + Math.sin(ang + 0.35) * 18);
    laughTale.add(mound, chest);
  }

  // Abyssal Deep-Sea Forge on Laugh Tale for Kraken's Trident Master (18, 342) -> local (18, 3.6, -8)
  const forgeBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.2, 3.8), darkSteelMat);
  forgeBase.position.set(20.5, 4.1, -9.5);
  const forgeFire = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.9, 0),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  );
  forgeFire.position.set(20.5, 5.2, -9.5);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.9), darkSteelMat);
  anvil.position.set(16.2, 4.15, -7.2);
  laughTale.add(forgeBase, forgeFire, anvil);

  const laughDock = createDockMesh(maxAnisotropy, true);
  laughDock.position.set(0, 0, -48);
  laughDock.rotation.y = Math.PI;
  laughTale.add(lBeach, lGrass, lHill, laughDock);

  // Sealed Energy Barrier Dome covering Laugh Tale until 3 Sea Beast Event defeated
  const laughTaleBarrier = new THREE.Mesh(
    new THREE.SphereGeometry(62, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    }),
  );
  laughTaleBarrier.position.set(0, 2, 0);
  laughTale.add(laughTaleBarrier);

  world.add(laughTale);
  addShoreFoam(0, 350, 50.5, 57.5);

  // ==================== 5-ISLAND RAID ARENA (Spawned dynamically on Raid start & removed on completion) ====================
  const raidArena: RaidArenaVisuals | null = null;

  // ==================== TEMPLE OF TIME SKY ARENA & PORTALS ====================
  const templeArena = createTempleOfTimeArena(maxAnisotropy);
  world.add(templeArena.templeGroup);
  world.add(templeArena.centralPortalGroup);

  // ==================== 10 SEA 1 ISLANDS & FORGOTTEN ISLAND ====================
  const forgottenGravity = buildSea1AndForgottenWorld({
    world,
    flags,
    gears,
    snowCrystals,
    sandMat,
    grassMat,
    stoneMat,
    marbleMat,
    goldMat,
    brassMat,
    darkSteelMat,
    addShoreFoam,
    createDock: (withCrates = false) => createDockMesh(maxAnisotropy, withCrates),
    createPalm: (scale) => createPalmTree(maxAnisotropy, scale),
    createJungleTree: (scale) => createJungleTree(maxAnisotropy, scale),
    createSnowPine: (scale) => createSnowPine(scale),
    createWoodTex: () => createWoodPlankTexture(maxAnisotropy),
  });

  // ==================== DISTANT HORIZON ROCKY ISLANDS ====================
  const horizonSpecs: Array<{ x: number; z: number; r: number; h: number }> = [
    { x: 1180, z: 480, r: 46, h: 68 },
    { x: -1160, z: -480, r: 44, h: 64 },
    { x: 1120, z: -860, r: 48, h: 74 },
    { x: -1180, z: 180, r: 42, h: 60 },
    { x: 60, z: 1180, r: 50, h: 76 },
  ];
  for (const spec of horizonSpecs) {
    const rockIsland = new THREE.Group();
    rockIsland.position.set(spec.x, 0, spec.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(spec.r * 0.85, spec.r * 1.1, 7, 10), stoneMat);
    base.position.y = 2.0;
    const peak1 = new THREE.Mesh(new THREE.ConeGeometry(spec.r * 0.62, spec.h, 7), stoneMat);
    peak1.position.set(0, spec.h * 0.5, 0);
    rockIsland.add(base, peak1);
    world.add(rockIsland);
  }

  // ==================== VOLUMETRIC DRIFTING 3D SKY CLOUDS ====================
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0ff,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.08,
    roughness: 0.94,
    metalness: 0.0,
  });
  const puffGeo = new THREE.DodecahedronGeometry(1, 1);
  // Sea-level clouds (18) + Temple of Time sky-altitude clouds (12)
  for (let i = 0; i < 30; i++) {
    const cg = new THREE.Group();
    const isSkyRing = i >= 18;
    const ang = isSkyRing ? ((i - 18) / 12) * Math.PI * 2 : (i / 18) * Math.PI * 2;
    const dist = isSkyRing ? 135 + (i % 3) * 48 : 155 + (i % 4) * 125;
    const cx = isSkyRing ? Math.cos(ang) * dist : Math.cos(ang) * dist;
    const cy = isSkyRing ? 275 + (i % 4) * 14 : 74 + (i % 5) * 9;
    const cz = isSkyRing ? -920 + Math.sin(ang) * dist : Math.sin(ang) * dist;
    cg.position.set(cx, cy, cz);
    cg.userData.speed = 1.4 + (i % 4) * 0.55;

    const puffCount = 4;
    for (let p = 0; p < puffCount; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      const rad = p === 1 || p === 2 ? 9.5 : 6.8;
      puff.scale.set(rad * 1.45, rad * 0.62, rad * 1.12);
      puff.position.set((p - 1.5) * 8.2, p === 1 ? 2.6 : p === 2 ? 1.8 : 0, (p % 2 === 0 ? 1 : -1) * 2.8);
      cg.add(puff);
    }
    clouds.add(cg);
  }
  world.add(clouds);

  return {
    world,
    flags,
    mooredShip,
    clouds,
    shoreFoamRings,
    foamTex,
    snowCrystals,
    gears,
    laughTaleBarrier,
    raidArena,
    templeArena,
    forgottenGravity,
  };
}

export function getFruitHexColor(fruitId: FruitId): number {
  if (fruitId === 'gomu') return 0xf8fafc;
  return 0xf8fafc;
}
