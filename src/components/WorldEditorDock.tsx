import React, { useState } from 'react';
import {
  Play,
  Undo2,
  Redo2,
  Save,
  Plus,
  Trash2,
  Paintbrush,
  Hammer,
  Eraser,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Sun,
  Sunset,
  Moon,
  Home,
} from 'lucide-react';
import {
  BLOCK_CATALOG,
  BLOCK_SIZE_PRESETS,
  BRICK_PALETTE,
  BlockType,
  EditorState,
  EditorTool,
  WorldData,
  WorldSkyPreset,
} from '../game/types';

interface WorldEditorDockProps {
  world: WorldData;
  worlds: WorldData[];
  editorState: EditorState;
  canUndo: boolean;
  canRedo: boolean;
  blockCount: number;
  saveFeedback: string | null;
  isTouchMode: boolean;
  onEditorChange: (patch: Partial<EditorState>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onPlayTest: () => void;
  onSaveWorld: (name: string) => void;
  onSelectWorld: (id: string) => void;
  onCreateBlankWorld: () => void;
  onDeleteWorld: (id: string) => void;
  onChangeSky: (sky: WorldSkyPreset) => void;
  onGoTitle: () => void;
}

export const WorldEditorDock: React.FC<WorldEditorDockProps> = ({
  world,
  worlds,
  editorState,
  canUndo,
  canRedo,
  blockCount,
  saveFeedback,
  isTouchMode,
  onEditorChange,
  onUndo,
  onRedo,
  onPlayTest,
  onSaveWorld,
  onSelectWorld,
  onCreateBlankWorld,
  onDeleteWorld,
  onChangeSky,
  onGoTitle,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'building' | 'gameplay' | 'worlds'>('building');
  const [worldNameDraft, setWorldNameDraft] = useState(world.name);

  React.useEffect(() => {
    setWorldNameDraft(world.name);
  }, [world.id, world.name]);

  const currentCatalogItem = BLOCK_CATALOG.find((c) => c.type === editorState.blockType);
  const visibleBlocks = BLOCK_CATALOG.filter((c) => c.category === (activeTab === 'gameplay' ? 'gameplay' : 'building'));

  const handleSelectBlock = (type: BlockType, defaultColor: string) => {
    onEditorChange({ tool: 'place', blockType: type, color: defaultColor });
  };

  const tools: { id: EditorTool; label: string; icon: React.ReactNode }[] = [
    { id: 'place', label: 'Colocar', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'paint', label: 'Pintar', icon: <Paintbrush className="w-3.5 h-3.5" /> },
    { id: 'erase', label: 'Borrar', icon: <Eraser className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-area-hud">
      {/* Top Minimal Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Top-Left: World Name + Sky + Undo/Redo */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-[#0f172a]/92 border border-white/15 rounded-xl px-3 py-2 shadow-lg">
          <button
            onClick={onGoTitle}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Menú Principal"
            aria-label="Menú Principal"
          >
            <Home className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={worldNameDraft}
            onChange={(e) => setWorldNameDraft(e.target.value)}
            maxLength={32}
            className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1 text-xs font-display font-bold text-white w-40 sm:w-48 focus:outline-none focus:border-sky-400"
            aria-label="Nombre del mundo"
          />

          <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-white/10">
            {(
              [
                { id: 'day', icon: <Sun className="w-3.5 h-3.5" />, label: 'Día' },
                { id: 'sunset', icon: <Sunset className="w-3.5 h-3.5" />, label: 'Atardecer' },
                { id: 'twilight', icon: <Moon className="w-3.5 h-3.5" />, label: 'Noche' },
              ] as { id: WorldSkyPreset; icon: React.ReactNode; label: string }[]
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => onChangeSky(s.id)}
                title={s.label}
                aria-label={s.label}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  world.sky === s.id ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s.icon}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 pl-1 border-l border-white/10">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer"
              title="Deshacer (Ctrl+Z)"
              aria-label="Deshacer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer"
              title="Rehacer (Ctrl+Y)"
              aria-label="Rehacer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <span className="hidden md:inline text-[11px] text-slate-400 font-mono-num pl-1 border-l border-white/10">
            {blockCount} bloques
          </span>
        </div>

        {/* Top-Right: Save & Instant Playtest CTA */}
        <div className="pointer-events-auto flex items-center gap-2">
          {saveFeedback && (
            <span className="bg-[#0f172a]/92 border border-emerald-400/40 text-emerald-300 text-xs font-semibold px-3 py-2 rounded-xl">
              {saveFeedback}
            </span>
          )}

          <button
            onClick={() => onSaveWorld(worldNameDraft.trim() || 'Mi Mundo Blox')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f172a]/92 hover:bg-slate-800 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-sky-400" />
            Guardar Mundo
          </button>

          <button
            onClick={onPlayTest}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-xs shadow-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            Probar Mundo
          </button>
        </div>
      </div>

      {/* Unified Collapsible Bottom Studio Dock (100% Unobstructed 3D Center) */}
      <div className="pointer-events-auto flex flex-col items-center w-full max-w-[940px] mx-auto">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1.5 px-3.5 py-1 rounded-t-xl bg-[#0f172a]/94 border-t border-x border-white/15 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {collapsed ? 'Mostrar Editor' : 'Ocultar Editor'}
        </button>

        {!collapsed && (
          <div className="w-full bg-[#0f172a]/95 border border-white/15 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-3">
            {/* Row 1: Mode Tabs + Tools + Size/Rotate */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
              {/* Category Tabs */}
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setActiveTab('building')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'building' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Construcción
                </button>
                <button
                  onClick={() => setActiveTab('gameplay')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'gameplay' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Juego y Obby
                </button>
                <button
                  onClick={() => setActiveTab('worlds')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'worlds' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Mis Mundos
                </button>
              </div>

              {/* Active Tool Switcher */}
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-white/10">
                {tools.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onEditorChange({ tool: t.id })}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      editorState.tool === t.id
                        ? t.id === 'erase'
                          ? 'bg-rose-500 text-white'
                          : 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.icon}
                    {t.label}
                  </button>
                ))}
                <button
                  onClick={() => onEditorChange({ rotationStep: (editorState.rotationStep + 1) % 4 })}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                  title="Rotar bloque 90° (R)"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {editorState.rotationStep * 90}°
                </button>
              </div>

              {/* Size Selector (for scalable blocks) */}
              {activeTab !== 'worlds' && !currentCatalogItem?.fixedSize && (
                <div className="flex items-center gap-1">
                  {BLOCK_SIZE_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.label}
                      onClick={() => onEditorChange({ sizePresetIndex: idx })}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono-num font-semibold border transition-colors cursor-pointer ${
                        editorState.sizePresetIndex === idx
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Row 2: Tab Content */}
            {activeTab === 'worlds' ? (
              <div className="flex items-center gap-2 overflow-x-auto dock-scroll pb-1">
                <button
                  onClick={onCreateBlankWorld}
                  className="shrink-0 flex items-center gap-2 px-4 py-3 rounded-xl border border-dashed border-sky-400/60 bg-slate-900/80 text-sky-300 hover:border-sky-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Crear Isla Vacía
                </button>
                {worlds.map((w) => {
                  const active = w.id === world.id;
                  return (
                    <div
                      key={w.id}
                      className={`shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${
                        active ? 'bg-slate-800 border-sky-400' : 'bg-slate-900 border-white/10'
                      }`}
                    >
                      <button
                        onClick={() => onSelectWorld(w.id)}
                        className="text-left cursor-pointer"
                      >
                        <div className="text-xs font-display font-bold text-white whitespace-nowrap">{w.name}</div>
                        <div className="text-[11px] text-slate-400 whitespace-nowrap">
                          {w.isBuiltIn ? 'Oficial' : 'Guardado'} · {w.blocks.length} bloques
                        </div>
                      </button>
                      {!w.isBuiltIn && (
                        <button
                          onClick={() => onDeleteWorld(w.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Eliminar mundo"
                          aria-label="Eliminar mundo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {/* Block Picker Strip */}
                <div className="flex items-center gap-2 overflow-x-auto dock-scroll pb-1">
                  {visibleBlocks.map((item) => {
                    const selected = editorState.blockType === item.type && editorState.tool === 'place';
                    return (
                      <button
                        key={item.type}
                        onClick={() => handleSelectBlock(item.type, item.defaultColor)}
                        title={item.hint}
                        className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-slate-800 border-sky-400 text-white'
                            : 'bg-slate-900/90 border-white/10 text-slate-300 hover:border-white/30 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-md border border-white/30 shrink-0"
                          style={{ backgroundColor: item.defaultColor }}
                        />
                        <span className="text-xs font-semibold whitespace-nowrap">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Color Palette + Subtle Control Hint */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {BRICK_PALETTE.map((c) => {
                      const active = editorState.color.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          onClick={() => onEditorChange({ color: c.hex })}
                          title={c.name}
                          aria-label={c.name}
                          className={`w-6 h-6 rounded-lg border-2 transition-transform cursor-pointer ${
                            active ? 'border-white scale-110' : 'border-black/40 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>

                  <div className="text-[11px] text-slate-400">
                    {isTouchMode
                      ? 'Toca: Aplicar · 1 Dedo: Girar · 2 Dedos: Zoom y Mover · Botones derecha: Subir/Bajar'
                      : 'Click Izq: Aplicar · Click Der: Borrar · WASD/QE Mover Cámara · R Rotar'}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
