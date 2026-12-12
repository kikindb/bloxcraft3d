import React from 'react';
import { Play, Hammer, User, Plus } from 'lucide-react';
import { WorldData } from '../game/types';
import { PWAInstallButton } from './PWAControls';

interface TitleScreenProps {
  worlds: WorldData[];
  selectedWorldId: string;
  avatarName: string;
  isTouchMode: boolean;
  onSelectWorld: (worldId: string) => void;
  onStartPlay: () => void;
  onOpenEditor: () => void;
  onOpenAvatar: () => void;
  onCreateNewWorld: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  worlds,
  selectedWorldId,
  avatarName,
  isTouchMode,
  onSelectWorld,
  onStartPlay,
  onOpenEditor,
  onOpenAvatar,
  onCreateNewWorld,
}) => {
  const activeWorld = worlds.find((w) => w.id === selectedWorldId) ?? worlds[0];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-area-hud md:p-10">
      {/* Top subtle scrim for crisp title legibility over live 3D sky */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-56 -z-10"
        style={{
          background:
            'linear-gradient(to bottom, rgba(15, 23, 42, 0.72) 0%, rgba(15, 23, 42, 0.28) 55%, rgba(15, 23, 42, 0) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-72 -z-10"
        style={{
          background:
            'linear-gradient(to top, rgba(15, 23, 42, 0.9) 0%, rgba(15, 23, 42, 0.52) 58%, rgba(15, 23, 42, 0) 100%)',
        }}
      />

      {/* Upper Zone: Bespoke Inline SVG Blocky Title Lockup + Optional Install CTA */}
      <div className="flex flex-wrap items-start justify-between gap-3 w-full">
        <div className="flex flex-col items-start max-w-xl">
          <svg
            viewBox="0 0 460 96"
            className="w-[260px] sm:w-[390px] h-auto drop-shadow-[0_6px_18px_rgba(15,23,42,0.55)]"
            aria-label="BloxCraft 3D"
            role="img"
          >
            <defs>
              <linearGradient id="bloxMain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#dbeafe" />
              </linearGradient>
              <linearGradient id="bloxAccent" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
              <linearGradient id="bloxGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>

            {/* Iconic tilted Roblox-style square stud emblem */}
            <g transform="translate(8, 12)">
              <rect
                x="8"
                y="8"
                width="58"
                height="58"
                rx="10"
                transform="rotate(-10 37 37)"
                fill="url(#bloxAccent)"
                stroke="#0f172a"
                strokeWidth="4"
              />
              <rect
                x="25"
                y="25"
                width="24"
                height="24"
                rx="4"
                transform="rotate(-10 37 37)"
                fill="#0f172a"
              />
              <circle cx="24" cy="18" r="3.5" fill="#bae6fd" opacity="0.85" />
            </g>

            {/* Main Lockup Wordmark */}
            <text
              x="84"
              y="58"
              fontFamily="Outfit, sans-serif"
              fontWeight="900"
              fontSize="48"
              letterSpacing="-1.5"
              fill="#0f172a"
              stroke="#0f172a"
              strokeWidth="8"
              strokeLinejoin="round"
            >
              BLOXCRAFT
            </text>
            <text
              x="84"
              y="58"
              fontFamily="Outfit, sans-serif"
              fontWeight="900"
              fontSize="48"
              letterSpacing="-1.5"
              fill="url(#bloxMain)"
            >
              BLOXCRAFT
            </text>

            {/* Crisp 3D Brick Tag */}
            <g transform="translate(362, 18)">
              <rect x="0" y="0" width="66" height="40" rx="8" fill="url(#bloxGold)" stroke="#0f172a" strokeWidth="3.5" />
              <text
                x="33"
                y="29"
                textAnchor="middle"
                fontFamily="Outfit, sans-serif"
                fontWeight="900"
                fontSize="24"
                fill="#0f172a"
              >
                3D
              </text>
            </g>

            <text
              x="86"
              y="82"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="14"
              letterSpacing="0.4"
              fill="#e2e8f0"
            >
              Construye mundos, personaliza tu avatar y supera cada obby
            </text>
          </svg>
        </div>

        <div className="pointer-events-auto">
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Bottom Interactive Dock Area: Leaves Center 3D Island & Avatar Completely Open */}
      <div className="pointer-events-auto flex flex-col gap-3 sm:gap-4 max-w-4xl w-full mx-auto">
        {/* World Selector Strip */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-slate-200 px-1 gap-2">
            <span className="font-semibold truncate">Elige un mundo para explorar o editar</span>
            <span className="text-slate-300 shrink-0">
              Avatar: <strong className="text-white">{avatarName}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto dock-scroll pb-1">
            {worlds.map((w) => {
              const selected = w.id === selectedWorldId;
              return (
                <button
                  key={w.id}
                  onClick={() => onSelectWorld(w.id)}
                  className={`shrink-0 text-left px-4 py-2.5 min-h-[48px] rounded-xl border transition-transform duration-150 active:scale-[0.98] cursor-pointer ${
                    selected
                      ? 'bg-[#0f172a]/95 border-sky-400 text-white shadow-lg'
                      : 'bg-[#0f172a]/75 border-white/15 text-slate-200 hover:border-white/40 hover:bg-[#0f172a]/90'
                  }`}
                >
                  <div className="font-display font-bold text-sm whitespace-nowrap">{w.name}</div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap mt-0.5">
                    {w.isBuiltIn ? 'Oficial' : 'Personalizado'} · {w.blocks.length} bloques
                  </div>
                </button>
              );
            })}

            <button
              onClick={onCreateNewWorld}
              className="shrink-0 flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border border-dashed border-sky-400/60 bg-[#0f172a]/75 text-sky-300 hover:bg-[#0f172a]/95 hover:border-sky-300 transition-colors cursor-pointer text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Nuevo Mundo
            </button>
          </div>
        </div>

        {/* Primary Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              onClick={onStartPlay}
              className="flex items-center gap-2.5 px-6 sm:px-7 py-3.5 min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-display font-extrabold text-sm sm:text-base shadow-[0_6px_20px_rgba(16,185,129,0.4)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              Jugar ahora
            </button>

            <button
              onClick={onOpenEditor}
              className="flex items-center gap-2 px-4 sm:px-5 py-3.5 min-h-[48px] rounded-xl bg-[#0f172a]/92 hover:bg-slate-800 border border-white/20 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Hammer className="w-4 h-4 text-sky-400" />
              Editor
            </button>

            <button
              onClick={onOpenAvatar}
              className="flex items-center gap-2 px-4 sm:px-5 py-3.5 min-h-[48px] rounded-xl bg-[#0f172a]/92 hover:bg-slate-800 border border-white/20 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-4 h-4 text-amber-400" />
              Avatar
            </button>
          </div>

          {activeWorld && (
            <div className="hidden lg:block text-xs text-slate-200 max-w-xs text-right leading-relaxed">
              {activeWorld.description}
            </div>
          )}
        </div>

        {/* Single flat control-hint line */}
        <div className="text-[11px] sm:text-xs text-slate-300/90 text-center sm:text-left tracking-wide pt-1 border-t border-white/10">
          {isTouchMode
            ? 'Joystick Mover · Saltar (x2 Doble Salto) · Arrastrar Cámara · Pellizcar Zoom'
            : 'WASD Mover · Espacio Saltar (x2 Doble Salto) · Arrastrar Cámara · Shift Correr · Esc Pausa'}
        </div>
      </div>
    </div>
  );
};
