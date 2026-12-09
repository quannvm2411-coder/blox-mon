import * as THREE from 'three';
import { getBeastTextures } from './beastTextures';

export interface ActiveProjectile {
  mesh: THREE.Object3D;
  prevPos: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  radius: number;
  damage: number;
  skillName: string;
  color: number;
  gravity: number;
  piercing?: boolean;
  hitIds: Set<string>;
  freezeDuration?: number;
  knockback?: number;
  knockup?: number;
  explodeRadius?: number;
  shakeStrength?: number;
  trackPointLight?: boolean;
  homingSpeed?: number;
  homingTurnRate?: number;
  homingTargetFn?: (pos: THREE.Vector3) => THREE.Vector3 | null;
  onDetonate?: (pos: THREE.Vector3, hitEnemyId?: string) => void;
  onUpdate?: (p: ActiveProjectile, dt: number) => void;
}

interface TransientEffect {
  mesh: THREE.Object3D;
  life: number;
  maxLife: number;
  scaleStart: number;
  scaleEnd: number;
  riseSpeed: number;
  spinSpeed: number;
  initialOpacity: number;
  onUpdate?: (dt: number, t: number) => void;
}

interface FireParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
}

export interface ContinuousSpiralBeam {
  root: THREE.Group;
  coreMesh: THREE.Mesh;
  sheathMesh: THREE.Mesh;
  spiral1: THREE.Mesh;
  spiral2: THREE.Mesh;
  impactOrb: THREE.Mesh;
  active: boolean;
}

export interface DragonFlameDome {
  root: THREE.Group;
  outerShell: THREE.Mesh;
  innerLattice: THREE.Mesh;
  rimRing1: THREE.Mesh;
  rimRing2: THREE.Mesh;
  cloudRing: THREE.Group;
  ceilingDots: THREE.Mesh[];
  center: THREE.Vector3;
  active: boolean;
}

export interface DragonConeBarrage {
  root: THREE.Group;
  mouthOrb: THREE.Mesh;
  coneRing: THREE.Mesh;
  rays: Array<{
    pivot: THREE.Group;
    tipOrb: THREE.Mesh;
  }>;
  active: boolean;
}

const MAX_PARTICLES = 150;
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _tmpColor = new THREE.Color();

function createHelixTubeGeometry(
  length: number,
  radius: number,
  tubeRadius: number,
  turns: number,
  phaseOffset: number,
  dirSign: 1 | -1,
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI * 2 * turns * dirSign + phaseOffset;
    pts.push(
      new THREE.Vector3(
        Math.cos(ang) * radius,
        Math.sin(ang) * radius,
        (t - 0.5) * length,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 32, tubeRadius, 5, false);
}

export class VfxManager {
  private scene: THREE.Scene;
  public projectiles: ActiveProjectile[] = [];
  private effects: TransientEffect[] = [];

  // High-performance GPU-instanced fire particles (embers & sparks)
  private particleMesh: THREE.InstancedMesh;
  private particles: FireParticle[] = [];
  private particleCursor = 0;

  // Shared high-frequency assets for meteor laser barrage (zero per-bolt GPU buffer alloc)
  private sharedBoltCoreGeo: THREE.CylinderGeometry;
  private sharedBoltCoreMat: THREE.MeshBasicMaterial;
  private sharedBoltAuraGeo: THREE.CylinderGeometry;
  private sharedBoltAuraMat: THREE.MeshBasicMaterial;
  private sharedBoltTipGeo: THREE.SphereGeometry;
  private sharedBoltTipMat: THREE.MeshBasicMaterial;
  private sharedSmokePlumeGeo: THREE.CylinderGeometry;
  private sharedPlumeBurstGeo: THREE.IcosahedronGeometry;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // 1. Setup GPU-instanced particle system (strictly capped at 150 particles for 60 FPS)
    const pGeo = new THREE.OctahedronGeometry(1, 0);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 0.2,
        gravity: 0,
      });
      this.particleMesh.setMatrixAt(i, _zeroMat);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xf97316));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // 2. Shared assets for dense Dragon Sky Barrage meteor laser bolts & smoke plumes
    this.sharedBoltCoreGeo = new THREE.CylinderGeometry(0.14, 0.08, 4.6, 6);
    this.sharedBoltCoreGeo.rotateX(Math.PI / 2);
    this.sharedBoltCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    this.sharedBoltAuraGeo = new THREE.CylinderGeometry(0.36, 0.2, 4.8, 7, 1, true);
    this.sharedBoltAuraGeo.rotateX(Math.PI / 2);
    this.sharedBoltAuraMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });

    this.sharedBoltTipGeo = new THREE.SphereGeometry(0.42, 8, 8);
    this.sharedBoltTipMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    this.sharedSmokePlumeGeo = new THREE.CylinderGeometry(0.45, 0.95, 5.2, 8);
    this.sharedPlumeBurstGeo = new THREE.IcosahedronGeometry(1, 1);
  }

  public pulsePointLight(_pos: THREE.Vector3, _intensity = 16, _duration = 0.55, _colorHex = 0xff5500): void {
    // Zero PointLights policy for locked 60 FPS — glows use AdditiveBlending + emissive materials
  }

  public spawnFireParticles(
    origin: THREE.Vector3,
    count: number,
    opts?: {
      speedMin?: number;
      speedMax?: number;
      sizeMin?: number;
      sizeMax?: number;
      spread?: number;
      upwardBias?: number;
      gravity?: number;
      lifeMin?: number;
      lifeMax?: number;
      colors?: number[];
    },
  ): void {
    const speedMin = opts?.speedMin ?? 5;
    const speedMax = opts?.speedMax ?? 22;
    const sizeMin = opts?.sizeMin ?? 0.14;
    const sizeMax = opts?.sizeMax ?? 0.42;
    const spread = opts?.spread ?? 1.0;
    const upwardBias = opts?.upwardBias ?? 6.5;
    const gravity = opts?.gravity ?? 12;
    const lifeMin = opts?.lifeMin ?? 0.32;
    const lifeMax = opts?.lifeMax ?? 0.85;
    const colors = opts?.colors ?? [0xfef08a, 0xfacc15, 0xf97316, 0xef4444, 0xdc2626];

    for (let n = 0; n < count; n++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const p = this.particles[idx];

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = THREE.MathUtils.lerp(speedMin, speedMax, Math.random());

      p.active = true;
      p.pos.set(
        origin.x + (Math.random() - 0.5) * spread,
        origin.y + (Math.random() - 0.5) * spread * 0.6,
        origin.z + (Math.random() - 0.5) * spread,
      );
      p.vel.set(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd * 0.75 + upwardBias * Math.random(),
        Math.sin(phi) * Math.sin(theta) * spd,
      );
      p.life = THREE.MathUtils.lerp(lifeMin, lifeMax, Math.random());
      p.maxLife = p.life;
      p.size = THREE.MathUtils.lerp(sizeMin, sizeMax, Math.random());
      p.gravity = gravity;

      const hex = colors[Math.floor(Math.random() * colors.length)];
      this.particleMesh.setColorAt(idx, _tmpColor.setHex(hex));
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  public spawnDustParticles(
    origin: THREE.Vector3,
    count = 3,
    colorPalette: number[] = [0xd6d3d1, 0xe7e5e4, 0xfde68a],
    speed = 4.5,
  ): void {
    for (let n = 0; n < count; n++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const p = this.particles[idx];

      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.7);
      p.active = true;
      p.pos.set(
        origin.x + (Math.random() - 0.5) * 0.65,
        origin.y + 0.14 + Math.random() * 0.12,
        origin.z + (Math.random() - 0.5) * 0.65,
      );
      p.vel.set(
        Math.cos(ang) * spd,
        1.4 + Math.random() * 2.2,
        Math.sin(ang) * spd,
      );
      p.life = 0.24 + Math.random() * 0.22;
      p.maxLife = p.life;
      p.size = 0.14 + Math.random() * 0.16;
      p.gravity = 3.2;

      const hex = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      this.particleMesh.setColorAt(idx, _tmpColor.setHex(hex));
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  public createContinuousSpiralBeam(baseRadius = 1.0): ContinuousSpiralBeam {
    const root = new THREE.Group();
    root.visible = false;

    const beamPivot = new THREE.Group();
    beamPivot.name = 'beamPivot';
    root.add(beamPivot);

    // 1. Bright glowing white-hot core
    const coreGeo = new THREE.CylinderGeometry(baseRadius * 0.42, baseRadius * 0.48, 1, 12);
    coreGeo.rotateX(Math.PI / 2);
    const coreMesh = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }),
    );

    // 2. Red-orange plasma outer sheath
    const sheathGeo = new THREE.CylinderGeometry(baseRadius * 0.85, baseRadius * 1.05, 1, 14, 1, true);
    sheathGeo.rotateX(Math.PI / 2);
    const sheathMesh = new THREE.Mesh(
      sheathGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
      }),
    );

    // 3. Spiral Shell 1 (bright orange helix)
    const spiral1 = new THREE.Mesh(
      createHelixTubeGeometry(1, baseRadius * 0.96, baseRadius * 0.16, 3.0, 0, 1),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 }),
    );

    // 4. Spiral Shell 2 (deep crimson counter-helix)
    const spiral2 = new THREE.Mesh(
      createHelixTubeGeometry(1, baseRadius * 1.15, baseRadius * 0.14, 3.0, Math.PI, -1),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.85 }),
    );

    beamPivot.add(coreMesh, sheathMesh, spiral1, spiral2);

    // Impact fireball flare at tip
    const impactOrb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(baseRadius * 1.8, 1),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 }),
    );
    root.add(impactOrb);

    this.scene.add(root);
    return {
      root,
      coreMesh,
      sheathMesh,
      spiral1,
      spiral2,
      impactOrb,
      active: false,
    };
  }

  public updateContinuousSpiralBeam(
    beam: ContinuousSpiralBeam,
    origin: THREE.Vector3,
    target: THREE.Vector3,
    radiusScale: number,
    dt: number,
    time: number,
  ): void {
    beam.root.visible = true;
    beam.active = true;

    const beamPivot = beam.root.getObjectByName('beamPivot') as THREE.Group;
    _dir.subVectors(target, origin);
    const length = Math.max(1.5, _dir.length());
    const mid = origin.clone().addScaledVector(_dir.normalize(), length * 0.5);

    beamPivot.position.copy(mid);
    beamPivot.lookAt(target);
    beamPivot.scale.set(radiusScale, radiusScale, length);

    beam.spiral1.rotation.z += dt * 16;
    beam.spiral2.rotation.z -= dt * 13;

    const pulse = 1 + Math.sin(time * 28) * 0.16;
    beam.impactOrb.position.copy(target);
    beam.impactOrb.scale.setScalar(radiusScale * pulse);
    beam.impactOrb.rotation.y += dt * 9;
  }

  public hideContinuousSpiralBeam(beam: ContinuousSpiralBeam): void {
    beam.root.visible = false;
    beam.active = false;
  }

  public createDragonConeBarrage(rayCount = 14): DragonConeBarrage {
    const root = new THREE.Group();
    root.visible = false;

    const mouthOrb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.42, 1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 }),
    );
    root.add(mouthOrb);

    // Circular fiery ring framing the cone cross-section ahead of the mouth
    const coneRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.055, 6, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.58,
      }),
    );
    root.add(coneRing);

    const coreGeo = new THREE.CylinderGeometry(0.065, 0.08, 1, 6);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, 0.5);

    const sheathGeo = new THREE.CylinderGeometry(0.16, 0.21, 1, 6, 1, true);
    sheathGeo.rotateX(Math.PI / 2);
    sheathGeo.translate(0, 0, 0.5);

    const tipGeo = new THREE.IcosahedronGeometry(0.32, 1);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96,
    });
    const sheathMatOrange = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const sheathMatRed = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    });
    const tipMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
    });

    const rays: Array<{ pivot: THREE.Group; tipOrb: THREE.Mesh }> = [];
    for (let i = 0; i < rayCount; i++) {
      const pivot = new THREE.Group();
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      const sheathMesh = new THREE.Mesh(sheathGeo, i % 2 === 0 ? sheathMatOrange : sheathMatRed);
      pivot.add(coreMesh, sheathMesh);
      root.add(pivot);

      const tipOrb = new THREE.Mesh(tipGeo, tipMat);
      root.add(tipOrb);
      rays.push({ pivot, tipOrb });
    }

    this.scene.add(root);
    return {
      root,
      mouthOrb,
      coneRing,
      rays,
      active: false,
    };
  }

  public updateDragonConeBarrage(
    cone: DragonConeBarrage,
    mouthOrigin: THREE.Vector3,
    aimAxis: THREE.Vector3,
    rayHits: THREE.Vector3[],
    coneRingDist: number,
    coneRingRadius: number,
    dt: number,
    time: number,
  ): void {
    cone.root.visible = true;
    cone.active = true;

    const mouthPulse = 0.85 + Math.sin(time * 28) * 0.22;
    cone.mouthOrb.position.copy(mouthOrigin);
    cone.mouthOrb.scale.setScalar(mouthPulse);
    cone.mouthOrb.rotation.y += dt * 12;

    // Orient glowing circular ring perpendicular to aim axis around crosshair cone
    cone.coneRing.position.copy(mouthOrigin).addScaledVector(aimAxis, coneRingDist);
    cone.coneRing.lookAt(
      cone.coneRing.position.x + aimAxis.x,
      cone.coneRing.position.y + aimAxis.y,
      cone.coneRing.position.z + aimAxis.z,
    );
    cone.coneRing.scale.set(coneRingRadius, coneRingRadius, 1);
    cone.coneRing.rotation.z += dt * 6.5;

    const count = Math.min(cone.rays.length, rayHits.length);
    for (let i = 0; i < count; i++) {
      const ray = cone.rays[i];
      const hitPos = rayHits[i];
      _dir.subVectors(hitPos, mouthOrigin);
      const len = Math.max(0.8, _dir.length());

      const thickness = 0.88 + Math.sin(time * 24 + i * 1.4) * 0.24;
      ray.pivot.position.copy(mouthOrigin);
      ray.pivot.lookAt(hitPos);
      ray.pivot.scale.set(thickness, thickness, len);

      ray.tipOrb.position.copy(hitPos);
      ray.tipOrb.scale.setScalar(0.85 + Math.sin(time * 30 + i) * 0.28);
      ray.tipOrb.rotation.y += dt * 10;
    }
  }

  public hideDragonConeBarrage(cone: DragonConeBarrage): void {
    cone.root.visible = false;
    cone.active = false;
  }

  public createDragonFlameDome(radius = 13.5): DragonFlameDome {
    const root = new THREE.Group();
    root.visible = false;

    // 1. Glowing red-orange energy dome hemisphere
    const outerGeo = new THREE.SphereGeometry(radius, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outerShell = new THREE.Mesh(outerGeo, outerMat);
    outerShell.position.y = -2.0;

    // 2. Inner golden-orange plasma lattice shell
    const innerGeo = new THREE.SphereGeometry(radius * 0.92, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    });
    const innerLattice = new THREE.Mesh(innerGeo, innerMat);
    innerLattice.position.y = -2.0;

    // 3. Swirling golden & crimson energy rim rings
    const rimRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.48, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88 }),
    );
    rimRing1.rotation.x = Math.PI / 2;
    rimRing1.position.y = -1.6;

    const rimRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.78, 0.34, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 }),
    );
    rimRing2.rotation.x = Math.PI / 2;
    rimRing2.position.y = 2.6;

    // 4. Boiling fiery cloud puffs orbiting the dome rim
    const cloudRing = new THREE.Group();
    const cloudMatRed = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xff4500,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.82,
      roughness: 0.4,
    });
    const cloudMatGold = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.86,
      roughness: 0.35,
    });
    const puffGeo = new THREE.DodecahedronGeometry(2.1, 1);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dist = radius * (i % 2 === 0 ? 0.96 : 0.82);
      const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? cloudMatRed : cloudMatGold);
      puff.position.set(
        Math.cos(ang) * dist,
        -1.2 + (i % 3) * 1.1,
        Math.sin(ang) * dist,
      );
      puff.scale.set(1.25, 0.72, 1.25);
      cloudRing.add(puff);
    }

    // 5. Dozens of blazing charge dots on the inner underside ceiling
    const ceilingDots: THREE.Mesh[] = [];
    const dotGeo = new THREE.SphereGeometry(0.45, 7, 7);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    for (let d = 0; d < 24; d++) {
      const rr = Math.sqrt((d + 0.5) / 24) * (radius * 0.86);
      const theta = d * 2.39996; // golden angle spiral distribution
      const domeH = Math.sqrt(Math.max(0, 1 - (rr / radius) * (rr / radius))) * (radius * 0.52);
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(Math.cos(theta) * rr, -1.0 + domeH, Math.sin(theta) * rr);
      root.add(dot);
      ceilingDots.push(dot);
    }

    root.add(outerShell, innerLattice, rimRing1, rimRing2, cloudRing);
    this.scene.add(root);

    return {
      root,
      outerShell,
      innerLattice,
      rimRing1,
      rimRing2,
      cloudRing,
      ceilingDots,
      center: new THREE.Vector3(),
      active: false,
    };
  }

  public updateDragonFlameDome(
    dome: DragonFlameDome,
    center: THREE.Vector3,
    dt: number,
    time: number,
    fadeAlpha = 1.0,
  ): void {
    dome.root.visible = true;
    dome.active = true;
    dome.center.copy(center);
    dome.root.position.copy(center);

    const pulseScale = (0.97 + Math.sin(time * 9) * 0.03) * (0.4 + 0.6 * fadeAlpha);
    dome.root.scale.setScalar(pulseScale);

    dome.outerShell.rotation.y += dt * 0.9;
    dome.innerLattice.rotation.y -= dt * 1.8;
    dome.rimRing1.rotation.z += dt * 2.2;
    dome.rimRing2.rotation.z -= dt * 2.8;
    dome.cloudRing.rotation.y += dt * 1.4;

    for (let i = 0; i < dome.ceilingDots.length; i++) {
      const dot = dome.ceilingDots[i];
      const flicker = 0.55 + 0.75 * Math.abs(Math.sin(time * 18 + i * 1.3));
      dot.scale.setScalar(flicker);
    }
  }

  public hideDragonFlameDome(dome: DragonFlameDome): void {
    dome.root.visible = false;
    dome.active = false;
  }

  public spawnSmokeFirePlume(pos: THREE.Vector3, scale = 1.0): void {
    // Compact orange-red fireball burst + dark smoke-fire column using shared geometry
    const burstMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
    });
    const burstMesh = new THREE.Mesh(this.sharedPlumeBurstGeo, burstMat);
    burstMesh.userData.sharedGeo = true;
    burstMesh.position.copy(pos).add(new THREE.Vector3(0, 0.7 * scale, 0));
    this.scene.add(burstMesh);
    this.effects.push({
      mesh: burstMesh,
      life: 0.28,
      maxLife: 0.28,
      scaleStart: 0.6 * scale,
      scaleEnd: 3.1 * scale,
      riseSpeed: 1.5,
      spinSpeed: 3.0,
      initialOpacity: 0.9,
    });

    const plumeGrp = new THREE.Group();
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0x7f1d1d,
      transparent: true,
      opacity: 0.68,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.85,
    });
    const smokeCol = new THREE.Mesh(this.sharedSmokePlumeGeo, smokeMat);
    smokeCol.userData.sharedGeo = true;
    smokeCol.position.y = 2.4 * scale;

    const fireCore = new THREE.Mesh(this.sharedSmokePlumeGeo, coreMat);
    fireCore.userData.sharedGeo = true;
    fireCore.scale.set(0.5, 0.85, 0.5);
    fireCore.position.y = 2.0 * scale;

    plumeGrp.add(smokeCol, fireCore);
    plumeGrp.position.copy(pos);
    this.scene.add(plumeGrp);
    this.effects.push({
      mesh: plumeGrp,
      life: 0.36,
      maxLife: 0.36,
      scaleStart: 0.65 * scale,
      scaleEnd: 1.3 * scale,
      riseSpeed: 4.5,
      spinSpeed: 2.5,
      initialOpacity: 0.75,
    });
  }

  public spawnSlashArc(
    pos: THREE.Vector3,
    yaw: number,
    color: number,
    widthScale = 1,
    tilt = 0.25,
  ): void {
    const geo = new THREE.TorusGeometry(2.1 * widthScale, 0.14 * widthScale, 6, 18, Math.PI * 0.85);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.position.y += 1.4;
    mesh.rotation.y = yaw - Math.PI * 0.42;
    mesh.rotation.x = Math.PI / 2 + tilt;
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: 0.22,
      maxLife: 0.22,
      scaleStart: 0.85,
      scaleEnd: 1.45,
      riseSpeed: 0.4,
      spinSpeed: 3.5,
      initialOpacity: 0.9,
    });
  }

  public spawnDragonClawSlash(
    pos: THREE.Vector3,
    yaw: number,
    leftToRight: boolean,
    scale = 1.0,
  ): void {
    // 3 parallel glowing red-orange-yellow claw slash arcs tilted diagonally in front
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = yaw;

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = leftToRight ? -0.58 : 0.58;
    group.add(tiltGroup);

    const clawConfigs = [
      { dy: 0.34, color: 0xef4444, radius: 2.05 * scale, tube: 0.11 * scale },
      { dy: 0.0, color: 0xf97316, radius: 2.25 * scale, tube: 0.14 * scale },
      { dy: -0.34, color: 0xfacc15, radius: 2.05 * scale, tube: 0.11 * scale },
    ];

    for (const cfg of clawConfigs) {
      const outerGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 5, 18, Math.PI * 0.82);
      const outerMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
      });
      const outerArc = new THREE.Mesh(outerGeo, outerMat);
      outerArc.rotation.x = Math.PI / 2;
      outerArc.rotation.z = -Math.PI * 0.41 + Math.PI * 0.5;
      outerArc.position.y = cfg.dy * scale;

      const coreGeo = new THREE.TorusGeometry(cfg.radius * 1.02, cfg.tube * 0.42, 4, 16, Math.PI * 0.74);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.96,
      });
      const coreArc = new THREE.Mesh(coreGeo, coreMat);
      coreArc.rotation.x = Math.PI / 2;
      coreArc.rotation.z = -Math.PI * 0.37 + Math.PI * 0.5;
      coreArc.position.y = cfg.dy * scale;

      tiltGroup.add(outerArc, coreArc);
    }

    this.scene.add(group);
    this.effects.push({
      mesh: group,
      life: 0.24,
      maxLife: 0.24,
      scaleStart: 0.72,
      scaleEnd: 1.52,
      riseSpeed: 0.35,
      spinSpeed: 0,
      initialOpacity: 0.95,
    });

    this.pulsePointLight(pos, 10 * scale, 0.22, 0xf97316);
    this.spawnFireParticles(pos, 12, {
      speedMin: 4,
      speedMax: 15,
      sizeMin: 0.12,
      sizeMax: 0.34 * scale,
      spread: 1.6 * scale,
      upwardBias: 3.5,
      gravity: 6,
      lifeMin: 0.16,
      lifeMax: 0.36,
      colors: [0xfacc15, 0xf97316, 0xef4444],
    });
  }

  public spawnDragonWideArcSlash(
    pos: THREE.Vector3,
    yaw: number,
    scale = 1.0,
  ): void {
    // Hit 3: Wide spinning horizontal dragon flame crescent arc (3 concentric blazing bands)
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = yaw;

    const layers = [
      { radius: 3.15 * scale, tube: 0.22 * scale, arc: Math.PI * 1.48, color: 0xdc2626, y: 0.05 },
      { radius: 2.85 * scale, tube: 0.18 * scale, arc: Math.PI * 1.38, color: 0xf97316, y: 0.0 },
      { radius: 2.55 * scale, tube: 0.12 * scale, arc: Math.PI * 1.25, color: 0xfacc15, y: -0.04 },
    ];

    for (const l of layers) {
      const geo = new THREE.TorusGeometry(l.radius, l.tube, 6, 24, l.arc);
      const mat = new THREE.MeshBasicMaterial({
        color: l.color,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.rotation.z = -l.arc * 0.5 + Math.PI * 0.5;
      mesh.position.y = l.y;
      group.add(mesh);
    }

    this.scene.add(group);
    this.effects.push({
      mesh: group,
      life: 0.28,
      maxLife: 0.28,
      scaleStart: 0.8,
      scaleEnd: 1.58,
      riseSpeed: 0.45,
      spinSpeed: 8.5,
      initialOpacity: 0.94,
    });

    this.pulsePointLight(pos, 14 * scale, 0.28, 0xff5500);
    this.spawnFireParticles(pos, 18, {
      speedMin: 6,
      speedMax: 18,
      sizeMin: 0.15,
      sizeMax: 0.4 * scale,
      spread: 2.6 * scale,
      upwardBias: 4.5,
      gravity: 7,
      lifeMin: 0.2,
      lifeMax: 0.42,
      colors: [0xfef08a, 0xfacc15, 0xf97316, 0xef4444],
    });
  }

  public spawnDragonClawSlam(pos: THREE.Vector3, scale = 1.0): void {
    // Hit 4 Finisher: Double-claw ground slam with small fire explosion + shockwave rings
    this.spawnSphereBurst(pos.clone().add(new THREE.Vector3(0, 0.8 * scale, 0)), 0xf97316, 0.8 * scale, 3.8 * scale, 0.34);
    this.spawnSphereBurst(pos.clone().add(new THREE.Vector3(0, 0.8 * scale, 0)), 0xfacc15, 0.5 * scale, 2.4 * scale, 0.22);
    this.spawnRingWave(pos, 0xef4444, 1.0 * scale, 7.2 * scale, 0.42);
    this.spawnRingWave(pos, 0xfacc15, 0.7 * scale, 5.4 * scale, 0.32);
    this.spawnSmokeFirePlume(pos, 0.8 * scale);
    this.pulsePointLight(pos, 20 * scale, 0.42, 0xff4500);
    this.spawnFireParticles(pos, 32, {
      speedMin: 8,
      speedMax: 24,
      sizeMin: 0.16,
      sizeMax: 0.46 * scale,
      spread: 2.2 * scale,
      upwardBias: 8.5,
      gravity: 13,
      lifeMin: 0.24,
      lifeMax: 0.55,
      colors: [0xfef08a, 0xfacc15, 0xf97316, 0xef4444, 0xdc2626],
    });
  }

  public spawnRingWave(
    pos: THREE.Vector3,
    color: number,
    startRadius: number,
    endRadius: number,
    duration = 0.45,
  ): void {
    const geo = new THREE.RingGeometry(0.7, 1.0, 24);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.position.y += 0.25;
    mesh.rotation.x = -Math.PI / 2;
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: duration,
      maxLife: duration,
      scaleStart: startRadius,
      scaleEnd: endRadius,
      riseSpeed: 0.3,
      spinSpeed: 0,
      initialOpacity: 0.85,
    });
  }

  public spawnSphereBurst(
    pos: THREE.Vector3,
    color: number,
    startScale: number,
    endScale: number,
    duration = 0.45,
  ): void {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      wireframe: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: duration,
      maxLife: duration,
      scaleStart: startScale,
      scaleEnd: endScale,
      riseSpeed: 0.8,
      spinSpeed: 2.2,
      initialOpacity: 0.85,
    });
  }

  public spawnPillar(
    pos: THREE.Vector3,
    color: number,
    radius: number,
    height: number,
    duration = 0.75,
  ): void {
    const geo = new THREE.CylinderGeometry(radius * 0.65, radius, height, 12);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + height / 2, pos.z);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: duration,
      maxLife: duration,
      scaleStart: 0.7,
      scaleEnd: 1.35,
      riseSpeed: 1.5,
      spinSpeed: 6,
      initialOpacity: 0.85,
    });
  }

  public spawnIceSpikes(center: THREE.Vector3, count = 8): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = 1.8 + (i % 2) * 2.2;
      const geo = new THREE.ConeGeometry(0.55, 4.2, 5);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.9,
        roughness: 0.15,
      });
      const spike = new THREE.Mesh(geo, mat);
      spike.position.set(
        center.x + Math.cos(ang) * r,
        center.y + 1.4,
        center.z + Math.sin(ang) * r,
      );
      spike.rotation.z = (Math.random() - 0.5) * 0.35;
      spike.rotation.x = (Math.random() - 0.5) * 0.35;
      this.scene.add(spike);

      this.effects.push({
        mesh: spike,
        life: 0.85,
        maxLife: 0.85,
        scaleStart: 0.85,
        scaleEnd: 1.1,
        riseSpeed: 0.6,
        spinSpeed: 0,
        initialOpacity: 0.9,
      });
    }
  }

  public spawnCyanClawSlash(
    pos: THREE.Vector3,
    yaw: number,
    leftToRight: boolean,
    scale = 1.0,
  ): void {
    const tex = getBeastTextures(8);
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = yaw;

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = leftToRight ? -0.58 : 0.58;
    group.add(tiltGroup);

    // 1. HTML5 Canvas Bezier 3-claw glowing crescent ribbon (Additive outer aura + white core)
    const slashPlaneGeo = new THREE.PlaneGeometry(5.6 * scale, 2.8 * scale);
    slashPlaneGeo.rotateX(Math.PI / 2);
    const slashOuter = new THREE.Mesh(
      slashPlaneGeo,
      new THREE.MeshBasicMaterial({
        map: tex.kitsuneFlameSlashTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    slashOuter.position.z = 0.7 * scale;
    tiltGroup.add(slashOuter);

    // 2. Layered 3D crescent core + cyan-purple edge arcs
    const clawConfigs = [
      { dy: 0.36, color: 0xa855f7, radius: 2.15 * scale, tube: 0.11 * scale },
      { dy: 0.0, color: 0x00f2ff, radius: 2.38 * scale, tube: 0.14 * scale },
      { dy: -0.36, color: 0x67e8f9, radius: 2.15 * scale, tube: 0.11 * scale },
    ];

    for (const cfg of clawConfigs) {
      const outerGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 5, 18, Math.PI * 0.86);
      const outerMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const outerArc = new THREE.Mesh(outerGeo, outerMat);
      outerArc.rotation.x = Math.PI / 2;
      outerArc.rotation.z = -Math.PI * 0.43 + Math.PI * 0.5;
      outerArc.position.y = cfg.dy * scale;

      const coreGeo = new THREE.TorusGeometry(cfg.radius * 1.02, cfg.tube * 0.38, 4, 16, Math.PI * 0.76);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
      });
      const coreArc = new THREE.Mesh(coreGeo, coreMat);
      coreArc.rotation.x = Math.PI / 2;
      coreArc.rotation.z = -Math.PI * 0.38 + Math.PI * 0.5;
      coreArc.position.y = cfg.dy * scale;

      tiltGroup.add(outerArc, coreArc);
    }

    this.scene.add(group);
    this.effects.push({
      mesh: group,
      life: 0.28,
      maxLife: 0.28,
      scaleStart: 0.74,
      scaleEnd: 1.56,
      riseSpeed: 0.42,
      spinSpeed: 0,
      initialOpacity: 0.96,
    });

    this.pulsePointLight(pos, 14 * scale, 0.26, 0x00f2ff);
    // Floating spirit wisps
    this.spawnFireParticles(pos, 18, {
      speedMin: 3,
      speedMax: 14,
      sizeMin: 0.14,
      sizeMax: 0.36 * scale,
      spread: 1.9 * scale,
      upwardBias: 4.5,
      gravity: 1.5,
      lifeMin: 0.25,
      lifeMax: 0.58,
      colors: [0xffffff, 0x00f2ff, 0x67e8f9, 0xa855f7],
    });
  }

  /**
   * Leopard M1: Razor-sharp 3-claw golden-orange crescent slash (white core -> orange-red glow + flying sparks)
   */
  public spawnLeopardClawSlash(
    pos: THREE.Vector3,
    yaw: number,
    leftToRight: boolean,
    scale = 1.0,
  ): void {
    const tex = getBeastTextures(8);
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = yaw;

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = leftToRight ? -0.52 : 0.52;
    group.add(tiltGroup);

    const ribbonGeo = new THREE.PlaneGeometry(5.8 * scale, 2.9 * scale);
    ribbonGeo.rotateX(Math.PI / 2);
    const ribbonMesh = new THREE.Mesh(
      ribbonGeo,
      new THREE.MeshBasicMaterial({
        map: tex.leopardClawSlashTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ribbonMesh.position.z = 0.75 * scale;
    tiltGroup.add(ribbonMesh);

    const clawConfigs = [
      { dy: 0.38, color: 0xef4444, radius: 2.15 * scale, tube: 0.11 * scale },
      { dy: 0.0, color: 0xf97316, radius: 2.38 * scale, tube: 0.14 * scale },
      { dy: -0.38, color: 0xfacc15, radius: 2.15 * scale, tube: 0.11 * scale },
    ];
    for (const cfg of clawConfigs) {
      const auraMesh = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.radius, cfg.tube, 5, 18, Math.PI * 0.86),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      auraMesh.rotation.x = Math.PI / 2;
      auraMesh.rotation.z = -Math.PI * 0.43 + Math.PI * 0.5;
      auraMesh.position.y = cfg.dy * scale;

      const coreMesh = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.radius * 1.02, cfg.tube * 0.36, 4, 16, Math.PI * 0.76),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }),
      );
      coreMesh.rotation.x = Math.PI / 2;
      coreMesh.rotation.z = -Math.PI * 0.38 + Math.PI * 0.5;
      coreMesh.position.y = cfg.dy * scale;

      tiltGroup.add(auraMesh, coreMesh);
    }

    this.scene.add(group);
    this.effects.push({
      mesh: group,
      life: 0.25,
      maxLife: 0.25,
      scaleStart: 0.76,
      scaleEnd: 1.62,
      riseSpeed: 0.3,
      spinSpeed: 0,
      initialOpacity: 0.98,
    });

    this.pulsePointLight(pos, 15 * scale, 0.24, 0xff5500);
    this.spawnFireParticles(pos, 22, {
      speedMin: 8,
      speedMax: 24,
      sizeMin: 0.12,
      sizeMax: 0.34 * scale,
      spread: 1.6 * scale,
      upwardBias: 4.0,
      gravity: 10,
      lifeMin: 0.16,
      lifeMax: 0.38,
      colors: [0xffffff, 0xfef08a, 0xfacc15, 0xf97316, 0xef4444],
    });
  }

  /**
   * Leopard [X] Spiraling Kick: Multi-tier Inverted Cone Fire Tornado spinning rapidly & pulling embers skyward
   */
  public spawnLeopardTornado(pos: THREE.Vector3, scale = 1.0): void {
    const tex = getBeastTextures(8);
    const root = new THREE.Group();
    root.position.copy(pos);

    const h = 21 * scale;
    const outerCone = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5 * scale, 2.2 * scale, h, 24, 1, true),
      new THREE.MeshBasicMaterial({
        map: tex.leopardTornadoSwirlTex,
        color: 0xf97316,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outerCone.position.y = h * 0.48;

    const midCone = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6 * scale, 1.4 * scale, h * 0.92, 20, 1, true),
      new THREE.MeshBasicMaterial({
        map: tex.leopardTornadoSwirlTex,
        color: 0xfacc15,
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    midCone.position.y = h * 0.45;

    const innerHelix = new THREE.Mesh(
      createHelixTubeGeometry(h * 0.9, 2.4 * scale, 0.24 * scale, 4.0, 0, 1),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
      }),
    );
    innerHelix.rotation.x = Math.PI / 2;
    innerHelix.position.y = h * 0.45;

    // 4 Stacked swirling tornado rings
    const rings: THREE.Mesh[] = [];
    for (let r = 0; r < 4; r++) {
      const frac = r / 3;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry((2.4 + frac * 5.2) * scale, 0.22 * scale, 6, 28),
        new THREE.MeshBasicMaterial({
          color: r % 2 === 0 ? 0xfacc15 : 0xef4444,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.2 + frac * (h * 0.72);
      root.add(ring);
      rings.push(ring);
    }

    root.add(outerCone, midCone, innerHelix);
    this.scene.add(root);

    this.effects.push({
      mesh: root,
      life: 0.85,
      maxLife: 0.85,
      scaleStart: 0.65,
      scaleEnd: 1.22,
      riseSpeed: 0.5,
      spinSpeed: 12.0,
      initialOpacity: 0.9,
      onUpdate: (dt) => {
        midCone.rotation.y -= dt * 20;
        innerHelix.rotation.z += dt * 26;
        rings.forEach((rg, idx) => {
          rg.rotation.z += dt * (idx % 2 === 0 ? 15 : -15);
        });
        this.spawnFireParticles(
          pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5 * scale, 0.4, (Math.random() - 0.5) * 5 * scale)),
          6,
          {
            speedMin: 4,
            speedMax: 16,
            sizeMin: 0.18,
            sizeMax: 0.44 * scale,
            spread: 4.5 * scale,
            upwardBias: 24,
            gravity: -4,
            lifeMin: 0.3,
            lifeMax: 0.65,
            colors: [0xffffff, 0xfef08a, 0xf97316, 0xef4444],
          },
        );
      },
    });

    this.pulsePointLight(pos.clone().add(new THREE.Vector3(0, 4, 0)), 26 * scale, 0.8, 0xff5500);
  }

  /**
   * Leopard [C] Afterimage: Translucent glowing Leopard-Warrior silhouette (ears, claws, tail)
   */
  public spawnLeopardAfterimage(pos: THREE.Vector3, yaw: number, duration = 0.45): void {
    const grp = new THREE.Group();
    grp.position.copy(pos);
    grp.rotation.y = yaw;

    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.8,
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.5, 1.15, 8), ghostMat);
    torso.position.y = 1.75;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), ghostMat);
    head.position.y = 2.62;
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 4), coreMat);
      ear.position.set(side * 0.28, 3.02, 0);
      ear.rotation.z = -side * 0.35;

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.65, 4, 6), ghostMat);
      arm.position.set(side * 0.78, 1.75, 0.38);
      arm.rotation.x = -1.1;

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.68, 4), coreMat);
      claw.position.set(side * 0.78, 1.55, 0.98);
      claw.rotation.x = Math.PI * 0.4;
      grp.add(ear, arm, claw);
    }
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.2, 4, 6), ghostMat);
    tail.rotation.x = Math.PI * 0.38;
    tail.position.set(0, 1.25, -0.75);

    grp.add(torso, head, tail);
    this.scene.add(grp);
    this.effects.push({
      mesh: grp,
      life: duration,
      maxLife: duration,
      scaleStart: 1.15,
      scaleEnd: 1.38,
      riseSpeed: 0.35,
      spinSpeed: 0,
      initialOpacity: 0.72,
    });
  }

  /**
   * Leopard [C] Diagonal Orange Lightning Streak connecting afterimage dashes
   */
  public spawnLeopardDashLightning(from: THREE.Vector3, to: THREE.Vector3, duration = 0.34): void {
    const tex = getBeastTextures(8);
    const dir = to.clone().sub(from);
    const len = Math.max(1.0, dir.length());
    const mid = from.clone().addScaledVector(dir, 0.5);

    const grp = new THREE.Group();
    grp.position.copy(mid);
    grp.lookAt(to);

    const planeGeo = new THREE.PlaneGeometry(len, 1.65);
    planeGeo.rotateY(Math.PI / 2);
    const matA = new THREE.MeshBasicMaterial({
      map: tex.orangeLightningTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const p1 = new THREE.Mesh(planeGeo, matA);
    const p2 = new THREE.Mesh(planeGeo, matA);
    p2.rotation.z = Math.PI / 2;

    grp.add(p1, p2);
    this.scene.add(grp);
    this.effects.push({
      mesh: grp,
      life: duration,
      maxLife: duration,
      scaleStart: 1.0,
      scaleEnd: 1.12,
      riseSpeed: 0,
      spinSpeed: 0,
      initialOpacity: 0.98,
    });
  }

  /**
   * Leopard [C] Final Slam: Glowing Lava Ground Cracks + Multi-layer Shockwaves
   */
  public spawnLavaCracks(pos: THREE.Vector3, radius = 14): void {
    const tex = getBeastTextures(8);
    const decalGeo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    decalGeo.rotateX(-Math.PI / 2);
    const decalMat = new THREE.MeshBasicMaterial({
      map: tex.lavaCracksTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const decal = new THREE.Mesh(decalGeo, decalMat);
    decal.position.set(pos.x, pos.y + 0.16, pos.z);
    this.scene.add(decal);

    this.effects.push({
      mesh: decal,
      life: 1.85,
      maxLife: 1.85,
      scaleStart: 0.85,
      scaleEnd: 1.06,
      riseSpeed: 0,
      spinSpeed: 0,
      initialOpacity: 0.98,
    });

    this.spawnRingWave(pos, 0xffffff, 1.2, radius * 0.95, 0.35);
    this.spawnRingWave(pos, 0xfacc15, 1.5, radius * 1.1, 0.48);
    this.spawnRingWave(pos, 0xef4444, 1.8, radius * 1.25, 0.6);
    this.spawnSphereBurst(pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xf97316, 1.5, radius * 0.72, 0.45);
    this.pulsePointLight(pos.clone().add(new THREE.Vector3(0, 2, 0)), 30, 0.75, 0xff3b00);
    this.spawnFireParticles(pos, 56, {
      speedMin: 10,
      speedMax: 30,
      sizeMin: 0.18,
      sizeMax: 0.5,
      spread: 3.5,
      upwardBias: 14,
      gravity: 16,
      lifeMin: 0.3,
      lifeMax: 0.72,
      colors: [0xffffff, 0xfef08a, 0xf97316, 0xef4444, 0xdc2626],
    });
  }

  /**
   * Kitsune [Z] Accursed Enchantment Hit: Spinning 9-Tail Arcane Seal burning for 3s
   */
  public spawnKitsuneSealZone(pos: THREE.Vector3, radius = 7.0, duration = 3.0): void {
    const tex = getBeastTextures(8);
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.18, pos.z);

    const sealGeo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    sealGeo.rotateX(-Math.PI / 2);
    const sealMesh = new THREE.Mesh(
      sealGeo,
      new THREE.MeshBasicMaterial({
        map: tex.kitsuneArcaneSealTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.75, 0.14, 6, 32),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerRing.rotation.x = Math.PI / 2;

    grp.add(sealMesh, innerRing);
    this.scene.add(grp);

    this.effects.push({
      mesh: grp,
      life: duration,
      maxLife: duration,
      scaleStart: 0.85,
      scaleEnd: 1.05,
      riseSpeed: 0,
      spinSpeed: 2.2,
      initialOpacity: 0.94,
      onUpdate: () => {
        if (Math.random() < 0.65) {
          this.spawnFireParticles(
            pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * radius * 1.4, 0.3, (Math.random() - 0.5) * radius * 1.4)),
            2,
            {
              speedMin: 1,
              speedMax: 4,
              sizeMin: 0.14,
              sizeMax: 0.32,
              spread: 0.5,
              upwardBias: 7.5,
              gravity: -1.5,
              lifeMin: 0.35,
              lifeMax: 0.75,
              colors: [0xffffff, 0x00f2ff, 0xa855f7],
            },
          );
        }
      },
    });
  }

  /**
   * Kitsune [X] Crescent Flame Wave with Swirling Vortex Pattern inside
   */
  public spawnKitsuneCrescentWave(pos: THREE.Vector3, yaw: number, scale = 1.0): void {
    const tex = getBeastTextures(8);
    const grp = new THREE.Group();
    grp.position.copy(pos);
    grp.rotation.y = yaw;

    const planeGeo = new THREE.PlaneGeometry(11.5 * scale, 6.2 * scale);
    planeGeo.rotateX(Math.PI / 2);
    const waveOuter = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({
        map: tex.kitsuneWaveVortexTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    waveOuter.position.z = 1.6 * scale;

    const coreArc = new THREE.Mesh(
      new THREE.TorusGeometry(4.4 * scale, 0.26 * scale, 6, 26, Math.PI * 0.95),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96 }),
    );
    coreArc.rotation.x = Math.PI / 2;
    coreArc.rotation.z = -Math.PI * 0.475 + Math.PI * 0.5;

    grp.add(waveOuter, coreArc);
    this.scene.add(grp);
    this.effects.push({
      mesh: grp,
      life: 0.42,
      maxLife: 0.42,
      scaleStart: 0.72,
      scaleEnd: 1.65,
      riseSpeed: 0.5,
      spinSpeed: 0,
      initialOpacity: 0.98,
    });
    this.pulsePointLight(pos, 18 * scale, 0.38, 0x00f2ff);
  }

  /**
   * Kitsune [X] Transformed / Finisher: 9 Curving Cyan-White Flame Pillars Erupting from Ground
   */
  public spawnKitsuneNinePillars(center: THREE.Vector3, radius = 8.5): void {
    const tex = getBeastTextures(8);
    const root = new THREE.Group();
    root.position.copy(center);

    const ribbonMat = new THREE.MeshBasicMaterial({
      map: tex.kitsuneTailRibbonTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const r = 1.8 + (i % 3) * (radius * 0.28);
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      const h = 10.5 + (i % 2) * 3.5;

      const pillarGrp = new THREE.Group();
      pillarGrp.position.set(px, 0, pz);

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(ang) * 0.9, h * 0.36, Math.sin(ang) * 0.9),
        new THREE.Vector3(-Math.cos(ang) * 0.6, h * 0.72, -Math.sin(ang) * 0.6),
        new THREE.Vector3(Math.cos(ang) * 0.5, h, Math.sin(ang) * 0.5),
      ]);
      const coreMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, 0.24, 6, false),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }),
      );
      const auraMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, 0.68, 7, false),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x00f2ff : 0xa855f7,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );

      const flamePlaneGeo = new THREE.PlaneGeometry(h, 2.8);
      flamePlaneGeo.rotateZ(Math.PI / 2);
      flamePlaneGeo.translate(0, h * 0.5, 0);
      const flameBlade = new THREE.Mesh(flamePlaneGeo, ribbonMat);
      flameBlade.rotation.y = ang;

      pillarGrp.add(auraMesh, coreMesh, flameBlade);
      root.add(pillarGrp);
    }

    this.scene.add(root);
    this.effects.push({
      mesh: root,
      life: 0.85,
      maxLife: 0.85,
      scaleStart: 0.45,
      scaleEnd: 1.12,
      riseSpeed: 0.4,
      spinSpeed: 0.9,
      initialOpacity: 0.95,
    });

    this.pulsePointLight(center.clone().add(new THREE.Vector3(0, 4, 0)), 28, 0.75, 0x00f2ff);
    this.spawnFireParticles(center, 48, {
      speedMin: 6,
      speedMax: 22,
      sizeMin: 0.16,
      sizeMax: 0.46,
      spread: radius * 0.85,
      upwardBias: 18,
      gravity: 4,
      lifeMin: 0.35,
      lifeMax: 0.8,
      colors: [0xffffff, 0x00f2ff, 0x67e8f9, 0xa855f7],
    });
  }

  /**
   * Kitsune [C] Charge Converging Energy Rings pulling inward
   */
  public spawnKitsuneConvergeOrb(pos: THREE.Vector3, scale = 1.0): void {
    const grp = new THREE.Group();
    grp.position.copy(pos);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.9 * scale, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }),
    );
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.6 * scale, 0.14 * scale, 6, 26),
      new THREE.MeshBasicMaterial({
        color: 0x00f2ff,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 * scale, 0.12 * scale, 6, 26),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring2.rotation.x = Math.PI / 2;

    grp.add(core, ring1, ring2);
    this.scene.add(grp);
    this.effects.push({
      mesh: grp,
      life: 0.45,
      maxLife: 0.45,
      scaleStart: 2.1,
      scaleEnd: 0.32,
      riseSpeed: 0,
      spinSpeed: 10,
      initialOpacity: 0.95,
      onUpdate: (dt) => {
        ring1.rotation.x += dt * 14;
        ring2.rotation.y -= dt * 16;
      },
    });
  }

  /**
   * Kitsune [C] Fox Fire Disruption: Blazing Cyan-Purple Fire Sea with Crackling Cyan Lightning Arcs
   */
  public spawnCyanLightningSea(center: THREE.Vector3, radius = 12): void {
    const tex = getBeastTextures(8);
    const root = new THREE.Group();
    root.position.set(center.x, center.y + 0.2, center.z);

    // Wide blazing Kitsune fire sea disc + arcane ring
    const seaGeo = new THREE.PlaneGeometry(radius * 2.2, radius * 2.2);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMesh = new THREE.Mesh(
      seaGeo,
      new THREE.MeshBasicMaterial({
        map: tex.kitsuneArcaneSealTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    root.add(seaMesh);

    // Crackling Bezier cyan lightning arcs inside blast volume
    const bolts: THREE.Mesh[] = [];
    const boltGeo = new THREE.PlaneGeometry(radius * 1.15, 2.4);
    for (let i = 0; i < 10; i++) {
      const boltMat = new THREE.MeshBasicMaterial({
        map: tex.cyanLightningTex,
        color: i % 3 === 0 ? 0xc084fc : 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const bolt = new THREE.Mesh(boltGeo, boltMat);
      const ang = (i / 10) * Math.PI * 2;
      bolt.position.set(
        Math.cos(ang) * radius * 0.35,
        1.8 + (i % 3) * 1.4,
        Math.sin(ang) * radius * 0.35,
      );
      bolt.rotation.y = ang + (Math.random() - 0.5);
      bolt.rotation.z = (Math.random() - 0.5) * 1.1;
      root.add(bolt);
      bolts.push(bolt);
    }

    this.scene.add(root);
    this.effects.push({
      mesh: root,
      life: 1.05,
      maxLife: 1.05,
      scaleStart: 0.72,
      scaleEnd: 1.14,
      riseSpeed: 0,
      spinSpeed: 1.6,
      initialOpacity: 0.96,
      onUpdate: () => {
        for (const b of bolts) {
          b.rotation.z += (Math.random() - 0.5) * 0.9;
          b.rotation.y += (Math.random() - 0.5) * 0.6;
        }
      },
    });

    this.spawnSphereBurst(center.clone().add(new THREE.Vector3(0, 1.8, 0)), 0x00f2ff, 1.4, radius * 0.88, 0.5);
    this.spawnRingWave(center, 0xffffff, 1.5, radius * 1.15, 0.42);
    this.spawnRingWave(center, 0xa855f7, 2.0, radius * 1.35, 0.55);
    this.pulsePointLight(center.clone().add(new THREE.Vector3(0, 3, 0)), 32, 0.85, 0x00f2ff);
    this.spawnFireParticles(center, 64, {
      speedMin: 8,
      speedMax: 28,
      sizeMin: 0.16,
      sizeMax: 0.5,
      spread: radius * 0.75,
      upwardBias: 15,
      gravity: 6,
      lifeMin: 0.35,
      lifeMax: 0.85,
      colors: [0xffffff, 0x00f2ff, 0x67e8f9, 0xa855f7],
    });
  }

  /**
   * Kitsune Water-Walk Cyan Fire Ripple under paws
   */
  public spawnCyanWaterRipple(pos: THREE.Vector3, scale = 1.0): void {
    const tex = getBeastTextures(8);
    const geo = new THREE.PlaneGeometry(3.2 * scale, 3.2 * scale);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: tex.cyanWaterRippleTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    mesh.position.set(pos.x, Math.max(0.18, pos.y + 0.08), pos.z);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: 0.48,
      maxLife: 0.48,
      scaleStart: 0.45,
      scaleEnd: 1.55,
      riseSpeed: 0,
      spinSpeed: 2.2,
      initialOpacity: 0.92,
    });
  }

  public spawnMochiSpikes(center: THREE.Vector3, radius = 9.5, count = 12): void {
    const river = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.04, 0.38, 28),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.82,
        roughness: 0.22,
      }),
    );
    river.position.set(center.x, center.y + 0.18, center.z);
    this.scene.add(river);
    this.effects.push({
      mesh: river,
      life: 0.95,
      maxLife: 0.95,
      scaleStart: 0.75,
      scaleEnd: 1.08,
      riseSpeed: 0,
      spinSpeed: 0.8,
      initialOpacity: 0.82,
    });

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const dist = 2.6 + (i % 3) * (radius * 0.26);
      const h = 4.6 + (i % 2) * 1.6;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.62, h, 6),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xbae6fd,
          emissiveIntensity: 0.95,
          transparent: true,
          opacity: 0.94,
          roughness: 0.18,
        }),
      );
      spike.position.set(
        center.x + Math.cos(ang) * dist,
        center.y + h * 0.42,
        center.z + Math.sin(ang) * dist,
      );
      spike.rotation.z = (Math.random() - 0.5) * 0.26;
      spike.rotation.x = (Math.random() - 0.5) * 0.26;
      this.scene.add(spike);

      this.effects.push({
        mesh: spike,
        life: 0.88,
        maxLife: 0.88,
        scaleStart: 0.45,
        scaleEnd: 1.15,
        riseSpeed: 1.4,
        spinSpeed: 0,
        initialOpacity: 0.94,
      });
    }
  }

  public spawnAfterimageClone(pos: THREE.Vector3, yaw: number, color = 0xf59e0b, duration = 0.34): void {
    const grp = new THREE.Group();
    grp.position.copy(pos);
    grp.rotation.y = yaw;

    const ghostMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.62,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.52), ghostMat);
    torso.position.y = 1.55;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), ghostMat);
    head.position.y = 2.42;
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.55, 4, 6), ghostMat);
    armL.position.set(-0.68, 1.55, 0.35);
    armL.rotation.x = -1.0;
    const armR = armL.clone();
    armR.position.x = 0.68;

    grp.add(torso, head, armL, armR);
    this.scene.add(grp);
    this.effects.push({
      mesh: grp,
      life: duration,
      maxLife: duration,
      scaleStart: 1.0,
      scaleEnd: 1.18,
      riseSpeed: 0.3,
      spinSpeed: 0,
      initialOpacity: 0.62,
    });
  }

  public spawnExtendableArm(origin: THREE.Vector3, target: THREE.Vector3, color = 0xffffff, duration = 0.22): void {
    const dir = target.clone().sub(origin);
    const len = Math.max(1.2, dir.length());
    const mid = origin.clone().addScaledVector(dir.normalize(), len * 0.5);

    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.26, len, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 }),
    );
    arm.geometry.rotateX(Math.PI / 2);
    arm.position.copy(mid);
    arm.lookAt(target);
    this.scene.add(arm);

    this.effects.push({
      mesh: arm,
      life: duration,
      maxLife: duration,
      scaleStart: 1.0,
      scaleEnd: 0.35,
      riseSpeed: 0,
      spinSpeed: 0,
      initialOpacity: 0.92,
    });
  }

  public spawnDashWind(pos: THREE.Vector3, yaw: number): void {
    const geo = new THREE.TorusGeometry(0.95, 0.08, 6, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.75,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + 1.3, pos.z);
    mesh.rotation.y = yaw;
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: 0.3,
      maxLife: 0.3,
      scaleStart: 0.9,
      scaleEnd: 1.9,
      riseSpeed: 0,
      spinSpeed: 0,
      initialOpacity: 0.75,
    });
  }

  public spawnFlameTrail(pos: THREE.Vector3, color: number, size = 0.75, duration = 0.42): void {
    const geo = new THREE.DodecahedronGeometry(size, 0);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    this.effects.push({
      mesh,
      life: duration,
      maxLife: duration,
      scaleStart: 1.0,
      scaleEnd: 0.25,
      riseSpeed: 1.4,
      spinSpeed: 4.5,
      initialOpacity: 0.8,
    });
  }

  public spawnProjectile(opts: {
    origin: THREE.Vector3;
    velocity: THREE.Vector3;
    color: number;
    size: number;
    damage: number;
    skillName: string;
    life?: number;
    radius?: number;
    gravity?: number;
    piercing?: boolean;
    freezeDuration?: number;
    knockback?: number;
    knockup?: number;
    explodeRadius?: number;
    shakeStrength?: number;
    trackPointLight?: boolean;
    homingSpeed?: number;
    homingTurnRate?: number;
    homingTargetFn?: (pos: THREE.Vector3) => THREE.Vector3 | null;
    onDetonate?: (pos: THREE.Vector3, hitEnemyId?: string) => void;
    shape?:
      | 'sphere'
      | 'crescent'
      | 'bird'
      | 'dragon'
      | 'donut'
      | 'fist'
      | 'beamhead'
      | 'flamebolt'
      | 'foxfire'
      | 'kitsune_head'
      | 'leopard_roar'
      | 'airring'
      | 'mochifist';
  }): void {
    let mesh: THREE.Object3D;
    let onUpdate: ((p: ActiveProjectile, dt: number) => void) | undefined;
    const mat = new THREE.MeshStandardMaterial({
      color: opts.color,
      emissive: opts.color,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    if (opts.shape === 'kitsune_head') {
      const tex = getBeastTextures(8);
      const grp = new THREE.Group();

      const headSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex.kitsuneFoxHeadSprite,
          color: 0xffffff,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      headSprite.scale.setScalar(opts.size * 3.1);

      const coreOrb = new THREE.Mesh(
        new THREE.SphereGeometry(opts.size * 0.65, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      const spiralTail = new THREE.Mesh(
        createHelixTubeGeometry(opts.size * 4.2, opts.size * 0.68, opts.size * 0.14, 2.0, 0, 1),
        new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          transparent: true,
          opacity: 0.84,
          blending: THREE.AdditiveBlending,
        }),
      );
      spiralTail.position.z = -opts.size * 2.1;
      spiralTail.name = 'spiralTail';

      grp.add(headSprite, coreOrb, spiralTail);
      mesh = grp;
      mat.dispose();

      onUpdate = (p, dt) => {
        const st = p.mesh.getObjectByName('spiralTail');
        if (st) st.rotation.z += dt * 16;
        this.spawnFireParticles(p.mesh.position, 4, {
          speedMin: 1,
          speedMax: 6,
          sizeMin: 0.14,
          sizeMax: 0.34,
          spread: opts.size * 1.1,
          upwardBias: 2.2,
          gravity: 1,
          lifeMin: 0.2,
          lifeMax: 0.45,
          colors: [0xffffff, 0x00f2ff, 0x67e8f9, 0xa855f7],
        });
      };
    } else if (opts.shape === 'leopard_roar') {
      const tex = getBeastTextures(8);
      const grp = new THREE.Group();

      const headSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex.leopardRoarSprite,
          color: 0xffffff,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      headSprite.scale.setScalar(opts.size * 2.7);

      const coreOrb = new THREE.Mesh(
        new THREE.SphereGeometry(opts.size * 0.5, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
      );

      // Spiraling orange-white air vortex tail behind roaring leopard head
      const spiralOrange = new THREE.Mesh(
        createHelixTubeGeometry(opts.size * 4.4, opts.size * 0.65, opts.size * 0.13, 2.2, 0, 1),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        }),
      );
      spiralOrange.position.z = -opts.size * 2.2;
      spiralOrange.name = 'spiralOrange';

      const spiralWhite = new THREE.Mesh(
        createHelixTubeGeometry(opts.size * 4.0, opts.size * 0.42, opts.size * 0.08, 2.2, Math.PI, -1),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
      );
      spiralWhite.position.z = -opts.size * 2.0;
      spiralWhite.name = 'spiralWhite';

      grp.add(headSprite, coreOrb, spiralOrange, spiralWhite);
      mesh = grp;
      mat.dispose();

      onUpdate = (p, dt) => {
        const s1 = p.mesh.getObjectByName('spiralOrange');
        const s2 = p.mesh.getObjectByName('spiralWhite');
        if (s1) s1.rotation.z += dt * 22;
        if (s2) s2.rotation.z -= dt * 18;
        this.spawnFireParticles(p.mesh.position, 2, {
          speedMin: 2,
          speedMax: 7,
          sizeMin: 0.1,
          sizeMax: 0.26,
          spread: opts.size * 0.7,
          upwardBias: 1.2,
          gravity: 5,
          lifeMin: 0.12,
          lifeMax: 0.28,
          colors: [0xffffff, 0xfacc15, 0xf97316, 0xef4444],
        });
      };
    } else if (opts.shape === 'foxfire') {
      const grp = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(opts.size * 0.72, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      const aura = new THREE.Mesh(
        new THREE.IcosahedronGeometry(opts.size * 1.15, 1),
        new THREE.MeshBasicMaterial({
          color: 0x00f2ff,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
        }),
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(opts.size * 1.35, opts.size * 0.14, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
      );
      ring.name = 'auraRing';
      grp.add(core, aura, ring);
      mesh = grp;
      mat.dispose();

      onUpdate = (p, dt) => {
        const r = p.mesh.getObjectByName('auraRing');
        if (r) r.rotation.z += dt * 12;
        this.spawnFireParticles(p.mesh.position, 3, {
          speedMin: 1,
          speedMax: 5,
          sizeMin: 0.12,
          sizeMax: 0.28,
          spread: opts.size * 0.85,
          upwardBias: 1.8,
          gravity: 1.5,
          lifeMin: 0.16,
          lifeMax: 0.34,
          colors: [0xffffff, 0x00f2ff, 0x67e8f9, 0xa855f7],
        });
      };
    } else if (opts.shape === 'airring') {
      const grp = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(opts.size * 1.25, opts.size * 0.22, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.92 }),
      );
      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(opts.size * 0.85, opts.size * 0.12, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }),
      );
      grp.add(ring, inner);
      mesh = grp;
      mat.dispose();
    } else if (opts.shape === 'mochifist') {
      const grp = new THREE.Group();
      const fist = new THREE.Mesh(
        new THREE.BoxGeometry(opts.size * 1.6, opts.size * 1.6, opts.size * 2.0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xbae6fd,
          emissiveIntensity: 0.95,
          roughness: 0.2,
        }),
      );
      const fireRing = new THREE.Mesh(
        new THREE.TorusGeometry(opts.size * 1.4, opts.size * 0.18, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 }),
      );
      grp.add(fist, fireRing);
      mesh = grp;
      mat.dispose();
    } else if (opts.shape === 'beamhead') {
      // Multi-layer Spiral Fire Beam: White hot core + 2 counter-rotating red/orange spiral shells + head orb
      const grp = new THREE.Group();
      const beamLen = opts.size * 9.5;

      // 1. Bright glowing white core
      const coreGeo = new THREE.CylinderGeometry(opts.size * 0.42, opts.size * 0.34, beamLen * 1.04, 10);
      coreGeo.rotateX(Math.PI / 2);
      const coreMesh = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }),
      );
      coreMesh.position.z = -beamLen * 0.45;

      // 2. Outer crimson-red sheath
      const outerGeo = new THREE.CylinderGeometry(opts.size * 0.98, opts.size * 0.72, beamLen, 12, 1, true);
      outerGeo.rotateX(Math.PI / 2);
      const outerMesh = new THREE.Mesh(
        outerGeo,
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.56,
          side: THREE.DoubleSide,
        }),
      );
      outerMesh.position.z = -beamLen * 0.45;

      // 3. Spiral Shell Layer 1 (vivid orange helix)
      const spiral1 = new THREE.Mesh(
        createHelixTubeGeometry(beamLen, opts.size * 1.05, opts.size * 0.16, 2.5, 0, 1),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 }),
      );
      spiral1.position.z = -beamLen * 0.45;
      spiral1.name = 'spiral1';

      // 4. Spiral Shell Layer 2 (deep crimson counter-helix)
      const spiral2 = new THREE.Mesh(
        createHelixTubeGeometry(beamLen, opts.size * 1.24, opts.size * 0.14, 2.5, Math.PI, -1),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }),
      );
      spiral2.position.z = -beamLen * 0.45;
      spiral2.name = 'spiral2';

      // 5. Blazing Fireball Head & Shock Halo
      const headOrb = new THREE.Mesh(
        new THREE.SphereGeometry(opts.size * 1.15, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(opts.size * 1.4, opts.size * 0.18, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      auraRing.name = 'auraRing';

      grp.add(coreMesh, outerMesh, spiral1, spiral2, headOrb, auraRing);
      mesh = grp;

      onUpdate = (p, dt) => {
        const s1 = p.mesh.getObjectByName('spiral1');
        const s2 = p.mesh.getObjectByName('spiral2');
        const ring = p.mesh.getObjectByName('auraRing');
        if (s1) s1.rotation.z += dt * 16;
        if (s2) s2.rotation.z -= dt * 13;
        if (ring) ring.rotation.z += dt * 10;
        this.spawnFireParticles(p.mesh.position, 4, {
          speedMin: 2,
          speedMax: 9,
          sizeMin: 0.14,
          sizeMax: 0.34 * Math.min(2, opts.size),
          spread: opts.size * 1.2,
          upwardBias: 2,
          gravity: 4,
          lifeMin: 0.18,
          lifeMax: 0.38,
        });
      };
    } else if (opts.shape === 'flamebolt') {
      const grp = new THREE.Group();
      const dot = new THREE.Mesh(this.sharedBoltTipGeo, this.sharedBoltTipMat);
      dot.userData.sharedAsset = true;
      dot.position.z = 1.6;
      const core = new THREE.Mesh(this.sharedBoltCoreGeo, this.sharedBoltCoreMat);
      core.userData.sharedAsset = true;
      const aura = new THREE.Mesh(this.sharedBoltAuraGeo, this.sharedBoltAuraMat);
      aura.userData.sharedAsset = true;
      grp.add(dot, core, aura);
      grp.scale.setScalar(opts.size);
      mesh = grp;
      mat.dispose();
    } else if (opts.shape === 'crescent') {
      const g = new THREE.TorusGeometry(opts.size * 1.6, opts.size * 0.25, 6, 16, Math.PI);
      mesh = new THREE.Mesh(g, mat);
      mesh.rotation.z = Math.PI / 2;
    } else if (opts.shape === 'bird') {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(opts.size * 0.7, opts.size * 2.8, 6), mat);
      body.rotation.x = Math.PI / 2;
      const wings = new THREE.Mesh(new THREE.BoxGeometry(opts.size * 4.2, 0.16, opts.size * 1.2), mat);
      grp.add(body, wings);
      mesh = grp;
    } else if (opts.shape === 'dragon') {
      const grp = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(opts.size * (1.2 - i * 0.15), opts.size * 0.9, opts.size * 1.3),
          mat,
        );
        seg.position.z = -i * opts.size * 1.1;
        grp.add(seg);
      }
      mesh = grp;
    } else if (opts.shape === 'donut') {
      mesh = new THREE.Mesh(new THREE.TorusGeometry(opts.size * 0.9, opts.size * 0.38, 8, 16), mat);
    } else if (opts.shape === 'fist') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(opts.size * 1.5, opts.size * 1.5, opts.size * 1.8), mat);
    } else {
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(opts.size, 1), mat);
    }

    mesh.position.copy(opts.origin);
    if (opts.velocity.lengthSq() > 0.01) {
      const target = opts.origin.clone().add(opts.velocity);
      mesh.lookAt(target);
    }
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      prevPos: opts.origin.clone(),
      velocity: opts.velocity.clone(),
      life: opts.life ?? 1.4,
      maxLife: opts.life ?? 1.4,
      radius: opts.radius ?? opts.size * 1.8,
      damage: opts.damage,
      skillName: opts.skillName,
      color: opts.color,
      gravity: opts.gravity ?? 0,
      piercing: opts.piercing ?? false,
      hitIds: new Set<string>(),
      freezeDuration: opts.freezeDuration,
      knockback: opts.knockback ?? 8,
      knockup: opts.knockup ?? 0,
      explodeRadius: opts.explodeRadius,
      shakeStrength: opts.shakeStrength,
      trackPointLight: opts.trackPointLight,
      homingSpeed: opts.homingSpeed,
      homingTurnRate: opts.homingTurnRate,
      homingTargetFn: opts.homingTargetFn,
      onDetonate: opts.onDetonate,
      onUpdate,
    });
  }

  public removeProjectile(index: number): void {
    const p = this.projectiles[index];
    if (!p) return;
    this.disposeObject(p.mesh);
    this.projectiles.splice(index, 1);
  }

  public spawnLevelUpPillar(pos: THREE.Vector3): void {
    this.spawnPillar(pos, 0xfacc15, 2.2, 34, 1.35);
    this.spawnRingWave(pos, 0xfef08a, 1.2, 10.5, 0.95);
    this.spawnRingWave(pos, 0xf59e0b, 0.8, 7.5, 0.7);
    this.spawnFireParticles(pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 22, {
      speedMin: 5,
      speedMax: 16,
      spread: 2.2,
      upwardBias: 14,
      gravity: 4,
      colors: [0xffffff, 0xfef08a, 0xfacc15, 0xf59e0b],
    });
  }

  public spawnSkyJumpRing(pos: THREE.Vector3): void {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.05, 18),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      }),
    );
    ring.position.set(pos.x, pos.y + 0.12, pos.z);
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);
    this.effects.push({
      mesh: ring,
      life: 0.34,
      maxLife: 0.34,
      scaleStart: 0.7,
      scaleEnd: 2.8,
      riseSpeed: -0.6,
      spinSpeed: 0,
      initialOpacity: 0.88,
    });
  }

  public spawnWaterLaserBeam(origin: THREE.Vector3, target: THREE.Vector3, isWarning: boolean, radius = 1.6, duration = 0.65): void {
    const dir = target.clone().sub(origin);
    const len = Math.max(4, dir.length());
    const mid = origin.clone().addScaledVector(dir.normalize(), len * 0.5);
    const grp = new THREE.Group();
    grp.position.copy(mid);
    grp.lookAt(target);

    const beamGeo = new THREE.CylinderGeometry(isWarning ? 0.35 : radius, isWarning ? 0.35 : radius * 1.25, len, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const outer = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: isWarning ? 0xef4444 : 0x06b6d4,
        transparent: true,
        opacity: isWarning ? 0.65 : 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    grp.add(outer);

    if (!isWarning) {
      const coreGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.48, len, 8);
      coreGeo.rotateX(Math.PI / 2);
      const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
      grp.add(core);
    }

    this.scene.add(grp);
    this.effects.push({
      mesh: grp,
      life: duration,
      maxLife: duration,
      scaleStart: 1.0,
      scaleEnd: isWarning ? 0.85 : 1.12,
      riseSpeed: 0,
      spinSpeed: 0,
      initialOpacity: isWarning ? 0.65 : 0.85,
    });
  }

  public spawnWaterTornadoColumn(pos: THREE.Vector3, duration = 4.0): void {
    const grp = new THREE.Group();
    grp.position.copy(pos);
    const h = 24;
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 1.8, h, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outer.position.y = h * 0.5;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.35, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.2;
    grp.add(outer, ring);
    this.scene.add(grp);

    this.effects.push({
      mesh: grp,
      life: duration,
      maxLife: duration,
      scaleStart: 0.85,
      scaleEnd: 1.05,
      riseSpeed: 0,
      spinSpeed: 8.5,
      initialOpacity: 0.72,
    });
  }

  public spawnRaceAuraBurst(pos: THREE.Vector3, colorHex: number, isPillar = false): void {
    this.spawnRingWave(pos, colorHex, 1.2, 9.5, 0.65);
    this.spawnSphereBurst(pos.clone().add(new THREE.Vector3(0, 1.8, 0)), colorHex, 0.8, 5.5, 0.5);
    if (isPillar) {
      this.spawnPillar(pos, colorHex, 2.4, 24, 1.0);
    }
  }

  public update(dt: number): void {
    // 1. Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.prevPos.copy(p.mesh.position);

      if (p.homingTargetFn) {
        const tgt = p.homingTargetFn(p.mesh.position);
        if (tgt) {
          _dir.subVectors(tgt, p.mesh.position);
          if (_dir.lengthSq() > 0.01) {
            _dir.normalize();
            const spd = p.homingSpeed ?? p.velocity.length();
            const desiredVel = _dir.multiplyScalar(spd);
            p.velocity.lerp(desiredVel, Math.min(1, dt * (p.homingTurnRate ?? 6.5)));
            p.mesh.lookAt(p.mesh.position.clone().add(p.velocity));
          }
        }
      }

      p.velocity.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.onUpdate?.(p, dt);

      if (p.life <= 0) {
        if (p.explodeRadius) {
          this.spawnSphereBurst(p.mesh.position, p.color, 1, p.explodeRadius * 0.85, 0.35);
        }
        p.onDetonate?.(p.mesh.position);
        this.removeProjectile(i);
      }
    }

    // 2. Update transient effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.disposeObject(fx.mesh);
        this.effects.splice(i, 1);
        continue;
      }
      const t = 1 - fx.life / fx.maxLife;
      const sc = THREE.MathUtils.lerp(fx.scaleStart, fx.scaleEnd, t);
      fx.mesh.scale.setScalar(sc);
      fx.mesh.position.y += fx.riseSpeed * dt;
      fx.mesh.rotation.y += fx.spinSpeed * dt;
      fx.onUpdate?.(dt, t);

      fx.mesh.traverse((child) => {
        if ((child instanceof THREE.Mesh || child instanceof THREE.Sprite) && child.material instanceof THREE.Material) {
          if ('opacity' in child.material) {
            (child.material as THREE.MeshBasicMaterial).opacity = fx.initialOpacity * (1 - t);
          }
        }
      });
    }

    // 3. Update GPU-instanced particles (max 150)
    let anyParticleActive = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleActive = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.particleMesh.setMatrixAt(i, _zeroMat);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(Math.max(0, 1 - dt * 1.4));
      p.pos.addScaledVector(p.vel, dt);

      const s = p.size * (p.life / p.maxLife);
      _quat.setFromAxisAngle(_up, p.life * 6);
      _scale.setScalar(Math.max(0.01, s));
      _mat4.compose(p.pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyParticleActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private disposeObject(obj: THREE.Object3D): void {
    this.scene.remove(obj);
    obj.traverse((child) => {
      if (child instanceof THREE.Sprite) {
        child.material?.dispose();
        return;
      }
      if (child instanceof THREE.Mesh) {
        if (child.userData.sharedAsset) return;
        if (!child.userData.sharedGeo) {
          child.geometry?.dispose();
        }
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material?.dispose();
        }
      }
    });
  }

  public disposeAll(): void {
    for (const p of this.projectiles) this.disposeObject(p.mesh);
    for (const fx of this.effects) this.disposeObject(fx.mesh);
    this.projectiles = [];
    this.effects = [];
    this.scene.remove(this.particleMesh);
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.sharedBoltCoreGeo.dispose();
    this.sharedBoltCoreMat.dispose();
    this.sharedBoltAuraGeo.dispose();
    this.sharedBoltAuraMat.dispose();
    this.sharedBoltTipGeo.dispose();
    this.sharedBoltTipMat.dispose();
    this.sharedSmokePlumeGeo.dispose();
    this.sharedPlumeBurstGeo.dispose();
  }
}
