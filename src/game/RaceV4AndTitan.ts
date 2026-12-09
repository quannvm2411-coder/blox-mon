import * as THREE from 'three';
import { TEMPLE_PORTAL_CENTRAL, TEMPLE_POS } from '../data/gameData';
import { RaceId } from '../types/game';
import {
  createFlutedColumnTexture,
  createTempleMarbleTexture,
  createTempleRuneEmissiveTexture,
} from './textures';

function createAncientRuneTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';

  // Outer double circle
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(c, c, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 212, 0, Math.PI * 2);
  ctx.stroke();

  // Inner hexagram & star lines
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 3) * Math.PI * 2 + (pass * Math.PI) / 3;
      const x = c + Math.cos(a) * 185;
      const y = c + Math.sin(a) * 185;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Mystic rune ticks around outer ring
  ctx.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r1 = 214;
    const r2 = i % 2 === 0 ? 234 : 226;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Inner core ring
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 72, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface RaceV4Rig {
  root: THREE.Group;
  runeCircle: THREE.Mesh;
  // Ghoul V4
  ghoulGroup: THREE.Group;
  ghoulDomainRing: THREE.Mesh;
  // Angel V4 (6 giant wings + halo + King's Rule aura)
  angelGroup: THREE.Group;
  angelWings: THREE.Group[];
  angelHalo: THREE.Mesh;
  angelZoneRing: THREE.Mesh;
  // Shark V4 (Leviathan Armor + Water Currents + Bubble Shield)
  sharkGroup: THREE.Group;
  sharkCurrents: THREE.Group;
  sharkBubbleShield: THREE.Mesh;
  // Mink V4 (Lightning Ears + Storm Rings)
  minkGroup: THREE.Group;
  minkStormRings: THREE.Mesh[];
  // Cyborg V4 (Tech Armor + 2 Back Plasma Cannons)
  cyborgGroup: THREE.Group;
  leftCannonPivot: THREE.Group;
  rightCannonPivot: THREE.Group;
}

export function createRaceV4Rig(): RaceV4Rig {
  const root = new THREE.Group();
  root.userData.isBuddhaSkip = true;
  root.visible = false;

  const runeTex = createAncientRuneTexture();
  const runeCircle = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({
      map: runeTex,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  runeCircle.rotation.x = -Math.PI / 2;
  runeCircle.position.y = 0.08;
  root.add(runeCircle);

  // ==================== 1. GHOUL V4 (DOMAIN EXPANSION) ====================
  const ghoulGroup = new THREE.Group();
  ghoulGroup.visible = false;
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x09050a,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.6,
  });
  const crimsonFlameMat = new THREE.MeshBasicMaterial({ color: 0xff1e38 });

  for (const side of [-1, 1] as const) {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 7), obsidianMat);
    hornBase.position.set(side * 0.34, 2.95, 0.05);
    hornBase.rotation.z = -side * 0.48;
    hornBase.rotation.x = 0.18;
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), crimsonFlameMat);
    hornTip.position.set(side * 0.52, 3.3, 0.14);
    hornTip.rotation.z = -side * 0.62;
    ghoulGroup.add(hornBase, hornTip);
  }

  const ghoulDomainRing = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({
      map: runeTex,
      color: 0xdc2626,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ghoulDomainRing.rotation.x = -Math.PI / 2;
  ghoulDomainRing.position.y = 0.06;
  const darkFloor = new THREE.Mesh(
    new THREE.CircleGeometry(19.5, 36),
    new THREE.MeshBasicMaterial({
      color: 0x16030a,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  darkFloor.rotation.x = -Math.PI / 2;
  darkFloor.position.y = 0.04;
  ghoulGroup.add(ghoulDomainRing, darkFloor);
  root.add(ghoulGroup);

  // ==================== 2. ANGEL V4 (KING'S RULE - 6 WINGS) ====================
  const angelGroup = new THREE.Group();
  angelGroup.visible = false;
  const wingFeatherMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const wingGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    metalness: 0.8,
    roughness: 0.2,
  });

  const angelWings: THREE.Group[] = [];
  const wingPairSpecs = [
    { y: 2.25, spreadZ: 0.28, len: 2.8, tiltZ: 0.42 },
    { y: 1.85, spreadZ: 0.34, len: 2.4, tiltZ: 0.08 },
    { y: 1.45, spreadZ: 0.38, len: 2.0, tiltZ: -0.25 },
  ];
  for (const spec of wingPairSpecs) {
    for (const side of [-1, 1] as const) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.26, spec.y, -spec.spreadZ);
      wingPivot.rotation.z = side * spec.tiltZ;
      wingPivot.rotation.y = -side * 0.28;

      const mainBlade = new THREE.Mesh(new THREE.BoxGeometry(spec.len, 0.52, 0.08), wingFeatherMat);
      mainBlade.position.set(side * (spec.len * 0.5), 0.18, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(spec.len * 0.92, 0.14, 0.11), wingGoldMat);
      trim.position.set(side * (spec.len * 0.48), 0.46, 0);
      const lowerPlume = new THREE.Mesh(
        new THREE.BoxGeometry(spec.len * 0.72, 0.36, 0.07),
        wingFeatherMat,
      );
      lowerPlume.position.set(side * (spec.len * 0.42), -0.18, 0);
      lowerPlume.rotation.z = -side * 0.15;

      wingPivot.add(mainBlade, trim, lowerPlume);
      wingPivot.userData.side = side;
      wingPivot.userData.baseTilt = spec.tiltZ;
      angelGroup.add(wingPivot);
      angelWings.push(wingPivot);
    }
  }

  const angelHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.075, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  angelHalo.rotation.x = Math.PI / 2;
  angelHalo.position.set(0, 3.25, 0);
  angelGroup.add(angelHalo);

  const angelZoneRing = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshBasicMaterial({
      map: runeTex,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  angelZoneRing.rotation.x = -Math.PI / 2;
  angelZoneRing.position.y = 0.07;
  angelGroup.add(angelZoneRing);
  root.add(angelGroup);

  // ==================== 3. SHARK V4 (LEVIATHAN ARMOR) ====================
  const sharkGroup = new THREE.Group();
  sharkGroup.visible = false;
  const leviathanArmorMat = new THREE.MeshStandardMaterial({
    color: 0x0891b2,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.75,
    metalness: 0.65,
    roughness: 0.2,
  });

  const dorsalSpine = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 5), leviathanArmorMat);
  dorsalSpine.position.set(0, 1.95, -0.45);
  dorsalSpine.rotation.x = -0.75;
  sharkGroup.add(dorsalSpine);

  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.64), leviathanArmorMat);
    pauldron.position.set(side * 0.72, 2.08, 0);
    pauldron.rotation.z = -side * 0.28;
    const shoulderFin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 5), leviathanArmorMat);
    shoulderFin.position.set(side * 0.92, 2.42, -0.1);
    shoulderFin.rotation.z = -side * 0.65;
    sharkGroup.add(pauldron, shoulderFin);
  }

  const sharkCurrents = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const ribbon = new THREE.Mesh(
      new THREE.TorusGeometry(1.35 + i * 0.35, 0.08, 6, 24, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x22d3ee : 0x7dd3fc,
        transparent: true,
        opacity: 0.82,
      }),
    );
    ribbon.position.y = 0.9 + i * 0.65;
    ribbon.rotation.x = Math.PI / 2 + (i - 1) * 0.25;
    ribbon.rotation.z = i * 1.1;
    sharkCurrents.add(ribbon);
  }
  sharkGroup.add(sharkCurrents);

  const sharkBubbleShield = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 22, 16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sharkBubbleShield.position.y = 1.55;
  sharkGroup.add(sharkBubbleShield);
  root.add(sharkGroup);

  // ==================== 4. MINK V4 (LIGHTNING SPEED) ====================
  const minkGroup = new THREE.Group();
  minkGroup.visible = false;
  const minkBoltMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const minkCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.95, 5, 8), minkBoltMat);
    ear.position.set(side * 0.22, 3.38, -0.02);
    ear.rotation.z = -side * 0.18;
    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 6), minkCyanMat);
    earTip.position.set(side * 0.3, 3.92, -0.02);
    earTip.rotation.z = -side * 0.18;
    minkGroup.add(ear, earTip);
  }

  const minkStormRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15 + i * 0.28, 0.045, 5, 18),
      new THREE.MeshBasicMaterial({
        color: i === 1 ? 0xffffff : 0x38bdf8,
        transparent: true,
        opacity: 0.88,
      }),
    );
    ring.position.y = 1.2 + i * 0.55;
    ring.rotation.x = 0.8 + i * 0.45;
    ring.rotation.y = i * 0.7;
    minkGroup.add(ring);
    minkStormRings.push(ring);
  }
  root.add(minkGroup);

  // ==================== 5. CYBORG V4 (AFTERSHOCK + 2 PLASMA CANNONS) ====================
  const cyborgGroup = new THREE.Group();
  cyborgGroup.visible = false;
  const mechBodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b0764,
    emissive: 0xc026d3,
    emissiveIntensity: 0.65,
    metalness: 0.88,
    roughness: 0.18,
  });
  const plasmaGlowMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), plasmaGlowMat);
  chestCore.position.set(0, 1.65, 0.32);
  const techVisor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.24), plasmaGlowMat);
  techVisor.position.set(0, 2.54, 0.35);
  cyborgGroup.add(chestCore, techVisor);

  const makeBackCannon = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.76, 2.25, -0.46);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.85), mechBodyMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.35, 10), mechBodyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 0.62);
    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 14), plasmaGlowMat);
    muzzleRing.position.set(0, 0.04, 1.28);
    pivot.add(pod, barrel, muzzleRing);
    return pivot;
  };
  const leftCannonPivot = makeBackCannon(-1);
  const rightCannonPivot = makeBackCannon(1);
  cyborgGroup.add(leftCannonPivot, rightCannonPivot);
  root.add(cyborgGroup);

  return {
    root,
    runeCircle,
    ghoulGroup,
    ghoulDomainRing,
    angelGroup,
    angelWings,
    angelHalo,
    angelZoneRing,
    sharkGroup,
    sharkCurrents,
    sharkBubbleShield,
    minkGroup,
    minkStormRings,
    cyborgGroup,
    leftCannonPivot,
    rightCannonPivot,
  };
}

export function syncRaceV4Rig(
  rig: RaceV4Rig,
  race: RaceId,
  v4ActiveRemaining: number,
  waterShieldRatio: number,
  tWorld: number,
  dt: number,
): void {
  const active = v4ActiveRemaining > 0;
  rig.root.visible = active;
  if (!active) return;

  const raceColorHex: Record<RaceId, number> = {
    ghoul: 0xef4444,
    angel: 0xfacc15,
    shark: 0x22d3ee,
    mink: 0x7dd3fc,
    cyborg: 0xe879f9,
  };
  (rig.runeCircle.material as THREE.MeshBasicMaterial).color.setHex(raceColorHex[race]);
  rig.runeCircle.rotation.z += dt * 1.45;
  rig.runeCircle.scale.setScalar(1 + Math.sin(tWorld * 4.5) * 0.06);

  rig.ghoulGroup.visible = race === 'ghoul';
  rig.angelGroup.visible = race === 'angel';
  rig.sharkGroup.visible = race === 'shark';
  rig.minkGroup.visible = race === 'mink';
  rig.cyborgGroup.visible = race === 'cyborg';

  if (race === 'ghoul') {
    rig.ghoulDomainRing.rotation.z -= dt * 0.8;
  } else if (race === 'angel') {
    rig.angelHalo.position.y = 3.25 + Math.sin(tWorld * 3.8) * 0.08;
    rig.angelZoneRing.rotation.z += dt * 0.55;
    for (let i = 0; i < rig.angelWings.length; i++) {
      const w = rig.angelWings[i];
      const side = (w.userData.side as number) || 1;
      const baseTilt = (w.userData.baseTilt as number) || 0;
      const flap = Math.sin(tWorld * 5.2 + Math.floor(i / 2) * 0.45) * 0.22;
      w.rotation.y = -side * (0.3 + flap);
      w.rotation.z = side * (baseTilt + flap * 0.35);
    }
  } else if (race === 'shark') {
    rig.sharkCurrents.rotation.y += dt * 4.2;
    rig.sharkBubbleShield.visible = waterShieldRatio > 0.01;
    const shieldScale = 0.94 + Math.sin(tWorld * 5.5) * 0.04;
    rig.sharkBubbleShield.scale.setScalar(shieldScale);
    (rig.sharkBubbleShield.material as THREE.MeshBasicMaterial).opacity =
      0.12 + 0.2 * Math.min(1, waterShieldRatio);
  } else if (race === 'mink') {
    for (let i = 0; i < rig.minkStormRings.length; i++) {
      const mr = rig.minkStormRings[i];
      mr.rotation.z += dt * (5.5 + i * 2.2);
      mr.rotation.y -= dt * (4.0 + i * 1.4);
    }
  } else if (race === 'cyborg') {
    const sweep = Math.sin(tWorld * 3.2) * 0.28;
    rig.leftCannonPivot.rotation.y = sweep;
    rig.rightCannonPivot.rotation.y = -sweep;
  }
}

// ==================== OBJECT-POOLED WORLD EFFECTS FOR 5 RACES V4 ====================
interface CrowUnit {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  speed: number;
}

interface TornadoUnit {
  active: boolean;
  group: THREE.Group;
  pos: THREE.Vector3;
  life: number;
  maxLife: number;
  tickAccum: number;
}

interface EmpBurstUnit {
  active: boolean;
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface PlasmaBeamUnit {
  active: boolean;
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export class RaceV4WorldPool {
  private scene: THREE.Scene;
  private pillarMesh: THREE.Mesh;
  private pillarLife = 0;
  private readonly pillarMaxLife = 1.35;

  private crows: CrowUnit[] = [];
  private crowContainer: THREE.Group;

  private tornadoes: TornadoUnit[] = [];
  private empBursts: EmpBurstUnit[] = [];
  private plasmaBeams: PlasmaBeamUnit[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // 1. Towering Awakening Sky Light Pillar
    this.pillarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 4.6, 180, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.pillarMesh.visible = false;
    this.scene.add(this.pillarMesh);

    // 2. Pooled 10 Black 3D Crows for Ghoul V4
    this.crowContainer = new THREE.Group();
    this.crowContainer.visible = false;
    const crowBodyMat = new THREE.MeshBasicMaterial({ color: 0x09050a });
    const crowGlowMat = new THREE.MeshBasicMaterial({ color: 0xff1e38 });
    const wingGeo = new THREE.BoxGeometry(0.75, 0.05, 0.34);

    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 5), crowBodyMat);
      body.rotation.x = Math.PI / 2;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 5), crowGlowMat);
      eye.position.set(0, 0.04, 0.25);
      const lw = new THREE.Mesh(wingGeo, crowBodyMat);
      lw.position.set(-0.36, 0, 0);
      const rw = new THREE.Mesh(wingGeo, crowBodyMat);
      rw.position.set(0.36, 0, 0);
      g.add(body, eye, lw, rw);
      this.crowContainer.add(g);
      this.crows.push({
        group: g,
        leftWing: lw,
        rightWing: rw,
        angle: (i / 10) * Math.PI * 2,
        radius: 3.5 + (i % 4) * 2.4,
        height: 1.4 + (i % 3) * 1.1,
        speed: 2.2 + (i % 3) * 0.65,
      });
    }
    this.scene.add(this.crowContainer);

    // 3. Pool of 12 Mink V4 Lightning Tornadoes
    const torConeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const torCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      g.visible = false;
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.7, 9.5, 12, 1, true), torConeMat);
      outer.position.y = 4.75;
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.35, 9.0, 10, 1, true), torCoreMat);
      inner.position.y = 4.5;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.14, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.25;
      g.add(outer, inner, ring);
      this.scene.add(g);
      this.tornadoes.push({
        active: false,
        group: g,
        pos: new THREE.Vector3(),
        life: 0,
        maxLife: 2.8,
        tickAccum: 0,
      });
    }

    // 4. Pool of 12 Cyborg V4 Purple EMP Aftershock Blasts
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      g.visible = false;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 1.0, 24),
        new THREE.MeshBasicMaterial({
          color: 0xe879f9,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: 0xc026d3,
          transparent: true,
          opacity: 0.55,
          wireframe: true,
          blending: THREE.AdditiveBlending,
        }),
      );
      g.add(ring, core);
      this.scene.add(g);
      this.empBursts.push({
        active: false,
        group: g,
        ring,
        core,
        life: 0,
        maxLife: 0.45,
        maxRadius: 9,
      });
    }

    // 5. Pool of 10 Cyborg V4 Plasma Laser Beams
    const beamGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 8);
    beamGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf472b6,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
        }),
      );
      m.visible = false;
      this.scene.add(m);
      this.plasmaBeams.push({ active: false, mesh: m, life: 0, maxLife: 0.22 });
    }
  }

  public spawnAwakeningPillar(pos: THREE.Vector3, hexColor: number): void {
    this.pillarLife = this.pillarMaxLife;
    this.pillarMesh.visible = true;
    this.pillarMesh.position.set(pos.x, pos.y + 88, pos.z);
    const mat = this.pillarMesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(hexColor);
    mat.opacity = 0.85;
  }

  public spawnLightningTornado(pos: THREE.Vector3): void {
    const slot = this.tornadoes.find((t) => !t.active) ?? this.tornadoes[0];
    slot.active = true;
    slot.life = slot.maxLife;
    slot.tickAccum = 0.3;
    slot.pos.copy(pos);
    slot.group.position.copy(pos);
    slot.group.visible = true;
  }

  public spawnEmpAftershock(pos: THREE.Vector3, maxRadius = 9.5): void {
    const slot = this.empBursts.find((e) => !e.active) ?? this.empBursts[0];
    slot.active = true;
    slot.life = slot.maxLife;
    slot.maxRadius = maxRadius;
    slot.group.position.set(pos.x, pos.y + 0.5, pos.z);
    slot.group.visible = true;
  }

  public spawnPlasmaLaser(from: THREE.Vector3, to: THREE.Vector3): void {
    const slot = this.plasmaBeams.find((b) => !b.active) ?? this.plasmaBeams[0];
    slot.active = true;
    slot.life = slot.maxLife;
    const dist = Math.max(0.5, from.distanceTo(to));
    slot.mesh.position.lerpVectors(from, to, 0.5);
    slot.mesh.lookAt(to);
    slot.mesh.scale.set(1, 1, dist);
    slot.mesh.visible = true;
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
  }

  public update(
    dt: number,
    tWorld: number,
    playerPos: THREE.Vector3,
    isGhoulV4Active: boolean,
    onTornadoTick: (pos: THREE.Vector3) => void,
  ): void {
    if (this.pillarLife > 0) {
      this.pillarLife = Math.max(0, this.pillarLife - dt);
      const ratio = this.pillarLife / this.pillarMaxLife;
      this.pillarMesh.scale.set(0.7 + (1 - ratio) * 1.4, 1, 0.7 + (1 - ratio) * 1.4);
      (this.pillarMesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.82;
      if (this.pillarLife <= 0) this.pillarMesh.visible = false;
    }

    this.crowContainer.visible = isGhoulV4Active;
    if (isGhoulV4Active) {
      this.crowContainer.position.copy(playerPos);
      for (let i = 0; i < this.crows.length; i++) {
        const c = this.crows[i];
        c.angle += dt * c.speed;
        const cx = Math.cos(c.angle) * c.radius;
        const cz = Math.sin(c.angle) * c.radius;
        const cy = c.height + Math.sin(tWorld * 4.5 + i) * 0.65;
        c.group.position.set(cx, cy, cz);
        c.group.rotation.y = -c.angle;
        const flap = Math.sin(tWorld * 20 + i * 1.2) * 0.55;
        c.leftWing.rotation.z = flap;
        c.rightWing.rotation.z = -flap;
      }
    }

    for (const tor of this.tornadoes) {
      if (!tor.active) continue;
      tor.life -= dt;
      tor.group.rotation.y += dt * 11;
      const ratio = Math.max(0, tor.life / tor.maxLife);
      tor.group.scale.set(0.85 + (1 - ratio) * 0.3, Math.min(1, ratio * 2.5), 0.85 + (1 - ratio) * 0.3);
      tor.tickAccum += dt;
      if (tor.tickAccum >= 0.45) {
        tor.tickAccum = 0;
        onTornadoTick(tor.pos);
      }
      if (tor.life <= 0) {
        tor.active = false;
        tor.group.visible = false;
      }
    }

    for (const emp of this.empBursts) {
      if (!emp.active) continue;
      emp.life -= dt;
      const p = 1 - Math.max(0, emp.life / emp.maxLife);
      const r = THREE.MathUtils.lerp(1.2, emp.maxRadius, p);
      emp.ring.scale.setScalar(r);
      emp.core.scale.setScalar(r * 0.45);
      emp.core.rotation.y += dt * 7;
      (emp.ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      (emp.core.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.55;
      if (emp.life <= 0) {
        emp.active = false;
        emp.group.visible = false;
      }
    }

    for (const b of this.plasmaBeams) {
      if (!b.active) continue;
      b.life -= dt;
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
      }
    }
  }
}

// ==================== TEMPLE OF TIME SKY ARENA & PORTALS ====================
export interface TempleArenaVisuals {
  templeGroup: THREE.Group;
  centralPortalGroup: THREE.Group;
  returnPortalRing: THREE.Mesh;
  centralPortalRing: THREE.Mesh;
  skyGears: THREE.Mesh[];
  torchFlames: THREE.Group[];
}

export function createTempleOfTimeArena(maxAnisotropy = 4): TempleArenaVisuals {
  const templeGroup = new THREE.Group();
  templeGroup.position.set(TEMPLE_POS.x, TEMPLE_POS.y, TEMPLE_POS.z);

  const marbleTileTex = createTempleMarbleTexture(maxAnisotropy, 8);
  const marbleRuneGlowTex = createTempleRuneEmissiveTexture(maxAnisotropy, 8);
  const flutedColTex = createFlutedColumnTexture(maxAnisotropy);

  const marbleWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe6e9f2,
    map: marbleTileTex,
    emissive: 0xf59e0b,
    emissiveMap: marbleRuneGlowTex,
    emissiveIntensity: 0.42,
    roughness: 0.48,
    metalness: 0.14,
  });
  const carvedStoneMat = new THREE.MeshStandardMaterial({
    color: 0xbac2d4,
    map: marbleTileTex,
    roughness: 0.56,
    metalness: 0.16,
  });
  const flutedColMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: flutedColTex,
    roughness: 0.44,
    metalness: 0.12,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x162038,
    map: marbleTileTex,
    emissive: 0xd97706,
    emissiveMap: marbleRuneGlowTex,
    emissiveIntensity: 0.35,
    roughness: 0.52,
    metalness: 0.32,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5c842,
    emissive: 0xb45309,
    emissiveIntensity: 0.32,
    metalness: 0.84,
    roughness: 0.24,
  });
  const runeTex = createAncientRuneTexture();
  const torchFlames: THREE.Group[] = [];

  // Main Celestial Marble Deck (radius 96) with textured marble slabs & gold rune seams
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(TEMPLE_POS.radius, TEMPLE_POS.radius * 0.82, 8.5, 42),
    marbleWhiteMat,
  );
  deck.position.y = -4.25;
  deck.receiveShadow = true;
  templeGroup.add(deck);

  // Dark slate & gold outer rim ring + Carved Stone Balustrade Railings
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(TEMPLE_POS.radius - 0.6, 1.4, 8, 48), goldTrimMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.2;
  outerRim.receiveShadow = true;
  templeGroup.add(outerRim);

  const railCount = 36;
  const railR = TEMPLE_POS.radius - 1.8;
  for (let i = 0; i < railCount; i++) {
    const ang = (i / railCount) * Math.PI * 2;
    // Keep front entrance open around local z = +90 (sin(ang) > 0.86)
    if (Math.sin(ang) > 0.86) continue;
    const rx = Math.cos(ang) * railR;
    const rz = Math.sin(ang) * railR;

    const baluster = new THREE.Group();
    baluster.position.set(rx, 0, rz);
    baluster.rotation.y = -ang + Math.PI / 2;

    const postBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.5), carvedStoneMat);
    postBase.position.y = 0.275;
    postBase.castShadow = true;
    postBase.receiveShadow = true;

    const postShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 2.2, 8), carvedStoneMat);
    postShaft.position.y = 1.65;
    postShaft.castShadow = true;

    const postCap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.4, 1.35), goldTrimMat);
    postCap.position.y = 2.95;

    // Stone coping rail segment spanning toward next post
    const nextAng = ((i + 1) / railCount) * Math.PI * 2;
    if (Math.sin(nextAng) <= 0.86) {
      const chord = 2 * railR * Math.sin(Math.PI / railCount);
      const midAng = ang + Math.PI / railCount;
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(chord - 0.6, 0.48, 0.88), carvedStoneMat);
      railBar.position.set(Math.cos(midAng) * railR, 2.55, Math.sin(midAng) * railR);
      railBar.rotation.y = -midAng;
      railBar.castShadow = true;
      railBar.receiveShadow = true;
      templeGroup.add(railBar);

      const lowerCurb = new THREE.Mesh(new THREE.BoxGeometry(chord - 0.4, 0.55, 1.1), darkSlateMat);
      lowerCurb.position.set(Math.cos(midAng) * railR, 0.28, Math.sin(midAng) * railR);
      lowerCurb.rotation.y = -midAng;
      lowerCurb.receiveShadow = true;
      templeGroup.add(lowerCurb);
    }

    baluster.add(postBase, postShaft, postCap);
    templeGroup.add(baluster);
  }

  // Boss Sanctuary Raised Dais (at z = bossSpawnZ)
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(34, 37, 1.4, 32), darkSlateMat);
  dais.position.set(0, 0.7, TEMPLE_POS.bossSpawnZ - TEMPLE_POS.z);
  dais.receiveShadow = true;
  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(34.2, 0.75, 8, 36), goldTrimMat);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.set(0, 1.45, TEMPLE_POS.bossSpawnZ - TEMPLE_POS.z);
  templeGroup.add(dais, daisRing);

  // Glowing Ancient Arena Clockwork Runes & Spinning Sky Gears
  const centerRune = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 76),
    new THREE.MeshBasicMaterial({
      map: runeTex,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  centerRune.rotation.x = -Math.PI / 2;
  centerRune.position.set(0, 0.08, -14);
  templeGroup.add(centerRune);

  const skyGears: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const gear = new THREE.Mesh(
      new THREE.TorusGeometry(24 + i * 16, 0.85, 6, 12),
      goldTrimMat,
    );
    gear.rotation.x = Math.PI / 2;
    gear.position.set(0, -9 - i * 3.5, -18);
    templeGroup.add(gear);
    skyGears.push(gear);
  }

  // 12 Ornate Fluted Greco-Celestial Columns (Plinth Base + Fluted Shaft + Capital + Brazier Torch)
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    if (Math.sin(ang) > 0.82) continue;
    const cx = Math.cos(ang) * (TEMPLE_POS.radius - 5.5);
    const cz = Math.sin(ang) * (TEMPLE_POS.radius - 5.5);

    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, cz);

    // 1. Two-tier stepped stone & gold base plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.5, 6.6), carvedStoneMat);
    plinth.position.y = 0.75;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const baseTorus = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.15, 1.1, 16), goldTrimMat);
    baseTorus.position.y = 2.05;
    baseTorus.castShadow = true;

    // 2. Fluted shaft with vertical carved ridges
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.45, 24.5, 16), flutedColMat);
    shaft.position.y = 14.8;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const midCollar = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.28, 8, 18), goldTrimMat);
    midCollar.rotation.x = Math.PI / 2;
    midCollar.position.y = 14.8;

    // 3. Ornate Capital (Echinus + Abacus + Brazier bowl)
    const echinus = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.1, 1.8, 16), carvedStoneMat);
    echinus.position.y = 27.9;
    echinus.castShadow = true;
    const abacus = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.4, 6.2), goldTrimMat);
    abacus.position.y = 29.4;
    abacus.castShadow = true;

    const brazierBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.25, 1.4, 12), darkSlateMat);
    brazierBowl.position.y = 30.8;

    // 4. Flickering Dual-Layer Energy Flame (animated in engine loop, zero PointLight!)
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 31.6, 0);
    flameGroup.userData.phase = i * 0.9;
    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(1.55, 4.2, 9), flameOuterMat);
    outerFlame.position.y = 2.1;
    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.9, 8), flameCoreMat);
    innerFlame.position.y = 1.6;
    flameGroup.add(outerFlame, innerFlame);
    torchFlames.push(flameGroup);

    colGroup.add(plinth, baseTorus, shaft, midCollar, echinus, abacus, brazierBowl, flameGroup);
    templeGroup.add(colGroup);
  }

  // Grand Temple Gate Arch behind Grand Archmage NPC (at local z = +70)
  const gateZ = TEMPLE_POS.playerSpawnZ - TEMPLE_POS.z + 12;
  for (const sx of [-7.5, 7.5]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 14, 2.6), marbleWhiteMat);
    pillar.position.set(sx, 7, gateZ);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), goldTrimMat);
    crown.position.set(sx, 14.4, gateZ);
    templeGroup.add(pillar, crown);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(19, 2.4, 3.4), goldTrimMat);
  lintel.position.set(0, 15.2, gateZ);
  templeGroup.add(lintel);

  // Celestial Cloud Ring under Temple platform edge
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.28,
    roughness: 0.9,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(11 + (i % 3) * 4, 1), cloudMat);
    puff.scale.set(1.4, 0.55, 1.2);
    puff.position.set(Math.cos(a) * (TEMPLE_POS.radius + 6), -6.5, Math.sin(a) * (TEMPLE_POS.radius + 6));
    templeGroup.add(puff);
  }

  // Return Portal on Temple (local z = returnPortalZ - TEMPLE_POS.z)
  const makePortalArch = (ringColor: number) => {
    const pg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.7, 18), darkSlateMat);
    base.position.y = 0.35;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.42, 10, 28), goldTrimMat);
    frame.position.y = 4.2;
    const vortex = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.24, 8, 28),
      new THREE.MeshBasicMaterial({ color: ringColor }),
    );
    vortex.position.y = 4.2;
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 24),
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    core.position.y = 4.2;
    pg.add(base, frame, vortex, core);
    return { pg, vortex };
  };

  const retPortal = makePortalArch(0x38bdf8);
  retPortal.pg.position.set(0, 0, TEMPLE_POS.returnPortalZ - TEMPLE_POS.z);
  templeGroup.add(retPortal.pg);

  const cenPortal = makePortalArch(0xfacc15);
  cenPortal.pg.position.set(TEMPLE_PORTAL_CENTRAL.x, TEMPLE_PORTAL_CENTRAL.y, TEMPLE_PORTAL_CENTRAL.z);

  return {
    templeGroup,
    centralPortalGroup: cenPortal.pg,
    returnPortalRing: retPortal.vortex,
    centralPortalRing: cenPortal.vortex,
    skyGears,
    torchFlames,
  };
}

// ==================== BOSS ĐẠI ĐẾ THỨC TỈNH (AWAKENED TITAN GOD — 20× BUDDHA = ~217u TALL) ====================
export interface TitanGodBossRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  rightLeg: THREE.Group;
  leftLeg: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  haloWheel: THREE.Group;
  groundAuraRing: THREE.Mesh;
  leftEyeLocal: THREE.Vector3;
  rightEyeLocal: THREE.Vector3;
}

export function createTitanGodBoss(): TitanGodBossRig {
  // Buddha height = 3.8 * 2.86 = 10.87u -> 20x Buddha = ~217.4u tall!
  // We build the Titan colossus directly in world-scale units up to y = 217u so joints & details read cleanly!
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const obsidianArmorMat = new THREE.MeshStandardMaterial({
    color: 0x0f0b14,
    emissive: 0x2a1405,
    emissiveIntensity: 0.35,
    metalness: 0.72,
    roughness: 0.28,
  });
  const divineGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    metalness: 0.9,
    roughness: 0.18,
  });
  const glowCrimsonGoldMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });

  const makeTitanLeg = (x: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(x, 78, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(18, 38, 18), obsidianArmorMat);
    thigh.position.y = -20;
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(11, 0), divineGoldMat);
    knee.position.y = -40;
    const shin = new THREE.Mesh(new THREE.BoxGeometry(16, 36, 16), obsidianArmorMat);
    shin.position.y = -58;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(22, 12, 30), divineGoldMat);
    foot.position.set(0, -72, 6);
    leg.add(thigh, knee, shin, foot);
    return leg;
  };
  const leftLeg = makeTitanLeg(-16);
  const rightLeg = makeTitanLeg(16);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(58, 72, 34), obsidianArmorMat);
  torso.position.y = 118;
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(62, 34, 38), divineGoldMat);
  chestPlate.position.y = 132;
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(12, 0), glowCrimsonGoldMat);
  chestCore.position.set(0, 132, 20);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(62, 12, 38), divineGoldMat);
  belt.position.y = 84;

  // Head + Crown + Glowing Twin Eyes (reaches ~217 units!)
  const head = new THREE.Mesh(new THREE.BoxGeometry(26, 28, 26), obsidianArmorMat);
  head.position.y = 176;
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(16, 14, 12, 8), divineGoldMat);
  crownBase.position.y = 194;
  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(4.2, 22, 5), divineGoldMat);
    spike.position.set(Math.cos(ang) * 12, 206, Math.sin(ang) * 12);
    bodyGroup.add(spike);
  }
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 2), glowCrimsonGoldMat);
  leftEye.position.set(-6.5, 178, 13.5);
  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 2), glowCrimsonGoldMat);
  rightEye.position.set(6.5, 178, 13.5);

  const makeTitanArm = (x: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(x, 148, 0);
    const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(16, 0), divineGoldMat);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(16, 36, 16), obsidianArmorMat);
    upper.position.y = -24;
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(20, 38, 20), divineGoldMat);
    gauntlet.position.y = -60;
    const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(14, 0), obsidianArmorMat);
    fist.position.y = -84;
    arm.add(pauldron, upper, gauntlet, fist);
    return arm;
  };
  const leftArm = makeTitanArm(-42);
  const rightArm = makeTitanArm(42);

  // Towering Golden Dharma/Clockwork Halo Behind Titan Shoulders
  const haloWheel = new THREE.Group();
  haloWheel.position.set(0, 152, -24);
  const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(62, 3.2, 8, 36), divineGoldMat);
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(46, 2.0, 8, 28), glowCrimsonGoldMat);
  haloWheel.add(haloOuter, haloInner);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(6.5, 0), divineGoldMat);
    orb.position.set(Math.cos(a) * 62, Math.sin(a) * 62, 0);
    haloWheel.add(orb);
  }

  const groundAuraRing = new THREE.Mesh(
    new THREE.RingGeometry(24, 34, 36),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  groundAuraRing.rotation.x = -Math.PI / 2;
  groundAuraRing.position.y = 1.6;

  bodyGroup.add(
    leftLeg,
    rightLeg,
    torso,
    chestPlate,
    chestCore,
    belt,
    head,
    leftEye,
    rightEye,
    leftArm,
    rightArm,
    haloWheel,
  );
  root.add(groundAuraRing);

  return {
    root,
    bodyGroup,
    rightLeg,
    leftLeg,
    rightArm,
    leftArm,
    haloWheel,
    groundAuraRing,
    leftEyeLocal: new THREE.Vector3(-6.5, 178, 14),
    rightEyeLocal: new THREE.Vector3(6.5, 178, 14),
  };
}

// ==================== OBJECT-POOLED TITAN GOD ATTACKS ====================
interface TitanMeteorSlot {
  active: boolean;
  boulder: THREE.Mesh;
  targetRing: THREE.Mesh;
  targetPos: THREE.Vector3;
  height: number;
  speed: number;
  exploded: boolean;
}

export class TitanAttackPool {
  private scene: THREE.Scene;
  private stompRing: THREE.Mesh;
  private stompTimer = 0;
  private readonly stompDuration = 1.25;

  // Dual Eye Laser Beams (2 red warnings -> 2 giant gold beams)
  private laserBeams: THREE.Mesh[] = [];
  private laserState: {
    phase: 'idle' | 'warning' | 'firing';
    timer: number;
    startTargets: [THREE.Vector3, THREE.Vector3];
    endTargets: [THREE.Vector3, THREE.Vector3];
    currentTargets: [THREE.Vector3, THREE.Vector3];
    hitCooldown: number;
  } = {
    phase: 'idle',
    timer: 0,
    startTargets: [new THREE.Vector3(), new THREE.Vector3()],
    endTargets: [new THREE.Vector3(), new THREE.Vector3()],
    currentTargets: [new THREE.Vector3(), new THREE.Vector3()],
    hitCooldown: 0,
  };

  private meteors: TitanMeteorSlot[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.stompRing = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 1.0, 48),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.stompRing.rotation.x = -Math.PI / 2;
    this.stompRing.visible = false;
    this.scene.add(this.stompRing);

    const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
    beamGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color: 0xff2a2a,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
        }),
      );
      m.visible = false;
      this.scene.add(m);
      this.laserBeams.push(m);
    }

    const meteorGeo = new THREE.DodecahedronGeometry(3.8, 0);
    const meteorMat = new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      emissive: 0xff5500,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    });
    const ringGeo = new THREE.RingGeometry(4.5, 6.2, 24);
    for (let i = 0; i < 16; i++) {
      const boulder = new THREE.Mesh(meteorGeo, meteorMat);
      boulder.visible = false;
      const targetRing = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      targetRing.rotation.x = -Math.PI / 2;
      targetRing.visible = false;
      this.scene.add(boulder, targetRing);
      this.meteors.push({
        active: false,
        boulder,
        targetRing,
        targetPos: new THREE.Vector3(),
        height: 0,
        speed: 92,
        exploded: false,
      });
    }
  }

  public triggerStompShockwave(origin: THREE.Vector3): void {
    this.stompTimer = this.stompDuration;
    this.stompRing.position.set(origin.x, origin.y + 0.5, origin.z);
    this.stompRing.visible = true;
    this.stompRing.scale.setScalar(2);
  }

  public triggerEyeLaserWarning(playerPos: THREE.Vector3): void {
    this.laserState.phase = 'warning';
    this.laserState.timer = 1.2; // 1.2s mandatory red warning line
    this.laserState.hitCooldown = 0;
    const sweepSpan = 34;
    this.laserState.startTargets[0].set(playerPos.x - sweepSpan, TEMPLE_POS.y + 0.6, playerPos.z - 12);
    this.laserState.endTargets[0].set(playerPos.x + sweepSpan, TEMPLE_POS.y + 0.6, playerPos.z + 18);
    this.laserState.startTargets[1].set(playerPos.x + sweepSpan, TEMPLE_POS.y + 0.6, playerPos.z - 12);
    this.laserState.endTargets[1].set(playerPos.x - sweepSpan, TEMPLE_POS.y + 0.6, playerPos.z + 18);
    this.laserState.currentTargets[0].copy(this.laserState.startTargets[0]);
    this.laserState.currentTargets[1].copy(this.laserState.startTargets[1]);
  }

  public triggerMeteorRain(centerPos: THREE.Vector3): void {
    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * 68;
      m.targetPos.set(
        TEMPLE_POS.x + Math.cos(ang) * dist * 0.75 + (centerPos.x - TEMPLE_POS.x) * 0.25,
        TEMPLE_POS.y + 0.25,
        TEMPLE_POS.z + 16 + Math.sin(ang) * dist * 0.7,
      );
      m.height = 85 + i * 9 + Math.random() * 20;
      m.speed = 86 + Math.random() * 26;
      m.exploded = false;
      m.active = true;
      m.targetRing.position.copy(m.targetPos);
      m.targetRing.visible = true;
      m.boulder.position.set(m.targetPos.x, m.targetPos.y + m.height, m.targetPos.z);
      m.boulder.visible = true;
    }
  }

  public reset(): void {
    this.stompTimer = 0;
    this.stompRing.visible = false;
    this.laserState.phase = 'idle';
    this.laserBeams.forEach((b) => (b.visible = false));
    this.meteors.forEach((m) => {
      m.active = false;
      m.boulder.visible = false;
      m.targetRing.visible = false;
    });
  }

  public update(
    dt: number,
    eyeOrigins: [THREE.Vector3, THREE.Vector3],
    playerPos: THREE.Vector3,
    onLaserHit: (origin: THREE.Vector3) => void,
    onMeteorImpact: (impactPos: THREE.Vector3) => void,
  ): void {
    // 1. Arena-wide Stomp Shockwave
    if (this.stompTimer > 0) {
      this.stompTimer = Math.max(0, this.stompTimer - dt);
      const p = 1 - this.stompTimer / this.stompDuration;
      const r = THREE.MathUtils.lerp(4, TEMPLE_POS.radius + 14, p);
      this.stompRing.scale.setScalar(r);
      (this.stompRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.92;
      if (this.stompTimer <= 0) this.stompRing.visible = false;
    }

    // 2. Dual Eye-Laser Warning (1.2s red) -> Giant Sweeping Golden Lasers (1.1s)
    const ls = this.laserState;
    if (ls.phase !== 'idle') {
      ls.timer -= dt;
      ls.hitCooldown = Math.max(0, ls.hitCooldown - dt);
      if (ls.phase === 'warning') {
        for (let k = 0; k < 2; k++) {
          const beam = this.laserBeams[k];
          const from = eyeOrigins[k];
          const to = ls.startTargets[k];
          const dist = Math.max(1, from.distanceTo(to));
          beam.position.lerpVectors(from, to, 0.5);
          beam.lookAt(to);
          beam.scale.set(0.45, 0.45, dist);
          const mat = beam.material as THREE.MeshBasicMaterial;
          mat.color.setHex(0xef4444);
          mat.opacity = 0.42 + Math.sin(ls.timer * 24) * 0.28;
          beam.visible = true;
        }
        if (ls.timer <= 0) {
          ls.phase = 'firing';
          ls.timer = 1.1;
        }
      } else if (ls.phase === 'firing') {
        const sweepP = THREE.MathUtils.clamp(1 - ls.timer / 1.1, 0, 1);
        for (let k = 0; k < 2; k++) {
          ls.currentTargets[k].lerpVectors(ls.startTargets[k], ls.endTargets[k], sweepP);
          const from = eyeOrigins[k];
          const to = ls.currentTargets[k];
          const dist = Math.max(1, from.distanceTo(to));
          const beam = this.laserBeams[k];
          beam.position.lerpVectors(from, to, 0.5);
          beam.lookAt(to);
          beam.scale.set(3.4, 3.4, dist);
          const mat = beam.material as THREE.MeshBasicMaterial;
          mat.color.setHex(0xfacc15);
          mat.opacity = 0.92;
          beam.visible = true;

          // Distance from player to laser impact ground target
          const dGround = Math.hypot(playerPos.x - to.x, playerPos.z - to.z);
          if (dGround <= 7.5 && playerPos.y <= TEMPLE_POS.y + 8 && ls.hitCooldown <= 0) {
            ls.hitCooldown = 0.38;
            onLaserHit(from);
          }
        }
        if (ls.timer <= 0) {
          ls.phase = 'idle';
          this.laserBeams.forEach((b) => (b.visible = false));
        }
      }
    }

    // 3. Fiery Meteor Rain
    for (const m of this.meteors) {
      if (!m.active) continue;
      m.height -= m.speed * dt;
      m.boulder.position.y = m.targetPos.y + Math.max(0, m.height);
      m.boulder.rotation.x += dt * 4.5;
      m.boulder.rotation.z += dt * 3.5;
      if (m.height <= 0 && !m.exploded) {
        m.exploded = true;
        m.active = false;
        m.boulder.visible = false;
        m.targetRing.visible = false;
        onMeteorImpact(m.targetPos);
      }
    }
  }
}
