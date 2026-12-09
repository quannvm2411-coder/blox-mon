import React, { useEffect, useRef } from 'react';
import {
  ISLAND_LIST,
  NPCS,
  RAID_ISLAND_X,
  RAID_ISLAND_Z,
  TEMPLE_PORTAL_CENTRAL,
  TEMPLE_POS,
} from '../data/gameData';
import { GameHudState } from '../types/game';

interface MinimapProps {
  hud: GameHudState;
}

export const Minimap: React.FC<MinimapProps> = ({ hud }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 112;
    const half = size / 2;
    const scale = 0.068; // Wide radar scale covering Sea 1 + Sea 4 + Forgotten Island edge markers

    ctx.clearRect(0, 0, size, size);

    // Ocean background
    ctx.fillStyle = '#072448';
    ctx.fillRect(0, 0, size, size);

    // Subtle radar rings
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 1;
    for (const r of [28, 56]) {
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const toRadar = (wx: number, wz: number): [number, number] => {
      const rx = half + (wx - hud.playerX) * scale;
      const rz = half + (wz - hud.playerZ) * scale;
      return [rx, rz];
    };

    const getShortIslandName = (id: string, name: string): string => {
      switch (id) {
        case 'laugh_tale':
          return !hud.laughTaleUnlocked ? '🔒 Laugh Tale' : 'Laugh Tale';
        case 'forgotten_island':
          return '???';
        case 'starter':
          return 'Khởi Đầu';
        case 'jungle':
          return 'Rừng Rậm';
        case 'pirate_village':
          return 'Hải Tặc';
        case 'desert':
          return 'Sa Mạc';
        case 'frozen_village':
          return 'Làng Tuyết';
        case 'marine_fortress':
          return 'Hải Quân';
        case 'skylands':
          return 'Trên Trời';
        case 'prison':
          return 'Impel Down';
        case 'colosseum':
          return 'La Mã';
        case 'fountain_city':
          return 'Đài Phun';
        default:
          return name.replace('Đảo ', '').replace('Thành Phố ', 'TP ');
      }
    };

    // Draw all 15 Islands (Sea 4 + 10 Sea 1 + Forgotten Island)
    for (const isl of ISLAND_LIST) {
      const [ix, iz] = toRadar(isl.centerX, isl.centerZ);
      const ir = Math.max(4, isl.radius * scale);
      const isForgotten = isl.id === 'forgotten_island';

      const insideCanvas = ix >= -ir && ix <= size + ir && iz >= -ir && iz <= size + ir;
      if (!insideCanvas) {
        // Draw small directional edge dot for far islands
        const clampedX = Math.max(4, Math.min(size - 4, ix));
        const clampedZ = Math.max(4, Math.min(size - 4, iz));
        ctx.fillStyle = isForgotten ? '#a855f7' : isl.color;
        ctx.globalAlpha = isForgotten ? 0.72 : 0.65;
        ctx.beginPath();
        ctx.arc(clampedX, clampedZ, isForgotten ? 2.6 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }

      ctx.fillStyle = isForgotten ? '#3b0764' : isl.color;
      ctx.globalAlpha =
        isl.id === 'laugh_tale' && !hud.laughTaleUnlocked ? 0.35 : isForgotten ? 0.55 : 0.78;
      ctx.beginPath();
      ctx.arc(ix, iz, ir, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (isl.id === 'laugh_tale' && !hud.laughTaleUnlocked) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ix, iz, ir + 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (isForgotten) {
        ctx.save();
        ctx.setLineDash([2.5, 2.5]);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(ix, iz, ir + 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      if (ix > 10 && ix < size - 10 && iz > 10 && iz < size - 10) {
        ctx.fillStyle = isForgotten ? '#e9d5ff' : '#f8fafc';
        ctx.font = 'bold 7.5px Plus Jakarta Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(getShortIslandName(isl.id, isl.name), ix, iz + 2.5);
      }
    }

    // Draw 5 Raid Islands & unlocked light bridges when inside Raid Arena
    if (hud.raid?.active || hud.playerZ < -450) {
      for (let i = 0; i < RAID_ISLAND_X.length; i++) {
        const rxCenter = RAID_ISLAND_X[i];
        const [ix, iz] = toRadar(rxCenter, RAID_ISLAND_Z);
        const ir = Math.max(4, 34 * scale);
        ctx.fillStyle = i === 4 ? '#7e22ce' : '#6d28d9';
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(ix, iz, ir, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = i + 1 <= (hud.raid?.currentIsland ?? 1) ? '#e9d5ff' : '#64748b';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (i < 4 && i < (hud.raid?.unlockedStage ?? 0)) {
          const [bx1, bz1] = toRadar(rxCenter + 30, RAID_ISLAND_Z);
          const [bx2, bz2] = toRadar(RAID_ISLAND_X[i + 1] - 30, RAID_ISLAND_Z);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx1, bz1);
          ctx.lineTo(bx2, bz2);
          ctx.stroke();
        }
      }
    }

    // Draw Temple of Time Sky Arena when inside or nearby
    if (hud.inTempleArena || hud.playerZ < -750) {
      const [tx, tz] = toRadar(TEMPLE_POS.x, TEMPLE_POS.z);
      const tr = Math.max(8, TEMPLE_POS.radius * scale);
      ctx.fillStyle = '#d97706';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(tx, tz, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 8.5px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Đền Cổ Thần', tx, tz + 3);

      const [rpx, rpz] = toRadar(TEMPLE_POS.x, TEMPLE_POS.returnPortalZ);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(rpx, rpz, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central Island Portal to Temple of Time
    if (!hud.inTempleArena) {
      const [px, pz] = toRadar(TEMPLE_PORTAL_CENTRAL.x, TEMPLE_PORTAL_CENTRAL.z);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(px, pz - 4);
      ctx.lineTo(px + 4, pz);
      ctx.lineTo(px, pz + 4);
      ctx.lineTo(px - 4, pz);
      ctx.closePath();
      ctx.fill();
    }

    // Boat marker
    if (hud.boatX !== null && hud.boatZ !== null) {
      const [bx, bz] = toRadar(hud.boatX, hud.boatZ);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx - 3, bz - 3, 6, 6);
    }

    // NPCs (yellow/purple dots)
    for (const npc of NPCS) {
      const [nx, nz] = toRadar(npc.x, npc.z);
      ctx.fillStyle = npc.type === 'gacha' ? '#e879f9' : npc.type === 'race' ? '#22d3ee' : '#facc15';
      ctx.beginPath();
      ctx.arc(nx, nz, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies & Player Bots
    for (const en of hud.enemiesRadar) {
      const [ex, ez] = toRadar(en.x, en.z);
      if (en.isKraken) {
        ctx.fillStyle = '#d946ef';
        ctx.beginPath();
        ctx.arc(ex, ez, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else if (en.isBot) {
        ctx.fillStyle = en.botMode === 'ally' ? '#22c55e' : '#fb923c';
        ctx.beginPath();
        ctx.arc(ex, ez, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (en.isSeaBeast) {
        ctx.fillStyle = '#00f2ff';
        ctx.beginPath();
        ctx.moveTo(ex, ez - 6);
        ctx.lineTo(ex + 6, ez);
        ctx.lineTo(ex, ez + 6);
        ctx.lineTo(ex - 6, ez);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (en.isBoss) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(ex, ez - 4.5);
        ctx.lineTo(ex + 4.5, ez);
        ctx.lineTo(ex, ez + 4.5);
        ctx.lineTo(ex - 4.5, ez);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.arc(ex, ez, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player facing arrow at center
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [hud]);

  return (
    <div className="bg-slate-950/90 border border-slate-700/80 rounded-lg p-1 shadow-xl">
      <div className="relative rounded overflow-hidden border border-sky-500/30">
        <canvas ref={canvasRef} width={112} height={112} className="block" />
        <span className="absolute top-0.5 left-1 text-[8.5px] font-bold text-sky-200 pointer-events-none">
          BẮC
        </span>
      </div>
      <div className="mt-0.5 flex items-center justify-between px-0.5 text-[9px] text-slate-300">
        <span className="truncate max-w-[106px] font-semibold">{hud.currentIslandName}</span>
      </div>
    </div>
  );
};
