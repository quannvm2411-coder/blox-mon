import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HotbarAndSkills } from './components/HotbarAndSkills';
import { HudOverlay } from './components/HudOverlay';
import { ActiveModalType, NpcModals } from './components/NpcModals';
import { StartMenuModal } from './components/StartMenuModal';
import { TerminalHackerModal } from './components/TerminalHackerModal';
import {
  DealerStockState,
  expForNextLevel,
  expForNextMastery,
  FACTIONS,
  FRUITS,
  generateDealerStock,
  getNearestIsland,
  GUNS,
  ISLANDS,
  KRAKEN_REWARD_BELI,
  KRAKEN_REWARD_FRAGMENTS,
  KRAKEN_REWARD_LEVELS,
  MAX_MASTERY_LEVEL,
  MAX_PLAYER_LEVEL,
  MAX_STAT_VALUE,
  MELEES,
  NPCS,
  QUESTS,
  RACES,
  RAID_CHIP_COST,
  RAID_REWARD_BELI,
  RAID_REWARD_EXP,
  RAID_REWARD_FRAGMENTS,
  rollGachaFruit,
  SEA1_BOSS_IDS,
  SWORDS,
  TITAN_REWARD_BELI,
  TITAN_REWARD_FRAGMENTS,
  V4_UNLOCK_BELI,
  V4_UNLOCK_FRAGMENTS,
} from './data/gameData';
import { BloxSeasEngine } from './game/engine';
import { soundFX } from './game/sound';
import {
  Faction,
  FloatingDamage,
  FruitDef,
  FruitId,
  GameHudState,
  GameSettings,
  GunId,
  HotbarSlot,
  IslandId,
  MasteryKey,
  MeleeId,
  PlayerBotType,
  PlayerStats,
  RaceId,
  RaidType,
  SaveData,
  SwordId,
  TerminalHackTarget,
} from './types/game';
import {
  clearSaveData,
  loadDealerStock,
  loadGameSettings,
  loadRedeemedCodes,
  loadSaveData,
  saveAdminUnlockedFlag,
  saveDealerStock,
  saveGameData,
  saveGameSettings,
  saveRedeemedCodes,
} from './utils/storage';

function buildInitialHud(save: SaveData): GameHudState {
  return {
    hp: 120,
    maxHp: 120,
    energy: 120,
    maxEnergy: 120,
    busoActive: false,
    kenActive: false,
    kenDodges: 3,
    maxKenDodges: 3,
    kenRechargeProgress: 0,
    dashCooldown: 0,
    dashMaxCooldown: 1.8,
    raceCooldown: 0,
    raceMaxCooldown: 20,
    raceActiveRemaining: 0,
    raceTier: save.raceTier,
    v4Unlocked: save.v4Unlocked,
    hasAncientGear: save.hasAncientGear,
    v4Fury: 0,
    v4MaxFury: 100,
    v4ActiveRemaining: 0,
    v4WaterShield: 0,
    v4WaterMaxShield: 0,
    inTempleArena: false,
    nearbyPortalPrompt: null,
    sealedWhisper: null,
    electricTrialRemainingSec: null,
    titanBoss: null,
    krakenBoss: null,
    krakenActive: false,
    gear404Active: false,
    terminalHackTarget: null,
    skillCooldowns: { Z: 0, X: 0, C: 0, V: 0, F: 0, U: 0, N: 0, P: 0 },
    skillMaxCooldowns: { Z: 1, X: 1, C: 1, V: 1, F: 1, U: 1, N: 1, P: 1 },
    isInBoat: false,
    hasBoat: false,
    isFlying: false,
    skyJumpsLeft: 7,
    maxSkyJumps: 7,
    gomuGear: 1,
    gomuFury: 0,
    gomuMaxFury: 100,
    gomuCutsceneLabel: null,
    gomuCutsceneSub: null,
    gomuCutsceneProgress: 0,
    beastFormLabel: null,
    kitsuneTails: 3,
    saitamaSeriousMode: false,
    sahurAwakened: false,
    adminGodMode: save.adminUnlocked && save.adminGodMode,
    adminNoCooldown: save.adminUnlocked && save.adminNoCooldown,
    impactFrameActive: false,
    gear6Active: false,
    cinematicBwActive: false,
    deathCutsceneBanner: null,
    activeBots: [],
    pvpEnabled: save.pvpEnabled,
    laughTaleUnlocked: save.laughTaleUnlocked,
    seaEventActive: false,
    seaEventCountdownSec: 0,
    inDeepSea: false,
    isNightTime: false,
    seaCheckRemainingSec: 0,
    krakenSpawnRemainingSec: 0,
    seaBeasts: [],
    raid: null,
    shiftLock: false,
    nearbyNpc: null,
    nearbyBoatAction: null,
    currentIslandName: 'Đảo Khởi Đầu (Lv.1-15)',
    playerX: ISLANDS.starter.spawnX,
    playerZ: ISLANDS.starter.spawnZ,
    playerYaw: 0,
    boatX: null,
    boatZ: null,
    enemiesRadar: [],
    bossStatus: null,
  };
}

function applyExpGain(
  startLevel: number,
  startExp: number,
  gainExp: number,
): { level: number; exp: number; gainedLevels: number } {
  let level = startLevel;
  let exp = startExp + gainExp;
  let gainedLevels = 0;

  while (level < MAX_PLAYER_LEVEL) {
    const needed = expForNextLevel(level);
    if (exp < needed) break;
    exp -= needed;
    level += 1;
    gainedLevels += 1;
  }

  if (level >= MAX_PLAYER_LEVEL) {
    level = MAX_PLAYER_LEVEL;
    exp = Math.min(exp, expForNextLevel(MAX_PLAYER_LEVEL));
  }

  return { level, exp, gainedLevels };
}

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BloxSeasEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [dealerStock, setDealerStock] = useState<DealerStockState>(() => loadDealerStock());
  const [redeemedCodes, setRedeemedCodes] = useState<string[]>(() => loadRedeemedCodes());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [hotbarSlot, setHotbarSlot] = useState<HotbarSlot>(1);
  const [hud, setHud] = useState<GameHudState>(() => buildInitialHud(loadSaveData()));
  const [damages, setDamages] = useState<FloatingDamage[]>([]);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'warn' | 'success' } | null>(
    null,
  );
  const [muted, setMuted] = useState(false);
  const [modal, setModal] = useState<ActiveModalType>(null);
  const [terminalHackTarget, setTerminalHackTarget] = useState<TerminalHackTarget | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const saveRef = useRef(saveData);
  const hotbarRef = useRef(hotbarSlot);

  useEffect(() => {
    saveRef.current = saveData;
    saveGameData(saveData);
    engineRef.current?.syncSaveData(saveData, hotbarSlot);
  }, [saveData, hotbarSlot]);

  useEffect(() => {
    hotbarRef.current = hotbarSlot;
  }, [hotbarSlot]);

  useEffect(() => {
    saveGameSettings(settings);
    soundFX.setVolume(settings.volume);
    engineRef.current?.applySettings(settings);
  }, [settings]);

  useEffect(() => {
    soundFX.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const blocked = modal !== null || !saveData.chosenStart;
    engineRef.current?.setModalOpen(blocked, blocked);
  }, [modal, saveData.chosenStart]);

  const showToast = useCallback(
    (msg: string, tone: 'info' | 'warn' | 'success' = 'info') => {
      setToast({ msg, tone });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3800);
    },
    [],
  );

  // 1s ticker for 2x EXP timer and 5-minute Blox Fruit Dealer refresh
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setDealerStock((prev) => {
        if (now >= prev.nextRefreshAt) {
          const fresh = generateDealerStock(now);
          saveDealerStock(fresh);
          showToast('Cửa hàng Trái Ác Quỷ vừa làm mới kho hàng!', 'info');
          return fresh;
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [showToast]);

  const handleReward = useCallback(
    (opts: {
      exp: number;
      beli: number;
      masteryKey: MasteryKey;
      masteryExp: number;
      killedEnemyTypeId?: string;
      isBossKill?: boolean;
    }) => {
      let leveledUp = false;
      let questFinishedTitle: string | null = null;

      setSaveData((prev) => {
        const hasDoubleExp = Boolean(prev.doubleExpUntil && prev.doubleExpUntil > Date.now());
        const expMult = hasDoubleExp ? 2 : 1;

        const expRes = applyExpGain(prev.level, prev.exp, opts.exp * expMult);
        let nextLevel = expRes.level;
        let nextExp = expRes.exp;
        let nextStatPoints = prev.statPoints + expRes.gainedLevels * 3;
        let nextBeli = prev.beli + opts.beli;

        if (expRes.gainedLevels > 0) leveledUp = true;

        // Bounty / Honor gain on kills
        let nextBounty = prev.bounty;
        let nextHonor = prev.honor;
        if (opts.killedEnemyTypeId) {
          const repGain = opts.isBossKill ? 25000 : 2500;
          if (prev.faction === 'pirates') {
            nextBounty += repGain;
          } else {
            nextHonor += repGain;
          }
        }

        // Mastery progression
        const prevMastery = prev.mastery[opts.masteryKey] ?? {
          level: 1,
          exp: 0,
          maxExp: expForNextMastery(1),
        };
        let mLevel = prevMastery.level;
        let mExp = prevMastery.exp + opts.masteryExp;
        let mMax = prevMastery.maxExp;
        while (mLevel < MAX_MASTERY_LEVEL && mExp >= mMax) {
          mExp -= mMax;
          mLevel += 1;
          mMax = expForNextMastery(mLevel);
        }
        if (mLevel >= MAX_MASTERY_LEVEL) {
          mLevel = MAX_MASTERY_LEVEL;
          mExp = Math.min(mExp, mMax);
        }

        // Active Quest check
        let nextQuest = prev.activeQuest;
        if (nextQuest && opts.killedEnemyTypeId) {
          const qDef = QUESTS.find((q) => q.id === nextQuest?.questId);
          if (qDef && qDef.enemyTypeId === opts.killedEnemyTypeId) {
            const nextProg = nextQuest.progress + 1;
            if (nextProg >= qDef.targetCount) {
              const qExpRes = applyExpGain(nextLevel, nextExp, qDef.rewardExp * expMult);
              nextLevel = qExpRes.level;
              nextExp = qExpRes.exp;
              nextStatPoints += qExpRes.gainedLevels * 3;
              if (qExpRes.gainedLevels > 0) leveledUp = true;
              nextBeli += qDef.rewardBeli;
              nextQuest = null;
              questFinishedTitle = `${qDef.title} (+${(qDef.rewardExp * expMult).toLocaleString()} EXP, +$${qDef.rewardBeli.toLocaleString()} Beli)`;
            } else {
              nextQuest = { ...nextQuest, progress: nextProg };
            }
          }
        }

        return {
          ...prev,
          level: nextLevel,
          exp: nextExp,
          beli: nextBeli,
          bounty: nextBounty,
          honor: nextHonor,
          statPoints: nextStatPoints,
          mastery: {
            ...prev.mastery,
            [opts.masteryKey]: { level: mLevel, exp: mExp, maxExp: mMax },
          },
          activeQuest: nextQuest,
        };
      });

      if (leveledUp) {
        soundFX.playLevelUp();
        showToast('LÊN CẤP! (+3 Điểm Chỉ Số)', 'success');
      }
      if (questFinishedTitle) {
        soundFX.playLevelUp();
        showToast(`Hoàn thành nhiệm vụ: ${questFinishedTitle}`, 'success');
      }
    },
    [showToast],
  );

  const handleRaidVictory = useCallback(
    (raidType: RaidType) => {
      setSaveData((prev) => {
        const unlocked = prev.unlockedAwakenings.includes(raidType)
          ? prev.unlockedAwakenings
          : [...prev.unlockedAwakenings, raidType];
        const hasDoubleExp = Boolean(prev.doubleExpUntil && prev.doubleExpUntil > Date.now());
        const expRes = applyExpGain(prev.level, prev.exp, RAID_REWARD_EXP * (hasDoubleExp ? 2 : 1));
        return {
          ...prev,
          level: expRes.level,
          exp: expRes.exp,
          statPoints: prev.statPoints + expRes.gainedLevels * 3,
          beli: prev.beli + RAID_REWARD_BELI,
          fragments: prev.fragments + RAID_REWARD_FRAGMENTS,
          unlockedAwakenings: unlocked,
          unlockProgress: {
            ...prev.unlockProgress,
            raidsCompleted: prev.unlockProgress.raidsCompleted + 1,
          },
        };
      });
      soundFX.playLevelUp();
      showToast(
        `🏆 HOÀN THÀNH RAID 5 ĐẢO (${raidType.toUpperCase()})! +${RAID_REWARD_FRAGMENTS.toLocaleString('vi-VN')} Fragments · +${RAID_REWARD_BELI.toLocaleString('vi-VN')} Beli · +${RAID_REWARD_EXP.toLocaleString('vi-VN')} EXP!`,
        'success',
      );
    },
    [showToast],
  );

  const handleSeaEventVictory = useCallback(() => {
    setSaveData((prev) => {
      const hasDoubleExp = Boolean(prev.doubleExpUntil && prev.doubleExpUntil > Date.now());
      const expRes = applyExpGain(prev.level, prev.exp, 150000 * (hasDoubleExp ? 2 : 1));
      return {
        ...prev,
        level: expRes.level,
        exp: expRes.exp,
        statPoints: prev.statPoints + expRes.gainedLevels * 3,
        beli: prev.beli + 500000,
        fragments: prev.fragments + 2500,
        bounty: prev.faction === 'pirates' ? prev.bounty + 250000 : prev.bounty,
        honor: prev.faction === 'marines' ? prev.honor + 250000 : prev.honor,
        laughTaleUnlocked: true,
        unlockProgress: {
          ...prev.unlockProgress,
          seaBeastsKilled: prev.unlockProgress.seaBeastsKilled + 3,
          seaEventsCompleted: prev.unlockProgress.seaEventsCompleted + 1,
        },
      };
    });
    soundFX.playLevelUp();
    showToast(
      '🎉 HẠ GỤC 3 THỦY QUÁI SEA EVENT! +500,000 Beli · +2,500 Fragments · MỞ KHÓA ĐẢO LAUGH TALE!',
      'success',
    );
  }, [showToast]);

  const handleTitanBossDefeated = useCallback(() => {
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli + TITAN_REWARD_BELI,
      fragments: prev.fragments + TITAN_REWARD_FRAGMENTS,
      hasAncientGear: true,
      bounty: prev.faction === 'pirates' ? prev.bounty + 500000 : prev.bounty,
      honor: prev.faction === 'marines' ? prev.honor + 500000 : prev.honor,
      unlockProgress: {
        ...prev.unlockProgress,
        titanKills: prev.unlockProgress.titanKills + 1,
      },
    }));
    soundFX.playLevelUp();
    showToast(
      `👑 HẠ GỤC BOSS ĐẠI ĐẾ THỨC TỈNH! +${TITAN_REWARD_BELI.toLocaleString('vi-VN')} Beli · +${TITAN_REWARD_FRAGMENTS.toLocaleString('vi-VN')} Fragments · Rớt 100%: Mảnh Vỡ Thiên Cổ!`,
      'success',
    );
  }, [showToast]);

  const handleKrakenBossDefeated = useCallback(() => {
    const alreadyOwned = saveRef.current.ownedSwords.includes('kraken_trident');
    const droppedTrident = !alreadyOwned && Math.random() < 0.2;
    setSaveData((prev) => {
      const nextOwnedSwords =
        droppedTrident && !prev.ownedSwords.includes('kraken_trident')
          ? [...prev.ownedSwords, 'kraken_trident' as SwordId]
          : prev.ownedSwords;
      return {
        ...prev,
        level: Math.min(MAX_PLAYER_LEVEL, prev.level + KRAKEN_REWARD_LEVELS),
        beli: prev.beli + KRAKEN_REWARD_BELI,
        fragments: prev.fragments + KRAKEN_REWARD_FRAGMENTS,
        krakenSlayer: true,
        bounty: prev.faction === 'pirates' ? prev.bounty + 10_000_000 : prev.bounty,
        honor: prev.faction === 'marines' ? prev.honor + 10_000_000 : prev.honor,
        statPoints: prev.statPoints + KRAKEN_REWARD_LEVELS * 3,
        ownedSwords: nextOwnedSwords,
        equippedSword: prev.equippedSword ?? (droppedTrident ? 'kraken_trident' : null),
        unlockProgress: {
          ...prev.unlockProgress,
          krakenKills: prev.unlockProgress.krakenKills + 1,
          seaMonsterHearts: prev.unlockProgress.seaMonsterHearts + 1,
        },
      };
    });
    soundFX.playLevelUp();
    showToast(
      droppedTrident
        ? '🔱 RỚT TRỰC TIẾP (20%): ĐINH BA THẦN BIỂN KRAKEN + 1 Tim Quái Vật Biển! +500M Beli · +250k ƒ · +500 CẤP!'
        : '👑 HẠ GỤC KRAKEN (150M HP)! +1 Tim Quái Vật Biển · +500,000,000 Beli · +250,000 ƒ · +500 CẤP · KRAKEN SLAYER!',
      'success',
    );
  }, [showToast]);

  const handleExecuteTerminalCommand = useCallback(
    (cmd: 'hp99' | 'lock15' | 'convert' | 'delete') => {
      if (terminalHackTarget) {
        engineRef.current?.applyTerminalHackCommand(cmd, terminalHackTarget);
      }
      setTerminalHackTarget(null);
    },
    [terminalHackTarget],
  );

  const handleCloseTerminalHack = useCallback(() => {
    engineRef.current?.clearTerminalHackTarget();
    setTerminalHackTarget(null);
  }, []);

  const handleAdminSummonKraken = useCallback(() => {
    if (!saveRef.current.adminUnlocked) return;
    engineRef.current?.summonKrakenBoss(true, false);
  }, []);

  // Mount Three.js BloxSeasEngine
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new BloxSeasEngine(container, saveRef.current, settings, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        const nearest = getNearestIsland(nextHud.playerX, nextHud.playerZ);
        if (nearest && !nextHud.raid && nearest.id !== saveRef.current.lastIsland) {
          setSaveData((prev) =>
            prev.lastIsland === nearest.id ? prev : { ...prev, lastIsland: nearest.id },
          );
        }
      },
      onFloatingDamage: (dmg) => {
        setDamages((prev) => [...prev.slice(-18), dmg]);
        window.setTimeout(() => {
          setDamages((prev) => prev.filter((d) => d.id !== dmg.id));
        }, 760);
      },
      onReward: handleReward,
      onPlayerDied: () => {
        showToast('Bạn đã gục ngã! Hồi sinh tại bến cảng an toàn.', 'warn');
      },
      onInteractNpc: (npc) => {
        setModal({ kind: 'npc', npc });
      },
      onToast: showToast,
      onRaidVictory: handleRaidVictory,
      onSeaEventVictory: handleSeaEventVictory,
      onTitanBossDefeated: handleTitanBossDefeated,
      onKrakenBossDefeated: handleKrakenBossDefeated,
      onTerminalHackOpen: (target) => {
        setTerminalHackTarget(target);
      },
      onToggleBotArena: () => {
        setModal((prev) => (prev?.kind === 'botArena' ? null : { kind: 'botArena' }));
      },
      onEnemyKillMeta: ({ enemyTypeId, isBoss, wasLowHpKill, isNightKill, isRaidMob }) => {
        const cur = saveRef.current;
        const droppedYellow =
          cur.raceTier === 1 &&
          !cur.unlockProgress.yellowFlower &&
          Math.random() < (isBoss ? 1.0 : 0.25);

        setSaveData((prev) => {
          const p = prev.unlockProgress;
          const nextBosses =
            isBoss &&
            (SEA1_BOSS_IDS as readonly string[]).includes(enemyTypeId) &&
            !p.sea1BossesDefeated.includes(enemyTypeId)
              ? [...p.sea1BossesDefeated, enemyTypeId]
              : p.sea1BossesDefeated;
          return {
            ...prev,
            unlockProgress: {
              ...p,
              raidMobsKilled: p.raidMobsKilled + (isRaidMob ? 1 : 0),
              dragonScales: p.dragonScales + (enemyTypeId === 'fire_dragon_king' ? 1 : 0),
              fireDragonKingKills:
                p.fireDragonKingKills + (enemyTypeId === 'fire_dragon_king' ? 1 : 0),
              thunderGodKills:
                p.thunderGodKills +
                (enemyTypeId === 'mech_thunder_god' || enemyTypeId === 'enel_thunder' ? 1 : 0),
              bossesKilled: p.bossesKilled + (isBoss ? 1 : 0),
              yetiLowHpDefeated:
                p.yetiLowHpDefeated || (enemyTypeId === 'yeti' && wasLowHpKill),
              viceAdmiralLowHpDefeated:
                p.viceAdmiralLowHpDefeated || (enemyTypeId === 'vice_admiral' && wasLowHpKill),
              nightMobsKilled: p.nightMobsKilled + (isNightKill ? 1 : 0),
              sea1BossesDefeated: nextBosses,
              yellowFlower: p.yellowFlower || droppedYellow,
            },
          };
        });

        if (droppedYellow) {
          soundFX.playLevelUp();
          showToast('🌼 Nhặt được HOA VÀNG (Yellow Flower) cho nhiệm vụ Tộc V2!', 'success');
        }
      },
      onBotDefeated: (botType: PlayerBotType) => {
        if (botType === 'dragon') {
          setSaveData((prev) => ({
            ...prev,
            unlockProgress: {
              ...prev.unlockProgress,
              dragonBotsDefeated: prev.unlockProgress.dragonBotsDefeated + 1,
            },
          }));
        }
      },
      onElectricTrialCompleted: () => {
        setSaveData((prev) => ({
          ...prev,
          unlockProgress: {
            ...prev.unlockProgress,
            electricTrialCompleted: true,
          },
        }));
        soundFX.playLevelUp();
      },
      onCollectFlower: (flower) => {
        setSaveData((prev) => ({
          ...prev,
          unlockProgress: {
            ...prev.unlockProgress,
            redFlower: flower === 'red' ? true : prev.unlockProgress.redFlower,
            blueFlower: flower === 'blue' ? true : prev.unlockProgress.blueFlower,
          },
        }));
        soundFX.playLevelUp();
        showToast(
          flower === 'red'
            ? '🌹 Đã hái HOA ĐỎ (Red Flower)! Gặp Alchemist Arowe để tiến hóa Tộc V2.'
            : '💠 Đã hái HOA XANH (Blue Flower)! Gặp Alchemist Arowe để tiến hóa Tộc V2.',
          'success',
        );
      },
      onCollectChest: (beliGain) => {
        setSaveData((prev) => ({
          ...prev,
          beli: prev.beli + beliGain,
          unlockProgress: {
            ...prev.unlockProgress,
            chestsCollected: prev.unlockProgress.chestsCollected + 1,
          },
        }));
        soundFX.playLevelUp();
        showToast(`💰 Mở Rương Kho Báu: +$${beliGain.toLocaleString('vi-VN')} Beli!`, 'success');
      },
    });

    engineRef.current = engine;
    engine.syncSaveData(saveRef.current, hotbarRef.current);
    const startBlocked = !saveRef.current.chosenStart;
    engine.setModalOpen(startBlocked, startBlocked);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global keyboard shortcuts ([1] Fruit, [2] Gun, [B] Backpack, [M] Stats, [H] Bot Arena, [Esc] Settings)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!saveRef.current.chosenStart) return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (e.code === 'Escape') {
        e.preventDefault();
        setModal((prev) => (prev ? null : { kind: 'settings' }));
        return;
      }

      if (isTyping) return;

      if (e.code === 'KeyB') {
        e.preventDefault();
        setModal((prev) => (prev?.kind === 'inventory' ? null : { kind: 'inventory' }));
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        setModal((prev) => (prev?.kind === 'stats' ? null : { kind: 'stats' }));
        return;
      }

      if (e.code === 'KeyH') {
        e.preventDefault();
        setModal((prev) => (prev?.kind === 'botArena' ? null : { kind: 'botArena' }));
        return;
      }

      if (modal !== null) return;

      if (e.code === 'Digit1') {
        setHotbarSlot(1);
      } else if (e.code === 'Digit2') {
        setHotbarSlot(2);
      } else if (e.code === 'Digit3') {
        setHotbarSlot(3);
      } else if (e.code === 'Digit4') {
        setHotbarSlot(4);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal]);

  // Modal & HUD action callbacks
  const handleFinishStartMenu = (faction: Faction, race: RaceId) => {
    setSaveData((prev) => ({
      ...prev,
      chosenStart: true,
      faction,
      race,
    }));
    soundFX.playLevelUp();
    showToast(
      `Chào mừng đến Đảo Khởi Đầu! Phe ${FACTIONS[faction].name} · ${RACES[race].vietnameseName} (Tộc V1)`,
      'success',
    );
  };

  const handleSelectFaction = (faction: Faction) => {
    setSaveData((prev) => ({ ...prev, faction }));
    showToast(`Đã đổi sang phe ${FACTIONS[faction].name}!`, 'success');
  };

  const handleSelectRace = (race: RaceId) => {
    setSaveData((prev) => ({ ...prev, race }));
    soundFX.playLevelUp();
    showToast(
      `Đã đổi sang ${RACES[race].vietnameseName} (Tộc V${saveRef.current.raceTier})!`,
      'success',
    );
  };

  const handleSelectFruit = (fruitId: FruitId) => {
    const fr = FRUITS[fruitId];
    setSaveData((prev) => ({
      ...prev,
      equippedFruit: fruitId,
    }));
    setHotbarSlot(1);
    soundFX.playLevelUp();
    showToast(`Đã trang bị ${fr.vietnameseName} ở Ô [1]!`, 'success');
  };

  const handleTogglePvp = () => {
    setSaveData((prev) => {
      const next = !prev.pvpEnabled;
      showToast(next ? 'Đã BẬT chế độ PvP!' : 'Đã TẮT chế độ PvP (An toàn).', 'info');
      return { ...prev, pvpEnabled: next };
    });
  };

  const handleAcceptQuest = (questId: string) => {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q) return;
    setSaveData((prev) => ({
      ...prev,
      activeQuest: { questId: q.id, progress: 0, targetCount: q.targetCount },
    }));
    showToast(`Đã nhận nhiệm vụ: ${q.title} (${q.targetCount} ${q.enemyName})`, 'info');
  };

  const handleSpawnBoat = () => {
    engineRef.current?.spawnBoat();
    showToast('Thuyền Buồm đã hạ thủy tại bến cảng! Bấm E gần thuyền để lái.', 'success');
  };

  const handleBuyOrEquipGun = (gunId: GunId) => {
    const gun = GUNS[gunId];
    setSaveData((prev) => {
      const owned = prev.ownedGuns.includes(gunId);
      if (owned) {
        return { ...prev, equippedGun: gunId };
      }
      if (prev.beli < gun.price) return prev;
      return {
        ...prev,
        beli: prev.beli - gun.price,
        ownedGuns: [...prev.ownedGuns, gunId],
        equippedGun: gunId,
      };
    });
    setHotbarSlot(2);
    showToast(`Đã trang bị súng ${gun.name} (Ô 2)!`, 'success');
  };

  const handleGachaRoll = (cost: number): FruitDef | null => {
    if (saveData.beli < cost) {
      showToast('Không đủ Beli để quay Trái Ác Quỷ!', 'warn');
      return null;
    }
    const rolled = rollGachaFruit();
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - cost,
    }));
    soundFX.playLevelUp();
    return rolled;
  };

  const handleStoreFruit = (fruitId: FruitId) => {
    const fr = FRUITS[fruitId];
    setSaveData((prev) => ({
      ...prev,
      inventoryFruits: [...prev.inventoryFruits, fruitId],
    }));
    showToast(`Đã cất ${fr.vietnameseName} vào Balo (B)!`, 'info');
  };

  const handleEatFruitFromGacha = (fruitId: FruitId) => {
    const fr = FRUITS[fruitId];
    setSaveData((prev) => ({
      ...prev,
      equippedFruit: fruitId,
    }));
    setHotbarSlot(1);
    soundFX.playLevelUp();
    showToast(`Bạn đã ăn ${fr.vietnameseName}! Dùng kỹ năng ở Ô 1!`, 'success');
  };

  const handleEatFruitFromInventory = (index: number) => {
    const fruitId = saveData.inventoryFruits[index];
    if (!fruitId) return;
    const fr = FRUITS[fruitId];
    setSaveData((prev) => {
      const nextInv = [...prev.inventoryFruits];
      nextInv.splice(index, 1);
      return {
        ...prev,
        equippedFruit: fruitId,
        inventoryFruits: nextInv,
      };
    });
    setHotbarSlot(1);
    soundFX.playLevelUp();
    showToast(`Đã ăn ${fr.vietnameseName} từ Balo!`, 'success');
  };

  const handleBuyFruitFromDealer = (fruitId: FruitId, mode: 'eat' | 'store') => {
    const fr = FRUITS[fruitId];
    if (saveData.beli < fr.price) {
      showToast('Không đủ Beli!', 'warn');
      return;
    }
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - fr.price,
      equippedFruit: mode === 'eat' ? fruitId : prev.equippedFruit,
      inventoryFruits: mode === 'store' ? [...prev.inventoryFruits, fruitId] : prev.inventoryFruits,
    }));
    if (mode === 'eat') {
      setHotbarSlot(1);
      soundFX.playLevelUp();
      showToast(`Đã mua & ăn ${fr.vietnameseName}!`, 'success');
    } else {
      showToast(`Đã mua & cất ${fr.vietnameseName} vào Balo (B)!`, 'success');
    }
  };

  const handleRedeemCode = (rawCode: string): { ok: boolean; message: string } => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      return { ok: false, message: 'Vui lòng nhập mã quà tặng!' };
    }
    if (redeemedCodes.includes(code)) {
      return { ok: false, message: `Mã ${code} đã được sử dụng trước đó rồi!` };
    }

    const markRedeemed = () => {
      const next = [...redeemedCodes, code];
      setRedeemedCodes(next);
      saveRedeemedCodes(next);
    };

    if (code === 'BLOXSEAS2026') {
      markRedeemed();
      setSaveData((prev) => ({
        ...prev,
        beli: prev.beli + 50000,
        doubleExpUntil: Date.now() + 10 * 60 * 1000,
      }));
      soundFX.playLevelUp();
      return { ok: true, message: 'Nhận thành công +50,000 Beli & 2x EXP trong 10 phút!' };
    }

    if (code === 'HAKIWARRIOR') {
      markRedeemed();
      setSaveData((prev) => {
        const nextLevel = Math.min(MAX_PLAYER_LEVEL, prev.level + 15);
        const gained = Math.max(0, nextLevel - prev.level);
        return {
          ...prev,
          level: nextLevel,
          beli: prev.beli + 10000,
          statPoints: prev.statPoints + gained * 3,
        };
      });
      soundFX.playLevelUp();
      return { ok: true, message: 'Tăng ngay +15 Level (+45 Điểm Chỉ Số) & +10,000 Beli!' };
    }

    if (code === 'RESETSTATS') {
      markRedeemed();
      setSaveData((prev) => {
        const refund =
          (prev.stats.melee - 1) +
          (prev.stats.defense - 1) +
          (prev.stats.gun - 1) +
          (prev.stats.sword - 1) +
          (prev.stats.fruit - 1);
        return {
          ...prev,
          statPoints: prev.statPoints + refund,
          stats: { melee: 1, defense: 1, gun: 1, sword: 1, fruit: 1 },
        };
      });
      return { ok: true, message: 'Đã hoàn trả toàn bộ điểm chỉ số để bạn cộng lại!' };
    }

    return { ok: false, message: 'Mã quà tặng không hợp lệ hoặc đã hết hạn!' };
  };

  const handleAddStat = (stat: keyof PlayerStats, amount: number) => {
    setSaveData((prev) => {
      const room = Math.max(0, MAX_STAT_VALUE - prev.stats[stat]);
      const spend = Math.min(amount, prev.statPoints, room);
      if (spend <= 0) return prev;
      return {
        ...prev,
        statPoints: prev.statPoints - spend,
        stats: {
          ...prev.stats,
          [stat]: prev.stats[stat] + spend,
        },
      };
    });
  };

  const handleResetStats = () => {
    setSaveData((prev) => {
      const refund =
        (prev.stats.melee - 1) +
        (prev.stats.defense - 1) +
        (prev.stats.gun - 1) +
        (prev.stats.sword - 1) +
        (prev.stats.fruit - 1);
      if (refund <= 0) return prev;
      return {
        ...prev,
        statPoints: prev.statPoints + refund,
        stats: { melee: 1, defense: 1, gun: 1, sword: 1, fruit: 1 },
      };
    });
    showToast('Đã hoàn trả toàn bộ điểm chỉ số!', 'info');
  };

  const handleResetAllData = () => {
    const fresh = clearSaveData();
    setSaveData(fresh);
    setHotbarSlot(1);
    engineRef.current?.resetCharacterToSpawn();
    showToast('Đã xóa dữ liệu và khởi tạo lại nhân vật Sea 4!', 'warn');
  };

  const handleTeleportIsland = (islandId: IslandId) => {
    if (islandId === 'laugh_tale' && !saveData.laughTaleUnlocked) {
      engineRef.current?.teleportToIsland(islandId);
      return;
    }
    engineRef.current?.teleportToIsland(islandId);
    showToast(`Đã dịch chuyển tới ${ISLANDS[islandId].name}!`, 'info');
  };

  const handleStartRaid = (raidType: RaidType) => {
    if (saveData.beli < RAID_CHIP_COST) {
      showToast(`Cần ${RAID_CHIP_COST.toLocaleString()} Beli để mua Chip Raid!`, 'warn');
      return;
    }
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - RAID_CHIP_COST,
    }));
    engineRef.current?.startRaid(raidType);
  };

  const handleOpenAwakener = () => {
    const awakenerNpc = NPCS.find((n) => n.type === 'awakener');
    if (awakenerNpc) {
      setModal({ kind: 'npc', npc: awakenerNpc });
    }
  };

  const handleTeleportTemple = () => {
    if (hud.inTempleArena) {
      engineRef.current?.returnFromTemple();
    } else {
      engineRef.current?.teleportToTemple();
    }
  };

  const handleUpgradeRaceV2 = () => {
    const s = saveRef.current;
    const p = s.unlockProgress;
    if (s.raceTier >= 2) {
      showToast('Bạn đã đạt Tộc V2 trở lên!', 'info');
      return;
    }
    if (s.level < 850) {
      showToast('Cần tối thiểu Level 850 để tiến hóa Tộc V2!', 'warn');
      return;
    }
    if (!p.redFlower || !p.blueFlower || !p.yellowFlower) {
      showToast('Cần thu thập đủ 3 Hoa Cổ (Hoa Đỏ, Hoa Xanh, Hoa Vàng)!', 'warn');
      return;
    }
    if (s.beli < 500_000) {
      showToast('Thiếu Beli! Cần 500,000 Beli.', 'warn');
      return;
    }
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - 500_000,
      raceTier: 2,
    }));
    soundFX.playLevelUp();
    showToast('🧪 TIẾN HÓA TỘC V2 THÀNH CÔNG! Mở khóa Nội Tại & Ngoại Hình Tộc!', 'success');
  };

  const handleUpgradeRaceV3 = () => {
    const s = saveRef.current;
    const p = s.unlockProgress;
    if (s.raceTier >= 3) {
      showToast('Bạn đã đạt Tộc V3 trở lên!', 'info');
      return;
    }
    if (s.raceTier < 2) {
      showToast('Cần tiến hóa lên Tộc V2 trước!', 'warn');
      return;
    }
    if (s.level < 1500) {
      showToast('Cần tối thiểu Level 1,500 để tiến hóa Tộc V3!', 'warn');
      return;
    }
    const taskMet =
      s.race === 'shark'
        ? p.seaBeastsKilled >= 1
        : s.race === 'angel'
          ? p.thunderGodKills >= 1 || p.sea1BossesDefeated.includes('enel_thunder')
          : s.race === 'mink'
            ? p.chestsCollected >= 30
            : s.race === 'ghoul'
              ? p.bossesKilled >= 5
              : p.raidsCompleted >= 1;
    if (!taskMet) {
      showToast('Chưa hoàn thành thử thách đặc biệt của Chủng Tộc!', 'warn');
      return;
    }
    if (s.beli < 2_000_000) {
      showToast('Thiếu Beli! Cần 2,000,000 Beli.', 'warn');
      return;
    }
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - 2_000_000,
      raceTier: 3,
    }));
    soundFX.playLevelUp();
    showToast('⚡ TIẾN HÓA TỘC V3 THÀNH CÔNG! Bấm phím [T] để kích hoạt tuyệt kỹ Tộc!', 'success');
  };

  const handleUnlockV4 = () => {
    if (saveData.v4Unlocked) {
      engineRef.current?.fillAndReadyV4();
      showToast('🌟 Tộc V4 đã mở khóa & nạp đầy 100% Nộ! Bấm phím [Y] để kích hoạt!', 'info');
      return;
    }
    if (saveData.raceTier < 3) {
      showToast('Cần đạt Tộc V3 trước khi thức tỉnh Tộc V4!', 'warn');
      return;
    }
    if (saveData.level < 2500) {
      showToast('Cần đạt tối thiểu Level 2,500 để thức tỉnh Tộc V4!', 'warn');
      return;
    }
    if (!saveData.hasAncientGear) {
      showToast('Cần đánh bại Boss Đại Đế Thức Tỉnh (10.5M HP) để nhận Mảnh Vỡ Thiên Cổ!', 'warn');
      return;
    }
    if (saveData.beli < V4_UNLOCK_BELI) {
      showToast(`Thiếu Beli! Cần ${V4_UNLOCK_BELI.toLocaleString('vi-VN')} Beli.`, 'warn');
      return;
    }
    if (saveData.fragments < V4_UNLOCK_FRAGMENTS) {
      showToast(
        `Thiếu Fragments! Cần ${V4_UNLOCK_FRAGMENTS.toLocaleString('vi-VN')} Fragments.`,
        'warn',
      );
      return;
    }
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - V4_UNLOCK_BELI,
      fragments: prev.fragments - V4_UNLOCK_FRAGMENTS,
      hasAncientGear: false,
      v4Unlocked: true,
      raceTier: 4,
    }));
    window.setTimeout(() => engineRef.current?.fillAndReadyV4(), 50);
    soundFX.playLevelUp();
    showToast('🌟 THỨC TỈNH TỘC V4 THÀNH CÔNG! Bấm phím [Y] để biến hình Thần Thoại!', 'success');
  };

  const handleAdminAuth = (password: string): { ok: boolean; message: string } => {
    const clean = password.trim().toUpperCase();
    if (clean !== 'ADMIN123' && clean !== 'SAHUR') {
      return {
        ok: false,
        message: 'Mã xác thực Admin không chính xác! (Nhập ADMIN123 hoặc SAHUR)',
      };
    }
    saveAdminUnlockedFlag(true);
    setSaveData((prev) => ({
      ...prev,
      adminUnlocked: true,
    }));
    soundFX.playLevelUp();
    showToast('🔓 Đã mở khóa Đặc Quyền Quản Trị Viên (ADMIN)!', 'success');
    return { ok: true, message: 'Xác thực thành công!' };
  };

  const handleAdminLock = () => {
    saveAdminUnlockedFlag(false);
    setSaveData((prev) => {
      const cleanedFruits = prev.inventoryFruits.filter(
        (id) => id !== 'sahur' && id !== 'saitama',
      );
      return {
        ...prev,
        adminUnlocked: false,
        adminGodMode: false,
        adminNoCooldown: false,
        sahurUnlocked: false,
        saitamaUnlocked: false,
        equippedFruit:
          prev.equippedFruit === 'sahur' || prev.equippedFruit === 'saitama'
            ? (cleanedFruits[0] ?? null)
            : prev.equippedFruit,
        inventoryFruits: cleanedFruits,
      };
    });
    showToast('🔒 Đã khóa lại Quyền Admin & thu hồi vũ khí lỗi game.', 'info');
  };

  const handleUnlockSahurAdmin = () => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => ({
      ...prev,
      sahurUnlocked: true,
      equippedFruit: 'sahur',
      inventoryFruits: prev.inventoryFruits.includes('sahur')
        ? prev.inventoryFruits
        : ['sahur', ...prev.inventoryFruits],
      mastery: {
        ...prev.mastery,
        sahur: {
          level: MAX_MASTERY_LEVEL,
          exp: 0,
          maxExp: expForNextMastery(MAX_MASTERY_LEVEL),
        },
      },
    }));
    setHotbarSlot(1);
    soundFX.playSahurDrum();
    showToast('🏏 ADMIN: Đã nhận & trang bị Tung Tung Sahur (9,999,999 Sát Thương)!', 'success');
  };

  const handleUnlockSaitamaAdmin = () => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => ({
      ...prev,
      saitamaUnlocked: true,
      equippedFruit: 'saitama',
      inventoryFruits: prev.inventoryFruits.includes('saitama')
        ? prev.inventoryFruits
        : ['saitama', ...prev.inventoryFruits],
      mastery: {
        ...prev.mastery,
        saitama: {
          level: MAX_MASTERY_LEVEL,
          exp: 0,
          maxExp: expForNextMastery(MAX_MASTERY_LEVEL),
        },
      },
    }));
    setHotbarSlot(1);
    soundFX.playSeriousPunch();
    showToast('🥊 ADMIN: Đã nhận & trang bị Trái Saitama (Đủ 8 Chiêu Z–P & DEATH)!', 'success');
  };

  const handleToggleAdminGodMode = () => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => {
      const next = !prev.adminGodMode;
      showToast(
        next
          ? '🛡️ GOD MODE: BẬT! Miễn nhiễm 100% sát thương & Vô hạn Energy!'
          : '🛡️ GOD MODE: Đã TẮT.',
        next ? 'success' : 'info',
      );
      return { ...prev, adminGodMode: next };
    });
  };

  const handleToggleAdminNoCooldown = () => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => {
      const next = !prev.adminNoCooldown;
      showToast(
        next
          ? '⚡ NO COOLDOWN: BẬT! Hồi chiêu 0s · Spam mọi chiêu thức tối thượng!'
          : '⚡ NO COOLDOWN: Đã TẮT.',
        next ? 'success' : 'info',
      );
      return { ...prev, adminNoCooldown: next };
    });
  };

  const handleAdminAddResources = () => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli + 100_000_000,
      fragments: prev.fragments + 100_000,
      laughTaleUnlocked: true,
    }));
    soundFX.playLevelUp();
    showToast('💰 ADMIN: +100,000,000 Beli & +100,000 Fragments (Mở Laugh Tale)!', 'success');
  };

  const handleAdminMaxLevelStats = () => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => ({
      ...prev,
      level: MAX_PLAYER_LEVEL,
      exp: 0,
      stats: {
        melee: MAX_STAT_VALUE,
        defense: MAX_STAT_VALUE,
        gun: MAX_STAT_VALUE,
        sword: MAX_STAT_VALUE,
        fruit: MAX_STAT_VALUE,
      },
    }));
    soundFX.playLevelUp();
    showToast('⚡ ADMIN: Đã nâng Max Lv.3000 & Max Toàn Bộ Stats (3,000)!', 'success');
  };

  const handleAdminUnlockV4All = (raceId?: RaceId) => {
    if (!saveData.adminUnlocked) return;
    setSaveData((prev) => ({
      ...prev,
      race: raceId ?? prev.race,
      raceTier: 4,
      v4Unlocked: true,
      hasAncientGear: true,
    }));
    window.setTimeout(() => {
      engineRef.current?.fillAndReadyV4();
      engineRef.current?.triggerRaceV4Awakening();
    }, 60);
    soundFX.playLevelUp();
    showToast(
      raceId
        ? `🌟 ADMIN: Đã mở khóa Tộc V4 cho cả 5 tộc & kích hoạt ${RACES[raceId].vietnameseName} V4!`
        : '🌟 ADMIN: Đã mở khóa & kích hoạt Tộc V4 cho cả 5 Tộc!',
      'success',
    );
  };

  const handleAdminSummonSeaEvent = () => {
    if (!saveData.adminUnlocked) return;
    engineRef.current?.summonSeaEvent();
  };

  const handleAdminSummonTitanBoss = () => {
    if (!saveData.adminUnlocked) return;
    engineRef.current?.summonTitanBoss();
  };

  const handleEquipMelee = (meleeId: MeleeId) => {
    if (!saveRef.current.ownedMelees.includes(meleeId)) return;
    setSaveData((prev) => ({ ...prev, equippedMelee: meleeId }));
    setHotbarSlot(3);
    showToast(`🥋 Đã trang bị ${MELEES[meleeId].name} vào Ô [3]!`, 'success');
  };

  const handleStartElectricTrial = () => {
    engineRef.current?.startElectricClawTrial();
  };

  const handleUnlockMelee = (meleeId: MeleeId) => {
    const s = saveRef.current;
    if (s.ownedMelees.includes(meleeId)) {
      handleEquipMelee(meleeId);
      return;
    }
    const p = s.unlockProgress;
    let beliCost = 0;
    let fragCost = 0;
    let scaleCost = 0;
    let heartCost = 0;

    if (meleeId === 'godhuman') {
      if (s.level < 2500 || p.seaBeastsKilled < 3 || p.titanKills < 1) {
        showToast('Chưa đủ điều kiện cấp độ/Boss cho Godhuman!', 'warn');
        return;
      }
      beliCost = 15_000_000;
      fragCost = 15_000;
    } else if (meleeId === 'sanguine_art') {
      if (p.seaMonsterHearts < 1 || p.raidMobsKilled < 50) {
        showToast('Cần 1 Tim Quái Vật Biển & 50 Quái Raid!', 'warn');
        return;
      }
      beliCost = 15_000_000;
      fragCost = 15_000;
      heartCost = 1;
    } else if (meleeId === 'dragon_talon') {
      if (p.dragonScales < 10 || p.dragonBotsDefeated < 2) {
        showToast('Cần 10 Vảy Rồng & hạ 2 Bot Rồng!', 'warn');
        return;
      }
      beliCost = 10_000_000;
      fragCost = 10_000;
      scaleCost = 10;
    } else if (meleeId === 'electric_claw') {
      if (!p.electricTrialCompleted || p.thunderGodKills < 5) {
        showToast('Cần hoàn thành Thử thách <45s & hạ 5 lần Boss Thần Sấm!', 'warn');
        return;
      }
      beliCost = 10_000_000;
      fragCost = 10_000;
    } else if (meleeId === 'death_step') {
      if (!p.yetiLowHpDefeated || !p.viceAdmiralLowHpDefeated) {
        showToast('Cần hạ Yeti & Phó Đô Đốc khi HP <30%!', 'warn');
        return;
      }
      beliCost = 8_000_000;
      fragCost = 8_000;
    } else {
      if (p.seaEventsCompleted < 1) {
        showToast('Cần hoàn thành 1 Sự Kiện Biển (3 Sea Beast)!', 'warn');
        return;
      }
      beliCost = 8_000_000;
      fragCost = 8_000;
    }

    if (s.beli < beliCost || s.fragments < fragCost) {
      showToast('Không đủ Beli hoặc Fragments!', 'warn');
      return;
    }

    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - beliCost,
      fragments: prev.fragments - fragCost,
      ownedMelees: prev.ownedMelees.includes(meleeId)
        ? prev.ownedMelees
        : [...prev.ownedMelees, meleeId],
      equippedMelee: meleeId,
      unlockProgress: {
        ...prev.unlockProgress,
        dragonScales: Math.max(0, prev.unlockProgress.dragonScales - scaleCost),
        seaMonsterHearts: Math.max(0, prev.unlockProgress.seaMonsterHearts - heartCost),
      },
    }));
    setHotbarSlot(3);
    soundFX.playLevelUp();
    showToast(`🥋 MỞ KHÓA THÀNH CÔNG: ${MELEES[meleeId].name} (Ô [3])!`, 'success');
  };

  const handleEquipSword = (swordId: SwordId) => {
    if (!saveRef.current.ownedSwords.includes(swordId)) return;
    setSaveData((prev) => ({ ...prev, equippedSword: swordId }));
    setHotbarSlot(4);
    showToast(`⚔️ Đã trang bị ${SWORDS[swordId].name} vào Ô [4]!`, 'success');
  };

  const handleUnlockSword = (swordId: SwordId) => {
    const s = saveRef.current;
    if (s.ownedSwords.includes(swordId)) {
      handleEquipSword(swordId);
      return;
    }
    const p = s.unlockProgress;
    let beliCost = 0;
    let fragCost = 0;
    let heartCost = 0;

    if (swordId === 'cdk') {
      if (s.level < 2800 || p.titanKills < 1 || p.dragonBotsDefeated < 3) {
        showToast('Cần Lv.2800, 1 Boss Titan & 3 Bot Rồng!', 'warn');
        return;
      }
      beliCost = 20_000_000;
      fragCost = 20_000;
    } else if (swordId === 'ttk') {
      const all10 = SEA1_BOSS_IDS.every((id) => p.sea1BossesDefeated.includes(id));
      if (s.level < 2500 || !all10) {
        showToast('Cần Lv.2500 & hạ đủ 10 Boss Sea 1!', 'warn');
        return;
      }
      beliCost = 18_000_000;
      fragCost = 15_000;
    } else if (swordId === 'hallow_scythe') {
      const pathA = s.v4Unlocked && s.race === 'ghoul';
      const pathB = p.nightMobsKilled >= 100 && p.fireDragonKingKills >= 5;
      if (!pathA && !pathB) {
        showToast('Cần Ghoul V4 hoặc hạ 100 Quái Đêm + 5 Boss Hỏa Long Vương!', 'warn');
        return;
      }
      beliCost = 15_000_000;
      fragCost = 15_000;
    } else {
      if (p.seaMonsterHearts < 2) {
        showToast('Cần 2 Tim Quái Vật Biển từ Boss Kraken!', 'warn');
        return;
      }
      beliCost = 25_000_000;
      fragCost = 0;
      heartCost = 2;
    }

    if (s.beli < beliCost || s.fragments < fragCost) {
      showToast('Không đủ Beli hoặc Fragments!', 'warn');
      return;
    }

    setSaveData((prev) => ({
      ...prev,
      beli: prev.beli - beliCost,
      fragments: prev.fragments - fragCost,
      ownedSwords: prev.ownedSwords.includes(swordId)
        ? prev.ownedSwords
        : [...prev.ownedSwords, swordId],
      equippedSword: swordId,
      unlockProgress: {
        ...prev.unlockProgress,
        seaMonsterHearts: Math.max(0, prev.unlockProgress.seaMonsterHearts - heartCost),
      },
    }));
    setHotbarSlot(4);
    soundFX.playLevelUp();
    showToast(`⚔️ SỞ HỮU KIẾM HUYỀN THOẠI: ${SWORDS[swordId].name} (Ô [4])!`, 'success');
  };

  const dealerCountdownSec = Math.max(0, Math.ceil((dealerStock.nextRefreshAt - nowMs) / 1000));
  const doubleExpRemainingSec = Math.max(
    0,
    Math.ceil(((saveData.doubleExpUntil ?? 0) - nowMs) / 1000),
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#061224] select-none">
      {/* 3D WebGL Canvas Mount (Anime 0.08s B&W Invert Impact Frame & Saitama Death Filter) */}
      <div
        ref={containerRef}
        className={`w-full h-full cursor-crosshair ${
          hud.impactFrameActive ? '' : 'transition-[filter] duration-150'
        }`}
        style={
          hud.impactFrameActive
            ? { filter: 'grayscale(100%) contrast(260%) invert(100%) brightness(1.12)' }
            : hud.cinematicBwActive
              ? { filter: 'grayscale(100%) contrast(165%) brightness(1.08)' }
              : undefined
        }
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Start Menu Modal (Faction & Race V3 Selection) */}
      {!saveData.chosenStart && (
        <StartMenuModal
          initialFaction={saveData.faction}
          initialRace={saveData.race}
          onStartGame={handleFinishStartMenu}
        />
      )}

      {/* Top HUD, Minimap, Sea Event Boss Bars, Gomu Gear 1-5 & Cutscene Banner, Raid Status */}
      <HudOverlay
        hud={hud}
        saveData={saveData}
        damages={damages}
        toast={toast}
        muted={muted}
        isModalOpen={modal !== null || !saveData.chosenStart}
        doubleExpRemainingSec={doubleExpRemainingSec}
        onToggleMute={() => setMuted((m) => !m)}
        onOpenSettings={() => setModal({ kind: 'settings' })}
        onOpenHelp={() => setModal({ kind: 'help' })}
        onOpenReset={() => setModal({ kind: 'reset' })}
        onToggleShiftLock={() => engineRef.current?.toggleShiftLock()}
        onTogglePvp={handleTogglePvp}
        onOpenFruitShop={() => setModal({ kind: 'fruitShop' })}
        onOpenRedeemCode={() => setModal({ kind: 'redeemCode' })}
        onInteract={() => engineRef.current?.handleInteract()}
        onTeleportScientist={() => engineRef.current?.teleportToScientist()}
        onTeleportTemple={handleTeleportTemple}
        onExitRaid={() => engineRef.current?.exitRaid()}
        onOpenAwakener={handleOpenAwakener}
        onOpenBotArena={() => setModal({ kind: 'botArena' })}
        onTriggerGear6={() => engineRef.current?.triggerGear6Cutscene()}
      />

      {/* Bottom Hotbar ([1] Fruit, [2] Gun, [T] Race V3, [Y] Race V4), Skill Bar, Haki J+K, Bag (B) & Stats (M) */}
      <HotbarAndSkills
        saveData={saveData}
        hud={hud}
        hotbarSlot={hotbarSlot}
        onSelectSlot={(slot) => setHotbarSlot(slot)}
        onTriggerSkill={(key) => engineRef.current?.triggerSkill(key)}
        onTriggerRaceSkill={() => engineRef.current?.triggerRaceSkill()}
        onTriggerRaceV4={() => engineRef.current?.triggerRaceV4Awakening()}
        onToggleBuso={() => engineRef.current?.toggleBusoHaki()}
        onToggleKen={() => engineRef.current?.toggleKenHaki()}
        onOpenInventory={() => setModal({ kind: 'inventory' })}
        onOpenStats={() => setModal({ kind: 'stats' })}
      />

      {/* Interactive Modals */}
      <NpcModals
        modal={modal}
        saveData={saveData}
        settings={settings}
        dealerStock={dealerStock}
        dealerCountdownSec={dealerCountdownSec}
        redeemedCodes={redeemedCodes}
        activeBots={hud.activeBots}
        onChangeSettings={setSettings}
        onResetCharacter={() => {
          engineRef.current?.resetCharacterToSpawn();
          showToast('Đã đưa nhân vật về điểm hồi sinh an toàn!', 'info');
        }}
        onClose={() => setModal(null)}
        onAcceptQuest={handleAcceptQuest}
        onSpawnBoat={handleSpawnBoat}
        onBuyOrEquipGun={handleBuyOrEquipGun}
        onSelectFruit={handleSelectFruit}
        onSelectRace={handleSelectRace}
        onSelectFaction={handleSelectFaction}
        onGachaRoll={handleGachaRoll}
        onStoreFruit={handleStoreFruit}
        onEatFruitFromGacha={handleEatFruitFromGacha}
        onEatFruitFromInventory={handleEatFruitFromInventory}
        onBuyFruitFromDealer={handleBuyFruitFromDealer}
        onRedeemCode={handleRedeemCode}
        onAddStat={handleAddStat}
        onResetStats={handleResetStats}
        onResetAllData={handleResetAllData}
        onTeleportIsland={handleTeleportIsland}
        onStartRaid={handleStartRaid}
        onUnlockV4={handleUnlockV4}
        onAdminAuth={handleAdminAuth}
        onAdminLock={handleAdminLock}
        onUnlockSahurAdmin={handleUnlockSahurAdmin}
        onUnlockSaitamaAdmin={handleUnlockSaitamaAdmin}
        onToggleAdminGodMode={handleToggleAdminGodMode}
        onToggleAdminNoCooldown={handleToggleAdminNoCooldown}
        onAdminAddResources={handleAdminAddResources}
        onAdminMaxLevelStats={handleAdminMaxLevelStats}
        onAdminUnlockV4All={handleAdminUnlockV4All}
        onAdminSummonSeaEvent={handleAdminSummonSeaEvent}
        onAdminSummonTitanBoss={handleAdminSummonTitanBoss}
        onAdminSummonKraken={handleAdminSummonKraken}
        onUpgradeRaceV2={handleUpgradeRaceV2}
        onUpgradeRaceV3={handleUpgradeRaceV3}
        onSummonBot={(type, mode) => engineRef.current?.summonPlayerBot(type, mode)}
        onRemoveBot={(id) => engineRef.current?.removePlayerBot(id)}
        onClearBots={() => engineRef.current?.clearPlayerBots()}
        onSwitchAllBotsMode={(mode) => engineRef.current?.setAllPlayerBotsMode(mode)}
        onUnlockMelee={handleUnlockMelee}
        onEquipMelee={handleEquipMelee}
        onStartElectricTrial={handleStartElectricTrial}
        onUnlockSword={handleUnlockSword}
        onEquipSword={handleEquipSword}
      />

      {/* Terminal Hacker Modal for Gear 404 Source Code Hacking */}
      {terminalHackTarget && (
        <TerminalHackerModal
          target={terminalHackTarget}
          onExecuteCommand={handleExecuteTerminalCommand}
          onClose={handleCloseTerminalHack}
        />
      )}
    </div>
  );
}

export default App;
