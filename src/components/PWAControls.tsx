import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-slate-950 font-display font-bold transition-all cursor-pointer whitespace-nowrap min-h-[44px] ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-3 text-sm shadow-lg'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        Instalar App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl bg-[#0f172a]/92 hover:bg-slate-800 border border-sky-400/50 text-sky-200 font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[44px] ${
            compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-3 text-sm'
          }`}
        >
          <Share className="w-4 h-4 shrink-0 text-sky-400" />
          Instalar en iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 pointer-events-auto">
            <div className="w-full max-w-sm rounded-2xl bg-[#0f172a] border border-white/15 p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-lg text-white">Instalar en iPhone / iPad</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-200 list-decimal list-inside leading-relaxed">
                <li>
                  Toca el botón <strong className="text-sky-300">Compartir</strong> en la barra de Safari.
                </li>
                <li>
                  Desliza hacia abajo y elige <strong className="text-white">Añadir a pantalla de inicio</strong>.
                </li>
                <li>
                  Toca <strong className="text-emerald-300">Añadir</strong> para jugar en pantalla completa sin conexión.
                </li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm cursor-pointer transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 rounded-xl bg-amber-500 text-slate-950 px-3.5 py-2 text-xs font-bold shadow-lg border border-amber-300">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Modo sin conexión · Mundos y avatar guardados localmente</span>
    </div>
  );
};
