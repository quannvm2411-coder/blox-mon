import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  ENEMY_SPAWNS,
  ENEMY_TYPES,
  FORGOTTEN_ISLAND_POS,
  FRUITS,
  getGomuSkillsForGear,
  getNearestIsland,
  GOMU_GEAR_META,
  groundHeightAt,
  GUNS,
  ISLAND_LIST,
  ISLANDS,
  KRAKEN_BOSS_MAX_HP,
  KRAKEN_WHIRLPOOL_POS,
  MELEES,
  NPCS,
  RACES,
  RAID_DURATION_SEC,
  RAID_ISLAND_X,
  RAID_ISLAND_Z,
  RAID_REWARD_BELI,
  RAID_REWARD_EXP,
  RAID_REWARD_FRAGMENTS,
  SCIENTIST_TP_POS,
  SEA_BEAST_MAX_HP,
  SWORDS,
  TEMPLE_PORTAL_CENTRAL,
  TEMPLE_POS,
  TITAN_BOSS_MAX_HP,
  V4_RACE_META,
} from '../data/gameData';
import {
  EnemyTypeDef,
  FloatingDamage,
  FruitId,
  GameHudState,
  GameSettings,
  GomuGear,
  GunId,
  HotbarSlot,
  IslandId,
  MasteryKey,
  MeleeId,
  NpcDef,
  PlayerBotMode,
  PlayerBotType,
  RaidType,
  SaveData,
  SkillKey,
  SwordId,
  TerminalHackTarget,
} from '../types/game';
import { AdminSaitamaPool } from './AdminSaitamaPool';
import {
  animateKitsuneHumanTails,
  animateKitsuneModel,
  animateLeopardModel,
  createRaidArenaGroup,
  disposeRaidArenaGroup,
  RaidArenaVisuals,
  setGoldenBuddhaMaterial,
  themeRaidArena,
} from './BeastModels';
import {
  animateDragonModel,
  createDragonModel,
  DragonRig,
  resetDragonPath,
} from './DragonModel';
import { syncMeleeAndSwordVisuals } from './MeleeAndSwordModels';
import {
  CharacterRig,
  createBoatModel,
  createCharacterModel,
  createEnemyModel,
  createNpcModel,
  createWorldEnvironment,
  EnemyRig,
} from './models';
import { ForgottenGravityVisuals } from './sea1WorldBuilder';
import { syncNikaGearAppearance, updateNikaSpringPhysics } from './nikaRig';
import { NikaVfxPool } from './nikaVfxPool';
import { Gear6VfxPool } from './gear6Vfx';
import { Gear404VfxPool } from './gear404Vfx';
import {
  animateKrakenBoss,
  createKrakenBossModel,
  createKrakenWhirlpool,
  KrakenAttackPool,
  KrakenBossRig,
  KrakenWhirlpoolVisual,
  resolveBossSolidColliders,
  SolidBossColliderBox,
} from './KrakenBoss';
import { RubberTerrainField } from './rubberTerrain';
import {
  createTitanGodBoss,
  RaceV4WorldPool,
  syncRaceV4Rig,
  TempleArenaVisuals,
  TitanAttackPool,
  TitanGodBossRig,
} from './RaceV4AndTitan';
import {
  BotCombatCallbacks,
  BotExternalTarget,
  PlayerBotSystem,
} from './PlayerBotSystem';
import {
  animateSahurAndSaitama,
  syncSahurAppearance,
  syncSaitamaAppearance,
} from './SahurAndSaitamaModels';
import {
  animateSeaBeast,
  createSeaBeastModel,
  SeaBeastRig,
  syncRaceV3Visibility,
} from './sea4Entities';
import { soundFX } from './sound';
import { createSoftMoteTexture, createWaterTexture } from './textures';
import {
  ContinuousSpiralBeam,
  DragonConeBarrage,
  DragonFlameDome,
  VfxManager,
} from './vfx';

interface EnemyInstance {
  id: string;
  def: EnemyTypeDef;
  islandId: IslandId;
  spawnPos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  velY: number;
  airY: number;
  yaw: number;
  hp: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  bossSkillCooldown: number;
  frozenTimer: number;
  slowTimer: number;
  kneelTimer: number;
  healLockTimer: number;
  armorBreakTimer: number;
  systemLockTimer: number;
  isRaidMob?: boolean;
  raidStage?: number;
  rig: EnemyRig;
  walkPhase: number;
}

interface SeaBeastInstance {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  pos: THREE.Vector3;
  yaw: number;
  phaseOffset: number;
  jawOpen: number;
  rig: SeaBeastRig;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: GameHudState) => void;
  onFloatingDamage: (dmg: FloatingDamage) => void;
  onReward: (opts: {
    exp: number;
    beli: number;
    masteryKey: MasteryKey;
    masteryExp: number;
    killedEnemyTypeId?: string;
    isBossKill?: boolean;
  }) => void;
  onPlayerDied: () => void;
  onInteractNpc: (npc: NpcDef) => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'success') => void;
  onRaidVictory?: (raidType: RaidType) => void;
  onSeaEventVictory?: () => void;
  onTitanBossDefeated?: () => void;
  onKrakenBossDefeated?: () => void;
  onTerminalHackOpen?: (target: TerminalHackTarget) => void;
  onToggleBotArena?: () => void;
  onEnemyKillMeta?: (opts: {
    enemyTypeId: string;
    isBoss: boolean;
    wasLowHpKill: boolean;
    isNightKill: boolean;
    isRaidMob: boolean;
  }) => void;
  onBotDefeated?: (botType: PlayerBotType) => void;
  onElectricTrialCompleted?: () => void;
  onCollectFlower?: (flower: 'red' | 'blue') => void;
  onCollectChest?: (beliGain: number) => void;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _ndcCenter = new THREE.Vector2(0, 0);
const _worldUp = new THREE.Vector3(0, 1, 0);

export class BloxSeasEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private maxAnisotropy = 1;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private vfx!: VfxManager;
  private nikaVfx!: NikaVfxPool;
  private gear6Vfx!: Gear6VfxPool;
  private gear404Vfx!: Gear404VfxPool;
  private rubberTerrain!: RubberTerrainField;
  private playerRig!: CharacterRig;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private ambientLight!: THREE.AmbientLight;
  private floatingMotes: THREE.Points | null = null;
  private motePosAttr: THREE.BufferAttribute | null = null;
  private moteBasePositions: Float32Array | null = null;
  private moteTex: THREE.CanvasTexture | null = null;
  private cameraShake = 0;
  private hitStopTimer = 0;
  private impactFrameTimer = 0;
  private toonSquash = new THREE.Vector3(1, 1, 1);
  private prevPlayerVelY = 0;
  private prevPlayerPos = new THREE.Vector3();
  private boatGroup: THREE.Group | null = null;
  private waterUniforms = { uTime: { value: 0 } };
  private skyUniforms = {
    uCrimsonMix: { value: 0 },
    uNightMix: { value: 0 },
  };
  private waterTex: THREE.CanvasTexture | null = null;
  private shoreFoamTex: THREE.CanvasTexture | null = null;
  private shoreFoamRings: THREE.Mesh[] = [];
  private worldFlags: THREE.Mesh[] = [];
  private worldGears: THREE.Mesh[] = [];
  private laughTaleBarrier: THREE.Mesh | null = null;
  private mooredShip: THREE.Group | null = null;
  private skyClouds: THREE.Group | null = null;
  private snowCrystals: THREE.Mesh[] = [];
  private forgottenGravity: ForgottenGravityVisuals | null = null;
  private g404WalkPhase = 0;
  private g404FallStartY = 0;
  private g404FallGroundY = 3.4;
  private footstepDustAccum = 0;
  private npcMeshes: Array<{ def: NpcDef; group: THREE.Group }> = [];
  private enemies: EnemyInstance[] = [];

  // Player dynamic state
  private playerPos = new THREE.Vector3(ISLANDS.central.spawnX, 3.2, ISLANDS.central.spawnZ);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private onGround = true;
  private walkPhase = 0;
  private attackSwingTimer = 0;
  private comboStep = 0;
  private m1ComboResetTimer = 0;
  private m1Cooldown = 0;

  // Sea 4 Sky Jump, Race V3 & Sea Beast Event state
  private skyJumpsLeft = 7;
  private readonly maxSkyJumps = 7;
  private raceCooldown = 0;
  private raceMaxCooldown = 20;
  private raceActiveRemaining = 0;
  private cyborgAoEAccum = 0;
  private barrierToastCooldown = 0;

  // Race V4 Awakening & Temple of Time Titan Boss state
  private v4Fury = 0;
  private readonly maxV4Fury = 100;
  private v4ActiveRemaining = 0;
  private v4WaterShield = 0;
  private v4WaterMaxShield = 0;
  private v4DomainTickAccum = 0;
  private cyborgCannonAccum = 0;
  private wasInTempleArena = false;
  private templeArena!: TempleArenaVisuals;
  private v4WorldPool!: RaceV4WorldPool;
  private titanAttackPool!: TitanAttackPool;
  private titanBossRig!: TitanGodBossRig;
  private titanBoss = {
    alive: true,
    hp: TITAN_BOSS_MAX_HP,
    maxHp: TITAN_BOSS_MAX_HP,
    respawnTimer: 0,
    attackTimer: 3.5,
    attackPhase: 0,
    stompAnimTimer: 0,
    pos: new THREE.Vector3(TEMPLE_POS.x, TEMPLE_POS.y + 1.4, TEMPLE_POS.bossSpawnZ),
    yaw: 0,
  };
  private titanArmorBreakTimer = 0;
  private titanSystemLockTimer = 0;

  // Sailor Piece Ultimate Kraken Boss (150,000,000 HP)
  private krakenWhirlpool!: KrakenWhirlpoolVisual;
  private krakenRig!: KrakenBossRig;
  private krakenAttackPool!: KrakenAttackPool;
  private krakenBoss = {
    alive: false,
    hp: KRAKEN_BOSS_MAX_HP,
    maxHp: KRAKEN_BOSS_MAX_HP,
    armorBreakTimer: 0,
    systemLockTimer: 0,
    attackTimer: 2.5,
    attackPhase: 0,
    respawnTimer: 0,
    pos: new THREE.Vector3(KRAKEN_WHIRLPOOL_POS.x, -4, KRAKEN_WHIRLPOOL_POS.z),
    yaw: 0,
  };

  private seaEventActive = false;
  private offshoreTimer = 0;
  private deepSeaKrakenTimer = 0;
  private deepSeaKrakenTargetSec = 420 + Math.random() * 180;
  private inDeepSeaState = false;
  private worldDayClock = 20;
  private readonly dayDurationSec = 140;
  private readonly nightDurationSec = 100;
  private isNightTimeState = false;
  private flowerPickups: Array<{ kind: 'red' | 'blue'; pos: THREE.Vector3; group: THREE.Group }> = [];
  private chestPickups: Array<{
    pos: THREE.Vector3;
    group: THREE.Group;
    lid: THREE.Mesh;
    respawnTimer: number;
    beliReward: number;
  }> = [];
  private seaEventAttackTimer = 0;
  private seaEventAttackPhase = 0;
  private seaBeasts: SeaBeastInstance[] = [];
  private pendingWaterLasers: Array<{
    timer: number;
    origins: THREE.Vector3[];
    targets: THREE.Vector3[];
  }> = [];
  private activeWaterTornados: Array<{
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    tickAccum: number;
  }> = [];

  private hp = 120;
  private maxHp = 120;
  private energy = 120;
  private maxEnergy = 120;

  private busoActive = false;
  private kenActive = false;
  private kenDodges = 3;
  private readonly maxKenDodges = 3;
  private kenRechargeTimer = 0;

  private dashCooldown = 0;
  private dashTimer = 0;
  private dashDir = new THREE.Vector3();

  private isInBoat = false;
  private boatPos = new THREE.Vector3();
  private boatYaw = 0;
  private boatSpeed = 0;
  private isFlying = false;

  // Gomu Gomu no Mi / Sun God Nika (Gear 1 -> Gear 5) State
  private gomuGear: GomuGear = 1;
  private gomuFury = 0;
  private readonly maxGomuFury = 100;
  private gearSteamAccum = 0;
  private gearBoltAccum = 0;
  private gearAfterimageAccum = 0;
  private g5RippleAccum = 0;
  private g6PulseAccum = 0;
  private g6HeartbeatIdx = 0;
  private g404GlitchAccum = 0;
  private terminalHackTarget: TerminalHackTarget | null = null;

  // All-Fruits Beast & Elemental State (Dragon, Kitsune, Leopard, Buddha, Dough, Flame, Ice, Light, Rumble)
  private lastSyncedFruit: FruitId | null = null;
  private activeBeastForm: 'none' | 'kitsune' | 'leopard' | 'dragon' | 'buddha' = 'none';
  private kitsuneTails = 3;
  private kitsuneTailHits = 0;
  private beastTrailAccum = 0;
  private dragonCycloneTimer = 0;
  private dragonRig!: DragonRig;
  private dragonBeam!: ContinuousSpiralBeam;
  private dragonCone!: DragonConeBarrage;
  private dragonDome!: DragonFlameDome;

  private dragonBeamState = {
    active: false,
    timer: 0,
    duration: 2.0,
    tickAccum: 0,
    vfxAccum: 0,
    damagePerTick: 0,
  };
  private dragonConeState = {
    active: false,
    timer: 0,
    duration: 1.55,
    tickAccum: 0,
    vfxAccum: 0,
    damagePerTick: 0,
  };
  private dragonDomeState = {
    active: false,
    timer: 0,
    duration: 2.3,
    tickAccum: 0,
    meteorAccum: 0,
    center: new THREE.Vector3(),
    damagePerTick: 0,
  };
  private dragonCycloneState = {
    active: false,
    timer: 0,
    duration: 1.6,
    tickAccum: 0,
    vfxAccum: 0,
    dir: new THREE.Vector3(0, 0, 1),
    damagePerTick: 0,
  };
  private doughRollState = {
    active: false,
    timer: 0,
    duration: 1.1,
    tickAccum: 0,
    dir: new THREE.Vector3(0, 0, 1),
    isGiantDonut: false,
    damagePerTick: 0,
  };
  private leopardCState = {
    active: false,
    timer: 0,
    duration: 0.72,
    hopIndex: 0,
    hopAccum: 0,
    dir: new THREE.Vector3(0, 0, 1),
    slamDone: false,
    damage: 0,
  };

  // Admin Fruit (Tung Tung Sahur), Saitama (8 Skills), and Smart 3D Player Bots
  private adminSaitamaPool!: AdminSaitamaPool;
  private botSystem!: PlayerBotSystem;
  private sahurAwakened = false;
  private sahurStepAccum = 0;
  private saitamaSeriousMode = false;
  private cloudBlowAwayTimer = 0;
  private saitamaConsecutiveState = {
    active: false,
    timer: 0,
    duration: 2.0,
    tickAccum: 0,
    fistAccum: 0,
    dir: new THREE.Vector3(0, 0, 1),
    damage: 0,
  };
  private saitamaTableFlipState = {
    active: false,
    timer: 0,
    duration: 1.45,
    launched: false,
    shattered: false,
    origin: new THREE.Vector3(),
    dir: new THREE.Vector3(0, 0, 1),
    damage: 0,
  };
  private saitamaSeriousChargeState = {
    active: false,
    timer: 0,
    duration: 0.8,
    fired: false,
    dir: new THREE.Vector3(0, 0, 1),
    damage: 0,
  };
  private saitamaDeathJumpState = {
    active: false,
    timer: 0,
    duration: 1.35,
    slammed: false,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    damage: 0,
  };

  private cutsceneState: {
    active: boolean;
    kind:
      | 'none'
      | 'g2'
      | 'g3'
      | 'g4'
      | 'g5'
      | 'g6'
      | 'g6_storm'
      | 'g404'
      | 'g404_hack'
      | 'bajrang'
      | 'saitama_v'
      | 'saitama_death';
    timer: number;
    duration: number;
    label: string | null;
    sub: string | null;
    camOrbitStart: number;
    targetPoint: THREE.Vector3;
    stageFlags: number;
    bajrangDamage: number;
  } = {
    active: false,
    kind: 'none',
    timer: 0,
    duration: 0,
    label: null,
    sub: null,
    camOrbitStart: 0,
    targetPoint: new THREE.Vector3(),
    stageFlags: 0,
    bajrangDamage: 0,
  };

  private stretchState: {
    active: boolean;
    limb: 'leftArm' | 'rightArm' | 'leg' | 'bothArms';
    timer: number;
    duration: number;
    maxLen: number;
    originOffset: THREE.Vector3;
    dir: THREE.Vector3;
    isGiant: boolean;
    isG5: boolean;
    isG4Kong: boolean;
    airRingAccum: number;
    kongCompressed: boolean;
  } = {
    active: false,
    limb: 'rightArm',
    timer: 0,
    duration: 0.25,
    maxLen: 7,
    originOffset: new THREE.Vector3(0, 1.6, 0),
    dir: new THREE.Vector3(0, 0, 1),
    isGiant: false,
    isG5: false,
    isG4Kong: false,
    airRingAccum: 0,
    kongCompressed: false,
  };

  private gatlingState: {
    active: boolean;
    timer: number;
    duration: number;
    tickAccum: number;
    fistAccum: number;
    damagePerTick: number;
    gear: GomuGear;
  } = {
    active: false,
    timer: 0,
    duration: 1.15,
    tickAccum: 0,
    fistAccum: 0,
    damagePerTick: 0,
    gear: 1,
  };

  private culverinState: {
    active: boolean;
    timer: number;
    duration: number;
    dir: THREE.Vector3;
    elbowPos: THREE.Vector3;
    bend2Pos: THREE.Vector3;
    fistPos: THREE.Vector3;
    bent: boolean;
    bent2: boolean;
    hitDone: boolean;
    lightningAccum: number;
    damage: number;
  } = {
    active: false,
    timer: 0,
    duration: 0.9,
    dir: new THREE.Vector3(0, 0, 1),
    elbowPos: new THREE.Vector3(),
    bend2Pos: new THREE.Vector3(),
    fistPos: new THREE.Vector3(),
    bent: false,
    bent2: false,
    hitDone: false,
    lightningAccum: 0,
    damage: 0,
  };

  private thorState: {
    active: boolean;
    timer: number;
    duration: number;
    impactDone: boolean;
    targetPos: THREE.Vector3;
    damage: number;
  } = {
    active: false,
    timer: 0,
    duration: 0.72,
    impactDone: false,
    targetPos: new THREE.Vector3(),
    damage: 0,
  };

  private kaminariState: {
    active: boolean;
    timer: number;
    duration: number;
    thrown: boolean;
    impactDone: boolean;
    startPos: THREE.Vector3;
    targetPos: THREE.Vector3;
    damage: number;
  } = {
    active: false,
    timer: 0,
    duration: 0.95,
    thrown: false,
    impactDone: false,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    damage: 0,
  };

  private redHawkState: {
    active: boolean;
    timer: number;
    duration: number;
    dashed: boolean;
    impactDone: boolean;
    dir: THREE.Vector3;
    damage: number;
  } = {
    active: false,
    timer: 0,
    duration: 0.68,
    dashed: false,
    impactDone: false,
    dir: new THREE.Vector3(0, 0, 1),
    damage: 0,
  };

  private kingKongState: {
    active: boolean;
    timer: number;
    duration: number;
    impactDone: boolean;
    damage: number;
  } = {
    active: false,
    timer: 0,
    duration: 0.85,
    impactDone: false,
    damage: 0,
  };

  private rocketState: {
    active: boolean;
    kind: 'rubber' | 'white';
    timer: number;
    duration: number;
    startPos: THREE.Vector3;
    targetPos: THREE.Vector3;
    damage: number;
    hitIds: Set<string>;
  } = {
    active: false,
    kind: 'rubber',
    timer: 0,
    duration: 0.55,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    damage: 0,
    hitIds: new Set<string>(),
  };

  private dawnStarState = {
    active: false,
    timer: 0,
    duration: 0.72,
    flipped: false,
    slammed: false,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    damage: 0,
  };

  private dawnCarpetState = {
    active: false,
    timer: 0,
    duration: 4.0,
    lifted: false,
    center: new THREE.Vector3(),
    tickAccum: 0,
    damagePerTick: 0,
  };

  private dawnPinballState = {
    active: false,
    timer: 0,
    duration: 1.45,
    bounced: 0,
    slammed: false,
    center: new THREE.Vector3(),
    damage: 0,
  };

  private errorCarpetState = {
    active: false,
    timer: 0,
    duration: 4.0,
    center: new THREE.Vector3(),
    tickAccum: 0,
    laserAccum: 0,
    damagePerTick: 0,
  };

  private errorChainState = {
    active: false,
    timer: 0,
    duration: 4.0,
    tickAccum: 0,
    origin: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    targetKind: 'none' as 'none' | 'enemy' | 'titan' | 'seabeast' | 'kraken' | 'bot',
    targetId: '',
    damagePerTick: 0,
  };

  private groundZones: Array<{
    kind: 'acid_pool';
    pos: THREE.Vector3;
    radius: number;
    life: number;
    tickAccum: number;
    damagePerTick: number;
    masteryKey: MasteryKey;
  }> = [];

  // 5-Island Raid Arena state (dynamically spawned on Start Raid, destroyed immediately on Victory/Exit)
  private raidArena: RaidArenaVisuals | null = null;
  private raidState: {
    active: boolean;
    raidType: RaidType | null;
    currentStage: number;
    unlockedStage: number;
    remainingSec: number;
    totalEnemies: number;
    victory: boolean;
  } = {
    active: false,
    raidType: null,
    currentStage: 0,
    unlockedStage: 0,
    remainingSec: 0,
    totalEnemies: 0,
    victory: false,
  };

  // Electric Claw <45s no-boat speed trial + skill transient modifiers
  private electricTrialState: {
    active: boolean;
    remainingSec: number;
  } = {
    active: false,
    remainingSec: 0,
  };
  private pendingLifestealRatio = 0;
  private pendingArmorBreakSec = 0;
  private pendingKneelSec = 0;

  private skillCooldowns: Record<SkillKey, number> = { Z: 0, X: 0, C: 0, V: 0, F: 0, U: 0, N: 0, P: 0 };
  private skillMaxCooldowns: Record<SkillKey, number> = { Z: 5, X: 7, C: 11, V: 1.5, F: 3, U: 12, N: 15, P: 20 };

  // Camera & Mouse Aim state (25% closer heroic low-angle 3rd person)
  private camYaw = 0;
  private camPitch = 0.14;
  private camDist = 10.5;
  private camTarget = new THREE.Vector3();
  private isRightDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerNdc = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();

  // Input keys & Roblox Shift-Lock / Pause state
  private keys = new Set<string>();
  private modalOpen = false;
  private paused = false;
  private shiftLock = false;
  private hasShiftPointerSample = false;

  // External synced player progression & settings
  private saveData: SaveData;
  private settings: GameSettings;
  private hotbarSlot: HotbarSlot = 1;
  private dmgIdCounter = 1;
  private hudSyncAccum = 0;

  constructor(
    container: HTMLElement,
    initialSave: SaveData,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.saveData = initialSave;
    this.settings = initialSettings;
    this.callbacks = callbacks;

    this.recomputeStats(true);
    const startIsland = ISLANDS[initialSave.lastIsland] ?? ISLANDS.central;
    const safeStart =
      startIsland.id === 'laugh_tale' && !initialSave.laughTaleUnlocked ? ISLANDS.central : startIsland;
    const startH = groundHeightAt(safeStart.spawnX, safeStart.spawnZ);
    this.playerPos.set(safeStart.spawnX, Math.max(1, startH), safeStart.spawnZ);

    this.initRendererAndScene();
    this.applySettings(this.settings);
    this.bindEvents();
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x3a2a5d);
    this.scene.fog = new THREE.FogExp2(0x4b3872, 0.0022);

    // Mandatory studio environment reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.5, 2800);
    this.camTarget.copy(this.playerPos).add(new THREE.Vector3(0, 2, 0));

    // Multi-layered Sunset/Twilight Sky Dome with Crimson Storm & Nika Starry Night transitions
    const skyGeo = new THREE.SphereGeometry(2400, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uCrimsonMix: this.skyUniforms.uCrimsonMix,
        uNightMix: this.skyUniforms.uNightMix,
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform float uCrimsonMix;
        uniform float uNightMix;
        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, -0.2, 1.0);
          // Multi-layered golden twilight -> mystic violet -> deep azure zenith
          vec3 zenith = vec3(0.055, 0.095, 0.28);
          vec3 midUpper = vec3(0.18, 0.17, 0.44);
          vec3 midLower = vec3(0.56, 0.27, 0.48);
          vec3 horizon = vec3(0.95, 0.58, 0.36);

          vec3 col = mix(horizon, midLower, smoothstep(0.0, 0.14, max(h, 0.0)));
          col = mix(col, midUpper, smoothstep(0.14, 0.38, max(h, 0.0)));
          col = mix(col, zenith, smoothstep(0.38, 0.85, max(h, 0.0)));

          // Subtle twilight stars near zenith
          float twilightStar = step(0.9965, hash31(floor(dir * 240.0))) * smoothstep(0.28, 0.72, h);
          col += vec3(0.92, 0.94, 1.0) * twilightStar * 0.75;

          vec3 sunDir = normalize(vec3(0.54, 0.48, 0.46));
          float sunDot = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.86, 0.62) * pow(sunDot, 180.0) * 0.95;
          col += vec3(1.0, 0.64, 0.42) * pow(sunDot, 14.0) * 0.32;

          vec3 stormZenith = vec3(0.16, 0.02, 0.05);
          vec3 stormHorizon = vec3(0.52, 0.08, 0.12);
          vec3 stormCol = mix(stormHorizon, stormZenith, smoothstep(0.0, 0.65, max(h, 0.0)));
          col = mix(col, stormCol, uCrimsonMix);

          vec3 nightZenith = vec3(0.014, 0.022, 0.062);
          vec3 nightMid = vec3(0.075, 0.055, 0.18);
          vec3 nightHorizon = vec3(0.22, 0.12, 0.34);
          vec3 nightCol = mix(nightHorizon, nightMid, smoothstep(0.0, 0.28, max(h, 0.0)));
          nightCol = mix(nightCol, nightZenith, smoothstep(0.28, 0.78, max(h, 0.0)));
          float starCell = hash31(floor(dir * 260.0));
          float starMask = step(0.9935, starCell) * smoothstep(0.05, 0.35, h);
          nightCol += vec3(0.95, 0.97, 1.0) * starMask * 1.1;
          col = mix(col, nightCol, uNightMix);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Calibrated Lighting Budget (60 FPS Lock, ZERO PointLights, no white blowout):
    // HemisphereLight (blue-violet sky above + warm sunset ground bounce below) + Key DirectionalLight (0.8)
    this.hemiLight = new THREE.HemisphereLight(0x7c8cf8, 0xd99b66, 0.72);
    this.hemiLight.position.set(0, 120, 0);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.16);
    this.scene.add(this.ambientLight);

    const sun = new THREE.DirectionalLight(0xfff1d6, 0.8);
    sun.position.set(95, 135, 85);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 8;
    sun.shadow.camera.far = 380;
    const d = 56;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.radius = 2.2;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.02;
    this.sunLight = sun;
    this.scene.add(sun);
    this.scene.add(sun.target);

    // Glossy Animated Ocean Surface
    this.waterTex = createWaterTexture(this.maxAnisotropy);
    const oceanGeo = new THREE.PlaneGeometry(5200, 5200, 96, 96);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 0x0a3656,
      roughness: 0.14,
      metalness: 0.34,
      transparent: true,
      opacity: 0.93,
    });
    oceanMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.vertexShader =
        `uniform float uTime;\nvarying float vWaveCrest;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wave1 = sin(transformed.x * 0.065 + uTime * 2.0) * 0.28;
          float wave2 = cos(transformed.z * 0.058 + uTime * 1.6) * 0.25;
          float ripple = sin((transformed.x + transformed.z) * 0.12 - uTime * 2.4) * 0.1;
          float totalWave = wave1 + wave2 + ripple;
          vWaveCrest = totalWave;
          transformed.y += totalWave;`,
        );
      shader.fragmentShader =
        `varying float vWaveCrest;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float crestMix = smoothstep(0.22, 0.58, vWaveCrest);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.94, 1.0), crestMix * 0.28);`,
        );
    };
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = 0;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    // 4 Sea 4 Islands + Laugh Tale Barrier + Rotating Gears + Raid Arena + Drifting Clouds
    const worldEnv = createWorldEnvironment(this.maxAnisotropy);
    this.worldFlags = worldEnv.flags;
    this.worldGears = worldEnv.gears;
    this.laughTaleBarrier = worldEnv.laughTaleBarrier;
    this.laughTaleBarrier.visible = !this.saveData.laughTaleUnlocked;
    this.mooredShip = worldEnv.mooredShip;
    this.skyClouds = worldEnv.clouds;
    this.shoreFoamRings = worldEnv.shoreFoamRings;
    this.shoreFoamTex = worldEnv.foamTex;
    this.snowCrystals = worldEnv.snowCrystals;
    this.raidArena = worldEnv.raidArena;
    this.templeArena = worldEnv.templeArena;
    this.forgottenGravity = worldEnv.forgottenGravity;
    this.scene.add(worldEnv.world);

    // Boss Đại Đế Thức Tỉnh (Awakened Titan God — 20x Buddha height = ~217u, 10,500,000 HP)
    this.titanBossRig = createTitanGodBoss();
    this.titanBossRig.root.position.copy(this.titanBoss.pos);
    this.scene.add(this.titanBossRig.root);
    this.titanAttackPool = new TitanAttackPool(this.scene);
    this.v4WorldPool = new RaceV4WorldPool(this.scene);

    // Sailor Piece Đại Boss Kraken Whirlpool + 325u Colossal Kraken + Pooled Attacks
    this.krakenWhirlpool = createKrakenWhirlpool();
    this.krakenWhirlpool.group.position.set(KRAKEN_WHIRLPOOL_POS.x, 0.28, KRAKEN_WHIRLPOOL_POS.z);
    this.scene.add(this.krakenWhirlpool.group);
    this.krakenRig = createKrakenBossModel(this.maxAnisotropy);
    this.krakenRig.root.visible = false;
    this.krakenRig.root.position.copy(this.krakenBoss.pos);
    this.scene.add(this.krakenRig.root);
    this.krakenAttackPool = new KrakenAttackPool(this.scene);

    // NPCs
    for (const npc of NPCS) {
      const grp = createNpcModel(npc, this.maxAnisotropy);
      const gy = groundHeightAt(npc.x, npc.z);
      grp.position.set(npc.x, Math.max(0.5, gy), npc.z);
      grp.rotation.y = npc.rotationY;
      this.scene.add(grp);
      this.npcMeshes.push({ def: npc, group: grp });
    }

    // Collectible Mystic Flowers (Red = Daytime on Central/Starter grass, Blue = Nighttime on Jungle)
    const flowerSpecs: Array<{ kind: 'red' | 'blue'; x: number; z: number; hex: number }> = [
      { kind: 'red', x: 28, z: -24, hex: 0xef4444 },
      { kind: 'blue', x: 535, z: -52, hex: 0x38bdf8 },
    ];
    for (const fs of flowerSpecs) {
      const grp = new THREE.Group();
      const gy = groundHeightAt(fs.x, fs.z);
      const pos = new THREE.Vector3(fs.x, Math.max(1.2, gy) + 0.15, fs.z);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 1.0, 6),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }),
      );
      stem.position.y = 0.5;
      const blossomMat = new THREE.MeshStandardMaterial({
        color: fs.hex,
        emissive: fs.hex,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      });
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 7), blossomMat);
        petal.scale.set(1.2, 0.45, 0.85);
        petal.position.set(Math.cos(ang) * 0.36, 1.05, Math.sin(ang) * 0.36);
        grp.add(petal);
      }
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      core.position.y = 1.12;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 6, 18),
        new THREE.MeshBasicMaterial({ color: fs.hex, transparent: true, opacity: 0.72 }),
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.25;
      grp.add(stem, core, halo);
      grp.position.copy(pos);
      this.scene.add(grp);
      this.flowerPickups.push({ kind: fs.kind, pos, group: grp });
    }

    // 12 Respawning Treasure Chests across islands (for Mink V3 30-Chest quest & early Beli)
    const chestCoords: Array<[number, number, number]> = [
      [346, 134, 850],
      [326, 108, 850],
      [532, -32, 1600],
      [508, -56, 1600],
      [-348, 126, 2600],
      [-372, 98, 2600],
      [-28, -28, 4500],
      [28, 30, 4500],
      [650, 334, 3800],
      [-608, -246, 5200],
      [-546, 434, 6500],
      [-246, 632, 8500],
    ];
    const chestWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
    const chestGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.6,
      metalness: 0.85,
      roughness: 0.2,
    });
    for (const [cx, cz, beliReward] of chestCoords) {
      const grp = new THREE.Group();
      const gy = groundHeightAt(cx, cz);
      const pos = new THREE.Vector3(cx, Math.max(1.0, gy), cz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.95, 1.15), chestWoodMat);
      base.position.y = 0.48;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.22), chestGoldMat);
      trim.position.y = 0.88;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.65, 8, 1, false, 0, Math.PI), chestGoldMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 0.96;
      grp.add(base, trim, lid);
      grp.position.copy(pos);
      this.scene.add(grp);
      this.chestPickups.push({ pos, group: grp, lid, respawnTimer: 0, beliReward });
    }

    // Enemies
    ENEMY_SPAWNS.forEach((sp, idx) => {
      const def = ENEMY_TYPES[sp.typeId];
      if (!def) return;
      const rig = createEnemyModel(def, this.maxAnisotropy);
      const gy = groundHeightAt(sp.x, sp.z);
      const spawnPos = new THREE.Vector3(sp.x, gy, sp.z);
      rig.root.position.copy(spawnPos);
      this.scene.add(rig.root);

      this.enemies.push({
        id: `enemy_${idx}`,
        def,
        islandId: sp.islandId,
        spawnPos,
        pos: spawnPos.clone(),
        vel: new THREE.Vector3(),
        velY: 0,
        airY: 0,
        yaw: Math.random() * Math.PI * 2,
        hp: def.maxHp,
        alive: true,
        respawnTimer: 0,
        attackCooldown: 0.8 + Math.random() * 0.5,
        bossSkillCooldown: 4.5,
        frozenTimer: 0,
        slowTimer: 0,
        kneelTimer: 0,
        healLockTimer: 0,
        armorBreakTimer: 0,
        systemLockTimer: 0,
        rig,
        walkPhase: Math.random() * 6,
      });
    });

    // Player Luffy Character + World-Space Nika Props (Culverin, Kaminari Bolt, Bajrang Fist, Full Moon)
    this.playerRig = createCharacterModel(this.maxAnisotropy);
    this.playerRig.root.position.copy(this.playerPos);
    this.scene.add(this.playerRig.root);
    this.scene.add(this.playerRig.nikaRig.culverinGroup);
    this.scene.add(this.playerRig.nikaRig.kaminariBoltGroup);
    this.scene.add(this.playerRig.nikaRig.bajrangFistGroup);
    this.scene.add(this.playerRig.nikaRig.nikaMoon);

    // World-Space Eastern Dragon Rig
    this.dragonRig = createDragonModel();
    this.dragonRig.root.visible = false;
    this.scene.add(this.dragonRig.root);

    // VFX Manager + Strictly Pre-allocated Nika VFX Object Pool + Reusable Dragon Beams/Dome
    this.vfx = new VfxManager(this.scene);
    this.dragonBeam = this.vfx.createContinuousSpiralBeam(1.0);
    this.dragonCone = this.vfx.createDragonConeBarrage(14);
    this.dragonDome = this.vfx.createDragonFlameDome(13.5);
    this.nikaVfx = new NikaVfxPool(
      this.scene,
      this.playerRig.nikaRig.textures.seismicCrackTex,
      this.playerRig.nikaRig.textures.lavaCrackTex,
    );
    this.gear6Vfx = new Gear6VfxPool(this.scene);
    this.gear404Vfx = new Gear404VfxPool(this.scene, this.playerRig.nikaRig.textures.binaryErrorTex);
    this.rubberTerrain = new RubberTerrainField(this.scene);
    this.adminSaitamaPool = new AdminSaitamaPool(this.scene);
    this.botSystem = new PlayerBotSystem(this.scene, this.vfx, this.nikaVfx);
    this.prevPlayerPos.copy(this.playerPos);

    this.lastSyncedFruit = this.saveData.equippedFruit;
    this.syncEquippedVisuals();

    // Floating Light Motes (single Points draw call, zero per-frame allocation)
    const moteCount = 180;
    const moteArr = new Float32Array(moteCount * 3);
    const moteBase = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const rx = (((i * 73) % 100) / 100 - 0.5) * 140;
      const ry = (((i * 41) % 100) / 100) * 34 + 1.5;
      const rz = (((i * 97) % 100) / 100 - 0.5) * 140;
      moteBase[i * 3] = rx;
      moteBase[i * 3 + 1] = ry;
      moteBase[i * 3 + 2] = rz;
      moteArr[i * 3] = this.playerPos.x + rx;
      moteArr[i * 3 + 1] = this.playerPos.y + ry;
      moteArr[i * 3 + 2] = this.playerPos.z + rz;
    }
    const moteGeo = new THREE.BufferGeometry();
    this.motePosAttr = new THREE.BufferAttribute(moteArr, 3);
    moteGeo.setAttribute('position', this.motePosAttr);
    this.moteBasePositions = moteBase;
    this.moteTex = createSoftMoteTexture();
    const moteMat = new THREE.PointsMaterial({
      map: this.moteTex,
      color: 0xfde68a,
      size: 0.95,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.floatingMotes = new THREE.Points(moteGeo, moteMat);
    this.floatingMotes.frustumCulled = false;
    this.scene.add(this.floatingMotes);

    if (!this.isSoftwareGl) {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.45,
        0.6,
        0.85,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloomPass;
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public syncSaveData(data: SaveData, hotbarSlot: HotbarSlot): void {
    const prevLevel = this.saveData.level;
    const prevDef = this.saveData.stats.defense;
    const prevMelee = this.saveData.stats.melee;
    this.saveData = data;
    this.hotbarSlot = hotbarSlot;
    this.recomputeStats(false);

    if (this.laughTaleBarrier) {
      this.laughTaleBarrier.visible = !data.laughTaleUnlocked;
    }

    if (data.level > prevLevel) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
      this.vfx.spawnLevelUpPillar(this.playerPos);
      this.emitFloatingText(
        this.playerPos.clone().add(new THREE.Vector3(0, 4.4, 0)),
        'LEVEL UP!',
        '#facc15',
        true,
      );
      soundFX.playLevelUp();
    } else if (data.stats.defense > prevDef || data.stats.melee > prevMelee) {
      this.hp = Math.min(this.maxHp, this.hp + 20);
      this.energy = Math.min(this.maxEnergy, this.energy + 20);
    }

    const nextFruit = data.equippedFruit;
    if (nextFruit !== this.lastSyncedFruit) {
      this.lastSyncedFruit = nextFruit;
      this.resetAllFruitStates();
    } else if (hotbarSlot !== 1) {
      this.resetGomuActiveSkills();
    }
    if (this.isAdminGodMode()) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
    }
    if (this.isAdminNoCooldown()) {
      (['Z', 'X', 'C', 'V', 'F', 'U', 'N', 'P'] as SkillKey[]).forEach((k) => {
        this.skillCooldowns[k] = 0;
      });
      this.dashCooldown = 0;
      this.raceCooldown = 0;
    }
    this.syncEquippedVisuals();
  }

  private isAdminGodMode(): boolean {
    return Boolean(this.saveData.adminUnlocked && this.saveData.adminGodMode);
  }

  private isAdminNoCooldown(): boolean {
    return Boolean(this.saveData.adminUnlocked && this.saveData.adminNoCooldown);
  }

  public setModalOpen(open: boolean, pauseSimulation = false): void {
    this.modalOpen = open;
    this.paused = pauseSimulation;
    if (open) {
      this.keys.clear();
      this.isRightDragging = false;
      this.hasShiftPointerSample = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore pointer lock exit errors
        }
      }
    }
  }

  public applySettings(next: GameSettings): void {
    this.settings = next;
    soundFX.setVolume(next.volume);

    if (!this.renderer || !this.sunLight) return;

    const quality = next.graphicsQuality;
    const allowShadows = !this.isSoftwareGl && quality !== 'low';
    const prevShadows = this.renderer.shadowMap.enabled;

    this.renderer.shadowMap.enabled = allowShadows;
    this.sunLight.castShadow = allowShadows;

    const targetShadowRes = quality === 'high' ? 2048 : 1024;
    if (allowShadows && this.sunLight.shadow.mapSize.x !== targetShadowRes) {
      this.sunLight.shadow.mapSize.set(targetShadowRes, targetShadowRes);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }

    let pixelRatio = 1;
    const isNikaNight =
      this.gomuGear === 5 ||
      this.gomuGear === 6 ||
      this.gomuGear === 404 ||
      (this.cutsceneState.active &&
        (this.cutsceneState.kind === 'g5' ||
          this.cutsceneState.kind === 'g6' ||
          this.cutsceneState.kind === 'g6_storm' ||
          this.cutsceneState.kind === 'g404' ||
          this.cutsceneState.kind === 'g404_hack'));
    const inTemple = this.isInTempleArena();
    const fogColor = isNikaNight
      ? 0x16112d
      : this.seaEventActive || this.krakenBoss.alive
        ? 0x6b1420
        : this.isNightTimeState
          ? 0x1e1b4b
          : 0x4b3872;
    if (quality === 'low') {
      pixelRatio = 1;
      this.scene.fog = new THREE.FogExp2(fogColor, inTemple ? 0.00095 : 0.00145);
      if (this.bloomPass) this.bloomPass.enabled = false;
    } else if (quality === 'medium') {
      pixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25);
      this.scene.fog = new THREE.FogExp2(fogColor, inTemple ? 0.00085 : 0.00125);
      if (this.bloomPass) {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.32;
        this.bloomPass.radius = 0.5;
        this.bloomPass.threshold = 0.88;
      }
    } else {
      pixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
      this.scene.fog = new THREE.FogExp2(fogColor, inTemple ? 0.00075 : 0.00105);
      if (this.bloomPass) {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.45;
        this.bloomPass.radius = 0.6;
        this.bloomPass.threshold = 0.85;
      }
    }

    this.renderer.setPixelRatio(pixelRatio);
    if (this.composer) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(w, h);
    }

    if (prevShadows !== allowShadows) {
      this.renderer.shadowMap.needsUpdate = true;
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => (m.needsUpdate = true));
          } else if (obj.material) {
            obj.material.needsUpdate = true;
          }
        }
      });
    }
  }

  public toggleShiftLock(): void {
    this.shiftLock = !this.shiftLock;
    this.hasShiftPointerSample = false;
    const dom = this.renderer.domElement;

    if (this.shiftLock && !this.modalOpen) {
      try {
        dom.requestPointerLock?.();
      } catch {
        // Fallback delta tracking handles non-pointerlock iframes seamlessly
      }
    } else if (!this.shiftLock && document.pointerLockElement === dom) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }

    this.emitHudState();
    this.callbacks.onToast(
      this.shiftLock ? 'Shift-Lock: BẬT (Khóa tâm ngắm giữa màn hình)' : 'Shift-Lock: TẮT',
      'info',
    );
  }

  public resetCharacterToSpawn(): void {
    const isl = getNearestIsland(this.playerPos.x, this.playerPos.z);
    const h = this.getGroundY(isl.spawnX, isl.spawnZ);
    this.resetAllFruitStates();
    this.isInBoat = false;
    this.syncEquippedVisuals();
    this.applySettings(this.settings);
    this.playerPos.set(isl.spawnX, Math.max(1.5, h + 0.3), isl.spawnZ);
    this.playerVel.set(0, 0, 0);
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.vfx.spawnRingWave(this.playerPos, 0x38bdf8, 1, 5, 0.5);
    this.emitHudState();
    this.callbacks.onToast(`Đã đưa nhân vật về điểm hồi sinh tại ${isl.name}!`, 'success');
  }

  private isInTempleArena(): boolean {
    return (
      this.playerPos.y > 26 &&
      Math.hypot(this.playerPos.x - TEMPLE_POS.x, this.playerPos.z - TEMPLE_POS.z) <= TEMPLE_POS.radius + 32
    );
  }

  private getGroundY(x: number, z: number): number {
    return groundHeightAt(x, z, this.raidState.active ? this.raidState.unlockedStage : -1);
  }

  private findEnemyNearCrosshair(fromPos: THREE.Vector3, maxDist: number): THREE.Vector3 | null {
    const aimPt = this.getCrosshairTargetPoint(maxDist);
    let bestTarget: THREE.Vector3 | null = null;
    let bestScore = Infinity;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines') continue;
      const distFrom = enemy.pos.distanceTo(fromPos);
      if (distFrom > maxDist) continue;
      const distAim = enemy.pos.distanceTo(aimPt);
      const score = distAim * 1.4 + distFrom * 0.25;
      if (score < bestScore) {
        bestScore = score;
        bestTarget = enemy.pos.clone().add(new THREE.Vector3(0, 1.4 * enemy.def.scale, 0));
      }
    }
    if (this.titanBoss.alive && this.isInTempleArena()) {
      const titanChest = this.titanBoss.pos.clone().add(new THREE.Vector3(0, 95, 0));
      const distFrom = titanChest.distanceTo(fromPos);
      if (distFrom <= maxDist + 95) {
        const score = titanChest.distanceTo(aimPt) * 1.1 + distFrom * 0.15;
        if (score < bestScore) {
          bestTarget = titanChest;
        }
      }
    }
    if (this.krakenBoss.alive) {
      const krakenChest = this.krakenBoss.pos.clone().add(new THREE.Vector3(0, 110, 0));
      const distFrom = krakenChest.distanceTo(fromPos);
      if (distFrom <= maxDist + 130) {
        const score = krakenChest.distanceTo(aimPt) * 1.1 + distFrom * 0.15;
        if (score < bestScore) {
          bestTarget = krakenChest;
        }
      }
    }
    return bestTarget;
  }

  private resetGomuActiveSkills(): void {
    this.stretchState.active = false;
    this.gatlingState.active = false;
    this.culverinState.active = false;
    this.thorState.active = false;
    this.kaminariState.active = false;
    this.redHawkState.active = false;
    this.kingKongState.active = false;
    this.rocketState.active = false;
    this.dawnStarState.active = false;
    this.dawnCarpetState.active = false;
    this.dawnPinballState.active = false;
    this.errorCarpetState.active = false;
    this.errorChainState.active = false;
    this.gear6Vfx?.clearActive();
    this.gear404Vfx?.clearActive();
    soundFX.setCutsceneMuted(false);
    if (this.playerRig) {
      const nika = this.playerRig.nikaRig;
      nika.stretchLeftArm.visible = false;
      nika.stretchRightArm.visible = false;
      nika.stretchLeg.visible = false;
      nika.culverinGroup.visible = false;
      nika.kaminariBoltGroup.visible = false;
      nika.bajrangFistGroup.visible = false;
      nika.kingKongFist.visible = false;
      nika.kingKongFist.scale.setScalar(1);
      nika.redHawkArmAura.visible = false;
      nika.g3LeftFist.visible = false;
      nika.g3RightFist.visible = false;
      nika.g3Foot.visible = false;
      nika.g5LaughMouth.visible = false;
      nika.g6BlackEyes.visible = false;
      nika.g6MistMouth.visible = false;
      nika.g404OrbitGroup.visible = false;
      nika.g4OrganArms.forEach((a) => (a.visible = false));
      this.playerRig.humanGroup.rotation.set(0, 0, 0);
      this.playerRig.humanGroup.position.y = 0;
      this.playerRig.head.rotation.set(0, 0, 0);
    }
  }

  private recomputeStats(fillBars: boolean): void {
    const v4Mult = this.v4ActiveRemaining > 0 ? 1.5 : 1.0;
    this.maxHp = Math.round((100 + this.saveData.stats.defense * 22 + this.saveData.level * 10) * v4Mult);
    this.maxEnergy = Math.round((100 + this.saveData.stats.melee * 18 + this.saveData.level * 6) * v4Mult);
    if (fillBars) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
    } else {
      this.hp = Math.min(this.hp, this.maxHp);
      this.energy = Math.min(this.energy, this.maxEnergy);
    }
  }

  private resetAllFruitStates(): void {
    this.resetGomuActiveSkills();
    this.cutsceneState.active = false;
    this.cutsceneState.kind = 'none';
    this.gomuGear = 1;
    this.activeBeastForm = 'none';
    this.isFlying = false;
    this.dragonCycloneTimer = 0;
    this.dragonCycloneState.active = false;
    this.dragonBeamState.active = false;
    this.dragonConeState.active = false;
    this.dragonDomeState.active = false;
    this.doughRollState.active = false;
    this.leopardCState.active = false;
    this.sahurAwakened = false;
    this.saitamaSeriousMode = false;
    this.saitamaConsecutiveState.active = false;
    this.saitamaTableFlipState.active = false;
    this.saitamaSeriousChargeState.active = false;
    this.saitamaDeathJumpState.active = false;
    this.adminSaitamaPool?.reset();
    if (this.dragonBeam) this.vfx.hideContinuousSpiralBeam(this.dragonBeam);
    if (this.dragonCone) this.vfx.hideDragonConeBarrage(this.dragonCone);
    if (this.dragonDome) this.vfx.hideDragonFlameDome(this.dragonDome);
    if (this.dragonRig) this.dragonRig.root.visible = false;
    if (this.playerRig) {
      this.playerRig.kitsuneRig.root.visible = false;
      this.playerRig.leopardRig.root.visible = false;
      this.playerRig.buddhaHalo.visible = false;
      this.playerRig.mochiWheel.visible = false;
      this.playerRig.kitsuneHumanTails.visible = false;
      this.playerRig.humanGroup.visible = true;
      this.playerRig.humanGroup.scale.setScalar(1);
      setGoldenBuddhaMaterial(this.playerRig.humanGroup, false);
      syncSahurAppearance(this.playerRig, this.playerRig.sahurRig, false, false, false);
      syncSaitamaAppearance(this.playerRig, this.playerRig.saitamaRig, false, false, false);
    }
  }

  private syncEquippedVisuals(): void {
    const rig = this.playerRig;
    if (!rig) return;

    const gunId = this.saveData.equippedGun;
    (['acidum_rifle', 'kabucha', 'soul_guitar', 'bizarre_rifle'] as GunId[]).forEach((id) => {
      rig.gunMeshes[id].visible = this.hotbarSlot === 2 && gunId === id;
    });

    const equippedFruit = this.saveData.equippedFruit;
    const isGomu = equippedFruit === 'gomu';

    if (isGomu) {
      rig.kitsuneRig.root.visible = false;
      rig.leopardRig.root.visible = false;
      rig.kitsuneHumanTails.visible = false;
      rig.buddhaHalo.visible = false;
      rig.mochiWheel.visible = false;
      if (this.dragonRig) this.dragonRig.root.visible = false;
      rig.humanGroup.scale.setScalar(1);
      setGoldenBuddhaMaterial(rig.humanGroup, false);

      if (this.hotbarSlot === 1) {
        const meta = GOMU_GEAR_META[this.gomuGear];
        rig.fruitOrb.visible = this.gomuGear === 1;
        const orbMat = rig.fruitOrb.material as THREE.MeshStandardMaterial;
        orbMat.color.setHex(meta.hex);
        orbMat.emissive.setHex(meta.hex);
      } else {
        rig.fruitOrb.visible = false;
      }

      syncNikaGearAppearance(
        rig.nikaRig,
        rig.skinMat,
        rig.torso,
        {
          left: rig.leftArmMesh,
          right: rig.rightArmMesh,
          leftFist: rig.leftFistMesh,
          rightFist: rig.rightFistMesh,
        },
        this.gomuGear,
        this.busoActive,
      );

      rig.busoAuraRing.visible = this.busoActive || this.gomuGear >= 4;
      const auraMat = rig.busoAuraRing.material as THREE.MeshBasicMaterial;
      if (this.gomuGear === 404) {
        auraMat.color.setHex(0x00f0ff);
      } else if (this.gomuGear === 6) {
        auraMat.color.setHex(0x805ad5);
      } else if (this.gomuGear === 5) {
        auraMat.color.setHex(0xe9d5ff);
      } else if (this.gomuGear === 4) {
        auraMat.color.setHex(0xef4444);
      } else {
        auraMat.color.setHex(0x9333ea);
      }

      const showMoon =
        this.gomuGear === 5 ||
        this.gomuGear === 6 ||
        (this.cutsceneState.active &&
          (this.cutsceneState.kind === 'g5' ||
            this.cutsceneState.kind === 'g6' ||
            this.cutsceneState.kind === 'g6_storm'));
      rig.nikaRig.nikaMoon.visible = showMoon;
      rig.humanGroup.visible = true;
      syncSahurAppearance(rig, rig.sahurRig, false, false, false);
      syncSaitamaAppearance(rig, rig.saitamaRig, false, false, false);
    } else {
      // Non-Gomu Fruits: Clean base R15 body + active Beast/Buddha/Kitsune/Mochi/Sahur/Saitama visuals
      syncNikaGearAppearance(
        rig.nikaRig,
        rig.skinMat,
        rig.torso,
        {
          left: rig.leftArmMesh,
          right: rig.rightArmMesh,
          leftFist: rig.leftFistMesh,
          rightFist: rig.rightFistMesh,
        },
        1,
        this.busoActive,
      );
      rig.nikaRig.nikaMoon.visible = false;
      rig.nikaRig.g3LeftFist.visible = false;
      rig.nikaRig.g3RightFist.visible = false;
      rig.nikaRig.g3Foot.visible = false;
      rig.nikaRig.kingKongFist.visible = false;
      rig.nikaRig.redHawkArmAura.visible = false;

      const form = this.activeBeastForm;
      rig.kitsuneRig.root.visible = form === 'kitsune';
      rig.leopardRig.root.visible = form === 'leopard';
      if (this.dragonRig) this.dragonRig.root.visible = form === 'dragon';

      if (form === 'buddha') {
        rig.humanGroup.visible = true;
        rig.humanGroup.scale.setScalar(3.8);
        setGoldenBuddhaMaterial(rig.humanGroup, true);
        rig.buddhaHalo.visible = true;
      } else {
        rig.humanGroup.scale.setScalar(1);
        setGoldenBuddhaMaterial(rig.humanGroup, false);
        rig.buddhaHalo.visible = false;
        rig.humanGroup.visible = form === 'none';
      }

      rig.kitsuneHumanTails.visible = form === 'none' && equippedFruit === 'kitsune';
      rig.mochiWheel.visible = this.doughRollState.active;

      const isSpecialHero = equippedFruit === 'sahur' || equippedFruit === 'saitama';
      if (this.hotbarSlot === 1 && equippedFruit && form === 'none' && !isSpecialHero) {
        rig.fruitOrb.visible = true;
        const orbMat = rig.fruitOrb.material as THREE.MeshStandardMaterial;
        const fruitHex = FRUITS[equippedFruit].hex;
        orbMat.color.setHex(fruitHex);
        orbMat.emissive.setHex(fruitHex);
      } else {
        rig.fruitOrb.visible = false;
      }

      rig.busoAuraRing.visible = this.busoActive && form === 'none';
      (rig.busoAuraRing.material as THREE.MeshBasicMaterial).color.setHex(0x9333ea);

      syncSahurAppearance(
        rig,
        rig.sahurRig,
        equippedFruit === 'sahur' && form === 'none',
        this.sahurAwakened,
        this.busoActive,
      );
      syncSaitamaAppearance(
        rig,
        rig.saitamaRig,
        equippedFruit === 'saitama' && form === 'none',
        this.saitamaSeriousMode,
        this.busoActive,
      );
    }

    syncMeleeAndSwordVisuals(
      rig.meleeSwordRig,
      this.hotbarSlot,
      this.saveData.equippedMelee,
      this.saveData.equippedSword,
      this.activeBeastForm !== 'none',
    );
    syncRaceV3Visibility(rig.raceRig, this.saveData.race, this.saveData.raceTier, this.raceActiveRemaining, true);
  }

  public summonPlayerBot(type: PlayerBotType, mode: PlayerBotMode): void {
    const res = this.botSystem.summonBot(type, mode, this.playerPos, (x, z) => this.getGroundY(x, z));
    this.callbacks.onToast(res.message, res.ok ? 'success' : 'warn');
    this.emitHudState();
  }

  public removePlayerBot(id: string): void {
    this.botSystem.removeBot(id);
    this.emitHudState();
  }

  public clearPlayerBots(): void {
    this.botSystem.clearAllBots();
    this.callbacks.onToast('Đã thu hồi toàn bộ Player Bot!', 'info');
    this.emitHudState();
  }

  public setAllPlayerBotsMode(mode: PlayerBotMode): void {
    this.botSystem.setAllBotsMode(mode);
    this.callbacks.onToast(
      mode === 'ally' ? 'Toàn bộ Bot chuyển sang phe ĐỒNG MINH!' : 'Toàn bộ Bot chuyển sang phe KẺ ĐỊCH PvP!',
      'info',
    );
    this.emitHudState();
  }

  private triggerImpactFrame(impactSec = 0.08, hitStopSec = 0.12): void {
    this.impactFrameTimer = Math.max(this.impactFrameTimer, impactSec);
    if (hitStopSec > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, hitStopSec);
    }
  }

  private setGomuGearImmediate(nextGear: GomuGear): void {
    const prevGear = this.gomuGear;
    this.gomuGear = nextGear;
    this.isFlying = nextGear === 5 || nextGear === 6 || nextGear === 404;
    if ((nextGear === 5 || nextGear === 6 || nextGear === 404) && prevGear !== nextGear) {
      this.playerPos.y = Math.max(this.playerPos.y + 1.5, 4.0);
    }
    if (nextGear >= 4 && prevGear !== nextGear) {
      this.nikaVfx?.spawnSkyRendingLightning(
        this.playerPos,
        nextGear === 404 ? 8 : 6,
        nextGear === 404 ? 'error_cyan_red' : nextGear === 4 ? 'red_black' : 'black_purple',
        95,
      );
    }
    this.syncEquippedVisuals();
    this.applySettings(this.settings);
    this.emitHudState();
  }

  public activateGear5Full(): void {
    this.gomuFury = this.maxGomuFury;
    if (this.gomuGear === 5) {
      this.soundCelebrateGear5();
      this.callbacks.onToast('GEAR 5: THẦN MẶT TRỜI NIKA · FULL NỘ 100%!', 'success');
      this.emitHudState();
      return;
    }
    this.startGomuCutscene('g5');
  }

  private soundCelebrateGear5(): void {
    soundFX.playDrumsOfLiberation();
    soundFX.playNikaLaugh();
    this.vfx.spawnRingWave(this.playerPos, 0xffffff, 2.0, 18.0, 0.7);
    this.nikaVfx.spawnToonStars(this.playerPos.clone().add(new THREE.Vector3(0, 3.2, 0)), 10, 0xfef08a);
  }

  public triggerGear6Cutscene(): void {
    if (this.cutsceneState.active || this.modalOpen || this.isInBoat) return;
    if (this.saveData.equippedFruit !== 'gomu') {
      this.callbacks.onToast('Hãy trang bị Trái Cao Su (Gomu) trong Balo [B] để kích hoạt Bí Ẩn Gear 6 / Gear 404!', 'warn');
      return;
    }
    if (this.hotbarSlot !== 1) {
      this.hotbarSlot = 1;
      this.syncEquippedVisuals();
    }
    if (this.gomuGear === 6) {
      this.startGomuCutscene('g404');
      return;
    }
    if (this.gomuGear === 404) {
      this.resetGomuActiveSkills();
      this.setGomuGearImmediate(1);
      soundFX.playRubberSnap(1.1);
      this.vfx.spawnRingWave(this.playerPos, 0x00f0ff, 1.0, 7.5, 0.45);
      this.callbacks.onToast('Đã thu hồi Hình Thái ERROR GEAR 404 về dạng Base!', 'info');
      return;
    }
    this.startGomuCutscene('g6');
  }

  public summonKrakenBoss(teleportNearby = true, spawnNearPlayer = false): void {
    this.krakenBoss.alive = true;
    this.krakenBoss.hp = KRAKEN_BOSS_MAX_HP;
    this.krakenBoss.maxHp = KRAKEN_BOSS_MAX_HP;
    this.krakenBoss.armorBreakTimer = 0;
    this.krakenBoss.systemLockTimer = 0;
    this.krakenBoss.attackTimer = 2.5;
    this.krakenBoss.attackPhase = 0;
    if (spawnNearPlayer) {
      const fwdX = Math.sin(this.playerYaw);
      const fwdZ = Math.cos(this.playerYaw);
      this.krakenBoss.pos.set(this.playerPos.x + fwdX * 95, -4, this.playerPos.z + fwdZ * 95);
    } else {
      this.krakenBoss.pos.set(KRAKEN_WHIRLPOOL_POS.x, -4, KRAKEN_WHIRLPOOL_POS.z);
    }
    this.skyUniforms.uCrimsonMix.value = 1;
    this.scene.background = new THREE.Color(0x450a0a);
    this.scene.fog = new THREE.FogExp2(0x7f1d1d, 0.0028);
    if (this.krakenRig) {
      this.krakenRig.root.visible = true;
      this.krakenRig.root.position.copy(this.krakenBoss.pos);
    }
    if (teleportNearby) {
      if (this.raidState.active) {
        this.removeRaidEnemies();
        this.destroyRaidArena();
        this.raidState.active = false;
      }
      this.isInBoat = false;
      this.playerPos.set(this.krakenBoss.pos.x, 4.5, this.krakenBoss.pos.z - 88);
      this.playerVel.set(0, 0, 0);
      this.playerYaw = 0;
      this.skyJumpsLeft = this.maxSkyJumps;
    }
    soundFX.playKrakenRoar();
    this.cameraShake = Math.max(this.cameraShake, 1.15);
    this.vfx.spawnPillar(this.krakenBoss.pos.clone().setY(0), 0xff00aa, 10, 140, 1.2);
    this.vfx.spawnRingWave(this.krakenBoss.pos.clone().setY(0.5), 0x00f0ff, 5, 78, 1.0);
    this.emitHudState();
    this.callbacks.onToast(
      '🐙 THẢM HỌA BIỂN SÂU: ĐẠI BOSS KRAKEN (150 TRIỆU HP) ĐÃ TRỒI LÊN TỪ ĐÁY ĐẠI DƯƠNG!',
      'warn',
    );
  }

  public clearTerminalHackTarget(): void {
    this.terminalHackTarget = null;
    this.emitHudState();
  }

  public applyTerminalHackCommand(
    cmd: 'hp99' | 'lock15' | 'convert' | 'delete',
    target: TerminalHackTarget,
  ): void {
    this.terminalHackTarget = null;
    if (target.isKraken && (cmd === 'hp99' || cmd === 'delete')) {
      soundFX.playErrorChainLock();
      this.callbacks.onToast(
        '⛔ LỖI HỆ THỐNG: Không thể Xóa 99% Máu hay Delete Đại Boss Kraken!',
        'warn',
      );
      this.emitHudState();
      return;
    }

    soundFX.playHackerConfirm();
    this.triggerImpactFrame(0.08, 0.1);

    if (target.kind === 'kraken') {
      if (cmd === 'lock15') {
        this.krakenBoss.systemLockTimer = 15.0;
        this.gear404Vfx.spawnErrorChain(
          this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
          this.krakenBoss.pos.clone().add(new THREE.Vector3(0, 75, 0)),
          4.5,
        );
        this.callbacks.onToast('🔒 TERMINAL HACK: Đã KHÓA CHIÊU Kraken 15s!', 'success');
      } else if (cmd === 'convert') {
        this.krakenBoss.armorBreakTimer = 15.0;
        this.callbacks.onToast('⚡ TERMINAL HACK: Kraken quá lớn để thu phục — chuyển thành PHÁ GIÁP 15s!', 'info');
      }
      this.emitHudState();
      return;
    }

    if (target.kind === 'titan') {
      if (cmd === 'hp99') {
        this.titanBoss.hp = Math.max(1, Math.round(this.titanBoss.hp * 0.01));
        this.vfx.spawnRingWave(this.titanBoss.pos, 0x00f0ff, 4, 48, 0.8);
        this.callbacks.onToast('💀 TERMINAL HACK: Xóa 99% Máu Boss Đại Đế Thức Tỉnh!', 'success');
      } else if (cmd === 'lock15') {
        this.titanSystemLockTimer = 15.0;
        this.callbacks.onToast('🔒 TERMINAL HACK: Đã KHÓA CHIÊU Boss Đại Đế 15s!', 'success');
      } else if (cmd === 'convert') {
        this.titanArmorBreakTimer = 15.0;
        this.callbacks.onToast('⚡ TERMINAL HACK: Giáng Phá Giáp Boss Đại Đế 15s!', 'success');
      } else if (cmd === 'delete') {
        this.damageTitanBoss(this.titanBoss.hp + 1000, this.titanBoss.pos, 'gomu');
        this.callbacks.onToast('🗑️ TERMINAL HACK: DELETE Boss Đại Đế khỏi thực tại!', 'success');
      }
      this.emitHudState();
      return;
    }

    if (target.kind === 'seabeast') {
      const sb = this.seaBeasts.find((s) => s.id === target.id && s.alive);
      if (sb) {
        if (cmd === 'hp99') {
          sb.hp = Math.max(1, Math.round(sb.hp * 0.01));
          this.callbacks.onToast(`💀 TERMINAL HACK: Xóa 99% Máu ${sb.name}!`, 'success');
        } else if (cmd === 'lock15') {
          this.seaEventAttackTimer = Math.max(this.seaEventAttackTimer, 15.0);
          this.callbacks.onToast(`🔒 TERMINAL HACK: Đã khóa đòn đánh Sea Event 15s!`, 'success');
        } else if (cmd === 'delete') {
          this.damageSeaBeast(sb, sb.hp + 1000, 'gomu');
          this.callbacks.onToast(`🗑️ TERMINAL HACK: DELETE ${sb.name}!`, 'success');
        }
      }
      this.emitHudState();
      return;
    }

    if (target.kind === 'bot') {
      if (cmd === 'hp99') {
        this.botSystem.setBotHpRatio(target.id, 0.01);
        this.callbacks.onToast(`💀 TERMINAL HACK: Xóa 99% Máu ${target.name}!`, 'success');
      } else if (cmd === 'lock15') {
        this.botSystem.setBotSystemLock(target.id, 15.0);
        this.callbacks.onToast(`🔒 TERMINAL HACK: Đã KHÓA CHIÊU ${target.name} 15s!`, 'success');
      } else if (cmd === 'convert') {
        this.botSystem.convertBotMode(target.id, 'ally');
        this.callbacks.onToast(`🤝 TERMINAL HACK: Thu phục ${target.name} thành ĐỒNG MINH!`, 'success');
      } else if (cmd === 'delete') {
        this.botSystem.deleteBotById(target.id);
        this.callbacks.onToast(`🗑️ TERMINAL HACK: DELETE ${target.name} thành bụi pixel!`, 'success');
      }
      this.emitHudState();
      return;
    }

    // Standard Enemy / Island Boss
    const enemy = this.enemies.find((e) => e.id === target.id && e.alive);
    if (enemy) {
      if (cmd === 'hp99') {
        enemy.hp = Math.max(1, Math.round(enemy.hp * 0.01));
        this.vfx.spawnRingWave(enemy.pos, 0x00f0ff, 1.5, 10, 0.45);
        this.callbacks.onToast(`💀 TERMINAL HACK: ${enemy.def.name} chỉ còn ${enemy.hp} HP!`, 'success');
      } else if (cmd === 'lock15') {
        enemy.systemLockTimer = 15.0;
        this.gear404Vfx.spawnErrorChain(
          this.playerPos.clone().add(new THREE.Vector3(0, 2, 0)),
          enemy.pos.clone().add(new THREE.Vector3(0, 1.6, 0)),
          3.0,
        );
        this.callbacks.onToast(`🔒 TERMINAL HACK: ${enemy.def.name} bị KHÓA HỆ THỐNG 15s!`, 'success');
      } else if (cmd === 'convert') {
        enemy.slowTimer = 15.0;
        enemy.armorBreakTimer = 15.0;
        this.callbacks.onToast(`⚡ TERMINAL HACK: Đảo ngược phòng thủ & Làm chậm ${enemy.def.name} 15s!`, 'info');
      } else if (cmd === 'delete') {
        this.vfx.spawnSphereBurst(enemy.pos, 0x00f0ff, 1.5, 8, 0.5);
        this.damageEnemy(enemy, enemy.hp + 999999, 0, this.playerPos, 'gomu');
        this.callbacks.onToast(`🗑️ TERMINAL HACK: Đã DELETE ${enemy.def.name}!`, 'success');
      }
    }
    this.emitHudState();
  }

  public cycleGomuGear(): void {
    if (this.cutsceneState.active || this.modalOpen || this.isInBoat) return;
    if (this.gomuGear === 6 || this.gomuGear === 404) {
      this.triggerSkill('V');
      return;
    }
    const nextGear: GomuGear = this.gomuGear === 5 ? 1 : ((this.gomuGear + 1) as GomuGear);
    if (nextGear === 1) {
      this.resetGomuActiveSkills();
      this.setGomuGearImmediate(1);
      soundFX.playRubberSnap(1.1);
      this.vfx.spawnRingWave(this.playerPos, 0xef4444, 0.8, 5.5, 0.4);
      this.callbacks.onToast('Trở về Gear 1 (Base Cao Su)!', 'info');
      return;
    }
    if (nextGear === 2) {
      this.startGomuCutscene('g2');
    } else if (nextGear === 3) {
      this.startGomuCutscene('g3');
    } else if (nextGear === 4) {
      this.startGomuCutscene('g4');
    } else {
      this.startGomuCutscene('g5');
    }
  }

  private startGomuCutscene(
    kind: 'g2' | 'g3' | 'g4' | 'g5' | 'g6' | 'g6_storm' | 'g404' | 'g404_hack' | 'bajrang',
    targetPoint?: THREE.Vector3,
    bajrangDamage = 0,
  ): void {
    this.resetGomuActiveSkills();
    this.cutsceneState = {
      active: true,
      kind,
      timer: 0,
      duration:
        kind === 'g2'
          ? 0.65
          : kind === 'g3'
            ? 0.65
            : kind === 'g4'
              ? 1.8
              : kind === 'g5'
                ? 3.5
                : kind === 'g6'
                  ? 6.5
                  : kind === 'g6_storm'
                    ? 5.0
                    : kind === 'g404'
                      ? 10.0
                      : kind === 'g404_hack'
                        ? 3.0
                        : 1.5,
      label:
        kind === 'g2'
          ? 'GEAR SECOND'
          : kind === 'g3'
            ? 'GEAR THIRD: BONE BALLOON'
            : kind === 'g4'
              ? 'GEAR FOURTH: BOUNDMAN!'
              : kind === 'g5'
                ? 'GEAR 5: THẦN MẶT TRỜI NIKA!'
                : kind === 'g6'
                  ? 'SECRET FORM · GEAR 6!'
                  : kind === 'g6_storm'
                    ? 'HITO HITO STORM · MƯA BAJRANG!'
                    : kind === 'g404'
                      ? 'SYSTEM FATAL ERROR // GEAR 404!'
                      : kind === 'g404_hack'
                        ? 'XÂM NHẬP MÃ NGUỒN // ROOT ACCESS'
                        : 'GOMU GOMU NO BAJRANG GUN!',
      sub:
        kind === 'g2'
          ? 'Bơm Máu Siêu Tốc · Hơi Nước Bùng Nổ!'
          : kind === 'g3'
            ? 'Thổi Khí Xương Khổng Lồ · Haki Vũ Trang!'
            : kind === 'g4'
              ? 'Chiến Binh Nảy · Haki Bá Vương Đỏ Đen!'
              : kind === 'g5'
                ? '♪ DUM-DUT-DA-DA! ♪ AHAHAHA! Đỉnh Cao Tự Do!'
                : kind === 'g6'
                  ? 'Thân Thể Vô Thần · Trống Giải Phóng 135 BPM...'
                  : kind === 'g6_storm'
                    ? 'Cổng Bầu Trời Đen-Tím-Vàng Đang Mở Ra!'
                    : kind === 'g404'
                      ? '404 NOT FOUND · Thân Thể Sụp Đổ & Dữ Liệu Xâm Chiếm...'
                      : kind === 'g404_hack'
                        ? 'Khởi tạo Không Gian Ma Trận · Đang Quét Mục Tiêu...'
                        : 'Nắm Đấm Haki Bá Vương Cỡ Hòn Đảo Giáng Thế!',
      camOrbitStart: this.camYaw,
      targetPoint: targetPoint ? targetPoint.clone() : this.playerPos.clone(),
      stageFlags: 0,
      bajrangDamage,
    };

    if (kind === 'g2') {
      soundFX.playSteamBurst();
      this.vfx.spawnRingWave(this.playerPos, 0xfb7185, 0.8, 7.5, 0.45);
    } else if (kind === 'g3') {
      soundFX.playRubberSnap(0.8);
      this.playerRig.nikaRig.g3RightFist.visible = true;
    } else if (kind === 'g4') {
      soundFX.playHaki();
      this.vfx.spawnRingWave(this.playerPos, 0xdc2626, 1.0, 9.0, 0.55);
    } else if (kind === 'g5') {
      this.gomuFury = this.maxGomuFury;
      soundFX.playDrumsOfLiberation();
      this.playerRig.nikaRig.nikaMoon.visible = true;
      this.vfx.spawnRingWave(this.playerPos, 0xffffff, 1.5, 22.0, 0.9);
      this.vfx.spawnRingWave(this.playerPos, 0xc084fc, 1.0, 16.0, 0.75);
    } else if (kind === 'g6') {
      this.gomuFury = this.maxGomuFury;
      this.g6HeartbeatIdx = 0;
      soundFX.setCutsceneMuted(true);
      syncNikaGearAppearance(
        this.playerRig.nikaRig,
        this.playerRig.skinMat,
        this.playerRig.torso,
        {
          left: this.playerRig.leftArmMesh,
          right: this.playerRig.rightArmMesh,
          leftFist: this.playerRig.leftFistMesh,
          rightFist: this.playerRig.rightFistMesh,
        },
        1,
        false,
        { blackEyes: true },
      );
      this.playerRig.nikaRig.nikaMoon.visible = false;
    } else if (kind === 'g6_storm') {
      soundFX.playDrumsOfLiberation();
      soundFX.playHaki();
      const skyY = this.cutsceneState.targetPoint.y + 66;
      this.gear6Vfx.setSkyPortal(true, this.cutsceneState.targetPoint.x, skyY, this.cutsceneState.targetPoint.z, 0.25, 0);
    } else if (kind === 'g404') {
      this.gomuFury = this.maxGomuFury;
      soundFX.setCutsceneMuted(true);
      // Extinguish Gear 6 light completely before falling from high altitude
      syncNikaGearAppearance(
        this.playerRig.nikaRig,
        this.playerRig.skinMat,
        this.playerRig.torso,
        {
          left: this.playerRig.leftArmMesh,
          right: this.playerRig.rightArmMesh,
          leftFist: this.playerRig.leftFistMesh,
          rightFist: this.playerRig.rightFistMesh,
        },
        1,
        false,
        { blackEyes: true },
      );
      this.playerRig.nikaRig.nikaMoon.visible = false;
      this.g404FallGroundY = Math.max(0.35, this.getGroundY(this.playerPos.x, this.playerPos.z));
      this.g404FallStartY = this.g404FallGroundY + 42;
      this.playerPos.y = this.g404FallStartY;
      this.g404WalkPhase = 0;
      this.cutsceneState.sub = 'Ánh Sáng Gear 6 Vụt Tắt · Rơi Tự Do Xuống Mặt Đất...';
      this.applySettings(this.settings);
    } else if (kind === 'g404_hack') {
      soundFX.playGlitchSurge();
      this.gear404Vfx.setCosmicVoidDome(true, this.playerPos, 0);
    } else if (kind === 'bajrang') {
      soundFX.playDrumsOfLiberation();
      this.playerRig.nikaRig.bajrangFistGroup.visible = true;
      this.playerRig.nikaRig.bajrangFistGroup.position.set(
        this.cutsceneState.targetPoint.x,
        this.cutsceneState.targetPoint.y + 42,
        this.cutsceneState.targetPoint.z,
      );
      this.playerPos.set(
        this.cutsceneState.targetPoint.x - 10,
        this.cutsceneState.targetPoint.y + 34,
        this.cutsceneState.targetPoint.z - 10,
      );
      this.playerVel.set(0, 0, 0);
    }
    this.emitHudState();
  }

  public toggleBusoHaki(): void {
    this.busoActive = !this.busoActive;
    this.syncEquippedVisuals();
    soundFX.playHaki();
    this.vfx.spawnRingWave(this.playerPos, 0x9333ea, 0.6, 3.2, 0.35);
    this.callbacks.onToast(
      this.busoActive ? 'Haki Vũ Trang: BẬT (+35% sát thương)' : 'Haki Vũ Trang: TẮT',
      'info',
    );
  }

  public toggleKenHaki(): void {
    this.kenActive = !this.kenActive;
    soundFX.playHaki();
    this.callbacks.onToast(
      this.kenActive ? `Haki Quan Sát: BẬT (${this.kenDodges}/${this.maxKenDodges} né đòn)` : 'Haki Quan Sát: TẮT',
      'info',
    );
  }

  public activateAllHaki(): void {
    this.busoActive = true;
    this.kenActive = true;
    this.kenDodges = this.maxKenDodges;
    this.syncEquippedVisuals();
    soundFX.playHaki();
    this.vfx.spawnRingWave(this.playerPos, 0x9333ea, 0.7, 3.8, 0.4);
    this.vfx.spawnRingWave(this.playerPos, 0x38bdf8, 0.5, 4.6, 0.45);
    this.emitHudState();
  }

  public spawnBoat(): void {
    const island = getNearestIsland(this.playerPos.x, this.playerPos.z);
    if (!this.boatGroup) {
      this.boatGroup = createBoatModel(this.maxAnisotropy);
      this.scene.add(this.boatGroup);
    }
    this.boatPos.set(
      island.dockX + island.dockDirX * 16,
      0.15,
      island.dockZ + island.dockDirZ * 16,
    );
    this.boatYaw = Math.atan2(island.dockDirX, island.dockDirZ);
    this.boatSpeed = 0;
    this.boatGroup.position.copy(this.boatPos);
    this.boatGroup.rotation.y = this.boatYaw;
    this.vfx.spawnRingWave(this.boatPos, 0x38bdf8, 1.5, 6.5, 0.55);
    soundFX.playDash();
    this.callbacks.onToast('Thuyền buồm đã hạ thủy ở đầu cầu cảng! Lại gần bấm E để lên thuyền.', 'success');
  }

  public triggerRaceSkill(): void {
    if (this.modalOpen || this.isInBoat) return;
    if (this.saveData.raceTier < 3) {
      this.callbacks.onToast(
        `Chưa mở khóa kỹ năng [T] (hiện Tộc V${this.saveData.raceTier})! Hãy gặp Nhà Khoa Học Tộc · Alchemist Arowe ở Đảo Trung Tâm để tiến hóa lên V3.`,
        'warn',
      );
      return;
    }
    if (this.raceCooldown > 0 && !this.isAdminNoCooldown()) {
      this.callbacks.onToast(`Kỹ năng Tộc V3 đang hồi (${this.raceCooldown.toFixed(1)}s)!`, 'warn');
      return;
    }
    const raceDef = RACES[this.saveData.race];
    this.raceCooldown = this.isAdminNoCooldown() ? 0 : raceDef.cooldown;
    this.raceMaxCooldown = raceDef.cooldown;
    this.raceActiveRemaining = raceDef.duration;

    soundFX.playHaki();
    this.vfx.spawnRaceAuraBurst(this.playerPos, raceDef.hex, this.saveData.race === 'angel');

    if (this.saveData.race === 'angel') {
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.4);
      this.energy = Math.min(this.maxEnergy, this.energy + this.maxEnergy * 0.4);
      this.emitFloatingText(
        this.playerPos.clone().add(new THREE.Vector3(0, 3.6, 0)),
        `+${Math.round(this.maxHp * 0.4)} HP`,
        '#fef08a',
        true,
      );
    }

    this.syncEquippedVisuals();
    this.emitHudState();
    this.callbacks.onToast(`${raceDef.name} [${raceDef.activeName}]: ${raceDef.activeDesc}`, 'success');
  }

  public fillAndReadyV4(): void {
    this.v4Fury = this.maxV4Fury;
    this.emitHudState();
  }

  public triggerRaceV4Awakening(): void {
    if (this.modalOpen || this.isInBoat) return;
    if (!this.saveData.v4Unlocked || this.saveData.raceTier < 4) {
      this.callbacks.onToast(
        'Chưa mở khóa Tộc V4! Cần Tộc V3 + Lv.2500 + Bánh Răng Cổ Đại và gặp Đại Pháp Sư Cổ Đại tại Đền Cổ Thần.',
        'warn',
      );
      return;
    }
    if (this.v4ActiveRemaining > 0 && !this.isAdminNoCooldown()) {
      this.callbacks.onToast(
        `Tộc V4 đang thức tỉnh (${this.v4ActiveRemaining.toFixed(1)}s còn lại)!`,
        'info',
      );
      return;
    }
    if (this.v4Fury < this.maxV4Fury && !this.isAdminNoCooldown()) {
      this.callbacks.onToast(
        `Cần 100% Nộ Thức Tỉnh (hiện ${Math.round(this.v4Fury)}%) để bật Tộc V4 [Y]!`,
        'warn',
      );
      return;
    }

    const meta = V4_RACE_META[this.saveData.race];
    this.v4Fury = 0;
    this.v4ActiveRemaining = 25.0;
    this.v4DomainTickAccum = 0;
    this.cyborgCannonAccum = 0;
    this.recomputeStats(false);
    this.hp = Math.min(this.maxHp, Math.round(this.hp * 1.5));
    this.energy = Math.min(this.maxEnergy, Math.round(this.energy * 1.5));

    if (this.saveData.race === 'shark') {
      this.v4WaterMaxShield = Math.round(this.maxHp * 1.2);
      this.v4WaterShield = this.v4WaterMaxShield;
    } else {
      this.v4WaterMaxShield = 0;
      this.v4WaterShield = 0;
    }

    if (this.saveData.race === 'angel') {
      this.isFlying = true;
      this.playerPos.y = Math.max(this.playerPos.y + 1.4, this.getGroundY(this.playerPos.x, this.playerPos.z) + 1.4);
    }

    soundFX.playDrumsOfLiberation();
    soundFX.playHaki();
    this.cameraShake = Math.max(this.cameraShake, 0.72);
    this.v4WorldPool?.spawnAwakeningPillar(this.playerPos, meta.hex);
    this.vfx.spawnRingWave(this.playerPos, meta.hex, 2.0, 26.0, 0.85);
    this.emitFloatingText(
      this.playerPos.clone().add(new THREE.Vector3(0, 4.6, 0)),
      `THỨC TỈNH ${meta.title.toUpperCase()}!`,
      meta.color,
      true,
    );
    this.syncEquippedVisuals();
    this.emitHudState();
    this.callbacks.onToast(`⚡ ${meta.title} ĐÃ THỨC TỈNH (25s)! ${meta.summary}`, 'success');
  }

  public teleportToTemple(): void {
    if (this.raidState.active) {
      this.removeRaidEnemies();
      this.raidState.active = false;
    }
    this.isInBoat = false;
    if (this.gomuGear < 5 && !(this.v4ActiveRemaining > 0 && this.saveData.race === 'angel')) {
      this.isFlying = false;
    }
    this.playerPos.set(TEMPLE_POS.x, TEMPLE_POS.y + 0.6, TEMPLE_POS.playerSpawnZ);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.skyJumpsLeft = this.maxSkyJumps;
    this.applySettings(this.settings);
    this.vfx.spawnRingWave(this.playerPos, 0xfacc15, 1.5, 10, 0.6);
    soundFX.playDash();
    this.emitHudState();
    this.callbacks.onToast(
      '🏛️ Đã dịch chuyển lên ĐỈNH ĐỀN CỔ THẦN! Gặp Đại Pháp Sư Cổ Đại [E] hoặc khiêu chiến Boss Đại Đế (10.5M HP)!',
      'info',
    );
  }

  public returnFromTemple(): void {
    this.isInBoat = false;
    this.playerPos.set(
      TEMPLE_PORTAL_CENTRAL.x,
      TEMPLE_PORTAL_CENTRAL.y + 0.6,
      TEMPLE_PORTAL_CENTRAL.z + 7,
    );
    this.playerVel.set(0, 0, 0);
    this.skyJumpsLeft = this.maxSkyJumps;
    this.applySettings(this.settings);
    this.vfx.spawnRingWave(this.playerPos, 0x38bdf8, 1.2, 8, 0.5);
    soundFX.playDash();
    this.emitHudState();
    this.callbacks.onToast('🌊 Đã trở về Đảo Trung Tâm!', 'info');
  }

  public summonSeaEvent(): void {
    if (this.raidState.active) {
      this.callbacks.onToast('Không thể triệu hồi Thủy Quái khi đang ở trong Raid!', 'warn');
      return;
    }
    if (this.seaEventActive) {
      this.callbacks.onToast('Sự kiện 3 Thủy Quái Khổng Lồ đang diễn ra!', 'warn');
      return;
    }
    this.startSeaBeastEvent(true);
  }

  public summonTitanBoss(): void {
    this.titanBoss.alive = true;
    this.titanBoss.hp = this.titanBoss.maxHp;
    this.titanBoss.respawnTimer = 0;
    this.titanBoss.attackTimer = 2.5;
    this.titanBoss.attackPhase = 0;
    this.titanBoss.stompAnimTimer = 0;
    if (this.titanBossRig) {
      this.titanBossRig.root.visible = true;
    }
    this.teleportToTemple();
    this.vfx.spawnPillar(this.titanBoss.pos, 0xfacc15, 5.5, 110, 1.0);
    this.vfx.spawnRingWave(this.titanBoss.pos, 0xef4444, 3.5, 48, 0.9);
    soundFX.playDragonRoar();
    this.cameraShake = Math.max(this.cameraShake, 0.75);
    this.emitHudState();
    this.callbacks.onToast(
      '👑 TRIỆU HỒI KHẨN CẤP: BOSS ĐẠI ĐẾ THỨC TỈNH (10,500,000 HP) TẠI ĐỀN CỔ THẦN!',
      'success',
    );
  }

  private clearSeaBeasts(): void {
    for (const sb of this.seaBeasts) {
      this.scene.remove(sb.rig.root);
    }
    this.seaBeasts = [];
    this.pendingWaterLasers = [];
    this.activeWaterTornados = [];
    this.seaEventActive = false;
    this.offshoreTimer = 0;
    this.skyUniforms.uCrimsonMix.value = 0;
    this.scene.background = new THREE.Color(0x3a2a5d);
    this.applySettings(this.settings);
  }

  private startSeaBeastEvent(fromButton = false): void {
    this.clearSeaBeasts();
    this.seaEventActive = true;
    this.offshoreTimer = 0;
    this.seaEventAttackTimer = 2.0;
    this.seaEventAttackPhase = 0;
    this.skyUniforms.uCrimsonMix.value = 1;
    this.scene.background = new THREE.Color(0x450a0a);
    this.scene.fog = new THREE.FogExp2(0x7f1d1d, 0.0028);
    this.cameraShake = 0.75;
    soundFX.playDragonRoar();

    const distFromCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
    let anchorX = this.playerPos.x;
    let anchorZ = this.playerPos.z;
    if (fromButton && distFromCenter < 110) {
      anchorX = 0;
      anchorZ = 155;
      this.boatPos.set(anchorX, 0.15, anchorZ - 42);
      if (!this.boatGroup) {
        this.boatGroup = createBoatModel(this.maxAnisotropy);
        this.scene.add(this.boatGroup);
      }
      this.boatGroup.position.copy(this.boatPos);
      this.playerPos.set(anchorX, 2.5, anchorZ - 42);
      this.playerVel.set(0, 0, 0);
      this.skyJumpsLeft = this.maxSkyJumps;
    }

    const offsets: Array<[number, number, string]> = [
      [-40, 42, 'Thủy Quái Biển Sâu #1'],
      [0, 56, 'Thủy Quái Biển Sâu #2 (Chúa Tể)'],
      [40, 42, 'Thủy Quái Biển Sâu #3'],
    ];
    offsets.forEach(([ox, oz, label], idx) => {
      const rig = createSeaBeastModel();
      const bx = anchorX + ox;
      const bz = anchorZ + oz;
      const pos = new THREE.Vector3(bx, -1.5, bz);
      const yaw = Math.atan2(this.playerPos.x - bx, this.playerPos.z - bz);
      rig.root.position.copy(pos);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);
      this.vfx.spawnRingWave(new THREE.Vector3(bx, 0.4, bz), 0x06b6d4, 3.0, 22.0, 0.8);
      this.seaBeasts.push({
        id: `seabeast_${idx}`,
        name: label,
        hp: SEA_BEAST_MAX_HP,
        maxHp: SEA_BEAST_MAX_HP,
        alive: true,
        pos,
        yaw,
        phaseOffset: idx * 2.1,
        jawOpen: 0,
        rig,
      });
    });

    this.callbacks.onToast(
      'CẢNH BÁO ĐỎ: 3 THỦY QUÁI BIỂN SÂU (+50% MÁU & SÁT THƯƠNG — 4,725,000 HP) XUẤT HIỆN!',
      'warn',
    );
    this.emitHudState();
  }

  public teleportToIsland(islandId: IslandId): void {
    const isl = ISLANDS[islandId];
    if (!isl) return;
    if (islandId === 'laugh_tale' && !this.saveData.laughTaleUnlocked) {
      this.callbacks.onToast(
        'Đảo Laugh Tale đang bị phong ấn! Hãy đánh bại 3 Thủy Quái Sea Event (3,000,000 HP) trước.',
        'warn',
      );
      return;
    }
    if (this.raidState.active) {
      this.removeRaidEnemies();
      this.destroyRaidArena();
      this.raidState.active = false;
    }
    this.isInBoat = false;
    if (this.gomuGear < 5) this.isFlying = false;
    const h = this.getGroundY(isl.spawnX, isl.spawnZ);
    this.playerPos.set(isl.spawnX, Math.max(1.5, h), isl.spawnZ);
    this.playerVel.set(0, 0, 0);
    this.skyJumpsLeft = this.maxSkyJumps;
    this.vfx.spawnRingWave(this.playerPos, 0x38bdf8, 1, 5, 0.5);
  }

  public teleportToScientist(): void {
    if (this.raidState.active) {
      this.removeRaidEnemies();
      this.destroyRaidArena();
      this.raidState.active = false;
    }
    this.isInBoat = false;
    if (this.gomuGear < 5) this.isFlying = false;
    const h = this.getGroundY(SCIENTIST_TP_POS.x, SCIENTIST_TP_POS.z);
    this.playerPos.set(SCIENTIST_TP_POS.x, Math.max(2.0, h + 0.4), SCIENTIST_TP_POS.z);
    this.playerVel.set(0, 0, 0);
    this.vfx.spawnRingWave(this.playerPos, 0x38bdf8, 1.2, 7, 0.55);
    soundFX.playDash();
    this.callbacks.onToast(
      'Đã dịch chuyển tới Phòng Thí Nghiệm Đảo Trung Tâm! Bấm [E] gặp Mysterious Scientist để mua Chip & Vào Raid.',
      'info',
    );
  }

  public startElectricClawTrial(): void {
    this.isInBoat = false;
    if (this.gomuGear < 5) this.isFlying = false;
    const startH = this.getGroundY(ISLANDS.starter.spawnX, ISLANDS.starter.spawnZ);
    this.playerPos.set(ISLANDS.starter.spawnX, Math.max(1.8, startH + 0.4), ISLANDS.starter.spawnZ);
    this.playerVel.set(0, 0, 0);
    this.skyJumpsLeft = this.maxSkyJumps;
    this.electricTrialState = {
      active: true,
      remainingSec: 45,
    };
    soundFX.playDash();
    this.vfx.spawnRingWave(this.playerPos, 0xa855f7, 1.5, 9, 0.5);
    this.emitHudState();
    this.callbacks.onToast(
      '⚡ THỬ THÁCH ELECTRIC CLAW BẮT ĐẦU! Chạy từ Đảo Khởi Đầu lên Đảo Trên Trời Skylands trong 45s (KHÔNG ĐƯỢC DÙNG THUYỀN)!',
      'warn',
    );
  }

  private destroyRaidArena(): void {
    if (!this.raidArena) return;
    this.scene.remove(this.raidArena.group);
    disposeRaidArenaGroup(this.raidArena);
    this.raidArena = null;
  }

  private removeRaidEnemies(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.enemies[i].isRaidMob) {
        this.scene.remove(this.enemies[i].rig.root);
        this.enemies.splice(i, 1);
      }
    }
  }

  private spawnRaidStageEnemies(stage: number): void {
    const rType = this.raidState.raidType ?? 'dough';
    const cx = RAID_ISLAND_X[stage] ?? 0;
    const cz = RAID_ISLAND_Z;
    const mobId =
      rType === 'flame' ? 'raid_flame_mob' : rType === 'ice' ? 'raid_ice_mob' : 'raid_dough_mob';
    const bossId =
      rType === 'flame' ? 'raid_flame_boss' : rType === 'ice' ? 'raid_ice_boss' : 'dough_king';

    // Islands 1-4: 10..13 awakened mobs; Island 5: 4 bodyguards + 15M HP Raid Boss
    const mobCount = stage < 4 ? 10 + stage : 4;
    for (let i = 0; i < mobCount; i++) {
      const def = ENEMY_TYPES[mobId];
      if (!def) continue;
      const ang = (i / mobCount) * Math.PI * 2;
      const dist = stage < 4 ? 9 + (i % 3) * 4.5 : 14;
      const sx = cx + Math.cos(ang) * dist;
      const sz = cz + Math.sin(ang) * dist;
      const sy = this.getGroundY(sx, sz);
      const rig = createEnemyModel(def, this.maxAnisotropy);
      const spawnPos = new THREE.Vector3(sx, Math.max(2, sy), sz);
      rig.root.position.copy(spawnPos);
      this.scene.add(rig.root);
      this.enemies.push({
        id: `raid_s${stage}_m${i}_${Date.now()}`,
        def,
        islandId: 'central',
        spawnPos,
        pos: spawnPos.clone(),
        vel: new THREE.Vector3(),
        velY: 0,
        airY: 0,
        yaw: Math.random() * Math.PI * 2,
        hp: def.maxHp,
        alive: true,
        respawnTimer: 0,
        attackCooldown: 0.9,
        bossSkillCooldown: 5,
        frozenTimer: 0,
        slowTimer: 0,
        kneelTimer: 0,
        healLockTimer: 0,
        armorBreakTimer: 0,
        systemLockTimer: 0,
        isRaidMob: true,
        raidStage: stage,
        rig,
        walkPhase: Math.random() * 6,
      });
    }

    if (stage === 4) {
      const bossDef = ENEMY_TYPES[bossId];
      if (bossDef) {
        const bx = cx;
        const bz = cz - 5;
        const by = this.getGroundY(bx, bz);
        const rig = createEnemyModel(bossDef, this.maxAnisotropy);
        const spawnPos = new THREE.Vector3(bx, Math.max(2, by), bz);
        rig.root.position.copy(spawnPos);
        this.scene.add(rig.root);
        this.enemies.push({
          id: `raid_boss_${bossId}_${Date.now()}`,
          def: bossDef,
          islandId: 'central',
          spawnPos,
          pos: spawnPos.clone(),
          vel: new THREE.Vector3(),
          velY: 0,
          airY: 0,
          yaw: 0,
          hp: bossDef.maxHp,
          alive: true,
          respawnTimer: 0,
          attackCooldown: 1.0,
          bossSkillCooldown: 4.0,
          frozenTimer: 0,
          slowTimer: 0,
          kneelTimer: 0,
          healLockTimer: 0,
          armorBreakTimer: 0,
          systemLockTimer: 0,
          isRaidMob: true,
          raidStage: 4,
          rig,
          walkPhase: 0,
        });
      }
    }

    this.raidState.totalEnemies = mobCount + (stage === 4 ? 1 : 0);
  }

  public startRaid(raidType: RaidType): void {
    this.removeRaidEnemies();
    this.destroyRaidArena();
    this.resetGomuActiveSkills();
    this.isInBoat = false;
    if (this.gomuGear < 5) this.isFlying = false;

    this.raidState = {
      active: true,
      raidType,
      currentStage: 0,
      unlockedStage: 0,
      remainingSec: RAID_DURATION_SEC,
      totalEnemies: 0,
      victory: false,
    };

    const arena = createRaidArenaGroup(this.maxAnisotropy);
    this.raidArena = arena;
    this.scene.add(arena.group);
    themeRaidArena(arena, raidType);
    arena.barriers.forEach((b) => (b.visible = true));
    arena.bridges.forEach((br) => (br.visible = false));
    arena.victoryPedestal.visible = false;

    const startX = RAID_ISLAND_X[0];
    const startZ = RAID_ISLAND_Z + 12;
    const startY = this.getGroundY(startX, startZ);
    this.playerPos.set(startX, Math.max(2.5, startY + 0.4), startZ);
    this.playerVel.set(0, 0, 0);
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;

    this.spawnRaidStageEnemies(0);
    soundFX.playDragonRoar();
    this.vfx.spawnRingWave(this.playerPos, 0xc084fc, 1.5, 11, 0.6);
    this.emitHudState();
    this.callbacks.onToast(
      `RAID 5 ĐẢO (${raidType.toUpperCase()}) BẮT ĐẦU! Tiêu diệt hết quái & Boss 15M HP ở Đảo 5 trong 13:00!`,
      'success',
    );
  }

  public exitRaid(): void {
    this.removeRaidEnemies();
    this.destroyRaidArena();
    this.raidState = {
      active: false,
      raidType: null,
      currentStage: 0,
      unlockedStage: 0,
      remainingSec: 0,
      totalEnemies: 0,
      victory: false,
    };
    this.teleportToScientist();
    this.emitHudState();
  }

  public handleInteract(): void {
    if (this.modalOpen) return;

    if (this.isInBoat) {
      this.isInBoat = false;
      this.boatSpeed = 0;
      const sideX = this.boatPos.x + Math.cos(this.boatYaw) * 4.5;
      const sideZ = this.boatPos.z - Math.sin(this.boatYaw) * 4.5;
      const gh = groundHeightAt(sideX, sideZ);
      this.playerPos.set(sideX, Math.max(1.8, gh + 0.5), sideZ);
      this.playerVel.set(0, 6, 0);
      this.callbacks.onToast('Đã rời thuyền!', 'info');
      return;
    }

    if (this.boatGroup) {
      const distBoat = Math.hypot(
        this.playerPos.x - this.boatPos.x,
        this.playerPos.z - this.boatPos.z,
      );
      if (distBoat < 11) {
        this.isInBoat = true;
        this.isFlying = false;
        this.playerVel.set(0, 0, 0);
        this.callbacks.onToast('Đang lái thuyền! Dùng WASD để vượt biển, E để xuống thuyền.', 'info');
        return;
      }
    }

    if (this.playerPos.y < 14 && Math.hypot(this.playerPos.x - TEMPLE_PORTAL_CENTRAL.x, this.playerPos.z - TEMPLE_PORTAL_CENTRAL.z) < 7.5) {
      this.teleportToTemple();
      return;
    }

    if (this.isInTempleArena() && Math.hypot(this.playerPos.x - TEMPLE_POS.x, this.playerPos.z - TEMPLE_POS.returnPortalZ) < 7.5) {
      this.returnFromTemple();
      return;
    }

    const npc = this.findNearbyNpc();
    if (npc) {
      this.callbacks.onInteractNpc(npc);
    }
  }

  private findNearbyNpc(): NpcDef | null {
    let best: NpcDef | null = null;
    let bestDist = 7.5;
    for (const item of this.npcMeshes) {
      const d = Math.hypot(this.playerPos.x - item.def.x, this.playerPos.z - item.def.z);
      if (d < bestDist && Math.abs(this.playerPos.y - item.group.position.y) < 12) {
        bestDist = d;
        best = item.def;
      }
    }
    return best;
  }

  private getDamageDealMult(): number {
    const factionMult = this.saveData.faction === 'pirates' ? 1.15 : 1.0;
    const ghoulMult = this.saveData.race === 'ghoul' && this.raceActiveRemaining > 0 ? 1.25 : 1.0;
    const v4Mult = this.v4ActiveRemaining > 0 ? 1.5 : 1.0;
    const sharkTrueMult =
      this.v4ActiveRemaining > 0 && this.saveData.race === 'shark' ? 1.25 : 1.0;
    const beastMult =
      this.activeBeastForm === 'dragon'
        ? 1.45
        : this.activeBeastForm === 'kitsune'
          ? 1.4
          : this.activeBeastForm === 'leopard'
            ? 1.35
            : this.activeBeastForm === 'buddha'
              ? 1.25
              : 1.0;
    const saitamaSeriousMult =
      this.saveData.equippedFruit === 'saitama' && this.saitamaSeriousMode ? 4.5 : 1.0;
    return factionMult * ghoulMult * v4Mult * sharkTrueMult * beastMult * saitamaSeriousMult;
  }

  private getGomuGearDmgMult(): number {
    switch (this.gomuGear) {
      case 2:
        return 1.35;
      case 3:
        return 1.65;
      case 4:
        return 2.1;
      case 5:
        return 3.0; // +200% damage in Gear 5 Sun God Nika!
      case 6:
        return 6.0; // +500% damage in Secret Form Gear 6!
      case 404:
        return 11.0; // +1000% damage in Gear 404 Error System Hacker!
      default:
        return 1.0;
    }
  }

  private getCooldownMult(): number {
    if (this.isAdminNoCooldown()) return 0;
    let mult = 1.0;
    if (this.v4ActiveRemaining > 0 && this.saveData.race === 'ghoul') {
      mult *= 0.4; // Ghoul V4: -60% skill cooldowns!
    } else if (this.saveData.race === 'ghoul' && this.raceActiveRemaining > 0) {
      mult *= 0.6;
    }
    if (this.gomuGear === 2) mult *= 0.8;
    if (this.gomuGear === 5) mult *= 0.85;
    if (this.gomuGear === 6) mult *= 0.72;
    if (this.gomuGear === 404) mult *= 0.55;
    if (this.activeBeastForm === 'leopard') mult *= 0.75;
    else if (this.activeBeastForm === 'dragon' || this.activeBeastForm === 'kitsune') mult *= 0.85;
    return mult;
  }

  public triggerPrimaryAttack(): void {
    if (this.modalOpen || this.isInBoat || this.cutsceneState.active || this.m1Cooldown > 0) return;

    const masteryKey = this.getActiveMasteryKey();
    const masteryLv = this.saveData.mastery[masteryKey]?.level ?? 1;
    const hakiMult = this.busoActive ? 1.35 : 1.0;
    const dealMult = this.getDamageDealMult();

    this.playerYaw = this.camYaw + Math.PI;
    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    this.botSystem?.notifyPlayerAttack(this.playerPos, forward);

    // Slot 2: GUN M1
    if (this.hotbarSlot === 2) {
      const gunId = this.saveData.equippedGun;
      if (!gunId) {
        this.callbacks.onToast('Bạn chưa sở hữu Súng nào! Hãy kiếm Beli mua súng tại Thợ Súng (Đảo Trung Tâm).', 'warn');
        return;
      }
      const gun = GUNS[gunId];
      this.m1Cooldown = gun.fireRate;
      this.attackSwingTimer = 0.2;
      const dmg =
        (gun.baseDamage + this.saveData.stats.gun * 2.85 + masteryLv * 0.85) *
        hakiMult *
        dealMult;
      soundFX.playElemental(gun.id === 'soul_guitar' ? 'rumble' : gun.id === 'bizarre_rifle' ? 'flame' : 'light');

      const muzzle = this.playerPos
        .clone()
        .add(new THREE.Vector3(0, 1.7, 0))
        .addScaledVector(forward, 1.8);
      const aimDir = this.getAimDirection(forward, muzzle, 180);

      this.vfx.spawnProjectile({
        origin: muzzle,
        velocity: aimDir.clone().multiplyScalar(gun.projectileSpeed),
        color: gun.colorHex,
        size: gun.id === 'soul_guitar' ? 0.95 : 0.68,
        damage: dmg,
        skillName: `${gun.name} M1`,
        life: 1.5,
        radius: 2.6,
        explodeRadius: gun.id === 'soul_guitar' ? 4.8 : undefined,
        knockback: gun.id === 'kabucha' ? 14 : 6,
        shape: 'sphere',
      });
      return;
    }

    // Slot 3: MELEE V2 M1 (6 Legendary Fighting Styles)
    if (this.hotbarSlot === 3) {
      const meleeId = this.saveData.equippedMelee;
      if (!meleeId) {
        this.callbacks.onToast('Bạn chưa sở hữu Võ V2 nào! Hãy tìm Võ Sư ở các hòn đảo.', 'warn');
        return;
      }
      const melee = MELEES[meleeId];
      this.comboStep = this.m1ComboResetTimer > 0 ? (this.comboStep + 1) % 4 : 0;
      this.m1ComboResetTimer = 1.5;
      const isFinisher = this.comboStep === 3;
      this.m1Cooldown = melee.attackRate;
      this.attackSwingTimer = Math.min(0.24, melee.attackRate);

      const dmg =
        (melee.baseDamage + this.saveData.stats.melee * 3.15 + masteryLv * 0.95) *
        (isFinisher ? 1.45 : 1.0) *
        hakiMult *
        dealMult;
      const hitPos = this.playerPos
        .clone()
        .add(new THREE.Vector3(0, 1.5, 0))
        .addScaledVector(forward, 5.4);

      soundFX.playElemental(
        meleeId === 'electric_claw'
          ? 'rumble'
          : meleeId === 'sharkman_karate'
            ? 'ice'
            : meleeId === 'godhuman'
              ? 'light'
              : 'flame',
      );

      if (meleeId === 'godhuman') {
        this.nikaVfx.spawnAirRing(hitPos, forward, 0xe0f2fe, 0.7, 2.8, 0.22, 18, true);
        this.vfx.spawnRingWave(hitPos, 0x38bdf8, 0.9, isFinisher ? 8.2 : 5.5, 0.3);
      } else if (meleeId === 'sanguine_art') {
        this.vfx.spawnDragonClawSlash(hitPos, this.playerYaw, this.comboStep % 2 === 0, 1.15);
        this.vfx.spawnRingWave(hitPos, 0xdc2626, 0.9, isFinisher ? 8.0 : 5.2, 0.3);
      } else if (meleeId === 'dragon_talon') {
        this.vfx.spawnDragonClawSlash(hitPos, this.playerYaw, this.comboStep % 2 === 0, 1.2);
        this.vfx.spawnRingWave(hitPos, 0x22d3ee, 0.8, 5.4, 0.28);
      } else if (meleeId === 'electric_claw') {
        this.nikaVfx.spawnLightningBolt(
          this.playerPos.clone().add(new THREE.Vector3(0, 1.7, 0)),
          hitPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 0.4, (Math.random() - 0.5) * 2.5)),
          'black_purple',
          1.35,
          0.22,
        );
        this.vfx.spawnRingWave(hitPos, 0xc084fc, 0.8, isFinisher ? 7.5 : 5.0, 0.26);
      } else if (meleeId === 'death_step') {
        this.vfx.spawnRingWave(hitPos, 0xf43f5e, 1.0, isFinisher ? 8.0 : 5.5, 0.3);
        this.vfx.spawnFireParticles(hitPos, 14, {
          colors: [0xe11d48, 0xfb7185, 0xf97316],
          speedMin: 4,
          speedMax: 10,
          sizeMin: 0.35,
          sizeMax: 0.55,
          lifeMin: 0.24,
          lifeMax: 0.4,
        });
      } else {
        this.vfx.spawnCyanWaterRipple(hitPos, isFinisher ? 1.5 : 1.1);
        this.vfx.spawnRingWave(hitPos, 0x06b6d4, 0.9, isFinisher ? 8.2 : 5.5, 0.3);
      }

      this.applyMeleeAreaDamage(
        hitPos,
        isFinisher ? 7.2 : 5.8,
        dmg,
        `${melee.name} M1`,
        isFinisher ? 16 : 6,
        masteryKey,
        0,
        isFinisher ? 6 : 0,
        true,
      );
      return;
    }

    // Slot 4: LEGENDARY SWORD M1
    if (this.hotbarSlot === 4) {
      const swordId = this.saveData.equippedSword;
      if (!swordId) {
        this.callbacks.onToast('Bạn chưa sở hữu Kiếm Huyền Thoại nào! Hãy tìm Kiếm Sư hoặc săn Kraken.', 'warn');
        return;
      }
      const sword = SWORDS[swordId];
      this.comboStep = this.m1ComboResetTimer > 0 ? (this.comboStep + 1) % 4 : 0;
      this.m1ComboResetTimer = 1.5;
      const isFinisher = this.comboStep === 3;
      this.m1Cooldown = sword.attackRate;
      this.attackSwingTimer = Math.min(0.26, sword.attackRate);

      const dmg =
        (sword.baseDamage + this.saveData.stats.sword * 3.3 + masteryLv * 1.0) *
        (isFinisher ? 1.5 : 1.0) *
        hakiMult *
        dealMult;
      const hitPos = this.playerPos
        .clone()
        .add(new THREE.Vector3(0, 1.5, 0))
        .addScaledVector(forward, 6.0);
      soundFX.playElemental(swordId === 'kraken_trident' ? 'ice' : 'light');

      const tilt = this.comboStep % 2 === 0 ? 0.38 : -0.38;
      if (swordId === 'cdk') {
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0xef4444, 1.45, tilt);
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0xa855f7, 1.4, -tilt);
      } else if (swordId === 'ttk') {
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0x34d399, 1.5, tilt);
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0xa855f7, 1.35, -tilt);
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0x10b981, 1.25, 0);
      } else if (swordId === 'hallow_scythe') {
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0x9333ea, 1.75, tilt);
        this.vfx.spawnRingWave(hitPos, 0xc084fc, 1.0, 6.8, 0.3);
      } else {
        this.vfx.spawnSlashArc(hitPos, this.playerYaw, 0x22d3ee, 1.55, tilt);
        this.nikaVfx.spawnLightningBolt(
          this.playerPos.clone().add(new THREE.Vector3(0, 1.7, 0)),
          hitPos,
          'black_purple',
          1.4,
          0.24,
        );
      }

      this.applyMeleeAreaDamage(
        hitPos,
        isFinisher ? 8.2 : 6.8,
        dmg,
        `${sword.name} M1`,
        isFinisher ? 18 : 7,
        masteryKey,
        0,
        isFinisher ? 7 : 0,
        true,
      );
      return;
    }

    const equippedFruit = this.saveData.equippedFruit;
    if (!equippedFruit) {
      // Slot 1 (Zero-to-Hero): Basic Combat (Đấm Tay Cơ Bản)
      this.comboStep = this.m1ComboResetTimer > 0 ? (this.comboStep + 1) % 4 : 0;
      this.m1ComboResetTimer = 1.45;
      const isFinisher = this.comboStep === 3;
      const isKick = this.comboStep === 2;
      this.m1Cooldown = isFinisher ? 0.38 : 0.26;
      this.attackSwingTimer = isFinisher ? 0.28 : 0.2;
      const dmg =
        (16 + this.saveData.stats.melee * 2.4 + this.saveData.level * 1.15 + masteryLv * 0.8) *
        (isFinisher ? 1.45 : isKick ? 1.2 : 1.0) *
        hakiMult *
        dealMult;
      const aimDir = this.getAimDirection(forward);
      const hitCenter = this.playerPos
        .clone()
        .add(new THREE.Vector3(0, 1.4, 0))
        .addScaledVector(aimDir, 3.1);
      soundFX.playRubberSnap(isFinisher ? 0.92 : 1.18);
      this.vfx.spawnRingWave(hitCenter, this.busoActive ? 0x9333ea : 0xf8fafc, 0.45, isFinisher ? 5.6 : 3.8, 0.24);
      this.vfx.spawnDustParticles(hitCenter, isFinisher ? 6 : 3, [0xf8fafc, 0xe2e8f0], 4.2);
      this.applyMeleeAreaDamage(
        hitCenter,
        isFinisher ? 5.8 : 4.3,
        dmg,
        'Đấm Tay Cơ Bản',
        isFinisher ? 13 : 5,
        'basic_combat',
        0,
        isFinisher ? 5 : 0,
        true,
      );
      return;
    }
    if (equippedFruit !== 'gomu') {
      this.executeOtherFruitM1(equippedFruit, masteryLv, hakiMult, dealMult, forward);
      return;
    }

    // Slot 1: GOMU GOMU NO MI / NIKA M1 (Gear 1 - Gear 5, Gear 6, Gear 404)
    this.comboStep = this.m1ComboResetTimer > 0 ? (this.comboStep + 1) % 4 : 0;
    this.m1ComboResetTimer = 1.65;
    const step = this.comboStep;
    const isFinisher = step === 3;
    const isWhip = step === 2;

    const speedDiv =
      this.gomuGear === 404
        ? 1.85
        : this.gomuGear === 2
          ? 1.7
          : this.gomuGear === 6
            ? 1.6
            : this.gomuGear === 5
              ? 1.35
              : 1.0;
    this.m1Cooldown = (isFinisher ? 0.42 : 0.28) / speedDiv;
    const swingDur = (isFinisher ? 0.34 : 0.25) / speedDiv;
    this.attackSwingTimer = swingDur;

    const gearDmgMult = this.getGomuGearDmgMult();
    const dmg =
      (22 + this.saveData.stats.fruit * 3.0 + masteryLv * 0.95) *
      (isFinisher ? 1.55 : isWhip ? 1.25 : 1.0) *
      gearDmgMult *
      hakiMult *
      dealMult;

    const aimDir = this.getAimDirection(forward);
    const maxLen =
      this.gomuGear === 404
        ? 15.5
        : this.gomuGear === 6
          ? 13.5
          : this.gomuGear === 5
            ? 11.5
            : this.gomuGear === 4
              ? 10.5
              : this.gomuGear === 3
                ? 9.5
                : this.gomuGear === 2
                  ? 8.5
                  : 7.2;

    this.stretchState = {
      active: true,
      limb: isFinisher ? 'bothArms' : isWhip ? 'leg' : step === 0 ? 'rightArm' : 'leftArm',
      timer: 0,
      duration: swingDur,
      maxLen,
      originOffset: new THREE.Vector3(isWhip ? 0.22 : step === 0 ? 0.65 : -0.65, isWhip ? 1.08 : 1.75, 0),
      dir: aimDir.clone(),
      isGiant: this.gomuGear === 3 || this.gomuGear >= 5,
      isG5: this.gomuGear >= 5,
      isG4Kong: this.gomuGear === 4,
      airRingAccum: 0,
      kongCompressed: false,
    };

    soundFX.playRubberSnap(this.gomuGear === 2 ? 1.35 : this.gomuGear === 3 ? 0.72 : this.gomuGear === 6 ? 1.15 : 1.0);
    const muzzleOrigin = this.playerPos
      .clone()
      .add(new THREE.Vector3(0, isWhip ? 1.15 : 1.72, 0))
      .addScaledVector(aimDir, 1.1);

    if (this.gomuGear === 1) {
      this.nikaVfx.spawnAirRing(muzzleOrigin, aimDir, 0xffffff, 0.48, 1.85, 0.25, 13, true);
    } else if (this.gomuGear === 2) {
      this.nikaVfx.spawnAfterimage(this.playerPos, this.playerYaw, 0xfb7185, 1.0);
      this.nikaVfx.spawnAirRing(muzzleOrigin, aimDir, 0xffffff, 0.52, 2.25, 0.24, 24, true);
      this.nikaVfx.spawnAirRing(
        muzzleOrigin.clone().addScaledVector(aimDir, 1.4),
        aimDir,
        0xff2a55,
        0.42,
        2.6,
        0.26,
        26,
        true,
      );
      this.nikaVfx.spawnSmokePuff(
        this.playerPos.clone().add(new THREE.Vector3(0, 1.4, 0)),
        new THREE.Vector3(0, 4.5, 0),
        0xffffff,
        0.55,
        1.5,
        0.4,
      );
    } else if (this.gomuGear === 4) {
      // Gear 4 Kong Gun: forearm compression ring + crimson pressure blast
      this.nikaVfx.spawnAirRing(muzzleOrigin, aimDir, 0xff1e38, 1.8, 0.35, 0.16, 2, true);
      this.nikaVfx.spawnPressureCone(muzzleOrigin, aimDir, 0xdc2626, 0x16040b, 1.15, 0.34, 28);
    } else if (this.gomuGear === 6) {
      this.nikaVfx.spawnAirRing(muzzleOrigin, aimDir, 0xd6bcfa, 0.85, 3.2, 0.24, 22, true);
      this.nikaVfx.spawnPressureCone(muzzleOrigin, aimDir, 0x805ad5, 0xf8faff, 1.25, 0.3, 24);
    } else if (this.gomuGear === 404) {
      this.gear404Vfx.spawnGlitchPanel(muzzleOrigin, aimDir.clone().multiplyScalar(12), 1.35, 0.6, true);
      this.nikaVfx.spawnAirRing(muzzleOrigin, aimDir, 0x00f0ff, 0.9, 3.6, 0.22, 26, true);
      this.nikaVfx.spawnPressureCone(muzzleOrigin, aimDir, 0xff003c, 0x00f0ff, 1.45, 0.32, 28);
    }

    const hitCenter = this.playerPos
      .clone()
      .add(new THREE.Vector3(0, 1.5, 0))
      .addScaledVector(aimDir, maxLen * 0.62);

    const ringColor =
      this.gomuGear === 404
        ? 0x00f0ff
        : this.gomuGear === 6
          ? 0xd6bcfa
          : this.gomuGear === 5
            ? 0xffffff
            : this.gomuGear === 4
              ? 0xff1e38
              : this.gomuGear === 3
                ? 0xc026d3
                : this.gomuGear === 2
                  ? 0xfb7185
                  : 0xffffff;

    this.vfx.spawnRingWave(hitCenter, ringColor, 0.7, (isFinisher ? 7.8 : 5.2) * (this.gomuGear >= 3 ? 1.38 : 1), 0.32);

    if (this.gomuGear === 3 || this.gomuGear === 4 || this.gomuGear === 5 || this.gomuGear === 6 || this.gomuGear === 404) {
      const boltStart = this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0));
      const boltCount = this.gomuGear === 404 ? 3 : this.gomuGear === 4 || this.gomuGear === 6 ? 2 : 1;
      for (let b = 0; b < boltCount; b++) {
        const boltEnd = hitCenter.clone().add(
          new THREE.Vector3((Math.random() - 0.5) * 3.2, 0.3 + Math.random() * 1.1, (Math.random() - 0.5) * 3.2),
        );
        this.nikaVfx.spawnLightningBolt(
          boltStart,
          boltEnd,
          this.gomuGear === 404
            ? 'error_cyan_red'
            : this.gomuGear === 4
              ? 'red_black'
              : this.gomuGear === 6 && b === 1
                ? 'red_black'
                : 'black_purple',
          this.gomuGear === 404 ? 1.85 : this.gomuGear === 6 ? 1.6 : this.gomuGear === 5 ? 1.35 : this.gomuGear === 4 ? 1.12 : 0.95,
          0.24,
        );
      }
    }
    if (this.gomuGear === 404) {
      this.gear404Vfx.spawnGlitchPanel(hitCenter, new THREE.Vector3(0, 4, 0), 1.2, 0.6, Math.random() < 0.4);
    } else if (this.gomuGear >= 5) {
      this.nikaVfx.spawnToonStars(hitCenter, isFinisher ? 8 : 4, this.gomuGear === 6 ? 0xf6ad55 : 0xfef08a);
      if (isFinisher) {
        this.cameraShake = Math.max(this.cameraShake, this.gomuGear === 6 ? 0.45 : 0.34);
      }
    } else if (isFinisher && this.gomuGear >= 3) {
      this.cameraShake = Math.max(this.cameraShake, 0.28);
    }

    const hitRadius =
      (isFinisher ? 6.4 : 4.8) *
      (this.gomuGear === 404
        ? 1.85
        : this.gomuGear === 6
          ? 1.65
          : this.gomuGear === 5
            ? 1.45
            : this.gomuGear >= 3
              ? 1.25
              : 1.0);
    const kb = isFinisher ? 18 : this.gomuGear >= 3 ? 11 : 6;
    const ku = isFinisher ? 7 : 0;

    const hitAny = this.applyMeleeAreaDamage(
      hitCenter,
      hitRadius,
      dmg,
      this.gomuGear === 404
        ? '404 Void Crash'
        : this.gomuGear === 6
          ? 'Dawn Emperor Whip'
          : this.gomuGear === 5
            ? 'Dawn Whip'
            : this.gomuGear === 4
              ? 'Kong Gun'
              : this.gomuGear === 3
                ? 'Elephant Gun'
                : 'Gomu Pistol',
      kb,
      masteryKey,
      0,
      ku,
      true,
    );
    if (hitAny && (this.gomuGear === 6 || this.gomuGear === 404) && isFinisher) {
      this.triggerImpactFrame(0.06, 0.08);
      this.nikaVfx.spawnNoTouchBarrier(hitCenter, aimDir, this.gomuGear === 404 ? 0x00f0ff : 0xff003c, 6.8);
      this.nikaVfx.spawnSkyRendingLightning(
        hitCenter,
        6,
        this.gomuGear === 404 ? 'error_cyan_red' : 'red_black',
        95,
      );
    } else if (hitAny && (this.gomuGear === 4 || this.gomuGear === 5) && isFinisher) {
      this.nikaVfx.spawnNoTouchBarrier(hitCenter, aimDir, 0xff003c, 5.8);
      this.nikaVfx.spawnSkyRendingLightning(hitCenter, 4, 'red_black', 80);
    }
    if (hitAny && this.gomuGear < 5) {
      this.gomuFury = Math.min(this.maxGomuFury, this.gomuFury + (isFinisher ? 12 : 7));
    }
  }

  private getCrosshairTargetPoint(maxDist = 180): THREE.Vector3 {
    const ndc = this.shiftLock ? _ndcCenter : this.pointerNdc;
    this.raycaster.setFromCamera(ndc, this.camera);
    const rayOrigin = this.raycaster.ray.origin;
    const rayDir = this.raycaster.ray.direction;

    let bestT = maxDist;

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines') continue;
      const eCenter = _v1.set(enemy.pos.x, enemy.pos.y + 1.5 * enemy.def.scale, enemy.pos.z);
      const toE = eCenter.sub(rayOrigin);
      const t = toE.dot(rayDir);
      if (t > 4 && t < bestT) {
        const perpSq = toE.lengthSq() - t * t;
        const hitR = 1.65 * enemy.def.scale + 0.65;
        if (perpSq <= hitR * hitR) {
          bestT = t;
        }
      }
    }

    for (const sb of this.seaBeasts) {
      if (!sb.alive) continue;
      const eCenter = _v1.set(sb.pos.x, sb.pos.y + 16, sb.pos.z);
      const toE = eCenter.sub(rayOrigin);
      const t = toE.dot(rayDir);
      if (t > 4 && t < bestT) {
        const perpSq = toE.lengthSq() - t * t;
        if (perpSq <= 12 * 12) bestT = t;
      }
    }

    if (this.titanBoss.alive && this.isInTempleArena()) {
      const tCenter = _v1.set(this.titanBoss.pos.x, this.titanBoss.pos.y + 95, this.titanBoss.pos.z);
      const toT = tCenter.sub(rayOrigin);
      const t = toT.dot(rayDir);
      if (t > 4 && t < bestT) {
        const perpSq = toT.lengthSq() - t * t;
        if (perpSq <= 34 * 34) bestT = t;
      }
    }

    if (this.krakenBoss.alive) {
      const kCenter = _v1.set(this.krakenBoss.pos.x, this.krakenBoss.pos.y + 115, this.krakenBoss.pos.z);
      const toK = kCenter.sub(rayOrigin);
      const t = toK.dot(rayDir);
      if (t > 4 && t < bestT) {
        const perpSq = toK.lengthSq() - t * t;
        if (perpSq <= 40 * 40) bestT = t;
      }
    }

    const probe = _v2;
    for (let t = 6; t < bestT; t += 1.8) {
      probe.copy(rayOrigin).addScaledVector(rayDir, t);
      const gy = Math.max(0, this.getGroundY(probe.x, probe.z));
      if (probe.y <= gy || this.isObstacleHit(probe)) {
        bestT = t;
        break;
      }
    }

    return rayOrigin.clone().addScaledVector(rayDir, bestT);
  }

  private getAimDirection(horizFallback: THREE.Vector3, muzzle?: THREE.Vector3, maxDist = 180): THREE.Vector3 {
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    if (!this.shiftLock) {
      if (muzzle) {
        const targetPoint = this.getCrosshairTargetPoint(maxDist);
        const toTarget = targetPoint.sub(muzzle);
        if (toTarget.lengthSq() > 0.01) return toTarget.normalize();
      }
      return horizFallback.clone().normalize();
    }
    if (!muzzle) {
      return camDir.lengthSq() > 0.01 ? camDir.normalize() : horizFallback.clone().normalize();
    }
    const targetPoint = this.getCrosshairTargetPoint(maxDist);
    const toTarget = targetPoint.sub(muzzle);
    return toTarget.lengthSq() > 0.01 ? toTarget.normalize() : camDir.normalize();
  }

  public triggerSkill(key: SkillKey): void {
    if (this.modalOpen || this.isInBoat || this.cutsceneState.active) return;
    if (this.skillCooldowns[key] > 0 && !this.isAdminNoCooldown()) return;

    const masteryKey = this.getActiveMasteryKey();
    const masteryLv = this.saveData.mastery[masteryKey]?.level ?? 1;

    let skillDef = null;
    const equippedFruit = this.saveData.equippedFruit;
    if (this.hotbarSlot === 2) {
      if (!this.saveData.equippedGun) return;
      const gun = GUNS[this.saveData.equippedGun];
      skillDef = gun.skills.find((s) => s.key === key) ?? null;
    } else if (this.hotbarSlot === 3) {
      if (!this.saveData.equippedMelee) return;
      skillDef = MELEES[this.saveData.equippedMelee].skills.find((s) => s.key === key) ?? null;
    } else if (this.hotbarSlot === 4) {
      if (!this.saveData.equippedSword) return;
      skillDef = SWORDS[this.saveData.equippedSword].skills.find((s) => s.key === key) ?? null;
    } else if (this.hotbarSlot === 1) {
      if (!equippedFruit) {
        this.callbacks.onToast('Đấm Tay Cơ Bản không có chiêu thức! Hãy kiếm Beli quay Trái Ác Quỷ tại Đảo Trung Tâm.', 'info');
        return;
      }
      if (equippedFruit === 'gomu') {
        const gomuSkills = getGomuSkillsForGear(this.gomuGear);
        skillDef = gomuSkills.find((s) => s.key === key) ?? null;
      } else {
        skillDef = FRUITS[equippedFruit].skills.find((s) => s.key === key) ?? null;
      }
    }

    if (!skillDef) return;
    if (masteryLv < skillDef.requiredMastery) {
      this.callbacks.onToast(
        `Cần Mastery Lv.${skillDef.requiredMastery} để mở khóa ${skillDef.name}! (Hiện tại: Lv.${masteryLv})`,
        'warn',
      );
      return;
    }
    if (!this.isAdminGodMode() && this.energy < skillDef.energyCost) {
      this.callbacks.onToast('Không đủ Energy!', 'warn');
      return;
    }

    if (this.isAdminGodMode()) {
      this.energy = this.maxEnergy;
    } else {
      this.energy -= skillDef.energyCost;
    }
    const cd = this.isAdminNoCooldown() ? 0 : skillDef.cooldown * this.getCooldownMult();
    this.skillCooldowns[key] = cd;
    this.skillMaxCooldowns[key] = Math.max(1, cd);

    this.playerYaw = this.camYaw + Math.PI;
    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    this.botSystem?.notifyPlayerAttack(this.playerPos, forward);
    const dealMult = this.getDamageDealMult();

    // Slot 2: GUN SKILLS
    if (this.hotbarSlot === 2) {
      if (!this.saveData.equippedGun) return;
      const gun = GUNS[this.saveData.equippedGun];
      const base =
        (gun.baseDamage + this.saveData.stats.gun * 3.1 + masteryLv * 1.0) *
        skillDef.damageMultiplier *
        dealMult;
      const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.75, 0)).addScaledVector(forward, 1.7);
      const aimDir = this.getAimDirection(forward, origin, 170);
      soundFX.playElemental(gun.id === 'soul_guitar' ? 'rumble' : gun.id === 'bizarre_rifle' ? 'flame' : 'light');

      if (gun.id === 'acidum_rifle') {
        if (key === 'Z') {
          this.vfx.spawnProjectile({
            origin,
            velocity: aimDir.clone().multiplyScalar(82),
            color: 0x22c55e,
            size: 1.35,
            damage: base,
            skillName: skillDef.name,
            life: 1.4,
            radius: 3.4,
            explodeRadius: 7.5,
            onDetonate: (hitPos) => {
              this.groundZones.push({
                kind: 'acid_pool',
                pos: hitPos.clone(),
                radius: 7.5,
                life: 3.5,
                tickAccum: 0,
                damagePerTick: base * 0.2,
                masteryKey: 'acidum_rifle',
              });
            },
          });
        } else {
          for (const ang of [-0.18, 0, 0.18]) {
            const d = aimDir.clone().applyAxisAngle(_worldUp, ang);
            this.vfx.spawnProjectile({
              origin,
              velocity: d.multiplyScalar(86),
              color: 0x4ade80,
              size: 1.1,
              damage: base * 0.48,
              skillName: skillDef.name,
              life: 1.3,
              radius: 3.2,
              explodeRadius: 6.5,
              onDetonate: (hitPos) => {
                this.groundZones.push({
                  kind: 'acid_pool',
                  pos: hitPos.clone(),
                  radius: 6.5,
                  life: 3.5,
                  tickAccum: 0,
                  damagePerTick: base * 0.18,
                  masteryKey: 'acidum_rifle',
                });
              },
            });
          }
        }
      } else if (gun.id === 'kabucha') {
        if (key === 'Z') {
          this.vfx.spawnProjectile({
            origin,
            velocity: aimDir.clone().multiplyScalar(92),
            color: 0x38bdf8,
            size: 1.65,
            damage: base,
            skillName: skillDef.name,
            life: 1.4,
            radius: 4.2,
            explodeRadius: 8.5,
            knockback: 20,
            shape: 'bird',
          });
        } else {
          const center = this.getCrosshairTargetPoint(95);
          this.vfx.spawnRingWave(center, 0x38bdf8, 2.0, 13.0, 0.6);
          this.vfx.spawnSphereBurst(center, 0x7dd3fc, 1.5, 9.5, 0.5);
          this.applyMeleeAreaDamage(center, 12.0, base, skillDef.name, 22, 'kabucha', 0, 14);
        }
      } else if (gun.id === 'soul_guitar') {
        if (key === 'Z') {
          this.vfx.spawnProjectile({
            origin,
            velocity: aimDir.clone().multiplyScalar(88),
            color: 0xa855f7,
            size: 1.9,
            damage: base,
            skillName: skillDef.name,
            life: 1.4,
            radius: 4.5,
            explodeRadius: 10.5,
            knockback: 16,
          });
        } else {
          for (let i = -2; i <= 2; i++) {
            const d = aimDir.clone().applyAxisAngle(_worldUp, i * 0.16);
            this.vfx.spawnProjectile({
              origin,
              velocity: d.multiplyScalar(78),
              color: 0xc084fc,
              size: 1.35,
              damage: base * 0.42,
              skillName: skillDef.name,
              life: 1.5,
              radius: 3.5,
              explodeRadius: 7.5,
              homingSpeed: 76,
              homingTurnRate: 5.5,
              homingTargetFn: (p) => this.findEnemyNearCrosshair(p, 85),
            });
          }
        }
      } else {
        if (key === 'Z') {
          for (let i = -1; i <= 1; i++) {
            const d = aimDir.clone().applyAxisAngle(_worldUp, i * 0.14);
            this.vfx.spawnProjectile({
              origin,
              velocity: d.multiplyScalar(82),
              color: 0xf97316,
              size: 1.25,
              damage: base * 0.48,
              skillName: skillDef.name,
              life: 1.5,
              radius: 3.4,
              explodeRadius: 7.0,
              homingSpeed: 80,
              homingTurnRate: 6.0,
              homingTargetFn: (p) => this.findEnemyNearCrosshair(p, 90),
            });
          }
        } else {
          this.vfx.spawnProjectile({
            origin,
            velocity: aimDir.clone().multiplyScalar(92),
            color: 0xf97316,
            size: 2.2,
            damage: base,
            skillName: skillDef.name,
            life: 1.4,
            radius: 4.5,
            explodeRadius: 11.5,
            knockback: 18,
            shakeStrength: 0.35,
          });
        }
      }
      return;
    }

    // Slot 3: MELEE V2 SKILLS ([Z][X][C])
    if (this.hotbarSlot === 3 && this.saveData.equippedMelee) {
      const meleeId = this.saveData.equippedMelee;
      const melee = MELEES[meleeId];
      const hakiMult = this.busoActive ? 1.35 : 1.0;
      const base =
        (melee.baseDamage + this.saveData.stats.melee * 3.25 + masteryLv * 1.05) *
        skillDef.damageMultiplier *
        hakiMult *
        dealMult;
      const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.6, 0));
      const aimDir = this.getAimDirection(forward, origin, 95);
      const targetCenter = origin.clone().addScaledVector(forward, 9.0);
      this.attackSwingTimer = 0.3;

      if (meleeId === 'godhuman') {
        soundFX.playRubberSnap(1.1);
        if (key === 'Z') {
          this.playerPos.addScaledVector(forward, 9.5);
          this.playerVel.y = Math.max(this.playerVel.y, 18);
          this.nikaVfx.spawnAirRing(this.playerPos, aimDir, 0xe0f2fe, 1.2, 4.5, 0.3, 24, true);
          this.nikaVfx.spawnPressureCone(this.playerPos, aimDir, 0x38bdf8, 0xffffff, 1.6, 0.4, 24);
          this.applyMeleeAreaDamage(this.playerPos.clone().addScaledVector(forward, 4), 10.5, base, skillDef.name, 16, meleeId, 0, 24);
        } else if (key === 'X') {
          this.vfx.spawnRingWave(this.playerPos, 0xffffff, 2.0, 22.0, 0.55);
          this.vfx.spawnRingWave(this.playerPos, 0x38bdf8, 1.6, 18.0, 0.45);
          this.nikaVfx.spawnSeismicCrater(this.playerPos, 16, 2.2, 12, 'nika');
          this.cameraShake = Math.max(this.cameraShake, 0.55);
          this.applyMeleeAreaDamage(this.playerPos, 18.5, base, skillDef.name, 26, meleeId, 0, 16);
        } else {
          const hitPt = this.findEnemyNearCrosshair(origin, 42) ?? origin.clone().addScaledVector(forward, 16);
          this.playerPos.copy(hitPt).addScaledVector(forward, -3.2);
          this.vfx.spawnSphereBurst(hitPt, 0xe0f2fe, 2.5, 16.0, 0.5);
          this.vfx.spawnRingWave(hitPt, 0x38bdf8, 2.0, 18.5, 0.5);
          this.nikaVfx.spawnSkyRendingLightning(hitPt, 4, 'black_purple', 70);
          this.cameraShake = Math.max(this.cameraShake, 0.65);
          this.applyMeleeAreaDamage(hitPt, 15.5, base, skillDef.name, 30, meleeId, 0, 18);
        }
      } else if (meleeId === 'sanguine_art') {
        soundFX.playElemental('flame');
        if (key === 'Z') {
          // Bloodbane Drain: bind 1.5s & heal 25% of damage dealt!
          this.vfx.spawnRingWave(targetCenter, 0xdc2626, 1.5, 12.5, 0.45);
          this.vfx.spawnPillar(targetCenter, 0x991b1b, 2.8, 16, 0.6);
          this.pendingLifestealRatio = 0.25;
          this.pendingKneelSec = 1.5;
          try {
            const hit = this.applyMeleeAreaDamage(targetCenter, 12.5, base, skillDef.name, 4, meleeId, 0, 0);
            if (hit) {
              this.emitFloatingText(this.playerPos.clone().add(new THREE.Vector3(0, 3.8, 0)), '+25% HÚT MÁU', '#f43f5e', true);
            }
          } finally {
            this.pendingLifestealRatio = 0;
            this.pendingKneelSec = 0;
          }
        } else if (key === 'X') {
          for (const ang of [-0.24, 0, 0.24]) {
            const d = aimDir.clone().applyAxisAngle(_worldUp, ang);
            this.vfx.spawnProjectile({
              origin: origin.clone().addScaledVector(forward, 1.5),
              velocity: d.multiplyScalar(78),
              color: 0xef4444,
              size: 1.85,
              damage: base * 0.46,
              skillName: skillDef.name,
              life: 1.2,
              radius: 4.5,
              piercing: true,
              knockback: 14,
              shape: 'crescent',
            });
          }
        } else {
          const orbCenter = origin.clone().addScaledVector(forward, 12);
          this.pullEnemiesToward(orbCenter, 24, 0.72);
          this.vfx.spawnKitsuneConvergeOrb(orbCenter, 1.65);
          this.vfx.spawnSphereBurst(orbCenter, 0x991b1b, 2.8, 20.0, 0.65);
          this.vfx.spawnRingWave(orbCenter, 0xef4444, 2.0, 22.0, 0.6);
          this.cameraShake = Math.max(this.cameraShake, 0.55);
          this.applyMeleeAreaDamage(orbCenter, 20.0, base, skillDef.name, 26, meleeId, 0, 14);
        }
      } else if (meleeId === 'dragon_talon') {
        soundFX.playDragonRoar();
        if (key === 'Z') {
          this.playerPos.addScaledVector(forward, 11);
          this.vfx.spawnDragonWideArcSlash(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), this.playerYaw, 1.6);
          this.vfx.spawnRingWave(this.playerPos, 0x22d3ee, 1.2, 11.5, 0.42);
          this.applyMeleeAreaDamage(this.playerPos.clone().addScaledVector(forward, 3.5), 11.5, base, skillDef.name, 18, meleeId, 0, 8);
        } else if (key === 'X') {
          this.vfx.spawnProjectile({
            origin: origin.clone().addScaledVector(forward, 1.6),
            velocity: aimDir.clone().multiplyScalar(80),
            color: 0xf97316,
            size: 2.35,
            damage: base,
            skillName: skillDef.name,
            life: 1.35,
            radius: 4.5,
            explodeRadius: 14.5,
            knockback: 22,
            knockup: 14,
            shakeStrength: 0.45,
          });
        } else {
          this.pullEnemiesToward(targetCenter, 22, 0.7);
          this.vfx.spawnLeopardTornado(targetCenter, 1.85);
          this.vfx.spawnPillar(targetCenter, 0xf97316, 4.2, 26, 0.85);
          this.vfx.spawnPillar(targetCenter, 0x22d3ee, 2.2, 28, 0.7);
          this.applyMeleeAreaDamage(targetCenter, 18.0, base, skillDef.name, 14, meleeId, 0, 24);
        }
      } else if (meleeId === 'electric_claw') {
        soundFX.playElemental('rumble');
        if (key === 'Z') {
          this.vfx.spawnCyanLightningSea(this.playerPos, 15);
          this.vfx.spawnRingWave(this.playerPos, 0xa855f7, 1.8, 16.5, 0.5);
          this.applyMeleeAreaDamage(this.playerPos, 16.0, base, skillDef.name, 8, meleeId, 1.8, 4);
        } else if (key === 'X') {
          const endPos = this.playerPos.clone().addScaledVector(forward, 17);
          endPos.y = Math.max(this.getGroundY(endPos.x, endPos.z), this.playerPos.y);
          this.vfx.spawnLeopardDashLightning(this.playerPos, endPos, 0.42);
          const mid = this.playerPos.clone().lerp(endPos, 0.5);
          this.playerPos.copy(endPos);
          this.applyMeleeAreaDamage(mid, 12.0, base, skillDef.name, 16, meleeId, 0.8, 6);
        } else {
          const nearest = this.findEnemyNearCrosshair(origin, 45) ?? origin.clone().addScaledVector(forward, 16);
          const blinkPos = nearest.clone().addScaledVector(forward, 2.5);
          blinkPos.y = Math.max(this.getGroundY(blinkPos.x, blinkPos.z), nearest.y);
          this.vfx.spawnLeopardDashLightning(this.playerPos, blinkPos, 0.4);
          this.playerPos.copy(blinkPos);
          this.vfx.spawnPillar(nearest, 0xc084fc, 4.2, 42, 0.8);
          this.vfx.spawnRingWave(nearest, 0xe879f9, 1.5, 16.0, 0.5);
          this.applyMeleeAreaDamage(nearest, 15.0, base, skillDef.name, 22, meleeId, 1.2, 16);
        }
      } else if (meleeId === 'death_step') {
        soundFX.playElemental('flame');
        if (key === 'Z') {
          this.playerPos.addScaledVector(forward, 10.5);
          this.vfx.spawnSphereBurst(this.playerPos, 0xf43f5e, 1.8, 11.0, 0.45);
          this.vfx.spawnRingWave(this.playerPos, 0xe11d48, 1.2, 12.0, 0.45);
          this.applyMeleeAreaDamage(this.playerPos.clone().addScaledVector(forward, 3.5), 11.5, base, skillDef.name, 24, meleeId, 0, 18);
        } else if (key === 'X') {
          for (const ang of [-0.22, 0, 0.22]) {
            const d = aimDir.clone().applyAxisAngle(_worldUp, ang);
            this.vfx.spawnProjectile({
              origin: origin.clone().addScaledVector(forward, 1.4),
              velocity: d.multiplyScalar(76),
              color: 0xf43f5e,
              size: 1.75,
              damage: base * 0.45,
              skillName: skillDef.name,
              life: 1.25,
              radius: 4.2,
              piercing: true,
              knockback: 12,
              shape: 'crescent',
            });
          }
        } else {
          this.vfx.spawnLavaCracks(this.playerPos, 16);
          this.vfx.spawnPillar(this.playerPos, 0xe11d48, 4.8, 26, 0.75);
          this.vfx.spawnRingWave(this.playerPos, 0xfb7185, 2.0, 18.0, 0.55);
          this.applyMeleeAreaDamage(this.playerPos, 16.5, base, skillDef.name, 26, meleeId, 0, 20);
        }
      } else {
        // sharkman_karate
        soundFX.playElemental('ice');
        if (key === 'Z') {
          for (const step of [4.5, 9.0, 13.5]) {
            const pt = origin.clone().addScaledVector(forward, step);
            this.vfx.spawnRingWave(pt, 0x06b6d4, 1.2, 9.5, 0.4);
          }
          this.applyMeleeAreaDamage(targetCenter, 13.0, base, skillDef.name, 20, meleeId, 0, 8);
        } else if (key === 'X') {
          this.vfx.spawnProjectile({
            origin: origin.clone().addScaledVector(forward, 1.5),
            velocity: aimDir.clone().multiplyScalar(74),
            color: 0x22d3ee,
            size: 2.2,
            damage: base,
            skillName: skillDef.name,
            life: 1.35,
            radius: 4.5,
            explodeRadius: 13.5,
            knockback: 6,
            onDetonate: (hitPos) => {
              this.pullEnemiesToward(hitPos, 20, 0.72);
            },
          });
        } else {
          this.vfx.spawnProjectile({
            origin: origin.clone().addScaledVector(forward, 1.8),
            velocity: aimDir.clone().multiplyScalar(84),
            color: 0x0ea5e9,
            size: 2.8,
            damage: base,
            skillName: skillDef.name,
            life: 1.45,
            radius: 5.0,
            explodeRadius: 16.0,
            knockback: 28,
            knockup: 18,
            onDetonate: (hitPos) => {
              this.vfx.spawnWaterTornadoColumn(hitPos, 2.5);
            },
          });
        }
      }
      return;
    }

    // Slot 4: LEGENDARY SWORD SKILLS ([Z][X])
    if (this.hotbarSlot === 4 && this.saveData.equippedSword) {
      const swordId = this.saveData.equippedSword;
      const sword = SWORDS[swordId];
      const hakiMult = this.busoActive ? 1.35 : 1.0;
      const base =
        (sword.baseDamage + this.saveData.stats.sword * 3.4 + masteryLv * 1.1) *
        skillDef.damageMultiplier *
        hakiMult *
        dealMult;
      const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.6, 0));
      const targetCenter = origin.clone().addScaledVector(forward, 10.5);
      this.attackSwingTimer = 0.34;

      if (swordId === 'cdk') {
        soundFX.playElemental('light');
        if (key === 'Z') {
          this.playerPos.addScaledVector(forward, 11.5);
          for (let i = 0; i < 4; i++) {
            this.vfx.spawnSlashArc(
              this.playerPos.clone().add(new THREE.Vector3(0, 1.2 + i * 0.4, 0)),
              this.playerYaw + i * 0.85,
              i % 2 === 0 ? 0xef4444 : 0xa855f7,
              2.2,
              (i % 2 === 0 ? 1 : -1) * 0.45,
            );
          }
          this.vfx.spawnRingWave(this.playerPos, 0xc026d3, 1.6, 15.0, 0.5);
          this.applyMeleeAreaDamage(this.playerPos, 14.5, base, skillDef.name, 16, swordId, 0, 14);
        } else {
          // Slayer of Goliath: huge red-purple X-slash + armor break + impact frame
          this.vfx.spawnSlashArc(targetCenter, this.playerYaw, 0xef4444, 3.6, 0.72);
          this.vfx.spawnSlashArc(targetCenter, this.playerYaw, 0xa855f7, 3.6, -0.72);
          this.vfx.spawnRingWave(targetCenter, 0xef4444, 2.5, 22.0, 0.6);
          this.vfx.spawnSphereBurst(targetCenter, 0xa855f7, 2.4, 18.0, 0.55);
          this.cameraShake = Math.max(this.cameraShake, 0.75);
          this.triggerImpactFrame(0.06, 0.06);
          this.pendingArmorBreakSec = 4.0;
          try {
            this.applyMeleeAreaDamage(targetCenter, 20.0, base, skillDef.name, 28, swordId, 0, 18);
          } finally {
            this.pendingArmorBreakSec = 0;
          }
        }
      } else if (swordId === 'ttk') {
        soundFX.playDragonRoar();
        if (key === 'Z') {
          const endPos = this.playerPos.clone().addScaledVector(forward, 20);
          endPos.y = Math.max(this.getGroundY(endPos.x, endPos.z), this.playerPos.y);
          const mid = this.playerPos.clone().lerp(endPos, 0.5);
          this.nikaVfx.spawnPressureCone(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), forward, 0x34d399, 0xa855f7, 1.85, 0.45, 32);
          this.vfx.spawnSlashArc(mid, this.playerYaw, 0x34d399, 2.6, 0.25);
          this.playerPos.copy(endPos);
          this.applyMeleeAreaDamage(mid, 14.5, base, skillDef.name, 22, swordId, 0, 12);
        } else {
          this.pullEnemiesToward(targetCenter, 24, 0.72);
          this.vfx.spawnWaterTornadoColumn(targetCenter, 2.8);
          this.vfx.spawnSlashArc(targetCenter, this.playerYaw, 0x34d399, 3.2, 0.2);
          this.vfx.spawnSlashArc(targetCenter, this.playerYaw + Math.PI * 0.5, 0xa855f7, 3.2, -0.2);
          this.vfx.spawnRingWave(targetCenter, 0x34d399, 2.4, 23.0, 0.6);
          this.cameraShake = Math.max(this.cameraShake, 0.7);
          this.applyMeleeAreaDamage(targetCenter, 20.5, base, skillDef.name, 14, swordId, 0, 22);
        }
      } else if (swordId === 'hallow_scythe') {
        soundFX.playElemental('rumble');
        if (key === 'Z') {
          this.pullEnemiesToward(this.playerPos, 21, 0.72);
          this.vfx.spawnPillar(this.playerPos, 0x9333ea, 4.5, 24, 0.75);
          this.vfx.spawnSlashArc(this.playerPos, this.playerYaw, 0xc084fc, 3.0, 0.15);
          this.vfx.spawnRingWave(this.playerPos, 0x581c87, 2.0, 19.0, 0.55);
          this.applyMeleeAreaDamage(this.playerPos, 18.5, base, skillDef.name, 8, swordId, 0, 12);
        } else {
          const nearest = this.findEnemyNearCrosshair(origin, 42) ?? targetCenter;
          const blinkPos = nearest.clone().addScaledVector(forward, 2.2);
          blinkPos.y = Math.max(this.getGroundY(blinkPos.x, blinkPos.z), nearest.y);
          this.playerPos.copy(blinkPos);
          this.vfx.spawnSlashArc(nearest, this.playerYaw, 0xc084fc, 3.2, 0.55);
          this.vfx.spawnSphereBurst(nearest, 0x581c87, 2.2, 16.0, 0.5);
          this.vfx.spawnRingWave(nearest, 0xa855f7, 1.8, 17.0, 0.5);
          this.pendingLifestealRatio = 0.15;
          try {
            const hit = this.applyMeleeAreaDamage(nearest, 16.0, base, skillDef.name, 22, swordId, 0, 14);
            if (hit) {
              this.emitFloatingText(this.playerPos.clone().add(new THREE.Vector3(0, 3.8, 0)), '+15% HÚT LINH HỒN', '#c084fc', true);
            }
          } finally {
            this.pendingLifestealRatio = 0;
          }
        }
      } else {
        // kraken_trident
        soundFX.playKrakenRoar();
        if (key === 'Z') {
          // 5 Abyssal Tentacle Pillars around target center!
          for (let tIdx = 0; tIdx < 5; tIdx++) {
            const ang = (tIdx / 5) * Math.PI * 2;
            const pPos = targetCenter.clone().add(new THREE.Vector3(Math.cos(ang) * 6.5, 0, Math.sin(ang) * 6.5));
            this.vfx.spawnPillar(pPos, tIdx % 2 === 0 ? 0x6b21a8 : 0x22d3ee, 2.2, 24, 0.85);
            this.vfx.spawnRingWave(pPos, 0xf472b6, 1.2, 8.5, 0.45);
          }
          this.cameraShake = Math.max(this.cameraShake, 0.55);
          this.applyMeleeAreaDamage(targetCenter, 17.0, base, skillDef.name, 14, swordId, 1.4, 16);
        } else {
          // Wrath of the Deep: colossal dark-violet tsunami + sea lightning
          this.vfx.spawnWaterTornadoColumn(targetCenter, 3.2);
          this.vfx.spawnPillar(targetCenter, 0x4c1d95, 6.2, 36, 0.9);
          this.vfx.spawnRingWave(targetCenter, 0x22d3ee, 3.0, 26.0, 0.7);
          this.vfx.spawnRingWave(targetCenter, 0xf472b6, 2.2, 20.0, 0.55);
          this.nikaVfx.spawnSkyRendingLightning(targetCenter, 6, 'black_purple', 95);
          this.cameraShake = Math.max(this.cameraShake, 0.85);
          this.applyMeleeAreaDamage(targetCenter, 22.0, base, skillDef.name, 30, swordId, 0, 24);
        }
      }
      return;
    }

    // Slot 1: FRUIT SKILLS (Gomu Gear 1-5 OR 9 Restored Devil Fruits)
    if (equippedFruit === 'gomu') {
      this.executeGomuSkill(key, skillDef.name, skillDef.damageMultiplier, masteryLv);
    } else if (equippedFruit) {
      this.executeOtherFruitSkill(equippedFruit, key, skillDef.name, skillDef.damageMultiplier, masteryLv);
    }
  }

  private executeGomuSkill(
    key: SkillKey,
    skillName: string,
    mult: number,
    masteryLv: number,
  ): void {
    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    const aimDir = this.getAimDirection(forward);
    const dealMult = this.getDamageDealMult();
    const gearDmgMult = this.getGomuGearDmgMult();
    const hakiMult = this.busoActive ? 1.35 : 1.0;
    const dmg =
      (24 + this.saveData.stats.fruit * 3.5 + masteryLv * 1.1) *
      mult *
      gearDmgMult *
      hakiMult *
      dealMult;

    if (key === 'V') {
      if (this.gomuGear !== 6 && this.gomuGear !== 404) {
        this.cycleGomuGear();
        return;
      }
      if (this.gomuGear === 404) {
        // Gear 404 [V]: Source Code Hacking (3s Cosmic Void Dome Cutscene -> TerminalHackerModal)
        const target = this.getCrosshairTargetPoint(140);
        this.startGomuCutscene('g404_hack', target, dmg * 1.5);
        return;
      }
      // Gear 6 [V]: Hito Hito Storm (Sky Portal + 24 Colossal Bajrang Rain Fists!)
      const target = this.getCrosshairTargetPoint(125);
      target.y = Math.max(0.4, this.getGroundY(target.x, target.z));
      this.startGomuCutscene('g6_storm', target, dmg * 1.35);
      return;
    }

    if (key === 'Z') {
      if (this.gomuGear === 6 || this.gomuGear === 404) {
        // Gear 6 / 404 [Z]: Dawn Star Drop / Error Star Drop (360 somersault + 60m trench)
        const target = this.getCrosshairTargetPoint(48);
        target.y = Math.max(0.4, this.getGroundY(target.x, target.z));
        this.dawnStarState = {
          active: true,
          timer: 0,
          duration: 0.72,
          flipped: false,
          slammed: false,
          startPos: this.playerPos.clone(),
          targetPos: target,
          damage: dmg,
        };
        soundFX.playRubberSnap(0.85);
        soundFX.playHaki();
        this.vfx.spawnRingWave(this.playerPos, this.gomuGear === 404 ? 0x00f0ff : 0xd6bcfa, 1.0, 8.5, 0.35);
        return;
      }

      // [Z]: Gatling / Jet Gatling / Elephant Gatling / Kong Organ / Dawn Gatling
      this.gatlingState = {
        active: true,
        timer: 0,
        duration: 1.2,
        tickAccum: 0,
        fistAccum: 0,
        damagePerTick: dmg * 0.24,
        gear: this.gomuGear,
      };
      soundFX.playRubberSnap(this.gomuGear === 2 ? 1.4 : 0.9);
      if (this.gomuGear === 4) {
        this.playerRig.nikaRig.g4OrganArms.forEach((a) => (a.visible = true));
      }
      return;
    }

    if (key === 'X') {
      if (this.gomuGear === 404) {
        // Gear 404 [X]: Error Matrix Carpet — 120m rolling matrix cyber-waves + upward error lasers
        const center = this.playerPos.clone();
        center.y = Math.max(0.35, this.getGroundY(center.x, center.z));
        this.errorCarpetState = {
          active: true,
          timer: 0,
          duration: 4.0,
          center,
          tickAccum: 0,
          laserAccum: 0,
          damagePerTick: dmg * 0.48,
        };
        this.rubberTerrain.triggerCarpetWaves(center, center.y, 4.0, true);
        soundFX.playGlitchSurge();
        this.gear404Vfx.spawnGlitchPanel(center, new THREE.Vector3(0, 8, 0), 2.2, 1.2, true);
        this.nikaVfx.spawnSkyRendingLightning(center, 6, 'error_cyan_red', 105);
        this.vfx.spawnRingWave(center, 0x00f0ff, 3.0, 56.0, 0.85);
        this.vfx.spawnRingWave(center, 0xff003c, 2.5, 44.0, 0.72);
        this.cameraShake = Math.max(this.cameraShake, 0.75);
        return;
      }
      if (this.gomuGear === 6) {
        // Gear 6 [X]: Dawn Carpet — Transform 120m radius into rubber ground + 4s undulating shockwaves!
        const center = this.playerPos.clone();
        center.y = Math.max(0.35, this.getGroundY(center.x, center.z));
        this.dawnCarpetState = {
          active: true,
          timer: 0,
          duration: 4.0,
          lifted: false,
          center,
          tickAccum: 0,
          damagePerTick: dmg * 0.42,
        };
        this.rubberTerrain.triggerCarpetWaves(center, center.y, 4.0);
        soundFX.playDrumsOfLiberation();
        soundFX.playRubberSnap(0.75);
        this.vfx.spawnRingWave(center, 0xf8faff, 3.0, 56.0, 0.85);
        this.vfx.spawnRingWave(center, 0x805ad5, 2.5, 44.0, 0.72);
        this.nikaVfx.spawnSkyRendingLightning(center, 6, 'red_black', 95);
        this.cameraShake = Math.max(this.cameraShake, 0.65);
        return;
      }
      if (this.gomuGear === 4) {
        // Gear 4 [X]: Culverin (Python) 2-bend 90-degree zig-zag homing Haki arm
        const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.85, 0));
        this.culverinState = {
          active: true,
          timer: 0,
          duration: 0.92,
          dir: aimDir.clone(),
          elbowPos: origin.clone().addScaledVector(aimDir, 4),
          bend2Pos: origin.clone().addScaledVector(aimDir, 8),
          fistPos: origin.clone().addScaledVector(aimDir, 4),
          bent: false,
          bent2: false,
          hitDone: false,
          lightningAccum: 0,
          damage: dmg,
        };
        this.playerRig.nikaRig.culverinGroup.visible = true;
        soundFX.playRubberSnap(0.8);
        this.vfx.spawnRingWave(origin, 0xff1e38, 0.8, 6.5, 0.35);
        this.nikaVfx.spawnSkyRendingLightning(origin, 4, 'red_black', 80);
      } else if (this.gomuGear === 5) {
        // Gear 5 [X]: Gomu Gomu no Kaminari — leap skyward, grab rubber lightning bolt, hurl down!
        const target = this.getCrosshairTargetPoint(95);
        target.y = Math.max(0.4, this.getGroundY(target.x, target.z));
        this.kaminariState = {
          active: true,
          timer: 0,
          duration: 0.92,
          thrown: false,
          impactDone: false,
          startPos: this.playerPos.clone().add(new THREE.Vector3(0, 16, 0)),
          targetPos: target,
          damage: dmg,
        };
        this.playerPos.y += 14;
        this.playerVel.y = 6;
        this.playerRig.nikaRig.kaminariBoltGroup.visible = true;
        soundFX.playThunderCrack();
        this.vfx.spawnRingWave(this.playerPos, 0xfef08a, 1.2, 8.5, 0.45);
        this.nikaVfx.spawnSkyRendingLightning(this.playerPos, 5, 'black_purple', 90);
      } else if (this.gomuGear === 3) {
        // Gear 3 [X]: Grizzly Magnum — giant twin glossy black-purple Haki palms slam & launch skyward
        soundFX.playRubberSnap(0.7);
        this.stretchState = {
          active: true,
          limb: 'bothArms',
          timer: 0,
          duration: 0.48,
          maxLen: 11.5,
          originOffset: new THREE.Vector3(0, 1.85, 0),
          dir: aimDir.clone(),
          isGiant: true,
          isG5: false,
          isG4Kong: false,
          airRingAccum: 0,
          kongCompressed: false,
        };
        const hitCenter = this.playerPos.clone().addScaledVector(forward, 8.5);
        const launchOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 1.85, 0));
        this.nikaVfx.spawnPressureCone(launchOrigin, aimDir, 0xa855f7, 0x0f071c, 1.65, 0.44, 24);
        this.nikaVfx.spawnAirRing(launchOrigin, aimDir, 0xc026d3, 0.9, 4.2, 0.35, 16, true);
        this.vfx.spawnRingWave(hitCenter, 0xa855f7, 1.5, 14.0, 0.52);
        this.vfx.spawnSphereBurst(hitCenter.clone().add(new THREE.Vector3(0, 1.8, 0)), 0x9333ea, 1.5, 9.0, 0.45);
        this.nikaVfx.spawnLightningBolt(
          this.playerPos.clone().add(new THREE.Vector3(0, 2, 0)),
          hitCenter.clone().add(new THREE.Vector3(0, 2, 0)),
          'black_purple',
          1.45,
          0.34,
        );
        this.cameraShake = Math.max(this.cameraShake, 0.42);
        this.applyMeleeAreaDamage(hitCenter, 12.5, dmg, skillName, 16, 'gomu', 0, 18);
      } else {
        // Gear 1 / Gear 2 [X]: Bazooka / Jet Bazooka
        const startPos = this.playerPos.clone();
        const dashDist = this.gomuGear === 2 ? 8.5 : 4.2;
        if (this.gomuGear === 2) {
          soundFX.playSteamBurst();
          for (let a = 0; a < 4; a++) {
            const ghostPos = startPos.clone().addScaledVector(forward, (a / 3.5) * dashDist);
            this.nikaVfx.spawnAfterimage(ghostPos, this.playerYaw, a % 2 === 0 ? 0xfb7185 : 0xff2a55, 1.02);
          }
        } else {
          soundFX.playRubberSnap(0.95);
        }
        this.stretchState = {
          active: true,
          limb: 'bothArms',
          timer: 0,
          duration: 0.36,
          maxLen: this.gomuGear === 2 ? 11.0 : 8.5,
          originOffset: new THREE.Vector3(0, 1.75, 0),
          dir: aimDir.clone(),
          isGiant: false,
          isG5: false,
          isG4Kong: false,
          airRingAccum: 0,
          kongCompressed: false,
        };
        this.playerPos.addScaledVector(forward, dashDist);
        const blastOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 1.75, 0)).addScaledVector(forward, 1.2);
        const hitCenter = this.playerPos.clone().addScaledVector(forward, 6.5);
        if (this.gomuGear === 2) {
          this.nikaVfx.spawnPressureCone(blastOrigin, forward, 0xfb7185, 0xffffff, 1.55, 0.45, 32);
          this.nikaVfx.spawnAirRing(blastOrigin, forward, 0xffffff, 0.7, 3.6, 0.32, 24, true);
          this.nikaVfx.spawnAirRing(blastOrigin.clone().addScaledVector(forward, 1.8), forward, 0xff2a55, 0.85, 4.4, 0.35, 28, true);
        } else {
          this.nikaVfx.spawnAirRing(blastOrigin, forward, 0xffffff, 0.65, 3.0, 0.3, 18, true);
        }
        this.vfx.spawnRingWave(hitCenter, this.gomuGear === 2 ? 0xfb7185 : 0xfef08a, 1.1, 11.5, 0.45);
        this.applyMeleeAreaDamage(hitCenter, 10.0, dmg, skillName, 26, 'gomu', 0, 10);
      }
      return;
    }

    if (key === 'C') {
      if (this.gomuGear === 404) {
        // Gear 404 [C]: Error Chains — 4s System Lock on nearest target + DoT + Glitch burst
        const targetPoint = this.getCrosshairTargetPoint(95);
        const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.75, 0));
        let lockedTarget: EnemyInstance | null = null;
        let bestDist = 65;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d = e.pos.distanceTo(targetPoint);
          if (d < bestDist) {
            bestDist = d;
            lockedTarget = e;
          }
        }
        if (lockedTarget) {
          lockedTarget.systemLockTimer = 4.0;
        }
        if (this.titanBoss.alive && this.isInTempleArena() && this.titanBoss.pos.distanceTo(targetPoint) < 70) {
          this.titanSystemLockTimer = 4.0;
        }
        if (this.krakenBoss.alive && this.krakenBoss.pos.distanceTo(targetPoint) < 85) {
          this.krakenBoss.systemLockTimer = 4.0;
        }
        this.gear404Vfx.spawnErrorChain(origin, targetPoint, 4.0);
        soundFX.playErrorChainLock();
        this.errorChainState = {
          active: true,
          timer: 0,
          duration: 4.0,
          tickAccum: 0,
          origin: origin.clone(),
          targetPos: targetPoint.clone(),
          targetKind: lockedTarget
            ? 'enemy'
            : this.krakenBoss.alive && this.krakenBoss.pos.distanceTo(targetPoint) < 85
              ? 'kraken'
              : this.titanBoss.alive && this.titanBoss.pos.distanceTo(targetPoint) < 70
                ? 'titan'
                : 'none',
          targetId: lockedTarget ? lockedTarget.id : '',
          damagePerTick: dmg * 0.38,
        };
        this.vfx.spawnRingWave(targetPoint, 0x00f0ff, 1.5, 16.0, 0.55);
        this.nikaVfx.spawnSkyRendingLightning(targetPoint, 6, 'error_cyan_red', 95);
        this.cameraShake = Math.max(this.cameraShake, 0.65);
        return;
      }
      if (this.gomuGear === 1 || this.gomuGear === 2) {
        // Gear 1 / Gear 2 [C]: Red Hawk
        this.redHawkState = {
          active: true,
          timer: 0,
          duration: 0.7,
          dashed: false,
          impactDone: false,
          dir: forward.clone(),
          damage: dmg,
        };
        this.playerRig.nikaRig.redHawkArmAura.visible = true;
        soundFX.playElemental('flame');
        const armPos = this.playerPos.clone().add(new THREE.Vector3(0, 1.6, 0));
        this.vfx.spawnFireParticles(armPos, 28, {
          speedMin: 4,
          speedMax: 16,
          spread: 1.1,
          colors: [0xffffff, 0xfacc15, 0xf97316, 0xff2a00],
        });
        this.nikaVfx.spawnLightningBolt(
          armPos,
          armPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 1.2, (Math.random() - 0.5) * 2.5)),
          'red_black',
          1.05,
          0.24,
        );
      } else if (this.gomuGear === 3) {
        // Gear 3 [C]: Thor Elephant Gun
        const targetPos = this.playerPos.clone().addScaledVector(forward, 8.0);
        targetPos.y = Math.max(0.4, this.getGroundY(targetPos.x, targetPos.z));
        this.thorState = {
          active: true,
          timer: 0,
          duration: 0.72,
          impactDone: false,
          targetPos,
          damage: dmg,
        };
        this.playerRig.nikaRig.g3RightFist.visible = true;
        this.attackSwingTimer = 0.72;
        soundFX.playThunderCrack();
        this.vfx.spawnRingWave(this.playerPos.clone().add(new THREE.Vector3(0, 3.2, 0)), 0xfacc15, 0.8, 5.5, 0.35);
      } else if (this.gomuGear === 4) {
        // Gear 4 [C]: King Kong Gun
        this.kingKongState = {
          active: true,
          timer: 0,
          duration: 0.85,
          impactDone: false,
          damage: dmg,
        };
        this.playerRig.nikaRig.kingKongFist.visible = true;
        this.playerVel.y = 14;
        soundFX.playHaki();
        this.nikaVfx.spawnNoTouchBarrier(this.playerPos, forward, 0xff1e38, 6.2);
        this.nikaVfx.spawnSkyRendingLightning(this.playerPos, 6, 'red_black', 95);
      } else if (this.gomuGear === 6) {
        // Gear 6 [C]: Dawn Pinball
        const center = this.getCrosshairTargetPoint(44);
        center.y = Math.max(0.4, this.getGroundY(center.x, center.z));
        this.dawnPinballState = {
          active: true,
          timer: 0,
          duration: 1.45,
          bounced: 0,
          slammed: false,
          center,
          damage: dmg,
        };
        this.rubberTerrain.triggerTerrainWalls(center, aimDir, center.y);
        soundFX.playRubberSnap(1.1);
        soundFX.playHaki();
        this.vfx.spawnRingWave(center, 0x805ad5, 2.0, 22.0, 0.55);
        this.nikaVfx.spawnSkyRendingLightning(center, 6, 'red_black', 95);
      } else {
        // Gear 5 [C]: Bajrang Gun
        const target = this.getCrosshairTargetPoint(125);
        target.y = Math.max(0.4, this.getGroundY(target.x, target.z));
        this.startGomuCutscene('bajrang', target, dmg);
      }
      return;
    }

    if (key === 'F') {
      if (this.gomuGear === 404) {
        // Gear 404 [F]: Error Pixel Blink — instant glitch teleport up to 75m + shockwave
        const blinkDist = 72;
        const origin = this.playerPos.clone();
        const dest = this.playerPos.clone().addScaledVector(aimDir, blinkDist);
        dest.y = Math.max(this.getGroundY(dest.x, dest.z) + 1.6, dest.y);
        this.gear404Vfx.spawnGlitchPanel(origin, new THREE.Vector3(0, 4, 0), 1.8, 0.6, true);
        this.gear404Vfx.spawnGlitchPanel(dest, new THREE.Vector3(0, 4, 0), 2.2, 0.8, false);
        this.playerPos.copy(dest);
        this.playerVel.set(0, 0, 0);
        soundFX.playGlitchSurge();
        soundFX.playDash();
        this.cameraShake = Math.max(this.cameraShake, 0.5);
        this.vfx.spawnRingWave(dest, 0x00f0ff, 1.8, 16.0, 0.45);
        this.vfx.spawnRingWave(dest, 0xff003c, 1.2, 12.0, 0.35);
        this.nikaVfx.spawnSkyRendingLightning(dest, 4, 'error_cyan_red', 85);
        this.applyMeleeAreaDamage(dest, 16.0, dmg * 0.95, 'Error Pixel Blink', 22, 'gomu', 0, 14);
        return;
      }
      if (this.gomuGear <= 3) {
        // Gear 1-3 [F]: Rubber Rocket slingshot grapple
        const target = this.getCrosshairTargetPoint(52);
        target.y = Math.max(this.getGroundY(target.x, target.z) + 1.5, target.y);
        this.rocketState = {
          active: true,
          kind: 'rubber',
          timer: 0,
          duration: 0.48,
          startPos: this.playerPos.clone(),
          targetPos: target,
          damage: dmg,
          hitIds: new Set<string>(),
        };
        this.stretchState = {
          active: true,
          limb: 'bothArms',
          timer: 0,
          duration: 0.45,
          maxLen: Math.min(48, this.playerPos.distanceTo(target)),
          originOffset: new THREE.Vector3(0, 1.75, 0),
          dir: target.clone().sub(this.playerPos).normalize(),
          isGiant: false,
          isG5: false,
          isG4Kong: false,
          airRingAccum: 0,
          kongCompressed: false,
        };
        soundFX.playRubberSnap(1.2);
      } else if (this.gomuGear === 4) {
        // Gear 4 [F]: Boundman Flight toggle + compressed white smoke foot thrust
        this.isFlying = !this.isFlying;
        soundFX.playSteamBurst();
        this.nikaVfx.spawnSmokePuff(this.playerPos, new THREE.Vector3(0, -4, 0), 0xffffff, 0.9, 2.4, 0.5);
        this.vfx.spawnRingWave(this.playerPos, 0xffffff, 1.0, 6.5, 0.4);
        this.callbacks.onToast(
          this.isFlying ? 'Boundman Flight: Đang bay lượn! (Space lên, Ctrl xuống, F tắt)' : 'Đã hạ cánh!',
          'info',
        );
      } else {
        // Gear 5 / Gear 6 [F]: White Rocket / White Dawn Rocket blazing light-streak pierce
        const dashDist = this.gomuGear === 6 ? 64 : 44;
        const target = this.playerPos.clone().addScaledVector(aimDir, dashDist);
        target.y = Math.max(this.getGroundY(target.x, target.z) + 1.5, target.y);
        this.rocketState = {
          active: true,
          kind: 'white',
          timer: 0,
          duration: this.gomuGear === 6 ? 0.38 : 0.52,
          startPos: this.playerPos.clone(),
          targetPos: target,
          damage: this.gomuGear === 6 ? dmg * 1.35 : dmg,
          hitIds: new Set<string>(),
        };
        if (this.gomuGear === 6) {
          this.rubberTerrain.triggerDashRipple(
            this.playerPos,
            aimDir,
            Math.max(0.3, this.getGroundY(this.playerPos.x, this.playerPos.z)),
          );
        }
        soundFX.playDash();
        soundFX.playThunderCrack();
        this.vfx.spawnRingWave(this.playerPos, this.gomuGear === 6 ? 0xd6bcfa : 0xffffff, 1.4, 10.5, 0.45);
      }
    }
  }

  private executeOtherFruitM1(
    fruitId: FruitId,
    masteryLv: number,
    hakiMult: number,
    dealMult: number,
    forward: THREE.Vector3,
  ): void {
    this.comboStep = this.m1ComboResetTimer > 0 ? (this.comboStep + 1) % 4 : 0;
    this.m1ComboResetTimer = 1.6;
    const step = this.comboStep;
    const isFinisher = step === 3;
    const isFast = fruitId === 'leopard' || fruitId === 'kitsune' || fruitId === 'light';
    this.m1Cooldown = (isFinisher ? 0.36 : 0.24) * (isFast ? 0.85 : 1.0);
    this.attackSwingTimer = isFinisher ? 0.3 : 0.22;

    const aimDir = this.getAimDirection(forward);
    const dmg =
      (23 + this.saveData.stats.fruit * 3.1 + masteryLv * 1.0) *
      (isFinisher ? 1.5 : 1.0) *
      hakiMult *
      dealMult;

    const origin = this.playerPos
      .clone()
      .add(new THREE.Vector3(0, this.activeBeastForm === 'buddha' ? 5.2 : 1.75, 0))
      .addScaledVector(forward, this.activeBeastForm === 'buddha' ? 4.2 : 1.6);

    if (fruitId === 'kitsune') {
      const sc = this.activeBeastForm === 'kitsune' ? 1.4 : 1.0;
      const slashPos = this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(aimDir, 2.2 * sc);
      this.vfx.spawnCyanClawSlash(slashPos, this.playerYaw, step % 2 === 0, sc);
      soundFX.playElemental('ice');
      this.applyMeleeAreaDamage(slashPos.clone().addScaledVector(aimDir, 2.2), 5.6 * sc, dmg, 'Kitsune Claw', isFinisher ? 15 : 6, 'kitsune', 0, isFinisher ? 5 : 0, true);
      return;
    }

    if (fruitId === 'leopard') {
      const sc = this.activeBeastForm === 'leopard' ? 1.42 : 1.0;
      const slashPos = this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(aimDir, 2.2 * sc);
      this.vfx.spawnLeopardClawSlash(slashPos, this.playerYaw, step % 2 === 0, sc);
      soundFX.playElemental('flame');
      this.applyMeleeAreaDamage(slashPos.clone().addScaledVector(aimDir, 2.2), 5.8 * sc, dmg, 'Leopard Claw', isFinisher ? 16 : 6, 'leopard', 0, isFinisher ? 6 : 0, true);
      return;
    }

    if (fruitId === 'dragon') {
      const isDragonForm = this.activeBeastForm === 'dragon' && !!this.dragonRig;
      const sc = isDragonForm ? 1.55 : 1.05;
      const basePos = isDragonForm
        ? this.dragonRig.headPos.clone()
        : this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0));
      const slashPos = basePos.addScaledVector(aimDir, 3.0 * sc);
      soundFX.playDragonClawSlash(step);
      this.cameraShake = Math.max(this.cameraShake, isFinisher ? 0.24 : 0.08);
      if (step < 2) {
        this.vfx.spawnDragonClawSlash(slashPos, this.playerYaw, step === 0, sc);
      } else if (step === 2) {
        this.vfx.spawnDragonWideArcSlash(slashPos, this.playerYaw, sc);
      } else {
        const groundAtSlash = this.getGroundY(slashPos.x, slashPos.z);
        const slamPos =
          slashPos.y - groundAtSlash > 5.0
            ? slashPos.clone()
            : slashPos.clone().setY(Math.max(0.4, groundAtSlash));
        this.vfx.spawnDragonClawSlam(slamPos, sc);
      }
      this.applyMeleeAreaDamage(slashPos.clone().addScaledVector(aimDir, 2.4), 6.8 * sc, dmg, 'Dragon Claw', isFinisher ? 18 : 8, 'dragon', 0, isFinisher ? 7 : 0, true);
      return;
    }

    if (fruitId === 'buddha') {
      const isBuddha = this.activeBeastForm === 'buddha';
      const hitPos = this.playerPos.clone().add(new THREE.Vector3(0, isBuddha ? 3.5 : 1.5, 0)).addScaledVector(aimDir, isBuddha ? 7.5 : 3.4);
      const rad = isBuddha ? 11.5 : 5.2;
      this.vfx.spawnRingWave(hitPos, 0xfacc15, 1.0, rad, 0.35);
      this.vfx.spawnSphereBurst(hitPos, 0xfde047, 0.7, isBuddha ? 4.8 : 2.2, 0.28);
      soundFX.playHit();
      if (isBuddha) this.cameraShake = Math.max(this.cameraShake, 0.22);
      this.applyMeleeAreaDamage(hitPos, rad, dmg * (isBuddha ? 1.25 : 1.0), 'Buddha Palm', isFinisher ? 22 : 10, 'buddha', 0, isFinisher ? 8 : 0, true);
      return;
    }

    if (fruitId === 'dough') {
      const target = origin.clone().addScaledVector(aimDir, 8.0);
      this.vfx.spawnExtendableArm(origin, target, 0xffffff, 0.2);
      this.vfx.spawnRingWave(target, 0xfef08a, 0.6, 5.2, 0.32);
      soundFX.playRubberSnap(1.0);
      this.applyMeleeAreaDamage(target, 5.6, dmg, 'Mochi Jab', isFinisher ? 15 : 6, 'dough', 0, isFinisher ? 5 : 0, true);
      return;
    }

    if (fruitId === 'sahur') {
      const sc = this.sahurAwakened ? 2.5 : 1.0;
      const swingOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 2.2 * sc, 0)).addScaledVector(forward, 1.8 * sc);
      soundFX.playSahurDrum();
      this.cameraShake = Math.max(this.cameraShake, 0.28);
      this.adminSaitamaPool.spawnCrescentWave(swingOrigin, aimDir, 9_999_999);
      this.vfx.spawnRingWave(swingOrigin, 0xfacc15, 1.2 * sc, 9.5 * sc, 0.36);
      this.applyMeleeAreaDamage(
        swingOrigin.clone().addScaledVector(aimDir, 4.5 * sc),
        9.5 * sc,
        9_999_999,
        'Sahur Bat Crescent',
        26,
        'sahur',
        0,
        14,
        true,
      );
      return;
    }

    if (fruitId === 'saitama') {
      const punchOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(aimDir, 1.4);
      const isSerious = this.saitamaSeriousMode;
      this.nikaVfx.spawnPressureCone(
        punchOrigin,
        aimDir,
        0xffffff,
        isSerious ? 0xfacc15 : 0xe2e8f0,
        isSerious ? 1.65 : 1.15,
        0.34,
        isSerious ? 38 : 26,
      );
      this.nikaVfx.spawnAirRing(punchOrigin, aimDir, 0xffffff, 0.85, isSerious ? 3.2 : 2.2, 0.28, 28, true);
      soundFX.playSonicBoom();
      this.cameraShake = Math.max(this.cameraShake, isFinisher ? 0.35 : 0.14);
      this.applyMeleeAreaDamage(
        punchOrigin.clone().addScaledVector(aimDir, 6.5),
        isSerious ? 9.5 : 7.0,
        dmg * (isFinisher ? 1.8 : 1.35),
        'Normal Punch',
        isFinisher ? 28 : 18,
        'saitama',
        0,
        isFinisher ? 10 : 4,
        true,
      );
      return;
    }

    // Elemental Fruits M1: Flame, Ice, Light, Rumble
    const col = FRUITS[fruitId].hex;
    soundFX.playElemental(fruitId === 'rumble' ? 'rumble' : fruitId === 'light' ? 'light' : fruitId === 'ice' ? 'ice' : 'flame');
    if (fruitId === 'rumble') {
      const endPt = origin.clone().addScaledVector(aimDir, 22);
      this.nikaVfx.spawnLightningBolt(origin, endPt, 'white_cyan', 1.1, 0.2);
    }
    this.vfx.spawnProjectile({
      origin,
      velocity: aimDir.clone().multiplyScalar(fruitId === 'light' ? 115 : 85),
      color: col,
      size: isFinisher ? 1.15 : 0.85,
      damage: dmg,
      skillName: `${FRUITS[fruitId].name} M1`,
      life: 1.15,
      radius: 3.0,
      explodeRadius: isFinisher ? 5.5 : undefined,
      freezeDuration: fruitId === 'ice' ? 1.2 : undefined,
      knockback: isFinisher ? 14 : 6,
      shape: fruitId === 'flame' ? 'flamebolt' : fruitId === 'light' ? 'beamhead' : 'sphere',
    });
  }

  private executeOtherFruitSkill(
    fruitId: FruitId,
    key: SkillKey,
    skillName: string,
    mult: number,
    masteryLv: number,
  ): void {
    const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    const origin = this.playerPos.clone().add(new THREE.Vector3(0, 2.0, 0)).addScaledVector(forward, 1.8);
    const aimDir = this.getAimDirection(forward, origin, 175);
    const targetPt = this.getCrosshairTargetPoint(125);
    targetPt.y = Math.max(0.4, this.getGroundY(targetPt.x, targetPt.z));

    const dealMult = this.getDamageDealMult();
    const hakiMult = this.busoActive ? 1.35 : 1.0;
    const dmg = (26 + this.saveData.stats.fruit * 3.5 + masteryLv * 1.1) * mult * hakiMult * dealMult;

    if (fruitId === 'sahur') {
      this.executeSahurSkill(key, skillName, forward, aimDir, targetPt);
      return;
    }

    if (fruitId === 'saitama') {
      this.executeSaitamaSkill(key, skillName, dmg, forward, aimDir, targetPt);
      return;
    }

    if (fruitId === 'kitsune') {
      soundFX.playElemental('ice');
      if (key === 'Z') {
        this.vfx.spawnProjectile({
          origin,
          velocity: aimDir.clone().multiplyScalar(78),
          color: 0x00f2ff,
          size: 1.5,
          damage: dmg,
          skillName,
          life: 1.8,
          radius: 3.8,
          explodeRadius: 8.0,
          homingSpeed: 76,
          homingTurnRate: 6.5,
          homingTargetFn: (p) => this.findEnemyNearCrosshair(p, 95),
          shape: 'kitsune_head',
          onDetonate: (hitPos) => {
            this.vfx.spawnKitsuneSealZone(hitPos, 7.5, 3.0);
            this.applyMeleeAreaDamage(hitPos, 8.5, dmg * 0.45, skillName, 10, 'kitsune');
          },
        });
      } else if (key === 'X') {
        const dashTarget = this.playerPos.clone().addScaledVector(forward, 14);
        dashTarget.y = Math.max(this.getGroundY(dashTarget.x, dashTarget.z) + 0.5, this.playerPos.y);
        this.vfx.spawnKitsuneCrescentWave(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), this.playerYaw, 1.25);
        this.playerPos.copy(dashTarget);
        if (this.activeBeastForm === 'kitsune' || this.kitsuneTails >= 6) {
          this.vfx.spawnKitsuneNinePillars(dashTarget, 9.5);
        }
        this.applyMeleeAreaDamage(dashTarget, 11.5, dmg, skillName, 16, 'kitsune', 0, 8);
      } else if (key === 'C') {
        this.vfx.spawnKitsuneConvergeOrb(origin, 1.25);
        this.vfx.spawnCyanLightningSea(targetPt, 13.5);
        this.cameraShake = Math.max(this.cameraShake, 0.35);
        this.applyMeleeAreaDamage(targetPt, 14.5, dmg, skillName, 22, 'kitsune', 0, 12);
        for (let i = -1; i <= 1; i++) {
          const d = aimDir.clone().applyAxisAngle(_worldUp, i * 0.24);
          this.vfx.spawnProjectile({
            origin,
            velocity: d.multiplyScalar(72),
            color: 0xa855f7,
            size: 1.25,
            damage: dmg * 0.35,
            skillName,
            life: 1.6,
            radius: 3.4,
            explodeRadius: 7.0,
            homingSpeed: 74,
            homingTurnRate: 6.0,
            homingTargetFn: (p) => this.findEnemyNearCrosshair(p, 95),
            shape: 'foxfire',
          });
        }
      } else if (key === 'V') {
        this.activeBeastForm = this.activeBeastForm === 'kitsune' ? 'none' : 'kitsune';
        this.isFlying = false;
        if (this.activeBeastForm === 'kitsune') this.kitsuneTails = 9;
        this.vfx.spawnCyanLightningSea(this.playerPos, 10);
        soundFX.playLevelUp();
        this.syncEquippedVisuals();
        this.callbacks.onToast(
          this.activeBeastForm === 'kitsune'
            ? '🦊 Hóa Thân Kitsune Cửu Vĩ! (+65% Tốc độ, +40% Sát thương, Chạy trên nước)'
            : 'Đã trở lại dạng người!',
          'success',
        );
      } else if (key === 'F') {
        this.dashDir.copy(forward).normalize();
        this.dashTimer = 0.36;
        this.vfx.spawnCyanClawSlash(origin, this.playerYaw, true, 1.35);
        this.vfx.spawnRingWave(this.playerPos, 0x00f2ff, 1.0, 7.5, 0.35);
        this.applyMeleeAreaDamage(this.playerPos.clone().addScaledVector(forward, 7), 8.5, dmg, skillName, 14, 'kitsune');
      }
      return;
    }

    if (fruitId === 'dragon') {
      if (key === 'Z') {
        soundFX.playDragonRoar();
        this.cameraShake = Math.max(this.cameraShake, 0.28);
        this.vfx.spawnSphereBurst(origin, 0xfacc15, 0.7, 3.2, 0.28);
        this.dragonBeamState = {
          active: true,
          timer: 0,
          duration: 2.0,
          tickAccum: 0,
          vfxAccum: 0,
          damagePerTick: dmg * 0.25,
        };
      } else if (key === 'X') {
        soundFX.playDragonRoar();
        this.cameraShake = Math.max(this.cameraShake, 0.28);
        this.dragonConeState = {
          active: true,
          timer: 0,
          duration: 1.55,
          tickAccum: 0,
          vfxAccum: 0,
          damagePerTick: dmg * 0.25,
        };
      } else if (key === 'C') {
        soundFX.playDragonRoar();
        this.cameraShake = Math.max(this.cameraShake, 0.45);
        this.vfx.spawnLavaCracks(targetPt, 14.5);
        this.vfx.spawnRingWave(targetPt, 0xef4444, 1.5, 14.5, 0.55);
        this.dragonDomeState = {
          active: true,
          timer: 0,
          duration: 2.3,
          tickAccum: 0,
          meteorAccum: 0,
          center: targetPt.clone(),
          damagePerTick: dmg * 0.26,
        };
      } else if (key === 'V') {
        this.activeBeastForm = this.activeBeastForm === 'dragon' ? 'none' : 'dragon';
        this.isFlying = this.activeBeastForm === 'dragon';
        if (this.activeBeastForm === 'dragon') {
          const gy = Math.max(0, this.getGroundY(this.playerPos.x, this.playerPos.z));
          this.playerPos.y = Math.max(this.playerPos.y + 3.2, gy + 4.8);
          resetDragonPath(this.dragonRig, this.playerPos, this.playerYaw);
          soundFX.playDragonRoar();
          this.cameraShake = Math.max(this.cameraShake, 0.4);
          this.vfx.spawnPillar(this.playerPos, 0xf97316, 2.2, 26, 0.75);
          this.vfx.spawnSmokeFirePlume(this.playerPos, 1.5);
          this.vfx.spawnRingWave(this.playerPos, 0xf97316, 1.5, 13.5, 0.55);
          this.vfx.spawnRingWave(this.playerPos, 0xfacc15, 1.0, 9.5, 0.42);
        } else {
          this.dragonCycloneTimer = 0;
          this.dragonCycloneState.active = false;
        }
        this.syncEquippedVisuals();
        this.callbacks.onToast(
          this.activeBeastForm === 'dragon'
            ? '🐉 HÓA RỒNG THẦN ĐÔNG PHƯƠNG! (+45% Sát thương, -40% Sát thương nhận, Bay tự do)'
            : 'Đã trở lại dạng người!',
          'success',
        );
      } else if (key === 'F') {
        if (this.activeBeastForm === 'dragon') {
          soundFX.playDragonRoar();
          this.cameraShake = Math.max(this.cameraShake, 0.35);
          this.dragonCycloneTimer = 1.6;
          this.dragonCycloneState = {
            active: true,
            timer: 0,
            duration: 1.6,
            tickAccum: 0,
            vfxAccum: 0,
            dir: aimDir.clone().normalize(),
            damagePerTick: dmg * 0.34,
          };
          this.vfx.spawnSmokeFirePlume(this.playerPos, 1.25);
          this.vfx.spawnRingWave(this.playerPos, 0xef4444, 1.5, 12.5, 0.5);
          this.applyMeleeAreaDamage(this.playerPos, 13.5, dmg * 0.65, skillName, 18, 'dragon', 0, 8);
        } else {
          this.isFlying = !this.isFlying;
          if (this.isFlying) {
            soundFX.playDragonRoar();
            this.dashDir.copy(aimDir).add(new THREE.Vector3(0, 0.22, 0)).normalize();
            this.dashTimer = 0.38;
            this.vfx.spawnSmokeFirePlume(this.playerPos, 1.15);
            this.vfx.spawnRingWave(this.playerPos, 0xef4444, 1.2, 9.5, 0.42);
            this.applyMeleeAreaDamage(this.playerPos, 10.5, dmg * 0.55, skillName, 14, 'dragon', 0, 6);
          }
          this.callbacks.onToast(
            this.isFlying ? '🐉 Hỏa Long Bay Lượn: Đã bật! (Space lên, Ctrl xuống, F tắt)' : 'Đã hạ cánh!',
            'info',
          );
        }
      }
      return;
    }

    if (fruitId === 'leopard') {
      soundFX.playElemental('flame');
      if (key === 'Z') {
        for (let i = 0; i < 5; i++) {
          const spread = (i - 2) * 0.08;
          const d = aimDir.clone().applyAxisAngle(_worldUp, spread);
          this.vfx.spawnProjectile({
            origin,
            velocity: d.multiplyScalar(96),
            color: 0xf97316,
            size: 1.1,
            damage: dmg * 0.34,
            skillName,
            life: 1.25,
            radius: 3.2,
            explodeRadius: 6.5,
            shape: 'airring',
          });
        }
      } else if (key === 'X') {
        const dest = this.playerPos.clone().addScaledVector(forward, 8);
        dest.y = Math.max(this.getGroundY(dest.x, dest.z), this.playerPos.y);
        this.playerPos.copy(dest);
        this.vfx.spawnLeopardTornado(dest, 1.15);
        this.cameraShake = Math.max(this.cameraShake, 0.3);
        this.applyMeleeAreaDamage(dest, 13.0, dmg, skillName, 6, 'leopard', 0, 14);
      } else if (key === 'C') {
        this.leopardCState = {
          active: true,
          timer: 0,
          duration: 0.72,
          hopIndex: 0,
          hopAccum: 0,
          dir: forward.clone(),
          slamDone: false,
          damage: dmg,
        };
      } else if (key === 'V') {
        this.activeBeastForm = this.activeBeastForm === 'leopard' ? 'none' : 'leopard';
        this.isFlying = false;
        this.vfx.spawnLavaCracks(this.playerPos, 9.0);
        soundFX.playDragonRoar();
        this.syncEquippedVisuals();
        this.callbacks.onToast(
          this.activeBeastForm === 'leopard'
            ? '🐆 Biến Hình Người Báo Đốm! (+60% Tốc độ, +35% Sát thương, -25% Hồi chiêu)'
            : 'Đã trở lại dạng người!',
          'success',
        );
      } else if (key === 'F') {
        const start = this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0));
        const dest = this.playerPos.clone().addScaledVector(forward, 22);
        dest.y = Math.max(this.getGroundY(dest.x, dest.z) + 0.5, this.playerPos.y);
        this.vfx.spawnLeopardAfterimage(this.playerPos, this.playerYaw, 0.45);
        this.playerPos.copy(dest);
        this.vfx.spawnLeopardDashLightning(start, dest.clone().add(new THREE.Vector3(0, 1.5, 0)), 0.38);
        this.vfx.spawnRingWave(dest, 0xf97316, 1.0, 8.5, 0.38);
        this.applyMeleeAreaDamage(dest, 8.5, dmg, skillName, 14, 'leopard');
      }
      return;
    }

    if (fruitId === 'dough') {
      soundFX.playRubberSnap(1.0);
      if (key === 'Z') {
        this.vfx.spawnExtendableArm(origin, origin.clone().addScaledVector(aimDir, 12), 0xffffff, 0.26);
        this.vfx.spawnProjectile({
          origin,
          velocity: aimDir.clone().multiplyScalar(86),
          color: 0xffffff,
          size: 1.75,
          damage: dmg,
          skillName,
          life: 1.35,
          radius: 4.2,
          explodeRadius: 9.5,
          knockback: 22,
          shape: 'mochifist',
        });
      } else if (key === 'X') {
        this.vfx.spawnMochiSpikes(targetPt, 11.0, 14);
        this.cameraShake = Math.max(this.cameraShake, 0.3);
        this.applyMeleeAreaDamage(targetPt, 12.5, dmg, skillName, 10, 'dough', 0, 14);
      } else if (key === 'C' || key === 'F') {
        this.doughRollState = {
          active: true,
          timer: 0,
          duration: key === 'F' ? 1.55 : 0.85,
          tickAccum: 0,
          dir: forward.clone().normalize(),
          isGiantDonut: key === 'F',
          damagePerTick: dmg * (key === 'F' ? 0.32 : 0.42),
        };
        this.syncEquippedVisuals();
      } else if (key === 'V') {
        this.vfx.spawnMochiSpikes(targetPt, 12.0, 16);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const pt = targetPt.clone().add(new THREE.Vector3(Math.cos(ang) * 4.8, 0, Math.sin(ang) * 4.8));
          this.vfx.spawnSphereBurst(pt.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfef08a, 0.9, 4.4, 0.4);
          this.vfx.spawnRingWave(pt, 0xffffff, 0.8, 6.2, 0.42);
        }
        this.cameraShake = Math.max(this.cameraShake, 0.36);
        this.applyMeleeAreaDamage(targetPt, 14.5, dmg, skillName, 20, 'dough', 0, 12);
      }
      return;
    }

    if (fruitId === 'buddha') {
      const sc = this.activeBeastForm === 'buddha' ? 1.75 : 1.0;
      soundFX.playHit();
      if (key === 'Z') {
        this.vfx.spawnRingWave(this.playerPos, 0xfacc15, 1.5, 12.5 * sc, 0.48);
        this.vfx.spawnSphereBurst(this.playerPos.clone().add(new THREE.Vector3(0, 2.5, 0)), 0xfde047, 1.2, 7.5 * sc, 0.4);
        this.applyMeleeAreaDamage(this.playerPos, 12.5 * sc, dmg, skillName, 24, 'buddha');
      } else if (key === 'X') {
        const dest = this.playerPos.clone().addScaledVector(forward, 14);
        dest.y = Math.max(0.5, this.getGroundY(dest.x, dest.z));
        this.playerPos.copy(dest);
        this.vfx.spawnPillar(dest, 0xfacc15, 2.6 * sc, 20, 0.7);
        this.vfx.spawnRingWave(dest, 0xfef08a, 1.5, 13.5 * sc, 0.52);
        this.cameraShake = Math.max(this.cameraShake, 0.34);
        this.applyMeleeAreaDamage(dest, 13.5 * sc, dmg, skillName, 18, 'buddha', 0, 12);
      } else if (key === 'C') {
        this.vfx.spawnRingWave(this.playerPos, 0xffffff, 1.8, 15.0 * sc, 0.42);
        this.vfx.spawnRingWave(this.playerPos, 0xfacc15, 2.2, 16.5 * sc, 0.58);
        this.vfx.spawnSphereBurst(this.playerPos.clone().add(new THREE.Vector3(0, 2.0, 0)), 0xf59e0b, 1.5, 9.5 * sc, 0.48);
        this.cameraShake = Math.max(this.cameraShake, 0.36);
        this.applyMeleeAreaDamage(this.playerPos, 15.5 * sc, dmg, skillName, 26, 'buddha', 0, 10);
      } else if (key === 'V') {
        this.activeBeastForm = this.activeBeastForm === 'buddha' ? 'none' : 'buddha';
        this.isFlying = false;
        this.vfx.spawnPillar(this.playerPos, 0xfacc15, 3.2, 28, 0.85);
        this.vfx.spawnRingWave(this.playerPos, 0xfef08a, 1.5, 14, 0.55);
        soundFX.playLevelUp();
        this.syncEquippedVisuals();
        this.callbacks.onToast(
          this.activeBeastForm === 'buddha'
            ? '☀️ Biến Hình Đại Phật Vàng Khổng Lồ! (-55% Sát thương nhận, +25% Sát thương, Đi trên nước)'
            : 'Đã thu nhỏ về dạng người!',
          'success',
        );
      } else if (key === 'F') {
        this.vfx.spawnPillar(targetPt, 0xfef08a, 3.6 * sc, 34, 1.0);
        this.vfx.spawnRingWave(targetPt, 0xfacc15, 2.0, 15.0 * sc, 0.6);
        this.cameraShake = Math.max(this.cameraShake, 0.4);
        this.applyMeleeAreaDamage(targetPt, 15.0 * sc, dmg, skillName, 22, 'buddha', 0, 14);
      }
      return;
    }

    if (fruitId === 'rumble') {
      soundFX.playThunderCrack();
      if (key === 'Z') {
        this.vfx.spawnProjectile({
          origin,
          velocity: aimDir.clone().multiplyScalar(86),
          color: 0x38bdf8,
          size: 2.1,
          damage: dmg,
          skillName,
          life: 1.5,
          radius: 4.5,
          explodeRadius: 11.5,
          shakeStrength: 0.32,
        });
      } else if (key === 'X') {
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const pt = i === 0 ? targetPt.clone() : targetPt.clone().add(new THREE.Vector3(Math.cos(ang) * 5.2, 0, Math.sin(ang) * 5.2));
          this.vfx.spawnPillar(pt, 0x38bdf8, 1.4, 28, 0.65);
          this.nikaVfx.spawnLightningBolt(pt.clone().add(new THREE.Vector3(0, 26, 0)), pt, 'white_cyan', 1.4, 0.35);
        }
        this.applyMeleeAreaDamage(targetPt, 13.0, dmg, skillName, 16, 'rumble', 0, 10);
      } else if (key === 'C') {
        this.vfx.spawnCyanLightningSea(targetPt, 15.0);
        for (let i = 0; i < 6; i++) {
          const pt = targetPt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 12, 0, (Math.random() - 0.5) * 12));
          this.nikaVfx.spawnLightningBolt(pt.clone().add(new THREE.Vector3(0, 28, 0)), pt, 'white_cyan', 1.5, 0.42);
        }
        this.cameraShake = Math.max(this.cameraShake, 0.38);
        this.applyMeleeAreaDamage(targetPt, 16.0, dmg, skillName, 20, 'rumble', 0, 12);
      } else if (key === 'V') {
        this.vfx.spawnSphereBurst(targetPt.clone().add(new THREE.Vector3(0, 3.5, 0)), 0x38bdf8, 2.0, 16.5, 0.7);
        this.vfx.spawnRingWave(targetPt, 0xffffff, 2.0, 18.0, 0.62);
        this.vfx.spawnPillar(targetPt, 0x7dd3fc, 3.2, 34, 0.9);
        this.cameraShake = Math.max(this.cameraShake, 0.45);
        this.applyMeleeAreaDamage(targetPt, 17.5, dmg, skillName, 26, 'rumble', 0, 14);
      } else if (key === 'F') {
        const start = this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0));
        const dest = this.playerPos.clone().addScaledVector(forward, 26);
        dest.y = Math.max(this.getGroundY(dest.x, dest.z) + 0.5, this.playerPos.y);
        this.playerPos.copy(dest);
        this.nikaVfx.spawnLightningBolt(start, dest.clone().add(new THREE.Vector3(0, 1.8, 0)), 'white_cyan', 1.3, 0.32);
        this.vfx.spawnRingWave(dest, 0x38bdf8, 1.0, 7.5, 0.35);
      }
      return;
    }

    if (fruitId === 'light') {
      soundFX.playElemental('light');
      if (key === 'Z') {
        this.vfx.spawnProjectile({
          origin,
          velocity: aimDir.clone().multiplyScalar(125),
          color: 0xfef08a,
          size: 1.5,
          damage: dmg,
          skillName,
          life: 1.2,
          radius: 3.6,
          piercing: true,
          explodeRadius: 7.5,
          shape: 'beamhead',
        });
      } else if (key === 'X') {
        this.vfx.spawnSphereBurst(targetPt.clone().add(new THREE.Vector3(0, 2, 0)), 0xfef08a, 1.4, 11.5, 0.5);
        this.vfx.spawnRingWave(targetPt, 0xfacc15, 1.5, 13.5, 0.5);
        this.applyMeleeAreaDamage(targetPt, 13.0, dmg, skillName, 18, 'light', 0, 8);
      } else if (key === 'C') {
        const kickPos = targetPt.clone();
        this.vfx.spawnFlameTrail(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfef08a, 1.2, 0.4);
        this.playerPos.set(kickPos.x, Math.max(0.8, kickPos.y + 0.5), kickPos.z);
        this.vfx.spawnRingWave(kickPos, 0xfacc15, 1.2, 12.0, 0.45);
        this.vfx.spawnSphereBurst(kickPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xffffff, 1.0, 7.5, 0.38);
        this.applyMeleeAreaDamage(kickPos, 12.0, dmg, skillName, 24, 'light', 0, 12);
      } else if (key === 'V') {
        for (let i = 0; i < 8; i++) {
          const pt = targetPt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14));
          this.vfx.spawnPillar(pt, 0xfef08a, 1.2, 30, 0.65);
          this.vfx.spawnRingWave(pt, 0xfacc15, 0.8, 6.5, 0.4);
        }
        this.cameraShake = Math.max(this.cameraShake, 0.38);
        this.applyMeleeAreaDamage(targetPt, 16.5, dmg, skillName, 20, 'light', 0, 12);
      } else if (key === 'F') {
        this.isFlying = !this.isFlying;
        this.vfx.spawnRingWave(this.playerPos, 0xfef08a, 1.0, 7.5, 0.4);
        this.callbacks.onToast(
          this.isFlying ? '✨ Ánh Sáng Bay Lượn: Đã bật! (Space lên, Ctrl xuống, F tắt)' : 'Đã hạ cánh!',
          'info',
        );
      }
      return;
    }

    if (fruitId === 'ice') {
      soundFX.playElemental('ice');
      if (key === 'Z') {
        for (let i = -1; i <= 1; i++) {
          const d = aimDir.clone().applyAxisAngle(_worldUp, i * 0.14);
          this.vfx.spawnProjectile({
            origin,
            velocity: d.multiplyScalar(92),
            color: 0x7dd3fc,
            size: 1.25,
            damage: dmg * 0.45,
            skillName,
            life: 1.4,
            radius: 3.4,
            freezeDuration: 2.8,
            explodeRadius: 6.5,
          });
        }
      } else if (key === 'X') {
        this.vfx.spawnIceSpikes(targetPt, 10);
        this.vfx.spawnRingWave(targetPt, 0x38bdf8, 1.2, 12.0, 0.5);
        this.applyMeleeAreaDamage(targetPt, 12.0, dmg, skillName, 10, 'ice', 3.0, 6);
      } else if (key === 'C') {
        this.vfx.spawnProjectile({
          origin,
          velocity: aimDir.clone().multiplyScalar(86),
          color: 0x38bdf8,
          size: 2.0,
          damage: dmg,
          skillName,
          life: 1.5,
          radius: 4.4,
          explodeRadius: 11.0,
          freezeDuration: 3.2,
          knockback: 20,
          shape: 'bird',
        });
      } else if (key === 'V') {
        this.vfx.spawnIceSpikes(this.playerPos, 14);
        this.vfx.spawnRingWave(this.playerPos, 0x7dd3fc, 2.0, 18.0, 0.65);
        this.cameraShake = Math.max(this.cameraShake, 0.32);
        this.applyMeleeAreaDamage(this.playerPos, 17.5, dmg, skillName, 14, 'ice', 4.0, 8);
      } else if (key === 'F') {
        this.dashDir.copy(forward).normalize();
        this.dashTimer = 0.34;
        this.vfx.spawnRingWave(this.playerPos, 0x7dd3fc, 0.8, 6.5, 0.38);
      }
      return;
    }

    // Flame Fruit
    soundFX.playElemental('flame');
    if (key === 'Z') {
      for (let i = -1; i <= 1; i++) {
        const d = aimDir.clone().applyAxisAngle(_worldUp, i * 0.14);
        this.vfx.spawnProjectile({
          origin,
          velocity: d.multiplyScalar(88),
          color: 0xf97316,
          size: 1.3,
          damage: dmg * 0.45,
          skillName,
          life: 1.4,
          radius: 3.5,
          explodeRadius: 7.5,
          shape: 'flamebolt',
        });
      }
    } else if (key === 'X') {
      this.vfx.spawnPillar(targetPt, 0xf97316, 3.0, 22, 0.85);
      this.vfx.spawnRingWave(targetPt, 0xfacc15, 1.4, 12.5, 0.55);
      this.vfx.spawnFireParticles(targetPt, 36, { speedMin: 6, speedMax: 22, upwardBias: 12 });
      this.applyMeleeAreaDamage(targetPt, 12.5, dmg, skillName, 18, 'flame', 0, 12);
    } else if (key === 'C') {
      this.dashDir.copy(forward).normalize();
      this.dashTimer = 0.32;
      this.vfx.spawnSmokeFirePlume(this.playerPos, 1.25);
      this.vfx.spawnRingWave(this.playerPos, 0xf97316, 1.5, 13.0, 0.5);
      this.applyMeleeAreaDamage(this.playerPos.clone().addScaledVector(forward, 6), 13.0, dmg, skillName, 22, 'flame', 0, 10);
    } else if (key === 'V') {
      this.vfx.spawnProjectile({
        origin: origin.clone().add(new THREE.Vector3(0, 3.2, 0)),
        velocity: aimDir.clone().multiplyScalar(64),
        color: 0xff4500,
        size: 3.4,
        damage: dmg,
        skillName,
        life: 2.0,
        radius: 5.5,
        explodeRadius: 16.0,
        knockback: 26,
        shakeStrength: 0.45,
        shape: 'flamebolt',
      });
    } else if (key === 'F') {
      this.isFlying = !this.isFlying;
      this.vfx.spawnSmokeFirePlume(this.playerPos, 0.9);
      this.callbacks.onToast(
        this.isFlying ? '🔥 Ngọn Lửa Bay Lượn: Đã bật! (Space lên, Ctrl xuống, F tắt)' : 'Đã hạ cánh!',
        'info',
      );
    }
  }

  private updateBeastAndElementalSkills(dt: number, tWorld: number): void {
    if (this.dragonCycloneTimer > 0) {
      this.dragonCycloneTimer = Math.max(0, this.dragonCycloneTimer - dt);
    }

    // 0. Dragon [F] Cyclone Soar
    if (this.dragonCycloneState.active) {
      this.dragonCycloneState.timer += dt;
      this.dragonCycloneState.vfxAccum += dt;
      this.dragonCycloneState.tickAccum += dt;

      if (this.dragonCycloneState.vfxAccum >= 0.12) {
        this.dragonCycloneState.vfxAccum = 0;
        this.vfx.spawnRingWave(this.playerPos, 0xf97316, 1.2, 9.5, 0.36);
        this.vfx.spawnSmokeFirePlume(this.playerPos, 0.95);
        this.vfx.spawnFireParticles(this.playerPos, 10, {
          speedMin: 6,
          speedMax: 18,
          spread: 3.5,
          upwardBias: 5,
          gravity: 4,
          colors: [0xfef08a, 0xfacc15, 0xf97316, 0xef4444],
        });
      }

      if (this.dragonCycloneState.tickAccum >= 0.22) {
        this.dragonCycloneState.tickAccum = 0;
        this.applyMeleeAreaDamage(
          this.playerPos,
          13.5,
          this.dragonCycloneState.damagePerTick,
          'Draconic Soar',
          14,
          'dragon',
          0,
          6,
        );
      }

      if (this.dragonCycloneState.timer >= this.dragonCycloneState.duration) {
        this.dragonCycloneState.active = false;
        this.dragonCycloneTimer = 0;
        this.vfx.spawnRingWave(this.playerPos, 0xef4444, 1.4, 12.0, 0.42);
        this.vfx.spawnSmokeFirePlume(this.playerPos, 1.15);
      }
    }

    // 1. Dragon [Z] Continuous Spiral Heat Breath
    if (this.dragonBeamState.active) {
      this.dragonBeamState.timer += dt;
      const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
      const mouthOrigin = new THREE.Vector3();
      if (this.activeBeastForm === 'dragon' && this.dragonRig) {
        this.dragonRig.mouthMuzzleAnchor.getWorldPosition(mouthOrigin);
      } else {
        mouthOrigin.copy(this.playerPos).add(new THREE.Vector3(0, 2.1, 0)).addScaledVector(forward, 1.5);
      }
      const aimDir = this.getAimDirection(forward, mouthOrigin, 110);
      const crosshairPt = this.getCrosshairTargetPoint(72);
      const projLen = crosshairPt.sub(mouthOrigin).dot(aimDir);
      let beamLen = THREE.MathUtils.clamp(projLen > 4 ? projLen : 72, 12, 72);
      const probe = _v1;
      for (let d = 10; d < beamLen; d += 3.0) {
        probe.copy(mouthOrigin).addScaledVector(aimDir, d);
        if (probe.y <= Math.max(0.2, this.getGroundY(probe.x, probe.z))) {
          beamLen = d;
          break;
        }
      }
      const beamEnd = mouthOrigin.clone().addScaledVector(aimDir, beamLen);
      this.vfx.updateContinuousSpiralBeam(this.dragonBeam, mouthOrigin, beamEnd, 1.18, dt, tWorld);

      this.dragonBeamState.vfxAccum += dt;
      if (this.dragonBeamState.vfxAccum >= 0.12) {
        this.dragonBeamState.vfxAccum = 0;
        this.vfx.spawnSphereBurst(beamEnd, 0xf97316, 0.9, 4.4, 0.26);
        this.vfx.spawnRingWave(beamEnd, 0xfacc15, 0.8, 6.2, 0.3);
        this.vfx.spawnFireParticles(beamEnd, 10, {
          speedMin: 5,
          speedMax: 16,
          spread: 2.0,
          upwardBias: 7,
        });
      }

      this.dragonBeamState.tickAccum += dt;
      if (this.dragonBeamState.tickAccum >= 0.18) {
        this.dragonBeamState.tickAccum = 0;
        const fracs = [0.22, 0.48, 0.74, 1.0];
        for (const f of fracs) {
          this.applyMeleeAreaDamage(
            mouthOrigin.clone().addScaledVector(aimDir, beamLen * f),
            12.5,
            this.dragonBeamState.damagePerTick,
            'Heat Breath',
            8,
            'dragon',
          );
        }
      }

      if (this.dragonBeamState.timer >= this.dragonBeamState.duration) {
        this.dragonBeamState.active = false;
        this.vfx.hideContinuousSpiralBeam(this.dragonBeam);
      }
    }

    // 2. Dragon [X] Multi-Ray Cone Barrage
    if (this.dragonConeState.active) {
      this.dragonConeState.timer += dt;
      const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
      const mouthOrigin = new THREE.Vector3();
      if (this.activeBeastForm === 'dragon' && this.dragonRig) {
        this.dragonRig.mouthMuzzleAnchor.getWorldPosition(mouthOrigin);
      } else {
        mouthOrigin.copy(this.playerPos).add(new THREE.Vector3(0, 2.1, 0)).addScaledVector(forward, 1.5);
      }
      const aimDir = this.getAimDirection(forward, mouthOrigin, 95);
      const hits: THREE.Vector3[] = [];
      const probe = _v1;
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + tWorld * 3.0;
        const spreadDir = aimDir
          .clone()
          .add(new THREE.Vector3(Math.cos(ang) * 0.22, Math.sin(ang) * 0.16, Math.sin(ang) * 0.22))
          .normalize();
        let rayLen = 48;
        for (let d = 8; d < 48; d += 4) {
          probe.copy(mouthOrigin).addScaledVector(spreadDir, d);
          if (probe.y <= Math.max(0.2, this.getGroundY(probe.x, probe.z))) {
            rayLen = d;
            break;
          }
        }
        hits.push(mouthOrigin.clone().addScaledVector(spreadDir, rayLen));
      }
      this.vfx.updateDragonConeBarrage(this.dragonCone, mouthOrigin, aimDir, hits, 12, 4.8, dt, tWorld);

      this.dragonConeState.vfxAccum += dt;
      if (this.dragonConeState.vfxAccum >= 0.14) {
        this.dragonConeState.vfxAccum = 0;
        for (let k = 0; k < 3; k++) {
          const tip = hits[Math.floor(Math.random() * hits.length)];
          this.vfx.spawnSphereBurst(tip, 0xf97316, 0.55, 2.4, 0.22);
          this.vfx.spawnRingWave(tip, 0xef4444, 0.5, 3.8, 0.24);
          this.vfx.spawnFireParticles(tip, 6, { speedMin: 4, speedMax: 13, spread: 1.4, upwardBias: 5 });
        }
      }

      this.dragonConeState.tickAccum += dt;
      if (this.dragonConeState.tickAccum >= 0.18) {
        this.dragonConeState.tickAccum = 0;
        for (const dist of [12, 24, 36]) {
          this.applyMeleeAreaDamage(
            mouthOrigin.clone().addScaledVector(aimDir, dist),
            13.5,
            this.dragonConeState.damagePerTick,
            'Dragonic Claw',
            10,
            'dragon',
          );
        }
      }

      if (this.dragonConeState.timer >= this.dragonConeState.duration) {
        this.dragonConeState.active = false;
        this.vfx.hideDragonConeBarrage(this.dragonCone);
      }
    }

    // 3. Dragon [C] Scorching Downfall Flame Dome + Dense Sky Meteor Barrage
    if (this.dragonDomeState.active) {
      this.dragonDomeState.timer += dt;
      const fade = Math.min(1, (this.dragonDomeState.duration - this.dragonDomeState.timer) / 0.35);
      this.vfx.updateDragonFlameDome(this.dragonDome, this.dragonDomeState.center, dt, tWorld, fade);

      this.dragonDomeState.meteorAccum += dt;
      if (this.dragonDomeState.meteorAccum >= 0.09) {
        this.dragonDomeState.meteorAccum = 0;
        for (let b = 0; b < 2; b++) {
          const offset = new THREE.Vector3(
            (Math.random() - 0.5) * 16,
            20 + Math.random() * 5,
            (Math.random() - 0.5) * 16,
          );
          const vx = (Math.random() - 0.5) * 10;
          const vz = (Math.random() - 0.5) * 10;
          this.vfx.spawnProjectile({
            origin: this.dragonDomeState.center.clone().add(offset),
            velocity: new THREE.Vector3(vx, -54, vz),
            color: 0xf97316,
            size: 1.55,
            damage: this.dragonDomeState.damagePerTick * 0.72,
            skillName: 'Scorching Downfall',
            life: 0.75,
            radius: 3.8,
            explodeRadius: 8.5,
            shape: 'flamebolt',
            onDetonate: (hitPos) => {
              this.vfx.spawnSmokeFirePlume(hitPos, 0.72);
              this.vfx.spawnRingWave(hitPos, 0xf97316, 0.8, 5.8, 0.34);
            },
          });
        }
      }

      this.dragonDomeState.tickAccum += dt;
      if (this.dragonDomeState.tickAccum >= 0.28) {
        this.dragonDomeState.tickAccum = 0;
        this.applyMeleeAreaDamage(
          this.dragonDomeState.center,
          14.5,
          this.dragonDomeState.damagePerTick,
          'Scorching Downfall',
          10,
          'dragon',
        );
      }

      if (this.dragonDomeState.timer >= this.dragonDomeState.duration) {
        this.dragonDomeState.active = false;
        this.vfx.hideDragonFlameDome(this.dragonDome);
      }
    }

    // 4. Dough [C] & [F] Mochi Wheel Roll
    if (this.doughRollState.active) {
      this.doughRollState.timer += dt;
      this.doughRollState.tickAccum += dt;
      if (this.doughRollState.tickAccum >= 0.16) {
        this.doughRollState.tickAccum = 0;
        this.vfx.spawnRingWave(this.playerPos, this.doughRollState.isGiantDonut ? 0xf97316 : 0xffffff, 0.8, 5.5, 0.28);
        if (this.doughRollState.isGiantDonut) {
          this.vfx.spawnFireParticles(this.playerPos, 6, { speedMin: 3, speedMax: 9, colors: [0xfef08a, 0xf97316, 0xffffff] });
        }
        this.applyMeleeAreaDamage(
          this.playerPos,
          6.8,
          this.doughRollState.damagePerTick,
          this.doughRollState.isGiantDonut ? 'Scorching Donut' : 'Piercing Clothesline',
          14,
          'dough',
        );
      }
      if (this.doughRollState.timer >= this.doughRollState.duration) {
        this.doughRollState.active = false;
        this.syncEquippedVisuals();
      }
    }

    // 5. Leopard [C] Afterimage Assault Multi-Hop + Lava Slam
    if (this.leopardCState.active) {
      this.leopardCState.timer += dt;
      this.leopardCState.hopAccum += dt;
      if (this.leopardCState.hopIndex < 3 && this.leopardCState.hopAccum >= 0.14) {
        this.leopardCState.hopAccum = 0;
        const start = this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0));
        const lateral = new THREE.Vector3(-this.leopardCState.dir.z, 0, this.leopardCState.dir.x);
        const sideSign = this.leopardCState.hopIndex % 2 === 0 ? 1 : -1;
        const hopDest = this.playerPos
          .clone()
          .addScaledVector(this.leopardCState.dir, 6.5)
          .addScaledVector(lateral, sideSign * 3.0);
        hopDest.y = Math.max(0.5, this.getGroundY(hopDest.x, hopDest.z));
        this.vfx.spawnLeopardAfterimage(this.playerPos, this.playerYaw, 0.45);
        this.playerPos.copy(hopDest);
        this.vfx.spawnLeopardDashLightning(start, hopDest.clone().add(new THREE.Vector3(0, 1.5, 0)), 0.35);
        this.applyMeleeAreaDamage(hopDest, 7.5, this.leopardCState.damage * 0.25, 'Afterimage Assault', 6, 'leopard');
        this.leopardCState.hopIndex += 1;
      } else if (!this.leopardCState.slamDone && this.leopardCState.timer >= 0.56) {
        this.leopardCState.slamDone = true;
        this.vfx.spawnLavaCracks(this.playerPos, 14);
        this.cameraShake = Math.max(this.cameraShake, 0.4);
        soundFX.playDragonRoar();
        this.applyMeleeAreaDamage(this.playerPos, 14.5, this.leopardCState.damage * 0.65, 'Afterimage Assault', 22, 'leopard', 0, 12);
      }

      if (this.leopardCState.timer >= this.leopardCState.duration) {
        this.leopardCState.active = false;
      }
    }
  }

  private executeSahurSkill(
    key: SkillKey,
    _skillName: string,
    forward: THREE.Vector3,
    _aimDir: THREE.Vector3,
    targetPt: THREE.Vector3,
  ): void {
    const ADMIN_DMG = 9_999_999;
    if (key === 'Z') {
      // [Z] Tiếng Trống Thức Tỉnh: slam bat + 3D "TUNG! TUNG! SAHUR!" banner + 5 island-wide yellow-red drum rings
      this.attackSwingTimer = 0.42;
      soundFX.playSahurDrum();
      this.cameraShake = Math.max(this.cameraShake, 0.72);
      this.adminSaitamaPool.spawnSahurBanner(this.playerPos);
      const ringRadii = [12, 22, 32, 42, 54];
      for (let i = 0; i < ringRadii.length; i++) {
        this.vfx.spawnRingWave(
          this.playerPos.clone().add(new THREE.Vector3(0, 0.4 + i * 0.35, 0)),
          i % 2 === 0 ? 0xfacc15 : 0xef4444,
          2.0,
          ringRadii[i],
          0.55 + i * 0.12,
        );
      }
      this.applyMeleeAreaDamage(this.playerPos, 52, ADMIN_DMG, 'Tiếng Trống Thức Tỉnh', 34, 'sahur', 0, 22);
    } else if (key === 'X') {
      // [X] Sonic Bat Smash: golden lightning dash launching bosses up to the clouds + 3D shockwave
      this.attackSwingTimer = 0.38;
      const start = this.playerPos.clone().add(new THREE.Vector3(0, 2.0, 0));
      const dest = this.playerPos.clone().addScaledVector(forward, 24);
      dest.y = Math.max(this.getGroundY(dest.x, dest.z) + 0.5, this.playerPos.y);
      this.playerPos.copy(dest);
      this.nikaVfx.spawnLightningBolt(start, dest.clone().add(new THREE.Vector3(0, 2.0, 0)), 'yellow', 2.4, 0.38);
      this.vfx.spawnSphereBurst(dest, 0xfacc15, 2.5, 16, 0.55);
      this.vfx.spawnRingWave(dest, 0xef4444, 2.0, 20, 0.55);
      soundFX.playSahurDrum();
      soundFX.playSonicBoom();
      this.cameraShake = Math.max(this.cameraShake, 0.65);
      this.applyMeleeAreaDamage(dest, 18.5, ADMIN_DMG, 'Sonic Bat Smash', 28, 'sahur', 0, 44);
    } else if (key === 'C') {
      // [C] Infinite Bat Rain: sky portal drops 30 giant wooden bats -> 30 golden fire pillars
      this.adminSaitamaPool.spawnBatRain(targetPt, (x, z) => this.getGroundY(x, z));
      soundFX.playSahurDrum();
      this.cameraShake = Math.max(this.cameraShake, 0.55);
    } else if (key === 'V') {
      // [V] Thức Tỉnh Thần Trống Tối Thượng (4x giant, sun corona, 100% immunity, +500% speed)
      this.sahurAwakened = !this.sahurAwakened;
      this.isFlying = this.sahurAwakened;
      soundFX.playSahurDrum();
      this.vfx.spawnPillar(this.playerPos, 0xfacc15, 4.5, 42, 0.85);
      this.vfx.spawnRingWave(this.playerPos, 0xef4444, 2.5, 28, 0.7);
      this.syncEquippedVisuals();
      this.callbacks.onToast(
        this.sahurAwakened
          ? '🥁 THẦN TRỐNG TỐI THƯỢNG! Kích thước 4x · Bất Tử 100% · +500% Tốc Độ!'
          : 'Đã thu nhỏ về dạng Chiến Binh Sahur thường!',
        'success',
      );
    } else if (key === 'F') {
      // [F] Sonic Flash Step: instant teleport to crosshair + drum shockwave
      const originPos = this.playerPos.clone();
      this.vfx.spawnRingWave(originPos, 0xfacc15, 1.5, 12, 0.38);
      this.playerPos.set(targetPt.x, Math.max(targetPt.y + 0.8, this.getGroundY(targetPt.x, targetPt.z) + 0.8), targetPt.z);
      this.playerVel.set(0, 0, 0);
      this.vfx.spawnRingWave(this.playerPos, 0xef4444, 1.8, 16, 0.45);
      this.nikaVfx.spawnLightningBolt(
        originPos.clone().add(new THREE.Vector3(0, 2, 0)),
        this.playerPos.clone().add(new THREE.Vector3(0, 2, 0)),
        'yellow',
        1.8,
        0.3,
      );
      soundFX.playDash();
      soundFX.playSahurDrum();
      this.applyMeleeAreaDamage(this.playerPos, 15, ADMIN_DMG, 'Sonic Flash Step', 22, 'sahur', 0, 12);
    }
  }

  private executeSaitamaSkill(
    key: SkillKey,
    skillName: string,
    dmg: number,
    forward: THREE.Vector3,
    aimDir: THREE.Vector3,
    targetPt: THREE.Vector3,
  ): void {
    if (key === 'Z') {
      // [Z] Consecutive Normal Punches (2.0s red-white fist barrage)
      this.saitamaConsecutiveState = {
        active: true,
        timer: 0,
        duration: 2.0,
        tickAccum: 0,
        fistAccum: 0,
        dir: aimDir.clone(),
        damage: dmg,
      };
      soundFX.playSonicBoom();
    } else if (key === 'X') {
      // [X] Serious Side Hops (12 horizontal clones + knockback/stun shock wall)
      this.adminSaitamaPool.spawnSideHopWall(this.playerPos, forward);
      soundFX.playSonicBoom();
      this.cameraShake = Math.max(this.cameraShake, 0.55);
      const wallCenter = this.playerPos.clone().addScaledVector(forward, 9);
      this.vfx.spawnRingWave(wallCenter, 0xffffff, 2.0, 20, 0.5);
      this.applyMeleeAreaDamage(wallCenter, 20.0, dmg * 1.4, skillName, 38, 'saitama', 2.0, 10);
    } else if (key === 'C') {
      // [C] Serious Table Flip
      this.saitamaTableFlipState = {
        active: true,
        timer: 0,
        duration: 1.45,
        launched: false,
        shattered: false,
        origin: this.playerPos.clone(),
        dir: forward.clone(),
        damage: dmg,
      };
      soundFX.playSonicBoom();
      this.cameraShake = Math.max(this.cameraShake, 0.5);
    } else if (key === 'V') {
      // [V] Serious Mode (+350% all skill damage + serious face & blazing white-gold aura)
      this.saitamaSeriousMode = !this.saitamaSeriousMode;
      this.syncEquippedVisuals();
      soundFX.playSonicBoom();
      if (this.saitamaSeriousMode) {
        this.cutsceneState = {
          active: true,
          kind: 'saitama_v',
          timer: 0,
          duration: 1.15,
          label: 'CHẾ ĐỘ NGHIÊM TÚC (SERIOUS MODE)',
          sub: '+350% SÁT THƯƠNG TOÀN BỘ CHIÊU THỨC!',
          camOrbitStart: this.playerYaw,
          targetPoint: this.playerPos.clone(),
          stageFlags: 0,
          bajrangDamage: 0,
        };
        this.vfx.spawnRingWave(this.playerPos, 0xfef08a, 1.8, 16, 0.55);
        this.callbacks.onToast('😐 SERIOUS MODE! +350% Sát Thương Toàn Bộ Chiêu Thức!', 'success');
      } else {
        this.callbacks.onToast('Đã tắt Chế Độ Nghiêm Túc (Trở lại mặt ngáo).', 'info');
      }
    } else if (key === 'F') {
      // [F] Death Jump (crater launch skyward + meteor dive slam)
      this.nikaVfx.spawnSeismicCrater(this.playerPos, 11, 1.8, 10);
      this.vfx.spawnRingWave(this.playerPos, 0xffffff, 1.5, 14, 0.4);
      soundFX.playSonicBoom();
      this.saitamaDeathJumpState = {
        active: true,
        timer: 0,
        duration: 1.3,
        slammed: false,
        startPos: this.playerPos.clone(),
        targetPos: targetPt.clone(),
        damage: dmg,
      };
    } else if (key === 'U') {
      // [U] SERIOUS PUNCH (0.8s charge -> 2000m sky-splitting & sea-parting shockwave)
      this.saitamaSeriousChargeState = {
        active: true,
        timer: 0,
        duration: 0.8,
        fired: false,
        dir: aimDir.clone(),
        damage: dmg,
      };
      this.vfx.spawnRingWave(this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfef08a, 8, 1.5, 0.75);
      soundFX.playSonicBoom();
    } else if (key === 'N') {
      // [N] OMNI-DIRECTIONAL SERIOUS PUNCH (16 clones + spiderweb light trails)
      this.adminSaitamaPool.spawnOmniClones(targetPt);
      soundFX.playSeriousPunch();
      this.cameraShake = Math.max(this.cameraShake, 1.0);
      this.vfx.spawnSphereBurst(targetPt.clone().add(new THREE.Vector3(0, 2, 0)), 0xffffff, 3.0, 32, 0.75);
      this.vfx.spawnRingWave(targetPt, 0xfef08a, 3.0, 36, 0.8);
      this.applyMeleeAreaDamage(targetPt, 36, dmg * 3.8, skillName, 40, 'saitama', 0, 22);
    } else if (key === 'P') {
      // [P] DEATH PUNCH (2.5s B&W high-contrast cutscene stopping 1cm before face!)
      let deathTarget = this.playerPos.clone().addScaledVector(forward, 18);
      deathTarget.y = Math.max(this.getGroundY(deathTarget.x, deathTarget.z), 0.5);
      let bestDist = 85;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const d = e.pos.distanceTo(this.playerPos);
        if (d < bestDist) {
          bestDist = d;
          deathTarget.copy(e.pos);
        }
      }
      if (this.titanBoss.alive && this.isInTempleArena()) {
        deathTarget.copy(this.titanBoss.pos);
      } else {
        for (const sb of this.seaBeasts) {
          if (!sb.alive) continue;
          const d = sb.pos.distanceTo(this.playerPos);
          if (d < bestDist) {
            bestDist = d;
            deathTarget.copy(sb.pos);
          }
        }
      }
      soundFX.playDeathPunchCutscene();
      this.cutsceneState = {
        active: true,
        kind: 'saitama_death',
        timer: 0,
        duration: 2.5,
        label: '死 · DEATH PUNCH',
        sub: 'CÚ ĐẤM HỦY DIỆT',
        camOrbitStart: this.playerYaw,
        targetPoint: deathTarget,
        stageFlags: 0,
        bajrangDamage: dmg * 6.5,
      };
    }
  }

  private updateSaitamaSkills(dt: number, _tWorld: number): void {
    // 1. [Z] Consecutive Normal Punches
    if (this.saitamaConsecutiveState.active) {
      const sc = this.saitamaConsecutiveState;
      sc.timer += dt;
      sc.fistAccum += dt;
      sc.tickAccum += dt;
      this.attackSwingTimer = 0.16;

      if (sc.fistAccum >= 0.045) {
        sc.fistAccum = 0;
        const right = new THREE.Vector3(sc.dir.z, 0, -sc.dir.x).normalize();
        const origin = this.playerPos
          .clone()
          .add(new THREE.Vector3(0, 1.3 + Math.random() * 1.4, 0))
          .addScaledVector(right, (Math.random() - 0.5) * 3.0)
          .addScaledVector(sc.dir, 1.6);
        const isRed = Math.random() < 0.5;
        this.nikaVfx.spawnGatlingFist(
          origin,
          sc.dir,
          62,
          isRed ? 0xdc2626 : 0xffffff,
          isRed ? 0xef4444 : 0xe2e8f0,
          0xffffff,
          1.35,
          0.32,
          0xffffff,
        );
      }
      if (sc.tickAccum >= 0.18) {
        sc.tickAccum = 0;
        const hitCenter = this.playerPos.clone().addScaledVector(sc.dir, 8.5);
        this.vfx.spawnRingWave(hitCenter, 0xffffff, 0.8, 6.5, 0.24);
        this.applyMeleeAreaDamage(hitCenter, 9.5, sc.damage * 0.24, 'Consecutive Normal Punches', 6, 'saitama');
      }
      if (sc.timer >= sc.duration) {
        sc.active = false;
      }
    }

    // 2. [C] Serious Table Flip
    if (this.saitamaTableFlipState.active) {
      const tf = this.saitamaTableFlipState;
      tf.timer += dt;
      const p = THREE.MathUtils.clamp(tf.timer / tf.duration, 0, 1);
      if (p < 0.52) {
        if (!tf.launched) {
          tf.launched = true;
          this.nikaVfx.spawnSeismicCrater(tf.origin, 18, 2.2, 16);
          this.applyMeleeAreaDamage(tf.origin.clone().addScaledVector(tf.dir, 6), 16, tf.damage * 0.5, 'Serious Table Flip', 10, 'saitama', 0, 32);
        }
        const liftY = tf.origin.y + Math.sin((p / 0.52) * Math.PI * 0.5) * 26;
        const slabPos = tf.origin.clone().addScaledVector(tf.dir, 6).setY(liftY);
        this.adminSaitamaPool.showTableSlab(slabPos, p * 2.2, p * 0.9);
        this.playerPos.set(tf.origin.x, liftY + 6, tf.origin.z);
      } else {
        if (!tf.shattered) {
          tf.shattered = true;
          const shatterPos = tf.origin.clone().addScaledVector(tf.dir, 6).setY(tf.origin.y + 26);
          this.adminSaitamaPool.shatterTableSlab(shatterPos);
          soundFX.playSeriousPunch();
          this.cameraShake = Math.max(this.cameraShake, 0.85);
          this.vfx.spawnSphereBurst(shatterPos, 0xffffff, 2.8, 22, 0.55);
          this.applyMeleeAreaDamage(tf.origin.clone().addScaledVector(tf.dir, 8), 24, tf.damage * 1.9, 'Serious Table Flip', 32, 'saitama', 0, 18);
        }
      }
      if (p >= 1) {
        tf.active = false;
      }
    }

    // 3. [U] Serious Punch 0.8s Charge -> 2000m Shockwave Beam
    if (this.saitamaSeriousChargeState.active) {
      const sp = this.saitamaSeriousChargeState;
      sp.timer += dt;
      this.playerRig.rightArmPivot.rotation.x = -0.35;
      if (sp.timer >= sp.duration && !sp.fired) {
        sp.fired = true;
        sp.active = false;
        const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(sp.dir, 2.0);
        this.adminSaitamaPool.spawnSeriousPunchBeam(origin, sp.dir);
        soundFX.playSeriousPunch();
        this.cameraShake = Math.max(this.cameraShake, 1.25);
        this.cloudBlowAwayTimer = 4.5;
        // Sweep colossal shockwave corridor along 240m in front
        for (let step = 12; step <= 240; step += 28) {
          const hitPt = origin.clone().addScaledVector(sp.dir, step);
          this.applyMeleeAreaDamage(hitPt, 26, sp.damage * 2.6, 'SERIOUS PUNCH', 48, 'saitama', 0, 20);
        }
      }
    }

    // 4. [F] Death Jump Meteor Dive
    if (this.saitamaDeathJumpState.active) {
      const dj = this.saitamaDeathJumpState;
      dj.timer += dt;
      const p = THREE.MathUtils.clamp(dj.timer / dj.duration, 0, 1);
      this.playerPos.lerpVectors(dj.startPos, dj.targetPos, p);
      this.playerPos.y += Math.sin(p * Math.PI) * 38;
      if (p >= 1 && !dj.slammed) {
        dj.slammed = true;
        dj.active = false;
        this.playerPos.copy(dj.targetPos);
        this.nikaVfx.spawnSeismicCrater(dj.targetPos, 20, 2.8, 18);
        this.vfx.spawnRingWave(dj.targetPos, 0xffffff, 2.2, 24, 0.55);
        soundFX.playSeriousPunch();
        this.cameraShake = Math.max(this.cameraShake, 0.75);
        this.applyMeleeAreaDamage(dj.targetPos, 21, dj.damage * 1.6, 'Death Jump', 32, 'saitama', 0, 16);
      }
    }
  }

  private getBotCombatCallbacks(): BotCombatCallbacks {
    return {
      groundHeightAt: (x, z) => this.getGroundY(x, z),
      getPlayerPos: () => this.playerPos,
      isPlayerTargetable: () => !this.modalOpen && !this.cutsceneState.active && !this.sahurAwakened,
      getAllyTargets: () => {
        const list: BotExternalTarget[] = [];
        for (const e of this.enemies) {
          if (!e.alive) continue;
          list.push({
            id: e.id,
            pos: e.pos.clone().add(new THREE.Vector3(0, 1.4 * e.def.scale, 0)),
            radius: e.def.scale * 1.4,
            height: e.def.scale * 2.6,
            isBoss: e.def.isBoss,
            kind: 'enemy',
            ref: e,
          });
        }
        for (const sb of this.seaBeasts) {
          if (!sb.alive) continue;
          list.push({
            id: sb.id,
            pos: sb.pos.clone().add(new THREE.Vector3(0, 12, 0)),
            radius: 11,
            height: 28,
            isBoss: true,
            kind: 'seabeast',
            ref: sb,
          });
        }
        if (this.titanBoss.alive && this.isInTempleArena()) {
          list.push({
            id: 'titan_boss',
            pos: this.titanBoss.pos.clone().add(new THREE.Vector3(0, 40, 0)),
            radius: 26,
            height: 180,
            isBoss: true,
            kind: 'titan',
          });
        }
        if (this.krakenBoss.alive) {
          list.push({
            id: 'kraken_boss',
            pos: this.krakenBoss.pos.clone().add(new THREE.Vector3(0, 115, 0)),
            radius: 34,
            height: 300,
            isBoss: true,
            kind: 'kraken',
          });
        }
        return list;
      },
      damageExternalTarget: (target, dmg, hitPos, knockback) => {
        const mKey = this.getActiveMasteryKey();
        if (target.kind === 'enemy' && target.ref) {
          this.damageEnemy(target.ref as EnemyInstance, dmg, knockback, hitPos, mKey);
        } else if (target.kind === 'seabeast' && target.ref) {
          this.damageSeaBeast(target.ref as SeaBeastInstance, dmg, mKey);
        } else if (target.kind === 'titan') {
          this.damageTitanBoss(dmg, hitPos, mKey);
        } else if (target.kind === 'kraken') {
          this.damageKrakenBoss(dmg, hitPos, mKey);
        }
      },
      damagePlayer: (dmg, sourcePos) => this.damagePlayer(dmg, sourcePos),
      emitFloatingText: (worldPos, text, color, isCrit) =>
        this.emitFloatingText(worldPos, text, color, isCrit),
      onBotDefeated: (botType) => {
        this.callbacks.onBotDefeated?.(botType);
      },
    };
  }

  private pullEnemiesToward(center: THREE.Vector3, radius: number, factor = 0.65): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines') continue;
      const dx = center.x - enemy.pos.x;
      const dz = center.z - enemy.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 1.2 && d <= radius + enemy.def.scale) {
        const pull = enemy.def.isBoss ? factor * 0.35 : factor;
        enemy.pos.x += dx * pull;
        enemy.pos.z += dz * pull;
      }
    }
  }

  private getActiveMasteryKey(): MasteryKey {
    if (this.hotbarSlot === 2) {
      return this.saveData.equippedGun ?? 'basic_combat';
    }
    if (this.hotbarSlot === 3 && this.saveData.equippedMelee) {
      return this.saveData.equippedMelee;
    }
    if (this.hotbarSlot === 4 && this.saveData.equippedSword) {
      return this.saveData.equippedSword;
    }
    return this.saveData.equippedFruit ?? 'basic_combat';
  }

  private applyMeleeAreaDamage(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    _skillName: string,
    knockback: number,
    masteryKey: MasteryKey,
    freezeDuration = 0,
    knockup = 0,
    isM1 = false,
    isAftershockProc = false,
  ): boolean {
    let hitAny = false;
    const verticalTol =
      this.gomuGear >= 5 || this.activeBeastForm === 'buddha' || this.activeBeastForm === 'dragon'
        ? 18.0
        : 10.5;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines') continue;
      const d = Math.hypot(enemy.pos.x - center.x, enemy.pos.z - center.z);
      const dy = Math.abs(enemy.pos.y - center.y);
      if (d <= radius + enemy.def.scale && dy <= verticalTol) {
        this.damageEnemy(enemy, damage, knockback, center, masteryKey, freezeDuration, knockup, isM1, isAftershockProc);
        hitAny = true;
      }
    }
    for (const sb of this.seaBeasts) {
      if (!sb.alive) continue;
      const d = Math.hypot(sb.pos.x - center.x, sb.pos.z - center.z);
      if (d <= radius + 11.5 && Math.abs(center.y - sb.pos.y) <= 32) {
        this.damageSeaBeast(sb, damage, masteryKey, isAftershockProc);
        hitAny = true;
      }
    }
    if (this.titanBoss.alive && this.isTitanHit(center, radius)) {
      this.damageTitanBoss(damage, center, masteryKey, isAftershockProc);
      hitAny = true;
    }
    if (this.krakenBoss.alive && this.isKrakenHit(center, radius)) {
      this.damageKrakenBoss(damage, center, masteryKey, isAftershockProc);
      hitAny = true;
    }
    if (this.botSystem) {
      const botCb = this.getBotCombatCallbacks();
      for (const bt of this.botSystem.getTargetsForPlayer()) {
        const d = Math.hypot(bt.pos.x - center.x, bt.pos.z - center.z);
        const dy = Math.abs(bt.pos.y - center.y);
        if (d <= radius + bt.radius && dy <= verticalTol + bt.height) {
          this.botSystem.damageBot(bt.id, damage, knockback, center, knockup, botCb);
          hitAny = true;
        }
      }
    }
    if (hitAny) soundFX.playHit();
    return hitAny;
  }

  private isTitanHit(center: THREE.Vector3, radius: number): boolean {
    if (!this.titanBoss.alive) return false;
    const d = Math.hypot(this.titanBoss.pos.x - center.x, this.titanBoss.pos.z - center.z);
    return (
      d <= radius + 24 &&
      center.y >= this.titanBoss.pos.y - 12 &&
      center.y <= this.titanBoss.pos.y + 225
    );
  }

  private isKrakenHit(center: THREE.Vector3, radius: number): boolean {
    if (!this.krakenBoss.alive) return false;
    const d = Math.hypot(this.krakenBoss.pos.x - center.x, this.krakenBoss.pos.z - center.z);
    return (
      d <= radius + 38 &&
      center.y >= this.krakenBoss.pos.y - 12 &&
      center.y <= this.krakenBoss.pos.y + 335
    );
  }

  private damageKrakenBoss(
    rawDmg: number,
    hitPos: THREE.Vector3,
    masteryKey: MasteryKey,
    isAftershockProc = false,
  ): void {
    if (!this.krakenBoss.alive) return;
    // 95% base damage reduction (0.05x), or 88% DR (0.12x) if armor break active
    const armorMult = this.krakenBoss.armorBreakTimer > 0 ? 0.12 : 0.05;
    let effectiveDmg = rawDmg * armorMult;

    // Cap excessive damage from Sahur/Saitama/one-hit tools to 500k-1.5M HP
    if (masteryKey === 'sahur' || masteryKey === 'saitama' || rawDmg >= 500_000) {
      effectiveDmg = 500_000 + Math.random() * 1_000_000;
    }

    const isCrit = Math.random() < 0.18;
    const finalDmg = Math.max(1, Math.round(effectiveDmg * (isCrit ? 1.35 : 1)));
    this.krakenBoss.hp = Math.max(0, this.krakenBoss.hp - finalDmg);
    if (this.pendingLifestealRatio > 0) {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * this.pendingLifestealRatio);
    }
    if (this.pendingArmorBreakSec > 0) {
      this.krakenBoss.armorBreakTimer = Math.max(
        this.krakenBoss.armorBreakTimer,
        this.pendingArmorBreakSec,
      );
    }

    const textPos = new THREE.Vector3(
      hitPos.x + (Math.random() - 0.5) * 8,
      Math.max(12, Math.min(185, hitPos.y + 12)),
      hitPos.z + (Math.random() - 0.5) * 8,
    );
    this.emitFloatingText(
      textPos,
      isCrit ? `CRIT -${finalDmg.toLocaleString()}` : `-${finalDmg.toLocaleString()}`,
      isCrit ? '#f43f5e' : '#ec4899',
      isCrit,
    );

    if (this.saveData.equippedFruit === 'gomu' && this.gomuGear < 5) {
      this.gomuFury = Math.min(this.maxGomuFury, this.gomuFury + 6);
    }

    this.onPlayerDealtHitV4Effects(hitPos, finalDmg, masteryKey, isAftershockProc);

    this.callbacks.onReward({
      exp: 0,
      beli: 0,
      masteryKey,
      masteryExp: 85,
    });

    if (this.krakenBoss.hp <= 0) {
      this.krakenBoss.alive = false;
      this.krakenBoss.respawnTimer = 0;
      if (this.krakenRig) {
        this.krakenRig.root.visible = false;
      }
      this.krakenAttackPool.reset();
      if (!this.seaEventActive) {
        this.skyUniforms.uCrimsonMix.value = 0;
        this.scene.background = new THREE.Color(0x3a2a5d);
        this.applySettings(this.settings);
      }
      this.vfx.spawnSphereBurst(this.krakenBoss.pos.clone().add(new THREE.Vector3(0, 85, 0)), 0xec4899, 12.0, 95, 1.4);
      this.vfx.spawnRingWave(this.krakenBoss.pos, 0x00f0ff, 8.0, 110, 1.3);
      soundFX.playKrakenRoar();
      soundFX.playLevelUp();
      this.callbacks.onKrakenBossDefeated?.();
    }
  }

  private onPlayerDealtHitV4Effects(hitPos: THREE.Vector3, finalDmg: number, masteryKey: MasteryKey, isAftershockProc: boolean): void {
    // Charge V4 Awakening Fury when unlocked & not active
    if (this.saveData.v4Unlocked && this.v4ActiveRemaining <= 0) {
      this.v4Fury = Math.min(this.maxV4Fury, this.v4Fury + 6.5);
    }

    if (this.v4ActiveRemaining <= 0) return;

    // Ghoul V4: 35% lifesteal on ALL attacks
    if (this.saveData.race === 'ghoul') {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * 0.35);
    }

    // Shark V4: refill Water Shield on hits + Whirlpool burst
    if (this.saveData.race === 'shark' && this.v4WaterMaxShield > 0) {
      this.v4WaterShield = Math.min(this.v4WaterMaxShield, this.v4WaterShield + this.v4WaterMaxShield * 0.05);
      if (!isAftershockProc) {
        this.vfx.spawnRingWave(hitPos, 0x22d3ee, 1.0, 6.5, 0.32);
      }
    }

    // Cyborg V4: Purple EMP Aftershock blast on every M1 & skill hit!
    if (this.saveData.race === 'cyborg' && !isAftershockProc) {
      this.v4WorldPool?.spawnEmpAftershock(hitPos, 10.5);
      this.applyMeleeAreaDamage(
        hitPos,
        10.5,
        finalDmg * 0.35,
        'Aftershock EMP',
        6,
        masteryKey,
        0,
        0,
        false,
        true,
      );
    }
  }

  private damageTitanBoss(
    rawDmg: number,
    hitPos: THREE.Vector3,
    masteryKey: MasteryKey,
    isAftershockProc = false,
  ): void {
    if (!this.titanBoss.alive) return;
    if (this.titanArmorBreakTimer > 0) {
      rawDmg *= 1.5;
    }
    const isCrit = Math.random() < 0.18;
    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? 1.35 : 1)));
    this.titanBoss.hp = Math.max(0, this.titanBoss.hp - finalDmg);
    if (this.pendingLifestealRatio > 0) {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * this.pendingLifestealRatio);
    }
    if (this.pendingArmorBreakSec > 0) {
      this.titanArmorBreakTimer = Math.max(this.titanArmorBreakTimer, this.pendingArmorBreakSec);
    }

    const textPos = new THREE.Vector3(
      hitPos.x + (Math.random() - 0.5) * 6,
      Math.max(TEMPLE_POS.y + 8, Math.min(TEMPLE_POS.y + 85, hitPos.y + 6)),
      hitPos.z + (Math.random() - 0.5) * 6,
    );
    this.emitFloatingText(
      textPos,
      isCrit ? `CRIT -${finalDmg.toLocaleString()}` : `-${finalDmg.toLocaleString()}`,
      isCrit ? '#facc15' : '#fef08a',
      isCrit,
    );

    if (this.saveData.equippedFruit === 'gomu' && this.gomuGear < 5) {
      this.gomuFury = Math.min(this.maxGomuFury, this.gomuFury + 6);
    } else if (this.saveData.equippedFruit === 'kitsune') {
      this.kitsuneTails = Math.min(9, this.kitsuneTails + 1);
    }

    this.onPlayerDealtHitV4Effects(hitPos, finalDmg, masteryKey, isAftershockProc);

    this.callbacks.onReward({
      exp: 0,
      beli: 0,
      masteryKey,
      masteryExp: 65,
    });

    if (this.titanBoss.hp <= 0) {
      this.titanBoss.alive = false;
      this.titanBoss.respawnTimer = 15.0;
      this.titanBossRig.root.visible = false;
      this.titanAttackPool.reset();
      this.vfx.spawnSphereBurst(this.titanBoss.pos.clone().add(new THREE.Vector3(0, 45, 0)), 0xfacc15, 6.0, 52, 1.1);
      this.vfx.spawnRingWave(this.titanBoss.pos, 0xef4444, 5.0, 60, 1.0);
      soundFX.playBajrangSlam();
      soundFX.playLevelUp();
      this.callbacks.onTitanBossDefeated?.();
    }
  }

  private damageSeaBeast(
    sb: SeaBeastInstance,
    rawDmg: number,
    masteryKey: MasteryKey,
    isAftershockProc = false,
  ): void {
    if (!sb.alive) return;
    const isCrit = Math.random() < 0.16;
    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? 1.35 : 1)));
    sb.hp = Math.max(0, sb.hp - finalDmg);
    sb.jawOpen = Math.min(1, sb.jawOpen + 0.35);
    if (this.pendingLifestealRatio > 0) {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * this.pendingLifestealRatio);
    }

    this.emitFloatingText(
      sb.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 18, (Math.random() - 0.5) * 4)),
      isCrit ? `CRIT -${finalDmg.toLocaleString()}` : `-${finalDmg.toLocaleString()}`,
      isCrit ? '#facc15' : '#38bdf8',
      isCrit,
    );

    if (this.saveData.equippedFruit === 'gomu' && this.gomuGear < 5) {
      this.gomuFury = Math.min(this.maxGomuFury, this.gomuFury + 6);
    } else if (this.saveData.equippedFruit === 'kitsune') {
      this.kitsuneTails = Math.min(9, this.kitsuneTails + 1);
    }

    this.onPlayerDealtHitV4Effects(sb.pos.clone().add(new THREE.Vector3(0, 8, 0)), finalDmg, masteryKey, isAftershockProc);

    this.callbacks.onReward({
      exp: 0,
      beli: 0,
      masteryKey,
      masteryExp: 45,
    });

    if (sb.hp <= 0) {
      sb.alive = false;
      this.scene.remove(sb.rig.root);
      this.vfx.spawnSphereBurst(sb.pos.clone().add(new THREE.Vector3(0, 10, 0)), 0x38bdf8, 3.0, 22, 0.8);
      this.vfx.spawnRingWave(sb.pos, 0xfacc15, 3.0, 24, 0.85);
      soundFX.playDragonRoar();

      if (this.seaBeasts.every((b) => !b.alive)) {
        this.clearSeaBeasts();
        this.callbacks.onSeaEventVictory?.();
      } else {
        this.callbacks.onToast(`Đã hạ gục ${sb.name}!`, 'success');
      }
    }
  }

  private damageEnemy(
    enemy: EnemyInstance,
    rawDmg: number,
    knockback: number,
    sourcePos: THREE.Vector3,
    masteryKey: MasteryKey,
    freezeDuration = 0,
    knockup = 0,
    isM1 = false,
    isAftershockProc = false,
  ): void {
    if (!enemy.alive) return;
    if (this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines') return;

    if (enemy.armorBreakTimer > 0) {
      rawDmg *= 1.5;
    }

    const isCrit = Math.random() < 0.14;
    const prevHp = enemy.hp;
    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? 1.35 : 1)));
    enemy.hp -= finalDmg;

    if (this.pendingLifestealRatio > 0) {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * this.pendingLifestealRatio);
    }
    if (this.pendingArmorBreakSec > 0) {
      enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, this.pendingArmorBreakSec);
    }
    if (this.pendingKneelSec > 0) {
      enemy.kneelTimer = Math.max(enemy.kneelTimer, this.pendingKneelSec);
    }

    if (isM1 && this.saveData.race === 'ghoul' && this.saveData.raceTier >= 2 && this.v4ActiveRemaining <= 0) {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * 0.15);
    } else if (masteryKey === 'soul_guitar') {
      this.hp = Math.min(this.maxHp, this.hp + finalDmg * 0.08);
    }

    if (this.saveData.equippedFruit === 'gomu' && this.gomuGear < 5) {
      this.gomuFury = Math.min(this.maxGomuFury, this.gomuFury + 8);
    } else if (this.saveData.equippedFruit === 'kitsune') {
      this.kitsuneTailHits += 1;
      if (this.kitsuneTailHits >= 2) {
        this.kitsuneTailHits = 0;
        this.kitsuneTails = Math.min(9, this.kitsuneTails + 1);
      }
    }

    if (freezeDuration > 0) {
      enemy.frozenTimer = Math.max(enemy.frozenTimer, freezeDuration);
      enemy.rig.iceCage.visible = true;
    }

    // Shark V4 Whirlpool 50% slow on hit
    if (this.v4ActiveRemaining > 0 && this.saveData.race === 'shark') {
      enemy.slowTimer = Math.max(enemy.slowTimer, 2.5);
    }

    this.onPlayerDealtHitV4Effects(enemy.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), finalDmg, masteryKey, isAftershockProc);

    _v1.subVectors(enemy.pos, sourcePos);
    _v1.y = 0;
    if (_v1.lengthSq() > 0.001) {
      _v1.normalize();
      const kbResist = enemy.def.isBoss ? 0.25 : 1.0;
      enemy.vel.x += _v1.x * knockback * kbResist;
      enemy.vel.z += _v1.z * knockback * kbResist;
    }
    if (knockup > 0) {
      const upResist = enemy.def.isBoss ? 0.45 : 1.0;
      enemy.velY = Math.max(enemy.velY, knockup * upResist);
    }

    const worldLabelPos = enemy.pos.clone().add(new THREE.Vector3(0, 3.2 * enemy.def.scale, 0));
    this.emitFloatingText(
      worldLabelPos,
      isCrit ? `CRIT -${finalDmg}` : `-${finalDmg}`,
      isCrit ? '#facc15' : this.gomuGear >= 5 ? '#e9d5ff' : '#ffffff',
      isCrit,
    );

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.alive = false;
      enemy.respawnTimer = enemy.isRaidMob ? 999999 : enemy.def.isBoss ? 18 : 7.5;
      enemy.rig.root.visible = false;
      enemy.rig.iceCage.visible = false;
      this.vfx.spawnSphereBurst(enemy.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xf8fafc, 0.8, 3.5, 0.35);

      const wasLowHpKill =
        this.hp <= this.maxHp * 0.30 || prevHp <= enemy.def.maxHp * 0.30;
      const inImpelGloom = Math.hypot(enemy.pos.x - 280, enemy.pos.z - 635) < 95;
      const isNightKill = this.skyUniforms.uNightMix.value > 0.25 || inImpelGloom;

      this.callbacks.onReward({
        exp: enemy.def.expReward,
        beli: enemy.def.beliReward,
        masteryKey,
        masteryExp: enemy.def.masteryReward,
        killedEnemyTypeId: enemy.def.id,
        isBossKill: enemy.def.isBoss,
      });
      this.callbacks.onEnemyKillMeta?.({
        enemyTypeId: enemy.def.id,
        isBoss: Boolean(enemy.def.isBoss),
        wasLowHpKill,
        isNightKill,
        isRaidMob: Boolean(enemy.isRaidMob),
      });
    } else {
      this.callbacks.onReward({
        exp: 0,
        beli: 0,
        masteryKey,
        masteryExp: Math.max(3, Math.round(enemy.def.masteryReward * 0.15)),
      });
    }
  }

  private emitFloatingText(worldPos: THREE.Vector3, text: string, color: string, isCrit = false): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    _proj.copy(worldPos).project(this.camera);
    if (_proj.z > 1) return;
    const x = (_proj.x * 0.5 + 0.5) * width;
    const y = (-_proj.y * 0.5 + 0.5) * height;
    this.callbacks.onFloatingDamage({
      id: this.dmgIdCounter++,
      text,
      x,
      y,
      color,
      isCrit,
    });
  }

  private damagePlayer(amount: number, attackerPos: THREE.Vector3): void {
    if (this.cutsceneState.active) return;
    if (this.isAdminGodMode() || (this.saveData.equippedFruit === 'sahur' && this.sahurAwakened)) {
      this.hp = this.maxHp;
      this.vfx.spawnRingWave(this.playerPos, 0xfacc15, 0.8, 4.2, 0.25);
      this.emitFloatingText(
        this.playerPos.clone().add(new THREE.Vector3(0, 4.5, 0)),
        this.isAdminGodMode() ? 'GOD MODE · MIỄN NHIỄM!' : 'ADMIN MIỄN NHIỄM!',
        '#fde047',
        true,
      );
      return;
    }

    if (this.kenActive && this.kenDodges > 0) {
      this.kenDodges -= 1;
      this.kenRechargeTimer = 0;
      soundFX.playDodge();
      const side = new THREE.Vector3(
        -(attackerPos.z - this.playerPos.z),
        0,
        attackerPos.x - this.playerPos.x,
      ).normalize();
      this.playerPos.addScaledVector(side, 2.8);
      this.vfx.spawnRingWave(this.playerPos, 0xc084fc, 0.6, 3.2, 0.3);
      this.emitFloatingText(this.playerPos.clone().add(new THREE.Vector3(0, 3.2, 0)), 'NÉ ĐÒN!', '#38bdf8', true);
      return;
    }

    if (this.saveData.v4Unlocked && this.v4ActiveRemaining <= 0) {
      this.v4Fury = Math.min(this.maxV4Fury, this.v4Fury + 9.5);
    }

    let mult = 1.0;
    if (this.gomuGear === 404) mult *= 0.15; // Gear 404: 85% damage reduction!
    else if (this.gomuGear === 6) mult *= 0.2; // Secret Form Gear 6: 80% damage reduction!
    else if (this.gomuGear === 5) mult *= 0.35; // Gear 5 Nika: 65% damage reduction!
    if (this.activeBeastForm === 'buddha') mult *= 0.45;
    else if (this.activeBeastForm === 'dragon') mult *= 0.6;
    else if (this.activeBeastForm === 'kitsune') mult *= 0.8;
    if (this.saveData.faction === 'marines') mult *= 0.85;
    if (this.raceActiveRemaining > 0) {
      if (this.saveData.race === 'shark') mult *= 0.2;
      else if (this.saveData.race === 'cyborg') mult *= 0.7;
      else if (this.saveData.race === 'angel') mult *= 0.85;
    }

    let dmg = Math.max(1, Math.round(amount * mult));

    // Shark V4 Leviathan Armor: Water Shield absorbs 85% incoming damage!
    if (this.v4ActiveRemaining > 0 && this.saveData.race === 'shark' && this.v4WaterShield > 0) {
      const absorbDesired = Math.round(dmg * 0.85);
      const absorbed = Math.min(this.v4WaterShield, absorbDesired);
      this.v4WaterShield -= absorbed;
      dmg = Math.max(1, dmg - absorbed);
      this.vfx.spawnRingWave(this.playerPos, 0x22d3ee, 1.2, 4.5, 0.25);
    }

    this.hp -= dmg;

    // Cyborg V4 converts 30% incoming damage to Energy (base Cyborg V2+ converts 20%)
    if (this.saveData.race === 'cyborg' && this.saveData.raceTier >= 2) {
      const ratio = this.v4ActiveRemaining > 0 ? 0.3 : 0.2;
      this.energy = Math.min(this.maxEnergy, this.energy + amount * ratio);
    }

    soundFX.playHit();
    this.emitFloatingText(this.playerPos.clone().add(new THREE.Vector3(0, 3.0, 0)), `-${dmg}`, '#ef4444', false);

    if (this.hp <= 0) {
      if (this.seaEventActive) {
        this.clearSeaBeasts();
      }
      if (this.raidState.active) {
        this.callbacks.onToast('Bạn đã bị hạ gục trong Raid! Đưa về Đảo Trung Tâm.', 'warn');
        this.exitRaid();
        this.hp = this.maxHp;
        this.energy = this.maxEnergy;
        return;
      }
      const isl = getNearestIsland(this.playerPos.x, this.playerPos.z);
      const h = this.getGroundY(isl.spawnX, isl.spawnZ);
      this.v4ActiveRemaining = 0;
      this.v4WaterShield = 0;
      this.recomputeStats(true);
      this.isInBoat = false;
      this.resetAllFruitStates();
      this.syncEquippedVisuals();
      this.applySettings(this.settings);
      this.playerPos.set(isl.spawnX, Math.max(1.5, h), isl.spawnZ);
      this.playerVel.set(0, 0, 0);
      this.skyJumpsLeft = this.maxSkyJumps;
      this.callbacks.onPlayerDied();
      this.callbacks.onToast(`Bạn đã bị hạ gục! Hồi sinh tại ${isl.name}.`, 'warn');
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.update(dt);
      if (this.composer && this.bloomPass?.enabled && !this.isSoftwareGl) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    if (this.paused) return;

    if (this.impactFrameTimer > 0) {
      this.impactFrameTimer = Math.max(0, this.impactFrameTimer - dt);
    }
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.updateCamera(dt);
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.03) {
        this.hudSyncAccum = 0;
        this.emitHudState();
      }
      return;
    }

    this.waterUniforms.uTime.value += dt;
    const tWorld = this.waterUniforms.uTime.value;

    // Natural Day/Night Cycle (140s Day / 100s Night) + Gear 5/6/404 Dark Sky Override
    this.worldDayClock = (this.worldDayClock + dt) % (this.dayDurationSec + this.nightDurationSec);
    const naturalNight = this.worldDayClock >= this.dayDurationSec;
    this.isNightTimeState = naturalNight;

    // Update Mystic Flowers (Red = Daytime, Blue = Nighttime) & 12 Respawning Treasure Chests
    for (const fl of this.flowerPickups) {
      const timeOk = fl.kind === 'red' ? !naturalNight : naturalNight;
      const alreadyOwned =
        fl.kind === 'red' ? this.saveData.unlockProgress.redFlower : this.saveData.unlockProgress.blueFlower;
      const visible = timeOk && this.saveData.raceTier === 1 && !alreadyOwned;
      fl.group.visible = visible;
      if (visible) {
        fl.group.rotation.y += dt * 1.6;
        fl.group.position.y = fl.pos.y + Math.sin(tWorld * 2.6) * 0.18;
        if (
          !this.isInBoat &&
          Math.hypot(this.playerPos.x - fl.pos.x, this.playerPos.z - fl.pos.z) < 4.5 &&
          Math.abs(this.playerPos.y - fl.pos.y) < 6
        ) {
          this.vfx.spawnRingWave(fl.pos, fl.kind === 'red' ? 0xef4444 : 0x38bdf8, 0.8, 5.5, 0.45);
          soundFX.playLevelUp();
          this.callbacks.onCollectFlower?.(fl.kind);
        }
      }
    }
    for (const ch of this.chestPickups) {
      if (ch.respawnTimer > 0) {
        ch.respawnTimer = Math.max(0, ch.respawnTimer - dt);
        ch.group.visible = ch.respawnTimer <= 0;
      } else if (
        !this.isInBoat &&
        Math.hypot(this.playerPos.x - ch.pos.x, this.playerPos.z - ch.pos.z) < 4.2 &&
        Math.abs(this.playerPos.y - ch.pos.y) < 6
      ) {
        ch.respawnTimer = 45;
        ch.group.visible = false;
        this.vfx.spawnRingWave(ch.pos, 0xfacc15, 0.7, 5.0, 0.4);
        soundFX.playLevelUp();
        this.emitFloatingText(ch.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `+${ch.beliReward} Beli`, '#facc15', true);
        this.callbacks.onCollectChest?.(ch.beliReward);
      }
    }

    // Smooth Sky Night Mix & Lighting for Gear 5, Gear 6 & Gear 404 Nika + Natural Night
    const wantNight =
      naturalNight ||
      this.gomuGear >= 5 ||
      (this.cutsceneState.active &&
        (this.cutsceneState.kind === 'g5' ||
          this.cutsceneState.kind === 'g6' ||
          this.cutsceneState.kind === 'g6_storm' ||
          this.cutsceneState.kind === 'g404' ||
          this.cutsceneState.kind === 'g404_hack'));
    this.skyUniforms.uNightMix.value = THREE.MathUtils.damp(
      this.skyUniforms.uNightMix.value,
      wantNight ? 1 : 0,
      2.2,
      dt,
    );
    const nMix = this.skyUniforms.uNightMix.value;
    if (this.hemiLight) {
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.72, 0.56, nMix);
    }
    if (this.ambientLight) {
      this.ambientLight.intensity = THREE.MathUtils.lerp(0.16, 0.12, nMix);
    }
    if (this.sunLight) {
      this.sunLight.intensity = THREE.MathUtils.lerp(0.8, 0.68, nMix);
    }

    // Animate ocean caustics, shore foam, flags, clouds, gears, torch flames & floating motes
    if (this.waterTex) {
      this.waterTex.offset.x = (tWorld * 0.032) % 1;
      this.waterTex.offset.y = (tWorld * 0.022) % 1;
    }
    if (this.shoreFoamTex) {
      this.shoreFoamTex.offset.x = (tWorld * 0.045) % 1;
    }
    for (let i = 0; i < this.shoreFoamRings.length; i++) {
      const surge = 1 + Math.sin(tWorld * 1.85 + i * 1.1) * 0.024;
      this.shoreFoamRings[i].scale.set(surge, surge, 1);
    }
    for (let i = 0; i < this.worldFlags.length; i++) {
      this.worldFlags[i].rotation.y = Math.sin(tWorld * 4.2 + i) * 0.24;
      this.worldFlags[i].rotation.z = Math.cos(tWorld * 3.1 + i) * 0.06;
    }
    if (this.mooredShip) {
      this.mooredShip.position.y = 0.14 + Math.sin(tWorld * 2.0) * 0.16;
      this.mooredShip.rotation.z = Math.sin(tWorld * 1.5) * 0.035;
    }
    if (this.skyClouds) {
      if (this.cloudBlowAwayTimer > 0) {
        this.cloudBlowAwayTimer = Math.max(0, this.cloudBlowAwayTimer - dt);
        this.skyClouds.children.forEach((cg) => {
          const dx = cg.position.x - this.playerPos.x;
          const dz = cg.position.z - this.playerPos.z;
          const len = Math.max(1, Math.hypot(dx, dz));
          cg.position.x += (dx / len) * 95 * dt;
          cg.position.z += (dz / len) * 95 * dt;
        });
      } else {
        this.skyClouds.children.forEach((cg) => {
          const spd = (cg.userData.speed as number) ?? 2.0;
          cg.position.x += spd * dt;
          if (cg.position.x > 460) cg.position.x = -460;
        });
      }
    }
    for (let i = 0; i < this.snowCrystals.length; i++) {
      this.snowCrystals[i].rotation.y += dt * 0.8;
    }
    for (let i = 0; i < this.worldGears.length; i++) {
      this.worldGears[i].rotation.z += dt * (i % 2 === 0 ? 0.65 : -0.65);
    }

    if (this.motePosAttr && this.moteBasePositions) {
      const arr = this.motePosAttr.array as Float32Array;
      const base = this.moteBasePositions;
      const count = arr.length / 3;
      const anchorX = this.playerPos.x;
      const anchorY = this.playerPos.y;
      const anchorZ = this.playerPos.z;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        arr[idx] = anchorX + base[idx] + Math.sin(tWorld * 0.85 + i * 0.6) * 2.4;
        arr[idx + 1] = anchorY + base[idx + 1] + Math.cos(tWorld * 1.1 + i * 0.9) * 1.6;
        arr[idx + 2] = anchorZ + base[idx + 2] + Math.cos(tWorld * 0.75 + i * 0.5) * 2.4;
      }
      this.motePosAttr.needsUpdate = true;
    }

    // Animate Forgotten Island Chained Gravity Man, Floating Rocks & Deep Purple-Black Gravity Aura
    if (this.forgottenGravity) {
      const fg = this.forgottenGravity;
      fg.manGroup.position.y = 1.45 + Math.sin(tWorld * 1.4) * 0.1;
      const auraPulse = 1.0 + Math.sin(tWorld * 3.1) * 0.14;
      fg.auraSphere.scale.setScalar(auraPulse);
      for (let i = 0; i < fg.auraRings.length; i++) {
        const ring = fg.auraRings[i];
        ring.rotation.z += dt * (i % 2 === 0 ? 1.15 : -0.95);
        ring.scale.setScalar(0.95 + Math.sin(tWorld * 2.5 + i * 1.3) * 0.12);
      }
      for (let i = 0; i < fg.floatingRocks.length; i++) {
        const rock = fg.floatingRocks[i];
        const ph = ((rock.userData.phase as number) || 0) + tWorld * 0.55;
        const dist = (rock.userData.dist as number) || 2.0;
        const baseY = (rock.userData.baseY as number) || 1.5;
        rock.position.x = Math.cos(ph) * dist;
        rock.position.z = Math.sin(ph) * dist;
        rock.position.y = baseY + Math.sin(tWorld * 1.8 + i) * 0.28;
        rock.rotation.x += dt * 0.7;
        rock.rotation.y += dt * 0.9;
      }
      fg.mistGroup.rotation.y += dt * 0.04;
    }

    // Animate Temple of Time Portals, Sky Clockwork Gears & Flickering Torch Flames
    if (this.templeArena) {
      this.templeArena.centralPortalRing.rotation.z += dt * 1.9;
      this.templeArena.returnPortalRing.rotation.z -= dt * 1.9;
      for (let i = 0; i < this.templeArena.skyGears.length; i++) {
        this.templeArena.skyGears[i].rotation.z += dt * (i % 2 === 0 ? 0.35 : -0.45);
      }
      for (let i = 0; i < this.templeArena.torchFlames.length; i++) {
        const fg = this.templeArena.torchFlames[i];
        const ph = (fg.userData.phase as number) || 0;
        const flick = 0.88 + Math.sin(tWorld * 14 + ph) * 0.16 + Math.cos(tWorld * 23 + ph) * 0.08;
        fg.scale.set(0.92 + Math.sin(tWorld * 9 + ph) * 0.1, flick, 0.92 + Math.cos(tWorld * 11 + ph) * 0.1);
        fg.rotation.z = Math.sin(tWorld * 7.5 + ph) * 0.09;
      }
    }

    const inTempleNow = this.isInTempleArena();
    if (inTempleNow !== this.wasInTempleArena) {
      this.wasInTempleArena = inTempleNow;
      this.applySettings(this.settings);
    }

    // Keep shadow frustum near player (follows player Y for Sky Temple of Time!)
    const snapX = Math.round(this.playerPos.x / 4) * 4;
    const snapY = Math.round(this.playerPos.y / 4) * 4;
    const snapZ = Math.round(this.playerPos.z / 4) * 4;
    this.sunLight.target.position.set(snapX, snapY, snapZ);
    this.sunLight.position.set(snapX + 95, snapY + 135, snapZ + 85);

    // Cooldowns & Passive Regen
    this.m1Cooldown = Math.max(0, this.m1Cooldown - dt);
    this.m1ComboResetTimer = Math.max(0, this.m1ComboResetTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.raceCooldown = Math.max(0, this.raceCooldown - dt);
    this.barrierToastCooldown = Math.max(0, this.barrierToastCooldown - dt);
    this.attackSwingTimer = Math.max(0, this.attackSwingTimer - dt);

    if (this.raceActiveRemaining > 0) {
      this.raceActiveRemaining = Math.max(0, this.raceActiveRemaining - dt);
      if (this.raceActiveRemaining === 0) {
        this.syncEquippedVisuals();
      } else if (this.saveData.race === 'cyborg') {
        this.cyborgAoEAccum += dt;
        if (this.cyborgAoEAccum >= 0.45) {
          this.cyborgAoEAccum = 0;
          this.vfx.spawnRingWave(this.playerPos, 0xa855f7, 1.5, 11.5, 0.38);
          const cyborgDmg = 28 + this.saveData.level * 0.45;
          this.applyMeleeAreaDamage(this.playerPos, 11.5, cyborgDmg, 'Energy Core', 4, this.getActiveMasteryKey());
        }
      }
    }

    // ==================== RACE V4 AWAKENING (25s) & UNIQUE MECHANICS ====================
    if (this.v4ActiveRemaining > 0) {
      this.v4ActiveRemaining = Math.max(0, this.v4ActiveRemaining - dt);

      // Angel V4: Free Flight + 10% HP & Energy Regen per second + King's Rule Kneel Aura
      if (this.saveData.race === 'angel') {
        this.isFlying = true;
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.1 * dt);
        this.energy = Math.min(this.maxEnergy, this.energy + this.maxEnergy * 0.1 * dt);
      }

      // Mink V4: Constant crackling white-cyan lightning around body
      if (this.saveData.race === 'mink' && Math.random() < 0.42) {
        this.nikaVfx.spawnLightningBolt(
          this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
          this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 3.5, (Math.random() - 0.5) * 5)),
          'white_cyan',
          0.95,
          0.16,
        );
      }

      // Ghoul V4: Dark-red mist puffs around domain
      if (this.saveData.race === 'ghoul' && Math.random() < 0.38) {
        this.nikaVfx.spawnSmokePuff(
          this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0.4, (Math.random() - 0.5) * 14)),
          new THREE.Vector3(0, 3.2, 0),
          0x120309,
          0.7,
          2.1,
          0.55,
          0xff1e38,
        );
      }

      // Periodic V4 Aura Tick (Ghoul Dark Domain DoT/Slow/HealLock & Angel King's Rule Kneel/Light DoT)
      this.v4DomainTickAccum += dt;
      if (this.v4DomainTickAccum >= 0.45) {
        this.v4DomainTickAccum = 0;
        const mKey = this.getActiveMasteryKey();
        if (this.saveData.race === 'ghoul') {
          const domDmg = (85 + this.saveData.level * 0.85 + this.saveData.stats.fruit * 0.65) * 1.5;
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (Math.hypot(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z) <= 21 && Math.abs(e.pos.y - this.playerPos.y) <= 16) {
              e.slowTimer = Math.max(e.slowTimer, 1.0);
              e.healLockTimer = Math.max(e.healLockTimer, 1.8);
              this.damageEnemy(e, domDmg, 0, this.playerPos, mKey, 0, 0, false, true);
            }
          }
          if (this.titanBoss.alive && this.isTitanHit(this.playerPos, 24)) {
            this.damageTitanBoss(domDmg * 1.4, this.playerPos, mKey, true);
          }
        } else if (this.saveData.race === 'angel') {
          const lightDmg = (95 + this.saveData.level * 1.0 + this.saveData.stats.fruit * 0.75) * 1.5;
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (Math.hypot(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z) <= 24 && Math.abs(e.pos.y - this.playerPos.y) <= 18) {
              e.kneelTimer = Math.max(e.kneelTimer, 1.1);
              this.damageEnemy(e, lightDmg, 0, this.playerPos, mKey, 0, 0, false, true);
            }
          }
          if (this.titanBoss.alive && this.isTitanHit(this.playerPos, 28)) {
            this.damageTitanBoss(lightDmg * 1.5, this.playerPos, mKey, true);
          }
        }
      }

      // Cyborg V4: 2 Back Plasma Cannons auto-firing lasers at nearby Boss / Enemies!
      if (this.saveData.race === 'cyborg') {
        this.cyborgCannonAccum += dt;
        if (this.cyborgCannonAccum >= 0.55) {
          this.cyborgCannonAccum = 0;
          const mKey = this.getActiveMasteryKey();
          const laserDmg = (140 + this.saveData.level * 1.4 + this.saveData.stats.gun * 1.2) * 1.5;
          let targetPos: THREE.Vector3 | null = null;
          let targetEnemy: EnemyInstance | null = null;
          let targetTitan = false;
          let bestDist = 72;

          for (const e of this.enemies) {
            if (!e.alive) continue;
            const d = e.pos.distanceTo(this.playerPos);
            if (d < bestDist) {
              bestDist = d;
              targetEnemy = e;
              targetPos = e.pos.clone().add(new THREE.Vector3(0, 1.5 * e.def.scale, 0));
            }
          }
          if (this.titanBoss.alive && this.isInTempleArena()) {
            const dtitan = Math.hypot(this.titanBoss.pos.x - this.playerPos.x, this.titanBoss.pos.z - this.playerPos.z);
            if (dtitan < 115) {
              targetTitan = true;
              targetEnemy = null;
              targetPos = this.titanBoss.pos.clone().add(new THREE.Vector3(0, 75, 0));
            }
          }

          if (targetPos) {
            const rightX = Math.cos(this.playerYaw);
            const rightZ = -Math.sin(this.playerYaw);
            for (const s of [-0.76, 0.76] as const) {
              const muzzle = new THREE.Vector3(
                this.playerPos.x + rightX * s,
                this.playerPos.y + 2.3,
                this.playerPos.z + rightZ * s,
              );
              this.v4WorldPool.spawnPlasmaLaser(muzzle, targetPos);
            }
            if (targetTitan) {
              this.damageTitanBoss(laserDmg * 2, targetPos, mKey, true);
            } else if (targetEnemy) {
              this.damageEnemy(targetEnemy, laserDmg, 2, this.playerPos, mKey, 0, 0, false, true);
            }
          }
        }
      }

      if (this.v4ActiveRemaining === 0) {
        this.v4WaterShield = 0;
        this.v4WaterMaxShield = 0;
        if (this.saveData.race === 'angel' && this.gomuGear !== 5) {
          this.isFlying = false;
        }
        this.recomputeStats(false);
        this.syncEquippedVisuals();
        this.callbacks.onToast('Hết thời gian Thức Tỉnh Tộc V4!', 'info');
      }
    } else if (this.saveData.v4Unlocked && this.v4Fury < this.maxV4Fury) {
      // Gentle passive V4 Fury charge when unlocked (combat charges much faster)
      this.v4Fury = Math.min(this.maxV4Fury, this.v4Fury + dt * 1.8);
    }

    if (this.playerRig?.raceV4Rig) {
      const shieldRatio =
        this.v4WaterMaxShield > 0 ? this.v4WaterShield / this.v4WaterMaxShield : 0;
      syncRaceV4Rig(
        this.playerRig.raceV4Rig,
        this.saveData.race,
        this.v4ActiveRemaining,
        shieldRatio,
        tWorld,
        dt,
      );
    }
    this.v4WorldPool?.update(
      dt,
      tWorld,
      this.playerPos,
      this.v4ActiveRemaining > 0 && this.saveData.race === 'ghoul',
      (torPos) => {
        const torDmg = 90 + this.saveData.level * 0.9 + this.saveData.stats.fruit * 0.65;
        this.nikaVfx.spawnLightningBolt(
          torPos.clone().add(new THREE.Vector3(0, 7, 0)),
          torPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 0.5, (Math.random() - 0.5) * 6)),
          'white_cyan',
          1.1,
          0.18,
        );
        this.applyMeleeAreaDamage(torPos, 7.5, torDmg, 'Mink V4 Tornado', 6, this.getActiveMasteryKey(), 0.7, 5, false, true);
      },
    );

    const noCd = this.isAdminNoCooldown();
    (['Z', 'X', 'C', 'V', 'F', 'U', 'N', 'P'] as SkillKey[]).forEach((k) => {
      if (noCd) {
        this.skillCooldowns[k] = 0;
      } else if (this.skillCooldowns[k] > 0) {
        this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
      }
    });
    if (noCd) {
      this.dashCooldown = 0;
      this.raceCooldown = 0;
    }

    if (this.isAdminGodMode()) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
    } else {
      const hpRegenRate = this.saveData.race === 'angel' && this.saveData.raceTier >= 2 ? 4.4 : 2.2;
      this.hp = Math.min(this.maxHp, this.hp + dt * hpRegenRate);
      this.energy = Math.min(this.maxEnergy, this.energy + dt * 8.5);
    }

    // Update Nika Fury passive build (Gomu only)
    if (this.saveData.equippedFruit === 'gomu' && this.gomuGear < 5 && !this.cutsceneState.active) {
      this.gomuFury = Math.min(this.maxGomuFury, this.gomuFury + dt * 2.5);
    }

    if (
      this.gomuGear === 6 &&
      this.saveData.equippedFruit === 'gomu' &&
      !this.cutsceneState.active &&
      !this.isAdminGodMode()
    ) {
      this.energy = Math.max(0, this.energy - dt * 11.5);
      if (this.energy <= 1) {
        this.energy = this.maxEnergy;
        this.callbacks.onToast('⚡ Hết Năng Lượng Gear 6! KÍCH HOẠT GEAR 404 ERROR OVERLOAD!', 'warn');
        this.startGomuCutscene('g404');
      }
    }

    if (this.titanArmorBreakTimer > 0) this.titanArmorBreakTimer = Math.max(0, this.titanArmorBreakTimer - dt);
    if (this.titanSystemLockTimer > 0) this.titanSystemLockTimer = Math.max(0, this.titanSystemLockTimer - dt);
    if (this.krakenBoss.armorBreakTimer > 0) this.krakenBoss.armorBreakTimer = Math.max(0, this.krakenBoss.armorBreakTimer - dt);
    if (this.krakenBoss.systemLockTimer > 0) this.krakenBoss.systemLockTimer = Math.max(0, this.krakenBoss.systemLockTimer - dt);

    // Update Active Cutscene (Gear 2, 3, 4, 5, Bajrang Gun, Saitama V/Death)
    this.updateCutscene(dt, tWorld);

    // Update Active Gomu Skill Sequences (Stretch, Gatling, Culverin, Kaminari, Red Hawk, King Kong, Rocket)
    this.updateGomuSkills(dt, tWorld);

    // Update Active Non-Gomu Beast & Elemental Skill Sequences (Dragon Beam/Cone/Dome, Dough Roll, Leopard C)
    this.updateBeastAndElementalSkills(dt, tWorld);

    // Update Saitama 8-Skill Sequences, Sahur/Saitama Object Pool & Smart 3D Player Bots
    this.updateSaitamaSkills(dt, tWorld);
    this.adminSaitamaPool.update(
      dt,
      (pos, radius, dmg, hitIds) => {
        for (const e of this.enemies) {
          if (!e.alive || hitIds.has(e.id)) continue;
          if (Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) <= radius + e.def.scale && Math.abs(e.pos.y - pos.y) <= 12) {
            hitIds.add(e.id);
            this.damageEnemy(e, dmg, 16, pos, 'sahur', 0, 8);
          }
        }
        for (const sb of this.seaBeasts) {
          if (!sb.alive || hitIds.has(sb.id)) continue;
          if (Math.hypot(sb.pos.x - pos.x, sb.pos.z - pos.z) <= radius + 12) {
            hitIds.add(sb.id);
            this.damageSeaBeast(sb, dmg, 'sahur');
          }
        }
        if (this.krakenBoss.alive && !hitIds.has('kraken_boss') && this.isKrakenHit(pos, radius)) {
          hitIds.add('kraken_boss');
          this.damageKrakenBoss(dmg, pos, 'sahur');
        }
        if (this.titanBoss.alive && !hitIds.has('titan') && this.isTitanHit(pos, radius)) {
          hitIds.add('titan');
          this.damageTitanBoss(dmg, pos, 'sahur');
        }
        if (this.botSystem) {
          const botCb = this.getBotCombatCallbacks();
          for (const bt of this.botSystem.getTargetsForPlayer()) {
            if (hitIds.has(bt.id)) continue;
            if (Math.hypot(bt.pos.x - pos.x, bt.pos.z - pos.z) <= radius + bt.radius) {
              hitIds.add(bt.id);
              this.botSystem.damageBot(bt.id, dmg, 16, pos, 8, botCb);
            }
          }
        }
      },
      (batImpactPos) => {
        this.vfx.spawnRingWave(batImpactPos, 0xfacc15, 1.5, 11, 0.45);
        this.applyMeleeAreaDamage(batImpactPos, 11.5, 9_999_999, 'Infinite Bat Rain', 24, 'sahur', 0, 16);
      },
    );
    this.botSystem?.update(dt, tWorld, this.getBotCombatCallbacks());

    // Update Persistent Ground Zones (Acid Rifle Pool)
    for (let i = this.groundZones.length - 1; i >= 0; i--) {
      const z = this.groundZones[i];
      z.life -= dt;
      z.tickAccum += dt;
      if (Math.random() < 0.3) {
        this.vfx.spawnRingWave(z.pos, 0x22c55e, 1.0, z.radius * 0.88, 0.3);
      }
      if (z.tickAccum >= 0.45) {
        z.tickAccum = 0;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (Math.hypot(e.pos.x - z.pos.x, e.pos.z - z.pos.z) <= z.radius + e.def.scale) {
            e.slowTimer = Math.max(e.slowTimer, 1.4);
            this.damageEnemy(e, z.damagePerTick, 0, z.pos, z.masteryKey);
          }
        }
        for (const sb of this.seaBeasts) {
          if (!sb.alive) continue;
          if (Math.hypot(sb.pos.x - z.pos.x, sb.pos.z - z.pos.z) <= z.radius + 11) {
            this.damageSeaBeast(sb, z.damagePerTick, z.masteryKey);
          }
        }
      }
      if (z.life <= 0) this.groundZones.splice(i, 1);
    }

    // Update 3 Sea Beast Event
    this.updateSeaBeastEvent(dt, tWorld);

    // Update Awakened Titan God Boss (Temple of Time)
    this.updateTitanBoss(dt, tWorld);

    // Update 5-Island Raid Progression
    this.updateRaidProgression(dt);

    // Update Electric Claw <45s no-boat speedrun trial
    if (this.electricTrialState.active) {
      if (this.isInBoat) {
        this.electricTrialState.active = false;
        this.electricTrialState.remainingSec = 0;
        this.callbacks.onToast('❌ Bạn đã dùng Thuyền! Thử thách Electric Claw bị hủy.', 'warn');
      } else {
        this.electricTrialState.remainingSec = Math.max(0, this.electricTrialState.remainingSec - dt);
        const onSkylands =
          Math.hypot(this.playerPos.x - 516, this.playerPos.z + 564) <= 72 && this.playerPos.y >= 16;
        if (onSkylands) {
          this.electricTrialState.active = false;
          this.electricTrialState.remainingSec = 0;
          soundFX.playLevelUp();
          this.vfx.spawnLevelUpPillar(this.playerPos);
          this.callbacks.onElectricTrialCompleted?.();
        } else if (this.electricTrialState.remainingSec <= 0) {
          this.electricTrialState.active = false;
          this.callbacks.onToast(
            '⏱️ Hết 45 giây! Hãy gặp Lôi Thần Ẩn Danh (-268, -308) để thử lại thử thách Electric Claw.',
            'warn',
          );
        }
      }
    }

    // Ken Haki Dodge Recharge
    if (this.kenDodges < this.maxKenDodges) {
      this.kenRechargeTimer += dt;
      if (this.kenRechargeTimer >= 5.5) {
        this.kenRechargeTimer = 0;
        this.kenDodges += 1;
      }
    }

    // Rotate NPC markers
    for (const n of this.npcMeshes) {
      n.group.children.forEach((c) => {
        if (c.name === 'npcMarker') c.rotation.y += dt * 2.2;
      });
    }

    // Arrow key fallback camera orbit
    if (!this.modalOpen && !this.cutsceneState.active) {
      if (this.keys.has('ArrowLeft')) this.camYaw += dt * 2.2;
      if (this.keys.has('ArrowRight')) this.camYaw -= dt * 2.2;
      if (this.keys.has('ArrowUp')) this.camPitch = THREE.MathUtils.clamp(this.camPitch + dt * 1.4, 0.08, 1.15);
      if (this.keys.has('ArrowDown')) this.camPitch = THREE.MathUtils.clamp(this.camPitch - dt * 1.4, 0.08, 1.15);
    }

    // Player or Boat Movement
    if (this.isInBoat && this.boatGroup) {
      this.updateBoatMovement(dt);
    } else {
      this.updatePlayerMovement(dt);
    }

    // Update VFX + Nika Pool + Gear 6 Rubber Terrain & Sky Rain + Projectiles + Enemies
    this.vfx.update(dt);
    this.nikaVfx.update(dt);
    this.gear404Vfx.update(dt);
    this.updateKrakenBoss(dt, tWorld);

    if (this.krakenWhirlpool) {
      this.krakenWhirlpool.outerDisc.rotation.z += dt * 1.5;
      this.krakenWhirlpool.innerVortex.rotation.z -= dt * 2.2;
      this.krakenWhirlpool.runeRing.rotation.z += dt * 0.9;
      this.krakenWhirlpool.pillar.rotation.y += dt * 1.8;
    }

    this.rubberTerrain.update(dt, tWorld);
    this.gear6Vfx.update(dt, (rx, rGroundY, rz, rRad) => {
      const impactPos = _v3.set(rx, rGroundY, rz);
      this.rubberTerrain.addBajrangCrater(impactPos, rGroundY, rRad * 1.4, 6.2);
      this.vfx.spawnRingWave(impactPos, 0x805ad5, 2.0, rRad * 2.2, 0.55);
      this.vfx.spawnRingWave(impactPos, 0xf8faff, 1.5, rRad * 1.7, 0.45);
      this.nikaVfx.spawnToonStars(impactPos.clone().add(new THREE.Vector3(0, 3.0, 0)), 6, 0xf6ad55);
      this.nikaVfx.spawnLightningBolt(
        impactPos.clone().add(new THREE.Vector3(0, 24, 0)),
        impactPos,
        Math.random() < 0.5 ? 'black_purple' : 'red_black',
        2.1,
        0.32,
      );
      soundFX.playGear6ImpactBoom();
      this.cameraShake = Math.max(this.cameraShake, 0.72);
      if (Math.random() < 0.35) {
        this.triggerImpactFrame(0.06, 0.05);
      }
      const stormDmg = Math.max(400, this.cutsceneState.bajrangDamage * 0.28);
      this.applyMeleeAreaDamage(impactPos, rRad * 1.45, stormDmg, 'Hito Hito Storm', 24, 'gomu', 0, 18);
    });
    this.checkProjectileHits();
    this.updateEnemies(dt);

    // Position Giant Full Moon behind Luffy during Gear 5 / G5 Cutscene
    const nika = this.playerRig.nikaRig;
    if (nika.nikaMoon.visible) {
      const backX = -Math.sin(this.playerYaw);
      const backZ = -Math.cos(this.playerYaw);
      nika.nikaMoon.position.set(
        this.playerPos.x + backX * 165,
        this.playerPos.y + 42,
        this.playerPos.z + backZ * 165,
      );
      nika.nikaMoon.lookAt(this.camera.position);
    }

    // Update Third-Person Camera (with Cutscene Framing Overrides)
    this.updateCamera(dt);

    // Sync HUD (~15 Hz)
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.065) {
      this.hudSyncAccum = 0;
      this.emitHudState();
    }
  }

  private updateCutscene(dt: number, tWorld: number): void {
    const cs = this.cutsceneState;
    if (!cs.active) return;

    cs.timer += dt;
    const p = THREE.MathUtils.clamp(cs.timer / cs.duration, 0, 1);
    const rig = this.playerRig;
    const nika = rig.nikaRig;

    if (cs.kind === 'g2') {
      // Squat low, right hand braced near ground, trembling + steam burst
      rig.leftLegPivot.rotation.x = -0.85;
      rig.leftKneePivot.rotation.x = 1.35;
      rig.rightLegPivot.rotation.x = 0.65;
      rig.rightKneePivot.rotation.x = 0.85;
      rig.humanGroup.position.y = -0.35 + Math.sin(tWorld * 75) * 0.04;
      rig.rightArmPivot.rotation.x = -0.9;
      rig.leftArmPivot.rotation.x = 0.45;
      this.gearSteamAccum += dt;
      if (this.gearSteamAccum >= 0.04) {
        this.gearSteamAccum = 0;
        _v1.set(
          this.playerPos.x + (Math.random() - 0.5) * 1.4,
          this.playerPos.y + 0.6 + Math.random() * 1.4,
          this.playerPos.z + (Math.random() - 0.5) * 1.4,
        );
        _v2.set((Math.random() - 0.5) * 4, 5 + Math.random() * 6, (Math.random() - 0.5) * 4);
        this.nikaVfx.spawnSmokePuff(_v1, _v2, 0xffffff, 0.55, 1.9, 0.55);
      }
    } else if (cs.kind === 'g3') {
      rig.rightArmPivot.rotation.x = -1.6;
      rig.rightElbowPivot.rotation.x = -1.1;
      const fistScale = 0.5 + p * 1.8;
      nika.g3RightFist.visible = true;
      nika.g3RightFist.scale.setScalar(fistScale);
      if (Math.random() < 0.35) {
        this.nikaVfx.spawnLightningBolt(
          this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
          this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 2.5, (Math.random() - 0.5) * 4)),
          'black_purple',
          0.9,
          0.18,
        );
      }
    } else if (cs.kind === 'g4') {
      if (p < 0.4) {
        // Bite left forearm
        rig.leftArmPivot.rotation.x = -1.45;
        rig.leftElbowPivot.rotation.x = -1.15;
        rig.head.rotation.x = 0.32;
      } else {
        if ((cs.stageFlags & 1) === 0) {
          cs.stageFlags |= 1;
          this.setGomuGearImmediate(4);
          soundFX.playDrumsOfLiberation();
          this.vfx.spawnRingWave(this.playerPos, 0xef4444, 1.2, 12.0, 0.55);
          this.cameraShake = 0.45;
        }
        rig.leftArmPivot.rotation.x = -0.3;
        rig.leftElbowPivot.rotation.x = -0.2;
        rig.head.rotation.x = -0.2;
      }
      this.gearSteamAccum += dt;
      if (this.gearSteamAccum >= 0.04) {
        this.gearSteamAccum = 0;
        _v1.set(
          this.playerPos.x + (Math.random() - 0.5) * 2.2,
          this.playerPos.y + 0.9 + Math.random() * 1.8,
          this.playerPos.z + (Math.random() - 0.5) * 2.2,
        );
        _v2.set((Math.random() - 0.5) * 6, 4 + Math.random() * 5, (Math.random() - 0.5) * 6);
        this.nikaVfx.spawnSmokePuff(
          _v1,
          _v2,
          p < 0.4 ? 0xdc2626 : Math.random() < 0.5 ? 0xffffff : 0x1e0b16,
          0.65,
          2.2,
          0.55,
          0x991b1b,
        );
      }
      if (Math.random() < 0.45) {
        this.nikaVfx.spawnLightningBolt(
          this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
          this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 0.5 + Math.random() * 4, (Math.random() - 0.5) * 6)),
          'red_black',
          1.1,
          0.22,
        );
      }
    } else if (cs.kind === 'g5') {
      if (p < 0.34) {
        // Phase 1: Bowed head close-up + Drums of Liberation
        rig.head.rotation.x = 0.42;
        rig.humanGroup.position.y = Math.sin(tWorld * 14) * 0.06;
        if ((cs.stageFlags & 1) === 0 && p > 0.22) {
          cs.stageFlags |= 1;
          soundFX.playDrumsOfLiberation();
          this.vfx.spawnRingWave(this.playerPos, 0xc084fc, 1.5, 22.0, 0.75);
        }
      } else if (p < 0.65) {
        // Phase 2: Sun God Nika Transformation Ignition!
        if ((cs.stageFlags & 2) === 0) {
          cs.stageFlags |= 2;
          this.setGomuGearImmediate(5);
          soundFX.playDrumsOfLiberation();
          this.vfx.spawnPillar(this.playerPos, 0xffffff, 3.2, 34, 0.85);
          this.vfx.spawnRingWave(this.playerPos, 0xffffff, 2.0, 26.0, 0.8);
          this.cameraShake = 0.55;
        }
        rig.head.rotation.x = -0.22;
        this.nikaVfx.spawnSmokePuff(
          this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 1.2, (Math.random() - 0.5) * 2.5)),
          new THREE.Vector3((Math.random() - 0.5) * 5, 6, (Math.random() - 0.5) * 5),
          0xffffff,
          0.8,
          2.6,
          0.55,
        );
      } else {
        // Phase 3: Iconic Nika Laugh "AHAHAHA!" leaning head back & clutching stomach shaking violently!
        if ((cs.stageFlags & 4) === 0) {
          cs.stageFlags |= 4;
          soundFX.playNikaLaugh();
          this.nikaVfx.spawnToonStars(this.playerPos.clone().add(new THREE.Vector3(0, 3.5, 0)), 14, 0xfef08a);
        }
        rig.head.rotation.x = -0.58 + Math.sin(tWorld * 34) * 0.14;
        rig.humanGroup.rotation.x = -0.22 + Math.sin(tWorld * 30) * 0.08;
        rig.leftArmPivot.rotation.x = -0.95;
        rig.leftArmPivot.rotation.z = -0.55;
        rig.rightArmPivot.rotation.x = -0.95;
        rig.rightArmPivot.rotation.z = 0.55;
        if (Math.random() < 0.55) {
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
            this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, Math.random() * 6, (Math.random() - 0.5) * 10)),
            'black_purple',
            1.45,
            0.25,
          );
        }
      }
    } else if (cs.kind === 'bajrang') {
      const target = cs.targetPoint;
      if (p < 0.72) {
        const liftP = p / 0.72;
        nika.bajrangFistGroup.visible = true;
        nika.bajrangFistGroup.position.set(
          target.x,
          target.y + 42 - liftP * 8,
          target.z,
        );
        nika.bajrangHaloRing.rotation.z += dt * 4;
        if (Math.random() < 0.65) {
          this.nikaVfx.spawnLightningBolt(
            nika.bajrangFistGroup.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 4, (Math.random() - 0.5) * 14)),
            nika.bajrangFistGroup.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 20, -10, (Math.random() - 0.5) * 20)),
            'black_purple',
            2.4,
            0.26,
          );
        }
      } else {
        const slamP = (p - 0.72) / 0.28;
        const fistY = THREE.MathUtils.lerp(target.y + 34, target.y + 7.5, slamP * slamP);
        nika.bajrangFistGroup.position.set(target.x, fistY, target.z);
        if ((cs.stageFlags & 1) === 0 && slamP >= 0.82) {
          cs.stageFlags |= 1;
          soundFX.playBajrangSlam();
          this.cameraShake = 1.15;
          this.nikaVfx.spawnSeismicCrater(target, 42, 4.8, 30);
          this.vfx.spawnRingWave(target, 0xffffff, 4.0, 44.0, 0.9);
          this.vfx.spawnRingWave(target, 0x9333ea, 3.0, 38.0, 0.8);
          this.nikaVfx.spawnToonStars(target.clone().add(new THREE.Vector3(0, 6, 0)), 18, 0xfef08a);
          for (let b = 0; b < 10; b++) {
            const ang = (b / 10) * Math.PI * 2;
            this.nikaVfx.spawnLightningBolt(
              target.clone().add(new THREE.Vector3(0, 12, 0)),
              target.clone().add(new THREE.Vector3(Math.cos(ang) * 28, 1, Math.sin(ang) * 28)),
              'black_purple',
              2.6,
              0.42,
            );
          }
          this.applyMeleeAreaDamage(target, 38.0, cs.bajrangDamage, 'Bajrang Gun', 34, 'gomu', 0, 26);
        }
      }
    } else if (cs.kind === 'g6') {
      if (p < 0.23) {
        // Phase 1 (0 - 1.5s): Sudden silence, face-down flat, #0B0D13 black eyes + rising soul mist!
        rig.humanGroup.rotation.x = Math.PI / 2;
        rig.humanGroup.position.y = -1.25;
        nika.g6MistMouth.visible = true;
        if (Math.random() < 0.45) {
          this.nikaVfx.spawnSmokePuff(
            this.playerPos.clone().add(new THREE.Vector3(0, 0.4, 0)),
            new THREE.Vector3(0, 2.5 + Math.random() * 2, 0),
            0xf8faff,
            0.35,
            1.2,
            0.6,
          );
        }
      } else if (p < 0.46) {
        // Phase 2 (1.5 - 3.0s): Drums of Liberation 135 BPM heartbeat + silver Full Moon appears!
        if ((cs.stageFlags & 1) === 0) {
          cs.stageFlags |= 1;
          soundFX.setCutsceneMuted(false);
          nika.nikaMoon.visible = true;
          this.g6PulseAccum = 0.45;
          cs.sub = '♪ DUM-DUT-DA-DA! ♪ Nhịp Tim Giải Phóng 135 BPM!';
        }
        rig.head.rotation.x = THREE.MathUtils.lerp(0.54, 0.12, (p - 0.23) / 0.23);
        this.g6PulseAccum += dt;
        if (this.g6PulseAccum >= 0.444) {
          this.g6PulseAccum -= 0.444;
          const strong = this.g6HeartbeatIdx % 2 === 0;
          this.g6HeartbeatIdx += 1;
          soundFX.playGear6Heartbeat135(strong);
          this.vfx.spawnRingWave(this.playerPos, strong ? 0xf8faff : 0xd6bcfa, 1.0, strong ? 18.0 : 12.0, 0.55);
          this.cameraShake = Math.max(this.cameraShake, strong ? 0.28 : 0.16);
          rig.humanGroup.position.y = strong ? 0.22 : 0.08;
        }
        rig.humanGroup.position.y = THREE.MathUtils.damp(rig.humanGroup.position.y, 0, 12, dt);
      } else if (p < 0.77) {
        // Phase 3 (3.0 - 5.0s): 150m Distortion Sphere + Levitate + Sun God Awakening Laugh!
        const liftP = (p - 0.46) / 0.31;
        if ((cs.stageFlags & 2) === 0) {
          cs.stageFlags |= 2;
          syncNikaGearAppearance(
            nika,
            rig.skinMat,
            rig.torso,
            {
              left: rig.leftArmMesh,
              right: rig.rightArmMesh,
              leftFist: rig.leftFistMesh,
              rightFist: rig.rightFistMesh,
            },
            6,
            this.busoActive,
          );
          soundFX.playNikaLaugh();
          soundFX.playDrumsOfLiberation();
          cs.sub = 'BÁN KÍNH 150M BIẾN DẠNG · AHAHAHA! THẦN TỐI THƯỢNG!';
        }
        this.gear6Vfx.setAwakeningSphere(true, this.playerPos, 75 * (0.25 + liftP * 0.75), cs.timer);
        rig.humanGroup.position.y = liftP * 2.4 + Math.sin(tWorld * 14) * 0.18;
        rig.head.rotation.x = -0.58 + Math.sin(tWorld * 34) * 0.14;
        rig.humanGroup.rotation.x = -0.2 + Math.sin(tWorld * 28) * 0.08;
        // Iconic Nika Laugh: knees pulled high, right forearm across forehead, left arm clutching belly
        rig.leftLegPivot.rotation.x = -1.15;
        rig.rightLegPivot.rotation.x = -1.15;
        rig.leftKneePivot.rotation.x = 1.65;
        rig.rightKneePivot.rotation.x = 1.65;
        rig.rightArmPivot.rotation.x = -1.95;
        rig.rightArmPivot.rotation.z = 0.65;
        rig.rightElbowPivot.rotation.x = -1.75;
        rig.leftArmPivot.rotation.x = -0.95;
        rig.leftArmPivot.rotation.z = -0.55;
        rig.leftElbowPivot.rotation.x = -1.25;
        if (Math.random() < 0.65) {
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 3.0, 0)),
            this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, Math.random() * 10, (Math.random() - 0.5) * 16)),
            Math.random() < 0.5 ? 'black_purple' : 'red_black',
            1.7,
            0.25,
          );
        }
      } else {
        // Phase 4 (5.0 - 6.5s): 0.08s B&W Impact Frame + Conqueror's Haki Colossal Burst!
        this.gear6Vfx.setAwakeningSphere(false);
        if ((cs.stageFlags & 4) === 0) {
          cs.stageFlags |= 4;
          this.triggerImpactFrame(0.08, 0);
          soundFX.playGear6ImpactBoom();
          this.setGomuGearImmediate(6);
          cs.sub = 'HAKI BÁ VƯƠNG VÔ THƯỢNG · GEAR 6 HOÀN THIỆN!';
          this.vfx.spawnPillar(this.playerPos, 0xf8faff, 4.2, 46, 0.95);
          this.vfx.spawnRingWave(this.playerPos, 0x805ad5, 3.0, 48.0, 0.9);
          this.vfx.spawnRingWave(this.playerPos, 0xe53e3e, 2.5, 38.0, 0.85);
          this.nikaVfx.spawnSeismicCrater(this.playerPos, 32, 4.4, 24, 'nika');
          this.nikaVfx.spawnToonStars(this.playerPos.clone().add(new THREE.Vector3(0, 4.5, 0)), 18, 0xf6ad55);
          this.cameraShake = 0.95;
          for (let b = 0; b < 12; b++) {
            const ang = (b / 12) * Math.PI * 2;
            this.nikaVfx.spawnLightningBolt(
              this.playerPos.clone().add(new THREE.Vector3(0, 3.2, 0)),
              this.playerPos.clone().add(new THREE.Vector3(Math.cos(ang) * 24, 1 + Math.random() * 12, Math.sin(ang) * 24)),
              b % 2 === 0 ? 'red_black' : 'black_purple',
              2.2,
              0.42,
            );
          }
        }
        rig.humanGroup.position.y = THREE.MathUtils.damp(rig.humanGroup.position.y, 1.4, 8, dt);
        rig.head.rotation.x = -0.22;
        rig.humanGroup.rotation.x = 0;
        rig.leftArmPivot.rotation.z = -1.25;
        rig.rightArmPivot.rotation.z = 1.25;
      }
    } else if (cs.kind === 'g404') {
      if (p < 0.3) {
        // Phase 1 (0.0s - 3.0s): Gear 6 snuffs out -> drop from high altitude -> slam ground crater -> splayed wide motionless!
        this.renderer.toneMappingExposure = 0.58;
        if (p < 0.045) {
          const fallT = p / 0.045;
          this.playerPos.y = THREE.MathUtils.lerp(this.g404FallStartY, this.g404FallGroundY, fallT * fallT);
          rig.humanGroup.rotation.x = -fallT * (Math.PI / 2);
          rig.humanGroup.position.y = 0.45;
        } else {
          if ((cs.stageFlags & 1) === 0) {
            cs.stageFlags |= 1;
            this.playerPos.y = this.g404FallGroundY;
            this.cameraShake = 0.92;
            soundFX.setCutsceneMuted(false);
            soundFX.playGear6ImpactBoom();
            this.nikaVfx.spawnSeismicCrater(this.playerPos, 15, 3.0, 14, 'lava');
            this.vfx.spawnRingWave(this.playerPos, 0x0f172a, 1.5, 19, 0.6);
            cs.sub = 'RƠI XUỐNG MẶT ĐẤT · BẤT ĐỘNG HOÀN TOÀN...';
          }
          this.playerPos.y = this.g404FallGroundY;
          rig.humanGroup.rotation.x = -Math.PI / 2;
          rig.humanGroup.position.y = 0.45;
          // Arms & Legs splayed wide completely motionless
          rig.leftArmPivot.rotation.set(0, 0, -1.35);
          rig.rightArmPivot.rotation.set(0, 0, 1.35);
          rig.leftElbowPivot.rotation.set(0, 0, 0);
          rig.rightElbowPivot.rotation.set(0, 0, 0);
          rig.leftLegPivot.rotation.set(0, 0, -0.58);
          rig.rightLegPivot.rotation.set(0, 0, 0.58);
          rig.leftKneePivot.rotation.set(0, 0, 0);
          rig.rightKneePivot.rotation.set(0, 0, 0);
        }
      } else if (p < 0.55) {
        // Phase 2 (3.0s - 5.5s): Hands/fingers & feet twitch violently; CRITICAL ERROR 404 panels & 0101 data wrap limbs + ground cyan-red lightning!
        this.renderer.toneMappingExposure = 0.72;
        if ((cs.stageFlags & 2) === 0) {
          cs.stageFlags |= 2;
          soundFX.playGlitchSurge();
          soundFX.playErrorChainLock();
          cs.sub = 'CRITICAL ERROR 404 · Dữ Liệu Hủy Diệt Đang Xâm Chiếm Cơ Thể!';
          for (let c = 0; c < 4; c++) {
            const ang = (c / 4) * Math.PI * 2 + 0.4;
            this.gear404Vfx.spawnErrorChain(
              new THREE.Vector3(this.playerPos.x + Math.cos(ang) * 7.5, this.g404FallGroundY + 0.2, this.playerPos.z + Math.sin(ang) * 7.5),
              new THREE.Vector3(this.playerPos.x + Math.cos(ang) * 1.1, this.g404FallGroundY + 0.5, this.playerPos.z + Math.sin(ang) * 1.1),
              2.6,
            );
          }
        }
        this.playerPos.y = this.g404FallGroundY;
        const arch = p > 0.48 ? ((p - 0.48) / 0.07) * 0.35 : 0;
        rig.humanGroup.rotation.x = -Math.PI / 2 + arch + Math.sin(tWorld * 48) * 0.06;
        rig.humanGroup.position.y = 0.45 + arch * 0.9;
        // Fingers/elbows & feet/knees violent twitching
        rig.leftArmPivot.rotation.set(Math.sin(tWorld * 52) * 0.25, 0, -1.35 + Math.cos(tWorld * 44) * 0.18);
        rig.rightArmPivot.rotation.set(Math.cos(tWorld * 56) * 0.25, 0, 1.35 + Math.sin(tWorld * 46) * 0.18);
        rig.leftElbowPivot.rotation.x = -0.35 + Math.sin(tWorld * 65) * 0.45;
        rig.rightElbowPivot.rotation.x = -0.35 + Math.cos(tWorld * 68) * 0.45;
        rig.leftLegPivot.rotation.set(Math.sin(tWorld * 46) * 0.2, 0, -0.58);
        rig.rightLegPivot.rotation.set(Math.cos(tWorld * 48) * 0.2, 0, 0.58);
        rig.leftKneePivot.rotation.x = Math.abs(Math.sin(tWorld * 58)) * 0.45;
        rig.rightKneePivot.rotation.x = Math.abs(Math.cos(tWorld * 60)) * 0.45;

        for (let g = 0; g < 2; g++) {
          this.gear404Vfx.spawnGlitchPanel(
            new THREE.Vector3(
              this.playerPos.x + (Math.random() - 0.5) * 3.4,
              this.g404FallGroundY + 0.3 + Math.random() * 1.4,
              this.playerPos.z + (Math.random() - 0.5) * 3.4,
            ),
            new THREE.Vector3((Math.random() - 0.5) * 1.5, 2.2 + Math.random() * 3.2, (Math.random() - 0.5) * 1.5),
            0.95 + Math.random() * 0.45,
            0.65,
            Math.random() < 0.45,
          );
        }
        if (Math.random() < 0.72) {
          const rx = this.playerPos.x + (Math.random() - 0.5) * 6.5;
          const rz = this.playerPos.z + (Math.random() - 0.5) * 6.5;
          this.nikaVfx.spawnLightningBolt(
            new THREE.Vector3(rx, this.g404FallGroundY + 0.1, rz),
            new THREE.Vector3(this.playerPos.x + (Math.random() - 0.5) * 1.8, this.g404FallGroundY + 2.8 + Math.random() * 3.5, this.playerPos.z + (Math.random() - 0.5) * 1.8),
            'error_cyan_red',
            1.65,
            0.22,
          );
        }
      } else if (p < 0.75) {
        // Phase 3 (5.5s - 7.5s): Close-up Half-Face Error + Left Sans 404 Eye Flame -> Sky Crack + Colossal Black-Cyan-Red Nuclear Mushroom + Impact Frame!
        if ((cs.stageFlags & 4) === 0) {
          cs.stageFlags |= 4;
          syncNikaGearAppearance(
            nika,
            rig.skinMat,
            rig.torso,
            {
              left: rig.leftArmMesh,
              right: rig.rightArmMesh,
              leftFist: rig.leftFistMesh,
              rightFist: rig.rightFistMesh,
            },
            404,
            this.busoActive,
            { g404HalfMask: true },
          );
          soundFX.playGlitchSurge();
          cs.sub = 'NỬA MẶT ERROR 404 · MẮT TRÁI SANS BÙNG CHÁY!';
        }
        this.playerPos.y = this.g404FallGroundY;
        rig.humanGroup.rotation.set(0, 0, 0);
        rig.humanGroup.position.y = 0.0;
        rig.head.rotation.set(-0.08, -0.18, 0);
        rig.leftArmPivot.rotation.set(0, 0, -0.22);
        rig.rightArmPivot.rotation.set(0, 0, 0.22);
        rig.leftElbowPivot.rotation.set(0, 0, 0);
        rig.rightElbowPivot.rotation.set(0, 0, 0);
        rig.leftLegPivot.rotation.set(0, 0, -0.08);
        rig.rightLegPivot.rotation.set(0, 0, 0.08);
        rig.leftKneePivot.rotation.set(0, 0, 0);
        rig.rightKneePivot.rotation.set(0, 0, 0);

        if ((cs.stageFlags & 8) === 0 && p >= 0.625) {
          cs.stageFlags |= 8;
          this.gear404Vfx.triggerNuclearExplosion(this.playerPos);
          this.nikaVfx.spawnSkyRendingLightning(this.playerPos, 12, 'error_cyan_red', 145);
          this.vfx.spawnRingWave(this.playerPos, 0x00f0ff, 4.5, 130, 1.25);
          this.vfx.spawnRingWave(this.playerPos, 0xff003c, 3.2, 95, 1.05);
          soundFX.playNuclearBoom();
          this.cameraShake = 1.65;
          this.triggerImpactFrame(0.08, 0.14);
          cs.sub = 'BẦU TRỜI NỨT TOÁC · VỤ NỔ NẤM HẠT NHÂN XUYÊN THỦNG TẦNG MÂY!';
        }
      } else {
        // Phase 4 (7.5s - 10.0s): Low-angle close-up as Emperor of System Errors steps forward out of smoke, Matrix 0101 rain & neon lightning!
        this.renderer.toneMappingExposure = 1.15;
        if ((cs.stageFlags & 16) === 0) {
          cs.stageFlags |= 16;
          this.setGomuGearImmediate(404);
          soundFX.playHackerConfirm();
          cs.sub = 'HOÀNG ĐẾ LỖI HỆ THỐNG · GEAR 404 BƯỚC RA TỪ BÃO DỮ LIỆU!';
        }
        this.g404WalkPhase += dt * 4.2;
        const fwdX = Math.sin(this.playerYaw);
        const fwdZ = Math.cos(this.playerYaw);
        this.playerPos.x += fwdX * 2.0 * dt;
        this.playerPos.z += fwdZ * 2.0 * dt;
        this.playerPos.y = Math.max(0.35, this.getGroundY(this.playerPos.x, this.playerPos.z));

        rig.humanGroup.rotation.set(0, 0, 0);
        rig.humanGroup.position.y = Math.abs(Math.sin(this.g404WalkPhase)) * 0.08;
        rig.head.rotation.set(-0.08, 0, 0);
        rig.leftLegPivot.rotation.set(Math.sin(this.g404WalkPhase) * 0.45, 0, -0.05);
        rig.rightLegPivot.rotation.set(-Math.sin(this.g404WalkPhase) * 0.45, 0, 0.05);
        rig.leftKneePivot.rotation.x = Math.max(0, -Math.sin(this.g404WalkPhase) * 0.45);
        rig.rightKneePivot.rotation.x = Math.max(0, Math.sin(this.g404WalkPhase) * 0.45);
        rig.leftArmPivot.rotation.set(-Math.sin(this.g404WalkPhase) * 0.35, 0, -0.25);
        rig.rightArmPivot.rotation.set(Math.sin(this.g404WalkPhase) * 0.35, 0, 0.25);

        if (Math.random() < 0.78) {
          this.gear404Vfx.spawnGlitchPanel(
            new THREE.Vector3(
              this.playerPos.x + (Math.random() - 0.5) * 6.5,
              this.playerPos.y + 4.5 + Math.random() * 3.5,
              this.playerPos.z + (Math.random() - 0.5) * 6.5,
            ),
            new THREE.Vector3(0, -5.2 - Math.random() * 3.0, 0),
            1.25,
            0.85,
            Math.random() < 0.42,
          );
        }
        if (Math.random() < 0.45) {
          this.nikaVfx.spawnSmokePuff(
            new THREE.Vector3(
              this.playerPos.x + (Math.random() - 0.5) * 4.5,
              this.playerPos.y + 0.4,
              this.playerPos.z + (Math.random() - 0.5) * 4.5,
            ),
            new THREE.Vector3((Math.random() - 0.5) * 2.5, 1.4, (Math.random() - 0.5) * 2.5),
            0x0f172a,
            0.85,
            2.4,
            0.75,
          );
        }
        if (Math.random() < 0.42) {
          this.nikaVfx.spawnLightningBolt(
            new THREE.Vector3(this.playerPos.x + (Math.random() - 0.5) * 9, this.playerPos.y + 8, this.playerPos.z + (Math.random() - 0.5) * 9),
            new THREE.Vector3(this.playerPos.x + (Math.random() - 0.5) * 5, this.playerPos.y + 0.2, this.playerPos.z + (Math.random() - 0.5) * 5),
            'error_cyan_red',
            1.7,
            0.22,
          );
        }
      }
    } else if (cs.kind === 'g404_hack') {
      // Cosmic Void Dome Cutscene (3.0s)
      this.gear404Vfx.setCosmicVoidDome(true, this.playerPos, cs.timer);
      rig.humanGroup.position.y = 3.5 + Math.sin(tWorld * 8) * 0.35;
      rig.leftArmPivot.rotation.x = -1.8;
      rig.rightArmPivot.rotation.x = -1.8;
      if (Math.random() < 0.65) {
        this.gear404Vfx.spawnGlitchPanel(
          this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 2, (Math.random() - 0.5) * 8)),
          new THREE.Vector3(0, 4, 0),
          2.0,
          0.85,
          Math.random() < 0.5,
        );
      }
      if (p >= 1) {
        this.gear404Vfx.setCosmicVoidDome(false);
        // Find best target for terminal hacker
        let target: TerminalHackTarget | null = null;
        if (this.krakenBoss.alive && this.playerPos.distanceTo(this.krakenBoss.pos) < 180) {
          target = {
            id: 'kraken_boss',
            name: 'Đại Boss Kraken (Chúa Tể Vực Thẳm)',
            hp: this.krakenBoss.hp,
            maxHp: this.krakenBoss.maxHp,
            kind: 'kraken',
            isKraken: true,
          };
        } else if (this.titanBoss.alive && this.isInTempleArena()) {
          target = {
            id: 'titan_boss',
            name: 'Boss Đại Đế Thức Tỉnh (Titan God)',
            hp: this.titanBoss.hp,
            maxHp: this.titanBoss.maxHp,
            kind: 'titan',
            isKraken: false,
          };
        } else {
          const nearestEnemy = this.enemies
            .filter((e) => e.alive)
            .sort((a, b) => a.pos.distanceTo(this.playerPos) - b.pos.distanceTo(this.playerPos))[0];
          if (nearestEnemy) {
            target = {
              id: nearestEnemy.id,
              name: nearestEnemy.def.name,
              hp: nearestEnemy.hp,
              maxHp: nearestEnemy.def.maxHp,
              kind: 'enemy',
              isKraken: false,
            };
          }
        }
        if (target) {
          this.terminalHackTarget = target;
          this.callbacks.onTerminalHackOpen?.(target);
        }
      }
    } else if (cs.kind === 'g6_storm') {
      const target = cs.targetPoint;
      const skyY = target.y + 66;
      if (p < 0.3) {
        const portalScale = 0.25 + (p / 0.3) * 0.95;
        this.gear6Vfx.setSkyPortal(true, target.x, skyY, target.z, portalScale, cs.timer);
        rig.leftArmPivot.rotation.x = -2.45;
        rig.rightArmPivot.rotation.x = -2.45;
        if (Math.random() < 0.55) {
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 3, 0)),
            new THREE.Vector3(target.x + (Math.random() - 0.5) * 28, skyY, target.z + (Math.random() - 0.5) * 28),
            'black_purple',
            2.1,
            0.25,
          );
        }
      } else {
        this.gear6Vfx.setSkyPortal(true, target.x, skyY, target.z, 1.2, cs.timer);
        rig.leftArmPivot.rotation.x = -1.8 + Math.sin(tWorld * 16) * 0.35;
        rig.rightArmPivot.rotation.x = -1.8 - Math.sin(tWorld * 16) * 0.35;
        this.g6PulseAccum += dt;
        if (this.g6PulseAccum >= 0.19) {
          this.g6PulseAccum = 0;
          const rx = target.x + (Math.random() - 0.5) * 68;
          const rz = target.z + (Math.random() - 0.5) * 68;
          const gy = Math.max(0.35, this.getGroundY(rx, rz));
          this.gear6Vfx.spawnBajrangRainFist(rx, gy, rz, skyY - 2, 1.0 + Math.random() * 0.45);
          soundFX.playRubberSnap(0.75);
        }
      }
    } else if (cs.kind === 'saitama_v') {
      rig.head.rotation.x = p < 0.3 ? 0.25 : -0.05;
      rig.rightArmPivot.rotation.x = -0.35;
      rig.leftArmPivot.rotation.x = 0.2;
    } else if (cs.kind === 'saitama_death') {
      const target = cs.targetPoint;
      const toTarget = _v1.subVectors(target, this.playerPos);
      toTarget.y = 0;
      const dist = toTarget.length();
      if (dist > 0.05) {
        this.playerYaw = Math.atan2(toTarget.x, toTarget.z);
        this.playerRig.root.rotation.y = this.playerYaw;
      }
      if (p < 0.68) {
        // Cock right fist back while blitzing toward target, stopping 1cm in front
        const stopPoint = target.clone().addScaledVector(
          toTarget.normalize(),
          -2.4,
        );
        stopPoint.y = Math.max(this.getGroundY(stopPoint.x, stopPoint.z), target.y);
        this.playerPos.lerp(stopPoint, Math.min(1, dt * 8));
        rig.rightArmPivot.rotation.x = -0.4;
        rig.rightElbowPivot.rotation.x = -1.35;
      } else {
        // Fist shoots forward and HALTS 1cm before face -> colossal rear shockwave blows away sky clouds!
        rig.rightArmPivot.rotation.x = -Math.PI * 0.5;
        rig.rightElbowPivot.rotation.x = 0;
        if ((cs.stageFlags & 1) === 0 && p >= 0.72) {
          cs.stageFlags |= 1;
          const dir = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
          this.adminSaitamaPool.spawnDeathPunchStorm(
            this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(dir, 1.8),
            dir,
          );
          this.cloudBlowAwayTimer = 5.0;
          this.cameraShake = 1.45;
          soundFX.playSeriousPunch();
          this.vfx.spawnRingWave(target, 0xffffff, 4.0, 95, 1.1);
          this.vfx.spawnSphereBurst(target.clone().add(new THREE.Vector3(0, 4, 0)), 0xffffff, 4.5, 46, 0.9);
          this.applyMeleeAreaDamage(target, 110, cs.bajrangDamage, 'DEATH PUNCH', 55, 'saitama', 0, 32);
        }
      }
    }

    if (p >= 1) {
      cs.active = false;
      const finishedKind = cs.kind;
      cs.kind = 'none';
      cs.label = null;
      cs.sub = null;
      soundFX.setCutsceneMuted(false);
      this.gear6Vfx.setAwakeningSphere(false);
      this.gear6Vfx.setSkyPortal(false);
      rig.humanGroup.position.y = 0;
      rig.humanGroup.rotation.set(0, 0, 0);
      rig.head.rotation.set(0, 0, 0);
      rig.leftArmPivot.rotation.set(0, 0, 0);
      rig.rightArmPivot.rotation.set(0, 0, 0);
      rig.leftElbowPivot.rotation.set(0, 0, 0);
      rig.rightElbowPivot.rotation.set(0, 0, 0);
      rig.leftKneePivot.rotation.set(0, 0, 0);
      rig.rightKneePivot.rotation.set(0, 0, 0);
      nika.g3RightFist.visible = false;
      nika.g3RightFist.scale.setScalar(1);
      nika.bajrangFistGroup.visible = false;
      nika.g6MistMouth.visible = false;
      this.gear404Vfx.setCosmicVoidDome(false);
      this.renderer.toneMappingExposure = 1.15;

      if (finishedKind === 'g2') {
        this.setGomuGearImmediate(2);
        this.callbacks.onToast('GEAR 2 KÍCH HOẠT! +70% Tốc Độ & Tàn Ảnh Hồng!', 'success');
      } else if (finishedKind === 'g3') {
        this.setGomuGearImmediate(3);
        this.callbacks.onToast('GEAR 3 KÍCH HOẠT! Nắm Đấm & Chân Khổng Lồ Haki!', 'success');
      } else if (finishedKind === 'g4') {
        this.setGomuGearImmediate(4);
        this.callbacks.onToast('GEAR 4 BOUNDMAN! Culverin Bẻ Góc 90° & King Kong Gun!', 'success');
      } else if (finishedKind === 'g5') {
        this.setGomuGearImmediate(5);
        this.callbacks.onToast(
          'SUN GOD NIKA (GEAR 5)! +200% Sát Thương, Giảm 65% ST Nhận, Bay Tự Do & Toon Force!',
          'success',
        );
      } else if (finishedKind === 'g6') {
        this.setGomuGearImmediate(6);
        this.callbacks.onToast(
          'SECRET FORM · GEAR 6 THỨC TỈNH! +500% Sát Thương, Giảm 80% ST Nhận & Biến Hình Địa Hình Cao Su!',
          'success',
        );
      } else if (finishedKind === 'g404') {
        this.setGomuGearImmediate(404);
        this.callbacks.onToast(
          'GEAR 404 KÍCH HOẠT! +1000% Sức Mạnh & Error Matrix System Hacker!',
          'success',
        );
      } else if (finishedKind === 'g6_storm') {
        this.callbacks.onToast('HITO HITO STORM HOÀN TẤT! Mặt đất đã biến thành cao su!', 'success');
      }
      this.emitHudState();
    }
  }

  private updateGomuSkills(dt: number, tWorld: number): void {
    const nika = this.playerRig.nikaRig;

    // 1. Elastic Stretch Limb Mesh (M1 / Bazooka / Grizzly Magnum / Kong Gun)
    if (this.stretchState.active) {
      const ss = this.stretchState;
      ss.timer += dt;
      ss.airRingAccum += dt;
      const p = THREE.MathUtils.clamp(ss.timer / ss.duration, 0, 1);

      let ext = 0;
      if (ss.isG4Kong) {
        // Boundman Kong Gun: brief compression inside forearm (0..0.18), then explosive launch!
        if (p < 0.18) {
          ext = 0.04;
          if (!ss.kongCompressed) {
            ss.kongCompressed = true;
            const compPos = this.playerPos.clone().add(new THREE.Vector3(0, 1.72, 0)).addScaledVector(ss.dir, 0.85);
            this.nikaVfx.spawnAirRing(compPos, ss.dir, 0xff1e38, 1.75, 0.35, 0.16, 1, true);
          }
        } else {
          const ep = (p - 0.18) / 0.82;
          ext = ep < 0.38 ? Math.sin((ep / 0.38) * (Math.PI * 0.5)) : Math.cos(((ep - 0.38) / 0.62) * (Math.PI * 0.5));
        }
      } else {
        // Smooth elastic snap out & spring rebound
        ext = p < 0.42 ? Math.sin((p / 0.42) * (Math.PI * 0.5)) : Math.cos(((p - 0.42) / 0.58) * (Math.PI * 0.5));
      }

      const len = Math.max(0.45, ss.maxLen * ext);
      const scaleThick = ss.isGiant ? 2.6 : ss.isG4Kong ? 1.9 : 1.0;
      const trailHex = ss.isG4Kong
        ? 0xff1e38
        : ss.isGiant
          ? ss.isG5
            ? 0xffffff
            : 0xc026d3
          : this.gomuGear === 2
            ? 0xfb7185
            : 0xffffff;

      const placeLimb = (limbGroup: THREE.Group, lateralOffset: number) => {
        limbGroup.visible = true;
        const sideRightX = Math.cos(this.playerYaw);
        const sideRightZ = -Math.sin(this.playerYaw);
        limbGroup.position.set(
          lateralOffset * sideRightX,
          ss.originOffset.y,
          lateralOffset * sideRightZ,
        );
        const worldOrigin = this.playerPos.clone().add(limbGroup.position);
        const worldTarget = worldOrigin.clone().addScaledVector(ss.dir, len);
        limbGroup.lookAt(worldTarget);
        const shaft = limbGroup.getObjectByName('shaft');
        const cap = limbGroup.getObjectByName('cap');
        const trail = limbGroup.getObjectByName('trail') as THREE.Mesh | undefined;
        if (shaft) {
          shaft.scale.set(scaleThick, scaleThick, len);
          shaft.position.z = len * 0.5;
        }
        if (cap) {
          cap.scale.setScalar(scaleThick * (ss.isG5 ? 1.35 : 1.0));
          cap.position.z = len;
        }
        if (trail) {
          trail.visible = ext > 0.12;
          trail.scale.set(scaleThick * 1.18, Math.min(2.4, len * 0.45), scaleThick * 1.18);
          trail.position.z = Math.max(0.25, len - 0.7);
          const tMat = trail.material as THREE.MeshBasicMaterial;
          tMat.color.setHex(trailHex);
          tMat.opacity = Math.max(0.18, ext * 0.65);
        }
      };

      nika.stretchLeftArm.visible = false;
      nika.stretchRightArm.visible = false;
      nika.stretchLeg.visible = false;

      if (ss.limb === 'rightArm') placeLimb(nika.stretchRightArm, 0.55);
      else if (ss.limb === 'leftArm') placeLimb(nika.stretchLeftArm, -0.55);
      else if (ss.limb === 'leg') placeLimb(nika.stretchLeg, 0.2);
      else if (ss.limb === 'bothArms') {
        placeLimb(nika.stretchLeftArm, -0.58);
        placeLimb(nika.stretchRightArm, 0.58);
      }

      // Dynamic wrist Air Rings & Gear 4 Conqueror trail during punch extension
      const ringStep = this.gomuGear === 2 ? 0.048 : 0.085;
      if (ext > 0.2 && ss.airRingAccum >= ringStep) {
        ss.airRingAccum = 0;
        const tipPos = this.playerPos
          .clone()
          .add(new THREE.Vector3(0, ss.originOffset.y, 0))
          .addScaledVector(ss.dir, Math.max(1.2, len * 0.88));
        if (ss.isG4Kong) {
          this.nikaVfx.spawnAirRing(tipPos, ss.dir, 0xff1e38, 0.75, 2.8, 0.22, 16, true);
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 1.7, 0)),
            tipPos,
            'red_black',
            1.15,
            0.18,
          );
        } else if (this.gomuGear === 2) {
          this.nikaVfx.spawnAirRing(tipPos, ss.dir, Math.random() < 0.5 ? 0xffffff : 0xff2a55, 0.5, 2.35, 0.22, 22, true);
        } else if (this.gomuGear === 1) {
          this.nikaVfx.spawnAirRing(tipPos, ss.dir, 0xffffff, 0.45, 1.8, 0.2, 14, true);
        } else if (this.gomuGear === 3) {
          this.nikaVfx.spawnAirRing(tipPos, ss.dir, 0xc026d3, 0.9, 3.2, 0.24, 14, true);
        }
      }

      if (p >= 1) {
        ss.active = false;
        nika.stretchLeftArm.visible = false;
        nika.stretchRightArm.visible = false;
        nika.stretchLeg.visible = false;
      }
    }

    // 2. [Z] Gatling / Jet Gatling / Elephant Gatling / Kong Organ / Dawn Gatling
    if (this.gatlingState.active) {
      const gs = this.gatlingState;
      gs.timer += dt;
      gs.fistAccum += dt;
      gs.tickAccum += dt;
      this.playerYaw = this.camYaw + Math.PI;
      const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
      const aimDir = this.getAimDirection(forward);

      if (gs.gear === 4) {
        this.cameraShake = Math.max(this.cameraShake, 0.18);
        nika.g4OrganArms.forEach((arm, idx) => {
          arm.visible = true;
          arm.position.z = 0.14 + Math.sin(tWorld * 48 + idx * 1.8) * 0.48;
        });
      }

      const spawnInterval = gs.gear === 2 || gs.gear === 5 ? 0.028 : gs.gear === 4 ? 0.036 : 0.045;
      while (gs.fistAccum >= spawnInterval) {
        gs.fistAccum -= spawnInterval;
        if (gs.gear === 3) {
          // Giant glossy dark-purple Haki fists raining from the sky onto aim zone!
          const impact = this.playerPos.clone().addScaledVector(forward, 11);
          const skyOrigin = impact.clone().add(
            new THREE.Vector3((Math.random() - 0.5) * 10, 19 + Math.random() * 6, (Math.random() - 0.5) * 10),
          );
          const downDir = new THREE.Vector3(forward.x * 0.18, -1, forward.z * 0.18).normalize();
          this.nikaVfx.spawnGatlingFist(
            skyOrigin,
            downDir,
            66,
            0x06040b,
            0xa855f7,
            0xc026d3,
            2.95,
            0.34,
            0xc026d3,
          );
        } else {
          const sideX = Math.cos(this.playerYaw);
          const sideZ = -Math.sin(this.playerYaw);
          const spread = (Math.random() - 0.5) * (gs.gear === 4 ? 3.4 : 2.2);
          const origin = this.playerPos
            .clone()
            .add(new THREE.Vector3(sideX * spread, 1.15 + Math.random() * 1.45, sideZ * spread))
            .addScaledVector(aimDir, 1.2);
          const fColor =
            gs.gear === 5 ? 0xffffff : gs.gear === 4 ? 0x160409 : gs.gear === 2 ? 0xfb7185 : 0xf6c89f;
          const eColor =
            gs.gear === 5 ? 0xe0e7ff : gs.gear === 4 ? 0xff1e38 : gs.gear === 2 ? 0xf43f5e : 0x000000;
          const tColor =
            gs.gear === 5 ? 0xc084fc : gs.gear === 4 ? 0xff1e38 : gs.gear === 2 ? 0xff2a55 : 0xffffff;
          const ringHex =
            gs.gear === 4 ? 0xff1e38 : gs.gear === 2 ? (Math.random() < 0.5 ? 0xffffff : 0xff2a55) : 0xffffff;
          const sc = gs.gear === 5 ? 2.1 : gs.gear === 4 ? 1.9 : 1.0;
          this.nikaVfx.spawnGatlingFist(origin, aimDir, gs.gear === 2 ? 76 : 60, fColor, eColor, tColor, sc, 0.25, ringHex);

          // Supersonic Air Rings in Gear 1 / Gear 2 / Gear 4
          if (gs.gear === 2) {
            this.nikaVfx.spawnAirRing(
              origin.clone().addScaledVector(aimDir, 1.5),
              aimDir,
              Math.random() < 0.55 ? 0xffffff : 0xff2a55,
              0.42,
              2.25,
              0.2,
              28,
              true,
            );
          } else if (gs.gear === 1 && Math.random() < 0.45) {
            this.nikaVfx.spawnAirRing(origin.clone().addScaledVector(aimDir, 1.4), aimDir, 0xffffff, 0.4, 1.65, 0.2, 16, true);
          } else if (gs.gear === 4 && Math.random() < 0.65) {
            this.nikaVfx.spawnAirRing(
              origin.clone().addScaledVector(aimDir, 1.8),
              aimDir,
              Math.random() < 0.7 ? 0xff1e38 : 0x160409,
              0.72,
              3.2,
              0.24,
              24,
              true,
            );
          }
        }
      }

      if (gs.tickAccum >= 0.17) {
        gs.tickAccum = 0;
        const hitCenter = this.playerPos.clone().addScaledVector(forward, gs.gear === 3 ? 11.0 : 8.5);
        const rad = gs.gear === 5 ? 12.5 : gs.gear >= 3 ? 10.5 : 8.5;
        this.applyMeleeAreaDamage(hitCenter, rad, gs.damagePerTick, 'Gatling', 3, 'gomu', 0, 2);
        if (gs.gear === 5) {
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
            hitCenter.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 1.5, (Math.random() - 0.5) * 6)),
            'black_purple',
            1.35,
            0.2,
          );
          this.nikaVfx.spawnToonStars(hitCenter, 3, 0xfef08a);
        } else if (gs.gear === 4) {
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 2.0, 0)),
            hitCenter.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5.5, 1.2, (Math.random() - 0.5) * 5.5)),
            'red_black',
            1.28,
            0.22,
          );
          this.vfx.spawnRingWave(hitCenter, 0xff1e38, 1.0, 7.2, 0.28);
        } else if (gs.gear === 3) {
          // Elephant Gatling: ground shockwaves + dust columns + continuous seismic crack pulses
          const gY = Math.max(0.25, this.getGroundY(hitCenter.x, hitCenter.z));
          const groundImpact = new THREE.Vector3(
            hitCenter.x + (Math.random() - 0.5) * 4.5,
            gY,
            hitCenter.z + (Math.random() - 0.5) * 4.5,
          );
          this.vfx.spawnRingWave(groundImpact, 0xa855f7, 1.2, 9.5, 0.35);
          this.nikaVfx.spawnSmokePuff(
            groundImpact,
            new THREE.Vector3((Math.random() - 0.5) * 3, 10 + Math.random() * 6, (Math.random() - 0.5) * 3),
            0xd6d3d1,
            1.1,
            3.4,
            0.55,
            0x78716c,
          );
          this.nikaVfx.spawnLightningBolt(
            groundImpact.clone().add(new THREE.Vector3(0, 6, 0)),
            groundImpact,
            'black_purple',
            1.05,
            0.2,
          );
          if (Math.random() < 0.48) {
            this.nikaVfx.spawnSeismicCrater(groundImpact, 11.5, 2.1, 5, 'nika');
          }
          this.cameraShake = Math.max(this.cameraShake, 0.24);
        } else if (gs.gear === 2) {
          this.nikaVfx.spawnAfterimage(this.playerPos, this.playerYaw, 0xfb7185, 1.0);
        }
      }

      if (gs.timer >= gs.duration) {
        gs.active = false;
        nika.g4OrganArms.forEach((arm) => (arm.visible = false));
      }
    }

    // 3. Gear 4 [X]: Culverin (Python) 2-bend 90-degree zig-zag homing arm + glowing crimson energy ribbon
    if (this.culverinState.active) {
      const cs = this.culverinState;
      cs.timer += dt;
      cs.lightningAccum += dt;
      const p = THREE.MathUtils.clamp(cs.timer / cs.duration, 0, 1);
      const shoulder = this.playerPos.clone().add(new THREE.Vector3(0, 1.85, 0));
      const target = this.findEnemyNearCrosshair(shoulder, 60) ?? shoulder.clone().addScaledVector(cs.dir, 26);

      if (p < 0.3) {
        const f = p / 0.3;
        cs.elbowPos.copy(shoulder).addScaledVector(cs.dir, 11 * f);
        cs.bend2Pos.copy(cs.elbowPos);
        cs.fistPos.copy(cs.elbowPos);
      } else if (p < 0.62) {
        if (!cs.bent) {
          cs.bent = true;
          soundFX.playRubberSnap(0.78);
          this.vfx.spawnRingWave(cs.elbowPos, 0xff1e38, 0.85, 6.2, 0.3);
          this.nikaVfx.spawnAirRing(cs.elbowPos, cs.dir, 0xff1e38, 0.7, 2.8, 0.24, 6, true);
          this.nikaVfx.spawnLightningBolt(shoulder, cs.elbowPos, 'red_black', 1.3, 0.26);
        }
        // Sharp 90-degree perpendicular flank bend!
        const perp = new THREE.Vector3(-cs.dir.z, 0.18, cs.dir.x).normalize();
        const flankTarget = cs.elbowPos.clone().addScaledVector(perp, 9.5);
        const f2 = (p - 0.3) / 0.32;
        cs.bend2Pos.lerpVectors(cs.elbowPos, flankTarget, f2);
        cs.fistPos.copy(cs.bend2Pos);
      } else {
        if (!cs.bent2) {
          cs.bent2 = true;
          soundFX.playRubberSnap(0.72);
          this.vfx.spawnRingWave(cs.bend2Pos, 0xff1e38, 0.9, 6.8, 0.32);
          const toTargetDir = target.clone().sub(cs.bend2Pos).normalize();
          this.nikaVfx.spawnAirRing(cs.bend2Pos, toTargetDir, 0xff1e38, 0.75, 3.2, 0.25, 10, true);
          this.nikaVfx.spawnLightningBolt(cs.elbowPos, cs.bend2Pos, 'red_black', 1.4, 0.28);
        }
        const f3 = (p - 0.62) / 0.38;
        cs.fistPos.lerpVectors(cs.bend2Pos, target, Math.min(1, f3 * 1.25));
        if (!cs.hitDone && f3 >= 0.68) {
          cs.hitDone = true;
          this.vfx.spawnSphereBurst(cs.fistPos, 0xdc2626, 1.5, 9.5, 0.45);
          this.vfx.spawnRingWave(cs.fistPos, 0xff1e38, 1.3, 12.0, 0.48);
          this.nikaVfx.spawnLightningBolt(cs.bend2Pos, cs.fistPos, 'red_black', 1.65, 0.34);
          this.nikaVfx.spawnLightningBolt(cs.elbowPos, cs.fistPos, 'red_black', 1.35, 0.28);
          this.cameraShake = Math.max(this.cameraShake, 0.46);
          this.applyMeleeAreaDamage(cs.fistPos, 11.5, cs.damage, 'Culverin', 22, 'gomu', 0, 10);
        }
      }

      if (cs.lightningAccum >= 0.065) {
        cs.lightningAccum = 0;
        this.nikaVfx.spawnLightningBolt(
          cs.elbowPos,
          cs.fistPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4)),
          'red_black',
          1.15,
          0.16,
        );
      }

      // Position Haki arm segments + glowing crimson energy ribbon sheath cleanly across shoulder -> bend1 -> bend2 -> fist
      const segs = nika.culverinSegments;
      const glowSegs = nika.culverinGlowSegments;
      const placeSeg = (idx: number, a: THREE.Vector3, b: THREE.Vector3) => {
        const mesh = segs[idx];
        const glow = glowSegs[idx];
        _v1.subVectors(b, a);
        const len = Math.max(0.1, _v1.length());
        _v1.normalize();
        mesh.position.copy(a).addScaledVector(_v1, len * 0.5);
        mesh.quaternion.setFromUnitVectors(_worldUp, _v1);
        mesh.scale.set(1, len, 1);
        if (glow) {
          glow.position.copy(mesh.position);
          glow.quaternion.copy(mesh.quaternion);
          glow.scale.set(1.0 + Math.sin(tWorld * 24 + idx) * 0.14, len * 1.02, 1.0 + Math.cos(tWorld * 24 + idx) * 0.14);
        }
      };
      const mid1 = shoulder.clone().lerp(cs.elbowPos, 0.5);
      placeSeg(0, shoulder, mid1);
      placeSeg(1, mid1, cs.elbowPos);
      placeSeg(2, cs.elbowPos, cs.bend2Pos);
      placeSeg(3, cs.bend2Pos, cs.fistPos);

      nika.culverinFist.position.copy(cs.fistPos);
      const lookDir = cs.fistPos.clone().sub(cs.bend2Pos);
      if (lookDir.lengthSq() < 0.01) lookDir.copy(cs.dir);
      nika.culverinFist.lookAt(cs.fistPos.clone().add(lookDir));

      if (p >= 1) {
        cs.active = false;
        nika.culverinGroup.visible = false;
      }
    }

    // 3B. Gear 3 [C]: Thor Elephant Gun — overhead golden lightning charge + thunder slam
    if (this.thorState.active) {
      const ts = this.thorState;
      ts.timer += dt;
      const p = THREE.MathUtils.clamp(ts.timer / ts.duration, 0, 1);
      nika.g3RightFist.visible = true;
      if (p < 0.62) {
        this.playerRig.rightArmPivot.rotation.x = -2.85;
        this.playerRig.rightElbowPivot.rotation.x = -0.2;
        const chargeScale = 1.05 + (p / 0.62) * 0.45;
        nika.g3RightFist.scale.setScalar(chargeScale);
        if (Math.random() < 0.55) {
          const fistOrigin = this.playerPos.clone().add(new THREE.Vector3(0.7, 3.6, 0));
          this.nikaVfx.spawnLightningBolt(
            fistOrigin,
            fistOrigin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 5)),
            'yellow',
            1.25,
            0.18,
          );
        }
      } else {
        this.playerRig.rightArmPivot.rotation.x = 0.45;
        if (!ts.impactDone) {
          ts.impactDone = true;
          soundFX.playThunderCrack();
          soundFX.playBajrangSlam();
          this.vfx.spawnPillar(ts.targetPos, 0xfef08a, 5.2, 28, 0.62);
          this.vfx.spawnRingWave(ts.targetPos, 0xfacc15, 2.0, 17.5, 0.55);
          this.vfx.spawnRingWave(ts.targetPos, 0xa855f7, 1.6, 14.0, 0.5);
          this.nikaVfx.spawnPressureCone(
            ts.targetPos.clone().add(new THREE.Vector3(0, 7, 0)),
            new THREE.Vector3(0, -1, 0),
            0xfacc15,
            0xffffff,
            1.6,
            0.38,
            18,
          );
          for (let b = 0; b < 8; b++) {
            const ang = (b / 8) * Math.PI * 2;
            this.nikaVfx.spawnLightningBolt(
              ts.targetPos.clone().add(new THREE.Vector3(0, 16, 0)),
              ts.targetPos.clone().add(new THREE.Vector3(Math.cos(ang) * 8.5, 0.4, Math.sin(ang) * 8.5)),
              b % 3 === 0 ? 'black_purple' : 'yellow',
              1.55,
              0.38,
            );
          }
          this.nikaVfx.spawnSeismicCrater(ts.targetPos, 17, 3.8, 16, 'nika');
          this.cameraShake = Math.max(this.cameraShake, 0.62);
          this.applyMeleeAreaDamage(ts.targetPos, 15.5, ts.damage, 'Thor Elephant Gun', 20, 'gomu', 0, 16);
        }
      }
      if (p >= 1) {
        ts.active = false;
        nika.g3RightFist.visible = false;
        nika.g3RightFist.scale.setScalar(1);
        this.playerRig.rightArmPivot.rotation.x = 0;
        this.playerRig.rightElbowPivot.rotation.x = 0;
      }
    }

    // 4. Gear 5 [X]: Gomu Gomu no Kaminari
    if (this.kaminariState.active) {
      const ks = this.kaminariState;
      ks.timer += dt;
      const p = THREE.MathUtils.clamp(ks.timer / ks.duration, 0, 1);
      if (p < 0.42) {
        nika.kaminariBoltGroup.position.copy(this.playerPos).add(new THREE.Vector3(0.8, 3.2, 0.8));
        nika.kaminariBoltGroup.rotation.z = Math.sin(tWorld * 14) * 0.25;
      } else {
        if (!ks.thrown) {
          ks.thrown = true;
          ks.startPos.copy(nika.kaminariBoltGroup.position);
          soundFX.playThunderCrack();
        }
        const f2 = (p - 0.42) / 0.58;
        nika.kaminariBoltGroup.position.lerpVectors(ks.startPos, ks.targetPos, Math.min(1, f2 * 1.25));
        nika.kaminariBoltGroup.lookAt(ks.targetPos);
        if (!ks.impactDone && f2 >= 0.78) {
          ks.impactDone = true;
          soundFX.playThunderCrack();
          this.cameraShake = Math.max(this.cameraShake, 0.7);
          this.vfx.spawnPillar(ks.targetPos, 0xfef08a, 5.5, 36, 0.65);
          this.vfx.spawnRingWave(ks.targetPos, 0xfacc15, 2.5, 22.0, 0.6);
          this.nikaVfx.spawnSeismicCrater(ks.targetPos, 22, 3.8, 18);
          this.nikaVfx.spawnToonStars(ks.targetPos.clone().add(new THREE.Vector3(0, 3, 0)), 10, 0xfef08a);
          for (let b = 0; b < 8; b++) {
            const ang = (b / 8) * Math.PI * 2;
            this.nikaVfx.spawnLightningBolt(
              ks.targetPos.clone().add(new THREE.Vector3(0, 18, 0)),
              ks.targetPos.clone().add(new THREE.Vector3(Math.cos(ang) * 14, 0.5, Math.sin(ang) * 14)),
              b % 2 === 0 ? 'yellow' : 'black_purple',
              1.9,
              0.38,
            );
          }
          this.applyMeleeAreaDamage(ks.targetPos, 20.0, ks.damage, 'Gomu Kaminari', 24, 'gomu', 0, 18);
        }
      }
      if (p >= 1) {
        ks.active = false;
        nika.kaminariBoltGroup.visible = false;
      }
    }

    // 5. Gear 1/2 [C]: Red Hawk (3-layer fire windup + red-black lightning + 3D Fire-Hawk explosion + scorched crater)
    if (this.redHawkState.active) {
      const rh = this.redHawkState;
      rh.timer += dt;
      const p = THREE.MathUtils.clamp(rh.timer / rh.duration, 0, 1);
      if (p < 0.45) {
        this.playerRig.rightArmPivot.rotation.x = 1.25;
        nika.redHawkArmAura.visible = true;
        const flicker = 0.92 + Math.sin(tWorld * 45) * 0.16;
        nika.redHawkArmAura.scale.setScalar(flicker);
        nika.redHawkArmAura.rotation.y += dt * 14;
        const fireOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
        this.vfx.spawnFireParticles(fireOrigin, 4, {
          speedMin: 2.5,
          speedMax: 10,
          spread: 0.75,
          colors: [0xffffff, 0xfacc15, 0xf97316, 0xff2a00],
        });
        if (Math.random() < 0.4) {
          this.nikaVfx.spawnLightningBolt(
            fireOrigin,
            fireOrigin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.2, 0.8, (Math.random() - 0.5) * 2.2)),
            'red_black',
            0.95,
            0.16,
          );
        }
      } else {
        nika.redHawkArmAura.visible = false;
        if (!rh.dashed) {
          rh.dashed = true;
          soundFX.playSteamBurst();
          soundFX.playElemental('flame');
          this.playerPos.addScaledVector(rh.dir, 14);
          const impactPos = this.playerPos.clone().addScaledVector(rh.dir, 3.8);
          impactPos.y = Math.max(0.35, this.getGroundY(impactPos.x, impactPos.z));
          this.nikaVfx.spawnRedHawkWings(impactPos.clone().add(new THREE.Vector3(0, 1.85, 0)), rh.dir);
          this.nikaVfx.spawnPressureCone(
            impactPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
            rh.dir,
            0xff4500,
            0xfacc15,
            1.6,
            0.46,
            26,
          );
          for (let b = 0; b < 3; b++) {
            this.nikaVfx.spawnLightningBolt(
              this.playerPos.clone().add(new THREE.Vector3(0, 1.6, 0)),
              impactPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 1.6 + Math.random(), (Math.random() - 0.5) * 3)),
              'red_black',
              1.4,
              0.3,
            );
          }
          this.vfx.spawnFireParticles(impactPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 36, {
            speedMin: 6,
            speedMax: 24,
            spread: 1.8,
            colors: [0xffffff, 0xfacc15, 0xf97316, 0xff1a00],
          });
          this.nikaVfx.spawnSeismicCrater(impactPos, 11.5, 3.2, 8, 'lava');
          this.vfx.spawnSphereBurst(impactPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xff4500, 1.7, 12.0, 0.5);
          this.vfx.spawnRingWave(impactPos, 0xfacc15, 1.6, 14.5, 0.52);
          this.cameraShake = Math.max(this.cameraShake, 0.48);
          this.applyMeleeAreaDamage(impactPos, 12.5, rh.damage, 'Red Hawk', 24, 'gomu', 0, 12);
        }
      }
      if (p >= 1) {
        rh.active = false;
        nika.redHawkArmAura.visible = false;
        this.playerRig.rightArmPivot.rotation.x = 0;
      }
    }

    // 6. Gear 4 [C]: King Kong Gun — vortex wind rings + 5x Boundman fist + 3-tier Conqueror explosion & lava crater
    if (this.kingKongState.active) {
      const kk = this.kingKongState;
      kk.timer += dt;
      const p = THREE.MathUtils.clamp(kk.timer / kk.duration, 0, 1);
      nika.kingKongFist.visible = true;
      for (let v = 0; v < nika.kingKongVortexRings.length; v++) {
        const vr = nika.kingKongVortexRings[v];
        vr.rotation.z += dt * (9 + v * 3.5);
        vr.rotation.y += dt * (v % 2 === 0 ? 5 : -6);
      }
      if (p < 0.62) {
        const inflate = 1.0 + (p / 0.62) * 4.1; // Up to 5.1x giant fist!
        nika.kingKongFist.scale.setScalar(inflate);
        this.playerRig.rightArmPivot.rotation.x = -2.45;
        if (Math.random() < 0.65) {
          const fOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 3.8, 0));
          this.nikaVfx.spawnLightningBolt(
            fOrigin,
            fOrigin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 7.5, (Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 7.5)),
            'red_black',
            1.4,
            0.22,
          );
        }
      } else {
        this.playerRig.rightArmPivot.rotation.x = 0.28;
        if (!kk.impactDone) {
          kk.impactDone = true;
          const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
          const slamPos = this.playerPos.clone().addScaledVector(forward, 6.8);
          slamPos.y = Math.max(0.4, this.getGroundY(slamPos.x, slamPos.z));
          soundFX.playBajrangSlam();
          soundFX.playThunderCrack();
          this.cameraShake = Math.max(this.cameraShake, 0.92);
          // Lava-cracked glowing earth + 28 flying rock debris
          this.nikaVfx.spawnSeismicCrater(slamPos, 28, 4.6, 28, 'lava');
          // 3 expanding Conqueror shockwave tiers
          this.vfx.spawnRingWave(slamPos, 0xff1e38, 2.8, 26.0, 0.7);
          this.vfx.spawnRingWave(slamPos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x16040b, 2.2, 21.0, 0.6);
          this.vfx.spawnRingWave(slamPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfacc15, 1.6, 16.5, 0.52);
          this.nikaVfx.spawnAirRing(
            slamPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
            new THREE.Vector3(0, 1, 0),
            0xff1e38,
            2.2,
            11.0,
            0.55,
            10,
            true,
          );
          for (let b = 0; b < 10; b++) {
            const ang = (b / 10) * Math.PI * 2;
            this.nikaVfx.spawnLightningBolt(
              slamPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
              slamPos.clone().add(new THREE.Vector3(Math.cos(ang) * 14, 1.5 + Math.random() * 9, Math.sin(ang) * 14)),
              'red_black',
              1.65,
              0.36,
            );
          }
          this.applyMeleeAreaDamage(slamPos, 21.0, kk.damage, 'King Kong Gun', 28, 'gomu', 0, 20);
        }
      }
      if (p >= 1) {
        kk.active = false;
        nika.kingKongFist.visible = false;
        nika.kingKongFist.scale.setScalar(1);
        this.playerRig.rightArmPivot.rotation.x = 0;
      }
    }

    // 7. [F] Rubber Rocket / Gear 5 White Rocket / Gear 6 White Dawn Rocket
    if (this.rocketState.active) {
      const rs = this.rocketState;
      rs.timer += dt;
      const p = THREE.MathUtils.clamp(rs.timer / rs.duration, 0, 1);
      if (rs.kind === 'rubber') {
        if (p > 0.28) {
          const f = (p - 0.28) / 0.72;
          this.playerPos.lerpVectors(rs.startPos, rs.targetPos, f);
          this.playerVel.y = 0;
        }
      } else {
        this.playerPos.lerpVectors(rs.startPos, rs.targetPos, p);
        this.playerVel.y = 0;
        this.nikaVfx.spawnAfterimage(
          this.playerPos,
          this.playerYaw,
          this.gomuGear === 6 ? 0xd6bcfa : 0xffffff,
          this.gomuGear === 6 ? 1.15 : 1.08,
        );
        if (Math.random() < 0.72) {
          this.nikaVfx.spawnSmokePuff(this.playerPos, new THREE.Vector3(0, 2, 0), 0xf8faff, 0.7, 2.2, 0.5);
          this.nikaVfx.spawnLightningBolt(
            this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
            this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 6)),
            this.gomuGear === 6 && Math.random() < 0.4 ? 'red_black' : 'black_purple',
            this.gomuGear === 6 ? 1.5 : 1.3,
            0.22,
          );
        }
        for (const e of this.enemies) {
          if (!e.alive || rs.hitIds.has(e.id)) continue;
          if (Math.hypot(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z) <= 7.2 + e.def.scale) {
            rs.hitIds.add(e.id);
            this.damageEnemy(e, rs.damage, 18, this.playerPos, 'gomu', 0, 12);
            this.nikaVfx.spawnToonStars(e.pos.clone().add(new THREE.Vector3(0, 2, 0)), 5, 0xf6ad55);
          }
        }
      }
      if (p >= 1) {
        rs.active = false;
        if (rs.kind === 'rubber') {
          this.vfx.spawnRingWave(this.playerPos, 0xfef08a, 1.0, 8.0, 0.38);
          this.applyMeleeAreaDamage(this.playerPos, 8.0, rs.damage, 'Rubber Rocket', 15, 'gomu', 0, 8);
        } else if (this.gomuGear === 6) {
          this.vfx.spawnRingWave(this.playerPos, 0xd6bcfa, 1.6, 14.0, 0.45);
          this.applyMeleeAreaDamage(this.playerPos, 11.0, rs.damage * 0.75, 'White Dawn Rocket', 18, 'gomu', 0, 12);
        }
      }
    }

    // 8. Gear 6 [Z]: Dawn Star Drop (360 Somersault + 3-Layer Haki Slam + 60m Trench + Kneel Stagger)
    if (this.dawnStarState.active) {
      const ds = this.dawnStarState;
      ds.timer += dt;
      const p = THREE.MathUtils.clamp(ds.timer / ds.duration, 0, 1);
      if (p < 0.48) {
        const fp = p / 0.48;
        this.playerPos.lerpVectors(ds.startPos, ds.targetPos, fp * 0.82);
        this.playerPos.y = Math.max(ds.startPos.y, ds.targetPos.y) + Math.sin(fp * Math.PI) * 14.0;
        this.playerRig.humanGroup.rotation.x = fp * Math.PI * 2;
        this.playerRig.rightArmPivot.rotation.x = -2.2;
      } else {
        this.playerRig.humanGroup.rotation.x = 0;
        this.playerRig.rightArmPivot.rotation.x = 0.55;
        this.playerPos.lerp(ds.targetPos, Math.min(1, dt * 18));
        if (!ds.slammed) {
          ds.slammed = true;
          const forward = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
          const gy = Math.max(0.35, this.getGroundY(ds.targetPos.x, ds.targetPos.z));
          const isError404 = this.gomuGear === 404;
          this.rubberTerrain.triggerTrench(ds.targetPos, forward, gy, isError404);
          this.triggerImpactFrame(0.08, 0.12);
          soundFX.playGear6ImpactBoom();
          soundFX.playThunderCrack();
          this.cameraShake = Math.max(this.cameraShake, 0.92);
          this.vfx.spawnPillar(ds.targetPos, isError404 ? 0x00f0ff : 0xf8faff, 4.0, 36, 0.65);
          this.vfx.spawnRingWave(ds.targetPos, isError404 ? 0xff003c : 0xe53e3e, 2.5, 28.0, 0.68);
          this.vfx.spawnRingWave(ds.targetPos, isError404 ? 0x00f0ff : 0x805ad5, 2.0, 22.0, 0.6);
          this.nikaVfx.spawnToonStars(ds.targetPos.clone().add(new THREE.Vector3(0, 3.2, 0)), 14, isError404 ? 0x00f0ff : 0xf6ad55);
          for (let b = 0; b < 8; b++) {
            const ang = (b / 8) * Math.PI * 2;
            this.nikaVfx.spawnLightningBolt(
              ds.targetPos.clone().add(new THREE.Vector3(0, 2.5, 0)),
              ds.targetPos.clone().add(new THREE.Vector3(Math.cos(ang) * 16, 1 + Math.random() * 8, Math.sin(ang) * 16)),
              isError404 ? 'error_cyan_red' : b % 2 === 0 ? 'red_black' : 'black_purple',
              1.85,
              0.38,
            );
          }
          if (isError404) {
            this.gear404Vfx.spawnGlitchPanel(ds.targetPos, new THREE.Vector3(0, 6, 0), 2.4, 1.0, true);
          }
          // Apply Star Drop damage along the 60m trench
          const trenchCenter = ds.targetPos.clone().addScaledVector(forward, 18);
          this.applyMeleeAreaDamage(trenchCenter, 26.0, ds.damage, isError404 ? '404 Star Drop' : 'Dawn Star Drop', 26, 'gomu', 0, 18);
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (Math.hypot(e.pos.x - trenchCenter.x, e.pos.z - trenchCenter.z) <= 28 + e.def.scale) {
              e.kneelTimer = Math.max(e.kneelTimer, 2.2);
              if (isError404) {
                e.armorBreakTimer = 10.0;
              }
            }
          }
          if (isError404) {
            if (this.titanBoss.alive && this.isInTempleArena() && this.titanBoss.pos.distanceTo(trenchCenter) < 40) {
              this.titanArmorBreakTimer = 10.0;
            }
            if (this.krakenBoss.alive && this.krakenBoss.pos.distanceTo(trenchCenter) < 55) {
              this.krakenBoss.armorBreakTimer = 10.0;
            }
          }
        }
      }
      if (p >= 1) {
        ds.active = false;
        this.playerRig.humanGroup.rotation.x = 0;
        this.playerRig.rightArmPivot.rotation.x = 0;
      }
    }

    // 9. Gear 6 [X]: Dawn Carpet (4s Rolling Rubber Terrain Waves across 120m diameter)
    if (this.dawnCarpetState.active) {
      const dc = this.dawnCarpetState;
      dc.timer += dt;
      dc.tickAccum += dt;
      if (dc.tickAccum >= 0.36) {
        dc.tickAccum = 0;
        const rx = dc.center.x + (Math.random() - 0.5) * 44;
        const rz = dc.center.z + (Math.random() - 0.5) * 44;
        const burstPos = new THREE.Vector3(rx, dc.center.y + 0.5, rz);
        this.vfx.spawnRingWave(burstPos, Math.random() < 0.5 ? 0xf8faff : 0xd6bcfa, 2.0, 26.0, 0.55);
        this.nikaVfx.spawnToonStars(burstPos.clone().add(new THREE.Vector3(0, 2.5, 0)), 5, 0xf6ad55);
        this.nikaVfx.spawnLightningBolt(
          dc.center.clone().add(new THREE.Vector3(0, 3, 0)),
          burstPos.clone().add(new THREE.Vector3(0, 2, 0)),
          Math.random() < 0.4 ? 'red_black' : 'black_purple',
          1.55,
          0.24,
        );
        this.cameraShake = Math.max(this.cameraShake, 0.32);
        this.applyMeleeAreaDamage(dc.center, 58.0, dc.damagePerTick, 'Dawn Carpet', 14, 'gomu', 0, 16);
      }
      if (dc.timer >= dc.duration) {
        dc.active = false;
      }
    }

    // 10. Gear 6 [C]: Dawn Pinball (Twin Rubber Walls + Light-Web Supersonic Ricochet)
    if (this.dawnPinballState.active) {
      const dp = this.dawnPinballState;
      dp.timer += dt;
      const p = THREE.MathUtils.clamp(dp.timer / dp.duration, 0, 1);
      const bounceCount = Math.floor(p * 8);
      if (bounceCount > dp.bounced && p < 0.85) {
        dp.bounced = bounceCount;
        const angA = (bounceCount * 2.1) % (Math.PI * 2);
        const angB = angA + Math.PI * 0.82;
        const rBounce = 18 + (bounceCount % 2) * 8;
        const ptA = new THREE.Vector3(
          dp.center.x + Math.cos(angA) * rBounce,
          dp.center.y + 2.5 + (bounceCount % 3) * 2.0,
          dp.center.z + Math.sin(angA) * rBounce,
        );
        const ptB = new THREE.Vector3(
          dp.center.x + Math.cos(angB) * rBounce,
          dp.center.y + 2.5 + ((bounceCount + 1) % 3) * 2.0,
          dp.center.z + Math.sin(angB) * rBounce,
        );
        this.playerPos.copy(ptB);
        this.playerPos.y = Math.max(dp.center.y + 2.0, ptB.y);
        this.gear6Vfx.spawnPinballBeam(ptA, ptB, 1.1, 0.36);
        this.nikaVfx.spawnAfterimage(ptB, angB, 0xd6bcfa, 1.1);
        this.vfx.spawnRingWave(ptB, 0xf6ad55, 1.0, 12.0, 0.32);
        soundFX.playRubberSnap(1.3);
        this.applyMeleeAreaDamage(dp.center, 28.0, dp.damage * 0.22, 'Dawn Pinball', 8, 'gomu', 0, 10);
      }
      if (p >= 0.85 && !dp.slammed) {
        dp.slammed = true;
        this.playerPos.set(dp.center.x, Math.max(dp.center.y + 1.5, this.getGroundY(dp.center.x, dp.center.z) + 1.5), dp.center.z);
        this.triggerImpactFrame(0.08, 0.12);
        soundFX.playGear6ImpactBoom();
        this.cameraShake = Math.max(this.cameraShake, 0.95);
        this.vfx.spawnPillar(dp.center, 0xd6bcfa, 4.5, 42, 0.72);
        this.vfx.spawnRingWave(dp.center, 0xe53e3e, 3.0, 34.0, 0.7);
        this.nikaVfx.spawnToonStars(dp.center.clone().add(new THREE.Vector3(0, 4, 0)), 16, 0xf6ad55);
        this.applyMeleeAreaDamage(dp.center, 32.0, dp.damage * 1.15, 'Dawn Pinball Finisher', 30, 'gomu', 0, 22);
      }
      if (p >= 1) {
        dp.active = false;
      }
    }

    // 11. Gear 404 [X]: Error Matrix Carpet
    if (this.errorCarpetState.active) {
      const ec = this.errorCarpetState;
      ec.timer += dt;
      ec.tickAccum += dt;
      if (ec.tickAccum >= 0.35) {
        ec.tickAccum = 0;
        const rx = ec.center.x + (Math.random() - 0.5) * 52;
        const rz = ec.center.z + (Math.random() - 0.5) * 52;
        const gy = Math.max(0.35, this.getGroundY(rx, rz));
        this.gear404Vfx.spawnErrorLaser(rx, gy, rz, 0.55);
        this.gear404Vfx.spawnGlitchPanel(new THREE.Vector3(rx, gy + 1, rz), new THREE.Vector3(0, 4, 0), 1.6, 0.65, Math.random() < 0.4);
        this.vfx.spawnRingWave(new THREE.Vector3(rx, gy + 0.3, rz), 0x00f0ff, 1.8, 22.0, 0.45);
        this.applyMeleeAreaDamage(ec.center, 58.0, ec.damagePerTick, 'Error Matrix Carpet', 12, 'gomu', 0, 14);
      }
      if (ec.timer >= ec.duration) {
        ec.active = false;
      }
    }

    // 12. Gear 404 [C]: Error Chains
    if (this.errorChainState.active) {
      const ecs = this.errorChainState;
      ecs.timer += dt;
      ecs.tickAccum += dt;
      if (ecs.tickAccum >= 0.4) {
        ecs.tickAccum = 0;
        this.gear404Vfx.spawnGlitchPanel(ecs.targetPos, new THREE.Vector3(0, 3, 0), 1.5, 0.6, true);
        this.applyMeleeAreaDamage(ecs.targetPos, 14.0, ecs.damagePerTick, 'Error Chains Lock', 4, 'gomu', 0, 0);
      }
      if (ecs.timer >= ecs.duration) {
        ecs.active = false;
      }
    }
  }

  private updateSeaBeastEvent(dt: number, tWorld: number): void {
    let minIslandDist = Infinity;
    for (const isl of ISLAND_LIST) {
      const d = Math.hypot(this.playerPos.x - isl.centerX, this.playerPos.z - isl.centerZ);
      if (d < minIslandDist) minIslandDist = d;
    }
    const groundAtPlayer = groundHeightAt(this.playerPos.x, this.playerPos.z);
    const inDeepSea =
      minIslandDist > 800 &&
      groundAtPlayer < 0.25 &&
      !this.raidState.active &&
      !this.isInTempleArena();
    this.inDeepSeaState = inDeepSea;

    if (!this.seaEventActive && !this.raidState.active) {
      if (inDeepSea) {
        this.offshoreTimer += dt;
        if (this.offshoreTimer >= 60) {
          this.offshoreTimer = 0;
          if (Math.random() < 0.05) {
            this.startSeaBeastEvent(false);
          } else {
            this.callbacks.onToast(
              '🌊 Biển sâu vẫn tĩnh lặng... (Tỷ lệ triệu hồi 3 Thủy Quái: 5% mỗi phút)',
              'info',
            );
          }
        }
        if (!this.krakenBoss.alive) {
          this.deepSeaKrakenTimer += dt;
          if (this.deepSeaKrakenTimer >= this.deepSeaKrakenTargetSec) {
            this.deepSeaKrakenTimer = 0;
            this.deepSeaKrakenTargetSec = 360 + Math.random() * 240;
            this.summonKrakenBoss(false, true);
          }
        }
      } else {
        this.offshoreTimer = 0;
        this.deepSeaKrakenTimer = 0;
      }
    } else if (this.seaEventActive) {
      const aliveBeasts = this.seaBeasts.filter((b) => b.alive);
      for (const sb of aliveBeasts) {
        sb.jawOpen = Math.max(0, sb.jawOpen - dt * 0.9);
        const dx = this.playerPos.x - sb.pos.x;
        const dz = this.playerPos.z - sb.pos.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - sb.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sb.yaw += diff * Math.min(1, dt * 1.8);
        sb.rig.root.rotation.y = sb.yaw;
        animateSeaBeast(sb.rig, tWorld, sb.phaseOffset, sb.jawOpen);
      }

      for (let i = this.pendingWaterLasers.length - 1; i >= 0; i--) {
        const l = this.pendingWaterLasers[i];
        l.timer -= dt;
        if (l.timer <= 0) {
          soundFX.playLaserBeam();
          this.cameraShake = Math.max(this.cameraShake, 0.38);
          for (let k = 0; k < l.origins.length; k++) {
            const orig = l.origins[k];
            const tgt = l.targets[k];
            this.vfx.spawnWaterLaserBeam(orig, tgt, false, 1.9, 0.7);
            this.vfx.spawnRingWave(tgt, 0x06b6d4, 1.5, 11, 0.5);
            const distPlayer = Math.hypot(this.playerPos.x - tgt.x, this.playerPos.z - tgt.z);
            if (distPlayer <= 7.5 && !this.isInBoat) {
              this.damagePlayer(218, orig);
            }
          }
          this.pendingWaterLasers.splice(i, 1);
        }
      }

      for (let i = this.activeWaterTornados.length - 1; i >= 0; i--) {
        const tor = this.activeWaterTornados[i];
        tor.life -= dt;
        tor.pos.addScaledVector(tor.vel, dt);
        tor.tickAccum += dt;
        if (tor.tickAccum >= 0.45) {
          tor.tickAccum = 0;
          const distP = Math.hypot(this.playerPos.x - tor.pos.x, this.playerPos.z - tor.pos.z);
          if (distP <= 6.2) {
            if (!this.isInBoat) {
              this.damagePlayer(113, tor.pos);
              this.playerVel.y = Math.max(this.playerVel.y, 12);
            } else {
              this.boatSpeed *= 0.6;
            }
          }
        }
        if (tor.life <= 0) this.activeWaterTornados.splice(i, 1);
      }

      this.seaEventAttackTimer -= dt;
      if (this.seaEventAttackTimer <= 0 && aliveBeasts.length > 0) {
        this.seaEventAttackTimer = 2.13;
        const phase = this.seaEventAttackPhase % 3;
        this.seaEventAttackPhase++;

        if (phase === 0) {
          soundFX.playDragonRoar();
          for (const sb of aliveBeasts) {
            sb.jawOpen = 1.0;
            this.vfx.spawnRingWave(sb.pos.clone().add(new THREE.Vector3(0, 6, 0)), 0x38bdf8, 3.0, 28, 0.75);
            const d = Math.hypot(this.playerPos.x - sb.pos.x, this.playerPos.z - sb.pos.z);
            if (d < 46 && !this.isInBoat) {
              const away = this.playerPos.clone().sub(sb.pos).setY(0).normalize();
              this.playerVel.addScaledVector(away, 26);
              this.damagePlayer(128, sb.pos);
            }
          }
        } else if (phase === 1) {
          const origins: THREE.Vector3[] = [];
          const targets: THREE.Vector3[] = [];
          for (const sb of aliveBeasts) {
            sb.jawOpen = 1.0;
            const orig = sb.pos.clone().add(new THREE.Vector3(0, 22, 0));
            const tgt = this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 0.5, (Math.random() - 0.5) * 6));
            origins.push(orig);
            targets.push(tgt);
            this.vfx.spawnWaterLaserBeam(orig, tgt, true, 0.4, 1.0);
          }
          this.pendingWaterLasers.push({ timer: 1.0, origins, targets });
        } else {
          soundFX.playDrumsOfLiberation();
          const lead = aliveBeasts[Math.floor(Math.random() * aliveBeasts.length)];
          lead.jawOpen = 0.85;
          for (let tIdx = 0; tIdx < 5; tIdx++) {
            const ang = (tIdx / 5) * Math.PI * 2 + Math.random() * 0.4;
            const spawn = lead.pos.clone().add(new THREE.Vector3(Math.cos(ang) * 14, 0, Math.sin(ang) * 14));
            spawn.y = 0.2;
            const dir = this.playerPos.clone().sub(spawn).setY(0).normalize();
            this.vfx.spawnWaterTornadoColumn(spawn, 4.0);
            this.activeWaterTornados.push({
              pos: spawn,
              vel: dir.multiplyScalar(14),
              life: 4.0,
              tickAccum: 0,
            });
          }
        }
      }
    }
  }

  private updateRaidProgression(dt: number): void {
    if (!this.raidState.active || this.raidState.victory) return;
    this.raidState.remainingSec = Math.max(0, this.raidState.remainingSec - dt);
    if (this.raidState.remainingSec <= 0) {
      this.callbacks.onToast('Hết giờ 13:00! Raid thất bại, Đảo Raid biến mất & quay về Đảo Trung Tâm.', 'warn');
      this.exitRaid();
      return;
    }

    const aliveInStage = this.enemies.filter(
      (e) => e.isRaidMob && e.raidStage === this.raidState.currentStage && e.alive,
    ).length;
    if (aliveInStage === 0) {
      if (this.raidState.currentStage < 4) {
        const cleared = this.raidState.currentStage;
        if (this.raidArena) {
          this.raidArena.barriers[cleared].visible = false;
          this.raidArena.bridges[cleared].visible = true;
        }
        this.raidState.currentStage += 1;
        this.raidState.unlockedStage = this.raidState.currentStage;
        this.spawnRaidStageEnemies(this.raidState.currentStage);
        this.vfx.spawnRingWave(
          new THREE.Vector3(RAID_ISLAND_X[cleared] + 45, 3, RAID_ISLAND_Z),
          0x38bdf8,
          2.0,
          14.0,
          0.65,
        );
        soundFX.playLevelUp();
        this.callbacks.onToast(
          `Đã dọn sạch Đảo Raid ${cleared + 1}/5! Cầu ánh sáng sang Đảo ${this.raidState.currentStage + 1} đã mở!`,
          'success',
        );
      } else {
        // Stage 5 Final Boss defeated -> Auto-vanish all 5 Raid Islands + award rewards + return Central Island!
        const finishedType = this.raidState.raidType ?? 'dough';
        this.removeRaidEnemies();
        this.destroyRaidArena();
        this.raidState = {
          active: false,
          raidType: null,
          currentStage: 0,
          unlockedStage: 0,
          remainingSec: 0,
          totalEnemies: 0,
          victory: false,
        };
        const returnH = this.getGroundY(SCIENTIST_TP_POS.x, SCIENTIST_TP_POS.z);
        this.playerPos.set(SCIENTIST_TP_POS.x, Math.max(2.0, returnH + 0.4), SCIENTIST_TP_POS.z);
        this.playerVel.set(0, 0, 0);
        this.skyJumpsLeft = this.maxSkyJumps;
        soundFX.playDrumsOfLiberation();
        this.vfx.spawnRingWave(this.playerPos, 0xc084fc, 2.5, 18.0, 0.8);
        this.callbacks.onRaidVictory?.(finishedType);
        this.callbacks.onToast(
          `HOÀN THÀNH RAID 5 ĐẢO! +${RAID_REWARD_FRAGMENTS.toLocaleString('vi-VN')} Fragments · +${RAID_REWARD_BELI.toLocaleString('vi-VN')} Beli · +${RAID_REWARD_EXP.toLocaleString('vi-VN')} EXP (Đảo Raid đã tự động biến mất!)`,
          'success',
        );
        this.emitHudState();
      }
    }
  }

  private updateTitanBoss(dt: number, tWorld: number): void {
    if (!this.titanBossRig) return;

    if (!this.titanBoss.alive) {
      this.titanBoss.respawnTimer -= dt;
      if (this.titanBoss.respawnTimer <= 0) {
        this.titanBoss.alive = true;
        this.titanBoss.hp = this.titanBoss.maxHp;
        this.titanBoss.attackTimer = 3.5;
        this.titanBoss.attackPhase = 0;
        this.titanBossRig.root.visible = true;
      }
      return;
    }

    // Idle colossal breathing & spinning dharma wheel
    this.titanBossRig.haloWheel.rotation.z += dt * 0.45;
    this.titanBossRig.groundAuraRing.rotation.z -= dt * 0.8;
    this.titanBossRig.bodyGroup.position.y = Math.sin(tWorld * 1.4) * 1.6;
    this.titanBossRig.leftArm.rotation.x = Math.sin(tWorld * 1.2) * 0.14;
    this.titanBossRig.rightArm.rotation.x = -Math.sin(tWorld * 1.2) * 0.14;

    if (this.titanBoss.stompAnimTimer > 0) {
      this.titanBoss.stompAnimTimer = Math.max(0, this.titanBoss.stompAnimTimer - dt);
      const sp = this.titanBoss.stompAnimTimer / 0.55;
      this.titanBossRig.rightLeg.rotation.x = -Math.sin(sp * Math.PI) * 0.75;
    } else {
      this.titanBossRig.rightLeg.rotation.x = 0;
    }

    const inTemple = this.isInTempleArena();
    if (inTemple) {
      const targetYaw = Math.atan2(
        this.playerPos.x - this.titanBoss.pos.x,
        this.playerPos.z - this.titanBoss.pos.z,
      );
      let diff = targetYaw - this.titanBoss.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.titanBoss.yaw += diff * Math.min(1, dt * 1.4);
      this.titanBossRig.root.rotation.y = this.titanBoss.yaw;
    }

    // Compute world-space eye laser origins
    const leftEye = this.titanBossRig.leftEyeLocal
      .clone()
      .applyAxisAngle(_worldUp, this.titanBoss.yaw)
      .add(this.titanBoss.pos);
    const rightEye = this.titanBossRig.rightEyeLocal
      .clone()
      .applyAxisAngle(_worldUp, this.titanBoss.yaw)
      .add(this.titanBoss.pos);

    this.titanAttackPool.update(
      dt,
      [leftEye, rightEye],
      this.playerPos,
      (origin) => {
        if (inTemple && !this.cutsceneState.active) {
          this.damagePlayer(2400, origin);
        }
      },
      (impactPos) => {
        this.vfx.spawnRingWave(impactPos, 0xf97316, 1.5, 11, 0.45);
        this.vfx.spawnSphereBurst(impactPos, 0xfef08a, 1.4, 7.5, 0.4);
        soundFX.playHit();
        if (inTemple && !this.cutsceneState.active) {
          const d = Math.hypot(this.playerPos.x - impactPos.x, this.playerPos.z - impactPos.z);
          if (d <= 8.2 && this.playerPos.y <= TEMPLE_POS.y + 12) {
            this.damagePlayer(1800, impactPos);
          }
        }
      },
    );

    if (!inTemple) return;
    if (this.titanSystemLockTimer > 0) return;

    this.titanBoss.attackTimer -= dt;
    if (this.titanBoss.attackTimer <= 0) {
      this.titanBoss.attackTimer = 4.0; // Every 4 seconds!
      const phase = this.titanBoss.attackPhase % 3;
      this.titanBoss.attackPhase += 1;

      if (phase === 0) {
        // 1. Arena-wide Stomp Shockwave (4,000 raw damage!)
        this.titanBoss.stompAnimTimer = 0.55;
        this.titanAttackPool.triggerStompShockwave(new THREE.Vector3(TEMPLE_POS.x, TEMPLE_POS.y + 0.3, TEMPLE_POS.z));
        soundFX.playBajrangSlam();
        this.cameraShake = Math.max(this.cameraShake, 0.95);
        this.callbacks.onToast('💥 ĐẠI ĐẾ DẬM CHÂN SÓNG XUNG KÍCH!', 'warn');
        if (!this.cutsceneState.active && this.playerPos.y <= TEMPLE_POS.y + 45) {
          this.damagePlayer(4000, this.titanBoss.pos);
        }
      } else if (phase === 1) {
        // 2. Dual Golden Eye-Lasers (1.2s red warning -> sweeping beams)
        soundFX.playHaki();
        this.callbacks.onToast('⚠️ CẢNH BÁO ĐỎ (1.2s): TIA LASER MẮT THẦN QUÉT SÂN!', 'warn');
        this.titanAttackPool.triggerEyeLaserWarning(this.playerPos);
      } else {
        // 3. Fiery Meteor Rain
        soundFX.playDragonRoar();
        this.callbacks.onToast('☄️ MƯA THIÊN THẠCH LỬA KHỔNG LỒ!', 'warn');
        this.titanAttackPool.triggerMeteorRain(this.playerPos);
      }
    }
  }

  private updateKrakenBoss(dt: number, tWorld: number): void {
    if (!this.krakenRig) return;
    if (!this.krakenBoss.alive) {
      return;
    }

    const enraged = this.krakenBoss.hp < this.krakenBoss.maxHp * 0.5;
    animateKrakenBoss(this.krakenRig, tWorld, enraged);

    const mouthWorld = this.krakenRig.mouthLocal
      .clone()
      .applyAxisAngle(_worldUp, this.krakenBoss.yaw)
      .add(this.krakenBoss.pos);

    this.krakenAttackPool.update(
      dt,
      mouthWorld,
      this.playerPos,
      {
        onTsunamiHit: (hitPos) => {
          this.vfx.spawnRingWave(hitPos, 0x00f0ff, 2.5, 24, 0.6);
          this.cameraShake = Math.max(this.cameraShake, 0.65);
          soundFX.playHit();
          this.damagePlayer(2800, hitPos);
        },
        onLaserHit: (hitPos) => {
          this.vfx.spawnRingWave(hitPos, 0xff003c, 3.0, 34, 0.7);
          this.vfx.spawnSphereBurst(hitPos, 0x9d00ff, 3.5, 28, 0.65);
          this.cameraShake = Math.max(this.cameraShake, 0.95);
          this.triggerImpactFrame(0.06, 0.08);
          soundFX.playThunderCrack();
          this.damagePlayer(4200, hitPos);
        },
        onTornadoHit: (hitPos) => {
          this.damagePlayer(1500, hitPos);
          this.playerVel.y = Math.max(this.playerVel.y, 16);
        },
        onMeteorImpact: (impactPos) => {
          this.vfx.spawnRingWave(impactPos, 0xec4899, 2.0, 18, 0.5);
          this.vfx.spawnSphereBurst(impactPos, 0x00f0ff, 2.0, 14, 0.45);
          soundFX.playHit();
          if (this.playerPos.distanceTo(impactPos) < 14) {
            this.damagePlayer(2400, impactPos);
          }
        },
        onCageTick: (cagePos) => {
          this.vfx.spawnRingWave(cagePos, 0x9d00ff, 1.5, 16, 0.4);
          this.damagePlayer(1200, cagePos);
        },
      },
    );

    if (this.krakenBoss.systemLockTimer > 0) return;

    this.krakenBoss.attackTimer -= dt;
    if (this.krakenBoss.attackTimer <= 0) {
      this.krakenBoss.attackTimer = 2.5; // Every 2.5s!
      const phase = this.krakenBoss.attackPhase % 5;
      this.krakenBoss.attackPhase += 1;

      soundFX.playKrakenRoar();
      this.cameraShake = Math.max(this.cameraShake, 0.75);

      if (phase === 0) {
        this.callbacks.onToast('🌊 ĐẠI BOSS KRAKEN: 8 ĐƯỜNG SÓNG THẦN BỔ BIỂN!', 'warn');
        this.krakenAttackPool.triggerTsunamiWalls(this.krakenBoss.pos);
      } else if (phase === 1) {
        this.callbacks.onToast('💥 ĐẠI PHÁO LASER HẮC ÁM 50M XÉ BIỂN!', 'warn');
        this.krakenAttackPool.triggerAbyssalLaser(this.playerPos);
      } else if (phase === 2) {
        this.callbacks.onToast('🌪️ 10 VÒI RỒNG NƯỚC BÓNG TỐI TRUY ĐUỔI!', 'warn');
        this.krakenAttackPool.triggerHomingTornadoes(this.krakenBoss.pos, this.playerPos);
      } else if (phase === 3) {
        this.callbacks.onToast('☄️ MƯA THIÊN THẠCH BÓNG TỐI XUNG KÍCH!', 'warn');
        this.krakenAttackPool.triggerDarkMeteors(this.playerPos);
      } else {
        if (enraged) {
          this.callbacks.onToast('⛓️ LỒNG GIAM XÚC TU GIẬT SẤM TOÀN BỘ VÙNG BIỂN!', 'warn');
          this.krakenAttackPool.triggerTentacleCage(this.playerPos);
        } else {
          this.krakenAttackPool.triggerTsunamiWalls(this.krakenBoss.pos);
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    const cs = this.cutsceneState;
    const targetPos = _v1.copy(this.isInBoat ? this.boatPos : this.playerPos);
    targetPos.y += this.isInBoat ? 3.2 : 2.18;

    if (cs.active) {
      const p = THREE.MathUtils.clamp(cs.timer / cs.duration, 0, 1);
      if (cs.kind === 'g4') {
        const orbitYaw = cs.camOrbitStart + p * Math.PI * 1.65;
        this.camTarget.lerp(targetPos, Math.min(1, dt * 10));
        const d = 8.6;
        this.camera.position.set(
          this.camTarget.x + Math.sin(orbitYaw) * d,
          this.camTarget.y + 1.4,
          this.camTarget.z + Math.cos(orbitYaw) * d,
        );
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'g5') {
        // Phase 1 close-up front angle, Phase 2/3 pull back slightly showing Moon behind Luffy
        const frontYaw = this.playerYaw;
        const d = p < 0.34 ? 5.6 : 9.8;
        const camYOffset = p < 0.34 ? 0.65 : 1.1;
        this.camTarget.lerp(targetPos.clone().add(new THREE.Vector3(0, 0.25, 0)), Math.min(1, dt * 10));
        this.camera.position.set(
          this.camTarget.x + Math.sin(frontYaw) * d,
          Math.max(1.2, this.camTarget.y + camYOffset),
          this.camTarget.z + Math.cos(frontYaw) * d,
        );
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'g404') {
        const frontYaw = this.playerYaw;
        if (p < 0.045) {
          // Watching sky fall drop
          this.camTarget.copy(this.playerPos).add(new THREE.Vector3(0, 1.5, 0));
          this.camera.position.set(
            this.playerPos.x + Math.sin(frontYaw + 0.5) * 14,
            this.g404FallGroundY + 12,
            this.playerPos.z + Math.cos(frontYaw + 0.5) * 14,
          );
        } else if (p < 0.3) {
          // Splayed motionless on crater ground (slow overhead drift)
          const drift = (p - 0.045) / 0.255;
          this.camTarget.set(this.playerPos.x, this.g404FallGroundY + 0.6, this.playerPos.z);
          const ang = frontYaw + drift * 0.85;
          this.camera.position.set(
            this.playerPos.x + Math.sin(ang) * 7.4,
            this.g404FallGroundY + 7.2,
            this.playerPos.z + Math.cos(ang) * 7.4,
          );
        } else if (p < 0.55) {
          // Orbital scan around twitching limbs & ERROR 404 storm
          const orbit = frontYaw + ((p - 0.3) / 0.25) * Math.PI * 1.3;
          this.camTarget.set(this.playerPos.x, this.g404FallGroundY + 0.85, this.playerPos.z);
          this.camera.position.set(
            this.playerPos.x + Math.sin(orbit) * 4.8,
            this.g404FallGroundY + 3.1,
            this.playerPos.z + Math.cos(orbit) * 4.8,
          );
        } else if (p < 0.625) {
          // Intense close-up orbiting onto Half-Corrupted Face & Blazing Left Sans 404 Eye Flame!
          const faceT = (p - 0.55) / 0.075;
          const faceYaw = frontYaw + THREE.MathUtils.lerp(-0.45, 0.22, faceT);
          const d = THREE.MathUtils.lerp(3.2, 2.05, faceT);
          this.camTarget.set(this.playerPos.x, this.g404FallGroundY + 2.48, this.playerPos.z);
          this.camera.position.set(
            this.camTarget.x + Math.sin(faceYaw) * d,
            this.camTarget.y + 0.08,
            this.camTarget.z + Math.cos(faceYaw) * d,
          );
        } else if (p < 0.75) {
          // Rapid epic pull-back framing the colossal black-cyan-red mushroom cloud piercing clouds!
          const boomT = (p - 0.625) / 0.125;
          const d = THREE.MathUtils.lerp(14, 62, boomT);
          this.camTarget.set(this.playerPos.x, this.g404FallGroundY + THREE.MathUtils.lerp(6, 36, boomT), this.playerPos.z);
          this.camera.position.set(
            this.playerPos.x + Math.sin(frontYaw + 0.35) * d,
            this.g404FallGroundY + THREE.MathUtils.lerp(6, 24, boomT),
            this.playerPos.z + Math.cos(frontYaw + 0.35) * d,
          );
        } else {
          // Low-angle dramatic front close-up as Emperor of System Errors steps forward!
          const walkT = (p - 0.75) / 0.25;
          const d = THREE.MathUtils.lerp(4.2, 5.2, walkT);
          this.camTarget.set(this.playerPos.x, this.playerPos.y + 1.85, this.playerPos.z);
          this.camera.position.set(
            this.playerPos.x + Math.sin(frontYaw + 0.14) * d,
            Math.max(this.playerPos.y + 0.85, this.g404FallGroundY + 0.9),
            this.playerPos.z + Math.cos(frontYaw + 0.14) * d,
          );
        }
        if (this.cameraShake > 0) {
          this.cameraShake = Math.max(0, this.cameraShake - dt);
          const amp = this.cameraShake * 1.5;
          this.camera.position.x += (Math.random() - 0.5) * amp;
          this.camera.position.y += (Math.random() - 0.5) * amp;
        }
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'g6') {
        const frontYaw = this.playerYaw;
        const focusY = p < 0.46 ? 0.35 : 1.65;
        this.camTarget.lerp(targetPos.clone().add(new THREE.Vector3(0, focusY, 0)), Math.min(1, dt * 10));
        if (p < 0.23) {
          // Phase 1: Intense dramatic front close-up
          const d = 4.4;
          this.camera.position.set(
            this.camTarget.x + Math.sin(frontYaw) * d,
            Math.max(1.2, this.camTarget.y + 0.15),
            this.camTarget.z + Math.cos(frontYaw) * d,
          );
        } else if (p < 0.77) {
          // Phase 2 & 3: Slow orbit widening as 150m distortion sphere forms
          const orbitYaw = frontYaw + (p - 0.23) * Math.PI * 1.15;
          const d = THREE.MathUtils.lerp(5.8, 13.5, (p - 0.23) / 0.54);
          this.camera.position.set(
            this.camTarget.x + Math.sin(orbitYaw) * d,
            Math.max(1.4, this.camTarget.y + 1.4),
            this.camTarget.z + Math.cos(orbitYaw) * d,
          );
        } else {
          // Phase 4: Wide impact pull-back framing Moon & Conqueror's shockwave
          const d = 16.5;
          this.camera.position.set(
            this.camTarget.x + Math.sin(frontYaw) * d,
            Math.max(1.8, this.camTarget.y + 2.2),
            this.camTarget.z + Math.cos(frontYaw) * d,
          );
        }
        if (this.cameraShake > 0) {
          this.cameraShake = Math.max(0, this.cameraShake - dt);
          const amp = this.cameraShake * 1.4;
          this.camera.position.x += (Math.random() - 0.5) * amp;
          this.camera.position.y += (Math.random() - 0.5) * amp;
        }
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'g6_storm') {
        const mid = cs.targetPoint.clone().add(new THREE.Vector3(0, 18, 0));
        this.camTarget.lerp(mid, Math.min(1, dt * 8));
        this.camera.position.set(
          cs.targetPoint.x + Math.sin(this.camYaw) * 68,
          cs.targetPoint.y + 30,
          cs.targetPoint.z + Math.cos(this.camYaw) * 68,
        );
        if (this.cameraShake > 0) {
          this.cameraShake = Math.max(0, this.cameraShake - dt);
          const amp = this.cameraShake * 1.6;
          this.camera.position.x += (Math.random() - 0.5) * amp;
          this.camera.position.y += (Math.random() - 0.5) * amp;
        }
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'bajrang') {
        const mid = cs.targetPoint.clone().add(new THREE.Vector3(0, 14, 0));
        this.camTarget.lerp(mid, Math.min(1, dt * 8));
        this.camera.position.set(
          cs.targetPoint.x + Math.sin(this.camYaw) * 52,
          cs.targetPoint.y + 24,
          cs.targetPoint.z + Math.cos(this.camYaw) * 52,
        );
        if (this.cameraShake > 0) {
          this.cameraShake = Math.max(0, this.cameraShake - dt);
          const amp = this.cameraShake * 1.5;
          this.camera.position.x += (Math.random() - 0.5) * amp;
          this.camera.position.y += (Math.random() - 0.5) * amp;
        }
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'saitama_v') {
        const frontYaw = this.playerYaw;
        const facePos = targetPos.clone().add(new THREE.Vector3(0, 0.48, 0));
        this.camTarget.lerp(facePos, Math.min(1, dt * 14));
        const d = THREE.MathUtils.lerp(4.8, 2.9, p);
        this.camera.position.set(
          this.camTarget.x + Math.sin(frontYaw) * d,
          this.camTarget.y + 0.12,
          this.camTarget.z + Math.cos(frontYaw) * d,
        );
        this.camera.lookAt(this.camTarget);
        return;
      }
      if (cs.kind === 'saitama_death') {
        // Camera positioned BEHIND the target looking straight at Saitama's oncoming fist!
        const dir = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
        const behindTarget = cs.targetPoint.clone().addScaledVector(dir, 12.0).add(new THREE.Vector3(0, 3.2, 0));
        this.camera.position.lerp(behindTarget, Math.min(1, dt * 10));
        if (this.cameraShake > 0) {
          this.cameraShake = Math.max(0, this.cameraShake - dt);
          const amp = this.cameraShake * 1.6;
          this.camera.position.x += (Math.random() - 0.5) * amp;
          this.camera.position.y += (Math.random() - 0.5) * amp;
        }
        this.camTarget.copy(this.playerPos).add(new THREE.Vector3(0, 1.85, 0));
        this.camera.lookAt(this.camTarget);
        return;
      }
    }

    if (this.shiftLock && !this.isInBoat) {
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);
      targetPos.x += rightX * 1.25;
      targetPos.z += rightZ * 1.25;
    }

    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, targetPos.x, 15, dt);
    this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, targetPos.y, 15, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, targetPos.z, 15, dt);

    const activeCamDist =
      this.isInTempleArena()
        ? Math.max(this.camDist, 18.5)
        : this.saveData.equippedFruit === 'sahur' && this.sahurAwakened
          ? Math.max(this.camDist, 17.0)
          : this.activeBeastForm === 'dragon'
            ? Math.max(this.camDist, 18.5)
            : this.activeBeastForm === 'buddha'
              ? Math.max(this.camDist, 15.5)
              : this.gomuGear === 404
                ? Math.max(this.camDist, 12.6)
                : this.gomuGear === 6
                  ? Math.max(this.camDist, 11.8)
                  : this.gomuGear === 4
                    ? Math.max(this.camDist, 11.2)
                    : this.camDist;
    const horizDist = Math.cos(this.camPitch) * activeCamDist;
    const vertDist = Math.sin(this.camPitch) * activeCamDist;
    const desiredCamX = this.camTarget.x + Math.sin(this.camYaw) * horizDist;
    const desiredCamZ = this.camTarget.z + Math.cos(this.camYaw) * horizDist;
    const camGroundY = Math.max(0.4, this.getGroundY(desiredCamX, desiredCamZ));
    const desiredCamY = Math.max(camGroundY + 0.6, this.camTarget.y + vertDist);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamX, 16, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamY, 16, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredCamZ, 16, dt);

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt);
      const amp = this.cameraShake * 1.4;
      this.camera.position.x += (Math.random() - 0.5) * amp;
      this.camera.position.y += (Math.random() - 0.5) * amp;
      this.camera.position.z += (Math.random() - 0.5) * amp;
    }

    this.camera.lookAt(this.camTarget);
  }

  private resolveBossSolidColliders(): void {
    const colliders: { cx: number; cz: number; radius: number; topY: number; bottomY: number }[] = [];

    if (this.krakenBoss.alive && this.krakenRig) {
      colliders.push({
        cx: this.krakenBoss.pos.x,
        cz: this.krakenBoss.pos.z,
        radius: 17.5,
        topY: this.krakenRig.root.position.y + 16.5,
        bottomY: this.krakenRig.root.position.y - 12.0,
      });
    }

    if (this.titanBoss.alive && this.titanBossRig) {
      colliders.push({
        cx: this.titanBoss.pos.x,
        cz: this.titanBoss.pos.z,
        radius: 13.5,
        topY: this.titanBossRig.root.position.y + 42.0,
        bottomY: this.titanBossRig.root.position.y,
      });
    }

    for (const sb of this.seaBeasts) {
      if (sb.alive && sb.rig) {
        colliders.push({
          cx: sb.pos.x,
          cz: sb.pos.z,
          radius: 9.5,
          topY: sb.rig.root.position.y + 11.0,
          bottomY: sb.rig.root.position.y - 6.0,
        });
      }
    }

    for (const en of this.enemies) {
      if (en.alive && en.def.isBoss) {
        colliders.push({
          cx: en.pos.x,
          cz: en.pos.z,
          radius: 3.2 * en.def.scale,
          topY: en.pos.y + 5.5 * en.def.scale,
          bottomY: en.pos.y - 0.5,
        });
      }
    }

    for (const col of colliders) {
      const dx = this.playerPos.x - col.cx;
      const dz = this.playerPos.z - col.cz;
      const horizDist = Math.hypot(dx, dz);

      if (horizDist < col.radius) {
        if (this.playerPos.y >= col.topY - 1.8 && this.playerVel.y <= 0) {
          this.playerPos.y = Math.max(this.playerPos.y, col.topY);
          this.playerVel.y = 0;
          this.onGround = true;
          this.skyJumpsLeft = this.maxSkyJumps;
        } else if (this.playerPos.y < col.topY - 1.8 && this.playerPos.y >= col.bottomY) {
          const pushDist = Math.max(0.001, horizDist);
          const pushRatio = col.radius / pushDist;
          this.playerPos.x = col.cx + dx * pushRatio;
          this.playerPos.z = col.cz + dz * pushRatio;
        }
      }
    }
  }

  private updateBoatMovement(dt: number): void {
    const accel = 32;
    const maxSpeed = 38;
    const turnSpeed = 2.0;

    if (!this.modalOpen) {
      if (this.keys.has('KeyW')) this.boatSpeed = Math.min(maxSpeed, this.boatSpeed + accel * dt);
      else if (this.keys.has('KeyS')) this.boatSpeed = Math.max(-14, this.boatSpeed - accel * dt);
      else this.boatSpeed = THREE.MathUtils.damp(this.boatSpeed, 0, 3.5, dt);

      if (this.keys.has('KeyA')) this.boatYaw += turnSpeed * dt;
      if (this.keys.has('KeyD')) this.boatYaw -= turnSpeed * dt;
    }

    const nextX = this.boatPos.x + Math.sin(this.boatYaw) * this.boatSpeed * dt;
    const nextZ = this.boatPos.z + Math.cos(this.boatYaw) * this.boatSpeed * dt;

    if (groundHeightAt(nextX, nextZ) < 0.65) {
      this.boatPos.x = THREE.MathUtils.clamp(nextX, -2200, 2200);
      this.boatPos.z = THREE.MathUtils.clamp(nextZ, -2200, 2200);
    } else {
      this.boatSpeed *= -0.2;
    }

    if (!this.saveData.laughTaleUnlocked) {
      const dlx = this.boatPos.x - 0;
      const dlz = this.boatPos.z - 350;
      const dLaugh = Math.hypot(dlx, dlz);
      if (dLaugh < 66 && dLaugh > 0.01) {
        this.boatPos.x = (dlx / dLaugh) * 66;
        this.boatPos.z = 350 + (dlz / dLaugh) * 66;
        this.boatSpeed = Math.min(0, this.boatSpeed);
        if (this.barrierToastCooldown <= 0) {
          this.barrierToastCooldown = 3.0;
          this.callbacks.onToast(
            'Phong ấn Laugh Tale đang khóa! Đánh bại 3 Thủy Quái Sea Event (3,000,000 HP) để mở khóa!',
            'warn',
          );
        }
      }
    }

    const bob = Math.sin(this.waterUniforms.uTime.value * 2.2) * 0.14;
    this.boatPos.y = 0.12 + bob;

    if (this.boatGroup) {
      this.boatGroup.position.copy(this.boatPos);
      this.boatGroup.rotation.y = this.boatYaw;
      this.boatGroup.rotation.z = Math.sin(this.waterUniforms.uTime.value * 1.8) * 0.03;
    }

    this.playerPos.set(
      this.boatPos.x - Math.sin(this.boatYaw) * 1.6,
      this.boatPos.y + 1.05,
      this.boatPos.z - Math.cos(this.boatYaw) * 1.6,
    );
    this.playerYaw = this.boatYaw;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.playerRig.leftLegPivot.rotation.x = 0;
    this.playerRig.rightLegPivot.rotation.x = 0;
    this.playerRig.leftArmPivot.rotation.x = -0.7;
    this.playerRig.rightArmPivot.rotation.x = -0.7;
  }

  private updatePlayerMovement(dt: number): void {
    let moveForward = 0;
    let moveRight = 0;
    if (!this.modalOpen && !this.cutsceneState.active && !this.rocketState.active) {
      if (this.keys.has('KeyW')) moveForward += 1;
      if (this.keys.has('KeyS')) moveForward -= 1;
      if (this.keys.has('KeyD')) moveRight += 1;
      if (this.keys.has('KeyA')) moveRight -= 1;
    }

    const camFwdX = -Math.sin(this.camYaw);
    const camFwdZ = -Math.cos(this.camYaw);
    const camRightX = Math.cos(this.camYaw);
    const camRightZ = -Math.sin(this.camYaw);

    _v2.set(
      camFwdX * moveForward + camRightX * moveRight,
      0,
      camFwdZ * moveForward + camRightZ * moveRight,
    );
    const isMoving = _v2.lengthSq() > 0.001;
    if (this.shiftLock) {
      this.playerYaw = this.camYaw + Math.PI;
      if (isMoving) _v2.normalize();
    } else if (isMoving) {
      _v2.normalize();
      const targetYaw = Math.atan2(_v2.x, _v2.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 14);
    }

    const gearSpdMult =
      this.gomuGear === 404
        ? 2.1 // Error System Hacker Gear 404: +110% Speed!
        : this.gomuGear === 6
          ? 1.75 // Secret Form Gear 6: +75% Speed!
          : this.gomuGear === 2
            ? 1.7 // +70% speed in Gear 2!
            : this.gomuGear === 4
              ? 1.25
              : this.gomuGear === 5
                ? 1.55
                : 1.0;
    const factionSpdMult = this.saveData.faction === 'marines' ? 1.1 : 1.0;
    const groundAtPlayer = this.getGroundY(this.playerPos.x, this.playerPos.z);
    const raceSpdMult =
      this.saveData.raceTier >= 2 && this.saveData.race === 'mink'
        ? this.raceActiveRemaining > 0
          ? 2.5
          : 1.5
        : this.saveData.raceTier >= 2 && this.saveData.race === 'shark' && groundAtPlayer < 0.25
          ? 1.2
          : 1.0;

    const beastSpdMult =
      this.activeBeastForm === 'kitsune'
        ? 1.65
        : this.activeBeastForm === 'leopard'
          ? 1.6
          : this.activeBeastForm === 'dragon'
            ? 1.35
            : this.activeBeastForm === 'buddha'
              ? 1.1
              : 1.0;
    const rollSpdMult = this.doughRollState.active ? 2.15 : 1.0;

    const v4SpdMult =
      this.v4ActiveRemaining > 0
        ? this.saveData.race === 'mink'
          ? 1.3 * 2.5
          : 1.3
        : 1.0;

    const sahurSpdMult =
      this.saveData.equippedFruit === 'sahur' ? (this.sahurAwakened ? 6.0 : 1.75) : 1.0;

    const baseSpeed =
      (this.isFlying ? 32 : 17.5) *
      gearSpdMult *
      beastSpdMult *
      rollSpdMult *
      factionSpdMult *
      raceSpdMult *
      v4SpdMult *
      sahurSpdMult;

    if (!this.cutsceneState.active && !this.rocketState.active) {
      if (this.doughRollState.active) {
        this.playerPos.addScaledVector(this.doughRollState.dir, 40 * dt);
      } else if (this.dragonCycloneState.active) {
        this.playerPos.addScaledVector(this.dragonCycloneState.dir, 42 * dt);
      } else if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        const dashSpd =
          this.v4ActiveRemaining > 0 && this.saveData.race === 'mink' ? 96 : 52;
        this.playerPos.addScaledVector(this.dashDir, dashSpd * dt);
      } else if (isMoving) {
        this.playerPos.x += _v2.x * baseSpeed * dt;
        this.playerPos.z += _v2.z * baseSpeed * dt;
      }

      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 8, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 8, dt);
    }

    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -2200, 2200);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -2200, 2200);

    if (!this.saveData.laughTaleUnlocked) {
      const dlx = this.playerPos.x;
      const dlz = this.playerPos.z - 350;
      const dLaugh = Math.hypot(dlx, dlz);
      if (dLaugh < 64 && dLaugh > 0.01) {
        this.playerPos.x = (dlx / dLaugh) * 64;
        this.playerPos.z = 350 + (dlz / dLaugh) * 64;
        if (this.barrierToastCooldown <= 0) {
          this.barrierToastCooldown = 3.0;
          this.callbacks.onToast(
            'Đảo Laugh Tale đang bị phong ấn! Đánh bại 3 Thủy Quái Sea Event để mở khóa!',
            'warn',
          );
        }
      }
    }

    const groundY = this.getGroundY(this.playerPos.x, this.playerPos.z);
    const canWaterWalk =
      (this.saveData.race === 'shark' && this.saveData.raceTier >= 2) ||
      this.saveData.equippedFruit === 'sahur' ||
      (this.saveData.equippedFruit === 'gomu' && this.gomuGear >= 5) ||
      this.saveData.equippedFruit === 'ice' ||
      this.activeBeastForm === 'buddha' ||
      this.activeBeastForm === 'kitsune';
    const surfaceY = canWaterWalk ? Math.max(groundY, 0.35) : Math.max(groundY, -0.9);

    const prevVelY = this.prevPlayerVelY;
    const wasOnGround = this.onGround;

    if (this.cutsceneState.active || this.rocketState.active) {
      this.playerPos.y = Math.max(surfaceY, this.playerPos.y);
      this.playerVel.y = 0;
      this.onGround = false;
    } else if (this.isFlying || this.dragonCycloneState.active) {
      let climb = 0;
      if (!this.modalOpen && this.isFlying) {
        if (this.keys.has('Space')) climb += 21;
        if (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) climb -= 21;
      }
      const minFlightOffset = this.activeBeastForm === 'dragon' ? 2.4 : 0.8;
      this.playerPos.y = Math.max(surfaceY + minFlightOffset, this.playerPos.y + climb * dt);
      this.playerVel.y = 0;
      this.onGround = false;
    } else {
      this.playerVel.y -= 36 * dt;
      this.playerPos.y += this.playerVel.y * dt;

      if (this.playerPos.y <= surfaceY) {
        this.playerPos.y = surfaceY;
        this.playerVel.y = 0;
        this.onGround = true;
        this.skyJumpsLeft = this.maxSkyJumps;
      } else {
        this.onGround = false;
      }
    }

    // Hard Solid Boss Colliders (cannot pass through Kraken, Titan, Sea Beasts, or Raid Bosses)
    this.resolveBossSolidColliders();

    // Toon Squash & Stretch on Jump Launch & Landing Impact
    if (!wasOnGround && this.onGround && prevVelY < -8) {
      this.toonSquash.set(1.32, 0.72, 1.32);
    } else if (this.playerVel.y > 10 && !this.onGround) {
      this.toonSquash.set(0.84, 1.24, 0.84);
    } else {
      this.toonSquash.x = THREE.MathUtils.damp(this.toonSquash.x, 1, 14, dt);
      this.toonSquash.y = THREE.MathUtils.damp(this.toonSquash.y, 1, 14, dt);
      this.toonSquash.z = THREE.MathUtils.damp(this.toonSquash.z, 1, 14, dt);
    }
    this.prevPlayerVelY = this.playerVel.y;

    const invDt = dt > 0.0005 ? 1 / dt : 60;
    _v1.subVectors(this.playerPos, this.prevPlayerPos).multiplyScalar(invDt);
    this.prevPlayerPos.copy(this.playerPos);

    // Apply Transform + Gear 1-6 Passive Effects & Procedural R15 Limb Animation
    const t = this.waterUniforms.uTime.value;
    const nika = this.playerRig.nikaRig;

    // Gear 4 Boundman air-bounce hover offset
    const bounceY =
      this.gomuGear === 4 && !this.cutsceneState.active
        ? Math.abs(Math.sin(t * 7.2)) * 0.48
        : 0;

    this.playerRig.root.position.set(this.playerPos.x, this.playerPos.y + bounceY, this.playerPos.z);
    this.playerRig.root.rotation.y = this.playerYaw;
    if (this.activeBeastForm !== 'buddha') {
      this.playerRig.humanGroup.scale.copy(this.toonSquash);
    }

    // Gear 2 Steam & Pink Afterimages
    if (this.gomuGear === 2 && !this.cutsceneState.active) {
      this.gearSteamAccum += dt;
      if (this.gearSteamAccum >= 0.08) {
        this.gearSteamAccum = 0;
        _v3.set(
          this.playerPos.x + (Math.random() - 0.5) * 1.1,
          this.playerPos.y + 0.8 + Math.random() * 1.4,
          this.playerPos.z + (Math.random() - 0.5) * 1.1,
        );
        _v4.set((Math.random() - 0.5) * 2.5, 4.5 + Math.random() * 3.5, (Math.random() - 0.5) * 2.5);
        this.nikaVfx.spawnSmokePuff(_v3, _v4, 0xffffff, 0.35, 1.3, 0.45);
      }
      if (isMoving || this.dashTimer > 0) {
        this.gearAfterimageAccum += dt;
        if (this.gearAfterimageAccum >= 0.09) {
          this.gearAfterimageAccum = 0;
          this.nikaVfx.spawnAfterimage(this.playerPos, this.playerYaw, 0xfb7185, 1.0);
        }
      }
    }

    // Gear 4+ Conqueror's Haki Overwhelming Field (ground halo + swirling crimson-black wind ribbons)
    if (nika.conquerorAuraGroup.visible) {
      const pulse = 1.0 + Math.sin(t * 6.5) * 0.14;
      nika.conquerorGroundRing.scale.setScalar(pulse);
      nika.conquerorGroundRing.rotation.z += dt * 1.8;
      for (let i = 0; i < nika.conquerorVortexRings.length; i++) {
        const vr = nika.conquerorVortexRings[i];
        const spd = (vr.userData.speed as number) || 4.5;
        const baseY = (vr.userData.baseY as number) || 0.8;
        vr.rotation.y += dt * spd;
        vr.rotation.z += dt * spd * 0.45;
        vr.position.y = baseY + Math.sin(t * 5.2 + i * 1.4) * 0.18;
      }
    }

    // Gear 3 / 4 / 5 / 6 Haki Lightning & Gear 4/6 Conqueror's Haki Burst
    if (
      (this.gomuGear === 3 || this.gomuGear === 4 || this.gomuGear === 5 || this.gomuGear === 6) &&
      !this.cutsceneState.active
    ) {
      this.gearBoltAccum += dt;
      const boltRate =
        this.gomuGear === 4 ? 0.085 : this.gomuGear === 6 ? 0.095 : this.gomuGear === 5 ? 0.13 : 0.22;
      if (this.gearBoltAccum >= boltRate) {
        this.gearBoltAccum = 0;
        if (this.gomuGear === 4) {
          // Dense 2-layer Conqueror's Haki lightning crackling from biceps & chest + dark-crimson wisps
          _v3.set(
            this.playerPos.x + (Math.random() - 0.5) * 1.1,
            this.playerPos.y + 1.55 + Math.random() * 0.8,
            this.playerPos.z + (Math.random() - 0.5) * 1.1,
          );
          _v4.set(
            this.playerPos.x + (Math.random() - 0.5) * 5.8,
            this.playerPos.y + 0.4 + Math.random() * 3.4,
            this.playerPos.z + (Math.random() - 0.5) * 5.8,
          );
          this.nikaVfx.spawnLightningBolt(_v3, _v4, 'red_black', 1.15, 0.22);

          if (Math.random() < 0.65) {
            _v3.set(
              this.playerPos.x + (Math.random() - 0.5) * 1.8,
              this.playerPos.y + 0.5 + Math.random() * 1.2,
              this.playerPos.z + (Math.random() - 0.5) * 1.8,
            );
            _v4.set((Math.random() - 0.5) * 2.4, 3.8 + Math.random() * 2.8, (Math.random() - 0.5) * 2.4);
            this.nikaVfx.spawnSmokePuff(
              _v3,
              _v4,
              Math.random() < 0.55 ? 0x16040b : 0x991b1b,
              0.42,
              1.65,
              0.48,
              0xff1e38,
            );
          }
        } else {
          _v3.set(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z);
          _v4.set(
            this.playerPos.x + (Math.random() - 0.5) * (this.gomuGear === 6 ? 6.5 : 4.5),
            this.playerPos.y + 0.6 + Math.random() * 3.2,
            this.playerPos.z + (Math.random() - 0.5) * (this.gomuGear === 6 ? 6.5 : 4.5),
          );
          this.nikaVfx.spawnLightningBolt(
            _v3,
            _v4,
            this.gomuGear === 6 && Math.random() < 0.4 ? 'red_black' : 'black_purple',
            this.gomuGear === 6 ? 1.4 : this.gomuGear === 5 ? 1.15 : 0.9,
            0.22,
          );
        }
      }
    }

    // Multi-segment Spring-Damper Physics for Gear 5 & Gear 6 flame-cloud hair & Hagoromo scarf
    if (nika.g5HairGroup.visible || nika.hagoromoScarf.visible) {
      updateNikaSpringPhysics(
        nika,
        _v1,
        this.playerRig.humanGroup.quaternion,
        dt,
        t,
        this.gomuGear === 6 ? 1.35 : 1.0,
      );
    }

    // Gear 404 Error Orbit Group & Cyber Glitch Animation
    if (this.gomuGear === 404 && nika.g404OrbitGroup && nika.g404OrbitGroup.visible) {
      nika.g404OrbitGroup.rotation.y += dt * 3.5;
      nika.g404OrbitGroup.rotation.x = Math.sin(t * 2.5) * 0.22;
      for (let i = 0; i < nika.g404OrbitNodes.length; i++) {
        const node = nika.g404OrbitNodes[i];
        node.rotation.z += dt * 4.2;
        node.rotation.y += dt * 2.8;
      }
      if (Math.random() < 0.22) {
        _v3.set(
          this.playerPos.x + (Math.random() - 0.5) * 2.2,
          this.playerPos.y + 0.6 + Math.random() * 2.0,
          this.playerPos.z + (Math.random() - 0.5) * 2.2,
        );
        _v4.set((Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.5, (Math.random() - 0.5) * 1.5);
        this.gear404Vfx?.spawnGlitchPanel(_v3, _v4, 0.75, 0.45, Math.random() < 0.5);
      }
    }

    // Gear 5 / Gear 6 Rubber Ground Ripple when moving near ground
    if (this.gomuGear >= 5 && isMoving && this.playerPos.y <= groundAtPlayer + 2.2) {
      this.g5RippleAccum += dt;
      if (this.g5RippleAccum >= 0.22) {
        this.g5RippleAccum = 0;
        this.vfx.spawnRingWave(
          new THREE.Vector3(this.playerPos.x, Math.max(0.3, groundAtPlayer + 0.1), this.playerPos.z),
          this.gomuGear === 6 ? 0xd6bcfa : 0xffffff,
          0.5,
          this.gomuGear === 6 ? 5.8 : 4.2,
          0.32,
        );
      }
    }

    // Gear 3 Giant Fists/Foot visibility during M1/skills + crackling purple Buso sparks
    if (!this.cutsceneState.active && !this.kingKongState.active && !this.thorState.active) {
      const showG3Swing = this.gomuGear === 3 && this.attackSwingTimer > 0;
      nika.g3RightFist.visible = showG3Swing && this.comboStep !== 2;
      nika.g3LeftFist.visible = showG3Swing && (this.comboStep === 1 || this.comboStep === 3);
      nika.g3Foot.visible = showG3Swing && this.comboStep === 2;
      if (showG3Swing && Math.random() < 0.45) {
        _v3.set(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z);
        _v4.set(
          this.playerPos.x + (Math.random() - 0.5) * 3.6,
          this.playerPos.y + 1.1 + Math.random() * 2.0,
          this.playerPos.z + (Math.random() - 0.5) * 3.6,
        );
        this.nikaVfx.spawnLightningBolt(_v3, _v4, 'black_purple', 0.85, 0.14);
      }
    }

    if (!this.cutsceneState.active) {
      if (isMoving && (this.onGround || this.gomuGear >= 4)) {
        this.walkPhase += dt * (this.gomuGear === 2 || this.gomuGear === 6 ? 18 : 12);
        const swing = Math.sin(this.walkPhase) * 0.72;
        this.playerRig.leftLegPivot.rotation.x = swing;
        this.playerRig.rightLegPivot.rotation.x = -swing;
        this.playerRig.leftKneePivot.rotation.x = Math.max(0, -swing) * 0.65;
        this.playerRig.rightKneePivot.rotation.x = Math.max(0, swing) * 0.65;
        if (this.attackSwingTimer <= 0 && !this.redHawkState.active && !this.kingKongState.active && !this.thorState.active) {
          this.playerRig.leftArmPivot.rotation.x = -swing * 0.75;
          this.playerRig.rightArmPivot.rotation.x = swing * 0.75;
          this.playerRig.leftElbowPivot.rotation.x = -0.25 - Math.max(0, swing) * 0.35;
          this.playerRig.rightElbowPivot.rotation.x = -0.25 - Math.max(0, -swing) * 0.35;
        }

        if (this.onGround && this.playerPos.y > 0.25) {
          this.footstepDustAccum += dt;
          if (this.footstepDustAccum >= 0.14) {
            this.footstepDustAccum = 0;
            const isl = getNearestIsland(this.playerPos.x, this.playerPos.z);
            const dustPalette =
              isl.id === 'laugh_tale'
                ? [0xfef08a, 0xfacc15, 0xffffff]
                : isl.id === 'gear_city'
                  ? [0xe2e8f0, 0xf59e0b, 0x94a3b8]
                  : isl.id === 'dragon_isle'
                    ? [0x22d3ee, 0x99f6e4, 0xcbd5e1]
                    : [0xd6d3d1, 0xa8a29e, 0xe7e5e4];
            this.vfx.spawnDustParticles(this.playerPos, 3, dustPalette, 3.8);
          }
        }
      } else {
        this.playerRig.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLegPivot.rotation.x, 0, 12, dt);
        this.playerRig.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLegPivot.rotation.x, 0, 12, dt);
        this.playerRig.leftKneePivot.rotation.x = THREE.MathUtils.damp(this.playerRig.leftKneePivot.rotation.x, 0, 12, dt);
        this.playerRig.rightKneePivot.rotation.x = THREE.MathUtils.damp(this.playerRig.rightKneePivot.rotation.x, 0, 12, dt);
        if (this.attackSwingTimer <= 0 && !this.redHawkState.active && !this.kingKongState.active && !this.thorState.active) {
          this.playerRig.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArmPivot.rotation.x, 0, 12, dt);
          this.playerRig.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArmPivot.rotation.x, 0, 12, dt);
          this.playerRig.leftElbowPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.leftElbowPivot.rotation.x, -0.08, 12, dt);
          this.playerRig.rightElbowPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.rightElbowPivot.rotation.x, -0.08, 12, dt);
        }
      }

      if (this.attackSwingTimer > 0 && !this.kingKongState.active && !this.thorState.active && !this.redHawkState.active) {
        const swingT = 1 - this.attackSwingTimer / 0.28;
        if (this.hotbarSlot === 3 && this.saveData.equippedMelee === 'death_step') {
          if (this.comboStep % 2 === 0) {
            this.playerRig.rightLegPivot.rotation.x = -Math.PI * 0.78 * Math.sin(swingT * Math.PI);
          } else {
            this.playerRig.leftLegPivot.rotation.x = -Math.PI * 0.78 * Math.sin(swingT * Math.PI);
          }
        } else {
          this.playerRig.rightArmPivot.rotation.x = -Math.PI * 0.85 * Math.sin(swingT * Math.PI);
          if (
            (this.hotbarSlot === 1 && this.comboStep % 2 === 1) ||
            this.hotbarSlot === 3 ||
            (this.hotbarSlot === 4 && (this.saveData.equippedSword === 'cdk' || this.saveData.equippedSword === 'ttk'))
          ) {
            this.playerRig.leftArmPivot.rotation.x = -Math.PI * 0.85 * Math.sin(swingT * Math.PI);
          }
        }
      }
    }

    if (this.playerRig.busoAuraRing.visible) {
      this.playerRig.busoAuraRing.rotation.z += dt * 3;
    }

    // Animate Non-Gomu Beast Forms & Accessories (Kitsune, Leopard, Dragon, Buddha Halo, Mochi Wheel)
    const swingRatio = this.attackSwingTimer > 0 ? Math.min(1, 1 - this.attackSwingTimer / 0.28) : 0;
    if (this.activeBeastForm === 'kitsune') {
      animateKitsuneModel(this.playerRig.kitsuneRig, {
        time: t,
        dt,
        isMoving,
        attackSwingT: swingRatio,
      });
      if (isMoving && groundAtPlayer < 0.25) {
        this.beastTrailAccum += dt;
        if (this.beastTrailAccum >= 0.14) {
          this.beastTrailAccum = 0;
          this.vfx.spawnCyanWaterRipple(this.playerPos, 1.0);
        }
      }
    } else if (this.activeBeastForm === 'leopard') {
      animateLeopardModel(this.playerRig.leopardRig, {
        time: t,
        isMoving,
        attackSwingT: swingRatio,
        comboStep: this.comboStep,
      });
      if (isMoving) {
        this.beastTrailAccum += dt;
        if (this.beastTrailAccum >= 0.15) {
          this.beastTrailAccum = 0;
          this.vfx.spawnFlameTrail(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf97316, 0.7, 0.3);
        }
      }
    } else if (this.activeBeastForm === 'dragon' && this.dragonRig) {
      const dragonAiming = this.dragonBeamState.active || this.dragonConeState.active || this.dragonDomeState.active;
      let aimDirDragon: THREE.Vector3 | undefined;
      if (this.dragonBeamState.active || this.dragonConeState.active) {
        aimDirDragon = this.getAimDirection(new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw)));
      } else if (this.dragonDomeState.active) {
        aimDirDragon = this.dragonDomeState.center.clone().sub(this.dragonRig.headPos).normalize();
      }
      animateDragonModel(this.dragonRig, {
        time: t,
        dt,
        anchorPos: this.playerPos,
        yaw: this.playerYaw,
        isMoving,
        isAiming: dragonAiming,
        aimDir: aimDirDragon,
        mouthOpenTarget: dragonAiming ? 1 : 0,
        throatChargeRatio: this.dragonDomeState.active ? 1 : dragonAiming ? 0.85 : 0,
        isKinematics: dragonAiming || this.dragonCycloneTimer > 0,
        isCycloneSpin: this.dragonCycloneTimer > 0,
      });
    }

    if (this.playerRig.kitsuneHumanTails.visible) {
      animateKitsuneHumanTails(this.playerRig.kitsuneHumanTails, this.kitsuneTails, t);
    }
    if (this.playerRig.buddhaHalo.visible) {
      this.playerRig.buddhaHalo.rotation.z += dt * 1.4;
    }
    if (this.doughRollState.active) {
      this.playerRig.mochiWheel.visible = true;
      this.playerRig.mochiWheel.position.set(0, 2.2, 0);
      this.playerRig.mochiWheel.rotation.x += dt * 14;
    } else {
      this.playerRig.mochiWheel.visible = false;
    }
    if (this.isFlying && this.saveData.equippedFruit !== 'gomu' && this.activeBeastForm === 'none') {
      this.beastTrailAccum += dt;
      if (this.beastTrailAccum >= 0.09) {
        this.beastTrailAccum = 0;
        const flyCol =
          this.saveData.equippedFruit === 'sahur'
            ? 0xfacc15
            : this.saveData.equippedFruit === 'light'
              ? 0xfef08a
              : 0xf97316;
        this.vfx.spawnFlameTrail(this.playerPos.clone().add(new THREE.Vector3(0, 1.4, 0)), flyCol, 0.85, 0.35);
      }
    }

    // Sahur Air-Glide Soundwaves & Ground-Cracking Awakened Footsteps
    if (this.saveData.equippedFruit === 'sahur' && isMoving) {
      this.sahurStepAccum += dt;
      if (this.sahurStepAccum >= (this.sahurAwakened ? 0.16 : 0.24)) {
        this.sahurStepAccum = 0;
        this.vfx.spawnRingWave(
          this.playerPos.clone().add(new THREE.Vector3(0, 0.25, 0)),
          this.sahurAwakened ? 0xef4444 : 0xfacc15,
          0.9,
          this.sahurAwakened ? 9.5 : 4.2,
          0.35,
        );
      }
    }

    animateSahurAndSaitama(
      this.playerRig.sahurRig,
      this.playerRig.saitamaRig,
      this.saveData.equippedFruit,
      t,
      isMoving ? 1 : 0,
      swingRatio,
      this.saitamaSeriousMode,
    );
  }

  private isObstacleHit(pos: THREE.Vector3): boolean {
    if (Math.hypot(pos.x - 28, pos.z - 22) < 6.5 && pos.y >= 3.0 && pos.y <= 16.0) return true;
    if (Math.hypot(pos.x - 294, pos.z + 314) < 8.5 && pos.y >= 5.0 && pos.y <= 22.0) return true;
    if (Math.hypot(pos.x + 290, pos.z + 280) < 7.5 && pos.y >= 4.0 && pos.y <= 20.0) return true;
    return false;
  }

  private detonateProjectile(p: (typeof this.vfx.projectiles)[number], index: number): void {
    const masteryKey = this.getActiveMasteryKey();
    const pos = p.mesh.position;
    if (p.explodeRadius) {
      this.vfx.spawnSphereBurst(pos, p.color, 1.1, p.explodeRadius * 0.92, 0.45);
      this.vfx.spawnRingWave(pos, 0xfacc15, 1.2, p.explodeRadius * 1.15, 0.55);
      this.applyMeleeAreaDamage(
        pos,
        p.explodeRadius,
        p.damage,
        p.skillName,
        p.knockback ?? 16,
        masteryKey,
        p.freezeDuration ?? 0,
        p.knockup ?? 0,
      );
      soundFX.playHit();
    }
    this.vfx.removeProjectile(index);
  }

  private checkProjectileHits(): void {
    const samplePos = new THREE.Vector3();
    for (let i = this.vfx.projectiles.length - 1; i >= 0; i--) {
      const p = this.vfx.projectiles[i];
      const steps = p.prevPos.distanceToSquared(p.mesh.position) > 4 ? 3 : 1;
      let handled = false;

      for (let s = 1; s <= steps; s++) {
        const frac = s / steps;
        samplePos.lerpVectors(p.prevPos, p.mesh.position, frac);

        for (const enemy of this.enemies) {
          if (!enemy.alive || p.hitIds.has(enemy.id)) continue;
          if (this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines') continue;
          const dist = Math.hypot(enemy.pos.x - samplePos.x, enemy.pos.z - samplePos.z);
          const dy = Math.abs(enemy.pos.y + 1.4 * enemy.def.scale - samplePos.y);
          const verticalTol = Math.max(3.5, 2.2 * enemy.def.scale + p.radius * 0.55);
          if (dist <= p.radius + enemy.def.scale && dy <= verticalTol) {
            p.hitIds.add(enemy.id);
            const masteryKey = this.getActiveMasteryKey();
            if (p.explodeRadius) {
              p.mesh.position.copy(samplePos);
              p.onDetonate?.(samplePos, enemy.id);
              this.detonateProjectile(p, i);
              handled = true;
              break;
            } else {
              this.damageEnemy(
                enemy,
                p.damage,
                p.knockback ?? 8,
                samplePos,
                masteryKey,
                p.freezeDuration ?? 0,
                p.knockup ?? 0,
              );
              p.onDetonate?.(samplePos, enemy.id);
              soundFX.playHit();
            }

            if (!p.piercing) {
              this.vfx.removeProjectile(i);
              handled = true;
              break;
            }
          }
        }

        if (handled) break;

        for (const sb of this.seaBeasts) {
          if (!sb.alive || p.hitIds.has(sb.id)) continue;
          const dist = Math.hypot(sb.pos.x - samplePos.x, sb.pos.z - samplePos.z);
          if (dist <= p.radius + 10.5 && samplePos.y <= 34) {
            p.hitIds.add(sb.id);
            const masteryKey = this.getActiveMasteryKey();
            if (p.explodeRadius) {
              p.mesh.position.copy(samplePos);
              p.onDetonate?.(samplePos, sb.id);
              this.detonateProjectile(p, i);
              handled = true;
              break;
            } else {
              this.damageSeaBeast(sb, p.damage, masteryKey);
              p.onDetonate?.(samplePos, sb.id);
              soundFX.playHit();
            }
            if (!p.piercing) {
              this.vfx.removeProjectile(i);
              handled = true;
              break;
            }
          }
        }

        if (handled) break;

        if (this.titanBoss.alive && !p.hitIds.has('titan_boss') && this.isTitanHit(samplePos, p.radius)) {
          p.hitIds.add('titan_boss');
          const masteryKey = this.getActiveMasteryKey();
          if (p.explodeRadius) {
            p.mesh.position.copy(samplePos);
            p.onDetonate?.(samplePos, 'titan_boss');
            this.detonateProjectile(p, i);
            handled = true;
            break;
          } else {
            this.damageTitanBoss(p.damage, samplePos, masteryKey);
            p.onDetonate?.(samplePos, 'titan_boss');
            soundFX.playHit();
          }
          if (!p.piercing) {
            this.vfx.removeProjectile(i);
            handled = true;
            break;
          }
        }

        if (handled) break;

        if (this.krakenBoss.alive && !p.hitIds.has('kraken_boss') && this.isKrakenHit(samplePos, p.radius)) {
          p.hitIds.add('kraken_boss');
          const masteryKey = this.getActiveMasteryKey();
          if (p.explodeRadius) {
            p.mesh.position.copy(samplePos);
            p.onDetonate?.(samplePos, 'kraken_boss');
            this.detonateProjectile(p, i);
            handled = true;
            break;
          } else {
            this.damageKrakenBoss(p.damage, samplePos, masteryKey);
            p.onDetonate?.(samplePos, 'kraken_boss');
            soundFX.playHit();
          }
          if (!p.piercing) {
            this.vfx.removeProjectile(i);
            handled = true;
            break;
          }
        }

        if (handled) break;

        if (this.botSystem) {
          const botCb = this.getBotCombatCallbacks();
          for (const bt of this.botSystem.getTargetsForPlayer()) {
            if (p.hitIds.has(bt.id)) continue;
            const dist = Math.hypot(bt.pos.x - samplePos.x, bt.pos.z - samplePos.z);
            const dy = Math.abs(bt.pos.y + 1.4 - samplePos.y);
            if (dist <= p.radius + bt.radius && dy <= 3.5 + bt.height) {
              p.hitIds.add(bt.id);
              if (p.explodeRadius) {
                p.mesh.position.copy(samplePos);
                p.onDetonate?.(samplePos, bt.id);
                this.detonateProjectile(p, i);
                handled = true;
                break;
              } else {
                this.botSystem.damageBot(bt.id, p.damage, p.knockback ?? 10, samplePos, p.knockup ?? 0, botCb);
                p.onDetonate?.(samplePos, bt.id);
                soundFX.playHit();
              }
              if (!p.piercing) {
                this.vfx.removeProjectile(i);
                handled = true;
                break;
              }
            }
          }
        }

        if (handled) break;

        const gh = this.getGroundY(samplePos.x, samplePos.z);
        const hitGround = samplePos.y <= Math.max(0, gh) + 0.55;
        const hitObstacle = this.isObstacleHit(samplePos);
        if (hitGround || hitObstacle) {
          p.onDetonate?.(samplePos);
          if (p.explodeRadius) {
            p.mesh.position.copy(samplePos);
            this.detonateProjectile(p, i);
          } else if (p.velocity.y < -5 || hitObstacle) {
            this.vfx.removeProjectile(i);
          }
          handled = true;
          break;
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) {
        if (enemy.isRaidMob) continue;
        enemy.respawnTimer -= dt;
        if (enemy.respawnTimer <= 0) {
          enemy.alive = true;
          enemy.hp = enemy.def.maxHp;
          enemy.pos.copy(enemy.spawnPos);
          enemy.vel.set(0, 0, 0);
          enemy.velY = 0;
          enemy.airY = 0;
          enemy.frozenTimer = 0;
          enemy.slowTimer = 0;
          enemy.kneelTimer = 0;
          enemy.healLockTimer = 0;
          enemy.armorBreakTimer = 0;
          enemy.systemLockTimer = 0;
          enemy.rig.bodyGroup.position.y = 0;
          enemy.rig.bodyGroup.rotation.x = 0;
          enemy.rig.head.rotation.x = 0;
          enemy.rig.root.position.copy(enemy.pos);
          enemy.rig.root.visible = true;
          enemy.rig.iceCage.visible = false;
        }
        continue;
      }

      enemy.pos.x += enemy.vel.x * dt;
      enemy.pos.z += enemy.vel.z * dt;
      enemy.vel.x = THREE.MathUtils.damp(enemy.vel.x, 0, 7, dt);
      enemy.vel.z = THREE.MathUtils.damp(enemy.vel.z, 0, 7, dt);

      if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
      if (enemy.healLockTimer > 0) enemy.healLockTimer = Math.max(0, enemy.healLockTimer - dt);
      if (enemy.armorBreakTimer > 0) enemy.armorBreakTimer = Math.max(0, enemy.armorBreakTimer - dt);

      if (enemy.systemLockTimer > 0) {
        enemy.systemLockTimer = Math.max(0, enemy.systemLockTimer - dt);
        enemy.rig.root.position.copy(enemy.pos);
        continue;
      }

      if (enemy.kneelTimer > 0) {
        enemy.kneelTimer = Math.max(0, enemy.kneelTimer - dt);
        enemy.rig.bodyGroup.position.y = -0.46;
        enemy.rig.bodyGroup.rotation.x = 0.28;
        enemy.rig.head.rotation.x = 0.62;
        enemy.rig.leftLeg.rotation.x = -1.15;
        enemy.rig.rightLeg.rotation.x = 0.95;
        enemy.rig.leftArm.rotation.x = -0.45;
        enemy.rig.rightArm.rotation.x = -0.45;
        const ghK = this.getGroundY(enemy.pos.x, enemy.pos.z);
        enemy.pos.y = Math.max(0.5, ghK) + enemy.airY;
        enemy.rig.root.position.copy(enemy.pos);
        continue;
      } else {
        enemy.rig.bodyGroup.position.y = 0;
        enemy.rig.bodyGroup.rotation.x = 0;
        enemy.rig.head.rotation.x = 0;
      }

      if (enemy.frozenTimer > 0) {
        enemy.frozenTimer -= dt;
        if (enemy.frozenTimer <= 0) enemy.rig.iceCage.visible = false;
        enemy.rig.root.position.copy(enemy.pos);
        continue;
      }

      enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
      const distToPlayer = Math.hypot(this.playerPos.x - enemy.pos.x, this.playerPos.z - enemy.pos.z);
      const aggroRange = enemy.isRaidMob ? 48 : enemy.def.isBoss ? 34 : 24;
      const attackRange = enemy.def.isBoss ? 4.4 : 2.9;

      const isFriendlyMarine = this.saveData.faction === 'marines' && enemy.def.factionTag === 'marines';
      if (!isFriendlyMarine && distToPlayer < aggroRange && !this.isInBoat && this.playerPos.y - enemy.pos.y < 14) {
        const dx = this.playerPos.x - enemy.pos.x;
        const dz = this.playerPos.z - enemy.pos.z;
        enemy.yaw = Math.atan2(dx, dz);

        if (distToPlayer > attackRange) {
          const baseSpd = enemy.def.isBoss ? 8.5 : 7.0;
          const spd = baseSpd * (enemy.slowTimer > 0 ? 0.42 : 1.0);
          const nx = enemy.pos.x + (dx / distToPlayer) * spd * dt;
          const nz = enemy.pos.z + (dz / distToPlayer) * spd * dt;
          if (this.getGroundY(nx, nz) > 0.2) {
            enemy.pos.x = nx;
            enemy.pos.z = nz;
          }
          enemy.walkPhase += dt * 9;
          const sw = Math.sin(enemy.walkPhase) * 0.55;
          enemy.rig.leftLeg.rotation.x = sw;
          enemy.rig.rightLeg.rotation.x = -sw;
        } else if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = enemy.def.isBoss ? 1.45 : 1.75;
          this.damagePlayer(enemy.def.damage, enemy.pos);
        }

        if (enemy.def.isBoss) {
          enemy.bossSkillCooldown -= dt;
          if (enemy.bossSkillCooldown <= 0) {
            enemy.bossSkillCooldown = 5.2;
            if (enemy.def.id === 'fire_dragon_king') {
              this.vfx.spawnPillar(enemy.pos, 0x22d3ee, 5.2, 22, 0.75);
              this.vfx.spawnRingWave(enemy.pos, 0xef4444, 1.8, 13.5, 0.6);
            } else if (enemy.def.id === 'mech_thunder_god') {
              this.vfx.spawnPillar(this.playerPos, 0xfde047, 3.8, 26, 0.65);
              this.vfx.spawnRingWave(enemy.pos, 0x3b82f6, 1.8, 13.0, 0.6);
            } else if (enemy.def.id === 'dough_king') {
              this.vfx.spawnMochiSpikes(enemy.pos, 9.5, 10);
              this.vfx.spawnRingWave(enemy.pos, 0xffffff, 1.5, 11.5, 0.6);
            } else if (enemy.def.id === 'raid_flame_boss') {
              this.vfx.spawnPillar(enemy.pos, 0xf97316, 4.5, 18, 0.65);
              this.vfx.spawnRingWave(enemy.pos, 0xfacc15, 1.5, 11.0, 0.6);
            } else {
              this.vfx.spawnIceSpikes(enemy.pos, 10);
              this.vfx.spawnRingWave(enemy.pos, 0x38bdf8, 1.5, 11, 0.6);
            }
            if (distToPlayer < 13.0) {
              this.damagePlayer(enemy.def.damage * 1.45, enemy.pos);
            }
          }
        }
      } else {
        const dSpawn = Math.hypot(enemy.spawnPos.x - enemy.pos.x, enemy.spawnPos.z - enemy.pos.z);
        if (dSpawn > 3.5) {
          const dx = enemy.spawnPos.x - enemy.pos.x;
          const dz = enemy.spawnPos.z - enemy.pos.z;
          enemy.yaw = Math.atan2(dx, dz);
          enemy.pos.x += (dx / dSpawn) * 5.0 * dt;
          enemy.pos.z += (dz / dSpawn) * 5.0 * dt;
          enemy.walkPhase += dt * 6;
          enemy.rig.leftLeg.rotation.x = Math.sin(enemy.walkPhase) * 0.4;
          enemy.rig.rightLeg.rotation.x = -Math.sin(enemy.walkPhase) * 0.4;
        } else {
          enemy.rig.leftLeg.rotation.x = 0;
          enemy.rig.rightLeg.rotation.x = 0;
        }
      }

      if (enemy.airY > 0 || enemy.velY !== 0) {
        enemy.velY -= 36 * dt;
        enemy.airY += enemy.velY * dt;
        if (enemy.airY <= 0) {
          enemy.airY = 0;
          enemy.velY = 0;
        }
      }

      const gh = this.getGroundY(enemy.pos.x, enemy.pos.z);
      enemy.pos.y = Math.max(0.5, gh) + enemy.airY;
      enemy.rig.root.position.copy(enemy.pos);
      enemy.rig.root.rotation.y = enemy.yaw;
    }
  }

  private emitHudState(): void {
    const nearestIsl = getNearestIsland(this.playerPos.x, this.playerPos.z);
    const distIsl = Math.hypot(
      this.playerPos.x - nearestIsl.centerX,
      this.playerPos.z - nearestIsl.centerZ,
    );
    const inTemple = this.isInTempleArena();
    const islandLabel =
      inTemple
        ? 'Đỉnh Đền Cổ Thần (Temple of Time)'
        : this.raidState.active || this.playerPos.z < -500
          ? `Khu Vực Raid (${this.raidState.currentStage + 1}/5)`
          : distIsl <= nearestIsl.radius + 18
            ? `${nearestIsl.name} (${nearestIsl.levelRange})`
            : 'Đại Dương Bao La';

    let nearbyPortalPrompt: string | null = null;
    if (!this.isInBoat) {
      if (
        this.playerPos.y < 14 &&
        Math.hypot(this.playerPos.x - TEMPLE_PORTAL_CENTRAL.x, this.playerPos.z - TEMPLE_PORTAL_CENTRAL.z) < 7.5
      ) {
        nearbyPortalPrompt = 'Vào Cổng Đỉnh Đền Cổ Thần (Boss 10.5M HP · V4)';
      } else if (
        inTemple &&
        Math.hypot(this.playerPos.x - TEMPLE_POS.x, this.playerPos.z - TEMPLE_POS.returnPortalZ) < 7.5
      ) {
        nearbyPortalPrompt = 'Trở Về Đảo Trung Tâm';
      }
    }

    let nearbyBoatAction: 'board' | 'disembark' | null = null;
    if (this.isInBoat) {
      nearbyBoatAction = 'disembark';
    } else if (this.boatGroup) {
      const db = Math.hypot(
        this.playerPos.x - this.boatPos.x,
        this.playerPos.z - this.boatPos.z,
      );
      if (db < 11) nearbyBoatAction = 'board';
    }

    const boss = this.enemies
      .filter((e) => e.def.isBoss && e.alive)
      .sort(
        (a, b) =>
          Math.hypot(a.pos.x - this.playerPos.x, a.pos.z - this.playerPos.z) -
          Math.hypot(b.pos.x - this.playerPos.x, b.pos.z - this.playerPos.z),
      )[0];
    let bossStatus: GameHudState['bossStatus'] = null;
    if (boss) {
      const db = Math.hypot(boss.pos.x - this.playerPos.x, boss.pos.z - this.playerPos.z);
      if (db < 55) {
        bossStatus = {
          name: boss.def.name,
          hp: Math.round(boss.hp),
          maxHp: boss.def.maxHp,
          level: boss.def.level,
        };
      }
    }

    const raidEnemiesRemaining = this.raidState.active
      ? this.enemies.filter((e) => e.isRaidMob && e.raidStage === this.raidState.currentStage && e.alive).length
      : 0;

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      busoActive: this.busoActive,
      kenActive: this.kenActive,
      kenDodges: this.kenDodges,
      maxKenDodges: this.maxKenDodges,
      kenRechargeProgress: this.kenDodges < this.maxKenDodges ? this.kenRechargeTimer / 5.5 : 1,
      dashCooldown: this.dashCooldown,
      dashMaxCooldown: this.saveData.race === 'mink' && this.saveData.raceTier >= 2 ? 1.05 : 1.5,
      skillCooldowns: { ...this.skillCooldowns },
      skillMaxCooldowns: { ...this.skillMaxCooldowns },
      raceCooldown: this.raceCooldown,
      raceMaxCooldown: this.raceMaxCooldown,
      raceActiveRemaining: this.raceActiveRemaining,
      raceTier: this.saveData.raceTier,
      v4Unlocked: this.saveData.v4Unlocked,
      hasAncientGear: this.saveData.hasAncientGear,
      v4Fury: Math.round(this.v4Fury),
      v4MaxFury: this.maxV4Fury,
      v4ActiveRemaining: this.v4ActiveRemaining,
      v4WaterShield: Math.round(this.v4WaterShield),
      v4WaterMaxShield: this.v4WaterMaxShield,
      inTempleArena: inTemple,
      nearbyPortalPrompt,
      sealedWhisper:
        Math.hypot(this.playerPos.x - FORGOTTEN_ISLAND_POS.x, this.playerPos.z - FORGOTTEN_ISLAND_POS.z) < 16
          ? '…Sức mạnh này vẫn đang bị phong ấn…'
          : null,
      electricTrialRemainingSec: this.electricTrialState.active
        ? Math.max(0, Math.ceil(this.electricTrialState.remainingSec))
        : null,
      titanBoss:
        inTemple && this.titanBoss.alive
          ? {
              name: 'BOSS ĐẠI ĐẾ THỨC TỈNH (Awakened Titan God)',
              hp: Math.round(this.titanBoss.hp),
              maxHp: this.titanBoss.maxHp,
              level: 3000,
            }
          : null,
      krakenBoss:
        this.krakenBoss.alive
          ? {
              name: 'ĐẠI BOSS KRAKEN THỨC TỈNH (150 TRIỆU MÁU)',
              hp: Math.round(this.krakenBoss.hp),
              maxHp: this.krakenBoss.maxHp,
              level: 5000,
            }
          : null,
      krakenActive: this.krakenBoss.alive,
      gear404Active: this.gomuGear === 404,
      terminalHackTarget: this.terminalHackTarget,
      skyJumpsLeft: this.skyJumpsLeft,
      maxSkyJumps: this.maxSkyJumps,
      isInBoat: this.isInBoat,
      hasBoat: Boolean(this.boatGroup),
      isFlying: this.isFlying,
      gomuGear: this.gomuGear,
      gomuFury: Math.round(this.gomuFury),
      gomuMaxFury: this.maxGomuFury,
      beastFormLabel:
        this.activeBeastForm === 'kitsune'
          ? 'Kitsune Cửu Vĩ'
          : this.activeBeastForm === 'dragon'
            ? 'Hóa Rồng Thần'
            : this.activeBeastForm === 'leopard'
              ? 'Người Báo Đốm'
              : this.activeBeastForm === 'buddha'
                ? 'Đại Phật Vàng'
                : this.isFlying && this.saveData.equippedFruit !== 'gomu'
                  ? 'Đang Bay'
                  : null,
      kitsuneTails: this.activeBeastForm === 'kitsune' ? 9 : this.kitsuneTails,
      gomuCutsceneLabel: this.cutsceneState.active ? this.cutsceneState.label : null,
      gomuCutsceneSub: this.cutsceneState.active ? this.cutsceneState.sub : null,
      gomuCutsceneProgress: this.cutsceneState.active
        ? THREE.MathUtils.clamp(this.cutsceneState.timer / (this.cutsceneState.duration || 1), 0, 1)
        : 0,
      saitamaSeriousMode: this.saitamaSeriousMode,
      sahurAwakened: this.sahurAwakened,
      adminGodMode: this.isAdminGodMode(),
      adminNoCooldown: this.isAdminNoCooldown(),
      impactFrameActive: this.impactFrameTimer > 0,
      gear6Active: this.gomuGear === 6,
      cinematicBwActive: this.cutsceneState.active && this.cutsceneState.kind === 'saitama_death',
      deathCutsceneBanner:
        this.cutsceneState.active && this.cutsceneState.kind === 'saitama_death'
          ? '死 · DEATH'
          : null,
      activeBots: this.botSystem ? this.botSystem.getHudItems() : [],
      shiftLock: this.shiftLock,
      pvpEnabled: this.saveData.pvpEnabled,
      laughTaleUnlocked: this.saveData.laughTaleUnlocked,
      seaEventActive: this.seaEventActive,
      seaEventCountdownSec:
        this.inDeepSeaState && !this.seaEventActive ? Math.max(0, Math.ceil(60 - this.offshoreTimer)) : 0,
      inDeepSea: this.inDeepSeaState,
      isNightTime: this.isNightTimeState,
      seaCheckRemainingSec:
        this.inDeepSeaState && !this.seaEventActive ? Math.max(0, Math.ceil(60 - this.offshoreTimer)) : 0,
      krakenSpawnRemainingSec:
        this.inDeepSeaState && !this.krakenBoss.alive
          ? Math.max(0, Math.ceil(this.deepSeaKrakenTargetSec - this.deepSeaKrakenTimer))
          : 0,
      seaBeasts: this.seaBeasts.map((sb) => ({
        id: sb.id,
        name: sb.name,
        hp: Math.round(sb.hp),
        maxHp: sb.maxHp,
      })),
      nearbyNpc: this.isInBoat ? null : this.findNearbyNpc(),
      nearbyBoatAction,
      currentIslandName: islandLabel,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      boatX: this.boatGroup ? this.boatPos.x : null,
      boatZ: this.boatGroup ? this.boatPos.z : null,
      enemiesRadar: [
        ...this.enemies
          .filter((e) => e.alive)
          .map((e) => ({ x: e.pos.x, z: e.pos.z, isBoss: e.def.isBoss })),
        ...this.seaBeasts
          .filter((sb) => sb.alive)
          .map((sb) => ({ x: sb.pos.x, z: sb.pos.z, isBoss: true, isSeaBeast: true })),
        ...(this.titanBoss.alive
          ? [{ x: this.titanBoss.pos.x, z: this.titanBoss.pos.z, isBoss: true }]
          : []),
        ...(this.krakenBoss.alive
          ? [{ x: this.krakenBoss.pos.x, z: this.krakenBoss.pos.z, isBoss: true, isKraken: true }]
          : []),
        ...(this.botSystem
          ? this.botSystem.getHudItems().map((b) => ({
              x: b.x,
              z: b.z,
              isBoss: false,
              isBot: true,
              botMode: b.mode,
            }))
          : []),
      ],
      bossStatus,
      raid: this.raidState.active
        ? {
            active: true,
            type: this.raidState.raidType ?? 'dough',
            remainingSec: Math.ceil(this.raidState.remainingSec),
            currentIsland: this.raidState.currentStage + 1,
            unlockedStage: this.raidState.unlockedStage,
            enemiesLeft: raidEnemiesRemaining,
            totalEnemies: Math.max(raidEnemiesRemaining, this.raidState.totalEnemies),
            victory: this.raidState.victory,
          }
        : null,
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.modalOpen) return;

    if (e.code === 'ShiftLeft') {
      e.preventDefault();
      if (!e.repeat) {
        this.toggleShiftLock();
      }
      return;
    }

    this.keys.add(e.code);

    if (e.code === 'Space' && !this.isInBoat && !this.isFlying) {
      if (this.onGround || this.playerPos.y < 1.0) {
        this.playerVel.y = this.gomuGear === 4 ? 22.0 : 17.0;
        this.onGround = false;
        if (this.v4ActiveRemaining > 0 && this.saveData.race === 'mink') {
          this.v4WorldPool.spawnLightningTornado(this.playerPos);
        }
      } else if (!e.repeat && this.skyJumpsLeft > 0) {
        this.skyJumpsLeft -= 1;
        this.playerVel.y = 16.5;
        soundFX.playDash();
        this.vfx.spawnSkyJumpRing(this.playerPos);
        if (this.v4ActiveRemaining > 0 && this.saveData.race === 'mink') {
          this.v4WorldPool.spawnLightningTornado(this.playerPos);
        }
      }
    } else if (e.code === 'KeyQ' && !this.isInBoat) {
      const canDash =
        (this.dashCooldown <= 0 || this.isAdminNoCooldown()) &&
        (this.energy >= 8 || this.isAdminGodMode());
      if (canDash) {
        const isMinkV4 = this.v4ActiveRemaining > 0 && this.saveData.race === 'mink';
        this.dashCooldown = this.isAdminNoCooldown()
          ? 0
          : isMinkV4
            ? 0.65
            : this.saveData.race === 'mink' && this.saveData.raceTier >= 2
              ? 1.05
              : 1.5;
        this.dashTimer = isMinkV4
          ? 0.36
          : this.saveData.race === 'mink' && this.saveData.raceTier >= 3 && this.raceActiveRemaining > 0
            ? 0.34
            : 0.2;
        if (!this.isAdminGodMode()) {
          this.energy -= 8;
        }
        const dir = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
        this.dashDir.copy(dir);
        soundFX.playDash();
        this.vfx.spawnDashWind(this.playerPos, this.playerYaw);
        this.vfx.spawnDustParticles(this.playerPos, 10, [0xe7e5e4, 0xd6d3d1, 0xfef08a], 8.5);
        if (isMinkV4) {
          this.v4WorldPool.spawnLightningTornado(this.playerPos);
        }
        if (this.gomuGear === 2) {
          this.nikaVfx.spawnAfterimage(this.playerPos, this.playerYaw, 0xfb7185, 1.0);
        }
      }
    } else if (e.code === 'KeyT') {
      if (!e.repeat) this.triggerRaceSkill();
    } else if (e.code === 'KeyY') {
      if (!e.repeat) this.triggerRaceV4Awakening();
    } else if (e.code === 'KeyJ') {
      this.toggleBusoHaki();
    } else if (e.code === 'KeyK') {
      this.toggleKenHaki();
    } else if (e.code === 'KeyE') {
      this.handleInteract();
    } else if (e.code === 'KeyZ') {
      this.triggerSkill('Z');
    } else if (e.code === 'KeyX') {
      this.triggerSkill('X');
    } else if (e.code === 'KeyC') {
      this.triggerSkill('C');
    } else if (e.code === 'KeyV') {
      if (!e.repeat) this.triggerSkill('V');
    } else if (e.code === 'KeyF') {
      this.triggerSkill('F');
    } else if (e.code === 'KeyU') {
      this.triggerSkill('U');
    } else if (e.code === 'KeyN') {
      this.triggerSkill('N');
    } else if (e.code === 'KeyP') {
      this.triggerSkill('P');
    } else if (e.code === 'KeyG') {
      if (!e.repeat) this.triggerGear6Cutscene();
    } else if (e.code === 'KeyH') {
      if (!e.repeat) this.callbacks.onToggleBotArena?.();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.modalOpen) return;
    if (e.button === 2 || e.button === 1) {
      this.isRightDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 0) {
      if (this.shiftLock && document.pointerLockElement !== this.renderer.domElement) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Ignore pointer lock denial
        }
      }
      this.triggerPrimaryAttack();
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.modalOpen) return;
    const sens = this.settings.mouseSensitivity;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
    }

    if (this.shiftLock) {
      if (document.pointerLockElement === this.renderer.domElement) {
        this.camYaw -= e.movementX * 0.0045 * sens;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.004 * sens, -0.14, 1.22);
        return;
      }
      if (!this.hasShiftPointerSample) {
        this.hasShiftPointerSample = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        return;
      }
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0065 * sens;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055 * sens, -0.14, 1.22);
      return;
    }

    if (!this.isRightDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.007 * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.006 * sens, -0.14, 1.22);
  };

  private onPointerUp = () => {
    this.isRightDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.modalOpen) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.01, 5.5, 22);
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(w, h);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private onContextRestored = () => {
    this.startLoop();
  };

  private onBlur = () => {
    this.keys.clear();
    this.isRightDragging = false;
    this.hasShiftPointerSample = false;
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    soundFX.setCutsceneMuted(false);
    this.destroyRaidArena();
    this.vfx.disposeAll();
    this.nikaVfx.dispose();
    this.gear6Vfx?.dispose();
    this.rubberTerrain?.dispose();
    this.waterTex?.dispose();
    this.shoreFoamTex?.dispose();
    this.moteTex?.dispose();
    this.floatingMotes?.geometry.dispose();
    (this.floatingMotes?.material as THREE.Material | undefined)?.dispose();
    this.composer?.dispose();
    this.gear404Vfx?.dispose();
    this.krakenAttackPool?.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
