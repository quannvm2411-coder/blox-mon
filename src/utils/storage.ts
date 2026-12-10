import {
  DealerStockState,
  expForNextMastery,
  FRUITS,
  generateDealerStock,
  GUN_LIST,
  ISLANDS,
  MELEE_LIST,
  SWORD_LIST,
} from '../data/gameData';
import {
  FruitId,
  GameSettings,
  GunId,
  IslandId,
  MasteryKey,
  MasteryProgress,
  MeleeId,
  RaceTier,
  SaveData,
  SwordId,
  UnlockProgressData,
} from '../types/game';

const SAVE_KEY = 'blox_seas_3d_zero_to_hero_v2';
const SETTINGS_KEY = 'blox_seas_3d_sea4_settings_v1';
const DEALER_KEY = 'blox_seas_3d_sea4_dealer_stock_v1';
const CODES_KEY = 'blox_seas_3d_sea4_redeemed_codes_v1';
const ADMIN_AUTH_KEY = 'blox_seas_3d_sea4_admin_unlocked_v1';

export const DEFAULT_LEGENDARY_GUNS = ['acidum_rifle', 'kabucha', 'soul_guitar'] as const;

export function createDefaultUnlockProgress(): UnlockProgressData {
  return {
    seaBeastsKilled: 0,
    seaEventsCompleted: 0,
    titanKills: 0,
    krakenKills: 0,
    seaMonsterHearts: 0,
    raidMobsKilled: 0,
    dragonScales: 0,
    dragonBotsDefeated: 0,
    thunderGodKills: 0,
    electricTrialCompleted: false,
    yetiLowHpDefeated: false,
    viceAdmiralLowHpDefeated: false,
    sea1BossesDefeated: [],
    fireDragonKingKills: 0,
    nightMobsKilled: 0,
    redFlower: false,
    blueFlower: false,
    yellowFlower: false,
    chestsCollected: 0,
    bossesKilled: 0,
    raidsCompleted: 0,
  };
}

export function loadAdminUnlockedFlag(): boolean {
  try {
    return localStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminUnlockedFlag(unlocked: boolean): void {
  try {
    if (unlocked) {
      localStorage.setItem(ADMIN_AUTH_KEY, 'true');
    } else {
      localStorage.removeItem(ADMIN_AUTH_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function createDefaultSaveData(): SaveData {
  const adminPersisted = loadAdminUnlockedFlag();
  return {
    level: 1,
    exp: 0,
    beli: 0,
    fragments: 0,
    bounty: 0,
    honor: 0,
    faction: 'pirates',
    race: 'shark',
    raceTier: 1,
    pvpEnabled: true,
    chosenStart: false,
    laughTaleUnlocked: false,
    statPoints: 0,
    stats: {
      melee: 1,
      defense: 1,
      gun: 1,
      sword: 1,
      fruit: 1,
    },
    equippedFruit: null,
    equippedGun: null,
    ownedGuns: [],
    equippedMelee: null,
    ownedMelees: [],
    equippedSword: null,
    ownedSwords: [],
    swordStatBonusGranted: true,
    unlockProgress: createDefaultUnlockProgress(),
    inventoryFruits: [],
    mastery: {
      basic_combat: {
        level: 1,
        exp: 0,
        maxExp: expForNextMastery(1),
      },
    },
    activeQuest: null,
    lastIsland: 'starter',
    unlockedAwakenings: [],
    awakenedSkills: {},
    hasAncientGear: false,
    v4Unlocked: false,
    sahurUnlocked: false,
    saitamaUnlocked: false,
    adminUnlocked: adminPersisted,
    adminGodMode: false,
    adminNoCooldown: false,
    krakenSlayerTitle: false,
  };
}

export function createDefaultSettings(): GameSettings {
  return {
    graphicsQuality: 'medium',
    mouseSensitivity: 1.0,
    volume: 0.55,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const def = createDefaultSaveData();
    const allFruitIds = new Set(Object.keys(FRUITS) as FruitId[]);
    const adminUnlocked = Boolean(parsed.adminUnlocked) || loadAdminUnlockedFlag();
    const sahurUnlocked = adminUnlocked && Boolean(parsed.sahurUnlocked);
    const saitamaUnlocked = adminUnlocked && Boolean(parsed.saitamaUnlocked);

    const mergedMastery: Partial<Record<MasteryKey, MasteryProgress>> = {
      ...def.mastery,
      ...(parsed.mastery ?? {}),
    };

    const isFruitAllowed = (id: FruitId): boolean => {
      if (!allFruitIds.has(id)) return false;
      if (id === 'sahur') return sahurUnlocked;
      if (id === 'saitama') return saitamaUnlocked;
      return true;
    };

    const rawInv = Array.isArray(parsed.inventoryFruits)
      ? Array.from(new Set(parsed.inventoryFruits.filter((id): id is FruitId => isFruitAllowed(id))))
      : [];

    if (sahurUnlocked && !rawInv.includes('sahur')) {
      rawInv.unshift('sahur');
    }
    if (saitamaUnlocked && !rawInv.includes('saitama')) {
      rawInv.unshift('saitama');
    }

    const savedEquipped: FruitId | null =
      parsed.equippedFruit && isFruitAllowed(parsed.equippedFruit) && rawInv.includes(parsed.equippedFruit)
        ? parsed.equippedFruit
        : null;

    const validGunIds = new Set<GunId>(GUN_LIST.map((g) => g.id));
    const ownedGuns = Array.isArray(parsed.ownedGuns)
      ? Array.from(new Set(parsed.ownedGuns.filter((id): id is GunId => validGunIds.has(id))))
      : [];
    const equippedGun: GunId | null =
      parsed.equippedGun && ownedGuns.includes(parsed.equippedGun)
        ? parsed.equippedGun
        : ownedGuns[0] ?? null;

    const validMeleeIds = new Set<MeleeId>(MELEE_LIST.map((m) => m.id));
    const ownedMelees = Array.isArray(parsed.ownedMelees)
      ? Array.from(new Set(parsed.ownedMelees.filter((id): id is MeleeId => validMeleeIds.has(id))))
      : [];
    const equippedMelee =
      parsed.equippedMelee && ownedMelees.includes(parsed.equippedMelee)
        ? parsed.equippedMelee
        : ownedMelees[0] ?? null;

    const validSwordIds = new Set<SwordId>(SWORD_LIST.map((s) => s.id));
    const ownedSwords = Array.isArray(parsed.ownedSwords)
      ? Array.from(new Set(parsed.ownedSwords.filter((id): id is SwordId => validSwordIds.has(id))))
      : [];
    const equippedSword =
      parsed.equippedSword && ownedSwords.includes(parsed.equippedSword)
        ? parsed.equippedSword
        : ownedSwords[0] ?? null;

    const safeLastIsland: IslandId =
      parsed.lastIsland && parsed.lastIsland in ISLANDS ? parsed.lastIsland : 'starter';

    const rawUnlock = parsed.unlockProgress ?? createDefaultUnlockProgress();
    const unlockProgress: UnlockProgressData = {
      ...createDefaultUnlockProgress(),
      ...rawUnlock,
      sea1BossesDefeated: Array.isArray(rawUnlock.sea1BossesDefeated)
        ? rawUnlock.sea1BossesDefeated
        : [],
    };

    const rawTier = Number(parsed.raceTier);
    const v4Unlocked = Boolean(parsed.v4Unlocked);
    const raceTier: RaceTier = v4Unlocked
      ? 4
      : rawTier === 3 || rawTier === 2 || rawTier === 1 || rawTier === 4
        ? (rawTier as RaceTier)
        : 1;

    return {
      ...def,
      ...parsed,
      raceTier,
      lastIsland: safeLastIsland,
      equippedFruit: savedEquipped,
      equippedGun,
      ownedGuns,
      equippedMelee,
      ownedMelees,
      equippedSword,
      ownedSwords,
      swordStatBonusGranted: true,
      statPoints: typeof parsed.statPoints === 'number' ? parsed.statPoints : def.statPoints,
      unlockProgress,
      stats: {
        ...def.stats,
        ...(parsed.stats ?? {}),
      },
      mastery: mergedMastery,
      inventoryFruits: rawInv,
      unlockedAwakenings: Array.isArray(parsed.unlockedAwakenings)
        ? parsed.unlockedAwakenings
        : [],
      awakenedSkills: parsed.awakenedSkills ?? {},
      hasAncientGear: Boolean(parsed.hasAncientGear),
      v4Unlocked,
      sahurUnlocked,
      saitamaUnlocked,
      adminUnlocked,
      adminGodMode: adminUnlocked && Boolean(parsed.adminGodMode),
      adminNoCooldown: adminUnlocked && Boolean(parsed.adminNoCooldown),
      krakenSlayerTitle: Boolean(parsed.krakenSlayerTitle),
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function saveGameData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSaveData(): SaveData {
  saveAdminUnlockedFlag(false);
  const fresh = createDefaultSaveData();
  saveGameData(fresh);
  return fresh;
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...createDefaultSettings(), ...parsed };
  } catch {
    return createDefaultSettings();
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadDealerStock(): DealerStockState {
  try {
    const raw = localStorage.getItem(DEALER_KEY);
    if (!raw) {
      const fresh = generateDealerStock();
      saveDealerStock(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as DealerStockState;
    if (!Array.isArray(parsed.inStock) || typeof parsed.nextRefreshAt !== 'number') {
      const fresh = generateDealerStock();
      saveDealerStock(fresh);
      return fresh;
    }
    if (Date.now() >= parsed.nextRefreshAt) {
      const fresh = generateDealerStock();
      saveDealerStock(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    return generateDealerStock();
  }
}

export function saveDealerStock(stock: DealerStockState): void {
  try {
    localStorage.setItem(DEALER_KEY, JSON.stringify(stock));
  } catch {
    // Ignore
  }
}

export function loadRedeemedCodes(): string[] {
  try {
    const raw = localStorage.getItem(CODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((c) => typeof c === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRedeemedCodes(codes: string[]): void {
  try {
    localStorage.setItem(CODES_KEY, JSON.stringify(codes));
  } catch {
    // Ignore
  }
}
