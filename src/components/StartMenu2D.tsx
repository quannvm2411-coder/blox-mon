import React, { useState } from 'react';
import { Anchor, Play, Shield, Skull, Swords, Zap } from 'lucide-react';
import { RACE_LIST_2D } from '../data/sea4Data';
import { Faction, RaceId } from '../types/game2d';

interface StartMenu2DProps {
  initialFaction: Faction;
  initialRace: RaceId;
  hasExistingSave: boolean;
  level: number;
  onStart: (faction: Faction, race: RaceId) => void;
}

export const StartMenu2D: React.FC<StartMenu2DProps> = ({
  initialFaction,
  initialRace,
  hasExistingSave,
  level,
  onStart,
}) => {
  const [faction, setFaction] = useState<Faction>(initialFaction);
  const [race, setRace] = useState<RaceId>(initialRace);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900/95 border border-slate-700/80 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">
              Blox Seas 2D — Sea 4 Overhaul
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Mở khóa sẵn toàn bộ tính năng · Khởi đầu Lv. {hasExistingSave ? level : 1000} · 4 Trái Ác Quỷ · 3 Súng · 5 Tộc V3
            </p>
          </div>
          <div className="text-xs font-num text-amber-300 whitespace-nowrap">
            1.000.000 Beli · 10.000 Fragments · 3.000 Stat Points
          </div>
        </div>

        {/* Step 1: Faction Selection */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wide">
            1. Chọn Phe Phái (Bắt Buộc)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setFaction('pirate')}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                faction === 'pirate'
                  ? 'bg-red-950/60 border-red-400 shadow-lg'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-red-600/25 border border-red-500/50 flex items-center justify-center">
                    <Skull className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-lg text-white">Hải Tặc (Pirates)</div>
                    <div className="text-xs text-red-300 font-semibold">+15% Toàn Bộ Sát Thương</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-300">
                  {faction === 'pirate' ? 'Đang chọn ✓' : 'Chọn'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                Tích lũy điểm Bounty khi hạ Boss và kẻ địch. Lối chơi công kích mạnh mẽ vượt mọi đảo Sea 4.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setFaction('marine')}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                faction === 'marine'
                  ? 'bg-sky-950/60 border-sky-400 shadow-lg'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-sky-600/25 border border-sky-500/50 flex items-center justify-center">
                    <Anchor className="w-5 h-5 text-sky-400" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-lg text-white">Hải Quân (Marines)</div>
                    <div className="text-xs text-sky-300 font-semibold">-15% Sát Thương Nhận · +10% Tốc Chạy</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-300">
                  {faction === 'marine' ? 'Đang chọn ✓' : 'Chọn'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                Tích lũy điểm Honor khi bảo vệ trật tự biển cả. Không gây sát thương lên đồng đội Hải Quân.
              </p>
            </button>
          </div>
        </div>

        {/* Step 2: Race V3 Selection */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wide">
            2. Chọn Tộc V3 (Mở Khóa Sẵn — Kích Hoạt Phím [T])
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {RACE_LIST_2D.map((r) => {
              const selected = race === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRace(r.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                    selected
                      ? 'bg-slate-800 border-amber-400 shadow-md'
                      : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm" style={{ color: r.glowColor }}>
                      {r.name}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">{r.passiveBonus}</p>
                  </div>
                  <div className="text-[11px] text-amber-200/90 mt-2 pt-2 border-t border-slate-800/80 leading-snug">
                    {r.v3Bonus}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick controls summary & Start button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-amber-400" /> WASD + Chuột Trái M1 + [Z X C V F]
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-cyan-400" /> [T] Tộc V3 · [1/2] Trái/Súng · [B] Balo
            </span>
            <span className="inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-emerald-400" /> [M] Stats · [Shift] Shift-Lock · [Esc] Menu
            </span>
          </div>
          <button
            type="button"
            onClick={() => onStart(faction, race)}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            {hasExistingSave ? 'Tiếp Tục Chơi Sea 4' : 'Vào Biển Sea 4 Ngay'}
          </button>
        </div>
      </div>
    </div>
  );
};
