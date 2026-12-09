import {
  ENEMY_DEFS_2D,
  FRUITS_2D,
  GUNS_2D,
  ISLANDS_2D,
  MAX_LEVEL,
  NPCS_2D,
  RACES_2D,
  WORLD_HALF_SIZE,
  expForLevel2D,
} from '../data/sea4Data';
import {
  ActiveQuest2D,
  BossHudInfo,
  EnemyDef,
  Faction,
  FruitId,
  GunId,
  HudSnapshot,
  IslandId,
  NpcDef,
  RaidTheme,
  SaveData2D,
  SkillKey,
  WeaponSlot,
} from '../types/game2d';
import {
  FloatingTextPool,
  ParticlePool,
  ProjectilePool,
  ShockwavePool,
} from './pools2d';
import { sound2D } from './sound2d';

interface ActiveEnemy {
  id: string;
  def: EnemyDef;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackCd: number;
  specialCd: number;
  burnTimer: number;
  burnDps: number;
  slowTimer: number;
  stunTimer: number;
  armorBreakTimer: number;
  airborneTimer: number;
  facing: number;
  animT: number;
  isRaidMob: boolean;
}

interface SeaBeastEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  orbitAngle: number;
  orbitDist: number;
  aiTimer: number;
  attackPhase: number; // 0: roar, 1: laser, 2: tornadoes
  laserWarnTimer: number;
  laserAimAngle: number;
  hurtFlash: number;
}

interface GroundZone {
  kind: 'kitsune_fire' | 'mochi_puddle' | 'leopard_fire' | 'acid_pool' | 'soul_circle';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickAccum: number;
  dps: number;
  color: string;
  lightning: boolean;
}

interface ActiveTornado {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  fromPlayer: boolean;
  damage: number;
  color: string;
  tickAccum: number;
}

interface DelayedStrike {
  kind: 'thunder_sky' | 'kitsune_pillar' | 'mochi_sky_fist' | 'portal_fist';
  x: number;
  y: number;
  delay: number;
  radius: number;
  damage: number;
  color: string;
  fromPlayer: boolean;
  angle: number;
}

interface AfterimageGhost {
  x: number;
  y: number;
  facing: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface EngineCallbacks {
  onSaveUpdate: (updater: (prev: SaveData2D) => SaveData2D) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
  onOpenNpc: (npc: NpcDef) => void;
  onToggleModal: (modal: 'stats' | 'backpack' | 'menu') => void;
}

const RAID_ARENA_X = -2450;
const RAID_ARENA_Y = 1850;
const RAID_ARENA_RADIUS = 440;

export class Sea4CanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveData2D;
  private cb: EngineCallbacks;

  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private paused = false;
  private hudEmitAccum = 0;

  // Viewport & Camera
  private viewW = 1280;
  private viewH = 720;
  private camX = 0;
  private camY = 0;
  private shakeMag = 0;

  // Input
  private keys = new Set<string>();
  private mouseScreenX = 640;
  private mouseScreenY = 360;
  private mouseWorldX = 0;
  private mouseWorldY = 0;
  private mouseDown = false;
  private shiftLock = false;

  // Player state
  private px = 0;
  private py = 40;
  private pvx = 0;
  private pvy = 0;
  private facing = 0;
  private hp = 1000;
  private maxHp = 1000;
  private energy = 1000;
  private maxEnergy = 1000;
  private weaponSlot: WeaponSlot = 1;
  private inBoat = false;
  private waterDamageAccum = 0;

  // Combat & Skills
  private m1Combo = 0;
  private m1Cd = 0;
  private swingTimer = 0;
  private swingAngle = 0;
  private dashCd = 0;
  private dashTimer = 0;
  private dashDirX = 1;
  private dashDirY = 0;

  private skillCd: Record<SkillKey, number> = { Z: 0, X: 0, C: 0, V: 0, F: 0 };
  private skillMaxCd: Record<SkillKey, number> = { Z: 5, X: 7, C: 10, V: 2, F: 3 };
  private gunCd: Record<'Z' | 'X', number> = { Z: 0, X: 0 };
  private gunMaxCd: Record<'Z' | 'X', number> = { Z: 5.5, X: 8 };
  private raceV3Cd = 0;
  private raceV3MaxCd = 20;
  private raceV3Active = 0;
  private raceV3Tick = 0;

  // Fruit Special Forms & Meters
  private furyMeter = 0; // 0..100 for Leopard / Kitsune (3 tails = 100)
  private isLeopardForm = false;
  private isKitsuneForm = false;
  private isBuddhaForm = false;
  private isRollerDonut = false;
  private isBurningWheel = false;
  private burningWheelTimer = 0;
  private burningWheelTick = 0;
  private leopardInvisibleTimer = 0;

  private activeLeopardC: {
    active: boolean;
    x: number;
    y: number;
    timer: number;
    duration: number;
    ticksDone: number;
    totalTicks: number;
    damage: number;
    transformed: boolean;
  } = {
    active: false,
    x: 0,
    y: 0,
    timer: 0,
    duration: 0.85,
    ticksDone: 0,
    totalTicks: 6,
    damage: 0,
    transformed: false,
  };

  private activeKitsuneCharge: {
    active: boolean;
    timer: number;
    targetX: number;
    targetY: number;
    damage: number;
    transformed: boolean;
  } = { active: false, timer: 0, targetX: 0, targetY: 0, damage: 0, transformed: false };

  private activeBuddhaCCharge: {
    active: boolean;
    timer: number;
    damage: number;
  } = { active: false, timer: 0, damage: 0 };

  private activeDashAttack: {
    active: boolean;
    kind: 'leopard_f' | 'kitsune_f' | 'buddha_f';
    timer: number;
    dirX: number;
    dirY: number;
    speed: number;
    damage: number;
    hitIds: Set<string>;
  } = {
    active: false,
    kind: 'leopard_f',
    timer: 0,
    dirX: 1,
    dirY: 0,
    speed: 900,
    damage: 0,
    hitIds: new Set(),
  };

  // World entities
  private enemies: ActiveEnemy[] = [];
  private seaBeasts: SeaBeastEntity[] = [];
  private seaDangerTimer = 0;
  private seaEventActive = false;
  private groundZones: GroundZone[] = [];
  private tornadoes: ActiveTornado[] = [];
  private delayedStrikes: DelayedStrike[] = [];
  private afterimages: AfterimageGhost[] = [];

  // Raid state
  private raidState: {
    active: boolean;
    theme: RaidTheme;
    wave: number;
    maxWaves: number;
    spawnTimer: number;
  } | null = null;

  // Object Pools (60 FPS)
  private particles = new ParticlePool(950);
  private shockwaves = new ShockwavePool(110);
  private floatingTexts = new FloatingTextPool(180);
  private projectiles = new ProjectilePool(220);

  constructor(canvas: HTMLCanvasElement, initialSave: SaveData2D, cb: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;
    this.save = initialSave;
    this.cb = cb;

    this.recomputeVitals(true);
    this.spawnWorldEnemies();
    this.attachEvents();
    this.handleResize();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public syncSave(next: SaveData2D): void {
    const oldFruit = this.save.equippedFruit;
    const oldStats = this.save.stats;
    this.save = next;
    sound2D.muted = next.muted;

    if (oldFruit !== next.equippedFruit) {
      this.resetForms();
      this.furyMeter = 0;
    }
    if (
      oldStats.defense !== next.stats.defense ||
      oldStats.melee !== next.stats.melee
    ) {
      this.recomputeVitals(false);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.mouseDown = false;
    }
  }

  public setWeaponSlot(slot: WeaponSlot): void {
    this.weaponSlot = slot;
    this.emitHud();
  }

  public toggleShiftLock(): void {
    this.shiftLock = !this.shiftLock;
    this.cb.onToast(this.shiftLock ? 'Shift-Lock: BẬT (Khóa tâm chuột)' : 'Shift-Lock: TẮT', 'info');
    this.emitHud();
  }

  public toggleBoat(): void {
    if (!this.save.hasBoat) {
      this.cb.onToast('Bạn chưa có Thuyền! Hãy ghé NPC Bến Cảng ở Đảo Trung Tâm.', 'warn');
      return;
    }
    if (!this.inBoat && this.isOnAnyLand(this.px, this.py)) {
      // Allow spawning boat near water or moving toward coast
      const nearest = this.getNearestIsland(this.px, this.py);
      const ang = Math.atan2(this.py - nearest.y, this.px - nearest.x);
      this.px = nearest.x + Math.cos(ang) * (nearest.radius + 36);
      this.py = nearest.y + Math.sin(ang) * (nearest.radius + 36);
    }
    this.inBoat = !this.inBoat;
    if (this.inBoat) {
      this.isRollerDonut = false;
      this.isBurningWheel = false;
    }
    sound2D.playDash();
    this.emitHud();
  }

  public teleportToIsland(islandId: IslandId): void {
    if (islandId === 'laugh_tale' && !this.save.laughTaleUnlocked) {
      this.cb.onToast(
        'Đảo Laugh Tale đang bị Kết Giới khóa! Hãy hạ 3 Sea Beast (3.000.000 HP) ngoài biển sâu để mở khóa.',
        'warn',
      );
      return;
    }
    const isl = ISLANDS_2D.find((i) => i.id === islandId);
    if (!isl) return;
    this.inBoat = false;
    this.px = isl.x;
    this.py = isl.y + (isl.id === 'central' ? 40 : 120);
    this.pvx = 0;
    this.pvy = 0;
    this.shockwaves.spawn({
      x: this.px,
      y: this.py,
      radiusStart: 12,
      radiusEnd: 110,
      life: 0.45,
      color: isl.themeColor,
      lineWidth: 5,
    });
    sound2D.playDash();
    this.cb.onToast(`Đã dịch chuyển đến ${isl.name}!`, 'success');
    this.emitHud();
  }

  public summonSeaEvent(): void {
    if (this.seaEventActive) {
      this.cb.onToast('Sự kiện 3 Sea Beast đang diễn ra!', 'warn');
      return;
    }
    // Move player slightly into deep water if currently on land
    if (this.isOnAnyLand(this.px, this.py)) {
      this.px = 900;
      this.py = 950;
      if (!this.inBoat && !this.canWalkOnWater()) {
        this.inBoat = true;
      }
    }
    this.startSeaEvent();
  }

  public startRaid(theme: RaidTheme): void {
    this.inBoat = false;
    this.resetForms();
    this.px = RAID_ARENA_X;
    this.py = RAID_ARENA_Y + 120;
    this.pvx = 0;
    this.pvy = 0;
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;

    // Clear existing raid mobs
    this.enemies = this.enemies.filter((e) => !e.isRaidMob);

    this.raidState = {
      active: true,
      theme,
      wave: 1,
      maxWaves: 5,
      spawnTimer: 0,
    };
    this.spawnRaidWave(1, theme);
    sound2D.playRoar();
    this.shockwaves.spawn({
      x: this.px,
      y: this.py,
      radiusStart: 15,
      radiusEnd: 140,
      life: 0.55,
      color: '#a855f7',
      lineWidth: 6,
    });
    this.cb.onToast(`PHÓ BẢN RAID (${theme.toUpperCase()}) BẮT ĐẦU! Vượt 5 đợt quái để nhận Fragments!`, 'success');
    this.emitHud();
  }

  public exitRaid(): void {
    if (!this.raidState) return;
    this.raidState = null;
    this.enemies = this.enemies.filter((e) => !e.isRaidMob);
    this.px = 0;
    this.py = 40;
    this.cb.onToast('Đã rời khỏi Phó Bản Raid!', 'info');
    this.emitHud();
  }

  public interactNearestNpc(): void {
    const npc = this.findNearbyNpc();
    if (npc) {
      this.cb.onOpenNpc(npc);
    }
  }

  public triggerSkill(key: SkillKey): void {
    if (this.paused || this.inBoat) return;

    if (this.weaponSlot === 2) {
      if (key === 'Z' || key === 'X') {
        this.executeGunSkill(key);
      }
      return;
    }

    const fruitId = this.save.equippedFruit;
    const fruit = FRUITS_2D[fruitId];
    const meta = fruit.skills.find((s) => s.key === key);
    if (!meta) return;

    // Toggle Transformation checks first
    if (key === 'V' && fruitId === 'leopard') {
      if (this.isLeopardForm) {
        this.isLeopardForm = false;
        this.cb.onToast('Đã thu hồi dạng Báo Đốm!', 'info');
        this.emitHud();
        return;
      }
      if (this.furyMeter < 100) {
        this.cb.onToast(`Cần 100% Nộ để hóa Báo Đốm! (Hiện tại: ${Math.floor(this.furyMeter)}%)`, 'warn');
        return;
      }
    }

    if (key === 'V' && fruitId === 'kitsune') {
      if (this.isKitsuneForm) {
        this.isKitsuneForm = false;
        this.cb.onToast('Đã thu hồi dạng Cửu Vĩ Hồ!', 'info');
        this.emitHud();
        return;
      }
      if (this.furyMeter < 100) {
        const tails = Math.floor(this.furyMeter / 33.3);
        this.cb.onToast(`Cần đủ 3 Đuôi Nộ để hóa Cửu Vĩ Hồ! (Hiện tại: ${tails}/3 đuôi)`, 'warn');
        return;
      }
    }

    if (key === 'V' && fruitId === 'buddha') {
      if (this.skillCd.V > 0) return;
      this.skillCd.V = 2;
      this.skillMaxCd.V = 2;
      this.isBuddhaForm = !this.isBuddhaForm;
      this.isLeopardForm = false;
      this.isKitsuneForm = false;
      this.isRollerDonut = false;
      this.shakeMag = Math.max(this.shakeMag, 12);
      sound2D.playSkill('gold');
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 20,
        radiusEnd: this.isBuddhaForm ? 240 : 120,
        life: 0.55,
        color: '#fde047',
        lineWidth: 8,
        fillAlpha: 0.24,
      });
      this.particles.spawnBurst(this.px, this.py, 45, '#fde047', 90, 340, 8, 0.55);
      this.cb.onToast(
        this.isBuddhaForm
          ? 'SHIFT! Hóa Tượng Phật Vàng 3.5x (-50% sát thương nhận, x3 tầm M1, đi trên nước!)'
          : 'Đã hoàn nguyên kích thước bình thường!',
        this.isBuddhaForm ? 'success' : 'info',
      );
      this.emitHud();
      return;
    }

    if (this.skillCd[key] > 0) return;
    if (this.energy < meta.energyCost) {
      this.cb.onToast('Không đủ Năng lượng (Energy)!', 'warn');
      return;
    }

    this.energy -= meta.energyCost;
    const cdMult = this.getCooldownMult();
    const actualCd = Math.max(0.6, meta.cooldown * cdMult);
    this.skillCd[key] = actualCd;
    this.skillMaxCd[key] = actualCd;

    this.facing = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
    const dmgBase = this.getFruitDamageBase();

    if (fruitId === 'leopard') this.executeLeopardSkill(key, dmgBase);
    else if (fruitId === 'kitsune') this.executeKitsuneSkill(key, dmgBase);
    else if (fruitId === 'buddha') this.executeBuddhaSkill(key, dmgBase);
    else if (fruitId === 'dough') this.executeMochiSkill(key, dmgBase);

    this.emitHud();
  }

  public triggerRaceV3(): void {
    if (this.paused) return;
    if (this.raceV3Cd > 0) {
      this.cb.onToast(`Kỹ năng Tộc V3 đang hồi (${this.raceV3Cd.toFixed(1)}s)!`, 'warn');
      return;
    }
    const race = RACES_2D[this.save.race];
    const cdMult = this.getCooldownMult();
    const actualCd = race.v3Cooldown * cdMult;
    this.raceV3Cd = actualCd;
    this.raceV3MaxCd = actualCd;
    this.raceV3Active = race.v3Duration;
    this.raceV3Tick = 0;

    sound2D.playRaceV3();
    this.shakeMag = Math.max(this.shakeMag, 8);
    this.shockwaves.spawn({
      x: this.px,
      y: this.py,
      radiusStart: 14,
      radiusEnd: 150,
      life: 0.5,
      color: race.glowColor,
      lineWidth: 6,
      fillAlpha: 0.2,
    });
    this.particles.spawnBurst(this.px, this.py, 32, race.glowColor, 70, 260, 7, 0.5);

    if (this.save.race === 'angel') {
      const healHp = this.maxHp * 0.4;
      const healEn = this.maxEnergy * 0.4;
      this.hp = Math.min(this.maxHp, this.hp + healHp);
      this.energy = Math.min(this.maxEnergy, this.energy + healEn);
      this.floatingTexts.spawn({
        x: this.px,
        y: this.py - 34,
        text: `+${Math.round(healHp)} HP`,
        color: '#4ade80',
        fontSize: 18,
      });
    }

    this.cb.onToast(`Kích hoạt ${race.name}: ${race.v3SkillName}!`, 'success');
    this.emitHud();
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
  }

  // =========================================================================
  // STAT SCALING & MULTIPLIERS
  // =========================================================================
  private recomputeVitals(fillFull: boolean): void {
    const lvlBonusHp = (this.save.level - 1000) * 1.8;
    const lvlBonusEn = (this.save.level - 1000) * 1.4;
    this.maxHp = Math.round(1200 + lvlBonusHp + this.save.stats.defense * 16);
    this.maxEnergy = Math.round(1000 + lvlBonusEn + this.save.stats.melee * 14);
    if (fillFull) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
    } else {
      this.hp = Math.min(this.hp, this.maxHp);
      this.energy = Math.min(this.energy, this.maxEnergy);
    }
  }

  private getEnergyRegenPerSec(): number {
    return 32 + this.save.stats.melee * 0.14;
  }

  private getDamageFactionRaceMult(): number {
    let mult = 1.0;
    if (this.save.faction === 'pirate') mult *= 1.15;
    if (this.save.race === 'ghoul' && this.raceV3Active > 0) mult *= 1.25;
    return mult;
  }

  private getFruitDamageBase(): number {
    return (88 + this.save.stats.fruit * 4.8 + this.save.level * 0.55) * this.getDamageFactionRaceMult();
  }

  private getGunDamageBase(): number {
    return (82 + this.save.stats.gun * 4.9 + this.save.level * 0.55) * this.getDamageFactionRaceMult();
  }

  private getCooldownMult(): number {
    let mult = 1.0;
    if (this.isLeopardForm) mult *= 0.75;
    if (this.save.race === 'ghoul' && this.raceV3Active > 0) mult *= 0.6;
    return mult;
  }

  private getMoveSpeed(): number {
    if (this.inBoat) return 540;
    let spd = 250;
    if (this.save.faction === 'marine') spd *= 1.1;
    if (this.save.race === 'mink') {
      spd *= this.raceV3Active > 0 ? 2.5 : 1.5;
    }
    if (this.save.race === 'shark' && !this.isOnAnyLand(this.px, this.py)) {
      spd *= 1.2;
    }
    if (this.isLeopardForm) spd *= 1.4;
    if (this.isKitsuneForm) spd *= 1.5;
    if (this.isRollerDonut) spd *= 1.75;
    if (this.isBurningWheel) spd *= 1.85;
    if (this.isBuddhaForm) spd *= 0.92;
    return spd;
  }

  private canWalkOnWater(): boolean {
    return (
      this.save.race === 'shark' ||
      this.isKitsuneForm ||
      this.isBuddhaForm ||
      this.isRollerDonut ||
      this.isBurningWheel
    );
  }

  private resetForms(): void {
    this.isLeopardForm = false;
    this.isKitsuneForm = false;
    this.isBuddhaForm = false;
    this.isRollerDonut = false;
    this.isBurningWheel = false;
    this.burningWheelTimer = 0;
  }

  // =========================================================================
  // M1 NORMAL ATTACKS
  // =========================================================================
  private performM1(): void {
    if (this.m1Cd > 0 || this.inBoat) return;
    this.facing = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);

    if (this.weaponSlot === 2) {
      const gun = GUNS_2D[this.save.equippedGun];
      this.m1Cd = gun.m1Cooldown;
      this.swingTimer = 0.14;
      this.swingAngle = this.facing;
      sound2D.playGun(gun.id);

      const dmg = this.getGunDamageBase() * (gun.m1Damage / 35);
      const spd = 920;
      this.projectiles.spawn({
        fromPlayer: true,
        x: this.px + Math.cos(this.facing) * 26,
        y: this.py + Math.sin(this.facing) * 26,
        vx: Math.cos(this.facing) * spd,
        vy: Math.sin(this.facing) * spd,
        radius: gun.id === 'soul_guitar' ? 16 : 12,
        damage: dmg,
        color: gun.color,
        glowColor: gun.glowColor,
        shape:
          gun.id === 'soul_guitar'
            ? 'soul_note'
            : gun.id === 'kabucha'
              ? 'kabucha_fire'
              : 'acid_glob',
        life: 0.72,
        piercing: gun.id === 'soul_guitar',
        armorBreakDuration: gun.id === 'acidum_rifle' ? 2.5 : 0,
        explodeRadius: gun.id === 'kabucha' ? 48 : 0,
        isCrit: Math.random() < 0.22,
      });
      return;
    }

    const fruitId = this.save.equippedFruit;
    this.m1Combo = (this.m1Combo % 4) + 1;
    const isFourth = this.m1Combo === 4;
    const dmg = this.getFruitDamageBase() * (isFourth ? 1.35 : 0.85);
    this.swingTimer = 0.2;
    this.swingAngle = this.facing;

    if (fruitId === 'leopard') {
      this.m1Cd = this.isLeopardForm ? 0.2 : 0.28;
      sound2D.playSlash();
      const range = this.isLeopardForm ? 128 : 96;
      const hx = this.px + Math.cos(this.facing) * (range * 0.6);
      const hy = this.py + Math.sin(this.facing) * (range * 0.6);
      this.shockwaves.spawn({
        x: hx,
        y: hy,
        radiusStart: 28,
        radiusEnd: range,
        life: 0.22,
        color: isFourth ? '#ef4444' : '#f97316',
        lineWidth: isFourth ? 6 : 4,
        kind: isFourth ? 'ring' : 'slash_arc',
        angle: this.facing,
        arcSpread: Math.PI * 0.85,
      });
      if (isFourth) {
        this.shakeMag = Math.max(this.shakeMag, 5);
        this.particles.spawnBurst(hx, hy, 14, '#fb923c', 60, 200, 6, 0.35);
      }
      this.hitEnemiesInRadius(hx, hy, range, dmg, isFourth ? 220 : 90, { isCrit: isFourth });
    } else if (fruitId === 'kitsune') {
      this.m1Cd = this.isKitsuneForm ? 0.24 : 0.3;
      sound2D.playSlash();
      const spd = 760;
      this.projectiles.spawn({
        fromPlayer: true,
        x: this.px + Math.cos(this.facing) * 28,
        y: this.py + Math.sin(this.facing) * 28,
        vx: Math.cos(this.facing) * spd,
        vy: Math.sin(this.facing) * spd,
        radius: this.isKitsuneForm ? 26 : 19,
        damage: dmg,
        color: '#22d3ee',
        glowColor: '#00f2ff',
        shape: 'kitsune_slash',
        life: 0.38,
        piercing: true,
        explodeRadius: isFourth ? 78 : 0,
        onExplodeKind: isFourth ? 'kitsune_fire' : 'none',
        isCrit: isFourth,
      });
    } else if (fruitId === 'buddha') {
      this.m1Cd = 0.34;
      sound2D.playSkill('gold');
      const range = this.isBuddhaForm ? 245 : 85;
      const hx = this.px + Math.cos(this.facing) * (range * 0.55);
      const hy = this.py + Math.sin(this.facing) * (range * 0.55);
      this.shockwaves.spawn({
        x: hx,
        y: hy,
        radiusStart: range * 0.3,
        radiusEnd: range,
        life: 0.28,
        color: '#fde047',
        lineWidth: this.isBuddhaForm ? 9 : 4,
        fillAlpha: this.isBuddhaForm ? 0.22 : 0.1,
        kind: this.isBuddhaForm || isFourth ? 'ring' : 'slash_arc',
        angle: this.facing,
      });
      if (this.isBuddhaForm) {
        this.shakeMag = Math.max(this.shakeMag, 6);
        this.particles.spawnBurst(hx, hy, 18, '#fde047', 80, 260, 7, 0.38);
      }
      this.hitEnemiesInRadius(hx, hy, range, dmg * (this.isBuddhaForm ? 1.2 : 1), isFourth ? 260 : 120, {
        isCrit: isFourth,
      });
    } else if (fruitId === 'dough') {
      this.m1Cd = 0.3;
      sound2D.playSkill('mochi');
      const reach = isFourth ? 150 : 195;
      const tx = this.px + Math.cos(this.facing) * reach;
      const ty = this.py + Math.sin(this.facing) * reach;
      // Draw stretchy white mochi arm + black-red Haki fist via shockwaves/particles
      this.particles.spawnBurst(tx, ty, isFourth ? 24 : 12, '#ef4444', 60, 230, 7, 0.35);
      this.particles.spawnBurst(tx, ty, 10, '#f8fafc', 40, 150, 8, 0.35);
      this.shockwaves.spawn({
        x: tx,
        y: ty,
        radiusStart: 12,
        radiusEnd: isFourth ? 115 : 68,
        life: 0.26,
        color: '#ef4444',
        lineWidth: isFourth ? 7 : 5,
        fillAlpha: 0.22,
      });
      // Stretch trail beads from player to fist
      for (let s = 1; s <= 6; s++) {
        const frac = s / 6;
        this.particles.spawn({
          x: this.px + Math.cos(this.facing) * reach * frac,
          y: this.py + Math.sin(this.facing) * reach * frac,
          vx: 0,
          vy: 0,
          life: 0.16,
          sizeStart: s >= 5 ? 16 : 9,
          sizeEnd: 2,
          color: s >= 5 ? '#1e293b' : '#f8fafc',
        });
      }
      if (isFourth) this.shakeMag = Math.max(this.shakeMag, 7);
      this.hitEnemiesInRadius(tx, ty, isFourth ? 120 : 72, dmg, 260, { isCrit: isFourth });
    }
  }

  // =========================================================================
  // 4 DEVIL FRUITS SKILLS
  // =========================================================================
  private executeLeopardSkill(key: SkillKey, dmgBase: number): void {
    const t = this.isLeopardForm;
    if (key === 'Z') {
      sound2D.playSlash();
      const count = t ? 8 : 5;
      for (let i = 0; i < count; i++) {
        const spread = ((i - (count - 1) / 2) * (t ? 0.11 : 0.09));
        const ang = this.facing + spread;
        const spd = 880;
        this.projectiles.spawn({
          fromPlayer: true,
          x: this.px + Math.cos(ang) * 26,
          y: this.py + Math.sin(ang) * 26,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: t ? 22 : 15,
          damage: dmgBase * (t ? 0.56 : 0.45),
          color: '#f97316',
          glowColor: '#fb923c',
          shape: 'leopard_head',
          life: 0.72,
          explodeRadius: t ? 85 : 0,
          onExplodeKind: t ? 'leopard_aoe' : 'none',
          isCrit: t,
        });
      }
    } else if (key === 'X') {
      sound2D.playSkill('fire');
      const dist = Math.min(340, Math.hypot(this.mouseWorldX - this.px, this.mouseWorldY - this.py));
      const tx = this.px + Math.cos(this.facing) * dist;
      const ty = this.py + Math.sin(this.facing) * dist;
      this.px = this.clampWorld(tx);
      this.py = this.clampWorld(ty);
      const rad = t ? 210 : 120;
      this.shakeMag = Math.max(this.shakeMag, t ? 12 : 7);
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 18,
        radiusEnd: rad,
        life: 0.55,
        color: '#f97316',
        lineWidth: 7,
        fillAlpha: 0.25,
      });
      this.particles.spawnBurst(this.px, this.py, t ? 48 : 28, '#fb923c', 90, 320, 8, 0.55);
      this.hitEnemiesInRadius(this.px, this.py, rad, dmgBase * (t ? 2.4 : 1.85), -140, {
        airborne: 0.85,
        stun: 0.7,
        isCrit: true,
      });
      if (t) {
        this.groundZones.push({
          kind: 'leopard_fire',
          x: this.px,
          y: this.py,
          radius: 170,
          life: 3.0,
          maxLife: 3.0,
          tickAccum: 0,
          dps: dmgBase * 0.55,
          color: '#f97316',
          lightning: false,
        });
      }
    } else if (key === 'C') {
      sound2D.playSkill('fire');
      this.leopardInvisibleTimer = 0.8;
      this.activeLeopardC = {
        active: true,
        x: this.mouseWorldX,
        y: this.mouseWorldY,
        timer: 0,
        duration: 0.8,
        ticksDone: 0,
        totalTicks: 6,
        damage: dmgBase,
        transformed: t,
      };
    } else if (key === 'V') {
      this.isLeopardForm = true;
      this.isKitsuneForm = false;
      this.isBuddhaForm = false;
      this.isRollerDonut = false;
      sound2D.playRoar();
      this.shakeMag = Math.max(this.shakeMag, 14);
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 20,
        radiusEnd: 240,
        life: 0.6,
        color: '#f97316',
        lineWidth: 9,
        fillAlpha: 0.28,
      });
      this.particles.spawnBurst(this.px, this.py, 55, '#ef4444', 100, 380, 9, 0.6);
      this.hitEnemiesInRadius(this.px, this.py, 220, dmgBase * 1.4, 380, { isCrit: true });
      this.cb.onToast('BIẾN HÌNH BÁO ĐỐM! (+40% tốc chạy, -25% hồi chiêu!)', 'success');
    } else if (key === 'F') {
      sound2D.playDash();
      this.activeDashAttack = {
        active: true,
        kind: 'leopard_f',
        timer: 0.24,
        dirX: Math.cos(this.facing),
        dirY: Math.sin(this.facing),
        speed: 1180,
        damage: dmgBase * 0.9,
        hitIds: new Set(),
      };
      for (let g = 0; g < 3; g++) {
        this.afterimages.push({
          x: this.px + Math.cos(this.facing) * g * 75,
          y: this.py + Math.sin(this.facing) * g * 75,
          facing: this.facing,
          color: '#f97316',
          life: 0.42,
          maxLife: 0.42,
          scale: this.isLeopardForm ? 1.35 : 1.0,
        });
      }
    }
  }

  private executeKitsuneSkill(key: SkillKey, dmgBase: number): void {
    const t = this.isKitsuneForm;
    if (key === 'Z') {
      sound2D.playSkill('cyan');
      const count = t ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.26;
        const ang = this.facing + spread;
        const spd = 760;
        this.projectiles.spawn({
          fromPlayer: true,
          x: this.px + Math.cos(ang) * 30,
          y: this.py + Math.sin(ang) * 30,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: t ? 24 : 28,
          damage: dmgBase * (t ? 1.05 : 1.65),
          color: '#06b6d4',
          glowColor: '#00f2ff',
          shape: 'kitsune_head',
          life: 1.25,
          homing: t,
          slowDuration: 3.0,
          burnDuration: 3.0,
          explodeRadius: 72,
          onExplodeKind: 'kitsune_fire',
          isCrit: t,
        });
      }
    } else if (key === 'X') {
      sound2D.playSkill('cyan');
      const len = t ? 340 : 280;
      const hx = this.px + Math.cos(this.facing) * 140;
      const hy = this.py + Math.sin(this.facing) * 140;
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 40,
        radiusEnd: len,
        life: 0.45,
        color: '#00f2ff',
        lineWidth: 10,
        kind: 'slash_arc',
        angle: this.facing,
        arcSpread: Math.PI * 0.95,
      });
      this.hitEnemiesInRadius(hx, hy, 180, dmgBase * 1.9, 260, { burn: 2.5, isCrit: true });
      if (t) {
        // 9 cyan fire pillars erupting skyward!
        this.shakeMag = Math.max(this.shakeMag, 12);
        for (let p = 0; p < 9; p++) {
          const ang = (p / 9) * Math.PI * 2;
          const dist = 75 + (p % 3) * 65;
          const px = this.mouseWorldX + Math.cos(ang) * dist * 0.7;
          const py = this.mouseWorldY + Math.sin(ang) * dist * 0.7;
          this.delayedStrikes.push({
            kind: 'kitsune_pillar',
            x: px,
            y: py,
            delay: 0.08 * p,
            radius: 75,
            damage: dmgBase * 0.55,
            color: '#00f2ff',
            fromPlayer: true,
            angle: 0,
          });
        }
      }
    } else if (key === 'C') {
      sound2D.playSkill('cyan');
      this.activeKitsuneCharge = {
        active: true,
        timer: 0.5,
        targetX: this.mouseWorldX,
        targetY: this.mouseWorldY,
        damage: dmgBase,
        transformed: t,
      };
      this.particles.spawnBurst(this.px, this.py, 20, '#00f2ff', 40, 120, 7, 0.45);
    } else if (key === 'V') {
      this.isKitsuneForm = true;
      this.isLeopardForm = false;
      this.isBuddhaForm = false;
      this.isRollerDonut = false;
      sound2D.playRoar();
      this.shakeMag = Math.max(this.shakeMag, 13);
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 20,
        radiusEnd: 240,
        life: 0.65,
        color: '#00f2ff',
        lineWidth: 9,
        fillAlpha: 0.25,
      });
      this.particles.spawnBurst(this.px, this.py, 55, '#22d3ee', 90, 360, 9, 0.6);
      this.cb.onToast('HÓA CỬU VĨ HỒ 9 ĐUÔI! (+50% tốc chạy & lướt trên mặt nước!)', 'success');
    } else if (key === 'F') {
      sound2D.playDash();
      this.furyMeter = Math.min(100, this.furyMeter + 15);
      this.activeDashAttack = {
        active: true,
        kind: 'kitsune_f',
        timer: 0.26,
        dirX: Math.cos(this.facing),
        dirY: Math.sin(this.facing),
        speed: 1320,
        damage: dmgBase * 1.15,
        hitIds: new Set(),
      };
    }
  }

  private executeBuddhaSkill(key: SkillKey, dmgBase: number): void {
    const scaleMult = this.isBuddhaForm ? 1.45 : 1.0;
    if (key === 'Z') {
      sound2D.playSkill('gold');
      const rad = 180 * scaleMult;
      this.shakeMag = Math.max(this.shakeMag, 10);
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 20,
        radiusEnd: rad,
        life: 0.55,
        color: '#fde047',
        lineWidth: 9,
        fillAlpha: 0.26,
      });
      this.particles.spawnBurst(this.px, this.py, 40, '#fde047', 90, 350, 8, 0.5);
      this.hitEnemiesInRadius(this.px, this.py, rad, dmgBase * 1.9, 280, {
        airborne: 0.7,
        isCrit: true,
      });
    } else if (key === 'X') {
      sound2D.playSkill('gold');
      const tx = this.mouseWorldX;
      const ty = this.mouseWorldY;
      const rad = 165 * scaleMult;
      this.shakeMag = Math.max(this.shakeMag, 12);
      this.shockwaves.spawn({
        x: tx,
        y: ty,
        radiusStart: 15,
        radiusEnd: rad,
        life: 0.65,
        color: '#fef08a',
        lineWidth: 10,
        fillAlpha: 0.35,
        kind: 'pillar',
      });
      this.particles.spawnBurst(tx, ty, 45, '#facc15', 80, 320, 9, 0.55);
      this.hitEnemiesInRadius(tx, ty, rad, dmgBase * 2.25, 160, { stun: 1.4, isCrit: true });
    } else if (key === 'C') {
      sound2D.playSkill('gold');
      this.activeBuddhaCCharge = {
        active: true,
        timer: 0.5,
        damage: dmgBase * 2.75,
      };
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 180,
        radiusEnd: 24,
        life: 0.48,
        color: '#fde047',
        lineWidth: 5,
      });
    } else if (key === 'F') {
      sound2D.playDash();
      this.activeDashAttack = {
        active: true,
        kind: 'buddha_f',
        timer: 0.28,
        dirX: Math.cos(this.facing),
        dirY: Math.sin(this.facing),
        speed: 1100,
        damage: dmgBase * 1.35,
        hitIds: new Set(),
      };
    }
  }

  private executeMochiSkill(key: SkillKey, dmgBase: number): void {
    if (key === 'Z') {
      sound2D.playSkill('mochi');
      const spd = 920;
      this.projectiles.spawn({
        fromPlayer: true,
        x: this.px + Math.cos(this.facing) * 30,
        y: this.py + Math.sin(this.facing) * 30,
        vx: Math.cos(this.facing) * spd,
        vy: Math.sin(this.facing) * spd,
        radius: 30,
        damage: dmgBase * 1.95,
        color: '#1e293b',
        glowColor: '#ef4444',
        shape: 'mochi_fist',
        life: 0.7,
        explodeRadius: 120,
        knockback: 320,
        onExplodeKind: 'mochi_haki',
        isCrit: true,
      });
    } else if (key === 'X') {
      sound2D.playSkill('mochi');
      this.isBurningWheel = true;
      this.isRollerDonut = false;
      this.burningWheelTimer = 2.6;
      this.burningWheelTick = 0;
      this.cb.onToast('Bánh Xe Mochi Cháy! Lướt qua để cuốn và thiêu đốt kẻ địch!', 'info');
    } else if (key === 'C') {
      sound2D.playSkill('mochi');
      const cx = this.mouseWorldX;
      const cy = this.mouseWorldY;
      this.shakeMag = Math.max(this.shakeMag, 8);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const px = cx + Math.cos(ang) * 115;
        const py = cy + Math.sin(ang) * 115;
        this.shockwaves.spawn({
          x: px,
          y: py,
          radiusStart: 10,
          radiusEnd: 40,
          life: 0.9,
          color: '#facc15',
          lineWidth: 4,
          fillAlpha: 0.25,
          kind: 'portal',
        });
        this.delayedStrikes.push({
          kind: 'portal_fist',
          x: cx + (Math.random() - 0.5) * 70,
          y: cy + (Math.random() - 0.5) * 70,
          delay: 0.14 * i + 0.15,
          radius: 95,
          damage: dmgBase * 0.55,
          color: '#ef4444',
          fromPlayer: true,
          angle: ang + Math.PI,
        });
      }
    } else if (key === 'V') {
      sound2D.playSkill('mochi');
      const cx = this.mouseWorldX;
      const cy = this.mouseWorldY;
      this.shakeMag = Math.max(this.shakeMag, 12);
      this.groundZones.push({
        kind: 'mochi_puddle',
        x: cx,
        y: cy,
        radius: 190,
        life: 3.4,
        maxLife: 3.4,
        tickAccum: 0,
        dps: dmgBase * 0.28,
        color: '#f8fafc',
        lightning: false,
      });
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * 145;
        this.delayedStrikes.push({
          kind: 'mochi_sky_fist',
          x: cx + Math.cos(ang) * dist,
          y: cy + Math.sin(ang) * dist,
          delay: 0.18 * i + 0.15,
          radius: 90,
          damage: dmgBase * 0.36,
          color: '#ef4444',
          fromPlayer: true,
          angle: 0,
        });
      }
    } else if (key === 'F') {
      sound2D.playDash();
      this.isRollerDonut = !this.isRollerDonut;
      this.isBurningWheel = false;
      this.cb.onToast(
        this.isRollerDonut ? 'Roller Donut: Lăn siêu nhanh trên đất & nước!' : 'Đã dừng Roller Donut!',
        'info',
      );
    }
  }

  private executeGunSkill(key: 'Z' | 'X'): void {
    const gun = GUNS_2D[this.save.equippedGun];
    const meta = gun.skills.find((s) => s.key === key);
    if (!meta || this.gunCd[key] > 0) return;
    if (this.energy < meta.energyCost) {
      this.cb.onToast('Không đủ Năng lượng (Energy)!', 'warn');
      return;
    }

    this.energy -= meta.energyCost;
    const actualCd = meta.cooldown * this.getCooldownMult();
    this.gunCd[key] = actualCd;
    this.gunMaxCd[key] = actualCd;
    this.facing = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
    const dmg = this.getGunDamageBase();
    sound2D.playGun(gun.id);

    if (gun.id === 'soul_guitar') {
      if (key === 'Z') {
        this.projectiles.spawn({
          fromPlayer: true,
          x: this.px + Math.cos(this.facing) * 28,
          y: this.py + Math.sin(this.facing) * 28,
          vx: Math.cos(this.facing) * 820,
          vy: Math.sin(this.facing) * 820,
          radius: 34,
          damage: dmg * 1.75,
          color: '#2dd4bf',
          glowColor: '#5eead4',
          shape: 'soul_note',
          life: 0.8,
          piercing: true,
          stunDuration: 1.5,
          knockback: 320,
          isCrit: true,
        });
      } else {
        this.groundZones.push({
          kind: 'soul_circle',
          x: this.mouseWorldX,
          y: this.mouseWorldY,
          radius: 155,
          life: 3.5,
          maxLife: 3.5,
          tickAccum: 0,
          dps: dmg * 0.72,
          color: '#2dd4bf',
          lightning: true,
        });
      }
    } else if (gun.id === 'kabucha') {
      if (key === 'Z') {
        this.projectiles.spawn({
          fromPlayer: true,
          x: this.px + Math.cos(this.facing) * 28,
          y: this.py + Math.sin(this.facing) * 28,
          vx: Math.cos(this.facing) * 860,
          vy: Math.sin(this.facing) * 860,
          radius: 28,
          damage: dmg * 1.9,
          color: '#f97316',
          glowColor: '#fb923c',
          shape: 'kabucha_fire',
          life: 0.85,
          explodeRadius: 135,
          burnDuration: 2.5,
          onExplodeKind: 'kabucha_boom',
          isCrit: true,
        });
      } else {
        this.shockwaves.spawn({
          x: this.px,
          y: this.py,
          radiusStart: 20,
          radiusEnd: 210,
          life: 0.5,
          color: '#fb923c',
          lineWidth: 7,
        });
        this.hitEnemiesInRadius(this.px, this.py, 210, dmg * 1.65, 420, { isCrit: true });
      }
    } else if (gun.id === 'acidum_rifle') {
      if (key === 'Z') {
        this.projectiles.spawn({
          fromPlayer: true,
          x: this.px + Math.cos(this.facing) * 28,
          y: this.py + Math.sin(this.facing) * 28,
          vx: Math.cos(this.facing) * 820,
          vy: Math.sin(this.facing) * 820,
          radius: 24,
          damage: dmg * 1.5,
          color: '#84cc16',
          glowColor: '#a3e635',
          shape: 'acid_glob',
          life: 0.85,
          explodeRadius: 110,
          armorBreakDuration: 4,
          onExplodeKind: 'acid_pool',
          isCrit: true,
        });
      } else {
        this.groundZones.push({
          kind: 'acid_pool',
          x: this.mouseWorldX,
          y: this.mouseWorldY,
          radius: 170,
          life: 5.0,
          maxLife: 5.0,
          tickAccum: 0,
          dps: dmg * 0.55,
          color: '#84cc16',
          lightning: false,
        });
      }
    }
    this.emitHud();
  }

  // =========================================================================
  // ENEMY & WORLD SPAWNING
  // =========================================================================
  private spawnWorldEnemies(): void {
    this.enemies = [];

    // 1. Central Island: Pirate Quarter (East/NE side) - Lv 1000..1500 Pirates + Marine Quarter (West/SW)
    const pirateSpawns = [
      [250, -35],
      [330, -85],
      [355, 25],
      [275, 110],
      [185, 210],
      [310, 195],
    ];
    pirateSpawns.forEach(([sx, sy], idx) => this.pushEnemy('elite_pirate', sx, sy, `p_cent_${idx}`, false));

    const marineSpawns = [
      [-285, -40],
      [-340, 40],
      [-260, 210],
    ];
    marineSpawns.forEach(([sx, sy], idx) => this.pushEnemy('marine_guard', sx, sy, `m_cent_${idx}`, false));

    // 2. Dragon Island (NE: 1750, -1550)
    const dCenter = ISLANDS_2D[1];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.pushEnemy(
        'dragon_guard',
        dCenter.x + Math.cos(a) * 240,
        dCenter.y + Math.sin(a) * 220,
        `dg_${i}`,
        false,
      );
    }
    this.pushEnemy('dragon_king_boss', dCenter.x, dCenter.y - 60, 'boss_dragon', false);

    // 3. Sky Gears City (NW: -1750, -1550)
    const sCenter = ISLANDS_2D[2];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.pushEnemy(
        'mech_warrior',
        sCenter.x + Math.cos(a) * 240,
        sCenter.y + Math.sin(a) * 220,
        `mw_${i}`,
        false,
      );
    }
    this.pushEnemy('thunder_god_boss', sCenter.x, sCenter.y - 60, 'boss_thunder', false);

    // 4. Laugh Tale (S: 0, 1950)
    const lCenter = ISLANDS_2D[3];
    this.pushEnemy('treasure_guardian', lCenter.x, lCenter.y - 80, 'boss_laughtale', false);
  }

  private pushEnemy(defId: string, x: number, y: number, id: string, isRaidMob: boolean): void {
    const def = ENEMY_DEFS_2D[defId];
    if (!def) return;
    this.enemies.push({
      id,
      def,
      x,
      y,
      spawnX: x,
      spawnY: y,
      vx: 0,
      vy: 0,
      hp: def.maxHp,
      maxHp: def.maxHp,
      alive: true,
      respawnTimer: 0,
      attackCd: 0.7,
      specialCd: 3.5,
      burnTimer: 0,
      burnDps: 0,
      slowTimer: 0,
      stunTimer: 0,
      armorBreakTimer: 0,
      airborneTimer: 0,
      facing: Math.random() * Math.PI * 2,
      animT: Math.random() * 10,
      isRaidMob,
    });
  }

  private spawnRaidWave(wave: number, theme: RaidTheme): void {
    const count = wave < 5 ? 5 + wave * 2 : 3;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const dist = 160 + (i % 2) * 80;
      this.pushEnemy(
        'raid_mob',
        RAID_ARENA_X + Math.cos(a) * dist,
        RAID_ARENA_Y + Math.sin(a) * dist,
        `raid_w${wave}_${i}_${Date.now()}`,
        true,
      );
    }
    if (wave === 5) {
      this.pushEnemy(
        'raid_boss',
        RAID_ARENA_X,
        RAID_ARENA_Y - 120,
        `raid_boss_${theme}_${Date.now()}`,
        true,
      );
    }
  }

  private startSeaEvent(): void {
    this.seaEventActive = true;
    this.seaDangerTimer = 0;
    this.seaBeasts = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const dist = 340;
      this.seaBeasts.push({
        id: `seabeast_${i + 1}`,
        name: `Sea Beast #${i + 1}`,
        x: this.px + Math.cos(ang) * dist,
        y: this.py + Math.sin(ang) * dist,
        hp: 1_000_000,
        maxHp: 1_000_000,
        alive: true,
        orbitAngle: ang,
        orbitDist: dist,
        aiTimer: 1.5 + i * 1.0,
        attackPhase: i % 3,
        laserWarnTimer: 0,
        laserAimAngle: 0,
        hurtFlash: 0,
      });
    }
    sound2D.playRoar();
    this.shakeMag = Math.max(this.shakeMag, 18);
    this.cb.onToast(
      'CẢNH BÁO SEA EVENT! 3 Rồng Biển Sea Beast (Tổng 3.000.000 HP) đã trồi lên!',
      'warn',
    );
    this.emitHud();
  }

  // =========================================================================
  // DAMAGE, STATUS & PROGRESSION
  // =========================================================================
  private canDamageEnemy(e: ActiveEnemy): boolean {
    if (!e.alive) return false;
    if (e.def.friendlyToFaction && e.def.friendlyToFaction === this.save.faction) {
      return false;
    }
    return true;
  }

  private hitEnemiesInRadius(
    cx: number,
    cy: number,
    radius: number,
    damage: number,
    knockback: number,
    opts?: {
      burn?: number;
      slow?: number;
      stun?: number;
      airborne?: number;
      armorBreak?: number;
      isCrit?: boolean;
      color?: string;
    },
  ): number {
    let hits = 0;
    for (const e of this.enemies) {
      if (!this.canDamageEnemy(e)) continue;
      const dist = Math.hypot(e.x - cx, e.y - cy);
      if (dist <= radius + e.def.radius) {
        this.damageEnemy(e, damage, knockback, cx, cy, opts);
        hits++;
      }
    }
    for (const sb of this.seaBeasts) {
      if (!sb.alive) continue;
      const dist = Math.hypot(sb.x - cx, sb.y - cy);
      if (dist <= radius + 68) {
        this.damageSeaBeast(sb, damage, opts?.isCrit ?? false, opts?.color);
        hits++;
      }
    }
    return hits;
  }

  private damageEnemy(
    e: ActiveEnemy,
    rawDmg: number,
    knockback: number,
    srcX: number,
    srcY: number,
    opts?: {
      burn?: number;
      slow?: number;
      stun?: number;
      airborne?: number;
      armorBreak?: number;
      isCrit?: boolean;
      color?: string;
    },
  ): void {
    const armorMult = e.armorBreakTimer > 0 ? 1.4 : 1.0;
    const isCrit = opts?.isCrit || Math.random() < 0.14;
    const dmg = Math.round(rawDmg * armorMult * (isCrit ? 1.35 : 1.0));
    e.hp = Math.max(0, e.hp - dmg);

    if (opts?.burn && opts.burn > 0) {
      e.burnTimer = Math.max(e.burnTimer, opts.burn);
      e.burnDps = Math.max(e.burnDps, rawDmg * 0.25);
    }
    if (opts?.slow && opts.slow > 0) e.slowTimer = Math.max(e.slowTimer, opts.slow);
    if (opts?.stun && opts.stun > 0) e.stunTimer = Math.max(e.stunTimer, opts.stun);
    if (opts?.airborne && opts.airborne > 0) e.airborneTimer = Math.max(e.airborneTimer, opts.airborne);
    if (opts?.armorBreak && opts.armorBreak > 0) e.armorBreakTimer = Math.max(e.armorBreakTimer, opts.armorBreak);

    if (knockback !== 0) {
      const ang = Math.atan2(e.y - srcY, e.x - srcX);
      e.vx += Math.cos(ang) * knockback;
      e.vy += Math.sin(ang) * knockback;
    }

    this.onPlayerDealtHit(dmg);

    this.floatingTexts.spawn({
      x: e.x,
      y: e.y - e.def.radius - 10,
      text: isCrit ? `${dmg.toLocaleString()}!` : dmg.toLocaleString(),
      color: opts?.color ?? (isCrit ? '#fde047' : '#ffffff'),
      isCrit,
    });

    if (e.hp <= 0) {
      this.handleEnemyKilled(e);
    }
  }

  private damageSeaBeast(sb: SeaBeastEntity, rawDmg: number, isCrit: boolean, color?: string): void {
    const dmg = Math.round(rawDmg * (isCrit ? 1.35 : 1.0));
    sb.hp = Math.max(0, sb.hp - dmg);
    sb.hurtFlash = 0.14;
    this.onPlayerDealtHit(dmg);

    this.floatingTexts.spawn({
      x: sb.x,
      y: sb.y - 54,
      text: isCrit ? `${dmg.toLocaleString()}!` : dmg.toLocaleString(),
      color: color ?? (isCrit ? '#fde047' : '#38bdf8'),
      isCrit,
    });

    if (sb.hp <= 0) {
      sb.alive = false;
      this.shakeMag = Math.max(this.shakeMag, 16);
      this.particles.spawnBurst(sb.x, sb.y, 60, '#38bdf8', 100, 380, 9, 0.7);
      this.shockwaves.spawn({
        x: sb.x,
        y: sb.y,
        radiusStart: 25,
        radiusEnd: 260,
        life: 0.65,
        color: '#fde047',
        lineWidth: 9,
      });

      if (this.seaBeasts.every((b) => !b.alive)) {
        this.seaEventActive = false;
        sound2D.playLevelUp();
        this.grantRewards(150_000, 500_000, 2_500, 50_000, true);
        this.cb.onToast(
          'CHIẾN THẮNG 3 SEA BEAST! +500.000 Beli, +2.500 Fragments, +150.000 EXP & MỞ KHÓA ĐẢO LAUGH TALE!',
          'success',
        );
      }
    }
  }

  private onPlayerDealtHit(dmg: number): void {
    // Charge Leopard Fury / Kitsune 3-Tail Meter
    if (this.save.equippedFruit === 'leopard' && !this.isLeopardForm) {
      this.furyMeter = Math.min(100, this.furyMeter + 7.5);
    } else if (this.save.equippedFruit === 'kitsune' && !this.isKitsuneForm) {
      this.furyMeter = Math.min(100, this.furyMeter + 7.5);
    }
    // Ghoul V3 passive: 15% M1 lifesteal
    if (this.save.race === 'ghoul') {
      this.hp = Math.min(this.maxHp, this.hp + dmg * 0.05);
    }
  }

  private handleEnemyKilled(e: ActiveEnemy): void {
    e.alive = false;
    e.respawnTimer = e.isRaidMob ? 99999 : e.def.isBoss ? 14 : 6;
    this.particles.spawnBurst(e.x, e.y, e.def.isBoss ? 48 : 22, e.def.accentColor, 70, 280, 7, 0.55);

    this.grantRewards(
      e.def.rewardExp,
      e.def.rewardBeli,
      e.def.rewardFragments,
      e.def.rewardBountyHonor,
      false,
      e.def.id,
    );

    if (e.isRaidMob && this.raidState?.active) {
      const left = this.enemies.filter((m) => m.isRaidMob && m.alive).length;
      if (left === 0) {
        if (this.raidState.wave < this.raidState.maxWaves) {
          this.raidState.wave += 1;
          this.spawnRaidWave(this.raidState.wave, this.raidState.theme);
          this.cb.onToast(`ĐỢT ${this.raidState.wave}/${this.raidState.maxWaves} RAID ĐÃ XUẤT HIỆN!`, 'info');
        } else {
          // Raid Victory!
          this.raidState = null;
          this.enemies = this.enemies.filter((m) => !m.isRaidMob);
          this.grantRewards(95_000, 150_000, 1_500, 25_000, false);
          sound2D.playLevelUp();
          this.cb.onToast('HOÀN THÀNH PHÓ BẢN RAID! +1.500 Fragments & +150.000 Beli!', 'success');
          this.px = 0;
          this.py = 40;
        }
      }
    }
  }

  private grantRewards(
    expGain: number,
    beliGain: number,
    fragGain: number,
    bountyHonorGain: number,
    unlockLaughTale = false,
    killedEnemyId?: string,
  ): void {
    let leveledUp = false;
    let questBonusExp = 0;
    let questBonusBeli = 0;
    let questBonusFrag = 0;
    let questFinishedTitle: string | null = null;

    this.cb.onSaveUpdate((prev) => {
      let nextLevel = prev.level;
      let nextExp = prev.exp + expGain;
      let nextMaxExp = prev.maxExp;
      let nextPoints = prev.statPoints;
      let nextQuest: ActiveQuest2D | null = prev.activeQuest ? { ...prev.activeQuest } : null;

      if (killedEnemyId && nextQuest && nextQuest.enemyTypeId === killedEnemyId) {
        nextQuest.progress += 1;
        if (nextQuest.progress >= nextQuest.targetCount) {
          questBonusExp = nextQuest.rewardExp;
          questBonusBeli = nextQuest.rewardBeli;
          questBonusFrag = nextQuest.rewardFragments;
          questFinishedTitle = nextQuest.title;
          nextExp += questBonusExp;
          nextQuest = null;
        }
      }

      while (nextExp >= nextMaxExp && nextLevel < MAX_LEVEL) {
        nextExp -= nextMaxExp;
        nextLevel += 1;
        nextMaxExp = expForLevel2D(nextLevel);
        nextPoints += 3;
        leveledUp = true;
      }
      if (nextLevel >= MAX_LEVEL) nextExp = 0;

      return {
        ...prev,
        level: nextLevel,
        exp: nextExp,
        maxExp: nextMaxExp,
        statPoints: nextPoints,
        beli: prev.beli + beliGain + questBonusBeli,
        fragments: prev.fragments + fragGain + questBonusFrag,
        bounty: prev.faction === 'pirate' ? prev.bounty + bountyHonorGain : prev.bounty,
        honor: prev.faction === 'marine' ? prev.honor + bountyHonorGain : prev.honor,
        laughTaleUnlocked: prev.laughTaleUnlocked || unlockLaughTale,
        seaBeastsDefeated: unlockLaughTale ? prev.seaBeastsDefeated + 3 : prev.seaBeastsDefeated,
        activeQuest: nextQuest,
      };
    });

    if (questFinishedTitle) {
      sound2D.playLevelUp();
      this.cb.onToast(
        `HOÀN THÀNH NHIỆM VỤ "${questFinishedTitle}"! +${questBonusExp.toLocaleString()} EXP & +${questBonusBeli.toLocaleString()} Beli!`,
        'success',
      );
    }

    if (leveledUp) {
      sound2D.playLevelUp();
      this.recomputeVitals(true);
      this.shockwaves.spawn({
        x: this.px,
        y: this.py,
        radiusStart: 15,
        radiusEnd: 200,
        life: 0.7,
        color: '#fde047',
        lineWidth: 10,
        kind: 'pillar',
      });
      this.floatingTexts.spawn({
        x: this.px,
        y: this.py - 50,
        text: 'LEVEL UP! +3 STATS',
        color: '#fde047',
        fontSize: 22,
        life: 1.3,
        isCrit: true,
      });
    }
  }

  private damagePlayer(rawDmg: number, srcX?: number, srcY?: number, knockback = 0): void {
    if (this.leopardInvisibleTimer > 0) return;

    let dmg = rawDmg;
    if (this.save.faction === 'marine') dmg *= 0.85;
    if (this.isBuddhaForm) dmg *= 0.5;
    if (this.save.race === 'shark' && this.raceV3Active > 0) dmg *= 0.2;
    else if (this.save.race === 'angel' && this.raceV3Active > 0) dmg *= 0.85;
    else if (this.save.race === 'cyborg' && this.raceV3Active > 0) dmg *= 0.7;

    if (this.save.race === 'cyborg') {
      this.energy = Math.min(this.maxEnergy, this.energy + rawDmg * 0.2);
    }

    const finalDmg = Math.max(4, Math.round(dmg));
    this.hp = Math.max(0, this.hp - finalDmg);
    this.floatingTexts.spawn({
      x: this.px,
      y: this.py - 32,
      text: `-${finalDmg}`,
      color: '#f87171',
      fontSize: 16,
    });

    if (knockback > 0 && srcX !== undefined && srcY !== undefined) {
      const ang = Math.atan2(this.py - srcY, this.px - srcX);
      this.pvx += Math.cos(ang) * knockback;
      this.pvy += Math.sin(ang) * knockback;
    }

    if (this.hp <= 0) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
      this.inBoat = false;
      this.resetForms();
      this.px = 0;
      this.py = 40;
      this.pvx = 0;
      this.pvy = 0;
      if (this.raidState) this.exitRaid();
      if (this.seaEventActive) {
        this.seaEventActive = false;
        this.seaBeasts = [];
      }
      this.cb.onToast('Bạn đã gục ngã! Hồi sinh tại Bến Cảng Tự Do.', 'warn');
    }
  }

  // =========================================================================
  // MAIN GAME LOOP (60 FPS)
  // =========================================================================
  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (!this.paused) {
      this.time += dt;
      this.update(dt);
    }
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    // Cooldowns & Regen
    this.m1Cd = Math.max(0, this.m1Cd - dt);
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.raceV3Cd = Math.max(0, this.raceV3Cd - dt);
    this.raceV3Active = Math.max(0, this.raceV3Active - dt);
    this.leopardInvisibleTimer = Math.max(0, this.leopardInvisibleTimer - dt);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);

    (['Z', 'X', 'C', 'V', 'F'] as SkillKey[]).forEach((k) => {
      this.skillCd[k] = Math.max(0, this.skillCd[k] - dt);
    });
    (['Z', 'X'] as const).forEach((k) => {
      this.gunCd[k] = Math.max(0, this.gunCd[k] - dt);
    });

    this.energy = Math.min(this.maxEnergy, this.energy + this.getEnergyRegenPerSec() * dt);
    const hpRegen = this.save.race === 'angel' ? 28 : 10;
    this.hp = Math.min(this.maxHp, this.hp + hpRegen * dt);

    // Cyborg V3 passive aura AoE
    if (this.save.race === 'cyborg' && this.raceV3Active > 0) {
      this.raceV3Tick += dt;
      if (this.raceV3Tick >= 0.4) {
        this.raceV3Tick = 0;
        this.shockwaves.spawn({
          x: this.px,
          y: this.py,
          radiusStart: 24,
          radiusEnd: 135,
          life: 0.3,
          color: '#c084fc',
          lineWidth: 4,
        });
        this.hitEnemiesInRadius(this.px, this.py, 135, this.getFruitDamageBase() * 0.4, 0, {
          color: '#c084fc',
        });
      }
    }

    // Held M1 continuous combo
    if (this.mouseDown && this.m1Cd <= 0) {
      this.performM1();
    }

    // Player movement
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    if (this.activeDashAttack.active) {
      this.activeDashAttack.timer -= dt;
      const spd = this.activeDashAttack.speed;
      this.px = this.clampWorld(this.px + this.activeDashAttack.dirX * spd * dt);
      this.py = this.clampWorld(this.py + this.activeDashAttack.dirY * spd * dt);
      const trailColor =
        this.activeDashAttack.kind === 'leopard_f'
          ? '#f97316'
          : this.activeDashAttack.kind === 'kitsune_f'
            ? '#00f2ff'
            : '#fde047';
      this.particles.spawnBurst(this.px, this.py, 3, trailColor, 20, 90, 7, 0.25);

      for (const e of this.enemies) {
        if (!this.canDamageEnemy(e) || this.activeDashAttack.hitIds.has(e.id)) continue;
        if (Math.hypot(e.x - this.px, e.y - this.py) <= 68 + e.def.radius) {
          this.activeDashAttack.hitIds.add(e.id);
          this.damageEnemy(e, this.activeDashAttack.damage, 280, this.px, this.py, { color: trailColor });
        }
      }
      if (this.activeDashAttack.timer <= 0) {
        this.activeDashAttack.active = false;
        this.shockwaves.spawn({
          x: this.px,
          y: this.py,
          radiusStart: 12,
          radiusEnd: 95,
          life: 0.3,
          color: trailColor,
          lineWidth: 5,
        });
      }
    } else if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dSpd = this.save.race === 'mink' && this.raceV3Active > 0 ? 1150 : 780;
      this.px = this.clampWorld(this.px + this.dashDirX * dSpd * dt);
      this.py = this.clampWorld(this.py + this.dashDirY * dSpd * dt);
      this.particles.spawn({
        x: this.px,
        y: this.py,
        vx: 0,
        vy: 0,
        life: 0.22,
        sizeStart: 10,
        color: '#e2e8f0',
      });
    } else if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      const spd = this.getMoveSpeed();
      this.px = this.clampWorld(this.px + (moveX / len) * spd * dt);
      this.py = this.clampWorld(this.py + (moveY / len) * spd * dt);
      if (!this.shiftLock && this.swingTimer <= 0) {
        this.facing = Math.atan2(moveY, moveX);
      }
      if (this.inBoat) {
        this.particles.spawn({
          x: this.px - (moveX / len) * 28,
          y: this.py - (moveY / len) * 28,
          vx: (Math.random() - 0.5) * 35,
          vy: (Math.random() - 0.5) * 35,
          life: 0.35,
          sizeStart: 7,
          color: '#e0f2fe',
        });
      }
    }

    // Apply knockback velocity & damping
    this.px = this.clampWorld(this.px + this.pvx * dt);
    this.py = this.clampWorld(this.py + this.pvy * dt);
    const damp = Math.pow(0.01, dt);
    this.pvx *= damp;
    this.pvy *= damp;

    if (this.shiftLock) {
      this.facing = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
    }

    // Raid Arena boundary clamp
    if (this.raidState?.active) {
      const dx = this.px - RAID_ARENA_X;
      const dy = this.py - RAID_ARENA_Y;
      const dist = Math.hypot(dx, dy);
      if (dist > RAID_ARENA_RADIUS - 24) {
        this.px = RAID_ARENA_X + (dx / dist) * (RAID_ARENA_RADIUS - 24);
        this.py = RAID_ARENA_Y + (dy / dist) * (RAID_ARENA_RADIUS - 24);
      }
    }

    // Laugh Tale Barrier repulsion if locked
    if (!this.save.laughTaleUnlocked) {
      const lt = ISLANDS_2D[3];
      const dx = this.px - lt.x;
      const dy = this.py - lt.y;
      const dist = Math.hypot(dx, dy);
      if (dist < lt.radius + 45) {
        const pushAng = Math.atan2(dy, dx);
        this.px = lt.x + Math.cos(pushAng) * (lt.radius + 48);
        this.py = lt.y + Math.sin(pushAng) * (lt.radius + 48);
      }
    }

    // Ocean vs Land check + Deep Sea 25s timer (>800px from nearest island edge)
    const onLand = this.isOnAnyLand(this.px, this.py) || Boolean(this.raidState?.active);
    if (!onLand && !this.inBoat && !this.canWalkOnWater()) {
      this.waterDamageAccum += dt;
      if (this.waterDamageAccum >= 0.45) {
        this.waterDamageAccum = 0;
        this.damagePlayer(this.maxHp * 0.03);
      }
    } else {
      this.waterDamageAccum = 0;
    }

    const edgeDist = this.distanceFromNearestIslandEdge(this.px, this.py);
    if (!this.raidState?.active && !this.seaEventActive && edgeDist > 800) {
      this.seaDangerTimer += dt;
      if (this.seaDangerTimer >= 25) {
        this.startSeaEvent();
      }
    } else if (!this.seaEventActive) {
      this.seaDangerTimer = Math.max(0, this.seaDangerTimer - dt * 2.5);
    }

    // Active Fruit Skill Channels
    this.updateSkillChannels(dt);

    // Update Projectiles, GroundZones, Tornadoes, DelayedStrikes, Enemies, SeaBeasts, Pools
    this.updateProjectiles(dt);
    this.updateGroundZones(dt);
    this.updateTornadoes(dt);
    this.updateDelayedStrikes(dt);
    this.updateEnemies(dt);
    this.updateSeaBeasts(dt);

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    this.particles.update(dt);
    this.shockwaves.update(dt);
    this.floatingTexts.update(dt);

    // Smooth camera follow
    this.camX += (this.px - this.camX) * Math.min(1, dt * 11);
    this.camY += (this.py - this.camY) * Math.min(1, dt * 11);
    this.mouseWorldX = this.camX - this.viewW * 0.5 + this.mouseScreenX;
    this.mouseWorldY = this.camY - this.viewH * 0.5 + this.mouseScreenY;

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.075) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateSkillChannels(dt: number): void {
    // Mochi X Burning Wheel
    if (this.isBurningWheel) {
      this.burningWheelTimer -= dt;
      this.burningWheelTick += dt;
      this.particles.spawnBurst(this.px, this.py, 2, '#f97316', 30, 120, 8, 0.28);
      if (this.burningWheelTick >= 0.14) {
        this.burningWheelTick = 0;
        this.hitEnemiesInRadius(this.px, this.py, 105, this.getFruitDamageBase() * 0.34, -90, {
          burn: 1.2,
          color: '#fb923c',
        });
      }
      if (this.burningWheelTimer <= 0) {
        this.isBurningWheel = false;
        this.shakeMag = Math.max(this.shakeMag, 10);
        this.shockwaves.spawn({
          x: this.px,
          y: this.py,
          radiusStart: 15,
          radiusEnd: 175,
          life: 0.45,
          color: '#ef4444',
          lineWidth: 8,
          fillAlpha: 0.25,
        });
        this.hitEnemiesInRadius(this.px, this.py, 175, this.getFruitDamageBase() * 1.4, 340, {
          isCrit: true,
        });
      }
    }

    // Leopard C Afterimage Assault
    if (this.activeLeopardC.active) {
      const c = this.activeLeopardC;
      c.timer += dt;
      const expected = Math.floor((c.timer / c.duration) * c.totalTicks);
      while (c.ticksDone < expected && c.ticksDone < c.totalTicks) {
        c.ticksDone++;
        const ang = (c.ticksDone / c.totalTicks) * Math.PI * 2;
        const rad = c.transformed ? 175 : 130;
        const gx = c.x + Math.cos(ang) * (rad * 0.55);
        const gy = c.y + Math.sin(ang) * (rad * 0.55);
        this.afterimages.push({
          x: gx,
          y: gy,
          facing: ang + Math.PI,
          color: '#f97316',
          life: 0.32,
          maxLife: 0.32,
          scale: c.transformed ? 1.4 : 1.05,
        });
        this.shockwaves.spawn({
          x: c.x,
          y: c.y,
          radiusStart: 20,
          radiusEnd: rad,
          life: 0.25,
          color: '#fb923c',
          lineWidth: 4,
          kind: 'slash_arc',
          angle: ang,
        });
        this.hitEnemiesInRadius(
          c.x,
          c.y,
          rad,
          c.damage * (c.transformed ? 0.55 : 0.38),
          0,
          { color: '#fb923c' },
        );
      }
      if (c.timer >= c.duration) {
        c.active = false;
        this.px = this.clampWorld(c.x);
        this.py = this.clampWorld(c.y);
        const slamRad = c.transformed ? 220 : 155;
        this.shakeMag = Math.max(this.shakeMag, c.transformed ? 16 : 10);
        this.shockwaves.spawn({
          x: c.x,
          y: c.y,
          radiusStart: 15,
          radiusEnd: slamRad,
          life: 0.65,
          color: '#ef4444',
          lineWidth: 7,
          kind: 'crack',
        });
        this.particles.spawnBurst(c.x, c.y, 45, '#f97316', 90, 350, 8, 0.55);
        this.hitEnemiesInRadius(c.x, c.y, slamRad, c.damage * (c.transformed ? 1.5 : 1.05), 320, {
          isCrit: true,
        });
      }
    }

    // Kitsune C 0.5s Charge -> Hellfire Explosion
    if (this.activeKitsuneCharge.active) {
      const k = this.activeKitsuneCharge;
      k.timer -= dt;
      if (k.timer <= 0) {
        k.active = false;
        const rad = k.transformed ? 235 : 145;
        this.shakeMag = Math.max(this.shakeMag, k.transformed ? 14 : 9);
        this.shockwaves.spawn({
          x: k.targetX,
          y: k.targetY,
          radiusStart: 20,
          radiusEnd: rad,
          life: 0.55,
          color: '#00f2ff',
          lineWidth: 9,
          fillAlpha: 0.28,
        });
        this.particles.spawnBurst(k.targetX, k.targetY, 50, '#22d3ee', 100, 360, 8, 0.6);
        this.hitEnemiesInRadius(k.targetX, k.targetY, rad, k.damage * (k.transformed ? 2.4 : 1.75), 240, {
          burn: 4.0,
          isCrit: true,
          color: '#22d3ee',
        });
        this.groundZones.push({
          kind: 'kitsune_fire',
          x: k.targetX,
          y: k.targetY,
          radius: rad,
          life: 4.0,
          maxLife: 4.0,
          tickAccum: 0,
          dps: k.damage * (k.transformed ? 0.62 : 0.42),
          color: '#00f2ff',
          lightning: k.transformed,
        });
      }
    }

    // Buddha C Charge -> Omnidirectional Blast
    if (this.activeBuddhaCCharge.active) {
      this.activeBuddhaCCharge.timer -= dt;
      if (this.activeBuddhaCCharge.timer <= 0) {
        this.activeBuddhaCCharge.active = false;
        const rad = this.isBuddhaForm ? 340 : 210;
        this.shakeMag = Math.max(this.shakeMag, 16);
        this.shockwaves.spawn({
          x: this.px,
          y: this.py,
          radiusStart: 20,
          radiusEnd: rad,
          life: 0.65,
          color: '#fde047',
          lineWidth: 12,
          fillAlpha: 0.34,
        });
        this.particles.spawnBurst(this.px, this.py, 60, '#facc15', 120, 420, 10, 0.65);
        this.hitEnemiesInRadius(this.px, this.py, rad, this.activeBuddhaCCharge.damage, 480, {
          isCrit: true,
        });
      }
    }
  }

  private updateProjectiles(dt: number): void {
    let i = 0;
    while (i < this.projectiles.activeCount) {
      const p = this.projectiles.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.detonateProjectile(p);
        this.projectiles.removeAt(i);
        continue;
      }

      if (p.homing && p.fromPlayer) {
        let bestX = 0;
        let bestY = 0;
        let bestD = 540;
        for (const e of this.enemies) {
          if (!this.canDamageEnemy(e)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) {
            bestD = d;
            bestX = e.x;
            bestY = e.y;
          }
        }
        for (const sb of this.seaBeasts) {
          if (!sb.alive) continue;
          const d = Math.hypot(sb.x - p.x, sb.y - p.y);
          if (d < bestD) {
            bestD = d;
            bestX = sb.x;
            bestY = sb.y;
          }
        }
        if (bestD < 540) {
          const desired = Math.atan2(bestY - p.y, bestX - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAng = cur + Math.max(-dt * 6, Math.min(dt * 6, diff));
          p.vx = Math.cos(nextAng) * p.speed;
          p.vy = Math.sin(nextAng) * p.speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (Math.random() < 0.55) {
        this.particles.spawn({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          life: 0.18,
          sizeStart: p.radius * 0.45,
          color: p.glowColor,
        });
      }

      let consumed = false;
      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (!this.canDamageEnemy(e) || p.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= p.radius + e.def.radius) {
            p.hitIds.add(e.id);
            this.damageEnemy(e, p.damage, p.knockback, p.x, p.y, {
              burn: p.burnDuration,
              slow: p.slowDuration,
              stun: p.stunDuration,
              armorBreak: p.armorBreakDuration,
              isCrit: p.isCrit,
              color: p.glowColor,
            });
            if (!p.piercing) {
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) {
          for (const sb of this.seaBeasts) {
            if (!sb.alive || p.hitIds.has(sb.id)) continue;
            if (Math.hypot(sb.x - p.x, sb.y - p.y) <= p.radius + 68) {
              p.hitIds.add(sb.id);
              this.damageSeaBeast(sb, p.damage, p.isCrit, p.glowColor);
              if (!p.piercing) {
                consumed = true;
                break;
              }
            }
          }
        }
      } else {
        if (Math.hypot(this.px - p.x, this.py - p.y) <= p.radius + 20) {
          this.damagePlayer(p.damage, p.x, p.y, p.knockback);
          consumed = true;
        }
      }

      if (consumed) {
        this.detonateProjectile(p);
        this.projectiles.removeAt(i);
        continue;
      }
      i++;
    }
  }

  private detonateProjectile(p: (typeof this.projectiles.items)[number]): void {
    if (p.explodeRadius <= 0) return;
    this.shockwaves.spawn({
      x: p.x,
      y: p.y,
      radiusStart: 12,
      radiusEnd: p.explodeRadius,
      life: 0.35,
      color: p.glowColor,
      lineWidth: 6,
      fillAlpha: 0.22,
    });
    this.particles.spawnBurst(p.x, p.y, 18, p.glowColor, 60, 220, 6, 0.38);

    if (p.fromPlayer && p.explodeRadius > 0) {
      this.hitEnemiesInRadius(p.x, p.y, p.explodeRadius, p.damage * 0.65, 160, {
        burn: p.burnDuration,
        armorBreak: p.armorBreakDuration,
        color: p.glowColor,
      });
    }
    if (p.onExplodeKind === 'acid_pool') {
      this.groundZones.push({
        kind: 'acid_pool',
        x: p.x,
        y: p.y,
        radius: 120,
        life: 4.0,
        maxLife: 4.0,
        tickAccum: 0,
        dps: p.damage * 0.35,
        color: '#84cc16',
        lightning: false,
      });
    }
  }

  private updateGroundZones(dt: number): void {
    for (let i = this.groundZones.length - 1; i >= 0; i--) {
      const z = this.groundZones[i];
      z.life -= dt;
      z.tickAccum += dt;
      if (z.kind === 'mochi_puddle') {
        for (const e of this.enemies) {
          if (this.canDamageEnemy(e) && Math.hypot(e.x - z.x, e.y - z.y) <= z.radius) {
            e.stunTimer = Math.max(e.stunTimer, 0.2);
          }
        }
      }
      if (z.tickAccum >= 0.4) {
        z.tickAccum = 0;
        this.hitEnemiesInRadius(z.x, z.y, z.radius, z.dps, 0, {
          color: z.color,
          armorBreak: z.kind === 'acid_pool' ? 1.5 : 0,
        });
        if (z.lightning) {
          this.particles.spawnBurst(
            z.x + (Math.random() - 0.5) * z.radius,
            z.y + (Math.random() - 0.5) * z.radius,
            6,
            z.color,
            80,
            240,
            5,
            0.25,
            'spark',
          );
        }
      }
      if (z.life <= 0) this.groundZones.splice(i, 1);
    }
  }

  private updateTornadoes(dt: number): void {
    for (let i = this.tornadoes.length - 1; i >= 0; i--) {
      const t = this.tornadoes[i];
      t.life -= dt;
      t.tickAccum += dt;
      // Gently steer toward player if Sea Beast tornado
      if (!t.fromPlayer) {
        const ang = Math.atan2(this.py - t.y, this.px - t.x);
        t.vx += Math.cos(ang) * 140 * dt;
        t.vy += Math.sin(ang) * 140 * dt;
        const spd = Math.hypot(t.vx, t.vy);
        if (spd > 210) {
          t.vx = (t.vx / spd) * 210;
          t.vy = (t.vy / spd) * 210;
        }
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;

      if (t.tickAccum >= 0.35) {
        t.tickAccum = 0;
        if (!t.fromPlayer && Math.hypot(this.px - t.x, this.py - t.y) <= t.radius + 20) {
          this.damagePlayer(t.damage, t.x, t.y, 240);
        }
      }
      if (t.life <= 0) this.tornadoes.splice(i, 1);
    }
  }

  private updateDelayedStrikes(dt: number): void {
    for (let i = this.delayedStrikes.length - 1; i >= 0; i--) {
      const s = this.delayedStrikes[i];
      s.delay -= dt;
      if (s.delay <= 0) {
        this.shockwaves.spawn({
          x: s.x,
          y: s.y,
          radiusStart: 12,
          radiusEnd: s.radius,
          life: 0.4,
          color: s.color,
          lineWidth: 7,
          fillAlpha: 0.25,
          kind: s.kind === 'kitsune_pillar' || s.kind === 'thunder_sky' ? 'pillar' : 'ring',
        });
        this.particles.spawnBurst(s.x, s.y, 16, s.color, 60, 220, 7, 0.38);
        if (s.fromPlayer) {
          this.hitEnemiesInRadius(s.x, s.y, s.radius, s.damage, 120, {
            airborne: s.kind === 'kitsune_pillar' ? 0.65 : 0,
            color: s.color,
          });
        } else {
          if (Math.hypot(this.px - s.x, this.py - s.y) <= s.radius) {
            this.damagePlayer(s.damage, s.x, s.y, 200);
          }
        }
        this.delayedStrikes.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive) {
        if (!e.isRaidMob) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.alive = true;
            e.hp = e.maxHp;
            e.x = e.spawnX;
            e.y = e.spawnY;
            e.vx = 0;
            e.vy = 0;
            e.burnTimer = 0;
            e.slowTimer = 0;
            e.stunTimer = 0;
            e.armorBreakTimer = 0;
            e.airborneTimer = 0;
          }
        }
        continue;
      }

      e.animT += dt;
      e.attackCd = Math.max(0, e.attackCd - dt);
      e.specialCd = Math.max(0, e.specialCd - dt);
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.armorBreakTimer = Math.max(0, e.armorBreakTimer - dt);
      e.airborneTimer = Math.max(0, e.airborneTimer - dt);

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        const tickDmg = e.burnDps * dt;
        e.hp = Math.max(0, e.hp - tickDmg);
        if (e.hp <= 0) {
          this.handleEnemyKilled(e);
          continue;
        }
      }

      // Apply knockback
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const damp = Math.pow(0.02, dt);
      e.vx *= damp;
      e.vy *= damp;

      // Friendly Marine guard check
      if (e.def.friendlyToFaction === this.save.faction) continue;
      if (e.stunTimer > 0 || e.airborneTimer > 0) continue;

      const distToPlayer = Math.hypot(this.px - e.x, this.py - e.y);
      const aggroDist = e.isRaidMob ? 900 : e.def.isBoss ? 520 : 390;

      if (distToPlayer < aggroDist && this.leopardInvisibleTimer <= 0) {
        e.facing = Math.atan2(this.py - e.y, this.px - e.x);
        const stopRange =
          e.def.attackPattern === 'laser_mech' ? 230 : e.def.radius + 32;
        if (distToPlayer > stopRange) {
          const spd = e.def.speed * (e.slowTimer > 0 ? 0.7 : 1.0);
          e.x += Math.cos(e.facing) * spd * dt;
          e.y += Math.sin(e.facing) * spd * dt;
        } else if (e.attackCd <= 0) {
          e.attackCd = e.def.isBoss ? 1.25 : 1.45;
          if (e.def.attackPattern === 'laser_mech') {
            this.projectiles.spawn({
              fromPlayer: false,
              x: e.x,
              y: e.y,
              vx: Math.cos(e.facing) * 560,
              vy: Math.sin(e.facing) * 560,
              radius: 10,
              damage: e.def.damage,
              color: '#facc15',
              glowColor: '#fef08a',
              shape: 'enemy_laser',
              life: 1.0,
            });
          } else {
            this.damagePlayer(e.def.damage, e.x, e.y, 120);
          }
        }

        // Boss Special Patterns
        if (e.def.isBoss && e.specialCd <= 0) {
          e.specialCd = 4.2;
          if (e.def.attackPattern === 'fire_dragon') {
            this.shockwaves.spawn({
              x: e.x,
              y: e.y,
              radiusStart: 20,
              radiusEnd: 210,
              life: 0.55,
              color: '#38bdf8',
              lineWidth: 8,
            });
            for (let f = -2; f <= 2; f++) {
              const ang = e.facing + f * 0.24;
              this.projectiles.spawn({
                fromPlayer: false,
                x: e.x,
                y: e.y,
                vx: Math.cos(ang) * 440,
                vy: Math.sin(ang) * 440,
                radius: 20,
                damage: e.def.damage * 0.9,
                color: '#ef4444',
                glowColor: '#38bdf8',
                shape: 'enemy_fire',
                life: 1.1,
              });
            }
          } else if (e.def.attackPattern === 'thunder_god') {
            for (let l = 0; l < 4; l++) {
              this.delayedStrikes.push({
                kind: 'thunder_sky',
                x: this.px + (Math.random() - 0.5) * 180,
                y: this.py + (Math.random() - 0.5) * 180,
                delay: 0.7 + l * 0.15,
                radius: 85,
                damage: e.def.damage * 1.15,
                color: '#38bdf8',
                fromPlayer: false,
                angle: 0,
              });
            }
          } else if (e.def.attackPattern === 'treasure_guard') {
            this.shockwaves.spawn({
              x: e.x,
              y: e.y,
              radiusStart: 20,
              radiusEnd: 240,
              life: 0.6,
              color: '#fbbf24',
              lineWidth: 10,
              fillAlpha: 0.25,
            });
            if (distToPlayer <= 240) {
              this.damagePlayer(e.def.damage * 1.25, e.x, e.y, 300);
            }
          }
        }
      } else {
        // Drift back to spawn
        const dSpawn = Math.hypot(e.spawnX - e.x, e.spawnY - e.y);
        if (dSpawn > 45) {
          const ang = Math.atan2(e.spawnY - e.y, e.spawnX - e.x);
          e.facing = ang;
          e.x += Math.cos(ang) * e.def.speed * 0.65 * dt;
          e.y += Math.sin(ang) * e.def.speed * 0.65 * dt;
        }
      }
    }
  }

  private updateSeaBeasts(dt: number): void {
    if (!this.seaEventActive) return;

    for (const sb of this.seaBeasts) {
      if (!sb.alive) continue;
      sb.hurtFlash = Math.max(0, sb.hurtFlash - dt);
      sb.orbitAngle += dt * 0.36;
      const targetX = this.px + Math.cos(sb.orbitAngle) * sb.orbitDist;
      const targetY = this.py + Math.sin(sb.orbitAngle) * sb.orbitDist;
      sb.x += (targetX - sb.x) * Math.min(1, dt * 2.4);
      sb.y += (targetY - sb.y) * Math.min(1, dt * 2.4);

      if (sb.laserWarnTimer > 0) {
        sb.laserWarnTimer -= dt;
        if (sb.laserWarnTimer <= 0) {
          // Fire 3 sweeping water laser beams!
          for (let b = -1; b <= 1; b++) {
            const ang = sb.laserAimAngle + b * 0.22;
            this.projectiles.spawn({
              fromPlayer: false,
              x: sb.x,
              y: sb.y,
              vx: Math.cos(ang) * 900,
              vy: Math.sin(ang) * 900,
              radius: 22,
              damage: 95,
              color: '#38bdf8',
              glowColor: '#e0f2fe',
              shape: 'seabeast_orb',
              life: 1.0,
              knockback: 260,
            });
          }
          this.shakeMag = Math.max(this.shakeMag, 8);
        }
      }

      sb.aiTimer -= dt;
      if (sb.aiTimer <= 0) {
        sb.aiTimer = 3.0;
        const phase = sb.attackPhase;
        sb.attackPhase = (sb.attackPhase + 1) % 3;

        if (phase === 0) {
          // (1) Roar: 3 sonic knockback rings
          sound2D.playRoar();
          this.shakeMag = Math.max(this.shakeMag, 10);
          for (let r = 0; r < 3; r++) {
            this.shockwaves.spawn({
              x: sb.x,
              y: sb.y,
              radiusStart: 30 + r * 35,
              radiusEnd: 290 + r * 60,
              life: 0.65 + r * 0.15,
              color: '#38bdf8',
              lineWidth: 6,
            });
          }
          if (Math.hypot(this.px - sb.x, this.py - sb.y) <= 320) {
            this.damagePlayer(85, sb.x, sb.y, 440);
          }
        } else if (phase === 1) {
          // (2) 1s red warning line then 3 sweeping water lasers
          sb.laserAimAngle = Math.atan2(this.py - sb.y, this.px - sb.x);
          sb.laserWarnTimer = 1.0;
        } else {
          // (3) Summon 5 moving water tornado columns!
          for (let t = 0; t < 5; t++) {
            const ang = (t / 5) * Math.PI * 2;
            this.tornadoes.push({
              x: sb.x + Math.cos(ang) * 70,
              y: sb.y + Math.sin(ang) * 70,
              vx: Math.cos(ang) * 145,
              vy: Math.sin(ang) * 145,
              radius: 34,
              life: 4.5,
              maxLife: 4.5,
              fromPlayer: false,
              damage: 55,
              color: '#0ea5e9',
              tickAccum: 0,
            });
          }
        }
      }
    }
  }

  // =========================================================================
  // RENDERING (HD 2D HTML5 CANVAS WITH SHADOWBLUR & OBJECT POOLS)
  // =========================================================================
  private render(): void {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    const highGlow = this.save.glowQuality === 'high';

    const sx = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const sy = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const offX = w * 0.5 - this.camX + sx;
    const offY = h * 0.5 - this.camY + sy;

    // 1. Sea 4 Ocean Background (Crimson storm shift during 3 Sea Beasts event)
    ctx.fillStyle = this.seaEventActive ? '#2c0a12' : '#082c4e';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(offX, offY);

    this.drawOceanWaves(ctx, w, h);
    this.drawRaidArena(ctx);
    this.drawIslands(ctx, highGlow);
    this.drawGroundZones(ctx, highGlow);
    this.drawShockwaves(ctx, highGlow);
    this.drawNpcs(ctx);
    this.drawEnemies(ctx, highGlow);
    this.drawSeaBeasts(ctx, highGlow);
    this.drawTornadoes(ctx);
    this.drawDelayedStrikes(ctx);
    this.drawAfterimages(ctx);
    this.drawPlayer(ctx, highGlow);
    this.drawProjectiles(ctx, highGlow);
    this.drawParticles(ctx, highGlow);
    this.drawFloatingTexts(ctx);

    ctx.restore();

    // Subtle Sea Event crimson vignette
    if (this.seaEventActive) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(127, 29, 29, 0.46)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Shift-Lock custom reticle
    if (this.shiftLock) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.mouseScreenX, this.mouseScreenY, 12, 0, Math.PI * 2);
      ctx.moveTo(this.mouseScreenX - 18, this.mouseScreenY);
      ctx.lineTo(this.mouseScreenX + 18, this.mouseScreenY);
      ctx.moveTo(this.mouseScreenX, this.mouseScreenY - 18);
      ctx.lineTo(this.mouseScreenX, this.mouseScreenY + 18);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawOceanWaves(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): void {
    const startX = Math.floor((this.camX - viewW * 0.6) / 140) * 140;
    const endX = this.camX + viewW * 0.6;
    const startY = Math.floor((this.camY - viewH * 0.6) / 140) * 140;
    const endY = this.camY + viewH * 0.6;

    ctx.strokeStyle = this.seaEventActive
      ? 'rgba(248, 113, 113, 0.16)'
      : 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += 140) {
      for (let y = startY; y <= endY; y += 140) {
        const waveShift = Math.sin(this.time * 1.9 + x * 0.01 + y * 0.01) * 14;
        ctx.moveTo(x - 22, y + waveShift);
        ctx.quadraticCurveTo(x, y + waveShift - 9, x + 22, y + waveShift);
      }
    }
    ctx.stroke();
  }

  private drawRaidArena(ctx: CanvasRenderingContext2D): void {
    if (!this.raidState?.active) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(RAID_ARENA_X, RAID_ARENA_Y, RAID_ARENA_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = '#1e1b4b';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#a855f7';
    ctx.stroke();
    ctx.restore();
  }

  private drawIslands(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (const isl of ISLANDS_2D) {
      ctx.save();
      const foamPulse = Math.sin(this.time * 2.4) * 5;
      // Shoreline foam ring
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, isl.radius + 18 + foamPulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.fill();

      // Sand rim
      ctx.beginPath();
      ctx.arc(isl.x, isl.y, isl.radius, 0, Math.PI * 2);
      ctx.fillStyle =
        isl.id === 'sky_gears' ? '#f8fafc' : isl.id === 'laugh_tale' ? '#fde68a' : '#d6b67c';
      ctx.fill();

      if (isl.id === 'central') {
        // Left: Marine Blue-White Harbor; Right: Pirate Red-Black Docks
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, isl.radius - 26, Math.PI * 0.5, Math.PI * 1.5);
        ctx.fillStyle = '#1e3a5f';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(isl.x, isl.y, isl.radius - 26, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.fillStyle = '#3b1d28';
        ctx.fill();

        // Central Stone Plaza
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, 295, 0, Math.PI * 2);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Zone Labels
        ctx.font = 'bold 16px Plus Jakarta Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#93c5fd';
        ctx.fillText('⚓ KHU HẢI QUÂN', isl.x - 360, isl.y - 210);
        ctx.fillStyle = '#fca5a5';
        ctx.fillText('☠ KHU HẢI TẶC (Lv 1000–1500)', isl.x + 340, isl.y - 210);
      } else if (isl.id === 'dragon_island') {
        // Marble Temple & Blue Lava Volcano
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, isl.radius - 28, 0, Math.PI * 2);
        ctx.fillStyle = '#334155';
        ctx.fill();

        // Glowing cyan magma cracks
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 6;
        if (highGlow) {
          ctx.shadowColor = '#06b6d4';
          ctx.shadowBlur = 14;
        }
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + 0.3;
          ctx.beginPath();
          ctx.moveTo(isl.x, isl.y);
          ctx.lineTo(isl.x + Math.cos(ang) * 340, isl.y + Math.sin(ang) * 340);
          ctx.stroke();
        }
        // Volcano Crater
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, 105, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, 68 + Math.sin(this.time * 3) * 5, 0, Math.PI * 2);
        ctx.fillStyle = '#00f2ff';
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (isl.id === 'sky_gears') {
        // 5 Giant Rotating Golden Gears in background
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = highGlow ? 12 : 0;
        const gearOffsets = [
          [-260, -230, 115, 0.35],
          [260, -220, 125, -0.32],
          [0, -310, 95, 0.5],
          [-280, 210, 105, -0.4],
          [270, 220, 110, 0.38],
        ];
        for (const [gx, gy, gr, gSpd] of gearOffsets) {
          this.drawGear(ctx, isl.x + gx, isl.y + gy, gr, this.time * gSpd, '#eab308');
        }
        ctx.shadowBlur = 0;
        // Fluffy Cloud Floor
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, isl.radius - 26, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
      } else if (isl.id === 'laugh_tale') {
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, isl.radius - 26, 0, Math.PI * 2);
        ctx.fillStyle = '#92400e';
        ctx.fill();

        // Treasure Mounds
        for (let m = 0; m < 8; m++) {
          const a = (m / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(isl.x + Math.cos(a) * 230, isl.y + Math.sin(a) * 230, 46, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
        }

        // Giant Glowing Sacred Tree in Center
        if (highGlow) {
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 28;
        }
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, 115, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(isl.x, isl.y, 58, 0, Math.PI * 2);
        ctx.fillStyle = '#fef9c3';
        ctx.fill();
        ctx.shadowBlur = 0;

        // Barrier if still locked!
        if (!this.save.laughTaleUnlocked) {
          ctx.beginPath();
          ctx.arc(isl.x, isl.y, isl.radius + 32, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
          ctx.fill();
          ctx.lineWidth = 7;
          ctx.setLineDash([18, 12]);
          ctx.strokeStyle = '#f87171';
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = 'bold 18px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fecaca';
          ctx.fillText('🔒 KẾT GIỚI KHÓA — HẠ 3 SEA BEAST ĐỂ MỞ!', isl.x, isl.y - isl.radius - 46);
        }
      }

      // Island Name Header
      ctx.font = 'bold 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(isl.name, isl.x, isl.y - isl.radius + 32);
      ctx.restore();
    }
  }

  private drawGear(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    rot: number,
    color: string,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    const teeth = 12;
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.78;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.restore();
  }

  private drawNpcs(ctx: CanvasRenderingContext2D): void {
    for (const npc of NPCS_2D) {
      ctx.save();
      ctx.translate(npc.x, npc.y);

      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = npc.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Quest Giver yellow "!" bounce icon
      if (npc.kind === 'quest_giver') {
        const bounce = Math.sin(this.time * 5) * 4;
        ctx.font = 'bold 26px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('!', 0, -34 + bounce);
      }

      ctx.font = 'bold 12px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(npc.name, 0, 38);
      ctx.restore();
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      ctx.save();
      const airScale = e.airborneTimer > 0 ? 1.25 : 1.0;
      const airOffset = e.airborneTimer > 0 ? -Math.sin((e.airborneTimer / 0.85) * Math.PI) * 34 : 0;
      ctx.translate(e.x, e.y + airOffset);
      ctx.scale(airScale, airScale);

      if (highGlow && e.def.isBoss) {
        ctx.shadowColor = e.def.accentColor;
        ctx.shadowBlur = 18;
      }

      // Shadow under airborne enemy
      ctx.beginPath();
      ctx.ellipse(0, 12 - airOffset, e.def.radius * 0.85, e.def.radius * 0.35, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fill();

      // Body
      ctx.beginPath();
      ctx.arc(0, 0, e.def.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.def.color;
      ctx.fill();
      ctx.lineWidth = e.def.isBoss ? 4 : 2.5;
      ctx.strokeStyle = e.burnTimer > 0 ? '#00f2ff' : e.stunTimer > 0 ? '#fde047' : e.def.accentColor;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Facing eyes
      ctx.fillStyle = '#ffffff';
      const ex = Math.cos(e.facing) * (e.def.radius * 0.48);
      const ey = Math.sin(e.facing) * (e.def.radius * 0.48);
      ctx.beginPath();
      ctx.arc(ex, ey, e.def.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Name & Mini HP bar
      ctx.font = 'bold 11px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = e.def.friendlyToFaction === this.save.faction ? '#93c5fd' : '#f8fafc';
      ctx.fillText(
        `${e.def.name} [Lv.${e.def.level}]`,
        0,
        -e.def.radius - 16,
      );

      const barW = e.def.isBoss ? 76 : 48;
      const pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(-barW / 2, -e.def.radius - 11, barW, 6);
      ctx.fillStyle = e.def.friendlyToFaction === this.save.faction ? '#38bdf8' : '#ef4444';
      ctx.fillRect(-barW / 2, -e.def.radius - 11, barW * pct, 6);

      ctx.restore();
    }
  }

  private drawSeaBeasts(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (const sb of this.seaBeasts) {
      if (!sb.alive) continue;
      ctx.save();

      // Laser 1s Red Warning Line!
      if (sb.laserWarnTimer > 0) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
        ctx.lineWidth = 5;
        ctx.setLineDash([14, 8]);
        ctx.beginPath();
        ctx.moveTo(sb.x, sb.y);
        ctx.lineTo(
          sb.x + Math.cos(sb.laserAimAngle) * 950,
          sb.y + Math.sin(sb.laserAimAngle) * 950,
        );
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.translate(sb.x, sb.y);
      if (highGlow) {
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 24;
      }

      // Colossal segmented sea serpent dragon
      const headAng = Math.atan2(this.py - sb.y, this.px - sb.x);
      for (let s = 4; s >= 0; s--) {
        const segR = 54 - s * 7;
        const ox = -Math.cos(headAng) * s * 34 + Math.sin(this.time * 5 + s) * 14;
        const oy = -Math.sin(headAng) * s * 34 + Math.cos(this.time * 5 + s) * 14;
        ctx.beginPath();
        ctx.arc(ox, oy, segR, 0, Math.PI * 2);
        ctx.fillStyle = sb.hurtFlash > 0 ? '#ffffff' : s === 0 ? '#0284c7' : '#0369a1';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#7dd3fc';
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      ctx.font = 'bold 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText(`${sb.name} (${sb.hp.toLocaleString()} HP)`, 0, -68);
      ctx.restore();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    if (this.leopardInvisibleTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(this.px, this.py, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(this.px, this.py);

    // Boat hull if sailing
    if (this.inBoat) {
      ctx.save();
      ctx.rotate(this.facing);
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(42, 0);
      ctx.lineTo(-30, 22);
      ctx.lineTo(-38, 0);
      ctx.lineTo(-30, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Buddha 3.5x scale!
    const scale = this.isBuddhaForm
      ? 2.85
      : this.isLeopardForm
        ? 1.38
        : this.isKitsuneForm
          ? 1.45
          : 1.0;
    ctx.scale(scale, scale);

    // Race V3 aura / Shark water shield
    if (this.raceV3Active > 0) {
      const rColor = RACES_2D[this.save.race].glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, 32 + Math.sin(this.time * 12) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = rColor;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (highGlow) {
      ctx.shadowColor = this.isBuddhaForm
        ? '#fde047'
        : this.isKitsuneForm
          ? '#00f2ff'
          : this.isLeopardForm
            ? '#f97316'
            : FRUITS_2D[this.save.equippedFruit].glowColor;
      ctx.shadowBlur = 16;
    }

    // Buddha Rotating Dharma Halo
    if (this.isBuddhaForm) {
      ctx.save();
      ctx.rotate(this.time * 1.4);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 28, Math.sin(a) * 28, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      }
      ctx.restore();
    }

    // Kitsune glowing tails (1..3 before transform, 9 tails when transformed!)
    if (this.save.equippedFruit === 'kitsune') {
      const tailCount = this.isKitsuneForm ? 9 : Math.floor(this.furyMeter / 33.3);
      for (let t = 0; t < tailCount; t++) {
        const fan = (t - (tailCount - 1) / 2) * 0.28 + Math.sin(this.time * 6 + t) * 0.08;
        const ang = this.facing + Math.PI + fan;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 38, Math.sin(ang) * 38);
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#00f2ff';
        ctx.stroke();
      }
    }

    // Rolling Donut / Burning Wheel override
    if (this.isRollerDonut || this.isBurningWheel) {
      ctx.rotate(this.time * 18);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.lineWidth = 10;
      ctx.strokeStyle = this.isBurningWheel ? '#f97316' : '#f8fafc';
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
      return;
    }

    // Race V3 Passive Visuals (Angel wings, Mink ears, Ghoul horns)
    if (this.save.race === 'angel') {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(-18, 0, 14, 7, -0.4, 0, Math.PI * 2);
      ctx.ellipse(18, 0, 14, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.save.race === 'mink') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-9, -27, 5, 14);
      ctx.fillRect(4, -27, 5, 14);
    } else if (this.save.race === 'ghoul') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(-16, -28);
      ctx.lineTo(-4, -18);
      ctx.moveTo(10, -14);
      ctx.lineTo(16, -28);
      ctx.lineTo(4, -18);
      ctx.fill();
    }

    // Character Body (Blocky Roblox-inspired HD 2D avatar)
    ctx.rotate(this.facing);
    ctx.fillStyle = this.isBuddhaForm
      ? '#facc15'
      : this.isLeopardForm
        ? '#f97316'
        : this.isKitsuneForm
          ? '#e0f2fe'
          : this.save.faction === 'pirate'
            ? '#dc2626'
            : '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-16, -16, 32, 32, 8);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Leopard glowing spots
    if (this.isLeopardForm) {
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(-6, -6, 4, 0, Math.PI * 2);
      ctx.arc(-7, 6, 3.5, 0, Math.PI * 2);
      ctx.arc(3, -8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Visor / eyes facing forward
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, -9, 7, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, -6, 4, 4);
    ctx.fillRect(8, 2, 4, 4);

    // Gun held in right hand when Slot 2 active
    if (this.weaponSlot === 2) {
      const gun = GUNS_2D[this.save.equippedGun];
      ctx.fillStyle = gun.color;
      ctx.fillRect(12, 8, 18, 6);
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  private drawGroundZones(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (const z of this.groundZones) {
      const alpha = Math.min(1, z.life / Math.min(1, z.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha * 0.42;
      if (highGlow) {
        ctx.shadowColor = z.color;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fillStyle = z.color;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = z.color;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawTornadoes(ctx: CanvasRenderingContext2D): void {
    for (const t of this.tornadoes) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(this.time * 14);
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 5;
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(0, 0, (t.radius * r) / 3, 0, Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawDelayedStrikes(ctx: CanvasRenderingContext2D): void {
    for (const s of this.delayedStrikes) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = s.fromPlayer ? s.color : '#ef4444';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = s.fromPlayer ? 'rgba(255,255,255,0.08)' : 'rgba(239,68,68,0.16)';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAfterimages(ctx: CanvasRenderingContext2D): void {
    for (const a of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = (a.life / a.maxLife) * 0.65;
      ctx.translate(a.x, a.y);
      ctx.rotate(a.facing);
      ctx.scale(a.scale, a.scale);
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.roundRect(-15, -15, 30, 30, 7);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (let i = 0; i < this.shockwaves.activeCount; i++) {
      const s = this.shockwaves.items[i];
      const prog = 1 - s.life / s.maxLife;
      const r = s.radiusStart + (s.radiusEnd - s.radiusStart) * prog;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      if (highGlow) {
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 16;
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * (1 - prog * 0.45);

      if (s.kind === 'slash_arc') {
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, s.angle - s.arcSpread * 0.5, s.angle + s.arcSpread * 0.5);
        ctx.stroke();
      } else if (s.kind === 'pillar') {
        ctx.fillStyle = s.color;
        ctx.globalAlpha *= 0.45;
        ctx.fillRect(s.x - r * 0.42, s.y - 420, r * 0.84, 420);
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        if (s.fillAlpha > 0) {
          ctx.fillStyle = s.color;
          ctx.globalAlpha *= s.fillAlpha;
          ctx.fill();
          ctx.globalAlpha = Math.max(0, 1 - prog);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (let i = 0; i < this.projectiles.activeCount; i++) {
      const p = this.projectiles.items[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      if (highGlow) {
        ctx.shadowColor = p.glowColor;
        ctx.shadowBlur = 16;
      }
      ctx.fillStyle = p.color;
      if (p.shape === 'kitsune_slash') {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, -1.1, 1.1);
        ctx.lineWidth = 7;
        ctx.strokeStyle = p.glowColor;
        ctx.stroke();
      } else if (p.shape === 'mochi_fist') {
        // Long stretchy white mochi arm + Haki black-red fist
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-55, -10, 55, 20);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(6, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, highGlow: boolean): void {
    for (let i = 0; i < this.particles.activeCount; i++) {
      const p = this.particles.items[i];
      const frac = Math.max(0, p.life / p.maxLife);
      const sz = p.sizeEnd + (p.sizeStart - p.sizeEnd) * frac;
      ctx.save();
      ctx.globalAlpha = p.alpha * frac;
      if (highGlow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, sz), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < this.floatingTexts.activeCount; i++) {
      const t = this.floatingTexts.items[i];
      ctx.globalAlpha = Math.min(1, t.life / (t.maxLife * 0.4));
      ctx.font = `bold ${t.fontSize}px JetBrains Mono, monospace`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  // =========================================================================
  // HELPERS, EVENTS & HUD SNAPSHOT
  // =========================================================================
  private clampWorld(v: number): number {
    return Math.max(-WORLD_HALF_SIZE, Math.min(WORLD_HALF_SIZE, v));
  }

  private getNearestIsland(x: number, y: number) {
    let best = ISLANDS_2D[0];
    let bestD = Infinity;
    for (const isl of ISLANDS_2D) {
      const d = Math.hypot(x - isl.x, y - isl.y);
      if (d < bestD) {
        bestD = d;
        best = isl;
      }
    }
    return best;
  }

  private isOnAnyLand(x: number, y: number): boolean {
    for (const isl of ISLANDS_2D) {
      if (Math.hypot(x - isl.x, y - isl.y) <= isl.radius) return true;
    }
    return false;
  }

  private distanceFromNearestIslandEdge(x: number, y: number): number {
    let minEdge = Infinity;
    for (const isl of ISLANDS_2D) {
      const edge = Math.hypot(x - isl.x, y - isl.y) - isl.radius;
      if (edge < minEdge) minEdge = edge;
    }
    return Math.max(0, minEdge);
  }

  private findNearbyNpc(): NpcDef | null {
    for (const npc of NPCS_2D) {
      if (Math.hypot(this.px - npc.x, this.py - npc.y) <= 78) {
        return npc;
      }
    }
    return null;
  }

  private emitHud(): void {
    let activeBoss: BossHudInfo | null = null;
    let bestBossDist = 780;
    for (const e of this.enemies) {
      if (!e.alive || !e.def.isBoss) continue;
      const d = Math.hypot(e.x - this.px, e.y - this.py);
      if (d < bestBossDist) {
        bestBossDist = d;
        activeBoss = {
          id: e.id,
          name: e.def.name,
          level: e.def.level,
          hp: e.hp,
          maxHp: e.maxHp,
          color: e.def.accentColor,
        };
      }
    }

    const nearest = this.getNearestIsland(this.px, this.py);
    const areaName = this.raidState?.active
      ? `Phó Bản Raid (${this.raidState.theme.toUpperCase()})`
      : Math.hypot(this.px - nearest.x, this.py - nearest.y) <= nearest.radius + 70
        ? `${nearest.name} (${nearest.levelRange})`
        : this.seaEventActive
          ? 'Vùng Biển Đỏ — 3 Sea Beast!'
          : 'Biển Sâu Sea 4';

    const radarEntities: HudSnapshot['radarEntities'] = [];
    for (const npc of NPCS_2D) {
      radarEntities.push({ x: npc.x, y: npc.y, kind: 'npc', color: npc.color });
    }
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const isAlly = e.def.friendlyToFaction === this.save.faction;
      radarEntities.push({
        x: e.x,
        y: e.y,
        kind: isAlly ? 'ally' : e.def.isBoss ? 'boss' : 'enemy',
        color: isAlly ? '#60a5fa' : e.def.isBoss ? '#facc15' : '#ef4444',
      });
    }
    for (const sb of this.seaBeasts) {
      if (!sb.alive) continue;
      radarEntities.push({ x: sb.x, y: sb.y, kind: 'seabeast', color: '#38bdf8' });
    }

    const lt = ISLANDS_2D[3];
    const nearbyLaughTaleGate =
      !this.save.laughTaleUnlocked && Math.hypot(this.px - lt.x, this.py - lt.y) <= lt.radius + 130;

    this.cb.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      weaponSlot: this.weaponSlot,
      skillCooldowns: { ...this.skillCd },
      skillMaxCooldowns: { ...this.skillMaxCd },
      gunCooldowns: { ...this.gunCd },
      gunMaxCooldowns: { ...this.gunMaxCd },
      raceV3Cooldown: this.raceV3Cd,
      raceV3MaxCooldown: this.raceV3MaxCd,
      raceV3ActiveRemaining: this.raceV3Active,
      dashCooldown: this.dashCd,
      dashMaxCooldown: 1.4,
      furyMeter: this.furyMeter,
      isLeopardForm: this.isLeopardForm,
      isKitsuneForm: this.isKitsuneForm,
      isBuddhaForm: this.isBuddhaForm,
      isRollerDonut: this.isRollerDonut,
      isBurningWheel: this.isBurningWheel,
      inBoat: this.inBoat,
      shiftLock: this.shiftLock,
      playerX: this.px,
      playerY: this.py,
      currentAreaName: areaName,
      nearbyNpc: this.findNearbyNpc(),
      nearbyLaughTaleGate,
      seaDangerTimer: this.seaDangerTimer,
      seaEventActive: this.seaEventActive,
      seaBeasts: this.seaBeasts
        .filter((s) => s.alive)
        .map((s) => ({
          id: s.id,
          name: s.name,
          level: 3000,
          hp: s.hp,
          maxHp: s.maxHp,
          color: '#38bdf8',
        })),
      activeBoss,
      raid: this.raidState
        ? {
            active: true,
            theme: this.raidState.theme,
            wave: this.raidState.wave,
            maxWaves: this.raidState.maxWaves,
            enemiesLeft: this.enemies.filter((m) => m.isRaidMob && m.alive).length,
          }
        : null,
      radarEntities,
    });
  }

  private attachEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  private handleResize = (): void => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (e.button === 0 && !this.paused) {
      this.mouseDown = true;
      this.performM1();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      e.preventDefault();
      this.cb.onToggleModal('menu');
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      this.cb.onToggleModal('stats');
      return;
    }
    if (e.code === 'KeyB') {
      e.preventDefault();
      this.cb.onToggleModal('backpack');
      return;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      if (!e.repeat) this.toggleShiftLock();
      return;
    }
    if (this.paused) return;

    this.keys.add(e.code);

    if (e.code === 'Digit1') this.setWeaponSlot(1);
    else if (e.code === 'Digit2') this.setWeaponSlot(2);
    else if (e.code === 'KeyE') this.interactNearestNpc();
    else if (e.code === 'KeyT') this.triggerRaceV3();
    else if (e.code === 'KeyZ') this.triggerSkill('Z');
    else if (e.code === 'KeyX') this.triggerSkill('X');
    else if (e.code === 'KeyC') this.triggerSkill('C');
    else if (e.code === 'KeyV') this.triggerSkill('V');
    else if (e.code === 'KeyF') this.triggerSkill('F');
    else if ((e.code === 'KeyQ' || e.code === 'Space') && !this.inBoat) {
      e.preventDefault();
      if (this.dashCd <= 0 && this.energy >= 12) {
        this.dashCd = 1.4;
        this.dashTimer = 0.22;
        this.energy -= 12;
        const ang = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
        this.dashDirX = Math.cos(ang);
        this.dashDirY = Math.sin(ang);
        sound2D.playDash();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };
}
