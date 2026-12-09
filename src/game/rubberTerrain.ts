import * as THREE from 'three';

const GRID_SEG = 52;
const FIELD_SIZE = 148;

/**
 * Pooled deformable vertex-displacement rubber ground mesh for Gear 6 [Z], [X], [C], [V], [F].
 * Uses a single pre-allocated PlaneGeometry and zero per-frame allocations.
 */
export class RubberTerrainField {
  public readonly mesh: THREE.Mesh;
  private readonly geo: THREE.PlaneGeometry;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colorAttr: THREE.BufferAttribute;
  private readonly baseXZ: Float32Array;
  private readonly mat: THREE.MeshStandardMaterial;

  private activeMode: 'none' | 'trench' | 'carpet' | 'walls' | 'craters' | 'ripple' = 'none';
  private center = new THREE.Vector3();
  private dir = new THREE.Vector3(0, 0, 1);
  private groundY = 2.4;
  private age = 0;
  private duration = 0;
  private normalThrottle = 0;
  private craters: Array<{ x: number; z: number; r: number; depth: number }> = [];
  private isErrorGrid = false;

  private readonly _pearl = new THREE.Color(0xf8faff);
  private readonly _lavender = new THREE.Color(0xd6bcfa);
  private readonly _crimson = new THREE.Color(0xe53e3e);
  private readonly _obsidian = new THREE.Color(0x0b0d13);
  private readonly _errorCyan = new THREE.Color(0x00f0ff);
  private readonly _errorRed = new THREE.Color(0xff003c);
  private readonly _tmpCol = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.geo = new THREE.PlaneGeometry(FIELD_SIZE, FIELD_SIZE, GRID_SEG, GRID_SEG);
    this.geo.rotateX(-Math.PI / 2);

    this.posAttr = this.geo.attributes.position as THREE.BufferAttribute;
    const vertCount = this.posAttr.count;
    this.baseXZ = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);

    for (let i = 0; i < vertCount; i++) {
      this.baseXZ[i * 2] = this.posAttr.getX(i);
      this.baseXZ[i * 2 + 1] = this.posAttr.getZ(i);
      colors[i * 3] = 0.97;
      colors[i * 3 + 1] = 0.98;
      colors[i * 3 + 2] = 1.0;
    }

    this.colorAttr = new THREE.BufferAttribute(colors, 3);
    this.geo.setAttribute('color', this.colorAttr);

    this.mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.14,
      emissive: 0x3b2667,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });

    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.visible = false;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  public isActive(): boolean {
    return this.activeMode !== 'none';
  }

  /**
   * [Z]: 60m long x 8m deep glowing Conqueror's Haki or Error 404 crater trench along forward direction.
   */
  public triggerTrench(origin: THREE.Vector3, dir: THREE.Vector3, groundY: number, isError = false): void {
    this.activeMode = 'trench';
    this.isErrorGrid = isError;
    this.center.copy(origin);
    this.dir.set(dir.x, 0, dir.z).normalize();
    if (this.dir.lengthSq() < 0.01) this.dir.set(0, 0, 1);
    this.groundY = groundY;
    this.age = 0;
    this.duration = 4.2;
    this.mat.emissive.setHex(isError ? 0x00f0ff : 0x3b2667);
    this.mat.emissiveIntensity = isError ? 0.62 : 0.42;
    this.mesh.position.set(origin.x, groundY + 0.08, origin.z);
    this.mesh.visible = true;
    this.applyDisplacement(0);
  }

  /**
   * [X]: 120m radius rubber world transformation with continuous 4s undulating sine waves.
   */
  public triggerCarpetWaves(center: THREE.Vector3, groundY: number, duration = 4.0, isError = false): void {
    this.activeMode = 'carpet';
    this.isErrorGrid = isError;
    this.center.copy(center);
    this.groundY = groundY;
    this.age = 0;
    this.duration = duration;
    this.mat.emissive.setHex(isError ? 0x00f0ff : 0x3b2667);
    this.mat.emissiveIntensity = isError ? 0.65 : 0.42;
    this.mesh.position.set(center.x, groundY + 0.1, center.z);
    this.mesh.visible = true;
    this.applyDisplacement(0);
  }

  /**
   * [C]: Twin undulating rubber terrain walls converging onto the center.
   */
  public triggerTerrainWalls(center: THREE.Vector3, dir: THREE.Vector3, groundY: number): void {
    this.activeMode = 'walls';
    this.center.copy(center);
    this.dir.set(dir.x, 0, dir.z).normalize();
    if (this.dir.lengthSq() < 0.01) this.dir.set(0, 0, 1);
    this.groundY = groundY;
    this.age = 0;
    this.duration = 2.6;
    this.mesh.position.set(center.x, groundY + 0.08, center.z);
    this.mesh.visible = true;
    this.applyDisplacement(0);
  }

  /**
   * [V]: Multi-crater rubber pit field under Bajrang Gun Rain.
   */
  public addBajrangCrater(worldPos: THREE.Vector3, groundY: number, radius = 16, depth = 6.2): void {
    if (this.activeMode !== 'craters') {
      this.activeMode = 'craters';
      this.center.copy(worldPos);
      this.groundY = groundY;
      this.craters.length = 0;
      this.mesh.position.set(worldPos.x, groundY + 0.08, worldPos.z);
    }
    this.age = 0;
    this.duration = 5.0;
    this.craters.push({
      x: worldPos.x - this.center.x,
      z: worldPos.z - this.center.z,
      r: radius,
      depth,
    });
    if (this.craters.length > 14) {
      this.craters.shift();
    }
    this.mesh.visible = true;
    this.applyDisplacement(0);
  }

  /**
   * [F]: Quick trailing rubber ripple wave behind White Dawn Rocket dash.
   */
  public triggerDashRipple(pos: THREE.Vector3, dir: THREE.Vector3, groundY: number): void {
    if (this.activeMode === 'carpet' || this.activeMode === 'craters') return;
    this.activeMode = 'ripple';
    this.center.copy(pos);
    this.dir.set(dir.x, 0, dir.z).normalize();
    if (this.dir.lengthSq() < 0.01) this.dir.set(0, 0, 1);
    this.groundY = groundY;
    this.age = 0;
    this.duration = 1.6;
    this.mesh.position.set(pos.x, groundY + 0.08, pos.z);
    this.mesh.visible = true;
    this.applyDisplacement(0);
  }

  public update(dt: number, tWorld: number): void {
    if (this.activeMode === 'none') return;
    this.age += dt;
    if (this.age >= this.duration) {
      this.activeMode = 'none';
      this.mesh.visible = false;
      return;
    }

    const fadeOut =
      this.age > this.duration - 0.65
        ? Math.max(0, (this.duration - this.age) / 0.65)
        : 1;
    this.mat.opacity = 0.92 * fadeOut;

    if (
      this.activeMode === 'carpet' ||
      this.activeMode === 'walls' ||
      this.activeMode === 'ripple' ||
      this.age < 0.38
    ) {
      this.applyDisplacement(tWorld);
    }
  }

  private applyDisplacement(tWorld: number): void {
    const count = this.posAttr.count;
    const fx = this.dir.x;
    const fz = this.dir.z;
    const rx = -fz;
    const rz = fx;
    const t = this.age;

    for (let i = 0; i < count; i++) {
      const lx = this.baseXZ[i * 2];
      const lz = this.baseXZ[i * 2 + 1];
      let y = 0;
      this._tmpCol.copy(this._pearl);

      if (this.activeMode === 'trench') {
        const along = lx * fx + lz * fz; // 0..60m trench
        const perp = Math.abs(lx * rx + lz * rz);
        const inLength = along >= -4 && along <= 60;
        if (inLength && perp < 14) {
          const endTaper =
            along < 2
              ? Math.max(0, (along + 4) / 6)
              : along > 52
                ? Math.max(0, (60 - along) / 8)
                : 1;
          const profile = Math.max(0, 1 - perp / 7.2);
          const rim = perp >= 5.0 && perp <= 12.5 ? Math.sin(((perp - 5.0) / 7.5) * Math.PI) : 0;
          const depth = profile * profile * 8.0 * endTaper;
          const crest = rim * 2.6 * endTaper;
          y = crest - depth;

          if (this.isErrorGrid) {
            if (depth > 2.0) {
              this._tmpCol.lerpColors(this._obsidian, this._errorRed, Math.min(1, depth / 7.5));
            } else {
              this._tmpCol.lerpColors(this._obsidian, this._errorCyan, 0.72);
            }
          } else if (depth > 2.2) {
            this._tmpCol.lerpColors(this._obsidian, this._crimson, Math.min(1, depth / 7.5));
          } else if (crest > 0.4) {
            this._tmpCol.lerpColors(this._lavender, this._pearl, 0.55);
          }
        } else if (this.isErrorGrid) {
          this._tmpCol.copy(this._obsidian);
        }
      } else if (this.activeMode === 'carpet') {
        const dist = Math.hypot(lx, lz);
        if (dist <= 64) {
          const edge = 1 - Math.min(1, dist / 64);
          const wave =
            Math.sin(dist * 0.24 - tWorld * 8.5) * 2.6 +
            Math.cos(lx * 0.14 + tWorld * 5.0) * 1.4;
          const lift = Math.min(1, t / 0.28);
          y = wave * edge * lift;
          if (this.isErrorGrid) {
            const isGridLine = Math.abs(lx % 12) < 2.2 || Math.abs(lz % 12) < 2.2;
            if (isGridLine) {
              this._tmpCol.lerpColors(this._errorCyan, this._errorRed, wave > 1.0 ? 0.75 : 0.1);
            } else {
              this._tmpCol.lerpColors(this._obsidian, this._errorCyan, Math.max(0.08, (wave + 3) / 14));
            }
          } else {
            this._tmpCol.lerpColors(this._lavender, this._pearl, (wave + 4) / 8);
          }
        }
      } else if (this.activeMode === 'walls') {
        const side = Math.abs(lx * rx + lz * rz);
        const along = Math.abs(lx * fx + lz * fz);
        if (along < 36) {
          const progress = Math.min(1, t / 0.9);
          const wallCenter = THREE.MathUtils.lerp(28, 3.5, progress);
          const wallDist = Math.abs(side - wallCenter);
          if (wallDist < 10) {
            const h = Math.cos((wallDist / 10) * Math.PI * 0.5);
            y = h * h * 11.5 * (1 - along / 40);
            this._tmpCol.lerpColors(this._lavender, this._crimson, h * 0.45);
          }
        }
      } else if (this.activeMode === 'craters') {
        let minY = 0;
        let maxRim = 0;
        for (let c = 0; c < this.craters.length; c++) {
          const cr = this.craters[c];
          const d = Math.hypot(lx - cr.x, lz - cr.z);
          if (d < cr.r * 1.35) {
            if (d < cr.r * 0.72) {
              const p = 1 - d / (cr.r * 0.72);
              minY = Math.min(minY, -cr.depth * p * p);
            } else {
              const rp = Math.sin(((d - cr.r * 0.72) / (cr.r * 0.63)) * Math.PI);
              maxRim = Math.max(maxRim, rp * 2.2);
            }
          }
        }
        y = minY + maxRim;
        if (minY < -1.5) {
          this._tmpCol.lerpColors(this._obsidian, this._crimson, Math.min(1, -minY / 5.5));
        } else if (maxRim > 0.4) {
          this._tmpCol.copy(this._lavender);
        }
      } else if (this.activeMode === 'ripple') {
        const dist = Math.hypot(lx, lz);
        if (dist < 28) {
          const fade = 1 - dist / 28;
          y = Math.sin(dist * 0.55 - t * 14) * 1.45 * fade;
          this._tmpCol.lerpColors(this._lavender, this._pearl, 0.65);
        }
      }

      this.posAttr.setY(i, y);
      this.colorAttr.setXYZ(i, this._tmpCol.r, this._tmpCol.g, this._tmpCol.b);
    }

    this.posAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;

    this.normalThrottle++;
    if (this.normalThrottle % 2 === 0 || this.age === 0) {
      this.geo.computeVertexNormals();
    }
  }

  public dispose(): void {
    this.mesh.parent?.remove(this.mesh);
    this.geo.dispose();
    this.mat.dispose();
  }
}
