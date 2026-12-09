import * as THREE from 'three';
import { KRAKEN_WHIRLPOOL_POS } from '../data/gameData';
import { createKrakenRuneTexture } from './textures';

export interface KrakenTentacle {
  root: THREE.Group;
  segments: THREE.Group[];
  baseAngle: number;
}

export interface KrakenBossRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  mantleCrown: THREE.Mesh;
  abyssCore: THREE.Mesh;
  tentacles: KrakenTentacle[];
  auraRing: THREE.Mesh;
  mouthLocal: THREE.Vector3;
  solidRadius: number;
  topSurfaceY: number;
}

export interface KrakenWhirlpoolVisual {
  group: THREE.Group;
  outerDisc: THREE.Mesh;
  innerVortex: THREE.Mesh;
  runeRing: THREE.Mesh;
  pillar: THREE.Mesh;
}

export function createKrakenWhirlpool(): KrakenWhirlpoolVisual {
  const group = new THREE.Group();
  group.position.set(KRAKEN_WHIRLPOOL_POS.x, 0.28, KRAKEN_WHIRLPOOL_POS.z);

  const outerDisc = new THREE.Mesh(
    new THREE.RingGeometry(4, 24, 42),
    new THREE.MeshBasicMaterial({
      color: 0x120824,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outerDisc.rotation.x = -Math.PI / 2;

  const innerVortex = new THREE.Mesh(
    new THREE.TorusGeometry(14, 1.4, 8, 36, Math.PI * 1.65),
    new THREE.MeshBasicMaterial({
      color: 0xff2e93,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  innerVortex.rotation.x = Math.PI / 2;
  innerVortex.position.y = 0.4;

  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(21, 0.75, 8, 42),
    new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 0.25;

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 11, 68, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x6b21a8,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pillar.position.y = 34;

  group.add(outerDisc, innerVortex, runeRing, pillar);
  return { group, outerDisc, innerVortex, runeRing, pillar };
}

/**
 * Sailor Piece Ultimate Kraken Boss (~30x Buddha scale, ~325 units high, 8 articulated tentacles).
 */
export function createKrakenBossModel(maxAnisotropy: number): KrakenBossRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const runeTex = createKrakenRuneTexture(maxAnisotropy);
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1b0d38,
    map: runeTex,
    emissive: 0x4c1d95,
    emissiveMap: runeTex,
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.55,
  });
  const tentacleMat = new THREE.MeshStandardMaterial({
    color: 0x241046,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.35,
    roughness: 0.36,
    metalness: 0.3,
  });
  const pinkGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2e93 });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  const amberEyeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // Lower submerged column + armored torso core
  const lowerTrunk = new THREE.Mesh(new THREE.CylinderGeometry(28, 38, 115, 24), armorMat);
  lowerTrunk.position.y = 55;

  const torso = new THREE.Mesh(new THREE.SphereGeometry(42, 24, 18), armorMat);
  torso.scale.set(1.1, 1.45, 0.95);
  torso.position.y = 148;

  const abyssCore = new THREE.Mesh(new THREE.OctahedronGeometry(16, 1), pinkGlowMat);
  abyssCore.position.set(0, 148, 36);

  // Armored shoulders / carapace plates
  for (const side of [-1, 1] as const) {
    const plate = new THREE.Mesh(new THREE.ConeGeometry(24, 68, 6), armorMat);
    plate.position.set(side * 46, 178, -4);
    plate.rotation.z = -side * 0.45;
    bodyGroup.add(plate);
  }

  // Head + towering spiked kraken mantle (~325 units top!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 224, 6);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 18), armorMat);
  cranium.scale.set(1.05, 1.15, 1.15);

  const mantleCrown = new THREE.Mesh(new THREE.ConeGeometry(38, 102, 12), armorMat);
  mantleCrown.position.set(0, 58, -14);
  mantleCrown.rotation.x = -0.22;

  // Fin crests + Neon Rune Spines
  for (const side of [-1, 1] as const) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(16, 56, 5), armorMat);
    fin.position.set(side * 34, 68, -18);
    fin.rotation.z = -side * 0.55;
    headGroup.add(fin);

    // Fiery Amber Eyes + Inner pupil
    const eye = new THREE.Mesh(new THREE.SphereGeometry(7.2, 12, 10), amberEyeMat);
    eye.scale.set(1.3, 0.72, 0.55);
    eye.position.set(side * 18, 4, 32);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 8), pinkGlowMat);
    pupil.position.set(side * 18, 4, 36.2);
    headGroup.add(eye, pupil);
  }

  const beakVoid = new THREE.Mesh(
    new THREE.SphereGeometry(14, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x05020a }),
  );
  beakVoid.position.set(0, -18, 28);
  headGroup.add(cranium, mantleCrown, beakVoid);

  // 8 Multi-Segment Writhing 3D Tentacles with glowing Cyan/Pink Suction Cups
  const tentacles: KrakenTentacle[] = [];
  for (let i = 0; i < 8; i++) {
    const baseAngle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const tRoot = new THREE.Group();
    tRoot.position.set(Math.cos(baseAngle) * 34, 48 + (i % 2) * 14, Math.sin(baseAngle) * 34);
    tRoot.rotation.y = -baseAngle + Math.PI / 2;

    const segments: THREE.Group[] = [];
    let parent: THREE.Group = tRoot;
    for (let s = 0; s < 6; s++) {
      const segGroup = new THREE.Group();
      segGroup.position.set(0, s === 0 ? 0 : 22 - s * 1.4, 0);
      const rBot = 10.5 - s * 1.35;
      const rTop = 9.0 - s * 1.35;
      const h = 23 - s * 1.3;
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 10), tentacleMat);
      limb.position.y = h * 0.5;

      // Glowing neon suction cup on inner side
      const sucker = new THREE.Mesh(
        new THREE.SphereGeometry(rBot * 0.34, 8, 8),
        (i + s) % 2 === 0 ? cyanGlowMat : pinkGlowMat,
      );
      sucker.position.set(0, h * 0.5, -rBot * 0.78);
      segGroup.add(limb, sucker);

      parent.add(segGroup);
      segments.push(segGroup);
      parent = segGroup;
    }

    bodyGroup.add(tRoot);
    tentacles.push({ root: tRoot, segments, baseAngle });
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(42, 62, 42),
    new THREE.MeshBasicMaterial({
      color: 0xff2e93,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 1.6;

  bodyGroup.add(lowerTrunk, torso, abyssCore, headGroup);
  root.add(auraRing);

  return {
    root,
    bodyGroup,
    headGroup,
    mantleCrown,
    abyssCore,
    tentacles,
    auraRing,
    mouthLocal: new THREE.Vector3(0, 206, 40),
    solidRadius: 34,
    topSurfaceY: 265,
  };
}

export function animateKrakenBoss(rig: KrakenBossRig, tWorld: number, enraged: boolean): void {
  const speed = enraged ? 2.8 : 1.7;
  rig.bodyGroup.position.y = Math.sin(tWorld * 1.4) * 3.5;
  rig.headGroup.rotation.x = Math.sin(tWorld * 1.8) * 0.08;
  rig.abyssCore.rotation.y = tWorld * 2.4;
  rig.abyssCore.scale.setScalar(1 + Math.sin(tWorld * 6) * 0.14);
  rig.auraRing.rotation.z = tWorld * 0.85;

  for (let i = 0; i < rig.tentacles.length; i++) {
    const ten = rig.tentacles[i];
    const phase = i * 0.82;
    for (let s = 0; s < ten.segments.length; s++) {
      const seg = ten.segments[s];
      seg.rotation.x = (s === 0 ? 0.65 : 0.18) + Math.sin(tWorld * speed + phase + s * 0.65) * 0.28;
      seg.rotation.z = Math.cos(tWorld * speed * 0.8 + phase + s * 0.5) * 0.18;
    }
  }
}

// ==================== OBJECT-POOLED KRAKEN 5-SKILL ATTACK SYSTEM ====================
interface TsunamiWaveSlot {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  dir: THREE.Vector3;
  pos: THREE.Vector3;
  age: number;
  life: number;
  hitDone: boolean;
}

interface HomingTornadoSlot {
  active: boolean;
  group: THREE.Group;
  pos: THREE.Vector3;
  age: number;
  life: number;
  hitCd: number;
}

interface DarkMeteorSlot {
  active: boolean;
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  target: THREE.Vector3;
  height: number;
  speed: number;
}

export class KrakenAttackPool {
  private readonly root = new THREE.Group();
  private readonly tsunamiWaves: TsunamiWaveSlot[] = [];
  private readonly tornadoes: HomingTornadoSlot[] = [];
  private readonly meteors: DarkMeteorSlot[] = [];

  // 50m Abyssal Laser Beam
  private readonly laserMesh: THREE.Mesh;
  private readonly laserMat: THREE.MeshBasicMaterial;
  private laserState: {
    phase: 'idle' | 'warning' | 'firing';
    timer: number;
    target: THREE.Vector3;
    hitCd: number;
  } = {
    phase: 'idle',
    timer: 0,
    target: new THREE.Vector3(),
    hitCd: 0,
  };

  // <50% HP Electrified Tentacle Cage around player
  private readonly cageGroup = new THREE.Group();
  private readonly cageRingMat: THREE.MeshBasicMaterial;
  private cageActive = false;
  private cageAge = 0;
  private cageLife = 3.2;
  private cageCenter = new THREE.Vector3();
  private cageHitCd = 0;

  private readonly _up = new THREE.Vector3(0, 1, 0);
  private readonly _dir = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    scene.add(this.root);

    // 1. 4 Tsunami Wall Waves
    const waveGeo = new THREE.BoxGeometry(28, 16, 5.5);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x00f5d4 : 0x3b82f6,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.tsunamiWaves.push({
        active: false,
        mesh,
        mat,
        dir: new THREE.Vector3(),
        pos: new THREE.Vector3(),
        age: 0,
        life: 2.2,
        hitDone: false,
      });
    }

    // 2. 50m Abyssal Laser Cannon
    const laserGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
    laserGeo.rotateX(Math.PI / 2);
    this.laserMat = new THREE.MeshBasicMaterial({
      color: 0xff2e93,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.laserMesh = new THREE.Mesh(laserGeo, this.laserMat);
    this.laserMesh.visible = false;
    this.root.add(this.laserMesh);

    // 3. 10 Homing Water Tornadoes
    const torConeGeo = new THREE.CylinderGeometry(4.2, 1.1, 16, 12, 1, true);
    const torRingGeo = new THREE.TorusGeometry(3.4, 0.25, 6, 18);
    const torMat = new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const torInnerMat = new THREE.MeshBasicMaterial({
      color: 0x6b21a8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(torConeGeo, torMat);
      outer.position.y = 8;
      const inner = new THREE.Mesh(torConeGeo, torInnerMat);
      inner.scale.set(0.55, 0.92, 0.55);
      inner.position.y = 7.5;
      const ring = new THREE.Mesh(torRingGeo, torMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.5;
      g.add(outer, inner, ring);
      g.visible = false;
      this.root.add(g);
      this.tornadoes.push({
        active: false,
        group: g,
        pos: new THREE.Vector3(),
        age: 0,
        life: 4.5,
        hitCd: 0,
      });
    }

    // 4. 14 Dark Meteor Rain
    const meteorGeo = new THREE.DodecahedronGeometry(4.5, 0);
    const meteorMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0xff2e93,
      emissiveIntensity: 1.45,
      roughness: 0.3,
    });
    const targetGeo = new THREE.RingGeometry(5.2, 7.2, 24);
    for (let i = 0; i < 14; i++) {
      const mesh = new THREE.Mesh(meteorGeo, meteorMat);
      mesh.visible = false;
      const ring = new THREE.Mesh(
        targetGeo,
        new THREE.MeshBasicMaterial({
          color: 0xff2e93,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      this.root.add(mesh, ring);
      this.meteors.push({
        active: false,
        mesh,
        ring,
        target: new THREE.Vector3(),
        height: 0,
        speed: 98,
      });
    }

    // 5. Electrified Tentacle Cage (<50% HP)
    this.cageRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cageFloor = new THREE.Mesh(new THREE.RingGeometry(11, 13.5, 36), this.cageRingMat);
    cageFloor.rotation.x = -Math.PI / 2;
    cageFloor.position.y = 0.35;
    this.cageGroup.add(cageFloor);
    const spikeGeo = new THREE.ConeGeometry(1.15, 16, 7);
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, this.cageRingMat);
      spike.position.set(Math.cos(a) * 12.2, 8, Math.sin(a) * 12.2);
      spike.rotation.z = Math.cos(a) * 0.22;
      spike.rotation.x = -Math.sin(a) * 0.22;
      this.cageGroup.add(spike);
    }
    this.cageGroup.visible = false;
    this.root.add(this.cageGroup);
  }

  public triggerTsunamiWalls(origin: THREE.Vector3): void {
    for (let i = 0; i < 4; i++) {
      const slot = this.tsunamiWaves[i];
      const ang = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
      slot.dir.set(Math.cos(ang), 0, Math.sin(ang)).normalize();
      slot.pos.set(origin.x + slot.dir.x * 36, 5.5, origin.z + slot.dir.z * 36);
      slot.age = 0;
      slot.life = 2.4;
      slot.hitDone = false;
      slot.active = true;
      slot.mesh.position.copy(slot.pos);
      slot.mesh.rotation.y = Math.atan2(slot.dir.x, slot.dir.z);
      slot.mesh.scale.set(1, 1, 1);
      slot.mat.opacity = 0.78;
      slot.mesh.visible = true;
    }
  }

  public triggerAbyssalLaser(targetPos: THREE.Vector3): void {
    this.laserState.phase = 'warning';
    this.laserState.timer = 1.0;
    this.laserState.hitCd = 0;
    this.laserState.target.copy(targetPos);
  }

  public triggerHomingTornadoes(origin: THREE.Vector3, playerPos: THREE.Vector3): void {
    for (let i = 0; i < this.tornadoes.length; i++) {
      const slot = this.tornadoes[i];
      const ang = (i / this.tornadoes.length) * Math.PI * 2;
      const midX = THREE.MathUtils.lerp(origin.x, playerPos.x, 0.4) + Math.cos(ang) * 28;
      const midZ = THREE.MathUtils.lerp(origin.z, playerPos.z, 0.4) + Math.sin(ang) * 28;
      slot.pos.set(midX, Math.max(0.5, playerPos.y - 0.5), midZ);
      slot.age = 0;
      slot.life = 4.2;
      slot.hitCd = 0.25;
      slot.active = true;
      slot.group.position.copy(slot.pos);
      slot.group.visible = true;
    }
  }

  public triggerDarkMeteors(playerPos: THREE.Vector3): void {
    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      const ang = (i / this.meteors.length) * Math.PI * 2 + Math.random() * 0.4;
      const r = 6 + Math.random() * 38;
      m.target.set(playerPos.x + Math.cos(ang) * r, Math.max(0.4, playerPos.y), playerPos.z + Math.sin(ang) * r);
      m.height = 95 + i * 7 + Math.random() * 18;
      m.speed = 92 + Math.random() * 24;
      m.active = true;
      m.ring.position.set(m.target.x, m.target.y + 0.35, m.target.z);
      m.ring.visible = true;
      m.mesh.position.set(m.target.x, m.target.y + m.height, m.target.z);
      m.mesh.visible = true;
    }
  }

  public triggerTentacleCage(playerPos: THREE.Vector3): void {
    this.cageActive = true;
    this.cageAge = 0;
    this.cageLife = 3.2;
    this.cageHitCd = 0;
    this.cageCenter.copy(playerPos);
    this.cageGroup.position.set(playerPos.x, Math.max(0.2, playerPos.y - 0.5), playerPos.z);
    this.cageGroup.scale.setScalar(1);
    this.cageGroup.visible = true;
  }

  public update(
    dt: number,
    mouthOrigin: THREE.Vector3,
    playerPos: THREE.Vector3,
    callbacks: {
      onTsunamiHit: (pos: THREE.Vector3) => void;
      onLaserHit: (origin: THREE.Vector3, target: THREE.Vector3) => void;
      onTornadoHit: (pos: THREE.Vector3) => void;
      onMeteorImpact: (pos: THREE.Vector3) => void;
      onCageTick: (pos: THREE.Vector3) => void;
    },
  ): void {
    // 1. Tsunami walls
    for (const w of this.tsunamiWaves) {
      if (!w.active) continue;
      w.age += dt;
      const t = w.age / w.life;
      if (t >= 1) {
        w.active = false;
        w.mesh.visible = false;
        continue;
      }
      w.pos.addScaledVector(w.dir, 56 * dt);
      w.mesh.position.copy(w.pos);
      w.mesh.scale.set(1 + t * 0.85, 1, 1);
      w.mat.opacity = 0.78 * (1 - t);
      if (!w.hitDone && w.pos.distanceTo(playerPos) < 18 && playerPos.y < w.pos.y + 14) {
        w.hitDone = true;
        callbacks.onTsunamiHit(w.pos);
      }
    }

    // 2. 50m Abyssal Laser
    const ls = this.laserState;
    if (ls.phase !== 'idle') {
      ls.timer -= dt;
      ls.hitCd = Math.max(0, ls.hitCd - dt);
      if (ls.phase === 'warning') {
        const dist = Math.max(2, mouthOrigin.distanceTo(ls.target));
        this.laserMesh.position.lerpVectors(mouthOrigin, ls.target, 0.5);
        this.laserMesh.lookAt(ls.target);
        this.laserMesh.scale.set(1.2, 1.2, dist);
        this.laserMat.color.setHex(0xef4444);
        this.laserMat.opacity = 0.45 + Math.sin(ls.timer * 24) * 0.25;
        this.laserMesh.visible = true;
        if (ls.timer <= 0) {
          ls.phase = 'firing';
          ls.timer = 1.4;
        }
      } else {
        ls.target.lerp(playerPos, dt * 1.4);
        const dist = Math.max(2, mouthOrigin.distanceTo(ls.target));
        this.laserMesh.position.lerpVectors(mouthOrigin, ls.target, 0.5);
        this.laserMesh.lookAt(ls.target);
        this.laserMesh.scale.set(7.5, 7.5, dist);
        this.laserMat.color.setHex(0xff2e93);
        this.laserMat.opacity = 0.9;
        this.laserMesh.visible = true;
        if (Math.hypot(playerPos.x - ls.target.x, playerPos.z - ls.target.z) < 11 && ls.hitCd <= 0) {
          ls.hitCd = 0.35;
          callbacks.onLaserHit(mouthOrigin, ls.target);
        }
        if (ls.timer <= 0) {
          ls.phase = 'idle';
          this.laserMesh.visible = false;
        }
      }
    }

    // 3. Homing Water Tornadoes
    for (const tor of this.tornadoes) {
      if (!tor.active) continue;
      tor.age += dt;
      if (tor.age >= tor.life) {
        tor.active = false;
        tor.group.visible = false;
        continue;
      }
      this._dir.subVectors(playerPos, tor.pos);
      this._dir.y = 0;
      if (this._dir.lengthSq() > 0.25) {
        this._dir.normalize();
        tor.pos.addScaledVector(this._dir, 24 * dt);
      }
      tor.group.position.copy(tor.pos);
      tor.group.rotation.y += dt * 10;
      tor.hitCd = Math.max(0, tor.hitCd - dt);
      if (tor.hitCd <= 0 && Math.hypot(playerPos.x - tor.pos.x, playerPos.z - tor.pos.z) < 5.5) {
        tor.hitCd = 0.55;
        callbacks.onTornadoHit(tor.pos);
      }
    }

    // 4. Dark Meteor Rain
    for (const m of this.meteors) {
      if (!m.active) continue;
      m.height -= m.speed * dt;
      m.mesh.position.y = m.target.y + Math.max(0, m.height);
      m.mesh.rotation.x += dt * 4;
      m.mesh.rotation.z += dt * 3;
      if (m.height <= 0) {
        m.active = false;
        m.mesh.visible = false;
        m.ring.visible = false;
        callbacks.onMeteorImpact(m.target);
      }
    }

    // 5. Electrified Tentacle Cage
    if (this.cageActive) {
      this.cageAge += dt;
      this.cageHitCd = Math.max(0, this.cageHitCd - dt);
      this.cageGroup.rotation.y += dt * 1.4;
      const pulse = 1 + Math.sin(this.cageAge * 8) * 0.05;
      this.cageGroup.scale.setScalar(pulse);
      if (this.cageHitCd <= 0 && playerPos.distanceTo(this.cageCenter) < 13.5) {
        this.cageHitCd = 0.65;
        callbacks.onCageTick(this.cageCenter);
      }
      if (this.cageAge >= this.cageLife) {
        this.cageActive = false;
        this.cageGroup.visible = false;
      }
    }
  }

  public reset(): void {
    this.tsunamiWaves.forEach((w) => {
      w.active = false;
      w.mesh.visible = false;
    });
    this.tornadoes.forEach((t) => {
      t.active = false;
      t.group.visible = false;
    });
    this.meteors.forEach((m) => {
      m.active = false;
      m.mesh.visible = false;
      m.ring.visible = false;
    });
    this.laserState.phase = 'idle';
    this.laserMesh.visible = false;
    this.cageActive = false;
    this.cageGroup.visible = false;
  }

  public dispose(): void {
    this.reset();
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.root.removeFromParent();
  }
}

export interface SolidBossColliderBox {
  x: number;
  z: number;
  baseY: number;
  topY: number;
  radius: number;
}

/**
 * Prevents player from walking, flying, or dashing horizontally through any Boss,
 * while allowing landing/standing cleanly atop Boss heads/shoulders.
 */
export function resolveBossSolidColliders(
  playerPos: THREE.Vector3,
  playerVelY: number,
  colliders: SolidBossColliderBox[],
): { stoodOnTopY: number | null } {
  const playerRadius = 1.05;
  let stoodOnTopY: number | null = null;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const minDist = c.radius + playerRadius;
    const dx = playerPos.x - c.x;
    const dz = playerPos.z - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist >= minDist) continue;

    // Allow standing atop the Boss head/shoulders when falling onto or above topY
    if (playerPos.y >= c.topY - 2.6 && playerVelY <= 0.5) {
      stoodOnTopY = stoodOnTopY === null ? c.topY : Math.max(stoodOnTopY, c.topY);
      continue;
    }

    // Push player horizontally outward outside solid cylinder
    if (playerPos.y >= c.baseY - 1.5 && playerPos.y < c.topY - 2.6) {
      if (dist > 0.0001) {
        const push = minDist / dist;
        playerPos.x = c.x + dx * push;
        playerPos.z = c.z + dz * push;
      } else {
        playerPos.z = c.z + minDist;
      }
    }
  }

  return { stoodOnTopY };
}
