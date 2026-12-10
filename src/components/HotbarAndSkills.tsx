import React from 'react';
import { Backpack, BarChart3, Crosshair, Flame, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import {
  FRUITS,
  GOMU_GEAR_META,
  GUNS,
  MELEES,
  RACES,
  SWORDS,
  V4_RACE_META,
  getGomuSkillsForGear,
} from '../data/gameData';
import { GameHudState, HotbarSlot, MasteryKey, SaveData, SkillDef, SkillKey } from '../types/game';

interface HotbarAndSkillsProps {
  saveData: SaveData;
  hud: GameHudState;
  hotbarSlot: HotbarSlot;
  onSelectSlot: (slot: HotbarSlot) => void;
  onTriggerSkill: (key: SkillKey) => void;
  onTriggerRaceSkill: () => void;
  onTriggerRaceV4: () => void;
  onToggleBuso: () => void;
  onToggleKen: () => void;
  onOpenInventory: () => void;
  onOpenStats: () => void;
}

const RING_RADIUS = 11;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const HotbarAndSkills: React.FC<HotbarAndSkillsProps> = ({
  saveData,
  hud,
  hotbarSlot,
  onSelectSlot,
  onTriggerSkill,
  onTriggerRaceSkill,
  onTriggerRaceV4,
  onToggleBuso,
  onToggleKen,
  onOpenInventory,
  onOpenStats,
}) => {
  const activeRace = RACES[saveData.race];
  const v4Meta = V4_RACE_META[saveData.race];
  const equippedGun = saveData.equippedGun ? GUNS[saveData.equippedGun] : null;
  const equippedMelee = saveData.equippedMelee ? MELEES[saveData.equippedMelee] : null;
  const equippedSword = saveData.equippedSword ? SWORDS[saveData.equippedSword] : null;
  const equippedFruitId = saveData.equippedFruit;
  const isGomu = equippedFruitId === 'gomu';
  const gearMeta = GOMU_GEAR_META[hud.gomuGear];

  let activeKey: MasteryKey = equippedFruitId ?? 'basic_combat';
  let activeTitle = '🥊 Đấm Tay Cơ Bản (Basic Combat)';
  let activeSkills: SkillDef[] = [];

  if (hotbarSlot === 1) {
    if (equippedFruitId) {
      const fruitDef = FRUITS[equippedFruitId];
      activeKey = equippedFruitId;
      activeTitle = isGomu
        ? `${fruitDef.vietnameseName} · ${gearMeta.shortName}`
        : `${fruitDef.icon} ${fruitDef.vietnameseName}`;
      activeSkills = isGomu ? getGomuSkillsForGear(hud.gomuGear) : fruitDef.skills;
    } else {
      activeKey = 'basic_combat';
      activeTitle = '🥊 Đấm Tay Cơ Bản (Combo 4 Đòn M1)';
      activeSkills = [];
    }
  } else if (hotbarSlot === 2) {
    if (equippedGun) {
      activeKey = equippedGun.id;
      activeTitle = `${equippedGun.name} (${equippedGun.vietnameseName})`;
      activeSkills = equippedGun.skills;
    } else {
      activeKey = 'basic_combat';
      activeTitle = 'Chưa sở hữu Súng (Gặp Thợ Súng)';
      activeSkills = [];
    }
  } else if (hotbarSlot === 3) {
    if (equippedMelee) {
      activeKey = equippedMelee.id;
      activeTitle = `🥊 ${equippedMelee.name}`;
      activeSkills = equippedMelee.skills;
    } else {
      activeTitle = 'Chưa mở khóa Võ Thuật V2';
      activeSkills = [];
    }
  } else {
    if (equippedSword) {
      activeKey = equippedSword.id;
      activeTitle = `⚔️ ${equippedSword.name}`;
      activeSkills = equippedSword.skills;
    } else {
      activeTitle = 'Chưa sở hữu Kiếm Huyền Thoại';
      activeSkills = [];
    }
  }

  const mastery = saveData.mastery[activeKey] ?? { level: 1, exp: 0, maxExp: 100 };
  const masteryPct = Math.min(100, (mastery.exp / (mastery.maxExp || 1)) * 100);

  const raceCd = hud.raceCooldown ?? 0;
  const raceMaxCd = hud.raceMaxCooldown || activeRace.cooldown || 20;
  const raceOnCd = raceCd > 0.05;
  const raceActive = hud.raceActiveRemaining > 0.05;
  const raceRingOffset = RING_CIRCUMFERENCE * (1 - Math.min(1, raceCd / raceMaxCd));

  const v4FuryRatio = Math.max(0, Math.min(1, hud.v4Fury / (hud.v4MaxFury || 100)));
  const v4Ready = hud.v4Unlocked && v4FuryRatio >= 0.999 && hud.v4ActiveRemaining <= 0.05;
  const v4Active = hud.v4ActiveRemaining > 0.05;
  const v4RingOffset = RING_CIRCUMFERENCE * (1 - v4FuryRatio);
  const isGear404 = hotbarSlot === 1 && isGomu && hud.gomuGear === 404;
  const isSecretGear6 = hotbarSlot === 1 && isGomu && hud.gomuGear === 6;
  const isNikaGear5 = hotbarSlot === 1 && isGomu && hud.gomuGear === 5;
  const isGear4 = hotbarSlot === 1 && isGomu && hud.gomuGear === 4;
  const isSahur = hotbarSlot === 1 && equippedFruitId === 'sahur';
  const isSaitamaSerious = hotbarSlot === 1 && equippedFruitId === 'saitama' && hud.saitamaSeriousMode;
  const isEightSkills = activeSkills.length > 5;
  const titleColor =
    hotbarSlot === 1
      ? isGomu
        ? gearMeta.color
        : equippedFruitId
          ? FRUITS[equippedFruitId].color
          : '#ffffff'
      : hotbarSlot === 2
        ? equippedGun?.color ?? '#94a3b8'
        : hotbarSlot === 3
          ? equippedMelee?.color ?? '#94a3b8'
          : equippedSword?.color ?? '#94a3b8';

  return (
    <div className="fixed bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 pointer-events-auto scale-[0.72] sm:scale-[0.80] origin-bottom">
      {/* Slim Active Weapon Mastery & Skill Cards */}
      <div className="flex flex-col items-center gap-1">
        <div className="flex items-center gap-2 bg-slate-950/88 border border-slate-700/80 rounded-md px-2.5 py-0.5 text-[10.5px]">
          <span className="font-bold whitespace-nowrap" style={{ color: titleColor }}>
            {activeTitle}
            {isSaitamaSerious ? ' · SERIOUS (+350%)' : ''}
            {isSahur && hud.sahurAwakened ? ' · THẦN TRỐNG 4X' : ''}
          </span>
          <span className="text-slate-500">·</span>
          <span className="font-num font-bold text-amber-300 whitespace-nowrap">Lv.{mastery.level}</span>
          <div className="w-16 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-amber-400" style={{ width: `${masteryPct}%` }} />
          </div>
        </div>

        {activeSkills.length > 0 && (
          <div className="flex items-center justify-center gap-1 max-w-[96vw] flex-wrap sm:flex-nowrap">
            {activeSkills.map((sk) => {
              const unlocked = mastery.level >= sk.requiredMastery;
              const cd = hud.skillCooldowns[sk.key] ?? 0;
              const maxCd = hud.skillMaxCooldowns[sk.key] || sk.cooldown || 1;
              const onCd = cd > 0.05;
              const ratio = Math.min(1, Math.max(0, cd / maxCd));
              const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);

              return (
                <button
                  key={sk.key}
                  type="button"
                  onClick={() => onTriggerSkill(sk.key)}
                  title={`${sk.name} — ${sk.description} (Mastery Lv.${sk.requiredMastery})`}
                  className={`relative ${
                    isEightSkills ? 'w-[76px] sm:w-[86px]' : 'w-[92px]'
                  } px-1.5 py-1 rounded-md border text-left transition-all cursor-pointer overflow-hidden ${
                    !unlocked
                      ? 'bg-slate-950/85 border-slate-800 text-slate-500'
                      : onCd
                        ? 'bg-slate-900/95 border-slate-600 text-slate-300'
                        : isSahur
                          ? 'bg-amber-950/92 hover:bg-amber-900/90 border-amber-400 text-amber-50 active:scale-95'
                          : isGear404
                            ? 'bg-[#030712]/95 hover:bg-slate-900 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.45)] active:scale-95'
                            : isSaitamaSerious
                              ? 'bg-slate-950/95 hover:bg-rose-950/80 border-rose-400 text-white active:scale-95'
                              : isSecretGear6
                                ? 'bg-slate-950/95 hover:bg-violet-950/80 border-violet-300/90 text-violet-50 shadow-[0_0_8px_rgba(214,188,250,0.28)] active:scale-95'
                                : isNikaGear5
                                  ? 'bg-slate-950/92 hover:bg-slate-900 border-amber-200/85 text-white active:scale-95'
                                  : isGear4
                                    ? 'bg-slate-950/92 hover:bg-slate-900 border-red-400/85 text-white active:scale-95'
                                    : 'bg-slate-950/92 hover:bg-slate-900 border-sky-500/70 text-white active:scale-95'
                  }`}
                >
                  {onCd && unlocked && (
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-slate-950/75 pointer-events-none"
                      style={{ height: `${ratio * 100}%` }}
                    />
                  )}
                  <div className="relative flex items-center justify-between gap-1">
                    {/* Compact SVG Radial Cooldown Ring */}
                    <div className="relative w-5 h-5 flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5 -rotate-90" viewBox="0 0 28 28">
                        <circle
                          cx="14"
                          cy="14"
                          r={RING_RADIUS}
                          fill="none"
                          stroke="#1e293b"
                          strokeWidth="2.6"
                        />
                        <circle
                          cx="14"
                          cy="14"
                          r={RING_RADIUS}
                          fill="none"
                          stroke={
                            onCd
                              ? '#38bdf8'
                              : isGear404
                                ? '#00f0ff'
                                : isSahur
                                  ? '#facc15'
                                  : isSaitamaSerious
                                    ? '#f43f5e'
                                    : isSecretGear6
                                      ? '#d6bcfa'
                                      : isNikaGear5
                                        ? '#fef08a'
                                        : isGear4
                                          ? '#ef4444'
                                          : '#f59e0b'
                          }
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeDasharray={RING_CIRCUMFERENCE}
                          strokeDashoffset={onCd ? dashOffset : 0}
                        />
                      </svg>
                      <span className="absolute font-num font-extrabold text-[9.5px] text-amber-300">
                        {sk.key}
                      </span>
                    </div>

                    {!unlocked ? (
                      <span className="font-num text-[9px] text-rose-400 whitespace-nowrap">Lv.{sk.requiredMastery}</span>
                    ) : onCd ? (
                      <span className="font-num text-[9.5px] font-bold text-sky-300 whitespace-nowrap">{cd.toFixed(1)}s</span>
                    ) : (
                      <span className="font-num text-[9px] text-sky-300 whitespace-nowrap">
                        {isGomu && sk.key === 'V'
                          ? hud.gomuGear === 6
                            ? 'STORM'
                            : `G${hud.gomuGear}`
                          : `${sk.energyCost} EN`}
                      </span>
                    )}
                  </div>
                  <div className="relative text-[9.5px] font-semibold truncate leading-tight mt-0.5">
                    {sk.name}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Slim Bottom Hotbar Row */}
      <div className="flex items-center gap-1 bg-slate-950/92 border border-slate-700/80 rounded-lg p-1 shadow-xl">
        <button
          type="button"
          onClick={() => onSelectSlot(1)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hotbarSlot === 1
              ? 'bg-rose-500/25 border-rose-400 text-rose-100'
              : 'bg-slate-900/85 border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <span className="font-num bg-slate-800 text-white px-1 py-0.2 rounded text-[10px]">1</span>
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <span>
            {equippedFruitId
              ? isGomu
                ? `${FRUITS[equippedFruitId].name} · G${hud.gomuGear}`
                : `${FRUITS[equippedFruitId].icon} ${FRUITS[equippedFruitId].name}`
              : '🥊 Đấm Tay'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSlot(2)}
          title={equippedGun ? `${equippedGun.name} — Phím [2]` : 'Súng [2] — Mua tại Thợ Súng (Đảo Trung Tâm)'}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hotbarSlot === 2
              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
              : 'bg-slate-900/85 border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <span className="font-num bg-slate-800 text-white px-1 py-0.2 rounded text-[10px]">2</span>
          <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
          <span>{equippedGun ? equippedGun.name : 'Súng'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSlot(3)}
          title={equippedMelee ? `${equippedMelee.name} — Phím [3]` : 'Võ Thuật V2 [3] — Chưa mở khóa'}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hotbarSlot === 3
              ? 'bg-amber-500/25 border-amber-400 text-amber-100'
              : 'bg-slate-900/85 border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <span className="font-num bg-slate-800 text-white px-1 py-0.2 rounded text-[10px]">3</span>
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>{equippedMelee ? equippedMelee.name.split(' (')[0] : 'Võ V2'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSlot(4)}
          title={equippedSword ? `${equippedSword.name} — Phím [4]` : 'Kiếm Huyền Thoại [4] — Chưa sở hữu'}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hotbarSlot === 4
              ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
              : 'bg-slate-900/85 border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <span className="font-num bg-slate-800 text-white px-1 py-0.2 rounded text-[10px]">4</span>
          <Swords className="w-3.5 h-3.5 text-fuchsia-400" />
          <span>{equippedSword ? equippedSword.name.split(' (')[0] : 'Kiếm'}</span>
        </button>

        <button
          type="button"
          onClick={onTriggerRaceSkill}
          title={
            hud.raceTier >= 3
              ? `[T] ${activeRace.vietnameseName} V${hud.raceTier} — ${activeRace.activeName}: ${activeRace.activeDesc}`
              : `Tộc ${activeRace.name} (Hiện V${hud.raceTier}) — Cần tiến hóa lên Tộc V3 tại Alchemist Arowe để mở khóa [T]!`
          }
          className={`relative flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hud.raceTier < 3
              ? 'bg-slate-900/80 border-slate-800 text-slate-500 hover:bg-slate-800'
              : raceActive
                ? 'bg-amber-500/30 border-amber-300 text-amber-100'
                : raceOnCd
                  ? 'bg-slate-900/90 border-slate-700 text-slate-400'
                  : 'bg-slate-900/90 border-cyan-400/70 text-cyan-100 hover:bg-slate-800'
          }`}
        >
          <div className="relative w-5 h-5 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 -rotate-90" viewBox="0 0 28 28">
              <circle cx="14" cy="14" r={RING_RADIUS} fill="none" stroke="#1e293b" strokeWidth="2.5" />
              <circle
                cx="14"
                cy="14"
                r={RING_RADIUS}
                fill="none"
                stroke={hud.raceTier < 3 ? '#475569' : raceActive ? '#facc15' : raceOnCd ? '#38bdf8' : activeRace.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={hud.raceTier < 3 ? RING_CIRCUMFERENCE : raceOnCd ? raceRingOffset : 0}
              />
            </svg>
            <span className="absolute font-num text-[9px] font-extrabold text-white">T</span>
          </div>
          <span>
            {hud.raceTier < 3
              ? `🔒 ${activeRace.icon} V${hud.raceTier}`
              : `${activeRace.icon} ${
                  raceActive
                    ? `${hud.raceActiveRemaining.toFixed(1)}s`
                    : raceOnCd
                      ? `${raceCd.toFixed(1)}s`
                      : `${activeRace.name} V${hud.raceTier}`
                }`}
          </span>
        </button>

        <button
          type="button"
          onClick={onTriggerRaceV4}
          title={
            hud.v4Unlocked
              ? `[Y] ${v4Meta.title} (${v4Meta.badge}): ${v4Meta.summary}`
              : 'Thức Tỉnh Tộc V4 (Phím Y) — Gặp Đại Pháp Sư Cổ Đại ở Đỉnh Đền Cổ Thần để mở khóa!'
          }
          className={`relative flex flex-col justify-center px-2 py-0.5 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap overflow-hidden ${
            !hud.v4Unlocked
              ? 'bg-slate-900/80 border-slate-800 text-slate-500 hover:bg-slate-800'
              : v4Active
                ? 'bg-amber-500/30 border-yellow-300 text-yellow-100'
                : v4Ready
                  ? 'bg-purple-600/35 border-amber-300 text-amber-100'
                  : 'bg-slate-900/90 border-purple-500/60 text-purple-100 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center gap-1">
            <div className="relative w-5 h-5 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 -rotate-90" viewBox="0 0 28 28">
                <circle cx="14" cy="14" r={RING_RADIUS} fill="none" stroke="#1e293b" strokeWidth="2.5" />
                <circle
                  cx="14"
                  cy="14"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={!hud.v4Unlocked ? '#475569' : v4Active ? '#fef08a' : v4Meta.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={v4Active ? 0 : v4RingOffset}
                />
              </svg>
              <span className="absolute font-num text-[9px] font-extrabold text-amber-200">Y</span>
            </div>
            <span>
              {!hud.v4Unlocked
                ? '🔒 V4'
                : v4Active
                  ? `🌟 ${hud.v4ActiveRemaining.toFixed(1)}s`
                  : v4Ready
                    ? '⚡ V4 [Y]'
                    : `Nộ ${Math.round(v4FuryRatio * 100)}%`}
            </span>
          </div>
          {hud.v4Unlocked && (
            <div className="w-full h-0.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${v4Active ? Math.min(100, (hud.v4ActiveRemaining / 25) * 100) : v4FuryRatio * 100}%`,
                  backgroundColor: v4Active ? '#fde047' : v4Meta.color,
                }}
              />
            </div>
          )}
        </button>

        <div className="w-px h-5 bg-slate-700 mx-0.5" />

        <button
          type="button"
          onClick={onToggleBuso}
          title="Haki Vũ Trang (Phím J): +35% sát thương"
          className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hud.busoActive
              ? 'bg-purple-600/35 border-purple-400 text-purple-100'
              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-purple-400" />
          <span>Buso [J]</span>
        </button>

        <button
          type="button"
          onClick={onToggleKen}
          title="Haki Quan Sát (Phím K): Tự động né 3 đòn đánh"
          className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            hud.kenActive
              ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Ken [K]</span>
        </button>

        <button
          type="button"
          onClick={onOpenInventory}
          className="flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-bold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Backpack className="w-3.5 h-3.5 text-amber-300" />
          <span>Balo [B]</span>
        </button>

        <button
          type="button"
          onClick={onOpenStats}
          className="relative flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-bold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BarChart3 className="w-3.5 h-3.5 text-emerald-300" />
          <span>Chỉ Số [M]</span>
          {saveData.statPoints > 0 && (
            <span className="ml-0.5 bg-amber-400 text-slate-950 font-num text-[9.5px] font-extrabold px-1 rounded">
              {saveData.statPoints}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
