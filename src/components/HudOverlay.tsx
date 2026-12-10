import React, { useState } from 'react';
import {
  ChevronDown,
  Compass,
  HelpCircle,
  Lock,
  Menu,
  RotateCcw,
  Settings,
  Shield,
  Swords,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { expForNextLevel, FACTIONS, FRUITS, GOMU_GEAR_META, QUESTS, RACES, V4_RACE_META } from '../data/gameData';
import { FloatingDamage, GameHudState, SaveData } from '../types/game';
import { Minimap } from './Minimap';

interface HudOverlayProps {
  hud: GameHudState;
  saveData: SaveData;
  damages: FloatingDamage[];
  toast: { msg: string; tone: 'info' | 'warn' | 'success' } | null;
  muted: boolean;
  isModalOpen: boolean;
  doubleExpRemainingSec: number;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenReset: () => void;
  onToggleShiftLock: () => void;
  onTogglePvp: () => void;
  onOpenFruitShop: () => void;
  onOpenRedeemCode: () => void;
  onInteract: () => void;
  onTeleportScientist: () => void;
  onTeleportTemple: () => void;
  onExitRaid: () => void;
  onOpenAwakener: () => void;
  onOpenBotArena: () => void;
  onTriggerGear6: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  saveData,
  damages,
  toast,
  muted,
  isModalOpen,
  doubleExpRemainingSec,
  onToggleMute,
  onOpenSettings,
  onOpenHelp,
  onOpenReset,
  onToggleShiftLock,
  onTogglePvp,
  onOpenFruitShop,
  onOpenRedeemCode,
  onInteract,
  onTeleportScientist,
  onTeleportTemple,
  onExitRaid,
  onOpenAwakener,
  onOpenBotArena,
  onTriggerGear6,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const maxExp = expForNextLevel(saveData.level);
  const expPct = Math.min(100, (saveData.exp / maxExp) * 100);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const isGomu = saveData.equippedFruit === 'gomu';
  const activeFruit = saveData.equippedFruit ? FRUITS[saveData.equippedFruit] : null;
  const gomuMeta = GOMU_GEAR_META[hud.gomuGear];
  const gomuFuryPct = Math.max(
    0,
    Math.min(100, (hud.gomuFury / (hud.gomuMaxFury || 100)) * 100),
  );

  const factionDef = FACTIONS[saveData.faction];
  const raceDef = RACES[saveData.race];
  const v4Meta = V4_RACE_META[saveData.race];
  const repValue = saveData.faction === 'pirates' ? saveData.bounty : saveData.honor;

  const activeQuestDef = saveData.activeQuest
    ? QUESTS.find((q) => q.id === saveData.activeQuest?.questId) ?? null
    : null;

  const seaTotalHp = hud.seaBeasts.reduce((acc, b) => acc + Math.max(0, b.hp), 0);
  const seaTotalMaxHp = hud.seaBeasts.reduce((acc, b) => acc + b.maxHp, 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Ken Haki Screen Vignette Border */}
      {hud.kenActive && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            boxShadow:
              'inset 0 0 70px 14px rgba(56, 189, 248, 0.42), inset 0 0 24px 4px rgba(168, 85, 247, 0.48)',
          }}
        />
      )}

      {/* Floating Damage Numbers */}
      {damages.map((d) => (
        <div
          key={d.id}
          className={`damage-pop fixed pointer-events-none font-display font-bold tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
            d.isCrit ? 'text-2xl' : 'text-lg'
          }`}
          style={{ left: d.x, top: d.y, color: d.color }}
        >
          {d.text}
        </div>
      ))}

      {/* Roblox Shift-Lock Center Crosshair */}
      {hud.shiftLock && !isModalOpen && (
        <div
          aria-hidden="true"
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20 flex items-center justify-center"
        >
          <div className="relative w-7 h-7 flex items-center justify-center">
            <span className="absolute w-5 h-[2px] bg-white shadow-[0_0_3px_rgba(0,0,0,0.95)]" />
            <span className="absolute h-5 w-[2px] bg-white shadow-[0_0_3px_rgba(0,0,0,0.95)]" />
            <span className="w-1.5 h-1.5 rounded-full bg-white ring-1 ring-slate-950" />
          </div>
        </div>
      )}

      {/* Top-Left: Compact Header + Dropdown Menu + Faction/Quest (scaled ~68% flush to corner) */}
      <div className="fixed top-2 left-2 flex flex-col gap-1.5 max-w-[265px] scale-[0.78] sm:scale-[0.82] origin-top-left">
        <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-950/90 border border-slate-700/80 rounded-lg px-2 py-1.5 shadow-lg">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-xs font-bold leading-tight text-white truncate">
              Blox Seas 3D
            </h1>
            <p className="text-[10px] text-slate-300 truncate max-w-[105px]">{hud.currentIslandName}</p>
          </div>
          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              onClick={onOpenSettings}
              title="Cài đặt (Esc)"
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onOpenHelp}
              title="Hướng dẫn điều khiển"
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenReset}
              title="Reset dữ liệu"
              className="p-1 rounded bg-slate-800 hover:bg-red-900/80 text-slate-200 hover:text-red-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Compact Faction, Race V3 & PvP */}
        <div className="pointer-events-auto bg-slate-950/90 border border-slate-700/80 rounded-lg px-2 py-1.5 shadow-lg flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1.5 text-[10px]">
            <div className="flex items-center gap-1 font-bold truncate" style={{ color: factionDef.borderColor }}>
              {saveData.faction === 'pirates' ? (
                <Swords className="w-3 h-3 shrink-0" />
              ) : (
                <Shield className="w-3 h-3 shrink-0" />
              )}
              <span>{saveData.faction === 'pirates' ? 'Hải Tặc' : 'Hải Quân'}</span>
              <span className="text-slate-500">·</span>
              <span className="truncate" style={{ color: raceDef.color }}>
                {raceDef.icon} {raceDef.name} V{hud.raceTier}
              </span>
            </div>
            <button
              type="button"
              onClick={onTogglePvp}
              title="Bật / tắt chế độ PvP"
              className={`px-1.5 py-0.5 rounded border font-bold text-[9px] cursor-pointer transition-colors shrink-0 ${
                hud.pvpEnabled
                  ? 'bg-rose-600/85 border-rose-400 text-white'
                  : 'bg-slate-800 border-slate-600 text-slate-300'
              }`}
            >
              PvP: {hud.pvpEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-num font-bold text-amber-300">
              {factionDef.currencyLabel}: {repValue.toLocaleString('vi-VN')}
            </span>
            <span className="text-[9.5px] font-semibold text-slate-300">
              {hud.isNightTime ? '🌙 Đêm · Hoa Xanh' : '☀️ Ngày · Hoa Đỏ'}
            </span>
          </div>
        </div>

        {/* Dropdown Menu Consolidating Raid, Temple, Bot [H], Fruit Shop, Code */}
        <div className="pointer-events-auto relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/92 hover:bg-slate-900 border border-amber-400/60 text-white text-[11px] font-bold shadow-lg cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-1.5">
              <Menu className="w-3.5 h-3.5 text-amber-300" />
              <span>Menu Nhanh (Raid · Đền · Bot · Shop)</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-300 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <div className="mt-1 flex flex-col gap-1 bg-slate-950/96 border border-slate-700 rounded-lg p-1.5 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onTeleportScientist();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-md bg-violet-700/80 hover:bg-violet-600 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                ⚡ Vào Raid
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onTeleportTemple();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-md bg-amber-600/85 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                {hud.inTempleArena ? '🌊 Về Đảo Trung Tâm' : '🏛️ Đền Cổ Thần (V4)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBotArena();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-md bg-emerald-700/85 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                🤖 Bot [H] ({hud.activeBots.length}/6)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenFruitShop();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-md bg-rose-700/85 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                🍎 Cửa Hàng Trái Ác Quỷ
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenRedeemCode();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-md bg-sky-700/85 hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                🎁 Nhập Code
              </button>
            </div>
          )}
        </div>

        {(saveData.hasAncientGear ||
          saveData.v4Unlocked ||
          saveData.krakenSlayer ||
          hud.gear404Active ||
          hud.sahurAwakened ||
          hud.saitamaSeriousMode ||
          hud.adminGodMode ||
          hud.adminNoCooldown) && (
          <div className="flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
            {saveData.krakenSlayer && (
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-950/95 border border-fuchsia-400 text-fuchsia-200 shadow-[0_0_8px_rgba(217,70,239,0.5)]">
                👑 KRAKEN SLAYER
              </span>
            )}
            {hud.gear404Active && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-950/95 border border-cyan-400 text-cyan-200 animate-pulse shadow-[0_0_8px_rgba(6,182,212,0.5)]">
                👾 404 ERROR HACKER
              </span>
            )}
            {saveData.hasAncientGear && (
              <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/70 text-amber-200">
                ⚙️ Mảnh Vỡ x1
              </span>
            )}
            {saveData.v4Unlocked && (
              <span
                className="px-1.5 py-0.5 rounded bg-slate-950/90 border"
                style={{ color: v4Meta.color, borderColor: `${v4Meta.color}88` }}
              >
                🌟 {v4Meta.title}
              </span>
            )}
            {hud.sahurAwakened && (
              <span className="px-1.5 py-0.5 rounded bg-amber-950/95 border border-yellow-300 text-yellow-200">
                🥁 THẦN TRỐNG 4X
              </span>
            )}
            {hud.saitamaSeriousMode && (
              <span className="px-1.5 py-0.5 rounded bg-rose-950/95 border border-rose-400 text-rose-200">
                😐 SERIOUS MODE
              </span>
            )}
            {hud.adminGodMode && (
              <span className="px-1.5 py-0.5 rounded bg-amber-950/95 border border-amber-400 text-amber-200">
                🛡️ GOD MODE
              </span>
            )}
            {hud.adminNoCooldown && (
              <span className="px-1.5 py-0.5 rounded bg-purple-950/95 border border-purple-400 text-purple-200">
                ⚡ NO CD
              </span>
            )}
          </div>
        )}

        {activeQuestDef && saveData.activeQuest && (
          <div className="bg-slate-950/90 border border-amber-500/50 rounded-lg px-2.5 py-1.5 shadow-lg">
            <div className="flex items-center justify-between text-[10px] font-bold text-amber-400">
              <span>Nhiệm vụ</span>
              <span className="font-num text-amber-300">
                {saveData.activeQuest.progress}/{saveData.activeQuest.targetCount}
              </span>
            </div>
            <div className="text-[11px] font-bold text-white truncate">{activeQuestDef.title}</div>
            <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-amber-400 transition-all duration-150"
                style={{
                  width: `${Math.min(100, (saveData.activeQuest.progress / saveData.activeQuest.targetCount) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-Center: Compact Boss & Raid Bars (scaled ~75% flush at top) */}
      <div className="fixed top-1.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 w-[min(460px,75vw)] scale-[0.82] origin-top">
        {/* Sailor Piece Ultimate Boss Kraken HP Bar (150,000,000 HP) */}
        {hud.krakenBoss && (
          <div className="w-full bg-[#050714]/95 border-2 border-fuchsia-500/90 rounded-lg px-3 py-1.5 shadow-[0_0_24px_rgba(217,70,239,0.5)]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold mb-1">
              <span className="text-fuchsia-300 font-display text-xs tracking-wide truncate flex items-center gap-1.5">
                <span className="animate-spin text-sm">🐙</span>
                <span className="font-black text-white drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">
                  {hud.krakenBoss.name}
                </span>
              </span>
              <span className="font-num text-cyan-200 whitespace-nowrap text-[10px]">
                Lv.{hud.krakenBoss.level} · {hud.krakenBoss.hp.toLocaleString('vi-VN')} /{' '}
                {hud.krakenBoss.maxHp.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-950 rounded overflow-hidden border border-fuchsia-600/70 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-fuchsia-600 to-cyan-400 rounded transition-all duration-100 shadow-[0_0_10px_rgba(217,70,239,0.7)]"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.krakenBoss.hp / (hud.krakenBoss.maxHp || 1)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Colossal Awakened Titan God Boss HP Bar (10,500,000 HP) */}
        {hud.titanBoss && (
          <div className="w-full bg-slate-950/92 border border-amber-400/90 rounded-lg px-3 py-1.5 shadow-xl">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold mb-1">
              <span className="text-amber-300 font-display text-xs tracking-wide truncate">
                👑 {hud.titanBoss.name}
              </span>
              <span className="font-num text-yellow-200 whitespace-nowrap">
                Lv.{hud.titanBoss.level} · {hud.titanBoss.hp.toLocaleString('vi-VN')} /{' '}
                {hud.titanBoss.maxHp.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-900 rounded overflow-hidden border border-amber-500/60">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-amber-500 to-yellow-300 transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.titanBoss.hp / (hud.titanBoss.maxHp || 1)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {hud.raid?.active && (
          <div className="pointer-events-auto w-full bg-slate-950/92 border border-purple-400/80 rounded-lg px-3 py-1.5 shadow-xl">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="text-purple-300 font-display text-xs uppercase tracking-wide">
                {hud.raid.type === 'dough'
                  ? '🍩 Dough Raid'
                  : hud.raid.type === 'ice'
                    ? '❄️ Ice Raid'
                    : '🔥 Flame Raid'}{' '}
                · Đảo {hud.raid.currentIsland}/5
              </span>
              <span className="font-num text-amber-300 text-xs">
                ⏱ {String(Math.floor(hud.raid.remainingSec / 60)).padStart(2, '0')}:
                {String(hud.raid.remainingSec % 60).padStart(2, '0')}
              </span>
            </div>
            {!hud.raid.victory ? (
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                <span>
                  Còn <b className="text-rose-300 font-num">{hud.raid.enemiesLeft}</b>/{hud.raid.totalEnemies} quái
                </span>
                <button
                  type="button"
                  onClick={onExitRaid}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                >
                  Thoát Raid
                </button>
              </div>
            ) : (
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenAwakener}
                  className="flex-1 py-1 px-2.5 rounded bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  ☀️ Nika Awakening Master
                </button>
                <button
                  type="button"
                  onClick={onExitRaid}
                  className="py-1 px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  Rời Raid
                </button>
              </div>
            )}
          </div>
        )}

        {/* Electric Claw 45s Speed-Run Trial Countdown */}
        {hud.electricTrialRemainingSec !== null && (
          <div className="w-full bg-purple-950/95 border-2 border-purple-400 rounded-lg px-3 py-1.5 shadow-[0_0_20px_rgba(168,85,247,0.55)] flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-purple-200 truncate">
              ⚡ THỬ THÁCH ELECTRIC CLAW: Chạy/Bay lên Đảo Trên Trời Skylands (Cấm Thuyền!)
            </span>
            <span className="font-num font-extrabold text-amber-300 text-xs shrink-0">
              {hud.electricTrialRemainingSec.toFixed(1)}s
            </span>
          </div>
        )}

        {/* Deep Sea Ultra-Rare Spawn Monitor (>800m from all islands) */}
        {hud.inDeepSea && (!hud.seaEventActive || !hud.krakenActive) && (
          <div className="w-full bg-slate-950/92 border border-cyan-400/75 rounded-lg px-3 py-1.5 shadow-xl flex flex-col gap-0.5 text-[10.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-cyan-300">
                🌊 VÙNG BIỂN SÂU (&gt;800m · Hiếm)
              </span>
              <span className="font-num text-amber-300 font-bold">
                {!hud.seaEventActive ? `Sea Beast (5%): ${hud.seaCheckRemainingSec}s` : 'Sea Beast Active'}
              </span>
            </div>
            {!hud.krakenActive && (
              <div className="flex items-center justify-between gap-2 text-[10px] text-fuchsia-300">
                <span>🐙 Dấu hiệu Đại Boss Kraken (150M HP)</span>
                <span className="font-num font-bold">
                  {Math.floor(hud.krakenSpawnRemainingSec / 60)}:
                  {String(hud.krakenSpawnRemainingSec % 60).padStart(2, '0')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Active 3 Sea Beast Boss HP Bars (Total 4,725,000 HP · +50% Buffed) */}
        {hud.seaEventActive && hud.seaBeasts.length > 0 && (
          <div className="w-full bg-slate-950/92 border border-cyan-400/80 rounded-lg px-3 py-1.5 shadow-xl space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-cyan-300 font-display text-xs">
                🐉 SEA EVENT (+50% SỨC MẠNH): 3 THỦY QUÁI
              </span>
              <span className="font-num text-amber-300">
                {seaTotalHp.toLocaleString('vi-VN')} / {seaTotalMaxHp.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {hud.seaBeasts.map((sb) => {
                const pct = Math.max(0, Math.min(100, (sb.hp / (sb.maxHp || 1)) * 100));
                return (
                  <div key={sb.id} className="bg-slate-900/90 border border-slate-700 rounded px-1.5 py-0.5">
                    <div className="flex items-center justify-between text-[9.5px] font-bold mb-0.5">
                      <span className="text-cyan-200 truncate">{sb.name}</span>
                      <span className="font-num text-slate-300">{Math.ceil(sb.hp / 1000)}k</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-sky-300 transition-all duration-150"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {hud.bossStatus && (
          <div className="w-full bg-slate-950/90 border border-sky-400/70 rounded-lg px-3 py-1.5 shadow-xl">
            <div className="flex items-center justify-between text-[11px] font-bold mb-0.5">
              <span className="text-sky-300 font-display text-xs">{hud.bossStatus.name}</span>
              <span className="font-num text-slate-200">
                Lv.{hud.bossStatus.level} · {hud.bossStatus.hp.toLocaleString('vi-VN')} /{' '}
                {hud.bossStatus.maxHp.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.bossStatus.hp / hud.bossStatus.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-Right: Compact Minimap Radar */}
      <div className="fixed top-2 right-2 pointer-events-auto">
        <Minimap hud={hud} />
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl border text-sm font-semibold shadow-xl ${
            toast.tone === 'success'
              ? 'bg-emerald-950/95 border-emerald-400/70 text-emerald-100'
              : toast.tone === 'warn'
                ? 'bg-amber-950/95 border-amber-400/70 text-amber-100'
                : 'bg-slate-950/95 border-sky-400/70 text-sky-100'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Gomu Gear 4 / Gear 5 / Bajrang Gun / Saitama V Cutscene Katshin Banner */}
      {hud.gomuCutsceneLabel && !hud.deathCutsceneBanner && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 w-[min(520px,90vw)] bg-slate-950/94 border-2 border-amber-300/90 rounded-2xl px-5 py-3.5 shadow-2xl z-30 text-center">
          <div className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {hud.gomuCutsceneLabel}
          </div>
          {hud.gomuCutsceneSub && (
            <div className="text-xs sm:text-sm font-semibold text-slate-200 mt-1">
              {hud.gomuCutsceneSub}
            </div>
          )}
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-amber-400/50 mt-2.5">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-white transition-all duration-75"
              style={{ width: `${Math.min(100, Math.max(0, hud.gomuCutsceneProgress * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Saitama [P] DEATH PUNCH High-Contrast Manga Cutscene Overlay (2.5s) */}
      {hud.deathCutsceneBanner && (
        <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between">
          <div className="w-full h-14 bg-black border-b-2 border-red-600/80" />
          <div className="flex flex-col items-center justify-center">
            <div
              className="font-display text-7xl sm:text-9xl font-black tracking-widest text-red-600 select-none"
              style={{
                textShadow: '0 0 28px rgba(220,38,38,0.95), 4px 4px 0 #000, -4px -4px 0 #000',
              }}
            >
              死
            </div>
            <div
              className="font-display text-2xl sm:text-4xl font-black tracking-[0.35em] text-red-500 mt-1"
              style={{ textShadow: '2px 2px 0 #000, -2px -2px 0 #000' }}
            >
              DEATH
            </div>
          </div>
          <div className="w-full h-14 bg-black border-t-2 border-red-600/80" />
        </div>
      )}

      {/* Mysterious Forgotten Island Whisper (No Quest / No Dialog) */}
      {hud.sealedWhisper && (
        <div className="fixed bottom-52 left-1/2 -translate-x-1/2 pointer-events-none z-20">
          <div className="px-4 py-2 rounded-xl bg-slate-950/92 border border-purple-700/75 shadow-[0_0_24px_rgba(88,28,135,0.65)] text-purple-200 italic text-xs sm:text-sm font-medium tracking-wide whitespace-nowrap">
            {hud.sealedWhisper}
          </div>
        </div>
      )}

      {/* Center-Bottom Interaction Prompt [E] */}
      {(hud.nearbyNpc || hud.nearbyBoatAction || hud.nearbyPortalPrompt) && (
        <div className="fixed bottom-40 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onInteract}
            className="flex items-center gap-2.5 bg-slate-950/95 hover:bg-slate-900 border-2 border-amber-400 text-white px-4 py-2 rounded-xl shadow-2xl cursor-pointer transition-transform active:scale-95"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-400 text-slate-950 font-num font-bold text-xs">
              E
            </span>
            <span className="text-sm font-bold whitespace-nowrap">
              {hud.nearbyBoatAction === 'disembark'
                ? 'Rời Thuyền'
                : hud.nearbyBoatAction === 'board'
                  ? 'Lên Thuyền Buồm'
                  : hud.nearbyPortalPrompt
                    ? hud.nearbyPortalPrompt
                    : hud.nearbyNpc
                      ? `Nói chuyện: ${hud.nearbyNpc.name}`
                      : ''}
            </span>
          </button>
        </div>
      )}

      {/* Bottom-Left: Slim & Crisp Stats/HP/Energy/EXP HUD (scaled ~68% flush to bottom-left) */}
      <div className="fixed bottom-2 left-2 flex flex-col items-start gap-1 pointer-events-auto scale-[0.76] sm:scale-[0.8] origin-bottom-left">
        <div className="flex flex-wrap items-center gap-1 max-w-[260px]">
          <button
            type="button"
            onClick={onToggleShiftLock}
            title="Bật / tắt Shift-Lock (Phím Shift trái)"
            className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold shadow transition-colors cursor-pointer ${
              hud.shiftLock
                ? 'bg-sky-600/90 border-sky-300 text-white'
                : 'bg-slate-950/90 border-slate-700 text-slate-300 hover:bg-slate-900'
            }`}
          >
            {hud.shiftLock ? (
              <Lock className="w-3 h-3 text-white" />
            ) : (
              <Unlock className="w-3 h-3 text-slate-400" />
            )}
            <span>Lock: {hud.shiftLock ? 'ON' : 'OFF'}</span>
          </button>

          <div className="px-2 py-0.5 rounded border border-slate-700 bg-slate-950/90 text-[10px] font-bold text-sky-200 font-num shadow">
            Jump: {hud.skyJumpsLeft}/{hud.maxSkyJumps}
          </div>

          {hud.raceActiveRemaining > 0 && (
            <div className="px-2 py-0.5 rounded border border-amber-400/80 bg-amber-950/90 text-amber-200 text-[10px] font-bold font-num shadow">
              {raceDef.icon} V3: {hud.raceActiveRemaining.toFixed(1)}s
            </div>
          )}

          {hud.v4ActiveRemaining > 0 && (
            <div
              className="px-2 py-0.5 rounded border bg-slate-950/95 text-[10px] font-bold font-num shadow"
              style={{ color: v4Meta.color, borderColor: v4Meta.color }}
            >
              🌟 V4: {hud.v4ActiveRemaining.toFixed(1)}s
            </div>
          )}

          {doubleExpRemainingSec > 0 && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400/80 bg-amber-950/90 text-amber-200 text-[10px] font-bold font-num shadow">
              <span>⚡ 2x EXP</span>
              <span>
                {String(Math.floor(doubleExpRemainingSec / 60)).padStart(2, '0')}:
                {String(doubleExpRemainingSec % 60).padStart(2, '0')}
              </span>
            </div>
          )}
        </div>

        <div className="w-[240px] bg-slate-950/90 border border-slate-700/80 rounded-lg px-2.5 py-2 shadow-2xl">
          <div className="flex items-center justify-between mb-1 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className="bg-amber-400 text-slate-950 font-num font-extrabold text-[10.5px] px-1.5 py-0.2 rounded">
                Lv.{saveData.level}
              </span>
              <span className="font-num font-bold text-emerald-400">
                ${saveData.beli.toLocaleString('vi-VN')}
              </span>
            </div>
            <span className="font-num font-bold text-[10.5px] text-purple-300">
              ƒ {saveData.fragments.toLocaleString('vi-VN')}
            </span>
          </div>

          {/* Gomu Gear 1-6 & Nika Fury Meter OR Active Devil Fruit Status */}
          {isGomu ? (
            <div className="mb-1.5">
              <div className="flex justify-between items-center text-[10px] font-bold mb-0.5 gap-1">
                <span className="truncate" style={{ color: gomuMeta.color }}>
                  {gomuMeta.shortName} {hud.gomuGear === 6 ? '[G]' : '[V]'}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onTriggerGear6}
                    title="Biến hình Secret Form: Gear 6 [G]"
                    className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold border cursor-pointer transition-colors ${
                      hud.gear6Active
                        ? 'bg-violet-500/40 border-violet-200 text-violet-100'
                        : 'bg-slate-900 border-violet-400/60 text-violet-300 hover:bg-violet-950/70'
                    }`}
                  >
                    {hud.gear6Active ? '✨ G6' : 'G6 [G]'}
                  </button>
                  <span className="font-num text-amber-300">
                    {Math.round(hud.gomuFury)}/{hud.gomuMaxFury}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-0.5 mb-0.5">
                {([1, 2, 3, 4, 5, 6, 404] as const).map((g) => (
                  <div
                    key={g}
                    className={`h-1 rounded-sm transition-colors ${
                      g === 404
                        ? hud.gear404Active
                          ? 'bg-gradient-to-r from-cyan-400 to-rose-500 animate-pulse'
                          : 'bg-slate-800'
                        : g <= hud.gomuGear
                          ? g === 6
                            ? 'bg-violet-300'
                            : g === 5
                              ? 'bg-white'
                              : g === 4
                                ? 'bg-red-500'
                                : g === 3
                                  ? 'bg-purple-400'
                                  : g === 2
                                    ? 'bg-rose-400'
                                    : 'bg-amber-400'
                          : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              {hud.gear404Active && (
                <div className="my-1 px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-400 text-[9px] font-black text-cyan-200 flex items-center justify-between">
                  <span>👾 GEAR 404 HACKER</span>
                  <span className="text-rose-400 animate-pulse">+1000% PWR / 85% DR</span>
                </div>
              )}
              <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-violet-300 transition-all duration-100"
                  style={{ width: `${gomuFuryPct}%` }}
                />
              </div>
            </div>
          ) : (
            activeFruit && (
              <div className="mb-1.5">
                <div className="flex justify-between items-center text-[10px] font-bold">
                  <span style={{ color: activeFruit.color }}>
                    {activeFruit.icon} {activeFruit.vietnameseName}
                  </span>
                  <span className="font-num text-amber-300">{hud.beastFormLabel ?? 'Thường'}</span>
                </div>
                {activeFruit.id === 'kitsune' && (
                  <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden mt-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-sky-200 transition-all duration-150"
                      style={{ width: `${Math.min(100, (hud.kitsuneTails / 9) * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            )
          )}

          {/* Shark V4 Leviathan Water Shield Bar */}
          {hud.v4WaterMaxShield > 0 && (
            <div className="mb-1">
              <div className="flex justify-between text-[9.5px] font-semibold text-cyan-300 mb-0.5">
                <span>🛡️ Giáp Nước</span>
                <span className="font-num">
                  {hud.v4WaterShield.toLocaleString('vi-VN')}/{hud.v4WaterMaxShield.toLocaleString('vi-VN')}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-teal-300 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.v4WaterShield / hud.v4WaterMaxShield) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Slim HP Bar */}
          <div className="mb-1">
            <div className="flex justify-between text-[10px] font-semibold text-emerald-300 mb-0.5">
              <span>HP</span>
              <span className="font-num">
                {hud.hp.toLocaleString('vi-VN')} / {hud.maxHp.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all duration-100" style={{ width: `${hpPct}%` }} />
            </div>
          </div>

          {/* Slim Energy Bar */}
          <div className="mb-1">
            <div className="flex justify-between text-[10px] font-semibold text-sky-300 mb-0.5">
              <span>Energy</span>
              <span className="font-num">
                {hud.energy.toLocaleString('vi-VN')} / {hud.maxEnergy.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
              <div className="h-full bg-sky-500 transition-all duration-100" style={{ width: `${enPct}%` }} />
            </div>
          </div>

          {/* Slim EXP Bar */}
          <div>
            <div className="flex justify-between text-[9.5px] font-semibold text-violet-300 mb-0.5">
              <span>EXP</span>
              <span className="font-num">
                {saveData.exp.toLocaleString('vi-VN')} / {maxExp.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-violet-500 transition-all duration-150" style={{ width: `${expPct}%` }} />
            </div>
          </div>

          {/* Ken Haki Dodge Charges */}
          {hud.kenActive && (
            <div className="mt-1.5 pt-1 border-t border-slate-800 flex items-center justify-between text-[10px]">
              <span className="font-bold text-cyan-300">Né (Ken)</span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: hud.maxKenDodges }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-3 h-1.5 rounded-sm ${idx < hud.kenDodges ? 'bg-cyan-400' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
