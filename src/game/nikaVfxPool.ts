import * as THREE from 'three';

export type NikaBoltPalette = 'black_purple' | 'red_black' | 'yellow' | 'white_cyan' | 'error_cyan_red';
export type NikaCraterStyle = 'nika' | 'lava';

interface PooledBolt {
  group: THREE.Group;
  innerSegments: THREE.Mesh[];
  outerSegments: THREE.Mesh[];
  innerMat: THREE.MeshBasicMaterial;
  outerMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
}

interface PooledSmoke {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  active: boolean;
  vel: THREE.Vector3;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
}

interface PooledFist {
  group: THREE.Group;
  fistMesh: THREE.Mesh;
  trailMesh: THREE.Mesh;
  airRingMesh: THREE.Mesh;
  fistMat: THREE.MeshStandardMaterial;
  trailMat: THREE.MeshBasicMaterial;
  airRingMat: THREE.MeshBasicMaterial;
  active: boolean;
  vel: THREE.Vector3;
  age: number;
  life: number;
}

interface PooledAirRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  vel: THREE.Vector3;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface PooledPressureCone {
  group: THREE.Group;
  outerMat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  active: boolean;
  vel: THREE.Vector3;
  age: number;
  life: number;
  baseScale: number;
}

interface PooledDebris {
  mesh: THREE.Mesh;
  active: boolean;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  life: number;
}

interface PooledCrater {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
}

interface PooledStar {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  vel: THREE.Vector3;
  age: number;
  life: number;
  spin: number;
}

interface PooledAfterimage {
  group: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
}

export class NikaVfxPool {
  private root: THREE.Group;
  private bolts: PooledBolt[] = [];
  private smokes: PooledSmoke[] = [];
  private fists: PooledFist[] = [];
  private airRings: PooledAirRing[] = [];
  private pressureCones: PooledPressureCone[] = [];
  private debris: PooledDebris[] = [];
  private craters: PooledCrater[] = [];
  private stars: PooledStar[] = [];
  private afterimages: PooledAfterimage[] = [];

  private seismicCrackTex: THREE.CanvasTexture;
  private lavaCrackTex: THREE.CanvasTexture;

  private redHawkWingGroup: THREE.Group;
  private redHawkCoreMat: THREE.MeshBasicMaterial;
  private redHawkMidMat: THREE.MeshBasicMaterial;
  private redHawkOuterMat: THREE.MeshBasicMaterial;
  private redHawkAge = 0;
  private redHawkActive = false;

  private readonly _up = new THREE.Vector3(0, 1, 0);
  private readonly _fwd = new THREE.Vector3(0, 0, 1);
  private readonly _tmpA = new THREE.Vector3();
  private readonly _tmpB = new THREE.Vector3();
  private readonly _tmpDir = new THREE.Vector3();
  private readonly _tmpQuat = new THREE.Quaternion();

  constructor(
    scene: THREE.Scene,
    seismicCrackTex: THREE.CanvasTexture,
    lavaCrackTex: THREE.CanvasTexture,
  ) {
    this.root = new THREE.Group();
    this.seismicCrackTex = seismicCrackTex;
    this.lavaCrackTex = lavaCrackTex;
    scene.add(this.root);

    // 1. Two-Layer Jagged 3D Haki Lightning Pool (48 bolts x 6 segs: razor dark/bright core + Additive glow halo)
    const innerUnitGeo = new THREE.CylinderGeometry(0.085, 0.065, 1, 5);
    const outerUnitGeo = new THREE.CylinderGeometry(0.19, 0.145, 1, 5);
    for (let i = 0; i < 48; i++) {
      const g = new THREE.Group();
      g.visible = false;
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0x050208,
        transparent: true,
        opacity: 0.98,
      });
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xff1a2b,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerSegments: THREE.Mesh[] = [];
      const outerSegments: THREE.Mesh[] = [];
      for (let s = 0; s < 6; s++) {
        const innerSeg = new THREE.Mesh(innerUnitGeo, innerMat);
        const outerSeg = new THREE.Mesh(outerUnitGeo, outerMat);
        g.add(outerSeg, innerSeg);
        innerSegments.push(innerSeg);
        outerSegments.push(outerSeg);
      }
      this.root.add(g);
      this.bolts.push({
        group: g,
        innerSegments,
        outerSegments,
        innerMat,
        outerMat,
        active: false,
        age: 0,
        life: 0.2,
      });
    }

    // 2. Pooled Steam / Smoke / Aura Cloud Pool (56 puffs)
    const smokeGeo = new THREE.IcosahedronGeometry(0.42, 1);
    for (let i = 0; i < 56; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe2e8f0,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.85,
        roughness: 0.55,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.smokes.push({
        mesh,
        mat,
        active: false,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.6,
        startScale: 0.5,
        endScale: 1.5,
      });
    }

    // 3. Pooled Gatling 3D Fists + Motion Streak + Air Ring (56 pooled fists)
    const fistGeo = new THREE.IcosahedronGeometry(0.38, 1);
    const trailGeo = new THREE.ConeGeometry(0.24, 2.7, 7, 1, true);
    const wristRingGeo = new THREE.TorusGeometry(0.46, 0.045, 6, 16);
    for (let i = 0; i < 56; i++) {
      const g = new THREE.Group();
      g.visible = false;
      const fistMat = new THREE.MeshStandardMaterial({
        color: 0xf6c89f,
        emissive: 0x000000,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.45,
        transparent: true,
        opacity: 0.96,
      });
      const trailMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const airRingMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const fistMesh = new THREE.Mesh(fistGeo, fistMat);
      const trailMesh = new THREE.Mesh(trailGeo, trailMat);
      trailMesh.rotation.x = -Math.PI / 2;
      trailMesh.position.z = -1.4;
      const airRingMesh = new THREE.Mesh(wristRingGeo, airRingMat);
      airRingMesh.position.z = -0.35;
      g.add(fistMesh, trailMesh, airRingMesh);
      this.root.add(g);
      this.fists.push({
        group: g,
        fistMesh,
        trailMesh,
        airRingMesh,
        fistMat,
        trailMat,
        airRingMat,
        active: false,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.3,
      });
    }

    // 3B. Pooled Directional Air Sonic Boom / Compression Rings (44 pooled rings)
    const airRingGeo = new THREE.TorusGeometry(1.0, 0.085, 6, 22);
    for (let i = 0; i < 44; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(airRingGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.airRings.push({
        mesh,
        mat,
        active: false,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.32,
        startScale: 0.5,
        endScale: 2.2,
        baseOpacity: 0.88,
      });
    }

    // 3C. Pooled Mach Pressure Cones for Jet Bazooka / Kong Gun (8 cones)
    const coneOuterGeo = new THREE.ConeGeometry(2.6, 8.2, 14, 1, true);
    const coneInnerGeo = new THREE.ConeGeometry(1.4, 7.6, 12, 1, true);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const outerCone = new THREE.Mesh(coneOuterGeo, outerMat);
      outerCone.rotation.x = -Math.PI / 2;
      outerCone.position.z = 3.8;
      const innerCone = new THREE.Mesh(coneInnerGeo, innerMat);
      innerCone.rotation.x = -Math.PI / 2;
      innerCone.position.z = 3.5;
      g.add(outerCone, innerCone);
      g.visible = false;
      this.root.add(g);
      this.pressureCones.push({
        group: g,
        outerMat,
        innerMat,
        active: false,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.42,
        baseScale: 1,
      });
    }

    // 4. Pooled 3D Rock Debris Chunks (42) + Seismic Ground Cracks (8)
    const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3f495a, roughness: 0.86 });
    for (let i = 0; i < 42; i++) {
      const mesh = new THREE.Mesh(rockGeo, rockMat);
      mesh.visible = false;
      this.root.add(mesh);
      this.debris.push({
        mesh,
        active: false,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        age: 0,
        life: 1.1,
      });
    }

    const craterGeo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: seismicCrackTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const mesh = new THREE.Mesh(craterGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.root.add(mesh);
      this.craters.push({ mesh, mat, active: false, age: 0, life: 3.5, baseScale: 16 });
    }

    // 5. Toon Force Stars Pool (24)
    const starGeo = new THREE.OctahedronGeometry(0.32, 0);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(starGeo, mat);
      mesh.scale.set(1.2, 1.2, 0.35);
      mesh.visible = false;
      this.root.add(mesh);
      this.stars.push({
        mesh,
        mat,
        active: false,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.7,
        spin: 6,
      });
    }

    // 6. Gear 2 Pink / Gear 5 White Afterimage Clones Pool (18)
    const bodyGeo = new THREE.CapsuleGeometry(0.42, 1.05, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.36, 8, 8);
    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const torso = new THREE.Mesh(bodyGeo, mat);
      torso.position.y = 1.35;
      const head = new THREE.Mesh(headGeo, mat);
      head.position.y = 2.42;
      g.add(torso, head);
      g.visible = false;
      this.root.add(g);
      this.afterimages.push({ group: g, mat, active: false, age: 0, life: 0.32 });
    }

    // 7. Red Hawk 3-Layer Fire-Hawk Wings Sculpture Burst (White Core + Yellow Body + Blazing Red-Orange Wings)
    this.redHawkWingGroup = new THREE.Group();
    this.redHawkWingGroup.visible = false;
    this.redHawkCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.redHawkMidMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.redHawkOuterMat = new THREE.MeshBasicMaterial({
      color: 0xff3b00,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Core beak & jet spear piercing through enemy's back
    const hawkCoreSpear = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9.8, 10, 1, true), this.redHawkCoreMat);
    hawkCoreSpear.rotation.x = Math.PI / 2;
    hawkCoreSpear.position.z = 4.6;

    const hawkMidCone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 10.6, 12, 1, true), this.redHawkMidMat);
    hawkMidCone.rotation.x = Math.PI / 2;
    hawkMidCone.position.z = 4.9;

    const hawkOuterCone = new THREE.Mesh(new THREE.ConeGeometry(3.3, 11.4, 12, 1, true), this.redHawkOuterMat);
    hawkOuterCone.rotation.x = Math.PI / 2;
    hawkOuterCone.position.z = 5.2;

    // Swept Hawk Wings (outer crimson + inner gold feather layers)
    const buildWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      const outerFeather = new THREE.Mesh(new THREE.ConeGeometry(1.9, 8.6, 5), this.redHawkOuterMat);
      outerFeather.scale.set(0.32, 1, 1.35);
      outerFeather.rotation.set(0.32, side * 0.35, -side * 1.12);
      outerFeather.position.set(side * 4.2, 1.8, 3.2);

      const midFeather = new THREE.Mesh(new THREE.ConeGeometry(1.3, 6.8, 5), this.redHawkMidMat);
      midFeather.scale.set(0.3, 1, 1.2);
      midFeather.rotation.set(0.28, side * 0.32, -side * 1.18);
      midFeather.position.set(side * 3.4, 1.4, 3.0);

      const secondaryTip = new THREE.Mesh(new THREE.ConeGeometry(1.2, 5.4, 5), this.redHawkOuterMat);
      secondaryTip.scale.set(0.28, 1, 1.1);
      secondaryTip.rotation.set(0.18, side * 0.25, -side * 1.45);
      secondaryTip.position.set(side * 4.8, 0.3, 2.2);

      wg.add(outerFeather, midFeather, secondaryTip);
      return wg;
    };

    const hawkCrest = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.8, 5), this.redHawkMidMat);
    hawkCrest.rotation.x = -0.7;
    hawkCrest.position.set(0, 2.5, 4.2);

    this.redHawkWingGroup.add(
      hawkCoreSpear,
      hawkMidCone,
      hawkOuterCone,
      buildWing(-1),
      buildWing(1),
      hawkCrest,
    );
    this.root.add(this.redHawkWingGroup);
  }

  public spawnLightningBolt(
    start: THREE.Vector3,
    end: THREE.Vector3,
    palette: NikaBoltPalette = 'black_purple',
    thickness = 1.0,
    life = 0.22,
  ): void {
    const slot = this.bolts.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.group.visible = true;

    if (palette === 'red_black') {
      // Conqueror's Haki: pure pitch-black razor core + crimson-red glow halo
      slot.innerMat.color.setHex(0x050508);
      slot.outerMat.color.setHex(0xff003c);
    } else if (palette === 'black_purple') {
      slot.innerMat.color.setHex(0x050508);
      slot.outerMat.color.setHex(0x9d00ff);
    } else if (palette === 'error_cyan_red') {
      slot.innerMat.color.setHex(0x050508);
      slot.outerMat.color.setHex(Math.random() < 0.35 ? 0xff003c : 0x00f0ff);
    } else if (palette === 'yellow') {
      slot.innerMat.color.setHex(0xffffff);
      slot.outerMat.color.setHex(0xfacc15);
    } else {
      slot.innerMat.color.setHex(0xffffff);
      slot.outerMat.color.setHex(0x7dd3fc);
    }
    slot.innerMat.opacity = 0.98;
    slot.outerMat.opacity = 0.9;

    const segCount = slot.innerSegments.length;
    this._tmpA.copy(start);
    const span = start.distanceTo(end);
    const jitterAmp = Math.max(0.32, span * 0.16);

    for (let i = 0; i < segCount; i++) {
      const t = (i + 1) / segCount;
      if (i === segCount - 1) {
        this._tmpB.copy(end);
      } else {
        this._tmpB.lerpVectors(start, end, t);
        this._tmpB.x += (Math.random() - 0.5) * jitterAmp;
        this._tmpB.y += (Math.random() - 0.5) * jitterAmp;
        this._tmpB.z += (Math.random() - 0.5) * jitterAmp;
      }

      this._tmpDir.subVectors(this._tmpB, this._tmpA);
      const len = Math.max(0.05, this._tmpDir.length());
      this._tmpDir.normalize();
      this._tmpQuat.setFromUnitVectors(this._up, this._tmpDir);

      const innerSeg = slot.innerSegments[i];
      innerSeg.position.copy(this._tmpA).addScaledVector(this._tmpDir, len * 0.5);
      innerSeg.quaternion.copy(this._tmpQuat);
      innerSeg.scale.set(thickness, len * 1.06, thickness);

      const outerSeg = slot.outerSegments[i];
      outerSeg.position.copy(innerSeg.position);
      outerSeg.quaternion.copy(this._tmpQuat);
      outerSeg.scale.set(thickness * 1.15, len * 1.08, thickness * 1.15);

      this._tmpA.copy(this._tmpB);
    }
  }

  /**
   * 120% Conqueror's Haki: long 80m–120m jagged sky-rending bolts + ground shock rings.
   */
  public spawnSkyRendingLightning(
    origin: THREE.Vector3,
    count = 6,
    palette: NikaBoltPalette = 'red_black',
    reach = 95,
  ): void {
    const s = new THREE.Vector3();
    const e = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const dist = reach * (0.72 + Math.random() * 0.48);
      const yLift = -2 + Math.random() * 68;
      s.set(origin.x + Math.cos(ang) * 0.8, origin.y + 1.5, origin.z + Math.sin(ang) * 0.8);
      e.set(
        origin.x + Math.cos(ang) * dist,
        Math.max(1.2, origin.y + yLift),
        origin.z + Math.sin(ang) * dist,
      );
      this.spawnLightningBolt(s, e, palette, 2.25 + Math.random() * 1.15, 0.36 + Math.random() * 0.16);
    }
  }

  /**
   * No-Touch Haki Invisible Repulsion Barrier Ring expanding cleanly around collision point.
   */
  public spawnNoTouchBarrier(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    colorHex = 0xff003c,
    endScale = 6.2,
  ): void {
    this.spawnAirRing(pos, dir, colorHex, 0.8, endScale, 0.34, 6, true);
    this.spawnAirRing(pos, new THREE.Vector3(0, 1, 0), 0xffffff, 0.6, endScale * 0.85, 0.28, 0, true);
  }

  public spawnAirRing(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    colorHex = 0xffffff,
    startScale = 0.5,
    endScale = 2.4,
    life = 0.3,
    velSpeed = 8,
    additive = true,
  ): void {
    const slot = this.airRings.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.baseOpacity = additive ? 0.88 : 0.72;

    this._tmpDir.copy(dir);
    if (this._tmpDir.lengthSq() < 0.0001) this._tmpDir.set(0, 0, 1);
    this._tmpDir.normalize();

    slot.vel.copy(this._tmpDir).multiplyScalar(velSpeed);
    slot.mesh.position.copy(pos);
    slot.mesh.quaternion.setFromUnitVectors(this._fwd, this._tmpDir);
    slot.mesh.scale.setScalar(startScale);
    slot.mat.color.setHex(colorHex);
    slot.mat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    slot.mat.opacity = slot.baseOpacity;
    slot.mesh.visible = true;
  }

  public spawnPressureCone(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    outerColorHex = 0xfb7185,
    innerColorHex = 0xffffff,
    scale = 1.0,
    life = 0.42,
    speed = 24,
  ): void {
    const slot = this.pressureCones.find((c) => !c.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = scale;

    this._tmpDir.copy(dir);
    if (this._tmpDir.lengthSq() < 0.0001) this._tmpDir.set(0, 0, 1);
    this._tmpDir.normalize();

    slot.vel.copy(this._tmpDir).multiplyScalar(speed);
    slot.group.position.copy(pos);
    slot.group.lookAt(pos.x + this._tmpDir.x * 10, pos.y + this._tmpDir.y * 10, pos.z + this._tmpDir.z * 10);
    slot.group.scale.setScalar(scale * 0.7);
    slot.outerMat.color.setHex(outerColorHex);
    slot.outerMat.opacity = 0.82;
    slot.innerMat.color.setHex(innerColorHex);
    slot.innerMat.opacity = 0.92;
    slot.group.visible = true;
  }

  public spawnSmokePuff(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    colorHex: number,
    startScale = 0.5,
    endScale = 1.6,
    life = 0.55,
    emissiveHex = 0xe2e8f0,
  ): void {
    const slot = this.smokes.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.vel.copy(vel);
    slot.mesh.position.copy(pos);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
    slot.mat.color.setHex(colorHex);
    slot.mat.emissive.setHex(emissiveHex);
    slot.mat.opacity = 0.86;
  }

  public spawnGatlingFist(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    fistColor: number,
    emissiveColor: number,
    trailColor: number,
    scale = 1.0,
    life = 0.28,
    ringColor = 0xffffff,
  ): void {
    const slot = this.fists.find((f) => !f.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.vel.copy(dir).normalize().multiplyScalar(speed);
    slot.group.position.copy(origin);
    slot.group.lookAt(
      origin.x + dir.x * 10,
      origin.y + dir.y * 10,
      origin.z + dir.z * 10,
    );
    slot.group.scale.setScalar(scale);
    slot.group.visible = true;
    slot.fistMat.color.setHex(fistColor);
    slot.fistMat.emissive.setHex(emissiveColor);
    slot.fistMat.opacity = 0.96;
    slot.trailMat.color.setHex(trailColor);
    slot.trailMat.opacity = 0.78;
    slot.airRingMat.color.setHex(ringColor);
    slot.airRingMat.opacity = 0.82;
  }

  public spawnSeismicCrater(
    pos: THREE.Vector3,
    scale = 18,
    life = 3.8,
    debrisCount = 16,
    style: NikaCraterStyle = 'nika',
  ): void {
    const crater = this.craters.find((c) => !c.active) ?? this.craters[0];
    crater.active = true;
    crater.age = 0;
    crater.life = life;
    crater.baseScale = scale;
    crater.mat.map = style === 'lava' ? this.lavaCrackTex : this.seismicCrackTex;
    crater.mat.needsUpdate = true;
    crater.mesh.position.set(pos.x, pos.y + 0.14, pos.z);
    crater.mesh.rotation.z = Math.random() * Math.PI * 2;
    crater.mesh.scale.setScalar(scale * 0.45);
    crater.mesh.visible = true;
    crater.mat.opacity = 0.96;

    let spawned = 0;
    for (const d of this.debris) {
      if (d.active) continue;
      d.active = true;
      d.age = 0;
      d.life = 0.95 + Math.random() * 0.45;
      const ang = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 16;
      d.mesh.position.set(
        pos.x + Math.cos(ang) * (1.2 + Math.random() * 2.5),
        pos.y + 0.6,
        pos.z + Math.sin(ang) * (1.2 + Math.random() * 2.5),
      );
      d.vel.set(Math.cos(ang) * spd, 10 + Math.random() * 14, Math.sin(ang) * spd);
      d.rotVel.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      d.mesh.scale.setScalar(0.65 + Math.random() * 1.15);
      d.mesh.visible = true;
      spawned++;
      if (spawned >= debrisCount) break;
    }
  }

  public spawnToonStars(pos: THREE.Vector3, count = 6, colorHex = 0xfef08a): void {
    let spawned = 0;
    for (const s of this.stars) {
      if (s.active) continue;
      s.active = true;
      s.age = 0;
      s.life = 0.55 + Math.random() * 0.25;
      s.spin = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 6);
      const ang = (spawned / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 4 + Math.random() * 7;
      s.vel.set(Math.cos(ang) * spd, 4 + Math.random() * 5, Math.sin(ang) * spd);
      s.mesh.position.copy(pos);
      s.mat.color.setHex(colorHex);
      s.mat.opacity = 0.96;
      s.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public spawnAfterimage(pos: THREE.Vector3, yaw: number, colorHex: number, scale = 1): void {
    const slot = this.afterimages.find((a) => !a.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = 0.3;
    slot.group.position.copy(pos);
    slot.group.rotation.y = yaw;
    slot.group.scale.setScalar(scale);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.55;
    slot.group.visible = true;
  }

  public spawnRedHawkWings(pos: THREE.Vector3, dir: THREE.Vector3): void {
    this.redHawkActive = true;
    this.redHawkAge = 0;
    this.redHawkWingGroup.position.copy(pos);
    this.redHawkWingGroup.lookAt(pos.x + dir.x * 10, pos.y + dir.y * 10, pos.z + dir.z * 10);
    this.redHawkWingGroup.scale.setScalar(0.55);
    this.redHawkCoreMat.opacity = 0.96;
    this.redHawkMidMat.opacity = 0.9;
    this.redHawkOuterMat.opacity = 0.85;
    this.redHawkWingGroup.visible = true;
  }

  public update(dt: number): void {
    for (const b of this.bolts) {
      if (!b.active) continue;
      b.age += dt;
      const t = b.age / b.life;
      if (t >= 1) {
        b.active = false;
        b.group.visible = false;
      } else {
        const fade = 1 - t * t;
        b.innerMat.opacity = fade * 0.98;
        b.outerMat.opacity = fade * 0.88;
      }
    }

    for (const r of this.airRings) {
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.life;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        r.mesh.position.addScaledVector(r.vel, dt);
        r.mesh.scale.setScalar(THREE.MathUtils.lerp(r.startScale, r.endScale, t));
        r.mat.opacity = (1 - t) * r.baseOpacity;
      }
    }

    for (const c of this.pressureCones) {
      if (!c.active) continue;
      c.age += dt;
      const t = c.age / c.life;
      if (t >= 1) {
        c.active = false;
        c.group.visible = false;
      } else {
        c.group.position.addScaledVector(c.vel, dt);
        c.group.scale.setScalar(c.baseScale * (0.7 + t * 1.15));
        c.outerMat.opacity = (1 - t) * 0.82;
        c.innerMat.opacity = (1 - t) * 0.92;
      }
    }

    for (const s of this.smokes) {
      if (!s.active) continue;
      s.age += dt;
      const t = s.age / s.life;
      if (t >= 1) {
        s.active = false;
        s.mesh.visible = false;
      } else {
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.scale.setScalar(THREE.MathUtils.lerp(s.startScale, s.endScale, t));
        s.mat.opacity = (1 - t) * 0.84;
      }
    }

    for (const f of this.fists) {
      if (!f.active) continue;
      f.age += dt;
      const t = f.age / f.life;
      if (t >= 1) {
        f.active = false;
        f.group.visible = false;
      } else {
        f.group.position.addScaledVector(f.vel, dt);
        f.fistMat.opacity = 1 - t * 0.7;
        f.trailMat.opacity = (1 - t) * 0.78;
        f.airRingMat.opacity = (1 - t) * 0.82;
      }
    }

    for (const d of this.debris) {
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.life) {
        d.active = false;
        d.mesh.visible = false;
      } else {
        d.vel.y -= 32 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += d.rotVel.x * dt;
        d.mesh.rotation.y += d.rotVel.y * dt;
      }
    }

    for (const c of this.craters) {
      if (!c.active) continue;
      c.age += dt;
      const t = c.age / c.life;
      if (t >= 1) {
        c.active = false;
        c.mesh.visible = false;
      } else {
        const pop = Math.min(1, t * 8);
        c.mesh.scale.setScalar(c.baseScale * (0.45 + 0.55 * pop));
        c.mat.opacity = t > 0.55 ? (1 - (t - 0.55) / 0.45) * 0.96 : 0.96;
      }
    }

    for (const st of this.stars) {
      if (!st.active) continue;
      st.age += dt;
      const t = st.age / st.life;
      if (t >= 1) {
        st.active = false;
        st.mesh.visible = false;
      } else {
        st.vel.y -= 12 * dt;
        st.mesh.position.addScaledVector(st.vel, dt);
        st.mesh.rotation.z += st.spin * dt;
        st.mat.opacity = 1 - t;
      }
    }

    for (const a of this.afterimages) {
      if (!a.active) continue;
      a.age += dt;
      const t = a.age / a.life;
      if (t >= 1) {
        a.active = false;
        a.group.visible = false;
      } else {
        a.mat.opacity = (1 - t) * 0.55;
      }
    }

    if (this.redHawkActive) {
      this.redHawkAge += dt;
      const t = this.redHawkAge / 0.68;
      if (t >= 1) {
        this.redHawkActive = false;
        this.redHawkWingGroup.visible = false;
      } else {
        this.redHawkWingGroup.scale.setScalar(0.55 + t * 1.65);
        this.redHawkCoreMat.opacity = (1 - t) * 0.96;
        this.redHawkMidMat.opacity = (1 - t) * 0.9;
        this.redHawkOuterMat.opacity = (1 - t) * 0.85;
      }
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
  }
}
