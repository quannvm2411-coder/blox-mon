import React, { useState } from 'react';
import { Anchor, Compass, Play, Shield, Sparkles, Swords } from 'lucide-react';
import { FACTIONS, RACE_LIST } from '../data/gameData';
import { Faction, RaceId } from '../types/game';

interface StartMenuModalProps {
  initialFaction: Faction;
  initialRace: RaceId;
  onStartGame: (faction: Faction, race: RaceId) => void;
}

export const StartMenuModal: React.FC<StartMenuModalProps> = ({
  initialFaction,
  initialRace,
  onStartGame,
}) => {
  const [selectedFaction, setSelectedFaction] = useState<Faction>(initialFaction);
  const [selectedRace, setSelectedRace] = useState<RaceId>(initialRace);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4">
      <div className="w-full max-w-4xl bg-slate-900 border-2 border-amber-400/70 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/70 flex items-center justify-center">
              <Compass className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
                BLOX SEAS 3D — SEA 4: KỶ NGUYÊN MỚI
              </h1>
              <p className="text-xs text-slate-300">
                Khởi đầu <b className="text-amber-300">Hai Bàn Tay Trắng</b> từ Đảo Khởi Đầu Sea 1 · Tộc cấp <b className="text-cyan-300">V1</b>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-num font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300">
              Lv.1 Khởi Đầu (0 EXP)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
              $0 Beli · ƒ 0 Fragments
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/50 text-rose-200">
              Đấm Tay Cơ Bản · Tự Cày Trái / Súng / Võ V2 / Kiếm / Tộc V2→V4
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-5">
          {/* 1. Choose Faction */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2.5 flex items-center gap-1.5">
              <Swords className="w-4 h-4" />
              <span>1. Chọn Phe Gia Nhập</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['pirates', 'marines'] as const).map((fid) => {
                const fac = FACTIONS[fid];
                const active = selectedFaction === fid;
                const isPirates = fid === 'pirates';
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => setSelectedFaction(fid)}
                    className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? isPirates
                          ? 'bg-red-950/60 border-red-400 shadow-lg'
                          : 'bg-sky-950/60 border-sky-400 shadow-lg'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {isPirates ? (
                          <Swords className="w-5 h-5 text-red-400" />
                        ) : (
                          <Anchor className="w-5 h-5 text-sky-400" />
                        )}
                        <div>
                          <div className="font-display font-bold text-base text-white">{fac.name}</div>
                          <div className="text-xs text-slate-400">{fac.subtitle}</div>
                        </div>
                      </div>
                      {active && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            isPirates ? 'bg-red-500 text-white' : 'bg-sky-500 text-slate-950'
                          }`}
                        >
                          Đã Chọn
                        </span>
                      )}
                    </div>
                    <div
                      className="mt-2.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800"
                      style={{ color: fac.borderColor }}
                    >
                      Buff Phe: {fac.buffText}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Choose Starting Race V1 */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>2. Chọn Chủng Tộc Khởi Đầu (Tộc V1 — Tiến hóa lên V2 → V3 → V4 qua Nhiệm Vụ)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {RACE_LIST.map((race) => {
                const active = selectedRace === race.id;
                return (
                  <button
                    key={race.id}
                    type="button"
                    onClick={() => setSelectedRace(race.id)}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-slate-800/90 border-amber-400 shadow-lg'
                        : 'bg-slate-950/85 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{race.icon}</span>
                          <span className="font-display font-bold text-sm" style={{ color: race.color }}>
                            {race.vietnameseName}
                          </span>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                            Chọn
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-2 leading-relaxed">
                        <b className="text-slate-100">Nội tại:</b> {race.passiveDesc}
                      </p>
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-800 text-[11px] text-amber-200 leading-relaxed">
                      <b>[T] {race.activeName}:</b> {race.activeDesc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Launch CTA */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Xuất phát với <b className="text-white">Đấm Tay Cơ Bản [1]</b> tại Đảo Khởi Đầu · Săn quái Lv.1, gom Beli quay <b className="text-white">Trái Ác Quỷ</b>, tìm <b className="text-white">3 Hoa Cổ</b> lên <b className="text-white">Tộc V2→V4</b>!
            </span>
          </div>
          <button
            type="button"
            onClick={() => onStartGame(selectedFaction, selectedRace)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-400 hover:via-orange-400 hover:to-red-400 text-slate-950 font-display font-extrabold text-sm shadow-xl cursor-pointer transition-transform active:scale-95"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Bắt Đầu Chơi Sea 4</span>
          </button>
        </div>
      </div>
    </div>
  );
};
