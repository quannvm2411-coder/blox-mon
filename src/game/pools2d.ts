export interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  sizeStart: number;
  sizeEnd: number;
  color: string;
  alpha: number;
  shape: 'circle' | 'spark' | 'slash' | 'square';
  rotation: number;
  rotSpeed: number;
  drag: number;
}

export class ParticlePool {
  public readonly items: PooledParticle[];
  public activeCount = 0;

  constructor(capacity = 900) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      sizeStart: 4,
      sizeEnd: 0,
      color: '#ffffff',
      alpha: 1,
      shape: 'circle',
      rotation: 0,
      rotSpeed: 0,
      drag: 0.94,
    }));
  }

  public spawn(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    sizeStart: number;
    sizeEnd?: number;
    color: string;
    alpha?: number;
    shape?: PooledParticle['shape'];
    rotation?: number;
    rotSpeed?: number;
    drag?: number;
  }): void {
    if (this.activeCount >= this.items.length) return;
    const p = this.items[this.activeCount++];
    p.active = true;
    p.x = opts.x;
    p.y = opts.y;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.life = opts.life;
    p.maxLife = opts.life;
    p.sizeStart = opts.sizeStart;
    p.sizeEnd = opts.sizeEnd ?? 0;
    p.color = opts.color;
    p.alpha = opts.alpha ?? 1;
    p.shape = opts.shape ?? 'circle';
    p.rotation = opts.rotation ?? 0;
    p.rotSpeed = opts.rotSpeed ?? 0;
    p.drag = opts.drag ?? 0.92;
  }

  public spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speedMin = 60,
    speedMax = 260,
    sizeStart = 6,
    life = 0.45,
    shape: PooledParticle['shape'] = 'circle',
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.spawn({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: life * (0.7 + Math.random() * 0.6),
        sizeStart: sizeStart * (0.7 + Math.random() * 0.6),
        sizeEnd: 0.5,
        color,
        shape,
        rotation: ang,
        rotSpeed: (Math.random() - 0.5) * 6,
      });
    }
  }

  public update(dt: number): void {
    const damp = Math.pow(0.08, dt);
    let i = 0;
    while (i < this.activeCount) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.activeCount--;
        if (i < this.activeCount) {
          const last = this.items[this.activeCount];
          this.items[this.activeCount] = p;
          this.items[i] = last;
        }
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const dragFactor = p.drag < 0.99 ? Math.max(damp, p.drag) : 1;
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.rotation += p.rotSpeed * dt;
      i++;
    }
  }
}

export interface PooledShockwave {
  active: boolean;
  x: number;
  y: number;
  radiusStart: number;
  radiusEnd: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
  fillAlpha: number;
  kind: 'ring' | 'pillar' | 'crack' | 'slash_arc' | 'portal';
  angle: number;
  arcSpread: number;
}

export class ShockwavePool {
  public readonly items: PooledShockwave[];
  public activeCount = 0;

  constructor(capacity = 96) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      radiusStart: 10,
      radiusEnd: 100,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      lineWidth: 4,
      fillAlpha: 0,
      kind: 'ring',
      angle: 0,
      arcSpread: Math.PI * 0.7,
    }));
  }

  public spawn(opts: {
    x: number;
    y: number;
    radiusStart: number;
    radiusEnd: number;
    life: number;
    color: string;
    lineWidth?: number;
    fillAlpha?: number;
    kind?: PooledShockwave['kind'];
    angle?: number;
    arcSpread?: number;
  }): void {
    if (this.activeCount >= this.items.length) return;
    const s = this.items[this.activeCount++];
    s.active = true;
    s.x = opts.x;
    s.y = opts.y;
    s.radiusStart = opts.radiusStart;
    s.radiusEnd = opts.radiusEnd;
    s.life = opts.life;
    s.maxLife = opts.life;
    s.color = opts.color;
    s.lineWidth = opts.lineWidth ?? 4;
    s.fillAlpha = opts.fillAlpha ?? 0.14;
    s.kind = opts.kind ?? 'ring';
    s.angle = opts.angle ?? 0;
    s.arcSpread = opts.arcSpread ?? Math.PI * 0.75;
  }

  public update(dt: number): void {
    let i = 0;
    while (i < this.activeCount) {
      const s = this.items[i];
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.activeCount--;
        if (i < this.activeCount) {
          const last = this.items[this.activeCount];
          this.items[this.activeCount] = s;
          this.items[i] = last;
        }
        continue;
      }
      i++;
    }
  }
}

export interface PooledFloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  fontSize: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

export class FloatingTextPool {
  public readonly items: PooledFloatingText[];
  public activeCount = 0;

  constructor(capacity = 180) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -60,
      text: '',
      color: '#ffffff',
      fontSize: 16,
      life: 0,
      maxLife: 0.9,
      isCrit: false,
    }));
  }

  public spawn(opts: {
    x: number;
    y: number;
    text: string;
    color: string;
    fontSize?: number;
    life?: number;
    vy?: number;
    isCrit?: boolean;
  }): void {
    if (this.activeCount >= this.items.length) return;
    const t = this.items[this.activeCount++];
    t.active = true;
    t.x = opts.x + (Math.random() - 0.5) * 24;
    t.y = opts.y + (Math.random() - 0.5) * 14;
    t.vy = opts.vy ?? -65;
    t.text = opts.text;
    t.color = opts.color;
    t.fontSize = opts.fontSize ?? (opts.isCrit ? 22 : 16);
    t.life = opts.life ?? 0.85;
    t.maxLife = t.life;
    t.isCrit = opts.isCrit ?? false;
  }

  public update(dt: number): void {
    let i = 0;
    while (i < this.activeCount) {
      const t = this.items[i];
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        this.activeCount--;
        if (i < this.activeCount) {
          const last = this.items[this.activeCount];
          this.items[this.activeCount] = t;
          this.items[i] = last;
        }
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
      i++;
    }
  }
}

export type ProjectileShape =
  | 'leopard_head'
  | 'kitsune_head'
  | 'kitsune_slash'
  | 'mochi_fist'
  | 'soul_note'
  | 'kabucha_fire'
  | 'acid_glob'
  | 'enemy_fire'
  | 'enemy_laser'
  | 'seabeast_orb';

export interface PooledProjectile {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  speed: number;
  radius: number;
  damage: number;
  color: string;
  glowColor: string;
  shape: ProjectileShape;
  life: number;
  maxLife: number;
  piercing: boolean;
  homing: boolean;
  explodeRadius: number;
  knockback: number;
  burnDuration: number;
  slowDuration: number;
  stunDuration: number;
  armorBreakDuration: number;
  isCrit: boolean;
  hitIds: Set<string>;
  onExplodeKind?: 'none' | 'leopard_aoe' | 'mochi_haki' | 'kitsune_fire' | 'acid_pool' | 'kabucha_boom';
}

export class ProjectilePool {
  public readonly items: PooledProjectile[];
  public activeCount = 0;

  constructor(capacity = 200) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      fromPlayer: true,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      vx: 0,
      vy: 0,
      speed: 0,
      radius: 14,
      damage: 0,
      color: '#ffffff',
      glowColor: '#ffffff',
      shape: 'leopard_head',
      life: 0,
      maxLife: 1,
      piercing: false,
      homing: false,
      explodeRadius: 0,
      knockback: 0,
      burnDuration: 0,
      slowDuration: 0,
      stunDuration: 0,
      armorBreakDuration: 0,
      isCrit: false,
      hitIds: new Set<string>(),
      onExplodeKind: 'none',
    }));
  }

  public spawn(opts: {
    fromPlayer: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    damage: number;
    color: string;
    glowColor: string;
    shape: ProjectileShape;
    life: number;
    piercing?: boolean;
    homing?: boolean;
    explodeRadius?: number;
    knockback?: number;
    burnDuration?: number;
    slowDuration?: number;
    stunDuration?: number;
    armorBreakDuration?: number;
    isCrit?: boolean;
    onExplodeKind?: PooledProjectile['onExplodeKind'];
  }): void {
    if (this.activeCount >= this.items.length) return;
    const p = this.items[this.activeCount++];
    p.active = true;
    p.fromPlayer = opts.fromPlayer;
    p.x = opts.x;
    p.y = opts.y;
    p.startX = opts.x;
    p.startY = opts.y;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.speed = Math.hypot(opts.vx, opts.vy);
    p.radius = opts.radius;
    p.damage = opts.damage;
    p.color = opts.color;
    p.glowColor = opts.glowColor;
    p.shape = opts.shape;
    p.life = opts.life;
    p.maxLife = opts.life;
    p.piercing = opts.piercing ?? false;
    p.homing = opts.homing ?? false;
    p.explodeRadius = opts.explodeRadius ?? 0;
    p.knockback = opts.knockback ?? 0;
    p.burnDuration = opts.burnDuration ?? 0;
    p.slowDuration = opts.slowDuration ?? 0;
    p.stunDuration = opts.stunDuration ?? 0;
    p.armorBreakDuration = opts.armorBreakDuration ?? 0;
    p.isCrit = opts.isCrit ?? false;
    p.hitIds.clear();
    p.onExplodeKind = opts.onExplodeKind ?? 'none';
  }

  public removeAt(index: number): void {
    const p = this.items[index];
    p.active = false;
    this.activeCount--;
    if (index < this.activeCount) {
      const last = this.items[this.activeCount];
      this.items[this.activeCount] = p;
      this.items[index] = last;
    }
  }
}
