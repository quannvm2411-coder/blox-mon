export type GraphicsQuality = 'low' | 'medium' | 'high';

export type HotbarSlot = 1 | 2 | 3 | 4;

export type Faction = 'pirates' | 'marines';

export type RaceId = 'shark' | 'angel' | 'mink' | 'ghoul' | 'cyborg';

export type RaceTier = 1 | 2 | 3 | 4;

export type FruitId =
  | 'gomu'
  | 'kitsune'
  | 'leopard'
  | 'dragon'
  | 'dough'
  | 'buddha'
  | 'flame'
  | 'ice'
  | 'light'
  | 'rumble'
  | 'saitama'
  | 'sahur';

export type GomuGear = 1 | 2 | 3 | 4 | 5 | 6 | 404;

export type GunId = 'acidum_rifle' | 'kabucha' | 'soul_guitar' | 'bizarre_rifle';

export type MeleeId =
  | 'godhuman'
  | 'sanguine_art'
  | 'dragon_talon'
  | 'electric_claw'
  | 'death_step'
  | 'sharkman_karate';

export type SwordId = 'cdk' | 'ttk' | 'hallow_scythe' | 'kraken_trident';

export type IslandId =
  | 'central'
  | 'dragon_isle'
  | 'gear_city'
  | 'laugh_tale'
  | 'starter'
  | 'jungle'
  | 'pirate_village'
  | 'desert'
  | 'frozen_village'
  | 'marine_fortress'
  | 'skylands'
  | 'prison'
  | 'colosseum'
  | 'fountain_city'
  | 'forgotten_island';

export type SkillKey = 'Z' | 'X' | 'C' | 'V' | 'F' | 'U' | 'N' | 'P';

export type PlayerBotMode = 'ally' | 'enemy';

export type PlayerBotType = 'dragon' | 'gear5' | 'leopard' | 'kitsune';

export interface PlayerBotHudItem {
  id: string;
  name: string;
  type: PlayerBotType;
  mode: PlayerBotMode;
  hp: number;
  maxHp: number;
  bounty: number;
  isDragonForm: boolean;
  x: number;
  z: number;
}

export type NpcType =
  | 'quest'
  | 'boat'
  | 'gun'
  | 'gacha'
  | 'scientist'
  | 'race'
  | 'awakener'
  | 'v4_archmage'
  | 'melee_master'
  | 'sword_master'
  | 'race_alchemist';

export type RaidType = 'flame' | 'ice' | 'dough';

export interface PlayerStats {
  melee: number;
  defense: number;
  gun: number;
  sword: number;
  fruit: number;
}

export interface MasteryProgress {
  level: number;
  exp: number;
  maxExp: number;
}

export type MasteryKey = FruitId | GunId | MeleeId | SwordId | 'basic_combat';

export interface ActiveQuestState {
  questId: string;
  progress: number;
  targetCount: number;
}

export interface UnlockProgressData {
  seaBeastsKilled: number;
  seaEventsCompleted: number;
  titanKills: number;
  krakenKills: number;
  seaMonsterHearts: number;
  raidMobsKilled: number;
  dragonScales: number;
  dragonBotsDefeated: number;
  thunderGodKills: number;
  electricTrialCompleted: boolean;
  yetiLowHpDefeated: boolean;
  viceAdmiralLowHpDefeated: boolean;
  sea1BossesDefeated: string[];
  fireDragonKingKills: number;
  nightMobsKilled: number;
  redFlower: boolean;
  blueFlower: boolean;
  yellowFlower: boolean;
  chestsCollected: number;
  bossesKilled: number;
  raidsCompleted: number;
}

export interface SaveData {
  level: number;
  exp: number;
  beli: number;
  fragments: number;
  bounty: number;
  honor: number;
  faction: Faction;
  race: RaceId;
  raceTier: RaceTier;
  pvpEnabled: boolean;
  chosenStart: boolean;
  laughTaleUnlocked: boolean;
  statPoints: number;
  stats: PlayerStats;
  equippedFruit: FruitId | null;
  equippedGun: GunId | null;
  ownedGuns: GunId[];
  equippedMelee: MeleeId | null;
  ownedMelees: MeleeId[];
  equippedSword: SwordId | null;
  ownedSwords: SwordId[];
  swordStatBonusGranted?: boolean;
  unlockProgress: UnlockProgressData;
  inventoryFruits: FruitId[];
  mastery: Partial<Record<MasteryKey, MasteryProgress>>;
  activeQuest: ActiveQuestState | null;
  lastIsland: IslandId;
  doubleExpUntil?: number;
  unlockedAwakenings: RaidType[];
  awakenedSkills: Partial<Record<FruitId, SkillKey[]>>;
  hasAncientGear: boolean;
  v4Unlocked: boolean;
  sahurUnlocked: boolean;
  saitamaUnlocked: boolean;
  adminUnlocked: boolean;
  adminGodMode: boolean;
  adminNoCooldown: boolean;
  krakenSlayer?: boolean;
  krakenSlayerTitle?: boolean;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  mouseSensitivity: number;
  volume: number;
}

export interface SkillDef {
  key: SkillKey;
  name: string;
  requiredMastery: number;
  cooldown: number;
  energyCost: number;
  damageMultiplier: number;
  description: string;
}

export interface FruitDef {
  id: FruitId;
  name: string;
  vietnameseName: string;
  rarity: 'common' | 'rare' | 'legendary' | 'mythical';
  price: number;
  color: string;
  hex: number;
  icon: string;
  description: string;
  skills: SkillDef[];
}

export interface GunDef {
  id: GunId;
  name: string;
  vietnameseName: string;
  price: number;
  baseDamage: number;
  fireRate: number;
  projectileSpeed: number;
  colorHex: number;
  color: string;
  description: string;
  skills: SkillDef[];
}

export interface MeleeDef {
  id: MeleeId;
  name: string;
  vietnameseName: string;
  color: string;
  hex: number;
  baseDamage: number;
  attackRate: number;
  npcName: string;
  locationDesc: string;
  description: string;
  m1Desc: string;
  skills: SkillDef[];
}

export interface SwordDef {
  id: SwordId;
  name: string;
  vietnameseName: string;
  color: string;
  hex: number;
  baseDamage: number;
  attackRate: number;
  npcName: string;
  locationDesc: string;
  description: string;
  m1Desc: string;
  skills: SkillDef[];
}

export interface RaceDef {
  id: RaceId;
  name: string;
  vietnameseName: string;
  color: string;
  hex: number;
  icon: string;
  passiveDesc: string;
  activeName: string;
  activeDesc: string;
  cooldown: number;
  duration: number;
}

export interface IslandDef {
  id: IslandId;
  name: string;
  subtitle: string;
  levelRange: string;
  centerX: number;
  centerZ: number;
  radius: number;
  spawnX: number;
  spawnZ: number;
  dockX: number;
  dockZ: number;
  dockDirX: number;
  dockDirZ: number;
  color: string;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  type: NpcType;
  islandId: IslandId;
  x: number;
  z: number;
  rotationY: number;
  meleeId?: MeleeId;
  swordId?: SwordId;
}

export interface QuestDef {
  id: string;
  islandId: IslandId;
  title: string;
  minLevel: number;
  enemyTypeId: string;
  enemyName: string;
  targetCount: number;
  rewardExp: number;
  rewardBeli: number;
}

export interface EnemyTypeDef {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  damage: number;
  expReward: number;
  beliReward: number;
  masteryReward: number;
  scale: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  isBoss?: boolean;
  bossKind?:
    | 'dragon_king'
    | 'mech_warrior'
    | 'thunder_god'
    | 'gorilla_king'
    | 'bobby'
    | 'yeti'
    | 'vice_admiral'
    | 'warden'
    | 'chief_warden'
    | 'swan'
    | 'colosseum_boss'
    | 'cyborg_boss';
  factionTag?: Faction;
}

export interface FloatingDamage {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  isCrit?: boolean;
}

export interface SeaBeastHudItem {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
}

export interface RaidHudState {
  active: boolean;
  type: RaidType;
  remainingSec: number;
  currentIsland: number;
  unlockedStage: number;
  enemiesLeft: number;
  totalEnemies: number;
  victory: boolean;
}

export interface TerminalHackTarget {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  kind: 'enemy' | 'titan' | 'seabeast' | 'bot' | 'kraken';
  isKraken?: boolean;
}

export interface GameHudState {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  busoActive: boolean;
  kenActive: boolean;
  kenDodges: number;
  maxKenDodges: number;
  kenRechargeProgress: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  raceCooldown: number;
  raceMaxCooldown: number;
  raceActiveRemaining: number;
  raceTier: RaceTier;
  v4Unlocked: boolean;
  hasAncientGear: boolean;
  v4Fury: number;
  v4MaxFury: number;
  v4ActiveRemaining: number;
  v4WaterShield: number;
  v4WaterMaxShield: number;
  inTempleArena: boolean;
  nearbyPortalPrompt: string | null;
  sealedWhisper: string | null;
  electricTrialRemainingSec: number | null;
  titanBoss: {
    name: string;
    hp: number;
    maxHp: number;
    level: number;
  } | null;
  krakenBoss: {
    name: string;
    hp: number;
    maxHp: number;
    level: number;
  } | null;
  krakenActive: boolean;
  skillCooldowns: Record<SkillKey, number>;
  skillMaxCooldowns: Record<SkillKey, number>;
  isInBoat: boolean;
  hasBoat: boolean;
  isFlying: boolean;
  skyJumpsLeft: number;
  maxSkyJumps: number;
  gomuGear: GomuGear;
  gomuFury: number;
  gomuMaxFury: number;
  gomuCutsceneLabel: string | null;
  gomuCutsceneSub: string | null;
  gomuCutsceneProgress: number;
  beastFormLabel: string | null;
  kitsuneTails: number;
  saitamaSeriousMode: boolean;
  sahurAwakened: boolean;
  adminGodMode: boolean;
  adminNoCooldown: boolean;
  cinematicBwActive: boolean;
  impactFrameActive: boolean;
  gear6Active: boolean;
  gear404Active: boolean;
  terminalHackTarget: TerminalHackTarget | null;
  deathCutsceneBanner: string | null;
  activeBots: PlayerBotHudItem[];
  pvpEnabled: boolean;
  laughTaleUnlocked: boolean;
  seaEventActive: boolean;
  seaEventCountdownSec: number;
  inDeepSea: boolean;
  isNightTime: boolean;
  seaCheckRemainingSec: number;
  krakenSpawnRemainingSec: number;
  seaBeasts: SeaBeastHudItem[];
  raid: RaidHudState | null;
  shiftLock: boolean;
  nearbyNpc: NpcDef | null;
  nearbyBoatAction: 'board' | 'disembark' | null;
  currentIslandName: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  boatX: number | null;
  boatZ: number | null;
  enemiesRadar: Array<{ x: number; z: number; isBoss?: boolean; isSeaBeast?: boolean; isBot?: boolean; botMode?: PlayerBotMode; isKraken?: boolean }>;
  bossStatus: {
    name: string;
    hp: number;
    maxHp: number;
    level: number;
  } | null;
}
