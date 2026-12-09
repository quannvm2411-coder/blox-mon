import * as THREE from 'three';

interface PooledFallingBat {
  group: THREE.Group;
  active: boolean;
  pos: THREE.Vector3;
  velY: number;
  targetY: number;
  life: number;
  impacted: boolean;
}

interface PooledFirePillar {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

interface PooledCrescentWave {
  mesh: THREE.Mesh;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<string>;
}

interface PooledCloneMesh {
  group: THREE.Group;
  active: boolean;
  life: number;
  maxLife: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  beam: THREE.Mesh;
}

interface PooledBoulder {
  mesh: THREE.Mesh;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

function createTextBannerTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);

  ctx.font = '900 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#7f1d1d';
  ctx.strokeText(text, 256, 82);

  const grad = ctx.createLinearGradient(0, 28, 0, 128);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#facc15');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = grad;
  ctx.fillText(text, 256, 82);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBatInstance(woodMat: THREE.Material, goldMat: THREE.Material, runeMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.8, 8), woodMat);
  handle.position.y = 4.8;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.22, 5.4, 10), woodMat);
  barrel.position.y = 1.4;
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 6, 14), runeMat);
  ringA.rotation.x = Math.PI / 2;
  ringA.position.y = 0.2;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 14), goldMat);
  ringB.rotation.x = Math.PI / 2;
  ringB.position.y = 2.0;
  g.add(handle, barrel, ringA, ringB);
  g.rotation.z = Math.PI; // Tip facing downward like a meteoric slam
  return g;
}

function createSaitamaCloneGroup(
  yellowMat: THREE.Material,
  redMat: THREE.Material,
  skinMat: THREE.Material,
  whiteMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.48), yellowMat);
  torso.position.y = 1.55;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), skinMat);
  head.position.y = 2.42;
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.75), whiteMat);
  cape.position.set(0, 1.45, -0.32);
  cape.rotation.x = 0.24;
  const fistL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), redMat);
  fistL.position.set(-0.62, 1.55, 0.45);
  const fistR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), redMat);
  fistR.position.set(0.58, 1.62, 0.72);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.34), yellowMat);
  legL.position.set(-0.22, 0.55, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.34), yellowMat);
  legR.position.set(0.22, 0.55, 0);
  g.add(torso, head, cape, fistL, fistR, legL, legR);
  return g;
}

/**
 * Strictly Pre-Allocated Object Pool for Tung Tung Sahur & Saitama 8-Skill VFX (60 FPS)
 */
export class AdminSaitamaPool {
  private readonly scene: THREE.Scene;

  // Sahur Sky Portal + 30 Falling Bats + 30 Golden Pillars
  private readonly skyPortal: THREE.Group;
  private portalLife = 0;
  private readonly fallingBats: PooledFallingBat[] = [];
  private readonly firePillars: PooledFirePillar[] = [];
  private readonly crescentWaves: PooledCrescentWave[] = [];

  // Sahur 3D Floating Text Banner ("TUNG! TUNG! SAHUR!")
  private readonly sahurBanner: THREE.Sprite;
  private sahurBannerLife = 0;
  private readonly sahurBannerStart = new THREE.Vector3();

  // Saitama [X] 12 Side-Hop Clones + Shockwave Wall
  private readonly sideHopClones: PooledCloneMesh[] = [];
  private readonly sideHopWall: THREE.Mesh;
  private sideHopWallLife = 0;

  // Saitama [C] Table Flip Terrain Slab + 28 Shattered Boulders
  private readonly tableSlab: THREE.Group;
  private readonly boulders: PooledBoulder[] = [];

  // Saitama [U] Colossal 2000m Serious Punch Beam & Shock Rings
  private readonly seriousBeamGroup: THREE.Group;
  private readonly seriousCoreMesh: THREE.Mesh;
  private readonly seriousOuterMesh: THREE.Mesh;
  private readonly seriousTunnelRings: THREE.Mesh[] = [];
  private seriousBeamLife = 0;
  private seriousBeamMaxLife = 1.6;

  // Saitama [N] 16 Omni-Directional Clones + 16 Spiderweb Beams
  private readonly omniClones: PooledCloneMesh[] = [];

  // Saitama [P] Death Punch Storm Shock Dome
  private readonly deathStormGroup: THREE.Group;
  private readonly deathShockCore: THREE.Mesh;
  private readonly deathShockCone: THREE.Mesh;
  private deathStormLife = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Shared materials
    const batWoodMat = new THREE.MeshStandardMaterial({
      color: 0x854d0e,
      emissive: 0x451a03,
      emissiveIntensity: 0.3,
      roughness: 0.55,
    });
    const batGoldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const batRuneMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    // 1. Golden Sky Portal
    this.skyPortal = new THREE.Group();
    this.skyPortal.visible = false;
    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(22, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    portalDisc.rotation.x = Math.PI / 2;
    const portalRim = new THREE.Mesh(
      new THREE.TorusGeometry(22.5, 1.1, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    );
    portalRim.rotation.x = Math.PI / 2;
    this.skyPortal.add(portalDisc, portalRim);
    scene.add(this.skyPortal);

    // 2. 30 Falling Bats + 30 Golden Fire Pillars
    const pillarGeo = new THREE.CylinderGeometry(1.5, 2.2, 26, 10, 1, true);
    for (let i = 0; i < 30; i++) {
      const group = createBatInstance(batWoodMat, batGoldMat, batRuneMat);
      group.visible = false;
      scene.add(group);
      this.fallingBats.push({
        group,
        active: false,
        pos: new THREE.Vector3(),
        velY: 0,
        targetY: 0,
        life: 0,
        impacted: false,
      });

      const pillar = new THREE.Mesh(
        pillarGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfacc15 : 0xf97316,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      pillar.visible = false;
      scene.add(pillar);
      this.firePillars.push({ mesh: pillar, active: false, life: 0, maxLife: 0.75 });
    }

    // 3. Sahur Crescent Soundwaves (M1)
    const crescentGeo = new THREE.RingGeometry(1.4, 2.8, 16, 1, -Math.PI * 0.42, Math.PI * 0.84);
    crescentGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(
        crescentGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      m.visible = false;
      scene.add(m);
      this.crescentWaves.push({
        mesh: m,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.9,
        damage: 0,
        hitIds: new Set(),
      });
    }

    // 4. Sahur 3D Floating Text Banner
    const bannerTex = createTextBannerTexture('TUNG! TUNG! SAHUR!');
    const bannerMat = new THREE.SpriteMaterial({ map: bannerTex, transparent: true, depthTest: false });
    this.sahurBanner = new THREE.Sprite(bannerMat);
    this.sahurBanner.scale.set(16, 5, 1);
    this.sahurBanner.visible = false;
    scene.add(this.sahurBanner);

    // Clone shared materials
    const cYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const cRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const cSkin = new THREE.MeshStandardMaterial({ color: 0xf6c89f, roughness: 0.55 });
    const cWhite = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const trailGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 6);
    trailGeo.rotateX(Math.PI / 2);

    // 5. 12 Side-Hop Clones + Shock Wall
    for (let i = 0; i < 12; i++) {
      const group = createSaitamaCloneGroup(cYellow, cRed, cSkin, cWhite);
      group.visible = false;
      scene.add(group);
      const beam = new THREE.Mesh(trailGeo, cWhite);
      beam.visible = false;
      scene.add(beam);
      this.sideHopClones.push({
        group,
        beam,
        active: false,
        life: 0,
        maxLife: 0.95,
        startPos: new THREE.Vector3(),
        endPos: new THREE.Vector3(),
      });
    }
    this.sideHopWall = new THREE.Mesh(
      new THREE.BoxGeometry(28, 4.5, 1.4),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.sideHopWall.visible = false;
    scene.add(this.sideHopWall);

    // 6. Saitama [C] Table Flip Slab + 28 Boulders
    this.tableSlab = new THREE.Group();
    this.tableSlab.visible = false;
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88, flatShading: true });
    const grassTopMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.82, flatShading: true });
    const slabRock = new THREE.Mesh(new THREE.BoxGeometry(22, 3.8, 22), slabMat);
    const slabTop = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.8, 22.2), grassTopMat);
    slabTop.position.y = 2.1;
    this.tableSlab.add(slabRock, slabTop);
    scene.add(this.tableSlab);

    const rockGeo = new THREE.DodecahedronGeometry(1.4, 0);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(rockGeo, i % 3 === 0 ? grassTopMat : slabMat);
      m.visible = false;
      scene.add(m);
      this.boulders.push({
        mesh: m,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
      });
    }

    // 7. Saitama [U] Colossal 2000m Serious Punch Beam
    this.seriousBeamGroup = new THREE.Group();
    this.seriousBeamGroup.visible = false;
    const coreGeo = new THREE.CylinderGeometry(4.5, 14, 1, 18, 1, true);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, 0.5);
    this.seriousCoreMesh = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const outerGeo = new THREE.CylinderGeometry(8.5, 28, 1, 18, 1, true);
    outerGeo.rotateX(Math.PI / 2);
    outerGeo.translate(0, 0, 0.5);
    this.seriousOuterMesh = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.seriousBeamGroup.add(this.seriousCoreMesh, this.seriousOuterMesh);

    const ringGeo = new THREE.TorusGeometry(12, 0.85, 8, 28);
    for (let i = 0; i < 8; i++) {
      const r = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      r.position.z = 24 + i * 160;
      r.scale.setScalar(1 + i * 0.25);
      this.seriousBeamGroup.add(r);
      this.seriousTunnelRings.push(r);
    }
    scene.add(this.seriousBeamGroup);

    // 8. Saitama [N] 16 Omni-Directional Clones + Spiderweb Light Trails
    for (let i = 0; i < 16; i++) {
      const group = createSaitamaCloneGroup(cYellow, cRed, cSkin, cWhite);
      group.visible = false;
      scene.add(group);
      const beam = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      beam.visible = false;
      scene.add(beam);
      this.omniClones.push({
        group,
        beam,
        active: false,
        life: 0,
        maxLife: 1.05,
        startPos: new THREE.Vector3(),
        endPos: new THREE.Vector3(),
      });
    }

    // 9. Saitama [P] Death Punch Rear Pressure Storm
    this.deathStormGroup = new THREE.Group();
    this.deathStormGroup.visible = false;
    this.deathShockCore = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const deathConeGeo = new THREE.ConeGeometry(28, 120, 20, 1, true);
    deathConeGeo.rotateX(Math.PI / 2);
    deathConeGeo.translate(0, 0, 60);
    this.deathShockCone = new THREE.Mesh(
      deathConeGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.deathStormGroup.add(this.deathShockCore, this.deathShockCone);
    scene.add(this.deathStormGroup);
  }

  public spawnSahurBanner(pos: THREE.Vector3): void {
    this.sahurBannerStart.copy(pos).add(new THREE.Vector3(0, 6.5, 0));
    this.sahurBanner.position.copy(this.sahurBannerStart);
    this.sahurBanner.visible = true;
    this.sahurBannerLife = 1.6;
  }

  public spawnCrescentWave(origin: THREE.Vector3, dir: THREE.Vector3, damage: number): void {
    const slot = this.crescentWaves.find((c) => !c.active);
    if (!slot) return;
    slot.active = true;
    slot.pos.copy(origin);
    slot.vel.copy(dir).normalize().multiplyScalar(68);
    slot.life = 0.85;
    slot.maxLife = 0.85;
    slot.damage = damage;
    slot.hitIds.clear();
    slot.mesh.position.copy(origin);
    slot.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    slot.mesh.scale.setScalar(1.3);
    slot.mesh.visible = true;
  }

  public spawnBatRain(center: THREE.Vector3, groundYFn: (x: number, z: number) => number): void {
    this.skyPortal.position.set(center.x, center.y + 42, center.z);
    this.skyPortal.visible = true;
    this.portalLife = 2.4;

    for (let i = 0; i < this.fallingBats.length; i++) {
      const b = this.fallingBats[i];
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * 26;
      const bx = center.x + Math.cos(ang) * dist;
      const bz = center.z + Math.sin(ang) * dist;
      const gy = Math.max(0.4, groundYFn(bx, bz));
      b.active = true;
      b.impacted = false;
      b.pos.set(bx, center.y + 42 + (i % 6) * 5.5, bz);
      b.targetY = gy;
      b.velY = -(48 + Math.random() * 24);
      b.life = 2.6;
      b.group.position.copy(b.pos);
      b.group.rotation.y = Math.random() * Math.PI * 2;
      b.group.visible = true;
    }
  }

  private spawnFirePillar(x: number, y: number, z: number): void {
    const p = this.firePillars.find((fp) => !fp.active);
    if (!p) return;
    p.active = true;
    p.life = 0.75;
    p.maxLife = 0.75;
    p.mesh.position.set(x, y + 12, z);
    p.mesh.scale.set(1, 1, 1);
    p.mesh.visible = true;
  }

  public spawnSideHopWall(origin: THREE.Vector3, dir: THREE.Vector3): void {
    const right = new THREE.Vector3(dir.z, 0, -dir.x).normalize();
    for (let i = 0; i < this.sideHopClones.length; i++) {
      const c = this.sideHopClones[i];
      const lateral = (i - 5.5) * 2.4;
      c.active = true;
      c.life = 0.95;
      c.maxLife = 0.95;
      c.startPos.copy(origin).addScaledVector(right, lateral);
      c.endPos.copy(c.startPos).addScaledVector(dir, 14);
      c.group.position.copy(c.startPos);
      c.group.rotation.y = Math.atan2(dir.x, dir.z);
      c.group.visible = true;
      c.beam.visible = false;
    }
    this.sideHopWall.position.copy(origin).add(new THREE.Vector3(0, 2.2, 0)).addScaledVector(dir, 3);
    this.sideHopWall.rotation.y = Math.atan2(dir.x, dir.z);
    this.sideHopWall.visible = true;
    this.sideHopWallLife = 0.85;
  }

  public showTableSlab(pos: THREE.Vector3, rotX: number, rotZ: number): void {
    this.tableSlab.visible = true;
    this.tableSlab.position.copy(pos);
    this.tableSlab.rotation.set(rotX, 0, rotZ);
  }

  public shatterTableSlab(center: THREE.Vector3): void {
    this.tableSlab.visible = false;
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      b.active = true;
      b.life = 1.6;
      b.pos.set(
        center.x + (Math.random() - 0.5) * 14,
        center.y + (Math.random() - 0.5) * 6,
        center.z + (Math.random() - 0.5) * 14,
      );
      b.vel.set(
        (Math.random() - 0.5) * 44,
        12 + Math.random() * 24,
        (Math.random() - 0.5) * 44,
      );
      b.rotVel.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      b.mesh.position.copy(b.pos);
      b.mesh.scale.setScalar(0.8 + Math.random() * 1.4);
      b.mesh.visible = true;
    }
  }

  public spawnSeriousPunchBeam(origin: THREE.Vector3, dir: THREE.Vector3): void {
    this.seriousBeamGroup.position.copy(origin);
    const target = origin.clone().addScaledVector(dir, 100);
    this.seriousBeamGroup.lookAt(target);
    this.seriousBeamGroup.scale.set(1, 1, 2000);
    this.seriousBeamGroup.visible = true;
    this.seriousBeamLife = 1.5;
    this.seriousBeamMaxLife = 1.5;
  }

  public spawnOmniClones(center: THREE.Vector3): void {
    for (let i = 0; i < this.omniClones.length; i++) {
      const c = this.omniClones[i];
      const phi = Math.acos(1 - (2 * (i + 0.5)) / this.omniClones.length);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const offset = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.abs(Math.cos(phi)) * 0.75 + 0.15,
        Math.sin(phi) * Math.sin(theta),
      ).multiplyScalar(22);

      c.active = true;
      c.life = 1.0;
      c.maxLife = 1.0;
      c.startPos.copy(center).add(offset);
      c.endPos.copy(center).add(new THREE.Vector3(0, 1.5, 0));
      c.group.position.copy(c.startPos);
      c.group.lookAt(c.endPos);
      c.group.visible = true;

      // Spiderweb white light trail
      const len = c.startPos.distanceTo(c.endPos);
      c.beam.position.copy(c.startPos).lerp(c.endPos, 0.5);
      c.beam.scale.set(1.4, 1.4, len);
      c.beam.lookAt(c.endPos);
      c.beam.visible = true;
    }
  }

  public spawnDeathPunchStorm(origin: THREE.Vector3, dir: THREE.Vector3): void {
    this.deathStormGroup.position.copy(origin);
    this.deathStormGroup.lookAt(origin.clone().add(dir));
    this.deathStormGroup.visible = true;
    this.deathStormLife = 1.45;
  }

  public update(
    dt: number,
    onCrescentHit: (pos: THREE.Vector3, radius: number, damage: number, hitIds: Set<string>) => void,
    onBatImpact: (pos: THREE.Vector3) => void,
  ): void {
    // 1. Sky Portal
    if (this.portalLife > 0) {
      this.portalLife -= dt;
      this.skyPortal.rotation.y += dt * 2.2;
      if (this.portalLife <= 0) this.skyPortal.visible = false;
    }

    // 2. Falling Bats
    for (let i = 0; i < this.fallingBats.length; i++) {
      const b = this.fallingBats[i];
      if (!b.active) continue;
      b.life -= dt;
      if (!b.impacted) {
        b.pos.y += b.velY * dt;
        b.group.position.copy(b.pos);
        if (b.pos.y <= b.targetY) {
          b.pos.y = b.targetY;
          b.group.position.y = b.targetY;
          b.impacted = true;
          this.spawnFirePillar(b.pos.x, b.targetY, b.pos.z);
          onBatImpact(b.pos);
        }
      }
      if (b.life <= 0) {
        b.active = false;
        b.group.visible = false;
      }
    }

    // 3. Fire Pillars
    for (let i = 0; i < this.firePillars.length; i++) {
      const p = this.firePillars[i];
      if (!p.active) continue;
      p.life -= dt;
      const ratio = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.set(1 + (1 - ratio) * 0.8, 0.5 + ratio * 1.1, 1 + (1 - ratio) * 0.8);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.72;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
      }
    }

    // 4. Crescent Waves
    for (let i = 0; i < this.crescentWaves.length; i++) {
      const c = this.crescentWaves[i];
      if (!c.active) continue;
      c.life -= dt;
      c.pos.addScaledVector(c.vel, dt);
      c.mesh.position.copy(c.pos);
      const scale = 1.3 + (1 - c.life / c.maxLife) * 2.4;
      c.mesh.scale.setScalar(scale);
      onCrescentHit(c.pos, 4.8 * scale * 0.45, c.damage, c.hitIds);
      if (c.life <= 0) {
        c.active = false;
        c.mesh.visible = false;
      }
    }

    // 5. Sahur Banner
    if (this.sahurBannerLife > 0) {
      this.sahurBannerLife -= dt;
      this.sahurBanner.position.y += dt * 4.2;
      const s = 1 + Math.sin((1.6 - this.sahurBannerLife) * 14) * 0.08;
      this.sahurBanner.scale.set(18 * s, 5.4 * s, 1);
      (this.sahurBanner.material as THREE.SpriteMaterial).opacity = Math.min(1, this.sahurBannerLife * 1.4);
      if (this.sahurBannerLife <= 0) this.sahurBanner.visible = false;
    }

    // 6. Saitama Side-Hop Clones & Shock Wall
    for (let i = 0; i < this.sideHopClones.length; i++) {
      const c = this.sideHopClones[i];
      if (!c.active) continue;
      c.life -= dt;
      const p = 1 - Math.max(0, c.life / c.maxLife);
      c.group.position.lerpVectors(c.startPos, c.endPos, Math.min(1, p * 1.4));
      c.group.position.y += Math.abs(Math.sin(p * Math.PI * 3)) * 1.2;
      if (c.life <= 0) {
        c.active = false;
        c.group.visible = false;
      }
    }
    if (this.sideHopWallLife > 0) {
      this.sideHopWallLife -= dt;
      this.sideHopWall.scale.set(1 + (0.85 - this.sideHopWallLife) * 0.6, 1, 1);
      (this.sideHopWall.material as THREE.MeshBasicMaterial).opacity = Math.max(0, this.sideHopWallLife * 0.65);
      if (this.sideHopWallLife <= 0) this.sideHopWall.visible = false;
    }

    // 7. Table Flip Boulders
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      if (!b.active) continue;
      b.life -= dt;
      b.vel.y -= 38 * dt;
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.position.copy(b.pos);
      b.mesh.rotation.x += b.rotVel.x * dt;
      b.mesh.rotation.y += b.rotVel.y * dt;
      if (b.life <= 0 || b.pos.y < -5) {
        b.active = false;
        b.mesh.visible = false;
      }
    }

    // 8. Serious Punch 2000m Beam
    if (this.seriousBeamLife > 0) {
      this.seriousBeamLife -= dt;
      const ratio = Math.max(0, this.seriousBeamLife / this.seriousBeamMaxLife);
      (this.seriousCoreMesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.95;
      (this.seriousOuterMesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.52;
      for (let i = 0; i < this.seriousTunnelRings.length; i++) {
        const r = this.seriousTunnelRings[i];
        r.rotation.z += dt * (i % 2 === 0 ? 5 : -5);
        (r.material as THREE.MeshBasicMaterial).opacity = ratio * 0.78;
      }
      if (this.seriousBeamLife <= 0) this.seriousBeamGroup.visible = false;
    }

    // 9. Omni-Directional Clones
    for (let i = 0; i < this.omniClones.length; i++) {
      const c = this.omniClones[i];
      if (!c.active) continue;
      c.life -= dt;
      const p = Math.min(1, (1 - c.life / c.maxLife) * 1.45);
      c.group.position.lerpVectors(c.startPos, c.endPos, p);
      (c.beam.material as THREE.MeshBasicMaterial).opacity = Math.max(0, c.life / c.maxLife) * 0.9;
      if (c.life <= 0) {
        c.active = false;
        c.group.visible = false;
        c.beam.visible = false;
      }
    }

    // 10. Death Punch Storm
    if (this.deathStormLife > 0) {
      this.deathStormLife -= dt;
      const p = 1 - Math.max(0, this.deathStormLife / 1.45);
      const coreScale = 2 + p * 68;
      this.deathShockCore.scale.setScalar(coreScale);
      (this.deathShockCore.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      this.deathShockCone.scale.set(1 + p * 3.5, 1 + p * 3.5, 1 + p * 4.0);
      (this.deathShockCone.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.68;
      if (this.deathStormLife <= 0) this.deathStormGroup.visible = false;
    }
  }

  public reset(): void {
    this.skyPortal.visible = false;
    this.portalLife = 0;
    this.sahurBanner.visible = false;
    this.sahurBannerLife = 0;
    this.tableSlab.visible = false;
    this.sideHopWall.visible = false;
    this.sideHopWallLife = 0;
    this.seriousBeamGroup.visible = false;
    this.seriousBeamLife = 0;
    this.deathStormGroup.visible = false;
    this.deathStormLife = 0;
    this.fallingBats.forEach((b) => {
      b.active = false;
      b.group.visible = false;
    });
    this.firePillars.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
    this.crescentWaves.forEach((c) => {
      c.active = false;
      c.mesh.visible = false;
    });
    this.sideHopClones.forEach((c) => {
      c.active = false;
      c.group.visible = false;
      c.beam.visible = false;
    });
    this.omniClones.forEach((c) => {
      c.active = false;
      c.group.visible = false;
      c.beam.visible = false;
    });
    this.boulders.forEach((b) => {
      b.active = false;
      b.mesh.visible = false;
    });
  }
}
