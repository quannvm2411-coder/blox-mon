export type Faction = 'pirate' | 'marine';

export type FruitId = 'leopard' | 'kitsune' | 'buddha' | 'dough';

export type GunId = 'soul_guitar' | 'kabucha' | 'acidum_rifle';

export type RaceId = 'shark' | 'angel' | 'mink' | 'ghoul' | 'cyborg';

export type RaceTier = 1 | 2 | 3;

export type WeaponSlot = 1 | 2; // 1: Trái Ác Quỷ, 2: Súng

export type SkillKey = 'Z' | 'X' | 'C' | 'V' | 'F';

export type IslandId = 'central' | 'dragon_island' | 'sky_gears' | 'laugh_tale';

export type NpcKind =
  | 'quest_giver'
  | 'fruit_dealer'
  | 'gun_dealer'
  | 'raid_master'
  | 'race_master'
  | 'faction_boat';

export type RaidTheme = 'flame' | 'mochi' | 'thunder';

export interface SkillMeta {
  key: SkillKey;
  name: string;
  cooldown: number;
  energyCost: number;
  description: string;
}

export interface FruitDef {
  id: FruitId;
  name: string;
  vnName: string;
  rarity: 'Mythical' | 'Legendary';
  price: number;
  color: string;
  glowColor: string;
  accentColor: string;
  description: string;
  skills: SkillMeta[];
}

export interface GunDef {
  id: GunId;
  name: string;
  vnName: string;
  price: number;
  color: string;
  glowColor: string;
  m1Damage: number;
  m1Cooldown: number;
  description: string;
  skills: Array<{
    key: 'Z' | 'X';
    name: string;
    cooldown: number;
    energyCost: number;
    description: string;
  }>;
}

export interface RaceDef {
  id: RaceId;
  name: string;
  vnName: string;
  color: string;
  glowColor: string;
  passiveBonus: string;
  v3SkillName: string;
  v3Cooldown: number;
  v3Duration: number;
  v3Bonus: string;
}

export interface IslandDef {
  id: IslandId;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  radius: number;
  levelRange: string;
  themeColor: string;
}

export interface QuestDef2D {
  id: string;
  islandId: IslandId;
  title: string;
  enemyTypeId: string;
  enemyName: string;
  targetCount: number;
  minLevel: number;
  rewardExp: number;
  rewardBeli: number;
  rewardFragments: number;
}

export interface ActiveQuest2D {
  questId: string;
  title: string;
  enemyTypeId: string;
  enemyName: string;
  progress: number;
  targetCount: number;
  rewardExp: number;
  rewardBeli: number;
  rewardFragments: number;
}

export interface NpcDef {
  id: string;
  kind: NpcKind;
  name: string;
  title: string;
  islandId: IslandId;
  x: number;
  y: number;
  color: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  damage: number;
  speed: number;
  radius: number;
  color: string;
  accentColor: string;
  isBoss: boolean;
  factionTag?: Faction | 'neutral';
  friendlyToFaction?: Faction;
  rewardExp: number;
  rewardBeli: number;
  rewardFragments: number;
  rewardBountyHonor: number;
  attackPattern: 'melee' | 'fire_dragon' | 'laser_mech' | 'thunder_god' | 'treasure_guard';
}

export interface PlayerStats {
  melee: number;
  defense: number;
  gun: number;
  fruit: number;
}

export interface SaveData2D {
  initialized: boolean;
  faction: Faction;
  pvpEnabled: boolean;
  level: number;
  exp: number;
  maxExp: number;
  statPoints: number;
  stats: PlayerStats;
  beli: number;
  fragments: number;
  bounty: number;
  honor: number;
  equippedFruit: FruitId;
  ownedFruits: FruitId[];
  equippedGun: GunId;
  ownedGuns: GunId[];
  race: RaceId;
  raceTier: RaceTier;
  hasBoat: boolean;
  laughTaleUnlocked: boolean;
  seaBeastsDefeated: number;
  activeQuest: ActiveQuest2D | null;
  redeemedCodes: string[];
  glowQuality: 'high' | 'medium';
  muted: boolean;
}

export interface BossHudInfo {
  id: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  color: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  weaponSlot: WeaponSlot;
  skillCooldowns: Record<SkillKey, number>;
  skillMaxCooldowns: Record<SkillKey, number>;
  gunCooldowns: Record<'Z' | 'X', number>;
  gunMaxCooldowns: Record<'Z' | 'X', number>;
  raceV3Cooldown: number;
  raceV3MaxCooldown: number;
  raceV3ActiveRemaining: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  furyMeter: number; // 0..100 for Leopard / Kitsune (3 tails = 100)
  isLeopardForm: boolean;
  isKitsuneForm: boolean;
  isBuddhaForm: boolean;
  isRollerDonut: boolean;
  isBurningWheel: boolean;
  inBoat: boolean;
  shiftLock: boolean;
  playerX: number;
  playerY: number;
  currentAreaName: string;
  nearbyNpc: NpcDef | null;
  nearbyLaughTaleGate: boolean;
  seaDangerTimer: number; // 0..25s when deep at sea (>800px from islands)
  seaEventActive: boolean;
  seaBeasts: BossHudInfo[];
  activeBoss: BossHudInfo | null;
  raid: {
    active: boolean;
    theme: RaidTheme;
    wave: number;
    maxWaves: number;
    enemiesLeft: number;
  } | null;
  radarEntities: Array<{
    x: number;
    y: number;
    kind: 'enemy' | 'boss' | 'seabeast' | 'npc' | 'ally';
    color: string;
  }>;
}

export type ActiveModal2D =
  | null
  | { kind: 'npc'; npc: NpcDef }
  | { kind: 'backpack'; tab: 'fruits' | 'guns' | 'races' }
  | { kind: 'stats' }
  | { kind: 'menu'; tab: 'settings' | 'codes' | 'controls' };
