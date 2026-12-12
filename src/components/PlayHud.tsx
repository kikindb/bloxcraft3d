import React from 'react';
import { Hammer, User, RotateCcw, Volume2, VolumeX, Pause, Trophy, Flag, Coins, Zap, Gamepad2 } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface PlayHudProps {
  worldName: string;
  hud: HudSnapshot;
  muted: boolean;
  touchControlsEnabled: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onResetRun: () => void;
  onOpenEditor: () => void;
  onOpenAvatar: () => void;
  onPause: () => void;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const PlayHud: React.FC<PlayHudProps> = ({
  worldName,
  hud,
  muted,
  touchControlsEnabled,
  onToggleTouchControls,
  onToggleMute,
  onResetRun,
  onOpenEditor,
  onOpenAvatar,
  onPause,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-area-hud">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2.5 sm:gap-4">
        {/* Top-Left: Compact World & Numeric Stats (no pill clutter, clean tabular-nums) */}
        <div className="pointer-events-auto bg-[#0f172a]/90 border border-white/15 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 shadow-lg min-w-0">
          <div className="font-display font-bold text-xs sm:text-sm text-white leading-tight truncate max-w-[160px] sm:max-w-[220px]">
            {worldName}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-slate-200 mt-1 font-mono-num">
            <span className="flex items-center gap-1 text-amber-300" title="Monedas recogidas">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              {hud.coinsCollected}/{hud.totalCoins}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="flex items-center gap-1 text-emerald-300" title="Checkpoints">
              <Flag className="w-3.5 h-3.5 shrink-0" />
              {hud.checkpointsReached}/{hud.totalCheckpoints}
            </span>
            <span className="text-slate-500 hidden xs:inline" aria-hidden="true">·</span>
            <span className="text-sky-200 hidden sm:inline" title="Tiempo">
              {formatTime(hud.elapsedSeconds)}
            </span>
            {hud.speedBoostActive && (
              <>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="flex items-center gap-1 text-orange-300 font-semibold">
                  <Zap className="w-3.5 h-3.5" />
                  Turbo
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right: Compact Action Buttons (>=44px touch targets on mobile/tablet) */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={onToggleTouchControls}
            className={`min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] p-2 rounded-xl border transition-colors cursor-pointer flex items-center justify-center ${
              touchControlsEnabled
                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                : 'bg-[#0f172a]/90 hover:bg-slate-800 border-white/15 text-slate-300 hover:text-white'
            }`}
            title={touchControlsEnabled ? 'Ocultar controles táctiles' : 'Mostrar controles táctiles'}
            aria-label={touchControlsEnabled ? 'Ocultar controles táctiles' : 'Mostrar controles táctiles'}
            aria-pressed={touchControlsEnabled}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenEditor}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#0f172a]/90 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Abrir Editor de Mundos"
            aria-label="Abrir Editor de Mundos"
          >
            <Hammer className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-sky-400" />
            <span className="hidden md:inline">Editar</span>
          </button>

          <button
            onClick={onOpenAvatar}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[38px] hidden sm:flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#0f172a]/90 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Personalizar Avatar"
            aria-label="Personalizar Avatar"
          >
            <User className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-400" />
            <span className="hidden md:inline">Avatar</span>
          </button>

          <button
            onClick={onResetRun}
            className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] p-2 rounded-xl bg-[#0f172a]/90 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
            title="Reiniciar recorrido"
            aria-label="Reiniciar recorrido"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={onToggleMute}
            className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] hidden sm:flex items-center justify-center p-2 rounded-xl bg-[#0f172a]/90 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer"
            title={muted ? 'Activar sonido' : 'Silenciar'}
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onPause}
            className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] p-2 rounded-xl bg-[#0f172a]/90 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
            title="Pausa (Esc)"
            aria-label="Pausa"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Event Toast (top-center, non-blocking) */}
      {hud.lastEventMessage && (
        <div className="self-center mt-2 bg-[#0f172a]/92 border border-emerald-400/50 text-emerald-200 text-xs font-semibold px-4 py-2 rounded-xl shadow-lg flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-amber-300" />
          {hud.lastEventMessage}
        </div>
      )}

      {/* Subtle Bottom Control Hint (desktop only; hidden when touch controls occupy bottom corners) */}
      {!touchControlsEnabled && (
        <div className="self-center bg-[#0f172a]/80 border border-white/10 rounded-lg px-3.5 py-1.5 text-[11px] text-slate-300 tracking-wide">
          WASD Mover · Espacio Saltar (x2) · Arrastrar Cámara · Rueda Zoom · Esc Pausa
        </div>
      )}
    </div>
  );
};
