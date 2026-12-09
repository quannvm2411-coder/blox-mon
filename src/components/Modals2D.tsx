import React, { useState } from 'react';
import {
  Anchor,
  Backpack,
  BarChart3,
  Gift,
  RotateCcw,
  Settings,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  BOAT_COST,
  FACTION_SWITCH_COST,
  FRUIT_LIST_2D,
  GIFT_CODES_2D,
  GUN_LIST_2D,
  ISLANDS_2D,
  MAX_STAT_PER_COL,
  QUESTS_2D,
  RACE_LIST_2D,
  getGachaCost2D,
} from '../data/sea4Data';
import {
  ActiveModal2D,
  Faction,
  FruitId,
  GunId,
  IslandId,
  PlayerStats,
  QuestDef2D,
  RaceId,
  RaidTheme,
  SaveData2D,
} from '../types/game2d';

interface Modals2DProps {
  modal: ActiveModal2D;
  save: SaveData2D;
  onClose: () => void;
  onSetModal: (next: ActiveModal2D) => void;
  onAllocateStat: (stat: keyof PlayerStats, amount: number) => void;
  onResetStats: () => void;
  onEquipFruit: (id: FruitId) => void;
  onEquipGun: (id: GunId) => void;
  onSelectRace: (id: RaceId) => void;
  onRollGacha: () => void;
  onBuyGun: (id: GunId) => void;
  onAcceptQuest: (q: QuestDef2D) => void;
  onAbandonQuest: () => void;
  onStartRaid: (theme: RaidTheme) => void;
  onSwitchFaction: (faction: Faction) => void;
  onBuyBoat: () => void;
  onTeleportIsland: (id: IslandId) => void;
  onSummonSeaEvent: () => void;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
  onToggleMute: () => void;
  onToggleGlow: () => void;
  onOpenStartMenu: () => void;
  onResetSave: () => void;
}

export const Modals2D: React.FC<Modals2DProps> = ({
  modal,
  save,
  onClose,
  onSetModal,
  onAllocateStat,
  onResetStats,
  onEquipFruit,
  onEquipGun,
  onSelectRace,
  onRollGacha,
  onBuyGun,
  onAcceptQuest,
  onAbandonQuest,
  onStartRaid,
  onSwitchFaction,
  onBuyBoat,
  onTeleportIsland,
  onSummonSeaEvent,
  onRedeemCode,
  onToggleMute,
  onToggleGlow,
  onOpenStartMenu,
  onResetSave,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; message: string } | null>(null);

  if (!modal) return null;

  const statColumns: Array<{
    key: keyof PlayerStats;
    label: string;
    desc: string;
    color: string;
  }> = [
    {
      key: 'melee',
      label: 'Melee (Đánh Tay & Energy)',
      desc: 'Tăng Năng lượng tối đa và tốc độ hồi năng lượng.',
      color: '#38bdf8',
    },
    {
      key: 'defense',
      label: 'Defense (Phòng Thủ & Máu)',
      desc: 'Tăng lượng Máu (HP) tối đa.',
      color: '#4ade80',
    },
    {
      key: 'gun',
      label: 'Gun (Súng)',
      desc: 'Tăng sát thương cho mọi loại Súng & chiêu Súng.',
      color: '#2dd4bf',
    },
    {
      key: 'fruit',
      label: 'Blox Fruit (Trái Ác Quỷ)',
      desc: 'Tăng sát thương đòn M1 và mọi chiêu [Z][X][C][V][F] của Trái Ác Quỷ.',
      color: '#f59e0b',
    },
  ];

  const gachaCost = getGachaCost2D(save.level);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[86vh] bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="font-display font-bold text-lg text-white flex items-center gap-2">
            {modal.kind === 'stats' && (
              <>
                <BarChart3 className="w-5 h-5 text-amber-400" /> Bảng Chỉ Số (Stats) [M]
              </>
            )}
            {modal.kind === 'backpack' && (
              <>
                <Backpack className="w-5 h-5 text-cyan-400" /> Balo / Kho Đồ [B] — Mở Khóa Sẵn Toàn Bộ
              </>
            )}
            {modal.kind === 'menu' && (
              <>
                <Settings className="w-5 h-5 text-slate-300" /> Menu & Tính Năng [Esc]
              </>
            )}
            {modal.kind === 'npc' && <span>{modal.npc.name}</span>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* 1. STATS MENU [M] */}
          {modal.kind === 'stats' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 border border-slate-800 rounded-xl p-3.5">
                <div className="text-sm text-slate-200">
                  Điểm Stat Points khả dụng:{' '}
                  <span className="font-num font-bold text-lg text-amber-300">
                    {save.statPoints.toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onResetStats}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Hoàn Trả Toàn Bộ Điểm
                </button>
              </div>

              <div className="space-y-2.5">
                {statColumns.map((col) => {
                  const val = save.stats[col.key];
                  return (
                    <div
                      key={col.key}
                      className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm" style={{ color: col.color }}>
                          {col.label}:{' '}
                          <span className="font-num text-white">
                            {val.toLocaleString()} / {MAX_STAT_PER_COL.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{col.desc}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {[1, 10, 100, 500].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            disabled={save.statPoints <= 0 || val >= MAX_STAT_PER_COL}
                            onClick={() => onAllocateStat(col.key, amt)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-num font-bold cursor-pointer ${
                              save.statPoints > 0 && val < MAX_STAT_PER_COL
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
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
            </div>
          )}

          {/* 2. BACKPACK / INVENTORY [B] */}
          {modal.kind === 'backpack' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                {(
                  [
                    { id: 'fruits', label: 'Trái Ác Quỷ (4)' },
                    { id: 'guns', label: 'Súng Huyền Thoại (3)' },
                    { id: 'races', label: 'Tộc V3 (5)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSetModal({ kind: 'backpack', tab: t.id })}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      modal.tab === t.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {modal.tab === 'fruits' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {FRUIT_LIST_2D.map((f) => {
                    const equipped = save.equippedFruit === f.id;
                    return (
                      <div
                        key={f.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          equipped
                            ? 'bg-slate-800/80 border-amber-400'
                            : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-display font-bold text-base" style={{ color: f.glowColor }}>
                              {f.name}
                            </span>
                            <span className="text-xs font-semibold text-slate-300">{f.rarity}</span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{f.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEquipFruit(f.id)}
                          className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            equipped
                              ? 'bg-emerald-600/30 border border-emerald-400 text-emerald-200'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          }`}
                        >
                          {equipped ? 'Đang Trang Bị ✓' : 'Trang Bị Trái Này'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {modal.tab === 'guns' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {GUN_LIST_2D.map((g) => {
                    const equipped = save.equippedGun === g.id;
                    return (
                      <div
                        key={g.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          equipped
                            ? 'bg-slate-800/80 border-teal-400'
                            : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="font-display font-bold text-base" style={{ color: g.glowColor }}>
                            {g.name}
                          </div>
                          <p className="text-xs text-slate-300 mt-1.5">{g.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEquipGun(g.id)}
                          className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            equipped
                              ? 'bg-teal-600/30 border border-teal-400 text-teal-200'
                              : 'bg-teal-500 hover:bg-teal-400 text-slate-950'
                          }`}
                        >
                          {equipped ? 'Đang Trang Bị ✓' : 'Trang Bị Súng'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {modal.tab === 'races' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {RACE_LIST_2D.map((r) => {
                    const equipped = save.race === r.id;
                    return (
                      <div
                        key={r.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 ${
                          equipped
                            ? 'bg-slate-800/80 border-purple-400'
                            : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="font-display font-bold text-base" style={{ color: r.glowColor }}>
                            {r.name}
                          </div>
                          <p className="text-xs text-slate-300 mt-1">{r.passiveBonus}</p>
                          <p className="text-xs text-amber-200 mt-1">{r.v3Bonus}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectRace(r.id)}
                          className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            equipped
                              ? 'bg-purple-600/30 border border-purple-400 text-purple-200'
                              : 'bg-purple-500 hover:bg-purple-400 text-white'
                          }`}
                        >
                          {equipped ? 'Đang Kích Hoạt V3 ✓' : 'Chọn Tộc V3 Này'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. MENU & SETTINGS [ESC] */}
          {modal.kind === 'menu' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                {(
                  [
                    { id: 'settings', label: 'Tính Năng & Cài Đặt' },
                    { id: 'codes', label: 'Nhập Code Quà' },
                    { id: 'controls', label: 'Hướng Dẫn Phím' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSetModal({ kind: 'menu', tab: t.id })}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                      modal.tab === t.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {modal.tab === 'settings' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 hover:border-slate-600 text-left flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-sm font-bold text-white">Âm thanh Game</span>
                      <span className="text-xs font-bold text-amber-300 inline-flex items-center gap-1">
                        {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        {save.muted ? 'Tắt' : 'Bật'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleGlow}
                      className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 hover:border-slate-600 text-left flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-sm font-bold text-white">Hiệu ứng Glow Overhaul</span>
                      <span className="text-xs font-bold text-cyan-300 inline-flex items-center gap-1">
                        <Sparkles className="w-4 h-4" />
                        {save.glowQuality === 'high' ? 'Cao (ShadowBlur)' : 'Trung bình'}
                      </span>
                    </button>
                  </div>

                  {/* Quick Island Teleport */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-300 uppercase">Dịch Chuyển Nhanh Sea 4</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ISLANDS_2D.map((isl) => {
                        const locked = isl.id === 'laugh_tale' && !save.laughTaleUnlocked;
                        return (
                          <button
                            key={isl.id}
                            type="button"
                            onClick={() => {
                              onTeleportIsland(isl.id);
                              onClose();
                            }}
                            className={`p-3 rounded-xl border text-left cursor-pointer ${
                              locked
                                ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                                : 'bg-slate-950/85 border-slate-800 hover:border-sky-400 text-white'
                            }`}
                          >
                            <div className="text-xs font-bold">
                              {isl.name} {locked ? '(Khóa)' : ''}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{isl.subtitle}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSummonSeaEvent();
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Waves className="w-4 h-4" /> Triệu Hồi 3 Sea Beast
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenStartMenu();
                        }}
                        className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                      >
                        Mở Start Menu
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onResetSave();
                        onClose();
                      }}
                      className="px-3.5 py-2 rounded-lg bg-red-950 hover:bg-red-900 border border-red-500/50 text-xs font-bold text-red-200 cursor-pointer"
                    >
                      Reset Tiến Trình
                    </button>
                  </div>
                </div>
              )}

              {modal.tab === 'codes' && (
                <div className="space-y-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const res = onRedeemCode(codeInput);
                      setCodeMsg(res);
                      if (res.ok) setCodeInput('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                      placeholder="Nhập mã quà tặng (VD: MONDEPZAI)..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-num text-white uppercase outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Gift className="w-4 h-4" /> Nhận
                    </button>
                  </form>
                  {codeMsg && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold border ${
                        codeMsg.ok
                          ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                          : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
                      }`}
                    >
                      {codeMsg.message}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    {GIFT_CODES_2D.map((c) => {
                      const used = save.redeemedCodes.includes(c.code);
                      return (
                        <button
                          key={c.code}
                          type="button"
                          disabled={used}
                          onClick={() => setCodeInput(c.code)}
                          className="w-full p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-slate-600 text-left flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="text-xs">
                            <span className="font-num font-bold text-amber-300">{c.code}</span>
                            <span className="text-slate-400 ml-2">— {c.desc}</span>
                          </div>
                          <span className="text-[11px] font-bold text-slate-300 shrink-0">
                            {used ? 'Đã nhận ✓' : 'Điền'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {modal.tab === 'controls' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-white">Di Chuyển & Tương Tác</div>
                    <div>WASD: Di chuyển nhân vật / lái thuyền</div>
                    <div>Q / Space: Dash lướt nhanh theo hướng chuột</div>
                    <div>E: Tương tác NPC gần nhất</div>
                    <div>Shift: Bật/Tắt Shift-Lock tâm ngắm</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-white">Chiến Đấu & Giao Diện</div>
                    <div>Chuột Trái: Đánh thường M1 (Combo 4 nhịp / Bắn Súng)</div>
                    <div>Z, X, C, V, F: Chiêu thức Trái / Súng</div>
                    <div>T: Kích hoạt kỹ năng Tộc V3</div>
                    <div>1 / 2: Đổi Trái Ác Quỷ & Súng · M: Stats · B: Balo</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. NPC MODALS */}
          {modal.kind === 'npc' && modal.npc.kind === 'quest_giver' && (
            <div className="space-y-3">
              {save.activeQuest && (
                <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/50 flex items-center justify-between gap-3">
                  <div className="text-xs text-amber-100">
                    Đang làm: <b>{save.activeQuest.title}</b> ({save.activeQuest.progress}/
                    {save.activeQuest.targetCount})
                  </div>
                  <button
                    type="button"
                    onClick={onAbandonQuest}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                  >
                    Hủy Nhiệm Vụ
                  </button>
                </div>
              )}
              {QUESTS_2D.filter((q) => q.islandId === modal.npc.islandId).map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-bold text-sm text-amber-300">{q.title}</div>
                    <div className="text-xs text-slate-300 mt-1">
                      Mục tiêu: {q.targetCount}x {q.enemyName} · Yêu cầu Lv. {q.minLevel}+
                    </div>
                    <div className="text-xs font-num text-emerald-300 mt-1">
                      Thưởng: +{q.rewardExp.toLocaleString()} EXP · +{q.rewardBeli.toLocaleString()} Beli · +
                      {q.rewardFragments} Frag
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAcceptQuest(q);
                      onClose();
                    }}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Nhận Nhiệm Vụ
                  </button>
                </div>
              ))}
            </div>
          )}

          {modal.kind === 'npc' && modal.npc.kind === 'fruit_dealer' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  Quay ngẫu nhiên Trái Ác Quỷ hoặc đổi nhanh 4 Trái đã mở khóa sẵn!
                </div>
                <button
                  type="button"
                  onClick={onRollGacha}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Random Fruit (${gachaCost.toLocaleString()} Beli)
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FRUIT_LIST_2D.map((f) => (
                  <div
                    key={f.id}
                    className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm" style={{ color: f.glowColor }}>
                        {f.name}
                      </div>
                      <div className="text-xs text-slate-400">{f.vnName}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onEquipFruit(f.id);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      {save.equippedFruit === f.id ? 'Đang dùng' : 'Dùng'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {modal.kind === 'npc' && modal.npc.kind === 'gun_dealer' && (
            <div className="space-y-2.5">
              {GUN_LIST_2D.map((g) => {
                const owned = save.ownedGuns.includes(g.id);
                return (
                  <div
                    key={g.id}
                    className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-sm" style={{ color: g.glowColor }}>
                        {g.name} — {g.vnName}
                      </div>
                      <div className="text-xs text-slate-300 mt-1">{g.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (owned) onEquipGun(g.id);
                        else onBuyGun(g.id);
                        onClose();
                      }}
                      className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      {save.equippedGun === g.id
                        ? 'Đang dùng ✓'
                        : owned
                          ? 'Trang Bị'
                          : `Mua $${g.price.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {modal.kind === 'npc' && modal.npc.kind === 'raid_master' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Vào Đấu Trường Raid (5 Đợt quái + Boss Cuối) để cày nhanh <b>+1.500 Fragments</b> và Beli!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { theme: 'flame', title: 'Flame Raid', color: '#f97316' },
                    { theme: 'mochi', title: 'Dough Raid', color: '#f8fafc' },
                    { theme: 'thunder', title: 'Thunder Raid', color: '#facc15' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.theme}
                    type="button"
                    onClick={() => {
                      onStartRaid(r.theme);
                      onClose();
                    }}
                    className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 hover:border-purple-400 text-left cursor-pointer"
                  >
                    <div className="font-display font-bold text-base" style={{ color: r.color }}>
                      {r.title}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">5 Waves + Final Boss · +1.500 Frag</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {modal.kind === 'npc' && modal.npc.kind === 'race_master' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RACE_LIST_2D.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-800 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="font-bold text-sm" style={{ color: r.glowColor }}>
                      {r.name}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">{r.passiveBonus}</div>
                    <div className="text-xs text-amber-200 mt-1">{r.v3Bonus}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectRace(r.id);
                      onClose();
                    }}
                    className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {save.race === r.id ? 'Đang Kích Hoạt V3 ✓' : 'Đổi Sang Tộc V3 Này'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {modal.kind === 'npc' && modal.npc.kind === 'faction_boat' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-white">
                    Đổi Phe Phái (Phí: ${FACTION_SWITCH_COST.toLocaleString()} Beli)
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Hiện tại: {save.faction === 'pirate' ? 'Hải Tặc (+15% Sát thương)' : 'Hải Quân (-15% ST nhận, +10% Tốc độ)'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchFaction('pirate');
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Skull className="w-3.5 h-3.5" /> Hải Tặc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchFaction('marine');
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Anchor className="w-3.5 h-3.5" /> Hải Quân
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-white">Thuyền Buồm Sea 4</div>
                  <div className="text-xs text-slate-400 mt-1">
                    Lướt trên đại dương săn 3 Sea Beast (Giá ${BOAT_COST.toLocaleString()} Beli).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onBuyBoat();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  {save.hasBoat ? 'Đã Sở Hữu ✓' : `Mua Thuyền ($${BOAT_COST.toLocaleString()})`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
