import { useRef, useState } from 'react';
import { Anchor, Car, Crosshair, Eye, Hammer, RotateCw, Zap, ArrowUp, PackageOpen, Sparkles } from 'lucide-react';
import { WEAPON_CATALOG } from '../data/catalog';
import type { BuildPieceType, ExperienceMode, ExplorerGadget, WeaponId } from '../types/game';

interface TouchControlsProps {
  inVehicle: boolean;
  buildMode: boolean;
  buildPiece: BuildPieceType;
  activeWeapon: WeaponId;
  aiming: boolean;
  nearVehicle: boolean;
  nearChest: boolean;
  nearPortal: boolean;
  experienceMode?: ExperienceMode;
  activeGadget?: ExplorerGadget;
  onCycleGadget?: () => void;
  onMove: (x: number, y: number, sprinting: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onAction: (action: 'jump' | 'fire' | 'interact' | 'build' | 'boost') => void;
  onCycleWeapon: () => void;
  onReload: () => void;
  onAimToggle: (active: boolean) => void;
  onBoostHold: (active: boolean) => void;
  onDriftHold: (active: boolean) => void;
  onSetBuildPiece: (piece: BuildPieceType) => void;
}

const STICK_RADIUS = 50;

export function TouchControls({
  inVehicle,
  buildMode,
  buildPiece,
  activeWeapon,
  aiming,
  nearVehicle,
  nearChest,
  nearPortal,
  experienceMode = 'explorer',
  activeGadget = 'blaster',
  onCycleGadget,
  onMove,
  onLookDelta,
  onAction,
  onCycleWeapon,
  onReload,
  onAimToggle,
  onBoostHold,
  onDriftHold,
  onSetBuildPiece,
}: TouchControlsProps) {
  const stickZoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const stickCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [knob, setKnob] = useState<{ x: number; y: number; sprinting: boolean }>({ x: 0, y: 0, sprinting: false });

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    e.stopPropagation();
    const rect = stickZoneRef.current?.getBoundingClientRect();
    if (!rect) return;
    stickPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    stickCenter.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    updateStick(e.clientX, e.clientY);
  };

  const updateStick = (clientX: number, clientY: number) => {
    let dx = clientX - stickCenter.current.x;
    let dy = clientY - stickCenter.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_RADIUS) {
      dx = (dx / dist) * STICK_RADIUS;
      dy = (dy / dist) * STICK_RADIUS;
    }
    const nx = dx / STICK_RADIUS;
    const ny = dy / STICK_RADIUS;
    const sprinting = Math.hypot(nx, ny) > 0.78;
    setKnob({ x: dx, y: dy, sprinting });
    onMove(nx, ny, sprinting);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerId.current) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerId.current) return;
    e.stopPropagation();
    stickPointerId.current = null;
    setKnob({ x: 0, y: 0, sprinting: false });
    onMove(0, 0, false);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    e.stopPropagation();
    lookPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    e.stopPropagation();
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    e.stopPropagation();
    lookPointerId.current = null;
  };

  return (
    <div className="fixed inset-0 pointer-events-none select-none">
      {/* Right-Side Touch Drag Zone for smooth 3D camera rotation (z-0 so HUD buttons always win taps) */}
      <div
        className="absolute top-16 bottom-24 right-0 w-1/2 pointer-events-auto z-0"
        style={{ touchAction: 'none' }}
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {/* Left Virtual Thumbstick (360-degree movement + auto-sprint at rim) */}
      <div
        ref={stickZoneRef}
        className="absolute z-30 pointer-events-auto flex items-center justify-center rounded-full border-2 touch-stick-responsive"
        style={{
          left: 'max(0.875rem, env(safe-area-inset-left, 0.875rem))',
          bottom: 'max(1rem, env(safe-area-inset-bottom, 1rem))',
          width: 120,
          height: 120,
          background: 'rgba(10, 14, 24, 0.45)',
          borderColor: knob.sprinting ? 'rgba(6, 182, 212, 0.85)' : 'rgba(255, 255, 255, 0.22)',
          touchAction: 'none',
        }}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
      >
        <div
          className="rounded-full border flex items-center justify-center transition-transform duration-75"
          style={{
            width: 52,
            height: 52,
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            background: knob.sprinting ? 'rgba(6, 182, 212, 0.72)' : 'rgba(248, 250, 252, 0.3)',
            borderColor: knob.sprinting ? '#67e8f9' : 'rgba(255, 255, 255, 0.55)',
          }}
        >
          {knob.sprinting && <span className="text-[9px] font-display font-extrabold text-slate-950">RUN</span>}
        </div>
      </div>

      {/* Bottom-Right Ergonomic Floating Action Buttons */}
      <div
        className="absolute z-30 pointer-events-auto touch-arc-cluster"
        style={{
          right: 'max(0.875rem, env(safe-area-inset-right, 0.875rem))',
          bottom: 'max(1rem, env(safe-area-inset-bottom, 1rem))',
          touchAction: 'none',
        }}
      >
        {/* Dynamic contextual row: Vehicle / Chest / Portal / Build pieces */}
        <div className="flex items-center gap-2">
          {buildMode && !inVehicle && (
            <div className="flex items-center gap-1 p-1 rounded-full bg-slate-950/75 border border-cyan-400/50">
              {(['wall', 'ramp', 'floor'] as BuildPieceType[]).map((piece) => (
                <button
                  key={piece}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSetBuildPiece(piece);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-display font-bold uppercase ${
                    buildPiece === piece ? 'bg-cyan-500 text-slate-950' : 'text-slate-200'
                  }`}
                >
                  {piece}
                </button>
              ))}
            </div>
          )}

          {nearVehicle && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAction('interact');
              }}
              className="h-12 px-3.5 rounded-full bg-cyan-500/85 border border-cyan-200 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 shadow-lg active:scale-95"
            >
              <Car className="w-4 h-4" />
              <span>{inVehicle ? 'EXIT' : 'DRIVE'}</span>
            </button>
          )}

          {nearChest && !inVehicle && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAction('interact');
              }}
              className="h-12 px-3.5 rounded-full bg-amber-500/90 border border-amber-200 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 shadow-lg active:scale-95"
            >
              <PackageOpen className="w-4 h-4" />
              <span>OPEN</span>
            </button>
          )}

          {nearPortal && !inVehicle && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAction('interact');
              }}
              className="h-12 px-3.5 rounded-full bg-emerald-500/90 border border-emerald-200 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 shadow-lg active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>ENTER</span>
            </button>
          )}
        </div>

        {/* Secondary Weapon Controls Row (when on foot & not building) */}
        {!inVehicle && !buildMode && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (experienceMode !== 'arena' && onCycleGadget) onCycleGadget();
                else onCycleWeapon();
              }}
              className="h-10 px-3 rounded-full bg-slate-950/70 border border-white/25 text-white font-display font-bold text-[10px] tracking-wide active:scale-95"
            >
              {experienceMode !== 'arena'
                ? `${activeGadget === 'grapple' ? 'GRAPPLE' : activeGadget === 'blaster' ? 'BLASTER' : 'PULSE'} · SWAP`
                : `${WEAPON_CATALOG[activeWeapon].short} · SWAP`}
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onReload();
              }}
              className="h-10 w-10 rounded-full bg-slate-950/70 border border-white/25 text-amber-300 flex items-center justify-center active:scale-95"
              aria-label="Reload"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAimToggle(!aiming);
              }}
              className={`h-10 px-3 rounded-full border font-display font-bold text-[10px] flex items-center gap-1 active:scale-95 ${
                aiming
                  ? 'bg-cyan-500/85 border-cyan-100 text-slate-950'
                  : 'bg-slate-950/70 border-white/25 text-cyan-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>ADS</span>
            </button>
          </div>
        )}

        {/* Primary Action Cluster (ergonomic arc in portrait mode) */}
        <div className="flex items-end gap-2.5 touch-primary-arc">
          {!inVehicle ? (
            <>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAction('build');
                }}
                className={`touch-arc-build w-13 h-13 rounded-full border-2 flex flex-col items-center justify-center shadow-lg active:scale-95 cursor-pointer ${
                  buildMode
                    ? 'bg-cyan-500/85 border-cyan-100 text-slate-950'
                    : 'bg-slate-950/65 border-white/25 text-white'
                }`}
              >
                <Hammer className="w-5 h-5" />
                <span className="text-[9px] font-display font-bold mt-0.5">BUILD</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAction('jump');
                }}
                className="touch-arc-jump w-14 h-14 rounded-full bg-slate-950/65 border-2 border-emerald-400/70 text-emerald-300 flex flex-col items-center justify-center shadow-lg active:scale-95 cursor-pointer"
              >
                <ArrowUp className="w-5 h-5" />
                <span className="text-[9px] font-display font-bold">JUMP</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAction('fire');
                }}
                className={`w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 ${
                  buildMode
                    ? 'bg-amber-500/90 border-amber-100 text-slate-950'
                    : experienceMode === 'arena'
                      ? 'bg-cyan-500/90 border-cyan-100 text-slate-950'
                      : activeGadget === 'grapple'
                        ? 'bg-cyan-500/90 border-cyan-100 text-slate-950'
                        : activeGadget === 'pulse'
                          ? 'bg-rose-500/90 border-rose-200 text-white'
                          : 'bg-gradient-to-br from-cyan-400 via-sky-400 to-fuchsia-500 border-white/80 text-slate-950'
                }`}
              >
                {buildMode ? (
                  <Hammer className="w-6 h-6" />
                ) : experienceMode === 'arena' ? (
                  <Crosshair className="w-6 h-6" />
                ) : activeGadget === 'grapple' ? (
                  <Anchor className="w-6 h-6" />
                ) : activeGadget === 'pulse' ? (
                  <Crosshair className="w-6 h-6" />
                ) : (
                  <Sparkles className="w-6 h-6" />
                )}
                <span className="text-[10px] font-display font-extrabold mt-0.5">
                  {buildMode
                    ? 'PLACE'
                    : experienceMode === 'arena'
                      ? 'FIRE'
                      : activeGadget === 'grapple'
                        ? 'ZIP'
                        : activeGadget === 'pulse'
                          ? 'PULSE'
                          : 'BLAST'}
                </span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onDriftHold(true);
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onDriftHold(false);
                }}
                onPointerCancel={() => onDriftHold(false)}
                onPointerLeave={() => onDriftHold(false)}
                className="w-14 h-14 rounded-full bg-amber-500/80 border-2 border-amber-200 text-slate-950 flex flex-col items-center justify-center shadow-lg active:scale-95"
              >
                <span className="text-[10px] font-display font-extrabold">DRIFT</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onBoostHold(true);
                  onAction('boost');
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onBoostHold(false);
                }}
                onPointerCancel={() => onBoostHold(false)}
                onPointerLeave={() => onBoostHold(false)}
                className="w-16 h-16 rounded-full bg-cyan-500/90 border-2 border-cyan-100 text-slate-950 flex flex-col items-center justify-center shadow-xl active:scale-95"
              >
                <Zap className="w-6 h-6 fill-current" />
                <span className="text-[10px] font-display font-extrabold">NITRO</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
