import * as THREE from 'three';

interface RainFist {
  group: THREE.Group;
  active: boolean;
  velY: number;
  targetX: number;
  targetZ: number;
  groundY: number;
  radius: number;
  impacted: boolean;
  fadeTimer: number;
}

interface PinballBeam {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
}

/**
 * Pooled VFX module dedicated to Secret Form Gear 6:
 * - 150m White-Purple-Gold Awakening Distortion Sphere ([G] Cutscene Phase 3)
 * - Swirling Black-Purple-Gold Sky Portal ([V] Hito Hito Storm)
 * - 28 Pooled Colossal Bajrang Rain Fists ([V] Hito Hito Storm)
 * - 16 Pooled Supersonic Light-Web Streaks ([C] Dawn Pinball)
 * Zero PointLights, zero per-frame allocations.
 */
export class Gear6VfxPool {
  private root = new THREE.Group();

  // 150m Cutscene Sphere
  private sphereGroup = new THREE.Group();
  private sphereOuter: THREE.Mesh;
  private sphereInner: THREE.Mesh;
  private sphereGoldRing: THREE.Mesh;
  private sphereOuterMat: THREE.MeshBasicMaterial;
  private sphereInnerMat: THREE.MeshBasicMaterial;
  private sphereRingMat: THREE.MeshBasicMaterial;

  // Sky Storm Portal
  private portalGroup = new THREE.Group();
  private portalCoreDisc: THREE.Mesh;
  private portalPurpleRing: THREE.Mesh;
  private portalGoldRing: THREE.Mesh;
  private portalDarkMat: THREE.MeshBasicMaterial;
  private portalPurpleMat: THREE.MeshBasicMaterial;
  private portalGoldMat: THREE.MeshBasicMaterial;

  // Pooled Bajrang Rain Fists (24)
  private rainFists: RainFist[] = [];
  // Pooled Light-Web Streaks (16)
  private pinballBeams: PinballBeam[] = [];

  private readonly _up = new THREE.Vector3(0, 1, 0);
  private readonly _dir = new THREE.Vector3();
  private readonly _quat = new THREE.Quaternion();

  constructor(scene: THREE.Scene) {
    scene.add(this.root);

    // 1. 150m Awakening Sphere (Unit radius = 1, scaled up to 75m radius = 150m diameter)
    this.sphereOuterMat = new THREE.MeshBasicMaterial({
      color: 0xd6bcfa,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.sphereInnerMat = new THREE.MeshBasicMaterial({
      color: 0xf8faff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    });
    this.sphereRingMat = new THREE.MeshBasicMaterial({
      color: 0xf6ad55,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.sphereOuter = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), this.sphereOuterMat);
    this.sphereInner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 2), this.sphereInnerMat);
    this.sphereGoldRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.03, 8, 42), this.sphereRingMat);
    this.sphereGoldRing.rotation.x = Math.PI / 2;
    this.sphereGroup.add(this.sphereOuter, this.sphereInner, this.sphereGoldRing);
    this.sphereGroup.visible = false;
    this.root.add(this.sphereGroup);

    // 2. Swirling Black-Purple-Gold Sky Portal
    this.portalDarkMat = new THREE.MeshBasicMaterial({
      color: 0x090a0f,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    this.portalPurpleMat = new THREE.MeshBasicMaterial({
      color: 0x805ad5,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.portalGoldMat = new THREE.MeshBasicMaterial({
      color: 0xf6ad55,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.portalCoreDisc = new THREE.Mesh(new THREE.CircleGeometry(38, 36), this.portalDarkMat);
    this.portalCoreDisc.rotation.x = Math.PI / 2;
    this.portalPurpleRing = new THREE.Mesh(new THREE.TorusGeometry(42, 3.2, 8, 36), this.portalPurpleMat);
    this.portalPurpleRing.rotation.x = Math.PI / 2;
    this.portalGoldRing = new THREE.Mesh(new THREE.TorusGeometry(49, 1.8, 8, 36, Math.PI * 1.55), this.portalGoldMat);
    this.portalGoldRing.rotation.x = Math.PI / 2;
    this.portalGroup.add(this.portalCoreDisc, this.portalPurpleRing, this.portalGoldRing);
    this.portalGroup.visible = false;
    this.root.add(this.portalGroup);

    // 3. Pooled Giant Bajrang Rain Fists (24)
    const fistHakiMat = new THREE.MeshStandardMaterial({
      color: 0x090a0f,
      emissive: 0x805ad5,
      emissiveIntensity: 1.05,
      roughness: 0.16,
      metalness: 0.88,
    });
    const fistRimMat = new THREE.MeshBasicMaterial({
      color: 0xe53e3e,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const palmGeo = new THREE.IcosahedronGeometry(3.4, 1);
    const armGeo = new THREE.CylinderGeometry(2.3, 2.8, 12, 10);
    const ringGeo = new THREE.TorusGeometry(4.2, 0.35, 6, 18);

    for (let i = 0; i < 24; i++) {
      const g = new THREE.Group();
      const palm = new THREE.Mesh(palmGeo, fistHakiMat);
      palm.scale.set(1.1, 0.96, 1.15);
      const arm = new THREE.Mesh(armGeo, fistHakiMat);
      arm.position.y = 7.2;
      const rim = new THREE.Mesh(ringGeo, fistRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.6;
      g.add(palm, arm, rim);
      g.visible = false;
      this.root.add(g);
      this.rainFists.push({
        group: g,
        active: false,
        velY: -135,
        targetX: 0,
        targetZ: 0,
        groundY: 0,
        radius: 12,
        impacted: false,
        fadeTimer: 0,
      });
    }

    // 4. Pooled Light-Web Streaks (16)
    const beamGeo = new THREE.CylinderGeometry(0.18, 0.18, 1, 6);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xf6ad55 : i % 2 === 0 ? 0xd6bcfa : 0xf8faff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(beamGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.pinballBeams.push({ mesh, mat, active: false, age: 0, life: 0.35 });
    }
  }

  public setAwakeningSphere(
    visible: boolean,
    center?: THREE.Vector3,
    radius = 75,
    pulsePhase = 0,
  ): void {
    this.sphereGroup.visible = visible;
    if (!visible || !center) return;
    this.sphereGroup.position.copy(center);
    const breath = 1 + Math.sin(pulsePhase * 12) * 0.035;
    this.sphereGroup.scale.setScalar(radius * breath);
    this.sphereInner.rotation.y = pulsePhase * 1.6;
    this.sphereInner.rotation.z = pulsePhase * 0.9;
    this.sphereGoldRing.rotation.z = pulsePhase * 2.4;
    this.sphereOuterMat.opacity = 0.24 + Math.sin(pulsePhase * 10) * 0.08;
    this.sphereRingMat.opacity = 0.65 + Math.cos(pulsePhase * 14) * 0.2;
  }

  public setSkyPortal(
    visible: boolean,
    x = 0,
    y = 78,
    z = 0,
    scale = 1,
    t = 0,
  ): void {
    this.portalGroup.visible = visible;
    if (!visible) return;
    this.portalGroup.position.set(x, y, z);
    this.portalGroup.scale.setScalar(scale);
    this.portalPurpleRing.rotation.z = t * 2.6;
    this.portalGoldRing.rotation.z = -t * 3.8;
    this.portalCoreDisc.rotation.z = t * 1.4;
  }

  public spawnBajrangRainFist(
    targetX: number,
    groundY: number,
    targetZ: number,
    skyY: number,
    scale = 1.0,
  ): void {
    const slot = this.rainFists.find((f) => !f.active);
    if (!slot) return;
    slot.active = true;
    slot.impacted = false;
    slot.fadeTimer = 0;
    slot.targetX = targetX;
    slot.targetZ = targetZ;
    slot.groundY = groundY;
    slot.velY = -(145 + Math.random() * 55);
    slot.radius = 9.5 * scale;
    slot.group.position.set(targetX, skyY, targetZ);
    slot.group.scale.setScalar(scale);
    slot.group.rotation.y = Math.random() * Math.PI * 2;
    slot.group.visible = true;
  }

  public spawnPinballBeam(
    start: THREE.Vector3,
    end: THREE.Vector3,
    thickness = 1.0,
    life = 0.36,
  ): void {
    const slot = this.pinballBeams.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    this._dir.subVectors(end, start);
    const len = Math.max(0.2, this._dir.length());
    this._dir.normalize();
    this._quat.setFromUnitVectors(this._up, this._dir);
    slot.mesh.position.copy(start).addScaledVector(this._dir, len * 0.5);
    slot.mesh.quaternion.copy(this._quat);
    slot.mesh.scale.set(thickness, len, thickness);
    slot.mat.opacity = 0.94;
    slot.mesh.visible = true;
  }

  public update(
    dt: number,
    onBajrangRainImpact?: (x: number, groundY: number, z: number, radius: number) => void,
  ): void {
    for (const fist of this.rainFists) {
      if (!fist.active) continue;
      if (!fist.impacted) {
        fist.group.position.y += fist.velY * dt;
        if (fist.group.position.y <= fist.groundY + 2.2) {
          fist.group.position.y = fist.groundY + 1.8;
          fist.impacted = true;
          fist.fadeTimer = 0.24;
          onBajrangRainImpact?.(fist.targetX, fist.groundY, fist.targetZ, fist.radius);
        }
      } else {
        fist.fadeTimer -= dt;
        const k = Math.max(0, fist.fadeTimer / 0.24);
        fist.group.scale.setScalar(k * 1.15);
        if (fist.fadeTimer <= 0) {
          fist.active = false;
          fist.group.visible = false;
        }
      }
    }

    for (const beam of this.pinballBeams) {
      if (!beam.active) continue;
      beam.age += dt;
      const t = beam.age / beam.life;
      if (t >= 1) {
        beam.active = false;
        beam.mesh.visible = false;
      } else {
        beam.mat.opacity = 0.94 * (1 - t);
      }
    }
  }

  public clearActive(): void {
    this.sphereGroup.visible = false;
    this.portalGroup.visible = false;
    for (const f of this.rainFists) {
      f.active = false;
      f.group.visible = false;
    }
    for (const b of this.pinballBeams) {
      b.active = false;
      b.mesh.visible = false;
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
