import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BloxEngine } from './game/BloxEngine';
import {
  AppMode,
  AvatarConfig,
  BlockData,
  EditorState,
  HudSnapshot,
  PlayOverlayState,
  WorldData,
  WorldSkyPreset,
} from './game/types';
import {
  createBlankWorld,
  createStarterWorlds,
  loadSavedAvatar,
  loadSavedWorlds,
  saveAvatarConfig,
  saveCustomWorlds,
} from './game/worlds';
import { soundEngine } from './game/audio';
import { detectTouchCapable } from './hooks/usePWA';
import { TitleScreen } from './components/TitleScreen';
import { PlayHud } from './components/PlayHud';
import { WorldEditorDock } from './components/WorldEditorDock';
import { AvatarStudioDock } from './components/AvatarStudioDock';
import { GameModals } from './components/GameModals';
import { TouchEditorControls, TouchPlayControls } from './components/TouchControls';
import { OfflineIndicator } from './components/PWAControls';

const INITIAL_HUD: HudSnapshot = {
  coinsCollected: 0,
  totalCoins: 0,
  checkpointsReached: 0,
  totalCheckpoints: 0,
  elapsedSeconds: 0,
  deaths: 0,
  speedBoostActive: false,
  blockCount: 0,
  selectedBlockLabel: 'Bloque Stud',
  lastEventMessage: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BloxEngine | null>(null);

  const builtInWorlds = useMemo(() => createStarterWorlds(), []);
  const [customWorlds, setCustomWorlds] = useState<WorldData[]>(() => loadSavedWorlds());
  const allWorlds = useMemo(() => [...builtInWorlds, ...customWorlds], [builtInWorlds, customWorlds]);

  const [selectedWorldId, setSelectedWorldId] = useState<string>(() => builtInWorlds[0].id);
  const [activeWorldData, setActiveWorldData] = useState<WorldData>(() => ({
    ...builtInWorlds[0],
    blocks: builtInWorlds[0].blocks.map((b) => ({ ...b })),
  }));

  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadSavedAvatar());
  const [mode, setMode] = useState<AppMode>('title');
  const [playOverlay, setPlayOverlay] = useState<PlayOverlayState>('none');
  const [victoryStats, setVictoryStats] = useState<{
    time: number;
    coins: number;
    totalCoins: number;
    deaths: number;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Mobile & Tablet touch controls state (auto-enabled on touch devices, manually toggleable anytime)
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(() => detectTouchCapable());
  const [touchSprintActive, setTouchSprintActive] = useState(false);
  const userToggledTouchRef = useRef(false);

  const [editorState, setEditorState] = useState<EditorState>({
    tool: 'place',
    blockType: 'stud',
    color: '#1e88e5',
    sizePresetIndex: 0,
    rotationStep: 0,
  });

  // Mutable ref to keep latest callbacks for the once-mounted WebGL engine
  const playOverlayRef = useRef(playOverlay);
  playOverlayRef.current = playOverlay;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Automatically enable touch controls on first touch pointer event for hybrid tablets
  useEffect(() => {
    const onFirstTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !userToggledTouchRef.current) {
        setTouchControlsEnabled(true);
      }
    };
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    return () => window.removeEventListener('pointerdown', onFirstTouch);
  }, []);

  // Mount Three.js engine once in isolated canvas container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new BloxEngine(mountEl, activeWorldData, avatar, {
      onHudUpdate: (snap) => setHud(snap),
      onVictory: (stats) => {
        setVictoryStats(stats);
        setPlayOverlay('victory');
      },
      onWorldMutated: (blocks: BlockData[], undoAvail: boolean, redoAvail: boolean) => {
        setCanUndo(undoAvail);
        setCanRedo(redoAvail);
        setActiveWorldData((prev) => ({ ...prev, blocks }));
      },
      onTogglePause: () => {
        if (modeRef.current !== 'play') return;
        if (playOverlayRef.current === 'victory') return;
        const nextOverlay: PlayOverlayState = playOverlayRef.current === 'paused' ? 'none' : 'paused';
        setPlayOverlay(nextOverlay);
        engine.setPaused(nextOverlay === 'paused');
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once so React UI updates never tear down WebGL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enter/Space shortcut on Title Screen to start immediately
  useEffect(() => {
    if (mode !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playUiPop();
        setPlayOverlay('none');
        setMode('play');
        engineRef.current?.setMode('play');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  const switchMode = useCallback((nextMode: AppMode) => {
    soundEngine.unlock();
    soundEngine.playUiPop();
    setPlayOverlay('none');
    setTouchSprintActive(false);
    setMode(nextMode);
    engineRef.current?.setMode(nextMode);
  }, []);

  const handleSelectWorld = useCallback(
    (worldId: string) => {
      const found = allWorlds.find((w) => w.id === worldId);
      if (!found) return;
      soundEngine.unlock();
      soundEngine.playUiPop();
      setSelectedWorldId(found.id);
      const clone: WorldData = {
        ...found,
        blocks: found.blocks.map((b) => ({ ...b })),
      };
      setActiveWorldData(clone);
      engineRef.current?.loadWorld(clone, true);
    },
    [allWorlds]
  );

  const handleCreateBlankWorld = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiPop();
    const blank = createBlankWorld(`Mi Mundo ${customWorlds.length + 1}`);
    const nextCustom = [...customWorlds, blank];
    setCustomWorlds(nextCustom);
    saveCustomWorlds(nextCustom);
    setSelectedWorldId(blank.id);
    setActiveWorldData(blank);
    engineRef.current?.loadWorld(blank, true);
    setMode('editor');
    engineRef.current?.setMode('editor');
  }, [customWorlds]);

  const handleSaveWorld = useCallback(
    (name: string) => {
      const currentBlocks = engineRef.current?.getBlocksSnapshot() ?? activeWorldData.blocks;
      let savedWorld: WorldData;
      let nextCustom: WorldData[];

      if (activeWorldData.isBuiltIn) {
        savedWorld = {
          ...activeWorldData,
          id: `custom_${Date.now().toString(36)}`,
          name: name === activeWorldData.name ? `${name} (Editado)` : name,
          isBuiltIn: false,
          blocks: currentBlocks,
        };
        nextCustom = [...customWorlds, savedWorld];
      } else {
        savedWorld = {
          ...activeWorldData,
          name,
          blocks: currentBlocks,
        };
        const exists = customWorlds.some((w) => w.id === savedWorld.id);
        nextCustom = exists
          ? customWorlds.map((w) => (w.id === savedWorld.id ? savedWorld : w))
          : [...customWorlds, savedWorld];
      }

      setCustomWorlds(nextCustom);
      saveCustomWorlds(nextCustom);
      setSelectedWorldId(savedWorld.id);
      setActiveWorldData(savedWorld);
      soundEngine.playCheckpoint();

      setSaveFeedback('¡Mundo guardado!');
      window.setTimeout(() => setSaveFeedback(null), 2200);
    },
    [activeWorldData, customWorlds]
  );

  const handleDeleteWorld = useCallback(
    (id: string) => {
      const nextCustom = customWorlds.filter((w) => w.id !== id);
      setCustomWorlds(nextCustom);
      saveCustomWorlds(nextCustom);
      soundEngine.playBlockErase();

      if (selectedWorldId === id) {
        const fallback = builtInWorlds[0];
        setSelectedWorldId(fallback.id);
        setActiveWorldData({ ...fallback, blocks: fallback.blocks.map((b) => ({ ...b })) });
        engineRef.current?.loadWorld(fallback, true);
      }
    },
    [builtInWorlds, customWorlds, selectedWorldId]
  );

  const handleEditorChange = useCallback((patch: Partial<EditorState>) => {
    setEditorState((prev) => {
      const next = { ...prev, ...patch };
      engineRef.current?.setEditorState(next);
      return next;
    });
    soundEngine.playUiPop();
  }, []);

  const handleChangeSky = useCallback((sky: WorldSkyPreset) => {
    setActiveWorldData((prev) => ({ ...prev, sky }));
    engineRef.current?.applySkyPreset(sky);
    soundEngine.playUiPop();
  }, []);

  const handleChangeAvatar = useCallback((next: AvatarConfig) => {
    setAvatar(next);
    saveAvatarConfig(next);
    engineRef.current?.rebuildAvatar(next, true);
    soundEngine.playUiPop();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    userToggledTouchRef.current = true;
    setTouchControlsEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setTouchSprintActive(false);
        engineRef.current?.setVirtualMove(0, 0);
        engineRef.current?.setVirtualSprint(false);
        engineRef.current?.setVirtualEditorPan(0, 0, 0);
      }
      return next;
    });
    soundEngine.playUiPop();
  }, []);

  const handleToggleTouchSprint = useCallback(() => {
    setTouchSprintActive((prev) => {
      const next = !prev;
      engineRef.current?.setVirtualSprint(next);
      return next;
    });
    soundEngine.playUiPop();
  }, []);

  const handleResetRun = useCallback(() => {
    soundEngine.playUiPop();
    setPlayOverlay('none');
    setTouchSprintActive(false);
    engineRef.current?.setVirtualSprint(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.resetRun();
  }, []);

  const handlePause = useCallback(() => {
    setPlayOverlay('paused');
    engineRef.current?.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    setPlayOverlay('none');
    engineRef.current?.setPaused(false);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f172a]">
      {/* Isolated WebGL Canvas Container (never re-rendered by HUD updates) */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full touch-none" />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Title Screen */}
      {mode === 'title' && (
        <TitleScreen
          worlds={allWorlds}
          selectedWorldId={selectedWorldId}
          avatarName={avatar.name}
          isTouchMode={touchControlsEnabled}
          onSelectWorld={handleSelectWorld}
          onStartPlay={() => switchMode('play')}
          onOpenEditor={() => switchMode('editor')}
          onOpenAvatar={() => switchMode('avatar')}
          onCreateNewWorld={handleCreateBlankWorld}
        />
      )}

      {/* Play Mode HUD + Mobile/Tablet Virtual Controls */}
      {mode === 'play' && (
        <>
          <PlayHud
            worldName={activeWorldData.name}
            hud={hud}
            muted={muted}
            touchControlsEnabled={touchControlsEnabled}
            onToggleTouchControls={handleToggleTouchControls}
            onToggleMute={handleToggleMute}
            onResetRun={handleResetRun}
            onOpenEditor={() => switchMode('editor')}
            onOpenAvatar={() => switchMode('avatar')}
            onPause={handlePause}
          />
          {touchControlsEnabled && playOverlay === 'none' && (
            <TouchPlayControls
              onMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
              onJump={() => engineRef.current?.triggerVirtualJump()}
              sprintActive={touchSprintActive}
              onToggleSprint={handleToggleTouchSprint}
              onZoom={(delta) => engineRef.current?.zoomCamera(delta)}
            />
          )}
        </>
      )}

      {/* World Editor Studio Dock + Touch Camera Elevation Controls */}
      {mode === 'editor' && (
        <>
          <WorldEditorDock
            world={activeWorldData}
            worlds={allWorlds}
            editorState={editorState}
            canUndo={canUndo}
            canRedo={canRedo}
            blockCount={hud.blockCount}
            saveFeedback={saveFeedback}
            isTouchMode={touchControlsEnabled}
            onEditorChange={handleEditorChange}
            onUndo={() => engineRef.current?.undo()}
            onRedo={() => engineRef.current?.redo()}
            onPlayTest={() => switchMode('play')}
            onSaveWorld={handleSaveWorld}
            onSelectWorld={handleSelectWorld}
            onCreateBlankWorld={handleCreateBlankWorld}
            onDeleteWorld={handleDeleteWorld}
            onChangeSky={handleChangeSky}
            onGoTitle={() => switchMode('title')}
          />
          {touchControlsEnabled && (
            <TouchEditorControls
              onPan={(x, z, y) => engineRef.current?.setVirtualEditorPan(x, z, y)}
              onRecenter={() => engineRef.current?.recenterEditorCamera()}
            />
          )}
        </>
      )}

      {/* Avatar Customization Studio Dock */}
      {mode === 'avatar' && (
        <AvatarStudioDock
          avatar={avatar}
          onChangeAvatar={handleChangeAvatar}
          onStartPlay={() => switchMode('play')}
          onGoTitle={() => switchMode('title')}
        />
      )}

      {/* Pause & Victory Modals */}
      {mode === 'play' && (
        <GameModals
          overlay={playOverlay}
          worldName={activeWorldData.name}
          muted={muted}
          victoryStats={victoryStats}
          onToggleMute={handleToggleMute}
          onResume={handleResume}
          onRestart={handleResetRun}
          onOpenEditor={() => switchMode('editor')}
          onOpenAvatar={() => switchMode('avatar')}
          onGoTitle={() => switchMode('title')}
        />
      )}
    </div>
  );
}
