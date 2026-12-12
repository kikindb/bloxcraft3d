import React from 'react';
import { Play, RotateCcw, Hammer, User, Home, Trophy, Volume2, VolumeX } from 'lucide-react';
import { PlayOverlayState } from '../game/types';
import { PWAInstallButton } from './PWAControls';

interface GameModalsProps {
  overlay: PlayOverlayState;
  worldName: string;
  muted: boolean;
  victoryStats: { time: number; coins: number; totalCoins: number; deaths: number } | null;
  onToggleMute: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenEditor: () => void;
  onOpenAvatar: () => void;
  onGoTitle: () => void;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const GameModals: React.FC<GameModalsProps> = ({
  overlay,
  worldName,
  muted,
  victoryStats,
  onToggleMute,
  onResume,
  onRestart,
  onOpenEditor,
  onOpenAvatar,
  onGoTitle,
}) => {
  if (overlay === 'none') return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-md bg-[#0f172a] border border-white/15 rounded-2xl p-6 shadow-2xl flex flex-col gap-5">
        {overlay === 'paused' ? (
          <>
            <div>
              <h2 className="font-display font-extrabold text-2xl text-white">Juego en Pausa</h2>
              <p className="text-xs text-slate-400 mt-1">{worldName}</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={onResume}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Continuar
              </button>

              <button
                onClick={onRestart}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reiniciar Recorrido
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={onOpenEditor}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Hammer className="w-3.5 h-3.5 text-sky-400" />
                  Editar Mundo
                </button>
                <button
                  onClick={onOpenAvatar}
                  className="flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <User className="w-3.5 h-3.5 text-amber-400" />
                  Avatar
                </button>
              </div>

              <button
                onClick={onToggleMute}
                className="flex items-center justify-center gap-2 w-full py-2.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
                {muted ? 'Sonido silenciado (Activar)' : 'Sonido activado (Silenciar)'}
              </button>

              <PWAInstallButton compact />

              <button
                onClick={onGoTitle}
                className="flex items-center justify-center gap-2 w-full py-2.5 min-h-[44px] rounded-xl text-slate-300 hover:text-white hover:bg-white/5 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Home className="w-3.5 h-3.5" />
                Volver al Menú Principal
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col items-center text-center gap-2">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center">
                <Trophy className="w-8 h-8 text-amber-300" />
              </div>
              <h2 className="font-display font-extrabold text-2xl text-white">¡Mundo Completado!</h2>
              <p className="text-xs text-slate-300">{worldName}</p>
            </div>

            {victoryStats && (
              <div className="grid grid-cols-3 gap-3 bg-slate-900 rounded-xl p-4 border border-white/10 text-center">
                <div>
                  <div className="text-[11px] text-slate-400">Tiempo</div>
                  <div className="font-mono-num font-bold text-base text-sky-300 mt-0.5">
                    {formatTime(victoryStats.time)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Monedas</div>
                  <div className="font-mono-num font-bold text-base text-amber-300 mt-0.5">
                    {victoryStats.coins}/{victoryStats.totalCoins}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Caídas</div>
                  <div className="font-mono-num font-bold text-base text-emerald-300 mt-0.5">
                    {victoryStats.deaths}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                onClick={onRestart}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Jugar de Nuevo
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={onOpenEditor}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Hammer className="w-3.5 h-3.5 text-sky-400" />
                  Editar Mundo
                </button>
                <button
                  onClick={onGoTitle}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Home className="w-3.5 h-3.5" />
                  Cambiar Mundo
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
