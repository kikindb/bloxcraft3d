import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Play, Home, Shuffle } from 'lucide-react';
import {
  AvatarBackType,
  AvatarConfig,
  AvatarFaceType,
  AvatarGlassesType,
  AvatarHatType,
  BRICK_PALETTE,
} from '../game/types';
import { AVATAR_PRESETS } from '../game/avatarBuilder';

interface AvatarStudioDockProps {
  avatar: AvatarConfig;
  onChangeAvatar: (next: AvatarConfig) => void;
  onStartPlay: () => void;
  onGoTitle: () => void;
}

const SKIN_COLORS = ['#ffd54f', '#ffdbac', '#f5cba7', '#e0ac69', '#c68642', '#8d5524', '#cfd8dc', '#a7f3d0'];

const FACES: { id: AvatarFaceType; label: string }[] = [
  { id: 'classic', label: 'Clásica' },
  { id: 'cool', label: 'Genial' },
  { id: 'wink', label: 'Guiño' },
  { id: 'happy', label: 'Alegre' },
  { id: 'cyber', label: 'Ciber' },
  { id: 'ninja', label: 'Ninja' },
];

const HATS: { id: AvatarHatType; label: string }[] = [
  { id: 'none', label: 'Ninguno' },
  { id: 'cap', label: 'Gorra' },
  { id: 'crown', label: 'Corona' },
  { id: 'helmet', label: 'Casco Espacial' },
  { id: 'wizard', label: 'Mago' },
  { id: 'punk', label: 'Cresta Punk' },
  { id: 'catEars', label: 'Orejas Gato' },
];

const BACKS: { id: AvatarBackType; label: string }[] = [
  { id: 'none', label: 'Ninguno' },
  { id: 'backpack', label: 'Mochila' },
  { id: 'cape', label: 'Capa' },
  { id: 'jetpack', label: 'Jetpack' },
  { id: 'wings', label: 'Alas Cristal' },
];

const GLASSES: { id: AvatarGlassesType; label: string }[] = [
  { id: 'none', label: 'Sin gafas' },
  { id: 'shades', label: 'Gafas de Sol' },
  { id: 'visor', label: 'Visor Neón' },
];

type ColorTarget = 'skinColor' | 'torsoColor' | 'leftArmColor' | 'rightArmColor' | 'legsColor' | 'hatColor' | 'accessoryColor';

const COLOR_TARGETS: { id: ColorTarget; label: string }[] = [
  { id: 'skinColor', label: 'Piel' },
  { id: 'torsoColor', label: 'Torso' },
  { id: 'leftArmColor', label: 'Brazo Izq.' },
  { id: 'rightArmColor', label: 'Brazo Der.' },
  { id: 'legsColor', label: 'Piernas' },
  { id: 'hatColor', label: 'Sombrero' },
  { id: 'accessoryColor', label: 'Accesorio' },
];

export const AvatarStudioDock: React.FC<AvatarStudioDockProps> = ({
  avatar,
  onChangeAvatar,
  onStartPlay,
  onGoTitle,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<'presets' | 'colors' | 'head' | 'gear'>('presets');
  const [colorTarget, setColorTarget] = useState<ColorTarget>('torsoColor');

  const update = (patch: Partial<AvatarConfig>) => {
    onChangeAvatar({ ...avatar, ...patch });
  };

  const randomizeAvatar = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const armHex = pick(BRICK_PALETTE).hex;
    onChangeAvatar({
      ...avatar,
      skinColor: pick(SKIN_COLORS),
      torsoColor: pick(BRICK_PALETTE).hex,
      leftArmColor: armHex,
      rightArmColor: armHex,
      legsColor: pick(BRICK_PALETTE).hex,
      hatColor: pick(BRICK_PALETTE).hex,
      accessoryColor: pick(BRICK_PALETTE).hex,
      face: pick(FACES).id,
      hat: pick(HATS).id,
      back: pick(BACKS).id,
      glasses: pick(GLASSES).id,
      bodyScale: 0.94 + Math.random() * 0.16,
    });
  };

  const activeSwatches = colorTarget === 'skinColor' ? SKIN_COLORS : BRICK_PALETTE.map((c) => c.hex);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-area-hud">
      {/* Top Minimal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2.5 bg-[#0f172a]/92 border border-white/15 rounded-xl px-3.5 py-2 shadow-lg">
          <button
            onClick={onGoTitle}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Menú Principal"
            aria-label="Menú Principal"
          >
            <Home className="w-4 h-4" />
          </button>

          <span className="font-display font-bold text-sm text-white whitespace-nowrap">Estudio de Avatar</span>
          <span className="text-slate-500" aria-hidden="true">·</span>

          <input
            type="text"
            value={avatar.name}
            onChange={(e) => update({ name: e.target.value })}
            maxLength={22}
            placeholder="Nombre del jugador"
            className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1 text-xs font-semibold text-white w-36 sm:w-44 focus:outline-none focus:border-amber-400"
            aria-label="Nombre del avatar"
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={randomizeAvatar}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f172a]/92 hover:bg-slate-800 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5 text-amber-400" />
            Aleatorio
          </button>

          <button
            onClick={onStartPlay}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-xs shadow-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            Jugar con este Avatar
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Avatar Studio Dock */}
      <div className="pointer-events-auto flex flex-col items-center w-full max-w-[900px] mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-[11px] text-slate-200 bg-[#0f172a]/80 px-2.5 py-0.5 rounded-lg border border-white/10">
            Arrastra sobre el personaje para girarlo 360°
          </span>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex items-center gap-1 px-3 py-1 rounded-t-xl bg-[#0f172a]/94 border-t border-x border-white/15 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {collapsed ? 'Mostrar Panel' : 'Ocultar'}
          </button>
        </div>

        {!collapsed && (
          <div className="w-full bg-[#0f172a]/95 border border-white/15 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-3">
            {/* Tabs + Body Scale */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-white/10">
                {(
                  [
                    { id: 'presets', label: 'Preajustes' },
                    { id: 'colors', label: 'Colores' },
                    { id: 'head', label: 'Rostro y Sombrero' },
                    { id: 'gear', label: 'Accesorios' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      tab === t.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span>Tamaño</span>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.02}
                  value={avatar.bodyScale}
                  onChange={(e) => update({ bodyScale: parseFloat(e.target.value) })}
                  className="w-24 accent-amber-400 cursor-pointer"
                />
                <span className="font-mono-num text-white w-10 text-right">
                  {Math.round(avatar.bodyScale * 100)}%
                </span>
              </label>
            </div>

            {/* Tab Contents */}
            {tab === 'presets' && (
              <div className="flex items-center gap-2 overflow-x-auto dock-scroll pb-1">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => onChangeAvatar({ ...preset.config, name: avatar.name || preset.config.name })}
                    className="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 hover:border-amber-400/60 transition-colors cursor-pointer"
                  >
                    <div className="flex -space-x-1">
                      <span
                        className="w-4 h-4 rounded-full border border-slate-950"
                        style={{ backgroundColor: preset.config.skinColor }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-slate-950"
                        style={{ backgroundColor: preset.config.torsoColor }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-slate-950"
                        style={{ backgroundColor: preset.config.hatColor }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-white whitespace-nowrap">{preset.label}</span>
                  </button>
                ))}
              </div>
            )}

            {tab === 'colors' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto dock-scroll pb-0.5">
                  {COLOR_TARGETS.map((part) => (
                    <button
                      key={part.id}
                      onClick={() => setColorTarget(part.id)}
                      className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        colorTarget === part.id
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: avatar[part.id] }}
                      />
                      {part.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {activeSwatches.map((hex) => {
                    const active = avatar[colorTarget].toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        onClick={() => update({ [colorTarget]: hex })}
                        className={`w-7 h-7 rounded-lg border-2 transition-transform cursor-pointer ${
                          active ? 'border-white scale-110' : 'border-black/40 hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Color ${hex}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'head' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400 w-20">Expresión</span>
                  {FACES.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => update({ face: f.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        avatar.face === f.id
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400 w-20">Sombrero</span>
                  {HATS.map((h) => (
                    <button
                      key={h.id}
                      onClick={() => update({ hat: h.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        avatar.hat === h.id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'gear' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400 w-20">Espalda</span>
                  {BACKS.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => update({ back: b.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        avatar.back === b.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400 w-20">Gafas</span>
                  {GLASSES.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => update({ glasses: g.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        avatar.glasses === g.id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
