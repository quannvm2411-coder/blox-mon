import * as THREE from 'three';

interface PooledGlitchPanel {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  vel: THREE.Vector3;
  age: number;
  life: number;
  spin: number;
}

interface PooledErrorChain {
  group: THREE.Group;
  beam: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
}

interface PooledErrorLaser {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
}

/**
 * Pooled VFX module for Gear 404 (Error System Hacker):
 * - Colossal Nuclear Mushroom Cloud Explosion ([G] Cutscene 5.5–7.5s)
 * - 24 Pooled "ERROR 404" Glitch Panels & Binary Matrix Rain Cubes
 * - 16 Pooled Stretching Rubber Error Chains ([C] Dây Xích Cao Su Error)
 * - 12 Pooled Upward Error Lasers ([X] Error Matrix Carpet)
 * - Cosmic Starfield & Data-Stream Void Dome ([V] Source Code Hacking 3s Cutscene)
 */
export class Gear404VfxPool {
  private readonly root = new THREE.Group();
  private readonly panels: PooledGlitchPanel[] = [];
  private readonly chains: PooledErrorChain[] = [];
  private readonly lasers: PooledErrorLaser[] = [];

  // Nuclear Mushroom Cloud
  private readonly mushroomGroup = new THREE.Group();
  private readonly mushroomStem: THREE.Mesh;
  private readonly mushroomCap: THREE.Mesh;
  private readonly mushroomRimRing: THREE.Mesh;
  private readonly mushroomShockwave: THREE.Mesh;
  private mushroomActive = false;
  private mushroomAge = 0;
  private mushroomLife = 2.6;

  // Cosmic Starfield & Data-Stream Void Dome ([V] Cutscene)
  private readonly cosmicDomeGroup = new THREE.Group();
  private readonly cosmicShellMat: THREE.MeshBasicMaterial;
  private readonly cosmicRingA: THREE.Mesh;
  private readonly cosmicRingB: THREE.Mesh;
  private readonly cosmicStreams: THREE.Mesh[] = [];

  private readonly _up = new THREE.Vector3(0, 1, 0);
  private readonly _dir = new THREE.Vector3();
  private readonly _quat = new THREE.Quaternion();

  constructor(scene: THREE.Scene, binaryTex: THREE.CanvasTexture) {
    scene.add(this.root);

    // 1. Pooled ERROR 404 Glitch Panels & Matrix Cubes (24)
    const panelGeo = new THREE.PlaneGeometry(2.2, 1.3);
    const cubeGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    for (let i = 0; i < 24; i++) {
      const isCube = i % 3 === 0;
      const mat = new THREE.MeshBasicMaterial({
        map: binaryTex,
        color: i % 4 === 0 ? 0xff003c : 0x00f0ff,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(isCube ? cubeGeo : panelGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.panels.push({
        mesh,
        mat,
        active: false,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.9,
        spin: (i % 2 === 0 ? 1 : -1) * 2.5,
      });
    }

    // 2. Pooled Stretching Rubber Error Chains (16)
    const beamGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 8);
    const cageGeo = new THREE.TorusGeometry(1.4, 0.14, 8, 24);
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x00f0ff : 0xff003c,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(beamGeo, mat);
      const ringA = new THREE.Mesh(cageGeo, mat);
      const ringB = new THREE.Mesh(cageGeo, mat);
      ringA.rotation.x = Math.PI / 2;
      ringB.rotation.z = Math.PI / 3;
      g.add(beam, ringA, ringB);
      g.visible = false;
      this.root.add(g);
      this.chains.push({
        group: g,
        beam,
        ringA,
        ringB,
        mat,
        active: false,
        age: 0,
        life: 4.0,
      });
    }

    // 3. Pooled Upward Error Lasers (12)
    const laserGeo = new THREE.CylinderGeometry(0.55, 0.95, 76, 10, 1, true);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xff003c : 0x00f0ff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(laserGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.lasers.push({ mesh, mat, active: false, age: 0, life: 0.55 });
    }

    // 4. Colossal Black-Cyan-Red Nuclear Mushroom Cloud (Cutscene 5.5-7.5s)
    const stemMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const darkStemMat = new THREE.MeshBasicMaterial({
      color: 0x05050a,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const capMat = new THREE.MeshBasicMaterial({
      color: 0xff003c,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const darkCapMat = new THREE.MeshBasicMaterial({
      color: 0x09040c,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.mushroomStem = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 13.5, 92, 20, 1, true), stemMat);
    this.mushroomStem.position.y = 46;
    const outerDarkStem = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 16.5, 88, 18, 1, true), darkStemMat);
    outerDarkStem.position.y = 44;

    this.mushroomCap = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 16), capMat);
    this.mushroomCap.scale.set(1.65, 0.78, 1.65);
    this.mushroomCap.position.y = 92;
    const outerDarkCap = new THREE.Mesh(new THREE.SphereGeometry(40, 22, 14), darkCapMat);
    outerDarkCap.scale.set(1.75, 0.7, 1.75);
    outerDarkCap.position.y = 94;

    this.mushroomRimRing = new THREE.Mesh(new THREE.TorusGeometry(42, 4.4, 10, 36), rimMat);
    this.mushroomRimRing.rotation.x = Math.PI / 2;
    this.mushroomRimRing.position.y = 82;

    const midCloudCollar = new THREE.Mesh(new THREE.TorusGeometry(24, 3.8, 10, 28), stemMat);
    midCloudCollar.rotation.x = Math.PI / 2;
    midCloudCollar.position.y = 56;

    this.mushroomShockwave = new THREE.Mesh(new THREE.RingGeometry(6, 22, 42), rimMat);
    this.mushroomShockwave.rotation.x = -Math.PI / 2;
    this.mushroomShockwave.position.y = 0.8;
    this.mushroomGroup.add(
      outerDarkStem,
      this.mushroomStem,
      outerDarkCap,
      this.mushroomCap,
      midCloudCollar,
      this.mushroomRimRing,
      this.mushroomShockwave,
    );
    this.mushroomGroup.visible = false;
    this.root.add(this.mushroomGroup);

    // 5. Cosmic Starfield & Data-Stream Void Dome ([V] Cutscene)
    this.cosmicShellMat = new THREE.MeshBasicMaterial({
      map: binaryTex,
      color: 0x050814,
      transparent: true,
      opacity: 0.88,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const cosmicShell = new THREE.Mesh(new THREE.SphereGeometry(56, 28, 20), this.cosmicShellMat);
    this.cosmicRingA = new THREE.Mesh(
      new THREE.TorusGeometry(26, 0.55, 8, 42),
      new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.cosmicRingA.rotation.x = Math.PI / 2;
    this.cosmicRingB = new THREE.Mesh(
      new THREE.TorusGeometry(34, 0.45, 8, 42),
      new THREE.MeshBasicMaterial({
        color: 0xff003c,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.cosmicRingB.rotation.set(0.65, 0.4, 0.25);
    this.cosmicDomeGroup.add(cosmicShell, this.cosmicRingA, this.cosmicRingB);

    const streamGeo = new THREE.CylinderGeometry(0.16, 0.16, 42, 6);
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 14 + (i % 3) * 11;
      const stream = new THREE.Mesh(
        streamGeo,
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xff003c : 0x00f0ff,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      stream.position.set(Math.cos(ang) * dist, 12 + (i % 4) * 5, Math.sin(ang) * dist);
      this.cosmicDomeGroup.add(stream);
      this.cosmicStreams.push(stream);
    }
    this.cosmicDomeGroup.visible = false;
    this.root.add(this.cosmicDomeGroup);
  }

  public spawnGlitchPanel(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    scale = 1.0,
    life = 0.85,
    redTint = false,
  ): void {
    const slot = this.panels.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.vel.copy(vel);
    slot.mesh.position.copy(pos);
    slot.mesh.scale.setScalar(scale);
    slot.mesh.rotation.set(Math.random() * 0.6, Math.random() * Math.PI * 2, Math.random() * 0.4);
    slot.mat.color.setHex(redTint ? 0xff003c : 0x00f0ff);
    slot.mat.opacity = 0.92;
    slot.mesh.visible = true;
  }

  public spawnErrorChain(
    origin: THREE.Vector3,
    targetPos: THREE.Vector3,
    life = 4.0,
  ): void {
    const slot = this.chains.find((c) => !c.active) ?? this.chains[0];
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    this._dir.subVectors(targetPos, origin);
    const len = Math.max(0.5, this._dir.length());
    this._dir.normalize();
    this._quat.setFromUnitVectors(this._up, this._dir);

    slot.beam.position.copy(origin).addScaledVector(this._dir, len * 0.5);
    slot.beam.quaternion.copy(this._quat);
    slot.beam.scale.set(1.2, len, 1.2);

    slot.ringA.position.copy(targetPos);
    slot.ringB.position.copy(targetPos);
    slot.mat.opacity = 0.94;
    slot.group.visible = true;
  }

  public spawnErrorLaser(x: number, y: number, z: number, life = 0.55): void {
    const slot = this.lasers.find((l) => !l.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.mesh.position.set(x, y + 36, z);
    slot.mesh.scale.set(1, 1, 1);
    slot.mat.opacity = 0.88;
    slot.mesh.visible = true;
  }

  public triggerNuclearExplosion(center: THREE.Vector3): void {
    this.mushroomActive = true;
    this.mushroomAge = 0;
    this.mushroomGroup.position.copy(center);
    this.mushroomGroup.scale.setScalar(0.25);
    this.mushroomGroup.visible = true;
  }

  public setCosmicVoidDome(visible: boolean, center?: THREE.Vector3, t = 0): void {
    this.cosmicDomeGroup.visible = visible;
    if (!visible || !center) return;
    this.cosmicDomeGroup.position.copy(center);
    this.cosmicRingA.rotation.z = t * 2.4;
    this.cosmicRingB.rotation.z = -t * 3.1;
    this.cosmicRingB.rotation.x = 0.65 + Math.sin(t * 2) * 0.25;
    for (let i = 0; i < this.cosmicStreams.length; i++) {
      this.cosmicStreams[i].position.y = ((t * 26 + i * 3.5) % 44) - 8;
    }
  }

  public update(dt: number): void {
    for (const p of this.panels) {
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.y += p.spin * dt;
        p.mat.opacity = 0.92 * (1 - t);
      }
    }

    for (const c of this.chains) {
      if (!c.active) continue;
      c.age += dt;
      const t = c.age / c.life;
      if (t >= 1) {
        c.active = false;
        c.group.visible = false;
      } else {
        c.ringA.rotation.z += dt * 4.5;
        c.ringB.rotation.y -= dt * 5.2;
        c.mat.opacity = t > 0.8 ? ((1 - t) / 0.2) * 0.94 : 0.94;
      }
    }

    for (const l of this.lasers) {
      if (!l.active) continue;
      l.age += dt;
      const t = l.age / l.life;
      if (t >= 1) {
        l.active = false;
        l.mesh.visible = false;
      } else {
        const w = 1 + t * 0.85;
        l.mesh.scale.set(w, 1, w);
        l.mat.opacity = 0.88 * (1 - t);
      }
    }

    if (this.mushroomActive) {
      this.mushroomAge += dt;
      const t = this.mushroomAge / this.mushroomLife;
      if (t >= 1) {
        this.mushroomActive = false;
        this.mushroomGroup.visible = false;
      } else {
        const s = 0.25 + Math.min(1, t * 2.5) * 1.7;
        this.mushroomGroup.scale.setScalar(s);
        this.mushroomShockwave.scale.setScalar(1 + t * 18.0);
        this.mushroomRimRing.rotation.z += dt * 4.2;
        const fade = t > 0.65 ? Math.max(0, (1 - t) / 0.35) : 1;
        (this.mushroomStem.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
        (this.mushroomCap.material as THREE.MeshBasicMaterial).opacity = 0.86 * fade;
        (this.mushroomRimRing.material as THREE.MeshBasicMaterial).opacity = 0.94 * fade;
      }
    }
  }

  public clearActive(): void {
    this.mushroomActive = false;
    this.mushroomGroup.visible = false;
    this.cosmicDomeGroup.visible = false;
    for (const p of this.panels) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const c of this.chains) {
      c.active = false;
      c.group.visible = false;
    }
    for (const l of this.lasers) {
      l.active = false;
      l.mesh.visible = false;
    }
  }

  public dispose(): void {
    this.clearActive();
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
