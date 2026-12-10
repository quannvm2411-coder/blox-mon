import React, { useEffect, useState } from 'react';
import { TerminalHackTarget } from '../types/game';

interface TerminalHackerModalProps {
  target: TerminalHackTarget;
  onExecuteCommand: (cmd: 'hp99' | 'lock15' | 'convert' | 'delete') => void;
  onClose: () => void;
}

export const TerminalHackerModal: React.FC<TerminalHackerModalProps> = ({
  target,
  onExecuteCommand,
  onClose,
}) => {
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    '> INITIALIZING HACK_KERNEL_404...',
    `> TARGET DETECTED: [${target.id.toUpperCase()}] :: ${target.name}`,
    `> TARGET TYPE: ${target.kind.toUpperCase()} | INTEGRITY: ${target.hp.toLocaleString()} / ${target.maxHp.toLocaleString()}`,
    target.isKraken
      ? '> ⚠️ WARNING: QUANTUM FIREWALL DETECTED ON KRAKEN ENTITY! RESTRICTING DESTRUCTIVE COMMANDS.'
      : '> READY FOR OVERRIDE INJECTION. SELECT ROOT COMMAND:',
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '1' && !target.isKraken) {
        onExecuteCommand('hp99');
      } else if (e.key === '2') {
        onExecuteCommand('lock15');
      } else if (e.key === '3' && !target.isKraken) {
        onExecuteCommand('convert');
      } else if (e.key === '4' && !target.isKraken) {
        onExecuteCommand('delete');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onExecuteCommand, target.isKraken]);

  const hpPct = Math.max(0, Math.min(100, (target.hp / Math.max(1, target.maxHp)) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-150 select-none">
      <div className="relative w-full max-w-2xl bg-[#030712] border-2 border-cyan-400/90 shadow-[0_0_50px_rgba(6,182,212,0.45)] rounded-xl overflow-hidden font-mono text-cyan-300">
        {/* Top Glitch Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-cyan-950 via-slate-900 to-rose-950 border-b border-cyan-500/40">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-red-500 animate-pulse" />
            <span className="inline-block w-3 h-3 rounded-full bg-yellow-500" />
            <span className="inline-block w-3 h-3 rounded-full bg-emerald-500" />
            <span className="ml-2 text-sm font-bold tracking-wider text-cyan-200">
              GEAR 404 // SOURCE_CODE_TERMINAL.EXE
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 text-xs font-bold text-red-400 hover:text-white bg-red-950/60 hover:bg-red-600 rounded border border-red-500/50 transition-colors"
          >
            ✕ ĐÓNG [ESC]
          </button>
        </div>

        {/* Scanlines Overlay */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.3)_50%)] bg-[length:100%_4px] opacity-40 z-10" />

        {/* Main Content */}
        <div className="p-5 space-y-4 relative z-20">
          {/* Target Header Card */}
          <div className="bg-slate-950/90 border border-cyan-500/30 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] text-cyan-400/70 uppercase tracking-widest font-semibold">
                  MỤC TIÊU ĐANG KHÓA (LOCKED TARGET)
                </div>
                <div className="text-base font-black text-white drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]">
                  {target.name}
                </div>
              </div>
              <span className="px-2.5 py-1 text-xs font-bold uppercase rounded border border-cyan-400/50 bg-cyan-950/60 text-cyan-200">
                {target.kind}
              </span>
            </div>

            {/* Target HP Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-slate-300">
                <span>HP THỰC THỂ</span>
                <span className="text-cyan-300 font-mono">
                  {target.hp.toLocaleString()} / {target.maxHp.toLocaleString()} ({hpPct.toFixed(1)}%)
                </span>
              </div>
              <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-yellow-500 to-emerald-400 transition-all duration-300 shadow-[0_0_12px_rgba(239,68,68,0.6)]"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            {target.isKraken && (
              <div className="p-2.5 bg-red-950/70 border border-red-500 rounded text-xs text-red-200 font-bold space-y-0.5 animate-pulse">
                <div className="flex items-center gap-1.5 text-red-400">
                  <span>⚠️</span>
                  <span className="font-black tracking-wide">TƯỜNG LỬA HỆ THỐNG KRAKEN (150 TRIỆU HP)</span>
                </div>
                <p className="text-[11px] text-red-300/90 font-normal">
                  Đại Boss Kraken miễn nhiễm với lệnh Xóa 99% Máu và Tự Hủy Delete! Chỉ có thể dùng lệnh [2] KHÓA CHIÊU 15s.
                </p>
              </div>
            )}
          </div>

          {/* Terminal Console Logs */}
          <div className="bg-black/90 border border-cyan-500/20 rounded p-2.5 text-xs text-emerald-400 font-mono space-y-1 max-h-24 overflow-y-auto">
            {terminalLogs.map((log, idx) => (
              <div key={idx} className="leading-tight opacity-90">
                {log}
              </div>
            ))}
          </div>

          {/* 4 Hack Commands */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Command 1: Delete 99% HP */}
            <button
              disabled={Boolean(target.isKraken)}
              onClick={() => onExecuteCommand('hp99')}
              className={`text-left p-3 rounded-lg border transition-all ${
                target.isKraken
                  ? 'bg-slate-900/40 border-slate-800 text-slate-600 cursor-not-allowed'
                  : 'bg-gradient-to-br from-rose-950/50 to-slate-950 border-rose-500/60 hover:border-rose-400 hover:shadow-[0_0_20px_rgba(244,63,94,0.4)] text-rose-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-sm text-white flex items-center gap-1">
                  <span className="text-rose-400">[1]</span> XÓA 99% MÁU
                </span>
                {target.isKraken ? (
                  <span className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                    MIỄN NHIỄM
                  </span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 bg-rose-900/80 text-rose-300 rounded font-bold">
                    VỀ 1 HP
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Can thiệp thanh ghi bộ nhớ thực thể, lập tức cắt giảm 99% lượng máu hiện tại.
              </p>
            </button>

            {/* Command 2: Lock Skills 15s */}
            <button
              onClick={() => onExecuteCommand('lock15')}
              className="text-left p-3 rounded-lg border bg-gradient-to-br from-cyan-950/60 to-slate-950 border-cyan-500/70 hover:border-cyan-300 hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] text-cyan-200 transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-sm text-white flex items-center gap-1">
                  <span className="text-cyan-400">[2]</span> KHÓA CHIÊU 15s
                </span>
                <span className="text-[10px] px-1.5 py-0.5 bg-cyan-900/80 text-cyan-200 rounded font-bold">
                  BĂNG TRÓI XÍCH
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Bắn chuỗi xích Error 404 trói chặt, bất động hoàn toàn và khóa chiêu trong 15 giây.
              </p>
            </button>

            {/* Command 3: Convert to Ally */}
            <button
              disabled={Boolean(target.isKraken)}
              onClick={() => onExecuteCommand('convert')}
              className={`text-left p-3 rounded-lg border transition-all ${
                target.isKraken
                  ? 'bg-slate-900/40 border-slate-800 text-slate-600 cursor-not-allowed'
                  : 'bg-gradient-to-br from-purple-950/50 to-slate-950 border-purple-500/60 hover:border-purple-400 hover:shadow-[0_0_20px_rgba(168,85,247,0.4)] text-purple-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-sm text-white flex items-center gap-1">
                  <span className="text-purple-400">[3]</span> ĐẢO PHE / THU PHỤC
                </span>
                {target.isKraken ? (
                  <span className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                    MIỄN NHIỄM
                  </span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 bg-purple-900/80 text-purple-200 rounded font-bold">
                    THÀNH ĐỒNG MINH
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Viết lại logic AI phe phái, biến kẻ địch thành đồng minh hỗ trợ chiến đấu tự động.
              </p>
            </button>

            {/* Command 4: Delete Entity */}
            <button
              disabled={Boolean(target.isKraken)}
              onClick={() => onExecuteCommand('delete')}
              className={`text-left p-3 rounded-lg border transition-all ${
                target.isKraken
                  ? 'bg-slate-900/40 border-slate-800 text-slate-600 cursor-not-allowed'
                  : 'bg-gradient-to-br from-red-950/60 to-slate-950 border-red-500/80 hover:border-red-400 hover:shadow-[0_0_25px_rgba(239,68,68,0.5)] text-red-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-sm text-white flex items-center gap-1">
                  <span className="text-red-400">[4]</span> DELETE TỰ HỦY
                </span>
                {target.isKraken ? (
                  <span className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                    MIỄN NHIỄM
                  </span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 bg-red-900 text-red-100 rounded font-black animate-pulse">
                    ONE SHOT
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Thực thi lệnh DELETE xóa sổ hoàn toàn thực thể khỏi bộ nhớ với vụ nổ phân rã pixel.
              </p>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-slate-950 border-t border-cyan-500/30 flex items-center justify-between text-[11px] text-slate-400">
          <span>BẤM [1] - [4] ĐỂ CHỌN NHANH</span>
          <span className="text-cyan-400/80">bloX_seas_g404_root::authorized</span>
        </div>
      </div>
    </div>
  );
};
