import * as THREE from 'three';
import {
  animateKitsuneModel,
  animateLeopardModel,
  createKitsuneModel,
  createLeopardModel,
  KitsuneRig,
  LeopardRig,
} from './BeastModels';
import { animateDragonModel, createDragonModel, DragonRig, resetDragonPath } from './DragonModel';
import { NikaVfxPool } from './nikaVfxPool';
import { soundFX } from './sound';
import { VfxManager } from './vfx';
import { PlayerBotHudItem, PlayerBotMode, PlayerBotType, TerminalHackTarget } from '../types/game';

export const MAX_ACTIVE_PLAYER_BOTS = 6;

const BOT_NAMES: Record<PlayerBotType, string[]> = {
  dragon: ['Kaido_VIP', 'DragonKing_VN', 'HỏaLong_Sama', 'Ryujin_PvP'],
  gear5: ['JoyBoy_Nika', 'Luffy_Gear5', 'SunGod_Pro', 'Nika_Warrior'],
  leopard: ['RobLucci_99', 'Leo_BloxPvP', 'BáoHoàngKim', 'Apex_Leopard'],
  kitsune: ['Kitsune_9Tails', 'HồLy_CửuVĩ', 'CyanFox_Ez', 'SpiritFox_VN'],
};

const _toTarget = new THREE.Vector3();
const _sideVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _lookPt = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

interface BotProjectile {
  mesh: THREE.Mesh;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  color: number;
  ownerBotId: string;
  ownerMode: PlayerBotMode;
  homing: boolean;
  explodeRadius: number;
  kind: 'laser' | 'fireball' | 'foxfire' | 'kaminari';
}

interface BotVisuals {
  root: THREE.Group;
  humanGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  overheadSprite: THREE.Sprite;
  overheadCanvas: HTMLCanvasElement;
  overheadCtx: CanvasRenderingContext2D;
  overheadTex: THREE.CanvasTexture;
  // Type-specific attachments
  dragonWings?: THREE.Group;
  dragonRig?: DragonRig;
  heatBeamMesh?: THREE.Mesh;
  nikaHair?: THREE.Group;
  nikaScarf?: THREE.Mesh;
  bajrangFist?: THREE.Mesh;
  leopardRig?: LeopardRig;
  kitsuneRig?: KitsuneRig;
  fireTornadoMesh?: THREE.Mesh;
}

export interface BotExternalTarget {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  height: number;
  isBoss?: boolean;
  kind: 'enemy' | 'seabeast' | 'titan' | 'kraken' | 'player';
  ref?: unknown;
}

export interface BotCombatCallbacks {
  groundHeightAt: (x: number, z: number) => number;
  getPlayerPos: () => THREE.Vector3;
  isPlayerTargetable: () => boolean;
  getAllyTargets: () => BotExternalTarget[];
  damageExternalTarget: (target: BotExternalTarget, dmg: number, hitPos: THREE.Vector3, knockback: number) => void;
  damagePlayer: (dmg: number, sourcePos: THREE.Vector3) => void;
  emitFloatingText: (worldPos: THREE.Vector3, text: string, color: string, isCrit?: boolean) => void;
  onBotDefeated?: (botType: PlayerBotType) => void;
}

interface ActiveBot {
  id: string;
  name: string;
  type: PlayerBotType;
  mode: PlayerBotMode;
  bounty: number;
  hp: number;
  maxHp: number;
  fury: number;
  maxFury: number;
  isDragonForm: boolean;
  dragonBeamTimer: number;
  dragonMeteorTimer: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  velY: number;
  yaw: number;
  onGround: boolean;
  dashCooldown: number;
  dashTimer: number;
  dashDir: THREE.Vector3;
  jumpCooldown: number;
  m1Cooldown: number;
  skillCooldowns: [number, number, number]; // Z, X, C
  skillRotateIdx: number;
  swingTimer: number;
  bajrangTimer: number;
  tornadoTimer: number;
  walkPhase: number;
  trailAccum: number;
  systemLockTimer: number;
  lastHudKey: string;
  visuals: BotVisuals;
}

function makeHumanoidRig(type: PlayerBotType): Omit<
  BotVisuals,
  'overheadSprite' | 'overheadCanvas' | 'overheadCtx' | 'overheadTex'
> {
  const root = new THREE.Group();
  const humanGroup = new THREE.Group();
  root.add(humanGroup);

  const palette =
    type === 'dragon'
      ? { torso: 0x991b1b, accent: 0xfacc15, skin: 0xf6c89f, pants: 0x1c1917 }
      : type === 'gear5'
        ? { torso: 0xffffff, accent: 0xe9d5ff, skin: 0xfff5f5, pants: 0xffffff }
        : type === 'leopard'
          ? { torso: 0xf97316, accent: 0xfef08a, skin: 0xfbbf24, pants: 0x7c2d12 }
          : { torso: 0x0ea5e9, accent: 0x67e8f9, skin: 0xe0f2fe, pants: 0x1e3a8a };

  const torsoMat = new THREE.MeshStandardMaterial({
    color: palette.torso,
    emissive: palette.accent,
    emissiveIntensity: type === 'gear5' ? 0.42 : 0.2,
    roughness: 0.4,
    metalness: type === 'dragon' ? 0.55 : 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.52), torsoMat);
  torso.position.y = 1.58;
  torso.castShadow = true;
  humanGroup.add(torso);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.72, 12), skinMat);
  head.position.y = 2.48;
  head.castShadow = true;
  humanGroup.add(head);

  // Expressive glowing visor/eyes facing +Z
  const eyeMat = new THREE.MeshBasicMaterial({
    color: type === 'dragon' ? 0xfacc15 : type === 'gear5' ? 0xc084fc : 0x38bdf8,
  });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), eyeMat);
  eyeL.position.set(-0.14, 2.52, 0.39);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), eyeMat);
  eyeR.position.set(0.14, 2.52, 0.39);
  humanGroup.add(eyeL, eyeR);

  const makeArm = (x: number) => {
    const p = new THREE.Group();
    p.position.set(x, 2.0, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.32), type === 'dragon' ? accentMat : skinMat);
    m.position.y = -0.4;
    p.add(m);
    humanGroup.add(p);
    return p;
  };
  const makeLeg = (x: number) => {
    const p = new THREE.Group();
    p.position.set(x, 1.05, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.95, 0.38), pantsMat);
    m.position.y = -0.45;
    p.add(m);
    humanGroup.add(p);
    return p;
  };

  const leftArm = makeArm(-0.68);
  const rightArm = makeArm(0.68);
  const leftLeg = makeLeg(-0.24);
  const rightLeg = makeLeg(0.24);

  const visuals: Omit<BotVisuals, 'overheadSprite' | 'overheadCanvas' | 'overheadCtx' | 'overheadTex'> = {
    root,
    humanGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  };

  if (type === 'dragon') {
    // Dragon Scale Shoulder Pauldrons + Glowing Dragon Wings + Full 30-Segment Eastern Dragon Rig
    const pauldronL = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.55, 5), accentMat);
    pauldronL.position.set(-0.68, 2.2, 0);
    pauldronL.rotation.z = 0.6;
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.68;
    pauldronR.rotation.z = -0.6;
    humanGroup.add(pauldronL, pauldronR);

    const dragonWings = new THREE.Group();
    dragonWings.position.set(0, 1.85, -0.28);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([0, 0, 0, 2.2, 1.4, -0.6, 1.8, -0.7, -0.2]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    wingGeo.computeVertexNormals();
    const wR = new THREE.Mesh(wingGeo, wingMat);
    const wL = new THREE.Mesh(wingGeo, wingMat);
    wL.scale.x = -1;
    dragonWings.add(wL, wR);
    humanGroup.add(dragonWings);
    visuals.dragonWings = dragonWings;

    const dragonRig = createDragonModel();
    dragonRig.root.visible = false;
    root.add(dragonRig.root);
    visuals.dragonRig = dragonRig;

    const beamGeo = new THREE.CylinderGeometry(0.45, 0.9, 1, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 0.5);
    const heatBeamMesh = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    heatBeamMesh.visible = false;
    root.add(heatBeamMesh);
    visuals.heatBeamMesh = heatBeamMesh;
  } else if (type === 'gear5') {
    const nikaHair = new THREE.Group();
    nikaHair.position.set(0, 2.82, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe9d5ff,
      emissiveIntensity: 0.65,
    });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 5), tuftMat);
      tuft.position.set(Math.cos(ang) * 0.26, 0.14, Math.sin(ang) * 0.26);
      tuft.rotation.z = -Math.cos(ang) * 0.65;
      tuft.rotation.x = Math.sin(ang) * 0.65;
      nikaHair.add(tuft);
    }
    humanGroup.add(nikaHair);
    visuals.nikaHair = nikaHair;

    const nikaScarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.16, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    );
    nikaScarf.position.set(0, 2.15, -0.1);
    nikaScarf.rotation.x = 0.25;
    humanGroup.add(nikaScarf);
    visuals.nikaScarf = nikaScarf;

    const bajrangFist = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0x0f071c,
        emissive: 0x9333ea,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    );
    bajrangFist.visible = false;
    root.add(bajrangFist);
    visuals.bajrangFist = bajrangFist;
  } else if (type === 'leopard') {
    const leopardRig = createLeopardModel();
    leopardRig.root.visible = true;
    humanGroup.visible = false; // Transform straight into muscular Leopard form
    root.add(leopardRig.root);
    visuals.leopardRig = leopardRig;

    const fireTornadoMesh = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 13, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    fireTornadoMesh.position.y = 6.5;
    fireTornadoMesh.visible = false;
    root.add(fireTornadoMesh);
    visuals.fireTornadoMesh = fireTornadoMesh;
  } else if (type === 'kitsune') {
    const kitsuneRig = createKitsuneModel();
    kitsuneRig.root.visible = true;
    humanGroup.visible = false; // Transform straight into 9-tailed Fox form
    root.add(kitsuneRig.root);
    visuals.kitsuneRig = kitsuneRig;
  }

  return visuals;
}

export class PlayerBotSystem {
  private readonly scene: THREE.Scene;
  private readonly vfx: VfxManager;
  private readonly nikaVfx: NikaVfxPool;
  private readonly bots: ActiveBot[] = [];
  private readonly projectiles: BotProjectile[] = [];
  private botSeq = 1;

  constructor(scene: THREE.Scene, vfx: VfxManager, nikaVfx: NikaVfxPool) {
    this.scene = scene;
    this.vfx = vfx;
    this.nikaVfx = nikaVfx;

    // Pre-allocate 36 bot projectiles (zero runtime allocation!)
    const projGeo = new THREE.SphereGeometry(0.62, 10, 8);
    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(
        projGeo,
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      mesh.visible = false;
      scene.add(mesh);
      this.projectiles.push({
        mesh,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        damage: 0,
        color: 0x38bdf8,
        ownerBotId: '',
        ownerMode: 'enemy',
        homing: false,
        explodeRadius: 4.5,
        kind: 'fireball',
      });
    }
  }

  public getBots(): ReadonlyArray<ActiveBot> {
    return this.bots;
  }

  public getHudItems(): PlayerBotHudItem[] {
    return this.bots.map((b) => ({
      id: b.id,
      name: b.name,
      type: b.type,
      mode: b.mode,
      hp: Math.max(0, Math.round(b.hp)),
      maxHp: b.maxHp,
      bounty: b.bounty,
      isDragonForm: b.isDragonForm,
      x: b.pos.x,
      z: b.pos.z,
    }));
  }

  public getTargetsForPlayer(): Array<{ id: string; pos: THREE.Vector3; radius: number; height: number }> {
    return this.bots
      .filter((b) => b.mode === 'enemy' && b.hp > 0)
      .map((b) => ({
        id: b.id,
        pos: b.pos,
        radius: b.isDragonForm ? 7.5 : 2.6,
        height: b.isDragonForm ? 16.0 : 5.5,
      }));
  }

  public damageBot(
    botId: string,
    rawDmg: number,
    knockback: number,
    sourcePos: THREE.Vector3,
    knockup: number,
    callbacks: BotCombatCallbacks,
  ): boolean {
    const bot = this.bots.find((b) => b.id === botId);
    if (!bot || bot.hp <= 0) return false;

    const finalDmg = Math.max(1, Math.round(rawDmg));
    bot.hp = Math.max(0, bot.hp - finalDmg);
    if (bot.type === 'dragon' && !bot.isDragonForm) {
      bot.fury = Math.min(bot.maxFury, bot.fury + 12);
    }

    _toTarget.subVectors(bot.pos, sourcePos);
    _toTarget.y = 0;
    if (_toTarget.lengthSq() > 0.001) {
      _toTarget.normalize();
      const resist = bot.isDragonForm ? 0.25 : 0.85;
      bot.vel.x += _toTarget.x * knockback * resist;
      bot.vel.z += _toTarget.z * knockback * resist;
    }
    if (knockup > 0) {
      bot.velY = Math.max(bot.velY, knockup * (bot.isDragonForm ? 0.45 : 0.9));
      bot.onGround = false;
    }

    callbacks.emitFloatingText(
      bot.pos.clone().add(new THREE.Vector3(0, bot.isDragonForm ? 10 : 4.2, 0)),
      `-${finalDmg.toLocaleString()}`,
      bot.mode === 'enemy' ? '#facc15' : '#38bdf8',
      finalDmg >= 5000,
    );

    if (bot.hp <= 0) {
      this.vfx.spawnSphereBurst(bot.pos.clone().add(new THREE.Vector3(0, 2, 0)), 0xfacc15, 2.0, 12, 0.55);
      this.vfx.spawnRingWave(bot.pos, 0xef4444, 1.5, 10, 0.45);
      soundFX.playLevelUp();
      callbacks.onBotDefeated?.(bot.type);
      this.removeBot(bot.id);
    }
    return true;
  }

  public summonBot(
    type: PlayerBotType,
    mode: PlayerBotMode,
    playerPos: THREE.Vector3,
    groundHeightAt: (x: number, z: number) => number,
  ): { ok: boolean; message: string } {
    if (this.bots.length >= MAX_ACTIVE_PLAYER_BOTS) {
      return {
        ok: false,
        message: `Đã đạt giới hạn tối đa ${MAX_ACTIVE_PLAYER_BOTS} Player Bot cùng lúc!`,
      };
    }

    const ang = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 8;
    const sx = THREE.MathUtils.clamp(playerPos.x + Math.cos(ang) * dist, -1350, 1350);
    const sz = THREE.MathUtils.clamp(playerPos.z + Math.sin(ang) * dist, -1350, 1350);
    const gy = Math.max(0.5, groundHeightAt(sx, sz));
    // Preserve high temple height if player is in Temple of Time
    const spawnY = playerPos.y > 25 ? Math.max(playerPos.y, gy) : gy;

    const names = BOT_NAMES[type];
    const name = `${names[(this.botSeq - 1) % names.length]} #${this.botSeq}`;
    const id = `pbot_${this.botSeq++}`;
    const maxHp = type === 'dragon' ? 180_000 : type === 'gear5' ? 150_000 : 120_000;
    const bounty = (2_500_000 + Math.floor(Math.random() * 25_000_000));

    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 112;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
    );
    sprite.scale.set(6.4, 2.0, 1);
    sprite.position.set(0, 4.4, 0);

    const baseVisuals = makeHumanoidRig(type);
    baseVisuals.root.add(sprite);
    baseVisuals.root.position.set(sx, spawnY, sz);
    this.scene.add(baseVisuals.root);

    const bot: ActiveBot = {
      id,
      name,
      type,
      mode,
      bounty,
      hp: maxHp,
      maxHp,
      fury: type === 'dragon' ? 35 : 0,
      maxFury: 100,
      isDragonForm: false,
      dragonBeamTimer: 0,
      dragonMeteorTimer: 0,
      pos: new THREE.Vector3(sx, spawnY, sz),
      vel: new THREE.Vector3(),
      velY: 0,
      yaw: Math.random() * Math.PI * 2,
      onGround: true,
      dashCooldown: 0.5,
      dashTimer: 0,
      dashDir: new THREE.Vector3(),
      jumpCooldown: 0,
      m1Cooldown: 0.8,
      skillCooldowns: [1.5, 2.5, 4.0],
      skillRotateIdx: 0,
      swingTimer: 0,
      bajrangTimer: 0,
      tornadoTimer: 0,
      walkPhase: 0,
      trailAccum: 0,
      systemLockTimer: 0,
      lastHudKey: '',
      visuals: {
        ...baseVisuals,
        overheadSprite: sprite,
        overheadCanvas: canvas,
        overheadCtx: ctx,
        overheadTex: tex,
      },
    };

    this.redrawOverheadSprite(bot);
    this.bots.push(bot);
    this.vfx.spawnRingWave(bot.pos, mode === 'ally' ? 0x22c55e : 0xef4444, 1.0, 6.5, 0.45);
    soundFX.playDash();

    return {
      ok: true,
      message: `Đã triệu hồi ${name} (${mode === 'ally' ? 'Đồng Minh' : 'Kẻ Địch PvP'})!`,
    };
  }

  public removeBot(botId: string): void {
    const idx = this.bots.findIndex((b) => b.id === botId);
    if (idx < 0) return;
    const bot = this.bots[idx];
    this.scene.remove(bot.visuals.root);
    bot.visuals.overheadTex.dispose();
    this.bots.splice(idx, 1);
  }

  public clearAllBots(): void {
    while (this.bots.length > 0) {
      this.removeBot(this.bots[0].id);
    }
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  public setAllBotsMode(mode: PlayerBotMode): void {
    for (const b of this.bots) {
      b.mode = mode;
      b.lastHudKey = '';
      this.redrawOverheadSprite(b);
    }
  }

  public setBotSystemLock(botId: string, sec: number): boolean {
    const bot = this.bots.find((b) => b.id === botId);
    if (!bot || bot.hp <= 0) return false;
    bot.systemLockTimer = Math.max(bot.systemLockTimer, sec);
    bot.dashTimer = 0;
    bot.lastHudKey = '';
    this.redrawOverheadSprite(bot);
    return true;
  }

  public setBotHpRatio(botId: string, ratio: number): boolean {
    const bot = this.bots.find((b) => b.id === botId);
    if (!bot || bot.hp <= 0) return false;
    bot.hp = Math.max(1, Math.round(bot.maxHp * Math.max(0.0001, Math.min(1, ratio))));
    bot.lastHudKey = '';
    this.redrawOverheadSprite(bot);
    return true;
  }

  public convertBotMode(botId: string, mode: PlayerBotMode): boolean {
    const bot = this.bots.find((b) => b.id === botId);
    if (!bot || bot.hp <= 0) return false;
    bot.mode = mode;
    bot.lastHudKey = '';
    this.redrawOverheadSprite(bot);
    return true;
  }

  public deleteBotById(botId: string): boolean {
    const bot = this.bots.find((b) => b.id === botId);
    if (!bot) return false;
    this.vfx.spawnSphereBurst(bot.pos.clone().add(new THREE.Vector3(0, 2, 0)), 0x00f0ff, 2.2, 12, 0.55);
    this.vfx.spawnRingWave(bot.pos, 0xff003c, 1.5, 11, 0.45);
    this.removeBot(bot.id);
    return true;
  }

  public getHackableTargets(): TerminalHackTarget[] {
    return this.bots
      .filter((b) => b.hp > 0)
      .map((b) => ({
        id: b.id,
        name: b.name,
        hp: Math.round(b.hp),
        maxHp: b.maxHp,
        kind: 'bot' as const,
      }));
  }

  /**
   * Smart AI Reactive Dash Dodge when player attacks/casts skills toward nearby Enemy Bots
   */
  public notifyPlayerAttack(origin: THREE.Vector3, dir: THREE.Vector3): void {
    for (const bot of this.bots) {
      if (bot.mode !== 'enemy' || bot.dashCooldown > 0 || bot.hp <= 0 || bot.systemLockTimer > 0) continue;
      _toTarget.subVectors(bot.pos, origin);
      const dist = _toTarget.length();
      if (dist > 34) continue;
      const forwardDot = _toTarget.normalize().dot(dir);
      if (forwardDot > 0.45 || dist < 9.5) {
        // Sideways Soru/Dash dodge!
        _sideVec.crossVectors(dir, _worldUp).normalize();
        if (Math.random() < 0.5) _sideVec.negate();
        bot.dashDir.copy(_sideVec);
        bot.dashTimer = 0.24;
        bot.dashCooldown = 2.6;
        if (bot.onGround && Math.random() < 0.55) {
          bot.velY = 15.5;
          bot.onGround = false;
          this.vfx.spawnSkyJumpRing(bot.pos);
        }
        this.vfx.spawnDashWind(bot.pos, Math.atan2(_sideVec.x, _sideVec.z));
      }
    }
  }

  private redrawOverheadSprite(bot: ActiveBot): void {
    const hpPct = Math.round((bot.hp / bot.maxHp) * 50);
    const furyPct = Math.round((bot.fury / bot.maxFury) * 25);
    const locked = bot.systemLockTimer > 0 ? 1 : 0;
    const key = `${bot.mode}_${hpPct}_${furyPct}_${bot.isDragonForm ? 1 : 0}_${locked}`;
    if (key === bot.lastHudKey) return;
    bot.lastHudKey = key;

    const { overheadCtx: ctx, overheadCanvas: c, overheadTex: tex } = bot.visuals;
    ctx.clearRect(0, 0, c.width, c.height);

    // Pill card background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(12, 8, 336, 94, 14);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = locked ? '#00f0ff' : bot.mode === 'ally' ? '#22c55e' : '#ef4444';
    ctx.stroke();

    // Name + Mode Badge
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = locked ? '#00f0ff' : bot.mode === 'ally' ? '#86efac' : '#fca5a5';
    const tag = locked ? '[SYSTEM LOCKED]' : bot.mode === 'ally' ? '[ĐỒNG MINH]' : '[KẺ ĐỊCH]';
    ctx.fillText(`${tag} ${bot.name}`, 24, 34);

    // Bounty line
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`Bounty: $${(bot.bounty / 1_000_000).toFixed(1)}M`, 24, 56);

    // HP Bar
    const hpRatio = Math.max(0, Math.min(1, bot.hp / bot.maxHp));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 65, 312, 13);
    ctx.fillStyle = bot.mode === 'ally' ? '#22c55e' : '#ef4444';
    ctx.fillRect(24, 65, 312 * hpRatio, 13);

    // Dragon Fury Bar (for Dragon User Bot)
    if (bot.type === 'dragon') {
      const fRatio = Math.max(0, Math.min(1, bot.fury / bot.maxFury));
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(24, 83, 312, 9);
      ctx.fillStyle = bot.isDragonForm ? '#fb923c' : '#facc15';
      ctx.fillRect(24, 83, 312 * fRatio, 9);
    }

    tex.needsUpdate = true;
  }

  private spawnBotProjectile(opts: {
    bot: ActiveBot;
    origin: THREE.Vector3;
    vel: THREE.Vector3;
    color: number;
    size: number;
    damage: number;
    life: number;
    homing?: boolean;
    explodeRadius?: number;
    kind: BotProjectile['kind'];
  }): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.pos.copy(opts.origin);
    slot.vel.copy(opts.vel);
    slot.life = opts.life;
    slot.damage = opts.damage;
    slot.color = opts.color;
    slot.ownerBotId = opts.bot.id;
    slot.ownerMode = opts.bot.mode;
    slot.homing = Boolean(opts.homing);
    slot.explodeRadius = opts.explodeRadius ?? 4.5;
    slot.kind = opts.kind;

    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(opts.color);
    slot.mesh.position.copy(opts.origin);
    slot.mesh.scale.setScalar(opts.size);
    slot.mesh.visible = true;
  }

  private acquireTarget(bot: ActiveBot, cb: BotCombatCallbacks): BotExternalTarget | null {
    let best: BotExternalTarget | null = null;
    let bestDist = Infinity;

    if (bot.mode === 'ally') {
      // Target world enemies, bosses, sea beasts, titan, AND enemy player bots
      for (const t of cb.getAllyTargets()) {
        const d = t.pos.distanceTo(bot.pos);
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      for (const other of this.bots) {
        if (other.mode !== 'enemy' || other.hp <= 0) continue;
        const d = other.pos.distanceTo(bot.pos);
        if (d < bestDist) {
          bestDist = d;
          best = {
            id: other.id,
            pos: other.pos,
            radius: other.isDragonForm ? 7.5 : 2.5,
            height: 5,
            kind: 'enemy',
            ref: { isBot: true, botId: other.id },
          };
        }
      }
    } else {
      // Enemy Bot: hunts Player AND Ally Bots
      if (cb.isPlayerTargetable()) {
        const pPos = cb.getPlayerPos();
        const dp = pPos.distanceTo(bot.pos);
        bestDist = dp;
        best = {
          id: 'player',
          pos: pPos,
          radius: 1.8,
          height: 3.0,
          kind: 'player',
        };
      }
      for (const other of this.bots) {
        if (other.mode !== 'ally' || other.hp <= 0) continue;
        const d = other.pos.distanceTo(bot.pos);
        if (d < bestDist) {
          bestDist = d;
          best = {
            id: other.id,
            pos: other.pos,
            radius: other.isDragonForm ? 7.5 : 2.5,
            height: 5,
            kind: 'enemy',
            ref: { isBot: true, botId: other.id },
          };
        }
      }
    }
    return best;
  }

  private dealDamageToTarget(
    bot: ActiveBot,
    target: BotExternalTarget,
    dmg: number,
    hitPos: THREE.Vector3,
    kb: number,
    cb: BotCombatCallbacks,
  ): void {
    if (target.kind === 'player') {
      cb.damagePlayer(dmg, bot.pos);
      return;
    }
    const meta = target.ref as { isBot?: boolean; botId?: string } | undefined;
    if (meta?.isBot && meta.botId) {
      this.damageBot(meta.botId, dmg, kb, bot.pos, 4, cb);
      return;
    }
    cb.damageExternalTarget(target, dmg, hitPos, kb);
  }

  public update(dt: number, tWorld: number, cb: BotCombatCallbacks): void {
    // 1. Update All Active Bots
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (bot.hp <= 0) continue;

      bot.dashCooldown = Math.max(0, bot.dashCooldown - dt);
      bot.jumpCooldown = Math.max(0, bot.jumpCooldown - dt);
      bot.m1Cooldown = Math.max(0, bot.m1Cooldown - dt);
      bot.swingTimer = Math.max(0, bot.swingTimer - dt);
      bot.bajrangTimer = Math.max(0, bot.bajrangTimer - dt);
      bot.tornadoTimer = Math.max(0, bot.tornadoTimer - dt);
      bot.dragonBeamTimer = Math.max(0, bot.dragonBeamTimer - dt);
      bot.systemLockTimer = Math.max(0, bot.systemLockTimer - dt);
      for (let s = 0; s < 3; s++) {
        bot.skillCooldowns[s] = Math.max(0, bot.skillCooldowns[s] - dt);
      }

      if (bot.systemLockTimer > 0) {
        const gyLocked = cb.groundHeightAt(bot.pos.x, bot.pos.z);
        if (!bot.isDragonForm && bot.type !== 'gear5') {
          bot.velY -= 36 * dt;
          bot.pos.y = Math.max(gyLocked, bot.pos.y + bot.velY * dt);
          if (bot.pos.y <= gyLocked) {
            bot.velY = 0;
            bot.onGround = true;
          }
        }
        bot.visuals.root.position.copy(bot.pos);
        if (bot.visuals.heatBeamMesh) bot.visuals.heatBeamMesh.visible = false;
        this.redrawOverheadSprite(bot);
        continue;
      }

      // Passive Dragon Fury gain + Auto Transform at 100% Fury or <50% HP!
      if (bot.type === 'dragon' && !bot.isDragonForm) {
        bot.fury = Math.min(bot.maxFury, bot.fury + dt * 5.5);
        if (bot.fury >= bot.maxFury || bot.hp < bot.maxHp * 0.5) {
          bot.isDragonForm = true;
          bot.fury = bot.maxFury;
          bot.visuals.humanGroup.visible = false;
          if (bot.visuals.dragonRig) {
            bot.visuals.dragonRig.root.visible = true;
            resetDragonPath(bot.visuals.dragonRig, bot.pos, bot.yaw);
          }
          bot.visuals.overheadSprite.position.y = 11.5;
          bot.pos.y += 14;
          soundFX.playDragonRoar();
          this.vfx.spawnPillar(bot.pos, 0xef4444, 5.5, 44, 0.9);
          this.vfx.spawnRingWave(bot.pos, 0xfacc15, 3.0, 24.0, 0.75);
          cb.emitFloatingText(bot.pos.clone().add(new THREE.Vector3(0, 12, 0)), 'DRAGON FORM!', '#facc15', true);
        }
      }

      const target = this.acquireTarget(bot, cb);
      let isMoving = false;

      if (bot.dashTimer > 0) {
        bot.dashTimer -= dt;
        bot.pos.addScaledVector(bot.dashDir, 54 * dt);
        isMoving = true;
      } else if (target) {
        _toTarget.subVectors(target.pos, bot.pos);
        const horizDist = Math.hypot(_toTarget.x, _toTarget.z);
        const targetYaw = Math.atan2(_toTarget.x, _toTarget.z);

        let diff = targetYaw - bot.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bot.yaw += diff * Math.min(1, dt * 10);

        if (bot.isDragonForm) {
          // 30-segment Eastern Dragon circles majestically overhead & rains heat beams + meteors
          isMoving = true;
          const orbitAngle = tWorld * 0.95 + i * 1.4;
          const desiredX = target.pos.x + Math.cos(orbitAngle) * 24;
          const desiredZ = target.pos.z + Math.sin(orbitAngle) * 24;
          const desiredY = Math.max(target.pos.y + 18, cb.groundHeightAt(desiredX, desiredZ) + 18);
          const dx = desiredX - bot.pos.x;
          const dy = desiredY - bot.pos.y;
          const dz = desiredZ - bot.pos.z;
          bot.pos.x += dx * Math.min(1, dt * 2.2);
          bot.pos.y += dy * Math.min(1, dt * 2.2);
          bot.pos.z += dz * Math.min(1, dt * 2.2);
          bot.yaw = Math.atan2(dx, dz);

          // Downward Dragon Breath Heat Laser + Meteor Fireballs
          bot.dragonMeteorTimer -= dt;
          if (bot.dragonMeteorTimer <= 0) {
            bot.dragonMeteorTimer = 1.65;
            bot.dragonBeamTimer = 0.85;
            const mouth = bot.visuals.dragonRig?.headPos ?? bot.pos;
            const aim = _projVec.subVectors(target.pos, mouth).normalize();
            this.spawnBotProjectile({
              bot,
              origin: mouth.clone(),
              vel: aim.multiplyScalar(58),
              color: 0xff4500,
              size: 1.55,
              damage: 1450,
              life: 1.4,
              explodeRadius: 7.5,
              kind: 'fireball',
            });
            soundFX.playDragonRoar();
          }
          if (bot.visuals.heatBeamMesh) {
            if (bot.dragonBeamTimer > 0 && bot.visuals.dragonRig) {
              const mouth = bot.visuals.dragonRig.headPos;
              const len = Math.max(12, mouth.distanceTo(target.pos));
              bot.visuals.heatBeamMesh.visible = true;
              bot.visuals.heatBeamMesh.position.copy(mouth).sub(bot.pos);
              _lookPt.copy(target.pos).sub(bot.pos);
              bot.visuals.heatBeamMesh.lookAt(bot.pos.clone().add(_lookPt));
              bot.visuals.heatBeamMesh.scale.set(1.5, 1.5, len);
            } else {
              bot.visuals.heatBeamMesh.visible = false;
            }
          }
        } else {
          // Ground / Flight Combat Chasing
          const desiredDist = bot.type === 'gear5' ? 11.0 : 4.2;
          const spd =
            bot.type === 'leopard'
              ? 25
              : bot.type === 'kitsune'
                ? 24
                : bot.type === 'gear5'
                  ? 22
                  : 19;

          if (horizDist > desiredDist) {
            isMoving = true;
            bot.pos.x += (_toTarget.x / horizDist) * spd * dt;
            bot.pos.z += (_toTarget.z / horizDist) * spd * dt;
          }

          // Smart Sky Jump to climb or pressure airborne target
          if (
            bot.jumpCooldown <= 0 &&
            (target.pos.y > bot.pos.y + 3.5 || (horizDist > 22 && Math.random() < 0.02))
          ) {
            bot.jumpCooldown = 1.6;
            bot.velY = 18.5;
            bot.onGround = false;
            this.vfx.spawnSkyJumpRing(bot.pos);
          }

          // Combo Skill Execution
          const tryCastSkill = this.executeBotCombo(bot, target, horizDist, cb);
          if (!tryCastSkill && bot.m1Cooldown <= 0 && horizDist <= (bot.type === 'gear5' ? 13 : 6.2)) {
            bot.m1Cooldown = bot.type === 'leopard' ? 0.48 : 0.68;
            bot.swingTimer = 0.28;
            this.dealDamageToTarget(bot, target, 420, target.pos, 7, cb);
            this.vfx.spawnRingWave(target.pos, bot.type === 'kitsune' ? 0x38bdf8 : 0xfacc15, 0.7, 4.2, 0.28);
          }
        }
      }

      // Apply knockback velocity & gravity (Gear 5 & Dragon hover smoothly)
      bot.pos.x += bot.vel.x * dt;
      bot.pos.z += bot.vel.z * dt;
      bot.vel.x = THREE.MathUtils.damp(bot.vel.x, 0, 7, dt);
      bot.vel.z = THREE.MathUtils.damp(bot.vel.z, 0, 7, dt);

      const gy = cb.groundHeightAt(bot.pos.x, bot.pos.z);
      const canWaterWalk = bot.type === 'kitsune' || bot.type === 'gear5';
      const surfaceY = canWaterWalk ? Math.max(0.35, gy) : Math.max(-0.5, gy);

      if (!bot.isDragonForm) {
        if (bot.type === 'gear5') {
          const hoverY = Math.max(surfaceY + 2.4, target ? target.pos.y + 1.5 : surfaceY + 2.4);
          bot.pos.y = THREE.MathUtils.damp(bot.pos.y, hoverY, 4.5, dt);
          bot.velY = 0;
          bot.onGround = false;
        } else {
          bot.velY -= 36 * dt;
          bot.pos.y += bot.velY * dt;
          if (bot.pos.y <= surfaceY) {
            bot.pos.y = surfaceY;
            bot.velY = 0;
            bot.onGround = true;
          } else {
            bot.onGround = false;
          }
        }
      }

      // Apply transform & per-type 3D animations
      bot.visuals.root.position.copy(bot.pos);
      if (bot.isDragonForm && bot.visuals.dragonRig) {
        bot.visuals.root.rotation.y = 0;
        animateDragonModel(bot.visuals.dragonRig, {
          time: tWorld,
          dt,
          anchorPos: bot.pos,
          yaw: bot.yaw,
          isMoving: true,
          isAiming: bot.dragonBeamTimer > 0,
          aimDir: target ? _toTarget.subVectors(target.pos, bot.visuals.dragonRig.headPos).normalize() : undefined,
          mouthOpenTarget: bot.dragonBeamTimer > 0 ? 1 : 0.25,
          throatChargeRatio: bot.dragonBeamTimer > 0 ? 0.9 : 0.2,
        });
      } else {
        bot.visuals.root.rotation.y = bot.yaw;
        const swingRatio = bot.swingTimer > 0 ? Math.min(1, 1 - bot.swingTimer / 0.28) : 0;

        if (bot.type === 'leopard' && bot.visuals.leopardRig) {
          animateLeopardModel(bot.visuals.leopardRig, {
            time: tWorld,
            isMoving,
            attackSwingT: swingRatio,
            comboStep: Math.floor(tWorld * 2) % 4,
          });
          if (bot.visuals.fireTornadoMesh) {
            bot.visuals.fireTornadoMesh.visible = bot.tornadoTimer > 0;
            bot.visuals.fireTornadoMesh.rotation.y += dt * 12;
          }
          if (isMoving) {
            bot.trailAccum += dt;
            if (bot.trailAccum >= 0.16) {
              bot.trailAccum = 0;
              this.nikaVfx.spawnAfterimage(bot.pos, bot.yaw, 0xf97316, 1.0);
            }
          }
        } else if (bot.type === 'kitsune' && bot.visuals.kitsuneRig) {
          animateKitsuneModel(bot.visuals.kitsuneRig, {
            time: tWorld,
            dt,
            isMoving,
            attackSwingT: swingRatio,
          });
          if (isMoving && gy < 0.25) {
            bot.trailAccum += dt;
            if (bot.trailAccum >= 0.14) {
              bot.trailAccum = 0;
              this.vfx.spawnCyanWaterRipple(bot.pos, 1.0);
            }
          }
        } else {
          // Humanoid walk/attack animation (Dragon Humanoid & Gear 5 Nika)
          if (isMoving) {
            bot.walkPhase += dt * 11;
            const sw = Math.sin(bot.walkPhase) * 0.65;
            bot.visuals.leftLeg.rotation.x = sw;
            bot.visuals.rightLeg.rotation.x = -sw;
            bot.visuals.leftArm.rotation.x = -sw * 0.65;
            bot.visuals.rightArm.rotation.x = sw * 0.65;
          } else {
            bot.visuals.leftLeg.rotation.x = THREE.MathUtils.damp(bot.visuals.leftLeg.rotation.x, 0, 10, dt);
            bot.visuals.rightLeg.rotation.x = THREE.MathUtils.damp(bot.visuals.rightLeg.rotation.x, 0, 10, dt);
          }
          if (bot.swingTimer > 0) {
            bot.visuals.rightArm.rotation.x = -Math.PI * 0.8 * Math.sin(swingRatio * Math.PI);
          }
          if (bot.type === 'dragon' && bot.visuals.heatBeamMesh) {
            if (bot.dragonBeamTimer > 0 && target) {
              const len = Math.max(8, bot.pos.distanceTo(target.pos));
              bot.visuals.heatBeamMesh.visible = true;
              bot.visuals.heatBeamMesh.position.set(0, 1.9, 0.4);
              bot.visuals.heatBeamMesh.rotation.set(0, 0, 0);
              bot.visuals.heatBeamMesh.scale.set(0.85, 0.85, len);
            } else {
              bot.visuals.heatBeamMesh.visible = false;
            }
          }
          if (bot.type === 'gear5') {
            if (Math.random() < 0.14) {
              this.nikaVfx.spawnLightningBolt(
                bot.pos.clone().add(new THREE.Vector3(0, 1.8, 0)),
                bot.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4)),
                'black_purple',
                0.9,
                0.16,
              );
            }
            if (bot.visuals.bajrangFist) {
              if (bot.bajrangTimer > 0) {
                bot.visuals.bajrangFist.visible = true;
                bot.visuals.bajrangFist.position.set(0, 2.5 + bot.bajrangTimer * 18, 6);
              } else {
                bot.visuals.bajrangFist.visible = false;
              }
            }
          }
        }
      }

      this.redrawOverheadSprite(bot);
    }

    // 2. Update Pooled Bot Projectiles
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.homing) {
        // Gently steer foxfire toward nearest opposing target
        const owner = this.bots.find((b) => b.id === p.ownerBotId);
        if (owner) {
          const tgt = this.acquireTarget(owner, cb);
          if (tgt) {
            _toTarget.subVectors(tgt.pos, p.pos).normalize().multiplyScalar(p.vel.length());
            p.vel.lerp(_toTarget, Math.min(1, dt * 4.5));
          }
        }
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let hit = false;
      if (p.ownerMode === 'enemy' && cb.isPlayerTargetable()) {
        if (p.pos.distanceTo(cb.getPlayerPos().clone().add(new THREE.Vector3(0, 1.4, 0))) <= p.explodeRadius) {
          cb.damagePlayer(p.damage, p.pos);
          hit = true;
        }
      }

      if (!hit && p.ownerMode === 'ally') {
        for (const t of cb.getAllyTargets()) {
          if (p.pos.distanceTo(t.pos) <= p.explodeRadius + t.radius) {
            cb.damageExternalTarget(t, p.damage, p.pos, 10);
            hit = true;
            break;
          }
        }
      }

      if (!hit) {
        for (const other of this.bots) {
          if (other.mode === p.ownerMode || other.hp <= 0) continue;
          if (p.pos.distanceTo(other.pos) <= p.explodeRadius + 2.2) {
            this.damageBot(other.id, p.damage, 10, p.pos, 4, cb);
            hit = true;
            break;
          }
        }
      }

      if (hit || p.life <= 0) {
        if (hit) {
          this.vfx.spawnSphereBurst(p.pos, p.color, 1.2, p.explodeRadius, 0.35);
          this.vfx.spawnRingWave(p.pos, p.color, 0.8, p.explodeRadius * 1.2, 0.35);
        }
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private executeBotCombo(
    bot: ActiveBot,
    target: BotExternalTarget,
    horizDist: number,
    cb: BotCombatCallbacks,
  ): boolean {
    if (horizDist > 42) return false;
    const idx = bot.skillRotateIdx % 3;
    if (bot.skillCooldowns[idx] > 0) return false;

    bot.skillRotateIdx = (bot.skillRotateIdx + 1) % 3;
    bot.skillCooldowns[idx] = idx === 0 ? 3.5 : idx === 1 ? 5.5 : 8.5;
    bot.swingTimer = 0.35;

    const dir = _projVec.subVectors(target.pos, bot.pos).normalize();

    if (bot.type === 'dragon') {
      if (idx === 0) {
        // [Z] Heat Blast Laser
        bot.dragonBeamTimer = 0.75;
        this.dealDamageToTarget(bot, target, 950, target.pos, 12, cb);
        this.vfx.spawnRingWave(target.pos, 0xef4444, 1.0, 8, 0.4);
      } else if (idx === 1) {
        // [X] Infernal Leap Slam
        bot.pos.lerp(target.pos, 0.75);
        this.vfx.spawnPillar(target.pos, 0xf97316, 4.5, 22, 0.55);
        this.dealDamageToTarget(bot, target, 1250, target.pos, 18, cb);
      } else {
        // [C] Fire Shower Multi-Bolts
        for (let k = -1; k <= 1; k++) {
          const d = dir.clone().applyAxisAngle(_worldUp, k * 0.22);
          this.spawnBotProjectile({
            bot,
            origin: bot.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
            vel: d.multiplyScalar(54),
            color: 0xff4500,
            size: 1.15,
            damage: 850,
            life: 1.3,
            explodeRadius: 5.5,
            kind: 'fireball',
          });
        }
      }
      bot.fury = Math.min(bot.maxFury, bot.fury + 16);
      soundFX.playDragonRoar();
      return true;
    }

    if (bot.type === 'gear5') {
      if (idx === 0) {
        // Dawn Gatling punches
        this.nikaVfx.spawnGatlingFist(
          bot.pos.clone().add(new THREE.Vector3(0, 1.8, 0)),
          dir,
          58,
          0xffffff,
          0xe2e8f0,
          0xf8fafc,
          1.4,
          0.35,
          0xffffff,
        );
        this.dealDamageToTarget(bot, target, 880, target.pos, 10, cb);
      } else if (idx === 1) {
        // Kaminari Yellow Lightning Bolt throw
        this.nikaVfx.spawnLightningBolt(
          bot.pos.clone().add(new THREE.Vector3(0, 4.5, 0)),
          target.pos.clone(),
          'yellow',
          1.8,
          0.35,
        );
        this.vfx.spawnRingWave(target.pos, 0xfef08a, 1.5, 11, 0.45);
        this.dealDamageToTarget(bot, target, 1300, target.pos, 16, cb);
        soundFX.playElemental('rumble');
      } else {
        // Bajrang Gun colossal slam
        bot.bajrangTimer = 0.85;
        this.vfx.spawnRingWave(target.pos, 0xc084fc, 2.0, 16, 0.65);
        this.dealDamageToTarget(bot, target, 1850, target.pos, 24, cb);
        soundFX.playBajrangSlam();
      }
      return true;
    }

    if (bot.type === 'leopard') {
      if (idx === 0) {
        // Finger Revolver
        this.spawnBotProjectile({
          bot,
          origin: bot.pos.clone().add(new THREE.Vector3(0, 1.6, 0)),
          vel: dir.clone().multiplyScalar(68),
          color: 0xf97316,
          size: 1.0,
          damage: 780,
          life: 1.1,
          explodeRadius: 4.5,
          kind: 'fireball',
        });
      } else if (idx === 1) {
        // [X] Spiraling Kick Fire Tornado
        bot.pos.lerp(target.pos, 0.8);
        bot.tornadoTimer = 1.1;
        this.vfx.spawnRingWave(target.pos, 0xf97316, 1.2, 12, 0.55);
        this.dealDamageToTarget(bot, target, 1350, target.pos, 20, cb);
        soundFX.playDash();
      } else {
        // [C] Afterimage Assault
        this.nikaVfx.spawnAfterimage(bot.pos, bot.yaw, 0xfacc15, 1.0);
        bot.pos.copy(target.pos).addScaledVector(dir, -3);
        this.dealDamageToTarget(bot, target, 1450, target.pos, 16, cb);
      }
      return true;
    }

    // Kitsune Bot: Homing Cyan Foxfire Orbs
    for (let k = -1; k <= 1; k++) {
      const d = dir.clone().applyAxisAngle(_worldUp, k * 0.25);
      this.spawnBotProjectile({
        bot,
        origin: bot.pos.clone().add(new THREE.Vector3(0, 2.4, 0)),
        vel: d.multiplyScalar(48),
        color: 0x00f2ff,
        size: 1.15,
        damage: 740,
        life: 1.9,
        homing: true,
        explodeRadius: 5.0,
        kind: 'foxfire',
      });
    }
    this.vfx.spawnRingWave(bot.pos, 0x38bdf8, 1.0, 6.5, 0.35);
    soundFX.playElemental('ice');
    return true;
  }
}
