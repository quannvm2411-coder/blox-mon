import * as THREE from 'three';
import { HotbarSlot, MeleeId, SwordId } from '../types/game';

export interface MeleeAndSwordRig {
  meleeGroups: Record<MeleeId, THREE.Group[]>;
  deathStepLegFlames: THREE.Group[];
  swordGroups: Record<SwordId, THREE.Group[]>;
}

function makeGlowMat(color: number, emissiveIntensity = 1.35, opacity = 1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness: 0.18,
    metalness: 0.35,
    transparent: opacity < 1,
    opacity,
  });
}

function makeKatanaMesh(
  bladeColor: number,
  auraColor: number,
  hiltColor: number,
  length = 2.05,
): THREE.Group {
  const g = new THREE.Group();
  const hiltMat = new THREE.MeshStandardMaterial({ color: hiltColor, roughness: 0.55, metalness: 0.4 });
  const guardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: bladeColor,
    emissive: auraColor,
    emissiveIntensity: 0.95,
    metalness: 0.78,
    roughness: 0.18,
  });
  const edgeAuraMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.44, 8), hiltMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = -0.16;

  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10), guardMat);
  tsuba.rotation.x = Math.PI / 2;
  tsuba.position.z = 0.06;

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, length), bladeMat);
  blade.position.set(0, 0.02, 0.08 + length * 0.5);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.28, 4), bladeMat);
  tip.rotation.x = Math.PI / 2;
  tip.rotation.z = Math.PI / 4;
  tip.position.set(0, 0.02, 0.08 + length + 0.12);

  const auraEdge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, length * 0.96), edgeAuraMat);
  auraEdge.position.set(0, 0.02, 0.08 + length * 0.5);

  g.add(handle, tsuba, blade, tip, auraEdge);
  return g;
}

export function attachMeleeAndSwordModels(params: {
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  head: THREE.Mesh;
}): MeleeAndSwordRig {
  const { leftElbowPivot, rightElbowPivot, leftKneePivot, rightKneePivot, head } = params;

  const meleeGroups: Record<MeleeId, THREE.Group[]> = {
    godhuman: [],
    sanguine_art: [],
    dragon_talon: [],
    electric_claw: [],
    death_step: [],
    sharkman_karate: [],
  };
  const deathStepLegFlames: THREE.Group[] = [];

  // ==================== 6 MELEE V2 VISUALS ====================
  for (const elbow of [leftElbowPivot, rightElbowPivot]) {
    // 1. Godhuman: glowing white-cyan divine fist rings & orb aura
    const gh = new THREE.Group();
    gh.position.set(0, -0.46, 0.02);
    const ghAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const ghRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.035, 8, 18),
      makeGlowMat(0xe0f2fe, 1.5),
    );
    ghRing.rotation.x = Math.PI / 2;
    gh.add(ghAura, ghRing);
    gh.visible = false;
    elbow.add(gh);
    meleeGroups.godhuman.push(gh);

    // 2. Sanguine Art: crimson blood claws + dark red blood aura
    const sa = new THREE.Group();
    sa.position.set(0, -0.46, 0.06);
    const saMat = makeGlowMat(0xef4444, 1.45);
    for (const cx of [-0.09, 0, 0.09]) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.42, 6), saMat);
      claw.rotation.x = Math.PI * 0.68;
      claw.position.set(cx, -0.06, 0.22);
      sa.add(claw);
    }
    const saOrb = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.04, 8, 16),
      makeGlowMat(0x991b1b, 1.2),
    );
    saOrb.rotation.x = Math.PI / 2;
    sa.add(saOrb);
    sa.visible = false;
    elbow.add(sa);
    meleeGroups.sanguine_art.push(sa);

    // 3. Dragon Talon: orange-cyan flaming dragon claws
    const dt = new THREE.Group();
    dt.position.set(0, -0.46, 0.05);
    const dtOrange = makeGlowMat(0xf97316, 1.4);
    const dtCyan = makeGlowMat(0x22d3ee, 1.5);
    for (let i = 0; i < 3; i++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.44, 6), i === 1 ? dtCyan : dtOrange);
      talon.rotation.x = Math.PI * 0.65;
      talon.position.set((i - 1) * 0.09, -0.05, 0.23);
      dt.add(talon);
    }
    dt.visible = false;
    elbow.add(dt);
    meleeGroups.dragon_talon.push(dt);

    // 4. Electric Claw: jagged purple lightning claws + coil ring
    const ec = new THREE.Group();
    ec.position.set(0, -0.46, 0.05);
    const ecMat = makeGlowMat(0xc084fc, 1.65);
    for (const cx of [-0.09, 0, 0.09]) {
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), ecMat);
      bolt.scale.set(0.55, 0.55, 2.8);
      bolt.position.set(cx, -0.05, 0.22);
      ec.add(bolt);
    }
    const ecRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 16), ecMat);
    ecRing.rotation.x = Math.PI / 2;
    ec.add(ecRing);
    ec.visible = false;
    elbow.add(ec);
    meleeGroups.electric_claw.push(ec);

    // 5. Death Step hand ember ring (main flames are on legs!)
    const dsHand = new THREE.Group();
    dsHand.position.set(0, -0.46, 0.02);
    const dsRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.03, 6, 16),
      makeGlowMat(0xe11d48, 1.25),
    );
    dsRing.rotation.x = Math.PI / 2;
    dsHand.add(dsRing);
    dsHand.visible = false;
    elbow.add(dsHand);
    meleeGroups.death_step.push(dsHand);

    // 6. Sharkman Karate: pressurized cyan-blue water gauntlets
    const sk = new THREE.Group();
    sk.position.set(0, -0.46, 0.02);
    const skSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const skFin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), makeGlowMat(0x22d3ee, 1.2));
    skFin.position.set(0, 0.14, -0.16);
    skFin.rotation.x = -0.7;
    sk.add(skSphere, skFin);
    sk.visible = false;
    elbow.add(sk);
    meleeGroups.sharkman_karate.push(sk);
  }

  // Death Step blazing red leg flames on both lower legs!
  for (const knee of [leftKneePivot, rightKneePivot]) {
    const legFlame = new THREE.Group();
    legFlame.position.set(0, -0.28, 0);
    const fireRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.055, 8, 18),
      makeGlowMat(0xf43f5e, 1.65),
    );
    fireRing.rotation.x = Math.PI / 2;
    const fireCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.72, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    fireCone.position.y = 0.15;
    legFlame.add(fireRing, fireCone);
    legFlame.visible = false;
    knee.add(legFlame);
    deathStepLegFlames.push(legFlame);
  }

  // ==================== 4 LEGENDARY SWORDS ====================
  const swordGroups: Record<SwordId, THREE.Group[]> = {
    cdk: [],
    ttk: [],
    hallow_scythe: [],
    kraken_trident: [],
  };

  // 1. Cursed Dual Katana (CDK): Right hand White-Red Inferno Katana + Left hand Black-Purple Haki Katana
  const cdkRight = makeKatanaMesh(0xf8fafc, 0xef4444, 0x7f1d1d, 2.25);
  cdkRight.position.set(0, -0.48, 0.12);
  cdkRight.visible = false;
  rightElbowPivot.add(cdkRight);
  swordGroups.cdk.push(cdkRight);

  const cdkLeft = makeKatanaMesh(0x1e1b4b, 0xa855f7, 0x3b0764, 2.25);
  cdkLeft.position.set(0, -0.48, 0.12);
  cdkLeft.visible = false;
  leftElbowPivot.add(cdkLeft);
  swordGroups.cdk.push(cdkLeft);

  // 2. True Triple Katana (TTK): 2 emerald-violet katanas in both hands + 1 horizontal katana in mouth!
  const ttkRight = makeKatanaMesh(0x064e3b, 0x34d399, 0x4c1d95, 2.15);
  ttkRight.position.set(0, -0.48, 0.12);
  ttkRight.visible = false;
  rightElbowPivot.add(ttkRight);
  swordGroups.ttk.push(ttkRight);

  const ttkLeft = makeKatanaMesh(0x064e3b, 0xa855f7, 0x4c1d95, 2.15);
  ttkLeft.position.set(0, -0.48, 0.12);
  ttkLeft.visible = false;
  leftElbowPivot.add(ttkLeft);
  swordGroups.ttk.push(ttkLeft);

  const ttkMouth = makeKatanaMesh(0x047857, 0x34d399, 0x6d28d9, 2.05);
  ttkMouth.rotation.y = Math.PI / 2;
  ttkMouth.position.set(-0.95, -0.14, 0.44);
  ttkMouth.visible = false;
  head.add(ttkMouth);
  swordGroups.ttk.push(ttkMouth);

  // 3. Hallow Scythe: Giant Grim Reaper black scythe with dark-purple soul fire
  const hs = new THREE.Group();
  hs.position.set(0, -0.48, 0.1);
  const hsShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 3.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.7 }),
  );
  hsShaft.rotation.x = Math.PI / 2;
  hsShaft.position.z = 0.85;
  const hsHead = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 8, 16, Math.PI * 0.95), makeGlowMat(0x581c87, 1.1));
  hsHead.rotation.y = Math.PI / 2;
  hsHead.rotation.z = -0.35;
  hsHead.position.set(0, 0.35, 2.15);
  const hsSoulFlame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    makeGlowMat(0xc084fc, 1.75),
  );
  hsSoulFlame.position.set(0, 0.25, 2.25);
  hs.add(hsShaft, hsHead, hsSoulFlame);
  hs.visible = false;
  rightElbowPivot.add(hs);
  swordGroups.hallow_scythe.push(hs);

  // 4. Kraken's Trident: Giant violet scaled trident with cyan-pink lightning prongs
  const kt = new THREE.Group();
  kt.position.set(0, -0.48, 0.1);
  const ktShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.075, 2.85, 10),
    new THREE.MeshStandardMaterial({ color: 0x4c1d95, metalness: 0.75, roughness: 0.25 }),
  );
  ktShaft.rotation.x = Math.PI / 2;
  ktShaft.position.z = 0.85;
  const ktCross = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.14), makeGlowMat(0xa855f7, 1.2));
  ktCross.position.z = 2.15;
  const ktCenterProng = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.92, 6), makeGlowMat(0x22d3ee, 1.65));
  ktCenterProng.rotation.x = Math.PI / 2;
  ktCenterProng.position.z = 2.62;
  const ktSideL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.68, 6), makeGlowMat(0xf472b6, 1.5));
  ktSideL.rotation.x = Math.PI / 2;
  ktSideL.position.set(-0.31, 0, 2.48);
  const ktSideR = ktSideL.clone();
  ktSideR.position.x = 0.31;
  kt.add(ktShaft, ktCross, ktCenterProng, ktSideL, ktSideR);
  kt.visible = false;
  rightElbowPivot.add(kt);
  swordGroups.kraken_trident.push(kt);

  return { meleeGroups, deathStepLegFlames, swordGroups };
}

export function syncMeleeAndSwordVisuals(
  rig: MeleeAndSwordRig,
  activeSlot: HotbarSlot,
  equippedMelee: MeleeId | null,
  equippedSword: SwordId | null,
  isBeastMode: boolean,
): void {
  const showMelee = !isBeastMode && activeSlot === 3 && equippedMelee !== null;
  const showSword = !isBeastMode && activeSlot === 4 && equippedSword !== null;

  (Object.keys(rig.meleeGroups) as MeleeId[]).forEach((id) => {
    const visible = showMelee && equippedMelee === id;
    for (const g of rig.meleeGroups[id]) {
      g.visible = visible;
    }
  });
  for (const lf of rig.deathStepLegFlames) {
    lf.visible = showMelee && equippedMelee === 'death_step';
  }

  (Object.keys(rig.swordGroups) as SwordId[]).forEach((id) => {
    const visible = showSword && equippedSword === id;
    for (const g of rig.swordGroups[id]) {
      g.visible = visible;
    }
  });
}
