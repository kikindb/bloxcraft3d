import React, { useRef, useState } from 'react';
import { ArrowUp, ArrowDown, Compass, ZoomIn, ZoomOut, Zap } from 'lucide-react';

interface TouchPlayControlsProps {
  onMove: (x: number, z: number) => void;
  onJump: () => void;
  sprintActive: boolean;
  onToggleSprint: () => void;
  onZoom: (delta: number) => void;
}

export const TouchPlayControls: React.FC<TouchPlayControlsProps> = ({
  onMove,
  onJump,
  sprintActive,
  onToggleSprint,
  onZoom,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStickActive(true);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    resetStick();
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-25 pointer-events-none flex items-end justify-between px-5 pb-6 sm:px-8 sm:pb-8"
      style={{
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
        paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
      }}
    >
      {/* Left Thumb Zone: Multi-touch Analog Virtual Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        className={`pointer-events-auto relative w-[132px] h-[132px] sm:w-[144px] sm:h-[144px] rounded-full border-2 touch-none flex items-center justify-center transition-colors ${
          stickActive
            ? 'bg-[#0f172a]/85 border-sky-400/80'
            : 'bg-[#0f172a]/70 border-white/25'
        }`}
        aria-label="Joystick de movimiento"
      >
        {/* Subtle cardinal direction markers */}
        <span className="absolute top-2.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
        <span className="absolute bottom-2.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
        <span className="absolute left-2.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
        <span className="absolute right-2.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />

        {/* Thumb Knob */}
        <div
          className={`w-14 h-14 rounded-full border-2 shadow-xl pointer-events-none transition-colors ${
            stickActive
              ? 'bg-sky-400 border-white'
              : 'bg-slate-200/90 border-slate-900'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Thumb Zone: Jump, Sprint Toggle & Quick Camera Zoom */}
      <div className="pointer-events-auto flex flex-col items-end gap-3 touch-none">
        {/* Compact Zoom Row */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onZoom(2.5);
            }}
            className="w-11 h-11 rounded-full bg-[#0f172a]/82 active:bg-slate-700 border border-white/20 text-slate-200 flex items-center justify-center shadow-lg cursor-pointer"
            aria-label="Alejar cámara"
            title="Alejar cámara"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onZoom(-2.5);
            }}
            className="w-11 h-11 rounded-full bg-[#0f172a]/82 active:bg-slate-700 border border-white/20 text-slate-200 flex items-center justify-center shadow-lg cursor-pointer"
            aria-label="Acercar cámara"
            title="Acercar cámara"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Sprint + Jump Primary Action Cluster */}
        <div className="flex items-end gap-3.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleSprint();
            }}
            className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-transform cursor-pointer ${
              sprintActive
                ? 'bg-amber-400 border-white text-slate-950'
                : 'bg-[#0f172a]/85 border-white/25 text-slate-200'
            }`}
            aria-label="Activar o desactivar carrera"
            aria-pressed={sprintActive}
          >
            <Zap className="w-5 h-5" />
            <span className="text-[10px] font-bold leading-none mt-0.5">Correr</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="w-[78px] h-[78px] sm:w-[84px] sm:h-[84px] rounded-full bg-emerald-500 active:bg-emerald-400 active:scale-95 border-2 border-white/80 text-slate-950 font-display font-extrabold flex flex-col items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] transition-transform cursor-pointer"
            aria-label="Saltar"
          >
            <ArrowUp className="w-7 h-7 stroke-[2.8]" />
            <span className="text-[11px] leading-none mt-0.5">Saltar</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface TouchEditorControlsProps {
  onPan: (x: number, z: number, y: number) => void;
  onRecenter: () => void;
}

export const TouchEditorControls: React.FC<TouchEditorControlsProps> = ({ onPan, onRecenter }) => {
  const holdButton = (yDir: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      onPan(0, 0, yDir);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onPan(0, 0, 0);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onPan(0, 0, 0);
    },
  });

  return (
    <div
      className="fixed right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-auto flex flex-col gap-2 touch-none"
      style={{ right: 'max(0.75rem, env(safe-area-inset-right))' }}
    >
      <button
        type="button"
        {...holdButton(1)}
        className="w-11 h-11 rounded-xl bg-[#0f172a]/90 active:bg-sky-500 active:text-slate-950 border border-white/20 text-white flex items-center justify-center shadow-lg cursor-pointer"
        aria-label="Subir cámara"
        title="Subir cámara"
      >
        <ArrowUp className="w-5 h-5" />
      </button>

      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          onRecenter();
        }}
        className="w-11 h-11 rounded-xl bg-[#0f172a]/90 active:bg-amber-400 active:text-slate-950 border border-white/20 text-sky-300 flex items-center justify-center shadow-lg cursor-pointer"
        aria-label="Centrar cámara en el inicio"
        title="Centrar cámara"
      >
        <Compass className="w-5 h-5" />
      </button>

      <button
        type="button"
        {...holdButton(-1)}
        className="w-11 h-11 rounded-xl bg-[#0f172a]/90 active:bg-sky-500 active:text-slate-950 border border-white/20 text-white flex items-center justify-center shadow-lg cursor-pointer"
        aria-label="Bajar cámara"
        title="Bajar cámara"
      >
        <ArrowDown className="w-5 h-5" />
      </button>
    </div>
  );
};
