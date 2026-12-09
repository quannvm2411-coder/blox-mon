import {
  DealerStockState,
  expForNextMastery,
  FRUITS,
  generateDealerStock,
  GUN_LIST,
  ISLANDS,
  MAX_MASTERY_LEVEL,
  MELEE_LIST,
  SWORD_LIST,
} from '../data/gameData';
import {
  FruitId,
  GameSettings,
  IslandId,
  MasteryKey,
  MasteryProgress,
  MeleeId,
  SaveData,
  SwordId,
  UnlockProgressData,
} from '../types/game';

const SAVE_KEY = 'blox_seas_3d_sea4_save_v1';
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

function buildUnlockedMastery(): Partial<Record<MasteryKey, MasteryProgress>> {
  const m: Partial<Record<MasteryKey, MasteryProgress>> = {};
  for (const f of Object.values(FRUITS)) {
    m[f.id] = {
      level: MAX_MASTERY_LEVEL,
      exp: 0,
      maxExp: expForNextMastery(MAX_MASTERY_LEVEL),
    };
  }
  for (const g of GUN_LIST) {
    m[g.id] = {
      level: MAX_MASTERY_LEVEL,
      exp: 0,
      maxExp: expForNextMastery(MAX_MASTERY_LEVEL),
    };
  }
  for (const ml of MELEE_LIST) {
    m[ml.id] = {
      level: MAX_MASTERY_LEVEL,
      exp: 0,
      maxExp: expForNextMastery(MAX_MASTERY_LEVEL),
    };
  }
  for (const sw of SWORD_LIST) {
    m[sw.id] = {
      level: MAX_MASTERY_LEVEL,
      exp: 0,
      maxExp: expForNextMastery(MAX_MASTERY_LEVEL),
    };
  }
  return m;
}

export function createDefaultSaveData(): SaveData {
  const adminPersisted = loadAdminUnlockedFlag();
  return {
    level: 1000,
    exp: 0,
    beli: 1000000,
    fragments: 10000,
    bounty: 2500000,
    honor: 2500000,
    faction: 'pirates',
    race: 'shark',
    pvpEnabled: true,
    chosenStart: false,
    laughTaleUnlocked: false,
    statPoints: 4000,
    stats: {
      melee: 250,
      defense: 250,
      gun: 250,
      sword: 250,
      fruit: 250,
    },
    equippedFruit: 'gomu',
    equippedGun: 'soul_guitar',
    ownedGuns: [...DEFAULT_LEGENDARY_GUNS],
    equippedMelee: null,
    ownedMelees: [],
    equippedSword: null,
    ownedSwords: [],
    swordStatBonusGranted: true,
    unlockProgress: createDefaultUnlockProgress(),
    inventoryFruits: ['gomu'],
    mastery: buildUnlockedMastery(),
    activeQuest: null,
    lastIsland: 'central',
    unlockedAwakenings: ['flame', 'ice', 'dough'],
    awakenedSkills: {
      gomu: ['Z', 'X', 'C', 'V', 'F'],
      flame: ['Z', 'X', 'C', 'V', 'F'],
      ice: ['Z', 'X', 'C', 'V', 'F'],
      dough: ['Z', 'X', 'C', 'V', 'F'],
    },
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
    for (const f of Object.values(FRUITS)) {
      if (!mergedMastery[f.id]) {
        mergedMastery[f.id] = def.mastery[f.id];
      }
    }

    const isFruitAllowed = (id: FruitId): boolean => {
      if (!allFruitIds.has(id)) return false;
      if (id === 'sahur') return sahurUnlocked;
      if (id === 'saitama') return saitamaUnlocked;
      return true;
    };

    const savedEquipped =
      parsed.equippedFruit && isFruitAllowed(parsed.equippedFruit)
        ? parsed.equippedFruit
        : 'gomu';

    const rawInv = Array.isArray(parsed.inventoryFruits)
      ? parsed.inventoryFruits.filter((id) => isFruitAllowed(id))
      : [];

    const mergedInv = [...rawInv];
    if (!mergedInv.includes('gomu')) {
      mergedInv.unshift('gomu');
    }
    if (sahurUnlocked && !mergedInv.includes('sahur')) {
      mergedInv.unshift('sahur');
    }
    if (saitamaUnlocked && !mergedInv.includes('saitama')) {
      mergedInv.unshift('saitama');
    }

    const validGunIds = new Set(GUN_LIST.map((g) => g.id));
    const parsedGuns = Array.isArray(parsed.ownedGuns)
      ? parsed.ownedGuns.filter((id) => validGunIds.has(id))
      : [];
    const ownedGuns =
      parsedGuns.length > 0 ? parsedGuns : [...DEFAULT_LEGENDARY_GUNS];
    const equippedGun =
      parsed.equippedGun && ownedGuns.includes(parsed.equippedGun)
        ? parsed.equippedGun
        : ownedGuns[ownedGuns.length - 1] ?? 'soul_guitar';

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

    const needsSwordBonus =
      !parsed.swordStatBonusGranted || parsed.stats?.sword === undefined;
    const baseStatPoints =
      typeof parsed.statPoints === 'number' ? parsed.statPoints : def.statPoints;
    const statPoints = needsSwordBonus ? baseStatPoints + 1000 : baseStatPoints;

    const safeLastIsland: IslandId =
      parsed.lastIsland && parsed.lastIsland in ISLANDS ? parsed.lastIsland : 'central';

    const rawUnlock = parsed.unlockProgress ?? createDefaultUnlockProgress();
    const unlockProgress: UnlockProgressData = {
      ...createDefaultUnlockProgress(),
      ...rawUnlock,
      sea1BossesDefeated: Array.isArray(rawUnlock.sea1BossesDefeated)
        ? rawUnlock.sea1BossesDefeated
        : [],
    };

    return {
      ...def,
      ...parsed,
      lastIsland: safeLastIsland,
      equippedFruit: savedEquipped,
      equippedGun,
      ownedGuns,
      equippedMelee,
      ownedMelees,
      equippedSword,
      ownedSwords,
      swordStatBonusGranted: true,
      statPoints,
      unlockProgress,
      stats: {
        ...def.stats,
        ...(parsed.stats ?? {}),
        sword: typeof parsed.stats?.sword === 'number' ? parsed.stats.sword : 250,
      },
      mastery: mergedMastery,
      inventoryFruits: mergedInv,
      unlockedAwakenings: Array.isArray(parsed.unlockedAwakenings)
        ? parsed.unlockedAwakenings
        : def.unlockedAwakenings,
      awakenedSkills: {
        ...def.awakenedSkills,
        ...(parsed.awakenedSkills ?? {}),
        gomu: ['Z', 'X', 'C', 'V', 'F'],
      },
      hasAncientGear: Boolean(parsed.hasAncientGear),
      v4Unlocked: Boolean(parsed.v4Unlocked),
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
