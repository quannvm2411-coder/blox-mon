import React from 'react';
import {
  Anchor,
  Backpack,
  BarChart3,
  Compass,
  Crosshair,
  Settings,
  Ship,
  Skull,
  Swords,
  Waves,
} from 'lucide-react';
import { FRUITS_2D, GUNS_2D, ISLANDS_2D, RACES_2D, WORLD_HALF_SIZE } from '../data/sea4Data';
import { HudSnapshot, SaveData2D, SkillKey } from '../types/game2d';

interface Hud2DProps {
  save: SaveData2D;
  hud: HudSnapshot;
  onSelectWeapon: (slot: 1 | 2) => void;
  onTriggerSkill: (key: SkillKey) => void;
  onTriggerRaceV3: () => void;
  onTogglePvp: () => void;
  onToggleBoat: () => void;
  onSummonSeaEvent: () => void;
  onExitRaid: () => void;
  onInteractNpc: () => void;
  onOpenStats: () => void;
  onOpenBackpack: () => void;
  onOpenMenu: () => void;
}

const CooldownCircleButton: React.FC<{
  hotkey: string;
  label: string;
  cd: number;
  maxCd: number;
  color: string;
  active?: boolean;
  onClick: () => void;
}> = ({ hotkey, label, cd, maxCd, color, active, onClick }) => {
  const frac = maxCd > 0 && cd > 0 ? Math.min(1, cd / maxCd) : 0;
  const radius = 22;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - frac);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-14 h-14 rounded-xl backdrop-blur-md border flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer ${
        active
          ? 'bg-amber-500/25 border-amber-300 shadow-lg'
          : cd > 0
            ? 'bg-slate-950/80 border-slate-700/70 text-slate-400'
            : 'bg-slate-900/80 border-slate-600/80 hover:border-white/70 text-white'
      }`}
    >
      {cd > 0 && (
        <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 56 56">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="rgba(15,23,42,0.75)"
            strokeWidth="4"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>
      )}
      <span className="font-display font-bold text-sm leading-none" style={{ color: cd > 0 ? '#cbd5e1' : color }}>
        {cd > 0 ? cd.toFixed(1) : hotkey}
      </span>
      <span className="text-[9px] text-slate-300 mt-1 max-w-[48px] truncate px-0.5">{label}</span>
    </button>
  );
};

export const Hud2D: React.FC<Hud2DProps> = ({
  save,
  hud,
  onSelectWeapon,
  onTriggerSkill,
  onTriggerRaceV3,
  onTogglePvp,
  onToggleBoat,
  onSummonSeaEvent,
  onExitRaid,
  onInteractNpc,
  onOpenStats,
  onOpenBackpack,
  onOpenMenu,
}) => {
  const fruit = FRUITS_2D[save.equippedFruit];
  const gun = GUNS_2D[save.equippedGun];
  const race = RACES_2D[save.race];

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const expPct = Math.max(0, Math.min(100, (save.exp / Math.max(1, save.maxExp)) * 100));

  const radarSize = 148;
  const toRadar = (wx: number, wy: number) => ({
    x: ((wx + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * radarSize,
    y: ((wy + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * radarSize,
  });
  const playerRadar = toRadar(hud.playerX, hud.playerY);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* TOP-LEFT: Profile, Faction, Currencies & Quick Actions */}
      <div className="fixed top-3 left-3 flex flex-col gap-2 max-w-[340px]">
        <div className="pointer-events-auto bg-slate-950/75 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                  save.faction === 'pirate'
                    ? 'bg-red-600/25 border-red-400/60 text-red-400'
                    : 'bg-sky-600/25 border-sky-400/60 text-sky-400'
                }`}
              >
                {save.faction === 'pirate' ? <Skull className="w-5 h-5" /> : <Anchor className="w-5 h-5" />}
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white leading-tight">
                  Lv. <span className="font-num text-amber-300">{save.level}</span> ·{' '}
                  {save.faction === 'pirate' ? 'Hải Tặc' : 'Hải Quân'}
                </div>
                <div className="text-[11px] font-num text-slate-300">
                  {save.faction === 'pirate'
                    ? `Bounty: ${save.bounty.toLocaleString()}`
                    : `Honor: ${save.honor.toLocaleString()}`}{' '}
                  · {race.name}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onTogglePvp}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                save.pvpEnabled
                  ? 'bg-rose-500/20 border-rose-400/70 text-rose-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              PvP: {save.pvpEnabled ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs font-num pt-1 border-t border-slate-800/80">
            <span className="text-emerald-400 font-bold">$ {save.beli.toLocaleString()} Beli</span>
            <span className="text-purple-300 font-bold">ƒ {save.fragments.toLocaleString()} Frag</span>
          </div>
        </div>

        {/* Quick Toolbar Buttons */}
        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={onOpenStats}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-md border border-slate-700/80 hover:border-amber-400 text-xs font-bold text-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
            Chỉ Số [M]
            {save.statPoints > 0 && (
              <span className="text-amber-300 font-num">({save.statPoints})</span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenBackpack}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-md border border-slate-700/80 hover:border-cyan-400 text-xs font-bold text-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Backpack className="w-3.5 h-3.5 text-cyan-400" />
            Balo [B]
          </button>
          <button
            type="button"
            onClick={onToggleBoat}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-md border border-slate-700/80 hover:border-sky-400 text-xs font-bold text-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Ship className="w-3.5 h-3.5 text-sky-400" />
            {hud.inBoat ? 'Rời Thuyền' : 'Gọi Thuyền'}
          </button>
          <button
            type="button"
            onClick={onSummonSeaEvent}
            className="px-2.5 py-1.5 rounded-lg bg-rose-950/80 backdrop-blur-md border border-rose-500/70 hover:bg-rose-900/90 text-xs font-bold text-rose-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Waves className="w-3.5 h-3.5 text-rose-300" />
            Triệu hồi Sea Event
          </button>
          <button
            type="button"
            onClick={onOpenMenu}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-md border border-slate-700/80 hover:border-white text-xs font-bold text-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-slate-300" />
            Menu [Esc]
          </button>
        </div>
      </div>

      {/* TOP-CENTER: 3 Sea Beast HP Bars / Boss Bar / Raid / Deep Sea Timer */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[min(480px,88vw)] flex flex-col items-center gap-2">
        <div className="bg-slate-950/75 backdrop-blur-md border border-slate-700/80 rounded-lg px-3.5 py-1 text-xs font-semibold text-slate-200 flex items-center gap-2">
          <Compass className="w-3.5 h-3.5 text-sky-400" />
          <span>{hud.currentAreaName}</span>
          {hud.shiftLock && (
            <>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300 inline-flex items-center gap-1">
                <Crosshair className="w-3 h-3" /> Shift-Lock
              </span>
            </>
          )}
        </div>

        {hud.seaDangerTimer > 0.4 && !hud.seaEventActive && (
          <div className="w-full bg-rose-950/85 backdrop-blur-md border border-rose-500/70 rounded-xl px-3.5 py-2">
            <div className="flex justify-between text-xs font-bold text-rose-200">
              <span>Vùng Biển Sâu Nguy Hiểm — Sắp Triệu Hồi 3 Sea Beast</span>
              <span className="font-num">{hud.seaDangerTimer.toFixed(1)}s / 25s</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-rose-500"
                style={{ width: `${Math.min(100, (hud.seaDangerTimer / 25) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {hud.seaBeasts.length > 0 && (
          <div className="w-full bg-slate-950/85 backdrop-blur-md border border-rose-500/80 rounded-xl p-2.5 space-y-1.5 shadow-2xl">
            <div className="text-xs font-display font-bold text-rose-300 text-center">
              SỰ KIỆN 3 SEA BEAST (TỔNG {hud.seaBeasts.reduce((a, b) => a + b.hp, 0).toLocaleString()} / 3.000.000 HP)
            </div>
            {hud.seaBeasts.map((sb) => (
              <div key={sb.id} className="space-y-0.5">
                <div className="flex justify-between text-[11px] font-bold text-sky-200">
                  <span>{sb.name}</span>
                  <span className="font-num">{sb.hp.toLocaleString()} / {sb.maxHp.toLocaleString()}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-cyan-300"
                    style={{ width: `${(sb.hp / sb.maxHp) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {hud.raid?.active && (
          <div className="pointer-events-auto w-full bg-slate-950/85 backdrop-blur-md border border-purple-400/80 rounded-xl px-4 py-2 flex items-center justify-between gap-3">
            <div className="text-xs font-bold text-purple-200">
              Raid {hud.raid.theme.toUpperCase()} · Đợt {hud.raid.wave}/{hud.raid.maxWaves} · Còn{' '}
              <span className="font-num text-amber-300">{hud.raid.enemiesLeft}</span> quái
            </div>
            <button
              type="button"
              onClick={onExitRaid}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-white cursor-pointer"
            >
              Thoát Raid
            </button>
          </div>
        )}

        {hud.activeBoss && !hud.seaEventActive && (
          <div className="w-full bg-slate-950/85 backdrop-blur-md border border-amber-400/70 rounded-xl px-3.5 py-2 shadow-xl">
            <div className="flex justify-between text-xs font-bold text-white">
              <span>{hud.activeBoss.name} (Lv. {hud.activeBoss.level})</span>
              <span className="font-num text-amber-300">
                {hud.activeBoss.hp.toLocaleString()} / {hud.activeBoss.maxHp.toLocaleString()}
              </span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-amber-400"
                style={{ width: `${(hud.activeBoss.hp / hud.activeBoss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Sea 4 Minimap + Active Quest Card */}
      <div className="fixed top-3 right-3 flex flex-col items-end gap-2">
        <div
          className="bg-slate-950/80 backdrop-blur-md border border-slate-700/80 rounded-xl p-1.5 shadow-xl"
          style={{ width: radarSize + 14 }}
        >
          <div
            className="relative rounded-lg bg-sky-950/90 overflow-hidden border border-slate-800"
            style={{ width: radarSize, height: radarSize }}
          >
            {ISLANDS_2D.map((isl) => {
              const p = toRadar(isl.x, isl.y);
              const r = Math.max(6, (isl.radius / (WORLD_HALF_SIZE * 2)) * radarSize);
              const locked = isl.id === 'laugh_tale' && !save.laughTaleUnlocked;
              return (
                <div
                  key={isl.id}
                  className="absolute rounded-full border"
                  style={{
                    left: p.x - r,
                    top: p.y - r,
                    width: r * 2,
                    height: r * 2,
                    backgroundColor: locked ? 'rgba(239,68,68,0.22)' : `${isl.themeColor}44`,
                    borderColor: locked ? '#ef4444' : isl.themeColor,
                  }}
                />
              );
            })}
            {hud.radarEntities.map((ent, idx) => {
              const p = toRadar(ent.x, ent.y);
              return (
                <div
                  key={idx}
                  className="absolute rounded-full"
                  style={{
                    left: p.x - (ent.kind === 'seabeast' ? 3 : 2),
                    top: p.y - (ent.kind === 'seabeast' ? 3 : 2),
                    width: ent.kind === 'seabeast' ? 6 : 4,
                    height: ent.kind === 'seabeast' ? 6 : 4,
                    backgroundColor: ent.color,
                  }}
                />
              );
            })}
            <div
              className="absolute w-2.5 h-2.5 rounded-full bg-white border border-slate-950"
              style={{ left: playerRadar.x - 5, top: playerRadar.y - 5 }}
            />
          </div>
          <div className="text-[10px] text-center text-slate-300 font-semibold mt-1">
            Bản Đồ Sea 4 {save.laughTaleUnlocked ? '· Laugh Tale Mở' : '· Laugh Tale Khóa'}
          </div>
        </div>

        {save.activeQuest && (
          <div className="w-[210px] bg-slate-950/80 backdrop-blur-md border border-amber-400/60 rounded-xl p-2.5 text-xs shadow-lg">
            <div className="font-bold text-amber-300">{save.activeQuest.title}</div>
            <div className="text-slate-200 mt-1 flex justify-between">
              <span>{save.activeQuest.enemyName}</span>
              <span className="font-num font-bold">
                {save.activeQuest.progress}/{save.activeQuest.targetCount}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-amber-400"
                style={{
                  width: `${Math.min(100, (save.activeQuest.progress / save.activeQuest.targetCount) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* NPC INTERACT PROMPT */}
      {hud.nearbyNpc && (
        <div className="fixed bottom-44 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onInteractNpc}
            className="px-4 py-2 rounded-xl bg-slate-950/90 backdrop-blur-md border border-amber-400 text-xs font-bold text-white shadow-xl hover:bg-slate-900 cursor-pointer"
          >
            Bấm <span className="text-amber-300 font-num">[E]</span> nói chuyện với{' '}
            <span className="text-amber-200">{hud.nearbyNpc.name}</span>
          </button>
        </div>
      )}

      {/* BOTTOM-CENTER: HP, Energy, Fury/Tails Meter, Weapon Hotbar, Skills + Cooldown Rings, EXP Bar */}
      <div className="fixed bottom-0 inset-x-0 flex flex-col items-center gap-2 pb-2 px-3">
        {/* Fury / Kitsune 3-Tail Meter */}
        {(save.equippedFruit === 'leopard' || save.equippedFruit === 'kitsune') && (
          <div className="w-[min(340px,80vw)] bg-slate-950/80 backdrop-blur-md border border-slate-700/80 rounded-lg px-3 py-1.5">
            <div className="flex justify-between text-[11px] font-bold">
              <span className={save.equippedFruit === 'leopard' ? 'text-orange-300' : 'text-cyan-300'}>
                {save.equippedFruit === 'leopard'
                  ? 'Thanh Nộ Báo Đốm (Fury)'
                  : `Thanh Nộ Cửu Vĩ (${Math.floor(hud.furyMeter / 33.3)}/3 Đuôi)`}
              </span>
              <span className="font-num text-white">{Math.floor(hud.furyMeter)}%</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-900 overflow-hidden flex gap-0.5">
              {save.equippedFruit === 'kitsune' ? (
                [0, 1, 2].map((seg) => {
                  const segPct = Math.max(0, Math.min(100, ((hud.furyMeter - seg * 33.33) / 33.33) * 100));
                  return (
                    <div key={seg} className="flex-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-400" style={{ width: `${segPct}%` }} />
                    </div>
                  );
                })
              ) : (
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-red-500"
                  style={{ width: `${hud.furyMeter}%` }}
                />
              )}
            </div>
          </div>
        )}

        {/* HP & Energy + Hotbar + Skills */}
        <div className="pointer-events-auto flex flex-col md:flex-row items-center gap-2.5 bg-slate-950/75 backdrop-blur-md border border-slate-700/80 rounded-2xl px-3.5 py-2.5 shadow-2xl">
          {/* HP & Energy */}
          <div className="w-52 space-y-1.5">
            <div>
              <div className="flex justify-between text-[11px] font-bold text-rose-200">
                <span>HP</span>
                <span className="font-num">{hud.hp.toLocaleString()} / {hud.maxHp.toLocaleString()}</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-lime-400"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-bold text-sky-200">
                <span>Energy</span>
                <span className="font-num">{hud.energy.toLocaleString()} / {hud.maxEnergy.toLocaleString()}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-cyan-300"
                  style={{ width: `${enPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Weapon Switcher [1] Fruit / [2] Gun */}
          <div className="flex items-center gap-1.5 border-x border-slate-800 px-2.5">
            <button
              type="button"
              onClick={() => onSelectWeapon(1)}
              className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                hud.weaponSlot === 1
                  ? 'bg-amber-500/20 border-amber-400 text-white'
                  : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="text-[10px] font-num text-amber-300">[1] Trái Ác Quỷ</div>
              <div className="text-xs font-bold truncate max-w-[92px]">{fruit.name}</div>
            </button>
            <button
              type="button"
              onClick={() => onSelectWeapon(2)}
              className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                hud.weaponSlot === 2
                  ? 'bg-teal-500/20 border-teal-400 text-white'
                  : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="text-[10px] font-num text-teal-300">[2] Súng</div>
              <div className="text-xs font-bold truncate max-w-[92px] inline-flex items-center gap-1">
                <Swords className="w-3 h-3" /> {gun.name}
              </div>
            </button>
          </div>

          {/* Active Skills with Circular Countdown Rings */}
          <div className="flex items-center gap-1.5">
            {hud.weaponSlot === 1
              ? fruit.skills.map((s) => (
                  <CooldownCircleButton
                    key={s.key}
                    hotkey={s.key}
                    label={s.name}
                    cd={hud.skillCooldowns[s.key]}
                    maxCd={hud.skillMaxCooldowns[s.key]}
                    color={fruit.glowColor}
                    active={
                      s.key === 'V' &&
                      (hud.isLeopardForm || hud.isKitsuneForm || hud.isBuddhaForm)
                    }
                    onClick={() => onTriggerSkill(s.key)}
                  />
                ))
              : gun.skills.map((s) => (
                  <CooldownCircleButton
                    key={s.key}
                    hotkey={s.key}
                    label={s.name}
                    cd={hud.gunCooldowns[s.key]}
                    maxCd={hud.gunMaxCooldowns[s.key]}
                    color={gun.glowColor}
                    onClick={() => onTriggerSkill(s.key)}
                  />
                ))}

            <CooldownCircleButton
              hotkey="T"
              label={race.v3SkillName}
              cd={hud.raceV3Cooldown}
              maxCd={hud.raceV3MaxCooldown}
              color={race.glowColor}
              active={hud.raceV3ActiveRemaining > 0}
              onClick={onTriggerRaceV3}
            />
          </div>
        </div>

        {/* Bottom EXP Bar */}
        <div className="w-[min(780px,94vw)] bg-slate-950/80 backdrop-blur-md border border-slate-800 rounded-full px-3 py-1 flex items-center gap-3">
          <span className="text-[11px] font-num font-bold text-amber-300 whitespace-nowrap">
            LV. {save.level}
          </span>
          <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-200"
              style={{ width: `${expPct}%` }}
            />
          </div>
          <span className="text-[11px] font-num text-slate-300 whitespace-nowrap">
            {save.level >= 3000 ? 'MAX LEVEL' : `${save.exp.toLocaleString()} / ${save.maxExp.toLocaleString()} EXP`}
          </span>
        </div>
      </div>
    </div>
  );
};
