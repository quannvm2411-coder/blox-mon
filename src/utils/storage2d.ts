import { expForLevel2D } from '../data/sea4Data';
import { SaveData2D } from '../types/game2d';

const SAVE_KEY_2D = 'blox_seas_2d_sea4_save_v2';

export function createDefaultSave2D(): SaveData2D {
  return {
    initialized: false,
    faction: 'pirate',
    pvpEnabled: true,
    level: 1000,
    exp: 0,
    maxExp: expForLevel2D(1000),
    statPoints: 3000,
    stats: {
      melee: 1,
      defense: 1,
      gun: 1,
      fruit: 1,
    },
    beli: 1_000_000,
    fragments: 10_000,
    bounty: 2_500_000,
    honor: 2_500_000,
    equippedFruit: 'leopard',
    ownedFruits: ['leopard', 'kitsune', 'buddha', 'dough'],
    equippedGun: 'soul_guitar',
    ownedGuns: ['soul_guitar', 'kabucha', 'acidum_rifle'],
    race: 'shark',
    raceTier: 3,
    hasBoat: true,
    laughTaleUnlocked: false,
    seaBeastsDefeated: 0,
    activeQuest: null,
    redeemedCodes: [],
    glowQuality: 'high',
    muted: false,
  };
}

export function loadSave2D(): SaveData2D {
  try {
    const raw = localStorage.getItem(SAVE_KEY_2D);
    if (!raw) return createDefaultSave2D();
    const parsed = JSON.parse(raw) as Partial<SaveData2D>;
    const def = createDefaultSave2D();
    return {
      ...def,
      ...parsed,
      stats: { ...def.stats, ...(parsed.stats ?? {}) },
      ownedFruits:
        Array.isArray(parsed.ownedFruits) && parsed.ownedFruits.length > 0
          ? parsed.ownedFruits
          : def.ownedFruits,
      ownedGuns:
        Array.isArray(parsed.ownedGuns) && parsed.ownedGuns.length > 0
          ? parsed.ownedGuns
          : def.ownedGuns,
      raceTier: 3,
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
    };
  } catch {
    return createDefaultSave2D();
  }
}

export function saveGame2D(data: SaveData2D): void {
  try {
    localStorage.setItem(SAVE_KEY_2D, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export function clearSave2D(): SaveData2D {
  try {
    localStorage.removeItem(SAVE_KEY_2D);
  } catch {
    // Ignore
  }
  return createDefaultSave2D();
}
