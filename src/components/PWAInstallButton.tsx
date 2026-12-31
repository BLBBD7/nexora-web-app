import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'settings';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  // Already running as an installed standalone PWA
  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-emerald-500/12 border border-emerald-400/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">NEXORA App Installed</div>
              <div className="text-xs text-emerald-300/80">Running in standalone app mode</div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-200 uppercase tracking-wide shrink-0">
            Active
          </span>
        </div>
      );
    }
    return null;
  }

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="screen-overlay-scroll custom-scroll z-[70] bg-black/80"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="modal-surface modal-card-auto rounded-2xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-cyan-400/35"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="NEXORA"
                    className="w-11 h-11 rounded-xl border border-cyan-400/40 shadow-lg shrink-0"
                  />
                  <div>
                    <h3 className="font-display text-base font-extrabold text-white tracking-wide">
                      Install NEXORA
                    </h3>
                    <p className="text-[11px] text-cyan-300/90 font-semibold">
                      Build. Hustle. Rule.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Add NEXORA to your iPhone or iPad Home Screen for full-screen play and faster offline loads:
                  </p>
                  <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
                      <Share className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">1. Tap Share</div>
                      <div className="text-[11px] text-slate-400">
                        In the Safari toolbar (bottom on iPhone, top on iPad).
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <PlusSquare className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">2. Add to Home Screen</div>
                      <div className="text-[11px] text-slate-400">
                        Scroll down the menu, tap <strong className="text-white">Add to Home Screen</strong>, then <strong className="text-white">Add</strong>.
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Install NEXORA directly on your device for full-screen speed and offline caching:
                  </p>
                  <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Android Chrome / Desktop</div>
                      <div className="text-[11px] text-slate-400">
                        Tap the browser menu (<strong className="text-white">⋮</strong>) or install icon in the address bar and choose <strong className="text-white">Install NEXORA</strong>.
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <Share className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">iPhone / iPad Safari</div>
                      <div className="text-[11px] text-slate-400">
                        Tap <strong className="text-white">Share</strong> → <strong className="text-white">Add to Home Screen</strong>.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full h-10 rounded-xl bg-gradient-to-r from-cyan-500 to-amber-500 text-slate-950 font-display font-extrabold text-xs tracking-wide hover:brightness-110 transition cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  if (variant === 'settings') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className="w-full h-11 px-3 rounded-lg bg-gradient-to-r from-cyan-500/20 to-amber-500/20 border border-cyan-400/45 hover:border-cyan-300 text-white text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Download className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>Install App{isIOS ? ' (iOS Guide)' : ''}</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-[10px] font-extrabold text-cyan-200 uppercase tracking-wide shrink-0">
            {isInstallable ? 'Ready' : 'Add'}
          </span>
        </button>
        {guideModal}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Install NEXORA App"
        className="hud-surface rounded-lg px-2.5 py-1.5 border border-cyan-400/45 bg-cyan-500/12 hover:bg-cyan-500/25 text-cyan-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-cyan-300" />
        <span>Install App</span>
      </button>
      {guideModal}
    </>
  );
}
