import React, { useState } from 'react';
import {
  Anchor,
  Check,
  Clock,
  Crosshair,
  Dices,
  Flame,
  Gift,
  Lock,
  Monitor,
  MousePointer,
  Package,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Swords,
  Unlock,
  Volume2,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  DealerStockState,
  ENEMY_TYPES,
  FACTIONS,
  FRUIT_LIST,
  FRUITS,
  GOMU_GEAR_META,
  getGachaPrice,
  GUN_LIST,
  GUNS,
  ISLAND_LIST,
  MAX_STAT_VALUE,
  MELEE_LIST,
  MELEES,
  QUESTS,
  RACE_LIST,
  RACES,
  RAID_CHIPS,
  RAID_REWARD_BELI,
  RAID_REWARD_EXP,
  RAID_REWARD_FRAGMENTS,
  RARITY_LABELS,
  SEA1_BOSS_IDS,
  SWORD_LIST,
  SWORDS,
  V4_RACE_META,
  V4_UNLOCK_BELI,
  V4_UNLOCK_FRAGMENTS,
} from '../data/gameData';
import {
  Faction,
  FruitDef,
  FruitId,
  GameSettings,
  GomuGear,
  GraphicsQuality,
  GunId,
  IslandId,
  MeleeId,
  NpcDef,
  PlayerBotHudItem,
  PlayerBotMode,
  PlayerBotType,
  PlayerStats,
  RaceId,
  RaidType,
  SaveData,
  SwordId,
} from '../types/game';

export type ActiveModalType =
  | { kind: 'npc'; npc: NpcDef }
  | { kind: 'inventory' }
  | { kind: 'stats' }
  | { kind: 'settings' }
  | { kind: 'help' }
  | { kind: 'reset' }
  | { kind: 'fruitShop' }
  | { kind: 'redeemCode' }
  | { kind: 'botArena' }
  | null;

interface NpcModalsProps {
  modal: ActiveModalType;
  saveData: SaveData;
  settings: GameSettings;
  dealerStock: DealerStockState;
  dealerCountdownSec: number;
  redeemedCodes: string[];
  activeBots: PlayerBotHudItem[];
  onChangeSettings: (next: GameSettings) => void;
  onResetCharacter: () => void;
  onClose: () => void;
  onAcceptQuest: (questId: string) => void;
  onSpawnBoat: () => void;
  onBuyOrEquipGun: (gunId: GunId) => void;
  onSelectFruit: (fruitId: FruitId) => void;
  onSelectRace: (raceId: RaceId) => void;
  onSelectFaction: (faction: Faction) => void;
  onGachaRoll: (cost: number) => FruitDef | null;
  onStoreFruit: (fruitId: FruitId) => void;
  onEatFruitFromGacha: (fruitId: FruitId) => void;
  onEatFruitFromInventory: (index: number) => void;
  onBuyFruitFromDealer: (fruitId: FruitId, mode: 'eat' | 'store') => void;
  onRedeemCode: (rawCode: string) => { ok: boolean; message: string };
  onAddStat: (stat: keyof PlayerStats, amount: number) => void;
  onResetStats: () => void;
  onResetAllData: () => void;
  onTeleportIsland: (islandId: IslandId) => void;
  onStartRaid: (raidType: RaidType) => void;
  onUnlockV4: () => void;
  onAdminAuth: (password: string) => { ok: boolean; message: string };
  onAdminLock: () => void;
  onUnlockSahurAdmin: () => void;
  onUnlockSaitamaAdmin: () => void;
  onToggleAdminGodMode: () => void;
  onToggleAdminNoCooldown: () => void;
  onAdminAddResources: () => void;
  onAdminMaxLevelStats: () => void;
  onAdminUnlockV4All: (raceId?: RaceId) => void;
  onAdminSummonSeaEvent: () => void;
  onAdminSummonTitanBoss: () => void;
  onAdminSummonKraken: () => void;
  onUpgradeRaceV2: () => void;
  onUpgradeRaceV3: () => void;
  onSummonBot: (type: PlayerBotType, mode: PlayerBotMode) => void;
  onRemoveBot: (id: string) => void;
  onClearBots: () => void;
  onSwitchAllBotsMode: (mode: PlayerBotMode) => void;
  onUnlockMelee: (meleeId: MeleeId) => void;
  onEquipMelee: (meleeId: MeleeId) => void;
  onStartElectricTrial: () => void;
  onUnlockSword: (swordId: SwordId) => void;
  onEquipSword: (swordId: SwordId) => void;
}

export const NpcModals: React.FC<NpcModalsProps> = ({
  modal,
  saveData,
  settings,
  dealerStock,
  dealerCountdownSec,
  redeemedCodes,
  activeBots,
  onChangeSettings,
  onResetCharacter,
  onClose,
  onAcceptQuest,
  onSpawnBoat,
  onBuyOrEquipGun,
  onSelectFruit,
  onSelectRace,
  onSelectFaction,
  onGachaRoll,
  onStoreFruit,
  onEatFruitFromGacha,
  onEatFruitFromInventory,
  onBuyFruitFromDealer,
  onRedeemCode,
  onAddStat,
  onResetStats,
  onResetAllData,
  onTeleportIsland,
  onStartRaid,
  onUnlockV4,
  onAdminAuth,
  onAdminLock,
  onUnlockSahurAdmin,
  onUnlockSaitamaAdmin,
  onToggleAdminGodMode,
  onToggleAdminNoCooldown,
  onAdminAddResources,
  onAdminMaxLevelStats,
  onAdminUnlockV4All,
  onAdminSummonSeaEvent,
  onAdminSummonTitanBoss,
  onAdminSummonKraken,
  onUpgradeRaceV2,
  onUpgradeRaceV3,
  onSummonBot,
  onRemoveBot,
  onClearBots,
  onSwitchAllBotsMode,
  onUnlockMelee,
  onEquipMelee,
  onStartElectricTrial,
  onUnlockSword,
  onEquipSword,
}) => {
  const [rolledFruit, setRolledFruit] = useState<FruitDef | null>(null);
  const [heldFruit, setHeldFruit] = useState<FruitId | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [settingsTab, setSettingsTab] = useState<'general' | 'admin'>('general');
  const [adminPwInput, setAdminPwInput] = useState('');
  const [adminPwError, setAdminPwError] = useState<string | null>(null);
  const [botSpawnMode, setBotSpawnMode] = useState<PlayerBotMode>('ally');

  if (!modal) return null;

  const isAdminAuthed = saveData.adminUnlocked;
  const ownedFruitIdSet = new Set<FruitId>(saveData.inventoryFruits);
  if (saveData.equippedFruit) {
    ownedFruitIdSet.add(saveData.equippedFruit);
  }
  const switchableFruits: FruitDef[] = Array.from(ownedFruitIdSet)
    .filter((id) => {
      if (id === 'sahur') return saveData.adminUnlocked && saveData.sahurUnlocked;
      if (id === 'saitama') return saveData.adminUnlocked && saveData.saitamaUnlocked;
      return Boolean(FRUITS[id]);
    })
    .map((id) => FRUITS[id]);
  const ownedGunList = GUN_LIST.filter((g) => saveData.ownedGuns.includes(g.id));

  const gachaPrice = getGachaPrice(saveData.level);

  const handleRoll = () => {
    const res = onGachaRoll(gachaPrice);
    if (res) {
      setRolledFruit(res);
    }
  };

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onRedeemCode(codeInput);
    setCodeFeedback(res);
    if (res.ok) {
      setCodeInput('');
    }
  };

  const formatCountdown = (totalSec: number) => {
    const safe = Math.max(0, totalSec);
    const mm = String(Math.floor(safe / 60)).padStart(2, '0');
    const ss = String(safe % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-2xl bg-slate-900 border-2 border-slate-700 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950 border-b border-slate-800">
          <div className="font-display text-lg font-bold text-white flex items-center gap-2">
            {modal.kind === 'npc' && modal.npc.name}
            {modal.kind === 'inventory' && 'Balo & Kho Đồ (Trái · Súng · Võ V2 · Kiếm · Tộc · Phe)'}
            {modal.kind === 'stats' && 'Bảng Chỉ Số Nhân Vật (Max 3,000)'}
            {modal.kind === 'settings' && '⚙️ Cài Đặt Hệ Thống & Đặc Quyền (Esc)'}
            {modal.kind === 'help' && 'Hướng Dẫn Điều Khiển & Hệ Thống Sea 4'}
            {modal.kind === 'reset' && 'Reset Toàn Bộ Dữ Liệu'}
            {modal.kind === 'fruitShop' && (
              <>
                <ShoppingBag className="w-5 h-5 text-rose-400" />
                <span>Blox Fruit Dealer — Cửa Hàng Trái Ác Quỷ</span>
              </>
            )}
            {modal.kind === 'redeemCode' && (
              <>
                <Gift className="w-5 h-5 text-sky-400" />
                <span>Nhập Mã Quà Tặng (Redeem Codes)</span>
              </>
            )}
            {modal.kind === 'botArena' && `🤖 PLAYER BOT ARENA [H] (${activeBots.length}/6)`}
          </div>
          <button
            type="button"
            onClick={() => {
              setRolledFruit(null);
              setCodeFeedback(null);
              setAdminPwError(null);
              onClose();
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 max-h-[76vh] overflow-y-auto space-y-4">
          {/* 1. QUEST GIVER NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'quest' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-300">
                Chọn nhiệm vụ phù hợp với cấp độ của bạn để nhận lượng lớn EXP và tiền Beli!
              </p>
              {QUESTS.filter((q) => q.islandId === modal.npc.islandId).length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-950/80 border border-amber-500/40 text-xs text-amber-200">
                  🏆 Bạn đã đặt chân lên <b>Laugh Tale</b> — hòn đảo kho báu tận cùng Sea 4! Hãy khám phá rương vàng khổng lồ và khiêu chiến các boss Sea 4!
                </div>
              ) : (
                QUESTS.filter((q) => q.islandId === modal.npc.islandId).map((q) => {
                  const isActive = saveData.activeQuest?.questId === q.id;
                  const locked = saveData.level < q.minLevel;
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{q.title}</span>
                          <span className="text-xs font-num text-amber-300">Yêu cầu Lv.{q.minLevel}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Tiêu diệt {q.targetCount} {q.enemyName}
                        </p>
                        <div className="text-xs text-emerald-400 font-semibold mt-1 font-num">
                          Thưởng: +{q.rewardExp.toLocaleString()} EXP · +{q.rewardBeli.toLocaleString()} Beli
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={locked || isActive}
                        onClick={() => {
                          onAcceptQuest(q.id);
                          onClose();
                        }}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-emerald-700/40 text-emerald-300 border border-emerald-500/40 cursor-default'
                            : locked
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-blue-600 hover:bg-blue-500 text-white'
                        }`}
                      >
                        {isActive ? 'Đang làm' : locked ? `Cần Lv.${q.minLevel}` : 'Nhận Nhiệm Vụ'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 2. BOAT DEALER NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'boat' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-sky-500/40 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-sky-500/20 flex items-center justify-center">
                    <Anchor className="w-6 h-6 text-sky-400" />
                  </div>
                  <div>
                    <div className="font-bold text-white">Thuyền Buồm Hải Tặc (Miễn Phí)</div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Hạ thủy ngay tại bến cảng. Bấm E gần thuyền để lên lái bằng WASD!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSpawnBoat();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  Gọi Thuyền
                </button>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-400 mb-2">
                  15 Hòn Đảo (Sea 1 · Sea 4 · Đảo Bí Ẩn — Dịch chuyển nhanh):
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {ISLAND_LIST.map((isl) => {
                    const isSealed = isl.id === 'laugh_tale' && !saveData.laughTaleUnlocked;
                    const isForgotten = isl.id === 'forgotten_island';
                    return (
                      <button
                        key={isl.id}
                        type="button"
                        onClick={() => {
                          onTeleportIsland(isl.id);
                          if (!isSealed) onClose();
                        }}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                          isSealed
                            ? 'bg-slate-950/50 border-rose-500/40 text-slate-400 hover:bg-slate-900'
                            : isForgotten
                              ? 'bg-purple-950/40 hover:bg-purple-950/70 border-purple-700/60 text-purple-200'
                              : 'bg-slate-950/70 hover:bg-slate-800 border-slate-800 text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-bold">
                          <span>{isForgotten ? '??? (Đảo Hoang Bí Ẩn)' : isl.name}</span>
                          {isSealed && <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                        </div>
                        <div
                          className={`text-[11px] font-num mt-0.5 ${
                            isForgotten ? 'text-purple-300/80 italic' : 'text-sky-300'
                          }`}
                        >
                          {isSealed
                            ? 'Phong ấn (Hạ 3 Thủy Quái)'
                            : isForgotten
                              ? 'Vùng sương mù bị lãng quên'
                              : isl.levelRange}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. GUN DEALER NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'gun' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Trang bị hoặc mua 4 loại Súng Huyền Thoại cho Ô [2].</span>
                <span className="font-num font-bold text-emerald-400">
                  Số dư: ${saveData.beli.toLocaleString('vi-VN')} Beli
                </span>
              </div>
              {GUN_LIST.map((gun) => {
                const owned = saveData.ownedGuns.includes(gun.id);
                const equipped = saveData.equippedGun === gun.id;
                const canAfford = saveData.beli >= gun.price;
                return (
                  <div
                    key={gun.id}
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Crosshair className="w-4 h-4" style={{ color: gun.color }} />
                        <span className="font-bold text-white">{gun.name}</span>
                        <span className="text-xs text-slate-400">· {gun.vietnameseName}</span>
                        <span className="font-num text-xs text-amber-300">
                          Mastery Lv.{saveData.mastery[gun.id]?.level ?? 1}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{gun.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => onBuyOrEquipGun(gun.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                        equipped
                          ? 'bg-emerald-700/40 text-emerald-300 border border-emerald-500/40'
                          : owned
                            ? 'bg-slate-700 hover:bg-slate-600 text-white'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {equipped
                        ? 'Đang trang bị'
                        : owned
                          ? 'Trang bị [2]'
                          : `Mua $${gun.price.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* 3B. RACE & FACTION MASTER NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'race' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/40 text-xs text-slate-300">
                Đổi Chủng Tộc gốc &amp; <b>2 Phe</b> Hải Tặc / Hải Quân. Cấp tộc hiện tại của bạn: <b className="text-amber-300">Tộc V{saveData.raceTier}</b>. Muốn tiến hóa V1 → V2 → V3 (mở khóa phím <b>[T]</b>), hãy gặp <b>Nhà Khoa Học Tộc · Alchemist Arowe</b> ngay gần đây!
              </div>

              <div>
                <div className="text-xs font-bold text-amber-300 mb-2">Chọn Phe (Faction):</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['pirates', 'marines'] as const).map((fid) => {
                    const fac = FACTIONS[fid];
                    const active = saveData.faction === fid;
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => onSelectFaction(fid)}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          active
                            ? 'bg-slate-800 border-amber-400'
                            : 'bg-slate-950/80 border-slate-800 hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="font-bold text-xs text-white flex items-center justify-between">
                          <span>{fac.name}</span>
                          {active && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <div className="text-[11px] mt-1" style={{ color: fac.borderColor }}>
                          {fac.buffText}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-cyan-300 mb-2">
                  Chọn Chủng Tộc (Bậc hiện giữ nguyên: V{saveData.raceTier}):
                </div>
                <div className="space-y-2">
                  {RACE_LIST.map((race) => {
                    const active = saveData.race === race.id;
                    return (
                      <div
                        key={race.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                          active
                            ? 'bg-slate-800/90 border-cyan-400'
                            : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 text-sm font-bold" style={{ color: race.color }}>
                            <span>{race.icon}</span>
                            <span>{race.vietnameseName}</span>
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5">
                            <b>Nội tại (V2+):</b> {race.passiveDesc}
                          </div>
                          <div className="text-[11px] text-amber-200 mt-0.5">
                            <b>[T] (V3+): {race.activeName}:</b> {race.activeDesc}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectRace(race.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-emerald-700/40 text-emerald-300 border border-emerald-500/40'
                              : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                          }`}
                        >
                          {active ? 'Đang dùng' : 'Đổi Tộc'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3C. RACE ALCHEMIST AROWE (V1 -> V2 -> V3 EVOLUTION QUESTS) */}
          {modal.kind === 'npc' && modal.npc.type === 'race_alchemist' && (() => {
            const p = saveData.unlockProgress;
            const curTier = saveData.raceTier;
            const curRace = RACES[saveData.race];

            // V1 -> V2 checks
            const v2LvOk = saveData.level >= 850;
            const v2BeliOk = saveData.beli >= 500_000;
            const v2FlowersOk = p.redFlower && p.blueFlower && p.yellowFlower;
            const canUpgradeV2 = curTier === 1 && v2LvOk && v2BeliOk && v2FlowersOk;

            // V2 -> V3 checks
            const v3LvOk = saveData.level >= 1500;
            const v3BeliOk = saveData.beli >= 2_000_000;
            let v3TaskTitle = '';
            let v3TaskSub = '';
            let v3TaskOk = false;
            if (saveData.race === 'shark') {
              v3TaskTitle = `Hạ Thủy Quái (Sea Beast): ${p.seaBeastsKilled} / 1`;
              v3TaskSub = 'Ra vùng Biển Sâu (>800m) săn 1 Thủy Quái';
              v3TaskOk = p.seaBeastsKilled >= 1;
            } else if (saveData.race === 'angel') {
              const enelDone = p.thunderGodKills >= 1 || p.sea1BossesDefeated.includes('enel_thunder');
              v3TaskTitle = `Hạ Boss Thần Sấm Enel: ${enelDone ? '1 / 1' : '0 / 1'}`;
              v3TaskSub = 'Tiêu diệt Thần Sấm tại Đảo Trên Trời (Skylands) hoặc TP Bánh Răng';
              v3TaskOk = enelDone;
            } else if (saveData.race === 'mink') {
              v3TaskTitle = `Nhặt Rương Kho Báu: ${p.chestsCollected} / 30`;
              v3TaskSub = 'Thu thập đủ 30 Rương Vàng trên các hòn đảo';
              v3TaskOk = p.chestsCollected >= 30;
            } else if (saveData.race === 'ghoul') {
              v3TaskTitle = `Hạ Boss Bất Kỳ: ${p.bossesKilled} / 5`;
              v3TaskSub = 'Tiêu diệt tổng cộng 5 con Boss đảo hoặc Raid';
              v3TaskOk = p.bossesKilled >= 5;
            } else {
              v3TaskTitle = `Hoàn Thành Raid 5 Đảo: ${p.raidsCompleted} / 1`;
              v3TaskSub = 'Mua Chip ở Raid Scientist và dọn sạch 5 Đảo Raid';
              v3TaskOk = p.raidsCompleted >= 1;
            }
            const canUpgradeV3 = curTier === 2 && v3LvOk && v3BeliOk && v3TaskOk;

            return (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/95 border border-emerald-500/50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-base font-extrabold text-emerald-300">
                      🧪 Tiến Hóa Chủng Tộc · {curRace.icon} {curRace.vietnameseName}
                    </div>
                    <span className="font-num text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-400/60 text-emerald-200">
                      Hiện Tại: TỘC V{curTier}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Hoàn thành chuỗi thử thách cổ đại để tiến hóa từ <b>V1 → V2 → V3</b> (rồi lên Đền Cổ Thần thức tỉnh <b>V4</b>)!
                  </p>
                </div>

                {/* STAGE 1: V1 -> V2 */}
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-300">
                      Giai Đoạn 1: Tiến Hóa Tộc V1 → V2 (Mở khóa Nội Tại &amp; Ngoại Hình 3D)
                    </span>
                    {curTier >= 2 && (
                      <span className="text-[11px] font-bold text-emerald-400">Đã Hoàn Thành ✓</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className={`p-2 rounded-lg border ${curTier >= 2 || v2LvOk ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>Level {saveData.level} / 850</span><span>{curTier >= 2 || v2LvOk ? '✓' : '✗'}</span></div>
                    </div>
                    <div className={`p-2 rounded-lg border ${curTier >= 2 || v2BeliOk ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between font-num"><span>500,000 Beli</span><span>{curTier >= 2 || v2BeliOk ? '✓' : '✗'}</span></div>
                    </div>
                    <div className={`p-2 rounded-lg border ${curTier >= 2 || p.redFlower ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>🌹 Hoa Đỏ (Ban Ngày)</span><span>{curTier >= 2 || p.redFlower ? '✓' : '0/1'}</span></div>
                      <div className="text-[10px] text-slate-400">Mọc ở Đảo Trung Tâm gần Tượng Chiến Binh</div>
                    </div>
                    <div className={`p-2 rounded-lg border ${curTier >= 2 || p.blueFlower ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>💠 Hoa Xanh (Ban Đêm)</span><span>{curTier >= 2 || p.blueFlower ? '✓' : '0/1'}</span></div>
                      <div className="text-[10px] text-slate-400">Mọc ở Rừng Rậm (Jungle) vào ban đêm</div>
                    </div>
                    <div className={`sm:col-span-2 p-2 rounded-lg border ${curTier >= 2 || p.yellowFlower ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>🌼 Hoa Vàng (Drop Quái)</span><span>{curTier >= 2 || p.yellowFlower ? '✓' : '0/1'}</span></div>
                      <div className="text-[10px] text-slate-400">Tỷ lệ rớt 25% khi hạ quái thường hoặc 100% khi hạ Boss (lúc ở Tộc V1)</div>
                    </div>
                  </div>
                  {curTier === 1 && (
                    <button
                      type="button"
                      disabled={!canUpgradeV2}
                      onClick={() => {
                        onUpgradeRaceV2();
                      }}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs cursor-pointer ${
                        canUpgradeV2
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-lg'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canUpgradeV2 ? '🧪 TIẾN HÓA LÊN TỘC V2 NGAY (-500,000 Beli)' : '🔒 Chưa Đủ Điều Kiện Tiến Hóa V2'}
                    </button>
                  )}
                </div>

                {/* STAGE 2: V2 -> V3 */}
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-cyan-300">
                      Giai Đoạn 2: Tiến Hóa Tộc V2 → V3 (Mở Khóa Tuyệt Kỹ [T])
                    </span>
                    {curTier >= 3 && (
                      <span className="text-[11px] font-bold text-emerald-400">Đã Hoàn Thành ✓</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className={`p-2 rounded-lg border ${curTier >= 2 ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>Đạt Tộc V2</span><span>{curTier >= 2 ? '✓' : '✗'}</span></div>
                    </div>
                    <div className={`p-2 rounded-lg border ${curTier >= 3 || v3LvOk ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>Level {saveData.level} / 1,500</span><span>{curTier >= 3 || v3LvOk ? '✓' : '✗'}</span></div>
                    </div>
                    <div className={`p-2 rounded-lg border ${curTier >= 3 || v3BeliOk ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between font-num"><span>2,000,000 Beli</span><span>{curTier >= 3 || v3BeliOk ? '✓' : '✗'}</span></div>
                    </div>
                    <div className={`p-2 rounded-lg border ${curTier >= 3 || v3TaskOk ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>
                      <div className="font-bold flex justify-between"><span>{v3TaskTitle}</span><span>{curTier >= 3 || v3TaskOk ? '✓' : '✗'}</span></div>
                      <div className="text-[10px] text-slate-400">{v3TaskSub}</div>
                    </div>
                  </div>
                  {curTier === 2 && (
                    <button
                      type="button"
                      disabled={!canUpgradeV3}
                      onClick={() => {
                        onUpgradeRaceV3();
                      }}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs cursor-pointer ${
                        canUpgradeV3
                          ? 'bg-gradient-to-r from-cyan-500 to-sky-400 hover:from-cyan-400 hover:to-sky-300 text-slate-950 shadow-lg'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canUpgradeV3 ? '⚡ TIẾN HÓA LÊN TỘC V3 & MỞ KHÓA [T] (-2,000,000 Beli)' : '🔒 Chưa Đủ Điều Kiện Tiến Hóa V3'}
                    </button>
                  )}
                </div>

                {/* STAGE 3: V4 HINT */}
                <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 text-[11px] text-amber-200">
                  🌟 <b>Giai Đoạn 3 (Tộc V4 [Y]):</b> Sau khi đạt <b>Tộc V3</b> &amp; <b>Lv.2,500</b>, hãy lên <b>Đỉnh Đền Cổ Thần</b> hạ <b>Boss Đại Đế (10.5M HP)</b> lấy Bánh Răng Cổ Đại và gặp <b>Đại Pháp Sư Cổ Đại</b>!
                </div>
              </div>
            );
          })()}

          {/* 4. BLOX FRUIT GACHA NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'gacha' && (
            <div className="space-y-4">
              {!rolledFruit ? (
                <>
                  <div className="p-4 rounded-xl bg-slate-950/90 border border-purple-500/40 text-center space-y-2">
                    <Dices className="w-10 h-10 text-purple-400 mx-auto" />
                    <div className="font-display text-lg font-bold text-white">
                      Quay Ngẫu Nhiên Trái Ác Quỷ
                    </div>
                    <p className="text-xs text-slate-300">
                      Quay ngẫu nhiên 10 Trái Ác Quỷ: <b>Kitsune, Dragon, Leopard, Dough, Gomu Gear 1–5 Nika, Buddha, Rumble, Light, Ice, Flame</b>!
                    </p>
                    <div className="pt-2 flex items-center justify-center gap-4 text-xs font-num">
                      <span className="text-emerald-400 font-bold">
                        Hiện có: ${saveData.beli.toLocaleString()} Beli
                      </span>
                      <span className="text-amber-300 font-bold">
                        Giá quay (Lv.{saveData.level}): ${gachaPrice.toLocaleString()} Beli
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={saveData.beli < gachaPrice}
                    onClick={handleRoll}
                    className={`w-full py-3 rounded-xl font-bold text-sm cursor-pointer ${
                      saveData.beli >= gachaPrice
                        ? 'bg-purple-600 hover:bg-purple-500 text-white'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {saveData.beli >= gachaPrice
                      ? `Quay Trái Ác Quỷ ($${gachaPrice.toLocaleString()} Beli)`
                      : 'Không đủ Beli'}
                  </button>
                </>
              ) : (
                <div className="p-5 rounded-xl bg-slate-950 border-2 border-purple-400 text-center space-y-3">
                  <div
                    className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border-2"
                    style={{
                      backgroundColor: `${rolledFruit.color}25`,
                      borderColor: rolledFruit.color,
                    }}
                  >
                    <Flame className="w-8 h-8" style={{ color: rolledFruit.color }} />
                  </div>
                  <div>
                    <div
                      className="text-xs font-bold"
                      style={{ color: RARITY_LABELS[rolledFruit.rarity].color }}
                    >
                      {RARITY_LABELS[rolledFruit.rarity].label}
                    </div>
                    <div className="font-display text-2xl font-bold text-white mt-0.5">
                      {rolledFruit.vietnameseName}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{rolledFruit.description}</p>
                  </div>
                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onStoreFruit(rolledFruit.id);
                        setRolledFruit(null);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Cất vào Túi (Store)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onEatFruitFromGacha(rolledFruit.id);
                        setRolledFruit(null);
                        onClose();
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Ăn Ngay (Eat)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4B. MYSTERIOUS SCIENTIST (RAID CHIP SHOP) */}
          {modal.kind === 'npc' && modal.npc.type === 'scientist' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/40 flex items-center justify-between gap-2">
                <p className="text-xs text-slate-300">
                  Mua Chip Raid bằng Beli để dịch chuyển vào khu vực riêng gồm <b>5 Hòn Đảo Raid Liên Hoàn</b> (tự biến mất ngay khi hoàn thành)! Thắng Boss Đảo 5 (<b>15,000,000 HP</b>) trong <b>13:00</b> để nhận <b>+{RAID_REWARD_FRAGMENTS.toLocaleString('vi-VN')} Fragments</b>, <b>+{RAID_REWARD_BELI.toLocaleString('vi-VN')} Beli</b> &amp; <b>+{RAID_REWARD_EXP.toLocaleString('vi-VN')} EXP</b>!
                </p>
                <span className="font-num font-bold text-xs text-emerald-400 shrink-0">
                  ${saveData.beli.toLocaleString('vi-VN')} Beli
                </span>
              </div>

              <div className="space-y-2.5">
                {RAID_CHIPS.map((chip) => {
                  const canAfford = saveData.beli >= chip.price;
                  const unlocked = saveData.unlockedAwakenings.includes(chip.type);
                  return (
                    <div
                      key={chip.type}
                      className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm" style={{ color: chip.color }}>
                            {chip.name}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-purple-300">
                            {chip.unlockFruit.toUpperCase()} Raid
                          </span>
                          {unlocked && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/40">
                              Đã mở ✓
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{chip.subtitle}</p>
                        <div className="text-xs font-num font-bold text-amber-300 mt-1">
                          Giá Chip: ${chip.price.toLocaleString()} Beli · {chip.unlockLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          onStartRaid(chip.type);
                          onClose();
                        }}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          canAfford
                            ? 'bg-gradient-to-b from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'Mua & Vào Raid' : 'Thiếu Beli'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4C. NIKA AWAKENING MASTER (GEAR 1 - GEAR 5) */}
          {modal.kind === 'npc' && modal.npc.type === 'awakener' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-400/50 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white text-sm">
                    Sư Phụ Thức Tỉnh Nika · Gomu Gomu no Mi (Gear 1 → 5)
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Bấm phím <b>[V]</b> liên tiếp để tiến hóa qua 5 cấp độ Gear hoặc đánh trúng địch để tích Nộ Nika (0–100)!
                  </p>
                </div>
                <span className="font-num font-bold text-sm text-purple-300 shrink-0">
                  ƒ {saveData.fragments.toLocaleString('vi-VN')}
                </span>
              </div>

              <div className="space-y-2">
                {([1, 2, 3, 4, 5] as GomuGear[]).map((g) => {
                  const meta = GOMU_GEAR_META[g];
                  return (
                    <div
                      key={g}
                      className="p-3 rounded-xl border bg-slate-950/85 border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="font-num font-extrabold text-xs px-2 py-0.5 rounded bg-slate-900 border"
                            style={{ color: meta.color, borderColor: `${meta.color}66` }}
                          >
                            {meta.shortName}
                          </span>
                          <span className="font-bold text-white text-sm">{meta.name}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{meta.buffLabel}</p>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-300 shrink-0">
                        Đã mở khóa ✓
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/50 text-xs text-amber-200">
                ☀️ Để dùng sức mạnh <b>Gear 1–5 Nika</b> &amp; <b>Gear 6 [G]</b>, hãy quay Gacha hoặc mua Trái <b>Gomu Gomu no Mi</b> tại Cửa Hàng Trái Ác Quỷ rồi luyện Mastery!
              </div>
            </div>
          )}

          {/* 4D. ĐẠI PHÁP SƯ CỔ ĐẠI (RACE V4 AWAKENING NPC) */}
          {modal.kind === 'npc' && modal.npc.type === 'v4_archmage' && (() => {
            const hasTier3 = saveData.raceTier >= 3;
            const hasLevel = saveData.level >= 2500;
            const hasGear = saveData.hasAncientGear;
            const hasBeli = saveData.beli >= V4_UNLOCK_BELI;
            const hasFrags = saveData.fragments >= V4_UNLOCK_FRAGMENTS;
            const canUnlock =
              saveData.v4Unlocked || (hasTier3 && hasLevel && hasGear && hasBeli && hasFrags);

            return (
              <div className="space-y-4">
                <div className="relative p-4 rounded-xl bg-slate-950/95 border border-amber-400/60">
                  <div className="min-w-0">
                    <div className="font-display text-base font-extrabold text-amber-300">
                      🏛️ Nghi Thức Thức Tỉnh Chủng Tộc V4
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      Đạt <b>Tộc V3</b> + <b>Lv.2,500</b> và đánh bại <b>Boss Đại Đế Thức Tỉnh (10,500,000 HP)</b> trên Đỉnh Đền Cổ Thần để đoạt <b>Mảnh Vỡ Thiên Cổ</b>, sau đó dâng lễ vật để mở khóa sức mạnh Tộc V4 <b>[Y]</b>!
                    </p>
                  </div>
                </div>

                {/* Requirements Checklist */}
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-300 mb-1">
                    Yêu cầu Thức Tỉnh Tộc V4 (1 lần mở khóa cho cả 5 Chủng Tộc):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div
                      className={`p-2.5 rounded-lg border ${
                        hasTier3 || saveData.v4Unlocked
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>🧬 Đạt Tộc V3 (Hiện V{saveData.raceTier})</span>
                        <span>{hasTier3 || saveData.v4Unlocked ? '✓' : '✗'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Tiến hóa tại Alchemist Arowe
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-lg border ${
                        hasLevel || saveData.v4Unlocked
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between font-num">
                        <span>Level {saveData.level} / 2,500</span>
                        <span>{hasLevel || saveData.v4Unlocked ? '✓' : '✗'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Cấp độ tối thiểu Thức Tỉnh V4
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-lg border ${
                        hasGear || saveData.v4Unlocked
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>⚙️ Mảnh Vỡ Thiên Cổ</span>
                        <span>{hasGear || saveData.v4Unlocked ? '✓' : '0/1'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Rớt 100% từ Boss Đại Đế (10.5M HP)
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-lg border ${
                        hasBeli || saveData.v4Unlocked
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between font-num">
                        <span>50,000,000 Beli</span>
                        <span>{hasBeli || saveData.v4Unlocked ? '✓' : '✗'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-num">
                        Hiện có: ${saveData.beli.toLocaleString('vi-VN')}
                      </div>
                    </div>

                    <div
                      className={`sm:col-span-2 p-2.5 rounded-lg border ${
                        hasFrags || saveData.v4Unlocked
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between font-num">
                        <span>50,000 Fragments</span>
                        <span>{hasFrags || saveData.v4Unlocked ? '✓' : '✗'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-num">
                        Hiện có: ƒ {saveData.fragments.toLocaleString('vi-VN')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Unlock / Ready V4 Action */}
                <button
                  type="button"
                  disabled={!canUnlock}
                  onClick={() => {
                    onUnlockV4();
                    onClose();
                  }}
                  className={`w-full py-3 rounded-xl font-display font-extrabold text-sm shadow-xl transition-all cursor-pointer ${
                    saveData.v4Unlocked
                      ? 'bg-gradient-to-r from-emerald-500 via-cyan-400 to-sky-400 hover:from-emerald-400 hover:to-sky-300 text-slate-950'
                      : canUnlock
                        ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 hover:from-amber-400 hover:to-yellow-200 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {saveData.v4Unlocked
                    ? '🌟 Đã Mở Khóa Tộc V4 · Nạp Đầy 100% Nộ & Sẵn Sàng [Y]!'
                    : canUnlock
                      ? '🌟 THỨC TỈNH TỘC V4 NGAY (-50M Beli, -50k ƒ, -1 Mảnh Vỡ)'
                      : '🔒 Chưa đủ điều kiện (Cần Tộc V3 · Lv.2,500 · Boss Đại Đế 10.5M HP · 50M Beli · 50k ƒ)'}
                </button>

                {/* 5 Race V4 Showcase */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-amber-300">
                    Sức mạnh Thức Tỉnh Tộc V4 [Y] của 5 Chủng Tộc (25 giây):
                  </div>
                  {RACE_LIST.map((race) => {
                    const meta = V4_RACE_META[race.id];
                    const isEquipped = saveData.race === race.id;
                    return (
                      <div
                        key={race.id}
                        className={`p-3 rounded-xl border ${
                          isEquipped
                            ? 'bg-slate-900/95 border-amber-400/80'
                            : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{race.icon}</span>
                            <span className="font-bold text-sm" style={{ color: meta.color }}>
                              {meta.title}
                            </span>
                          </div>
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 border"
                            style={{ color: meta.color, borderColor: `${meta.color}66` }}
                          >
                            {isEquipped ? 'Đang chọn ✓' : meta.badge}
                          </span>
                        </div>
                        <ul className="mt-1.5 space-y-0.5 text-[11px] text-slate-300 list-disc list-inside">
                          {meta.details.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 4E. MELEE V2 MASTER NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'melee_master' && (() => {
            const meleeId = modal.npc.meleeId ?? 'godhuman';
            const def = MELEES[meleeId];
            const owned = saveData.ownedMelees.includes(meleeId);
            const equipped = saveData.equippedMelee === meleeId;
            const p = saveData.unlockProgress;

            type ReqItem = { label: string; sub: string; met: boolean };
            const reqs: ReqItem[] = [];
            if (meleeId === 'godhuman') {
              reqs.push(
                { label: `Level ${saveData.level.toLocaleString('vi-VN')} / 2,500`, sub: 'Cấp độ yêu cầu', met: saveData.level >= 2500 },
                { label: `Sea Beast: ${p.seaBeastsKilled} / 3`, sub: 'Hạ Thủy Quái Sea Event', met: p.seaBeastsKilled >= 3 },
                { label: `Boss Titan: ${p.titanKills} / 1`, sub: 'Hạ Boss Đại Đế (10.5M HP)', met: p.titanKills >= 1 },
                { label: '15,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 15_000_000 },
                { label: '15,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 15_000 },
              );
            } else if (meleeId === 'sanguine_art') {
              reqs.push(
                { label: `Tim Quái Vật Biển: ${p.seaMonsterHearts} / 1`, sub: 'Rớt từ Boss Kraken', met: p.seaMonsterHearts >= 1 },
                { label: `Quái Raid: ${p.raidMobsKilled} / 50`, sub: 'Tiêu diệt quái trong Raid 5 Đảo', met: p.raidMobsKilled >= 50 },
                { label: '15,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 15_000_000 },
                { label: '15,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 15_000 },
              );
            } else if (meleeId === 'dragon_talon') {
              reqs.push(
                { label: `Vảy Rồng: ${p.dragonScales} / 10`, sub: 'Rớt khi hạ Boss Hỏa Long Vương', met: p.dragonScales >= 10 },
                { label: `Hạ Bot Rồng: ${p.dragonBotsDefeated} / 2`, sub: 'Triệu hồi Bot Dragon [H]', met: p.dragonBotsDefeated >= 2 },
                { label: '10,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 10_000_000 },
                { label: '10,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 10_000 },
              );
            } else if (meleeId === 'electric_claw') {
              reqs.push(
                { label: p.electricTrialCompleted ? 'Thử Thách < 45s ✓' : 'Thử Thách < 45s ✗', sub: 'Starter → Skylands (Cấm Thuyền)', met: p.electricTrialCompleted },
                { label: `Thần Sấm Cơ Khí: ${p.thunderGodKills} / 5`, sub: 'Hạ tại TP Bánh Răng', met: p.thunderGodKills >= 5 },
                { label: '10,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 10_000_000 },
                { label: '10,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 10_000 },
              );
            } else if (meleeId === 'death_step') {
              reqs.push(
                { label: `Hạ Yeti (<30% HP): ${p.yetiLowHpDefeated ? '✓' : '✗'}`, sub: 'Bạn hoặc Yeti <30% máu lúc hạ', met: p.yetiLowHpDefeated },
                { label: `Hạ Phó Đô Đốc (<30% HP): ${p.viceAdmiralLowHpDefeated ? '✓' : '✗'}`, sub: 'Bạn hoặc Phó Đô Đốc <30% máu lúc hạ', met: p.viceAdmiralLowHpDefeated },
                { label: '8,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 8_000_000 },
                { label: '8,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 8_000 },
              );
            } else {
              reqs.push(
                { label: `Sự Kiện Biển: ${p.seaEventsCompleted} / 1`, sub: 'Hạ sạch 3 Sea Beast ngoài khơi', met: p.seaEventsCompleted >= 1 },
                { label: '8,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 8_000_000 },
                { label: '8,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 8_000 },
              );
            }

            const allMet = reqs.every((r) => r.met);

            return (
              <div className="space-y-3.5">
                <div className="p-4 rounded-xl bg-slate-950/95 border" style={{ borderColor: `${def.color}88` }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-base font-extrabold" style={{ color: def.color }}>
                      🥋 {def.name}
                    </div>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300">
                      Võ Thuật V2 · Ô [3]
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{def.description}</p>
                  <div className="text-[11px] text-slate-400 mt-1.5">
                    📍 {def.npcName} — {def.locationDesc}
                  </div>
                </div>

                {/* Checklist */}
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-200">
                    Điều kiện truyền thụ (Không cần đấu PvP với Sư Phụ):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {reqs.map((r, i) => (
                      <div
                        key={i}
                        className={`p-2.5 rounded-lg border text-xs ${
                          owned || r.met
                            ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between gap-1">
                          <span>{r.label}</span>
                          <span>{owned || r.met ? '✓' : '✗'}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{r.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {meleeId === 'electric_claw' && !owned && !p.electricTrialCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      onStartElectricTrial();
                      onClose();
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-bold text-xs shadow-lg cursor-pointer"
                  >
                    ⚡ Bắt Đầu Thử Thách 45s (Dịch Chuyển Về Đảo Khởi Đầu → Lên Skylands)
                  </button>
                )}

                {/* Skill preview */}
                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-bold text-amber-300">Bộ chiêu thức (Scale theo chỉ số Melee):</div>
                  <div className="text-[11px] text-slate-300"><b>M1:</b> {def.m1Desc}</div>
                  {def.skills.map((sk) => (
                    <div key={sk.key} className="text-[11px] text-slate-300">
                      <b className="text-amber-300">[{sk.key}] {sk.name}:</b> {sk.description}
                    </div>
                  ))}
                </div>

                {owned ? (
                  <button
                    type="button"
                    onClick={() => {
                      onEquipMelee(meleeId);
                      onClose();
                    }}
                    className={`w-full py-3 rounded-xl font-display font-extrabold text-sm cursor-pointer ${
                      equipped
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950'
                    }`}
                  >
                    {equipped ? '✓ Đang Trang Bị ở Ô [3]' : `🥋 Trang Bị ${def.name} vào Ô [3]`}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!allMet}
                    onClick={() => {
                      onUnlockMelee(meleeId);
                      onClose();
                    }}
                    className={`w-full py-3 rounded-xl font-display font-extrabold text-sm transition-all cursor-pointer ${
                      allMet
                        ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 hover:from-amber-400 hover:to-yellow-200 text-slate-950 shadow-xl'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {allMet ? `🥋 HỌC VÕ ${def.name.toUpperCase()} NGAY` : '🔒 Chưa Đủ Điều Kiện Học Võ'}
                  </button>
                )}
              </div>
            );
          })()}

          {/* 4F. SWORD MASTER NPC */}
          {modal.kind === 'npc' && modal.npc.type === 'sword_master' && (() => {
            const swordId = modal.npc.swordId ?? 'cdk';
            const def = SWORDS[swordId];
            const owned = saveData.ownedSwords.includes(swordId);
            const equipped = saveData.equippedSword === swordId;
            const p = saveData.unlockProgress;

            type ReqItem = { label: string; sub: string; met: boolean };
            const reqs: ReqItem[] = [];
            if (swordId === 'cdk') {
              reqs.push(
                { label: `Level ${saveData.level.toLocaleString('vi-VN')} / 2,800`, sub: 'Cấp độ yêu cầu', met: saveData.level >= 2800 },
                { label: `Boss Titan: ${p.titanKills} / 1`, sub: 'Hạ Boss Đại Đế (Đền Cổ Thần)', met: p.titanKills >= 1 },
                { label: `Bot Rồng: ${p.dragonBotsDefeated} / 3`, sub: 'Hạ 3 Bot Dragon [H]', met: p.dragonBotsDefeated >= 3 },
                { label: '20,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 20_000_000 },
                { label: '20,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 20_000 },
              );
            } else if (swordId === 'ttk') {
              const all10 = SEA1_BOSS_IDS.every((id) => p.sea1BossesDefeated.includes(id));
              reqs.push(
                { label: `Level ${saveData.level.toLocaleString('vi-VN')} / 2,500`, sub: 'Cấp độ yêu cầu', met: saveData.level >= 2500 },
                { label: `10 Boss Sea 1: ${p.sea1BossesDefeated.length} / 10`, sub: 'Hạ đủ 10 trùm đảo Sea 1', met: all10 },
                { label: '18,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 18_000_000 },
                { label: '15,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 15_000 },
              );
            } else if (swordId === 'hallow_scythe') {
              const pathA = saveData.v4Unlocked && saveData.race === 'ghoul';
              const pathB = p.nightMobsKilled >= 100 && p.fireDragonKingKills >= 5;
              reqs.push(
                {
                  label: `Nhánh A (Ghoul V4) hoặc Nhánh B`,
                  sub: `A: ${pathA ? 'Đạt ✓' : 'Chưa'} | B: Đêm ${p.nightMobsKilled}/100 & Hỏa Long ${p.fireDragonKingKills}/5`,
                  met: pathA || pathB,
                },
                { label: '15,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 15_000_000 },
                { label: '15,000 Fragments', sub: `Có: ƒ ${saveData.fragments.toLocaleString('vi-VN')}`, met: saveData.fragments >= 15_000 },
              );
            } else {
              reqs.push(
                { label: `Tim Quái Vật Biển: ${p.seaMonsterHearts} / 2`, sub: 'Rớt từ Boss Kraken (hoặc rớt trực tiếp 20%)', met: p.seaMonsterHearts >= 2 },
                { label: '25,000,000 Beli', sub: `Có: $${saveData.beli.toLocaleString('vi-VN')}`, met: saveData.beli >= 25_000_000 },
              );
            }

            const allMet = reqs.every((r) => r.met);

            return (
              <div className="space-y-3.5">
                <div className="p-4 rounded-xl bg-slate-950/95 border" style={{ borderColor: `${def.color}88` }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-base font-extrabold" style={{ color: def.color }}>
                      ⚔️ {def.name}
                    </div>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-fuchsia-300">
                      Kiếm Huyền Thoại · Ô [4]
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{def.description}</p>
                  <div className="text-[11px] text-slate-400 mt-1.5">
                    📍 {def.npcName} — {def.locationDesc}
                  </div>
                </div>

                {/* Checklist */}
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-200">
                    Điều kiện nhận / rèn Kiếm (Scale theo chỉ số Sword):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {reqs.map((r, i) => (
                      <div
                        key={i}
                        className={`p-2.5 rounded-lg border text-xs ${
                          owned || r.met
                            ? 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between gap-1">
                          <span>{r.label}</span>
                          <span>{owned || r.met ? '✓' : '✗'}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{r.sub}</div>
                      </div>
                    ))}
                  </div>

                  {swordId === 'ttk' && (
                    <div className="pt-1.5">
                      <div className="text-[10.5px] font-bold text-emerald-300 mb-1">
                        Tiến độ 10 Boss Sea 1:
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1">
                        {SEA1_BOSS_IDS.map((bid) => {
                          const done = p.sea1BossesDefeated.includes(bid);
                          const bName = ENEMY_TYPES[bid]?.name.replace(/^Boss\s+/i, '') ?? bid;
                          return (
                            <div
                              key={bid}
                              className={`px-1.5 py-1 rounded border text-[9.5px] font-bold truncate ${
                                done
                                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                                  : 'bg-slate-900 border-slate-800 text-slate-400'
                              }`}
                              title={ENEMY_TYPES[bid]?.name ?? bid}
                            >
                              {done ? '✓ ' : '✗ '}
                              {bName}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Skill preview */}
                <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-bold text-fuchsia-300">Chiêu thức Kiếm Phái:</div>
                  <div className="text-[11px] text-slate-300"><b>M1:</b> {def.m1Desc}</div>
                  {def.skills.map((sk) => (
                    <div key={sk.key} className="text-[11px] text-slate-300">
                      <b className="text-fuchsia-300">[{sk.key}] {sk.name}:</b> {sk.description}
                    </div>
                  ))}
                </div>

                {owned ? (
                  <button
                    type="button"
                    onClick={() => {
                      onEquipSword(swordId);
                      onClose();
                    }}
                    className={`w-full py-3 rounded-xl font-display font-extrabold text-sm cursor-pointer ${
                      equipped
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gradient-to-r from-fuchsia-500 to-purple-500 hover:from-fuchsia-400 hover:to-purple-400 text-white'
                    }`}
                  >
                    {equipped ? '✓ Đang Trang Bị ở Ô [4]' : `⚔️ Trang Bị ${def.name} vào Ô [4]`}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!allMet}
                    onClick={() => {
                      onUnlockSword(swordId);
                      onClose();
                    }}
                    className={`w-full py-3 rounded-xl font-display font-extrabold text-sm transition-all cursor-pointer ${
                      allMet
                        ? 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 hover:from-fuchsia-400 hover:to-amber-300 text-slate-950 shadow-xl'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {allMet ? `⚔️ RÈN / NHẬN ${def.name.toUpperCase()} NGAY` : '🔒 Chưa Đủ Điều Kiện Nhận Kiếm'}
                  </button>
                )}
              </div>
            );
          })()}

          {/* 5. INVENTORY / BACKPACK MODAL (Key B): Free Switch Fruits, Guns, Races V3, Factions */}
          {modal.kind === 'inventory' && (
            <div className="space-y-4">
              {/* Active Summary */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-400">
                    Đang trang bị Ô [1] Trái/Đấm Tay · [2] Súng · [3] Võ V2 · [4] Kiếm · Tộc V{saveData.raceTier}
                  </div>
                  <div className="font-bold text-white text-sm mt-0.5">
                    {saveData.equippedFruit
                      ? `${FRUITS[saveData.equippedFruit].icon} ${FRUITS[saveData.equippedFruit].name}`
                      : '🥊 Đấm Tay Cơ Bản'}{' '}
                    {saveData.equippedGun ? `· 🔫 ${GUNS[saveData.equippedGun].name}` : ''}
                    {saveData.equippedMelee ? ` · 🥊 ${MELEES[saveData.equippedMelee].name.split(' (')[0]}` : ''}
                    {saveData.equippedSword ? ` · ⚔️ ${SWORDS[saveData.equippedSword].name.split(' (')[0]}` : ''}
                    {' '}· {RACES[saveData.race].icon} {RACES[saveData.race].name} V{saveData.raceTier}
                    {saveData.v4Unlocked && (
                      <span className="ml-2 text-xs font-extrabold text-amber-300">
                        · 🌟 Tộc V4 ✓
                      </span>
                    )}
                    {saveData.hasAncientGear && (
                      <span className="ml-2 text-xs font-bold text-yellow-200">
                        · ⚙️ Mảnh Vỡ Thiên Cổ
                      </span>
                    )}
                  </div>
                </div>
                {heldFruit && (
                  <span className="text-xs font-bold text-purple-300">
                    Đang cầm: {FRUITS[heldFruit].name}
                  </span>
                )}
              </div>

              {/* Owned Devil Fruits */}
              <div>
                <div className="text-xs font-bold text-rose-300 mb-2 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-400" />
                  <span>Trái Ác Quỷ Đang Sở Hữu ({switchableFruits.length}) — Trang Bị Ô [1]</span>
                </div>
                {switchableFruits.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                    Chưa sở hữu Trái Ác Quỷ nào — hiện dùng <b>🥊 Đấm Tay Cơ Bản</b> (Mastery Lv.{saveData.mastery.basic_combat?.level ?? 1}). Hãy cày Beli quay Gacha hoặc mua tại Cửa Hàng Trái Ác Quỷ!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {switchableFruits.map((fr) => {
                      const active = saveData.equippedFruit === fr.id;
                      const rarityInfo = RARITY_LABELS[fr.rarity];
                      return (
                        <button
                          key={fr.id}
                          type="button"
                          onClick={() => onSelectFruit(fr.id)}
                          className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-rose-950/60 border-rose-400'
                              : 'bg-slate-950/75 border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                            <span className="truncate" style={{ color: fr.color }}>
                              {fr.icon} {fr.vietnameseName}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border"
                                style={{ color: rarityInfo.color, borderColor: `${rarityInfo.color}55` }}
                              >
                                {rarityInfo.label}
                              </span>
                              {active && <Check className="w-4 h-4 text-emerald-400" />}
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">{fr.description}</div>
                          <div className="text-[10px] font-num text-amber-300 mt-1">
                            Mastery Lv.{saveData.mastery[fr.id]?.level ?? 1}
                            {fr.id === 'gomu'
                              ? ' · Bấm [V] để tiến hóa Gear 1 → 5'
                              : fr.id === 'saitama'
                                ? ' · 8 Kỹ Năng [Z][X][C][V][F][U][N][P]'
                                : fr.id === 'sahur'
                                  ? ' · ADMIN 9,999,999 Sát Thương'
                                  : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Owned Legendary Guns */}
              <div>
                <div className="text-xs font-bold text-emerald-300 mb-2 flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4 text-emerald-400" />
                  <span>Súng Đang Sở Hữu ({ownedGunList.length}/4) — Ô [2]</span>
                </div>
                {ownedGunList.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                    Chưa sở hữu khẩu súng nào. Gặp <b>Thợ Súng (Gun Dealer)</b> tại Đảo Trung Tâm (từ $25,000 Beli)!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {ownedGunList.map((gun) => {
                      const active = saveData.equippedGun === gun.id;
                      return (
                        <button
                          key={gun.id}
                          type="button"
                          onClick={() => onBuyOrEquipGun(gun.id)}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                            active
                              ? 'bg-emerald-950/60 border-emerald-400'
                              : 'bg-slate-950/75 border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          <div className="text-xs font-bold text-white flex items-center justify-between">
                            <span style={{ color: gun.color }}>{gun.name}</span>
                            {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {gun.vietnameseName} · Lv.{saveData.mastery[gun.id]?.level ?? 1}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Owned Melee V2 Styles (Slot [3]) */}
              <div>
                <div className="text-xs font-bold text-amber-300 mb-2 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>6 Bộ Võ Thuật V2 ({saveData.ownedMelees.length}/6) — Ô [3]</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MELEE_LIST.map((ml) => {
                    const owned = saveData.ownedMelees.includes(ml.id);
                    const active = saveData.equippedMelee === ml.id;
                    return (
                      <button
                        key={ml.id}
                        type="button"
                        disabled={!owned}
                        onClick={() => owned && onEquipMelee(ml.id)}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-amber-950/60 border-amber-400 cursor-pointer'
                            : owned
                              ? 'bg-slate-950/75 border-slate-700 hover:bg-slate-800 cursor-pointer'
                              : 'bg-slate-950/40 border-slate-800/70 opacity-75 cursor-default'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center justify-between gap-2">
                          <span style={{ color: owned ? ml.color : '#94a3b8' }}>
                            {owned ? '🥊 ' : '🔒 '}
                            {ml.name}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                          {owned
                            ? `Mastery Lv.${saveData.mastery[ml.id]?.level ?? 1} · Bấm để trang bị [3]`
                            : `📍 ${ml.npcName} — ${ml.locationDesc}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Owned Legendary Swords (Slot [4]) */}
              <div>
                <div className="text-xs font-bold text-fuchsia-300 mb-2 flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-fuchsia-400" />
                  <span>4 Thanh Kiếm Huyền Thoại ({saveData.ownedSwords.length}/4) — Ô [4]</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SWORD_LIST.map((sw) => {
                    const owned = saveData.ownedSwords.includes(sw.id);
                    const active = saveData.equippedSword === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        disabled={!owned}
                        onClick={() => owned && onEquipSword(sw.id)}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-fuchsia-950/60 border-fuchsia-400 cursor-pointer'
                            : owned
                              ? 'bg-slate-950/75 border-slate-700 hover:bg-slate-800 cursor-pointer'
                              : 'bg-slate-950/40 border-slate-800/70 opacity-75 cursor-default'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center justify-between gap-2">
                          <span style={{ color: owned ? sw.color : '#94a3b8' }}>
                            {owned ? '⚔️ ' : '🔒 '}
                            {sw.name}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                          {owned
                            ? `Mastery Lv.${saveData.mastery[sw.id]?.level ?? 1} · Bấm để trang bị [4]`
                            : `📍 ${sw.npcName} — ${sw.locationDesc}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Race & Faction */}
              <div>
                <div className="text-xs font-bold text-cyan-300 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>Chủng Tộc (Hiện Tộc V{saveData.raceTier}) &amp; Phe</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {(['pirates', 'marines'] as const).map((fid) => {
                    const fac = FACTIONS[fid];
                    const active = saveData.faction === fid;
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => onSelectFaction(fid)}
                        className={`p-2 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                          active
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>{fac.name}</span>
                          {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {RACE_LIST.map((race) => {
                    const active = saveData.race === race.id;
                    return (
                      <button
                        key={race.id}
                        type="button"
                        onClick={() => onSelectRace(race.id)}
                        title={`${race.vietnameseName}: ${race.passiveDesc} | [T] ${race.activeName}: ${race.activeDesc}`}
                        className={`p-2 rounded-xl border text-center cursor-pointer ${
                          active
                            ? 'bg-cyan-950/70 border-cyan-400 text-white'
                            : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="text-lg">{race.icon}</div>
                        <div className="text-[10px] font-bold truncate" style={{ color: race.color }}>
                          {race.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stored Extra Rolled Fruits */}
              <div>
                <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-purple-400" />
                  <span>Kho Trái Ác Quỷ dự trữ ({switchableFruits.length})</span>
                </div>
                <div className="space-y-1.5">
                  {saveData.inventoryFruits.map((fid, idx) => {
                    if (fid === 'sahur' && !(saveData.adminUnlocked && saveData.sahurUnlocked)) return null;
                    if (fid === 'saitama' && !(saveData.adminUnlocked && saveData.saitamaUnlocked)) return null;
                    const fr = FRUITS[fid];
                    if (!fr) return null;
                    const isHolding = heldFruit === fid;
                    return (
                      <div
                        key={`${fid}_${idx}`}
                        className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs" style={{ color: fr.color }}>
                              {fr.icon} {fr.vietnameseName}
                            </span>
                            <span
                              className="text-[10px] font-semibold"
                              style={{ color: RARITY_LABELS[fr.rarity].color }}
                            >
                              {RARITY_LABELS[fr.rarity].label}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setHeldFruit(isHolding ? null : fid)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                          >
                            {isHolding ? 'Cất lại' : 'Cầm tay'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setHeldFruit(null);
                              onEatFruitFromInventory(idx);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                          >
                            Ăn (Eat)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 6. STATS MODAL (Key M): +1 / +10 / +100 / +500 up to 3,000 */}
          {modal.kind === 'stats' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <div className="text-xs text-slate-400">Điểm Chỉ Số khả dụng (Tối đa {MAX_STAT_VALUE.toLocaleString('vi-VN')}/chỉ số)</div>
                  <div className="font-num text-2xl font-extrabold text-amber-400">
                    {saveData.statPoints.toLocaleString('vi-VN')} Điểm
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetStats}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Reset Chỉ Số
                </button>
              </div>

              {(
                [
                  {
                    key: 'melee',
                    label: 'Melee (Thể Lực & Energy)',
                    desc: 'Tăng Energy tối đa & tốc độ hồi phục',
                    color: 'text-amber-300',
                  },
                  {
                    key: 'defense',
                    label: 'Defense (Phòng Thủ & HP)',
                    desc: 'Tăng tối đa thanh máu HP',
                    color: 'text-emerald-300',
                  },
                  {
                    key: 'gun',
                    label: 'Gun (Súng)',
                    desc: 'Tăng sát thương bắn thường & chiêu thức Súng [2]',
                    color: 'text-sky-300',
                  },
                  {
                    key: 'sword',
                    label: 'Sword (Kiếm Huyền Thoại)',
                    desc: 'Tăng sát thương đánh thường & kỹ năng Kiếm [4]',
                    color: 'text-fuchsia-300',
                  },
                  {
                    key: 'fruit',
                    label: 'Blox Fruit (Trái Ác Quỷ)',
                    desc: 'Tăng sát thương đánh thường & kỹ năng Trái Ác Quỷ [1]',
                    color: 'text-purple-300',
                  },
                ] as const
              ).map((item) => {
                const cur = saveData.stats[item.key];
                const maxed = cur >= MAX_STAT_VALUE;
                return (
                  <div
                    key={item.key}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div>
                      <div className={`font-bold text-sm ${item.color}`}>{item.label}</div>
                      <div className="text-xs text-slate-400">{item.desc}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-num font-bold text-base text-white min-w-[3.8rem] text-right mr-1">
                        {cur}
                      </span>
                      {([1, 10, 100, 500] as const).map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={maxed || saveData.statPoints < 1}
                          onClick={() => onAddStat(item.key, amt)}
                          className={`px-2 py-1.5 rounded-lg disabled:bg-slate-800 disabled:text-slate-500 text-white font-num text-xs font-bold cursor-pointer ${
                            amt === 500
                              ? 'bg-purple-600 hover:bg-purple-500'
                              : amt === 100
                                ? 'bg-amber-600 hover:bg-amber-500'
                                : amt === 10
                                  ? 'bg-sky-600 hover:bg-sky-500'
                                  : 'bg-emerald-600 hover:bg-emerald-500'
                          }`}
                        >
                          +{amt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 7. SETTINGS MODAL (Key Esc) + INTEGRATED ADMIN PRIVILEGE TAB */}
          {modal.kind === 'settings' && (
            <div className="space-y-4">
              {/* Settings Tabs */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setSettingsTab('general')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    settingsTab === 'general'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                  <span>Cài Đặt Chung</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('admin')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    settingsTab === 'admin'
                      ? 'bg-gradient-to-r from-amber-500 to-red-600 text-white shadow'
                      : isAdminAuthed
                        ? 'bg-amber-950/50 border border-amber-500/40 text-amber-200 hover:bg-amber-900/50'
                        : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  {isAdminAuthed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>ĐẶC QUYỀN QUẢN TRỊ VIÊN (ADMIN)</span>
                </button>
              </div>

              {settingsTab === 'general' ? (
                <div className="space-y-4">
                  {/* Volume Slider */}
                  <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <Volume2 className="w-4 h-4 text-sky-400" />
                        <span>Âm lượng (Nhạc &amp; Hiệu ứng)</span>
                      </div>
                      <span className="font-num text-sm font-bold text-sky-300">
                        {Math.round(settings.volume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(settings.volume * 100)}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          volume: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>

                  {/* Graphics Quality */}
                  <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <Monitor className="w-4 h-4 text-emerald-400" />
                      <span>Chất lượng đồ họa (Tối ưu 60 FPS)</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'low', label: 'Thấp (60 FPS Max)', sub: 'Tắt bóng & Bloom' },
                          { id: 'medium', label: 'Trung bình', sub: 'Bóng 1024 + Bloom' },
                          { id: 'high', label: 'Cao', sub: 'Bóng 2048 + Bloom' },
                        ] as Array<{ id: GraphicsQuality; label: string; sub: string }>
                      ).map((opt) => {
                        const active = settings.graphicsQuality === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onChangeSettings({
                                ...settings,
                                graphicsQuality: opt.id,
                              })
                            }
                            className={`p-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                              active
                                ? 'bg-emerald-600/30 border-emerald-400 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <div className="text-xs font-bold">{opt.label}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Camera Mouse Sensitivity */}
                  <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <MousePointer className="w-4 h-4 text-amber-400" />
                        <span>Độ nhạy chuột Camera</span>
                      </div>
                      <span className="font-num text-sm font-bold text-amber-300">
                        {settings.mouseSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={250}
                      step={10}
                      value={Math.round(settings.mouseSensitivity * 100)}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          mouseSensitivity: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  {/* Actions: Reset Character & Resume */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onResetCharacter();
                        onClose();
                      }}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset Nhân Vật (Thoát kẹt)</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>Tiếp Tục Chơi (Resume)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {!isAdminAuthed ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const res = onAdminAuth(adminPwInput);
                        if (res.ok) {
                          setAdminPwError(null);
                          setAdminPwInput('');
                        } else {
                          setAdminPwError(res.message);
                        }
                      }}
                      className="p-5 rounded-xl bg-slate-950/95 border-2 border-amber-500/50 space-y-3.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
                          <Shield className="w-5 h-5 text-amber-300" />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-amber-300">
                            XÁC THỰC QUYỀN QUẢN TRỊ VIÊN (ADMIN)
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Nhập mã xác thực để mở khóa Trái Tung Tung Sahur, Trái Saitama, God Mode, Không Hồi Chiêu &amp; Triệu Hồi Khẩn Cấp.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          value={adminPwInput}
                          onChange={(e) => setAdminPwInput(e.target.value)}
                          placeholder="Nhập Mã Xác Thực Admin..."
                          autoFocus
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 outline-none text-sm font-num font-bold text-white tracking-wider"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap shadow-lg"
                        >
                          Mở Khóa Admin
                        </button>
                      </div>
                      {adminPwError && (
                        <div className="p-2.5 rounded-lg bg-rose-950/80 border border-rose-500/50 text-xs font-bold text-rose-300">
                          {adminPwError}
                        </div>
                      )}
                    </form>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-amber-950/45 border border-amber-400/60 flex items-center justify-between gap-2">
                        <div className="text-xs text-amber-100">
                          🛡️ <b>ĐẶC QUYỀN ADMIN ĐÃ KÍCH HOẠT</b> · Trạng thái đã lưu vào LocalStorage.
                        </div>
                        <button
                          type="button"
                          onClick={onAdminLock}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer shrink-0"
                        >
                          🔒 Khóa Lại
                        </button>
                      </div>

                      {/* 1. Kho Trái Lỗi Game */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                        <div className="text-xs font-bold text-amber-300">
                          1. Kho Trái Lỗi Game (Admin Weapons):
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onUnlockSahurAdmin();
                              onClose();
                            }}
                            className="p-3 rounded-xl bg-gradient-to-r from-amber-600/90 to-red-600/90 hover:from-amber-500 hover:to-red-500 border border-yellow-300/60 text-left text-white cursor-pointer shadow-lg"
                          >
                            <div className="font-display font-extrabold text-xs">
                              🏏 Trái Lỗi Game 1: Tung Tung Sahur
                            </div>
                            <div className="text-[11px] text-amber-100 mt-0.5">
                              1-Hit 9,999,999 ST · Chày gỗ khổng lồ · Sóng âm toàn đảo
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUnlockSaitamaAdmin();
                              onClose();
                            }}
                            className="p-3 rounded-xl bg-gradient-to-r from-yellow-500/90 to-rose-600/90 hover:from-yellow-400 hover:to-rose-500 border border-yellow-200/70 text-left text-white cursor-pointer shadow-lg"
                          >
                            <div className="font-display font-extrabold text-xs">
                              🥊 Trái Lỗi Game 2: Saitama
                            </div>
                            <div className="text-[11px] text-yellow-50 mt-0.5">
                              Đủ 8 chiêu [Z→P] · Lật Bàn · Serious Punch · Cutscene DEATH
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* 2. God Mode & No Cooldown Toggles */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                        <div className="text-xs font-bold text-purple-300">
                          2. Đặc Quyền Chiến Đấu (Bật / Tắt):
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={onToggleAdminGodMode}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                              saveData.adminGodMode
                                ? 'bg-emerald-950/80 border-emerald-400 text-emerald-100'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold text-xs">
                              <span className="flex items-center gap-1.5">
                                <Shield className="w-4 h-4 text-emerald-400" />
                                Bất Tử (God Mode)
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  saveData.adminGodMode
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {saveData.adminGodMode ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-400 mt-1">
                              Miễn nhiễm 100% sát thương &amp; Vô hạn Energy
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={onToggleAdminNoCooldown}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                              saveData.adminNoCooldown
                                ? 'bg-purple-950/80 border-purple-400 text-purple-100'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold text-xs">
                              <span className="flex items-center gap-1.5">
                                <Zap className="w-4 h-4 text-purple-400" />
                                Không Hồi Chiêu (0s)
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  saveData.adminNoCooldown
                                    ? 'bg-purple-400 text-slate-950'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {saveData.adminNoCooldown ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-400 mt-1">
                              Spam liên tục Bajrang Gun, Serious Punch, Sahur
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* 3. Tài Nguyên & Cấp Độ */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                        <div className="text-xs font-bold text-emerald-300">
                          3. Đặc Quyền Tài Nguyên &amp; Cấp Độ:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={onAdminAddResources}
                            className="py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            💰 +100,000,000 Beli &amp; +100,000 Fragments
                          </button>
                          <button
                            type="button"
                            onClick={onAdminMaxLevelStats}
                            className="py-2.5 px-3 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                          >
                            ⚡ Max Level 3000 &amp; Max Stats (3,000)
                          </button>
                        </div>
                      </div>

                      {/* 4. Mở Khóa Nhanh V4 (5 Tộc) & Triệu Hồi Khẩn Cấp */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                        <div className="text-xs font-bold text-cyan-300">
                          4. Mở Khóa Nhanh Tộc V4 (5 Tộc) &amp; Triệu Hồi Khẩn Cấp:
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onAdminUnlockV4All();
                            onClose();
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-cyan-400 hover:from-amber-400 hover:to-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer shadow"
                        >
                          🌟 Kích Hoạt Ngay Tộc V4 (Cả 5 Tộc · Đầy 100% Nộ &amp; Biến Hình)
                        </button>
                        <div className="grid grid-cols-5 gap-1.5">
                          {(
                            [
                              { id: 'ghoul', label: 'Quỷ V4' },
                              { id: 'angel', label: 'Thiên Thần V4' },
                              { id: 'shark', label: 'Cá V4' },
                              { id: 'mink', label: 'Thỏ V4' },
                              { id: 'cyborg', label: 'Người Máy V4' },
                            ] as const
                          ).map((item) => {
                            const rDef = RACES[item.id];
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  onAdminUnlockV4All(item.id);
                                  onClose();
                                }}
                                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-center cursor-pointer"
                              >
                                <div className="text-base">{rDef.icon}</div>
                                <div className="text-[10px] font-bold truncate" style={{ color: rDef.color }}>
                                  {item.label}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              onAdminSummonSeaEvent();
                              onClose();
                            }}
                            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold cursor-pointer"
                          >
                            <Waves className="w-4 h-4" />
                            <span>Triệu Hồi 3 Sea Beast (+50%)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onAdminSummonTitanBoss();
                              onClose();
                            }}
                            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-xs font-bold cursor-pointer"
                          >
                            <span>👑 Triệu Hồi Boss Titan (10.5M)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onAdminSummonKraken();
                              onClose();
                            }}
                            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-fuchsia-700 to-purple-700 hover:from-fuchsia-600 hover:to-purple-600 text-white text-xs font-bold cursor-pointer"
                          >
                            <span>🐙 Triệu Hồi Kraken (150M HP)</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 8. HELP MODAL */}
          {modal.kind === 'help' && (
            <div className="space-y-3 text-xs text-slate-300">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="font-bold text-white mb-1">Di chuyển &amp; Camera 3D</div>
                  <ul className="space-y-1">
                    <li><b>WASD</b>: Di chuyển theo camera / Lái thuyền</li>
                    <li><b>Space</b>: Nhảy &amp; Sky Jump 7 lần trên không (hoặc bay lên khi hóa hình)</li>
                    <li><b>Ctrl</b>: Hạ thấp khi đang bay</li>
                    <li><b>Q</b>: Lướt nhanh (Dash)</li>
                    <li><b>Shift</b>: Bật/tắt Shift-Lock (Tâm ngắm)</li>
                    <li><b>Giữ Chuột Phải + Kéo</b>: Xoay Camera 360°</li>
                  </ul>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="font-bold text-white mb-1">Chiến đấu, Tộc V1→V4 &amp; Bot Arena</div>
                  <ul className="space-y-1">
                    <li><b>Chuột Trái</b>: Đấm Tay Cơ Bản [1] / Đánh M1 / Bắn Súng</li>
                    <li><b>1 / 2 / 3 / 4</b>: Trái·Đấm Tay [1] / Súng [2] / Võ V2 [3] / Kiếm [4]</li>
                    <li><b>Z, X, C, V, F</b>: Tung kỹ năng Trái / Súng / Võ V2 / Kiếm</li>
                    <li><b>G</b>: Bí Ẩn Secret Form — Biến Hình Gear 6 Nika Tối Thượng</li>
                    <li><b>T / Y / H</b>: Tộc V3 [T], Tộc V4 [Y], Player Bot Arena [H]</li>
                    <li><b>J / K</b>: Haki Vũ Trang / Haki Quan Sát</li>
                    <li><b>Esc</b>: Cài Đặt &amp; Tab Đặc Quyền Admin</li>
                  </ul>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="font-bold text-white mb-1">Hành Trình Zero-to-Hero · Tộc V1→V4 · Biển Sâu Siêu Hiếm</div>
                <p>
                  Bắt đầu ở <b>Lv.1</b> với <b>Đấm Tay Cơ Bản</b> tại Đảo Khởi Đầu, tự cày Beli quay Gacha Trái Ác Quỷ, mua Súng &amp; thu thập <b>3 Hoa Cổ (Đỏ ngày / Xanh đêm / Vàng rớt quái)</b> ở <b>Alchemist Arowe</b> để lên Tộc V2→V3! Ra khơi <b>Biển Sâu (&gt;800m)</b> có <b>5%/phút</b> gặp <b>3 Thủy Quái (+50% HP/Sát Thương)</b> và sau <b>6–10 phút</b> đối đầu <b>Đại Boss Kraken (150M HP)</b>!
                </p>
              </div>
            </div>
          )}

          {/* 9. RESET CONFIRMATION MODAL */}
          {modal.kind === 'reset' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/50 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-200">
                  Bạn có chắc chắn muốn xóa toàn bộ dữ liệu hiện tại và khởi tạo lại từ đầu (<b>Lv.1 · $0 Beli · 0 Fragments · Tộc V1 · Đấm Tay Cơ Bản</b>) tại Đảo Khởi Đầu không?
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
                >
                  Xác nhận Reset
                </button>
              </div>
            </div>
          )}

          {/* 10. BLOX FRUIT DEALER SHOP MODAL */}
          {modal.kind === 'fruitShop' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span className="text-slate-300">Làm mới kho ngẫu nhiên sau:</span>
                  <span className="font-num font-bold text-amber-300 text-sm">
                    {formatCountdown(dealerCountdownSec)}
                  </span>
                </div>
                <div className="text-xs font-num font-bold text-emerald-400">
                  Số dư: ${saveData.beli.toLocaleString('vi-VN')} Beli
                </div>
              </div>

              <div className="space-y-2.5">
                {FRUIT_LIST.map((fruit) => {
                  const inStock = dealerStock.inStock.includes(fruit.id);
                  const canAfford = saveData.beli >= fruit.price;
                  const rarityInfo = RARITY_LABELS[fruit.rarity];
                  const isEquipped = saveData.equippedFruit === fruit.id;

                  return (
                    <div
                      key={fruit.id}
                      className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        inStock
                          ? 'bg-slate-950/90 border-slate-700/90'
                          : 'bg-slate-950/45 border-slate-800/70 opacity-75'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center text-2xl border-2 shadow-inner"
                          style={{
                            backgroundColor: `${fruit.color}22`,
                            borderColor: inStock ? fruit.color : '#334155',
                          }}
                        >
                          <span>{fruit.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-base text-white">
                              {fruit.name}
                            </span>
                            <span className="text-xs text-slate-300">· {fruit.vietnameseName}</span>
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-900 border"
                              style={{ color: rarityInfo.color, borderColor: `${rarityInfo.color}66` }}
                            >
                              {rarityInfo.label}
                            </span>
                            {isEquipped && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/50">
                                Đang dùng
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                            {fruit.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs">
                            <span className="font-num font-bold text-emerald-400">
                              Giá: ${fruit.price.toLocaleString('vi-VN')} Beli
                            </span>
                            <span
                              className={`font-bold px-2 py-0.5 rounded-md text-[11px] border ${
                                inStock
                                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                                  : 'bg-rose-950/70 text-rose-300 border-rose-500/40'
                              }`}
                            >
                              {inStock ? 'Có Hàng (In Stock)' : 'Hết Hàng (Out of Stock)'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!inStock || !canAfford}
                          onClick={() => {
                            onBuyFruitFromDealer(fruit.id, 'eat');
                            onClose();
                          }}
                          className={`w-full sm:w-40 py-2 px-3 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                            inStock && canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {!inStock
                            ? 'Hết Hàng'
                            : !canAfford
                              ? 'Không đủ Beli'
                              : 'Mua & Ăn Ngay'}
                        </button>
                        <button
                          type="button"
                          disabled={!inStock || !canAfford}
                          onClick={() => onBuyFruitFromDealer(fruit.id, 'store')}
                          className={`w-full sm:w-40 py-1.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                            inStock && canAfford
                              ? 'bg-slate-800 hover:bg-slate-700 border-purple-400/60 text-purple-200'
                              : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          Mua Cất Vào Balo (B)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 11. REDEEM GIFT CODES MODAL */}
          {modal.kind === 'redeemCode' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/90 border border-sky-500/40 space-y-3">
                <p className="text-xs text-slate-300">
                  Nhập mã quà tặng Blox Seas 3D Sea 4 để nhận Beli, 2x EXP, Trái Ác Quỷ hoặc phần thưởng đặc biệt.
                </p>
                <form onSubmit={handleSubmitCode} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã Code (VD: BLOXSEAS2026)..."
                    autoFocus
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-sky-400 outline-none text-sm font-num font-bold text-white tracking-wide uppercase placeholder:normal-case placeholder:font-normal placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-b from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-sm font-bold whitespace-nowrap shadow-lg cursor-pointer"
                  >
                    Nhận Thưởng
                  </button>
                </form>

                {codeFeedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-semibold ${
                      codeFeedback.ok
                        ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
                        : 'bg-rose-950/80 border-rose-500/60 text-rose-200'
                    }`}
                  >
                    {codeFeedback.message}
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-slate-300">
                  Danh sách mã quà tặng (Bấm để điền nhanh):
                </div>
                <div className="space-y-1.5">
                  {(
                    [
                      {
                        code: 'BLOXSEAS2026',
                        reward: '+50,000 Beli & 2x EXP trong 10 phút',
                      },
                      {
                        code: 'HAKIWARRIOR',
                        reward: 'Tăng ngay +15 Level & +10,000 Beli',
                      },
                      {
                        code: 'RESETSTATS',
                        reward: 'Hoàn trả toàn bộ điểm chỉ số để cộng lại',
                      },
                    ] as const
                  ).map((item) => {
                    const isUsed = redeemedCodes.includes(item.code);
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          if (!isUsed) setCodeInput(item.code);
                        }}
                        disabled={isUsed}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                          isUsed
                            ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-default'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-slate-200 cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-num font-bold text-sky-300">{item.code}</span>
                          <span className="text-slate-400 ml-2">— {item.reward}</span>
                        </div>
                        <span
                          className={`shrink-0 font-bold text-[11px] px-2 py-0.5 rounded-md ${
                            isUsed
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40'
                              : 'bg-sky-950/70 text-sky-300 border border-sky-500/40'
                          }`}
                        >
                          {isUsed ? 'Đã nhận ✓' : 'Chưa dùng'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 13. SMART 3D PLAYER BOT ARENA MODAL (Key H) */}
          {modal.kind === 'botArena' && (
            <div className="space-y-4">
              {/* Spawn Mode Switcher */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-300">
                  Chọn phe khi triệu hồi Bot mới (Tối đa <b>6 Bot 3D</b> cùng lúc):
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBotSpawnMode('ally')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      botSpawnMode === 'ally'
                        ? 'bg-emerald-600/80 border-emerald-300 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    🤝 ĐỒNG MINH (Ally)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBotSpawnMode('enemy')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      botSpawnMode === 'enemy'
                        ? 'bg-rose-600/80 border-rose-300 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    ⚔️ KẺ ĐỊCH (PvP)
                  </button>
                </div>
              </div>

              {/* 4 Bot Archetype Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      type: 'dragon' as PlayerBotType,
                      title: '🐉 Dragon User',
                      color: '#f97316',
                      desc: 'Giáp vảy rồng + cánh. Tích đủ 100% Nộ hoặc <50% HP hóa Rồng Phương Đông 30 đốt khổng lồ!',
                    },
                    {
                      type: 'gear5' as PlayerBotType,
                      title: '☀️ Gear 5 Nika',
                      color: '#facc15',
                      desc: 'Áo trắng Nika, tóc mây, khăn Hagoromo, sét đen-tím. Phóng Kaminari & Bajrang Gun!',
                    },
                    {
                      type: 'leopard' as PlayerBotType,
                      title: '🐆 Leopard',
                      color: '#fb923c',
                      desc: 'Lướt tàn ảnh tốc độ cao, Lốc Xoáy Lửa & né đòn bằng Dash cực nhạy!',
                    },
                    {
                      type: 'kitsune' as PlayerBotType,
                      title: '🦊 Kitsune Cửu Vĩ',
                      color: '#22d3ee',
                      desc: 'Chạy trên mặt nước để lại gợn sóng xanh + bắn Ma Hỏa Hồ Ly truy đuổi!',
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.type}
                    className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="font-bold text-sm" style={{ color: item.color }}>
                        {item.title}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={activeBots.length >= 6}
                      onClick={() => onSummonBot(item.type, botSpawnMode)}
                      className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        activeBots.length >= 6
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : botSpawnMode === 'ally'
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-rose-600 hover:bg-rose-500 text-white'
                      }`}
                    >
                      {activeBots.length >= 6
                        ? 'Đã Đạt Tối Đa 6/6 Bot'
                        : `Triệu Hồi (${botSpawnMode === 'ally' ? 'Đồng Minh' : 'Kẻ Địch'})`}
                    </button>
                  </div>
                ))}
              </div>

              {/* Active Bots Roster */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-300">
                    Đang Hoạt Động ({activeBots.length}/6):
                  </span>
                  {activeBots.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSwitchAllBotsMode('ally')}
                        className="px-2 py-1 rounded-md bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-[11px] font-bold text-emerald-300 cursor-pointer"
                      >
                        Tất cả → Đồng Minh
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchAllBotsMode('enemy')}
                        className="px-2 py-1 rounded-md bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-[11px] font-bold text-rose-300 cursor-pointer"
                      >
                        Tất cả → Kẻ Địch
                      </button>
                      <button
                        type="button"
                        onClick={onClearBots}
                        className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                      >
                        Xóa Tất Cả
                      </button>
                    </div>
                  )}
                </div>

                {activeBots.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-400">
                    Chưa có Bot nào trên sân. Chọn 1 trong 4 mẫu Player Bot phía trên để triệu hồi!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {activeBots.map((bot) => {
                      const hpPct = Math.max(0, Math.min(100, (bot.hp / (bot.maxHp || 1)) * 100));
                      return (
                        <div
                          key={bot.id}
                          className="p-2.5 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] ${
                                  bot.mode === 'ally'
                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                                }`}
                              >
                                {bot.mode === 'ally' ? 'ALLY' : 'ENEMY'}
                              </span>
                              <span className="text-white truncate">{bot.name}</span>
                              <span className="font-num text-[11px] text-amber-300">
                                {(bot.bounty / 1_000_000).toFixed(1)}M Bounty
                              </span>
                              {bot.isDragonForm && (
                                <span className="text-[10px] font-extrabold text-orange-300">
                                  🐉 HÓA RỒNG!
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-150 ${
                                    bot.mode === 'ally' ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${hpPct}%` }}
                                />
                              </div>
                              <span className="font-num text-[10px] text-slate-300 shrink-0">
                                {bot.hp.toLocaleString('vi-VN')} / {bot.maxHp.toLocaleString('vi-VN')}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveBot(bot.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-900/80 text-[11px] font-bold text-slate-200 cursor-pointer shrink-0"
                          >
                            Thu hồi
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
