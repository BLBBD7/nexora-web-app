import { useEffect, useRef, useState } from 'react';
import {
  Star,
  Shield,
  Heart,
  Volume2,
  VolumeX,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Home,
  Flag,
  Hammer,
  Handshake,
  Settings,
  Wrench,
  X,
  Tv,
  MessageSquare,
  Blocks,
  HardHat,
  Briefcase,
  HeartHandshake,
  Anchor,
  Compass,
  Crosshair,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { MISSIONS, TEAMS_META, WEAPON_CATALOG } from '../data/catalog';
import { TouchControls } from './TouchControls';
import { BloodlineVaultWidget } from './BloodlineVaultWidget';
import { OraIcon } from './OraIcon';
import type {
  BuildPieceType,
  ChatMessage,
  EmoteId,
  ExperienceMode,
  ExplorerGadget,
  HudSnapshot,
  MissionId,
  PlayStyleMode,
  UserProfile,
  WeaponId,
} from '../types/game';

interface GameHUDProps {
  hud: HudSnapshot;
  username: string;
  roomCode: string;
  streamSnipeProtect?: boolean;
  playerIsLive?: boolean;
  playerStreamPlatform?: string;
  showEmoteWheel: boolean;
  onCloseEmoteWheel: () => void;
  onTriggerEmote: (emote: EmoteId) => void;
  onOpenShop: (tab?: 'outfits' | 'bux') => void;
  onOpenAvatar: () => void;
  onOpenWorkbench: () => void;
  onOpenDiplomacy: () => void;
  onOpenQuickChat: () => void;
  onOpenWorldBuilder: () => void;
  onOpenConstruction: () => void;
  onOpenEntrepreneur: () => void;
  experienceMode: ExperienceMode;
  activeWorldTitle?: string | null;
  activeWorldTipEnabled?: boolean;
  onTipActiveWorld?: () => void;
  profile?: UserProfile | null;
  vaultSecondsLeft?: number;
  onRunSmartSplit?: (amount: number) => void;
  chatMessages: ChatMessage[];
  mutedPlayerIds: string[];
  onSwitchWeapon: (id: WeaponId) => void;
  onCycleWeapon: () => void;
  onReload: () => void;
  onSetPlayStyle?: (style: PlayStyleMode) => void;
  onSetGadget?: (gadget: ExplorerGadget) => void;
  onCycleGadget?: () => void;
  onTouchAimToggle: (active: boolean) => void;
  onToggleMute: () => void;
  onCycleTime: () => void;
  onReturnLobby: () => void;
  onLaunchMission: (id: MissionId) => void;
  onClearWanted: () => void;
  onLeavePortal: () => void;
  touchUIEnabled: boolean;
  onOpenSettings: () => void;
  onSetBuildPiece: (piece: BuildPieceType) => void;
  onToggleBuildMode: () => void;
  onTouchMove: (x: number, y: number, sprinting: boolean) => void;
  onTouchLookDelta: (dx: number, dy: number) => void;
  onTouchBoostHold: (active: boolean) => void;
  onTouchDriftHold: (active: boolean) => void;
  onTouchAction: (action: 'jump' | 'fire' | 'interact' | 'build' | 'boost') => void;
}

export function GameHUD({
  hud,
  username,
  roomCode,
  streamSnipeProtect,
  playerIsLive,
  playerStreamPlatform,
  showEmoteWheel,
  onCloseEmoteWheel,
  onTriggerEmote,
  onOpenShop,
  onOpenAvatar,
  onOpenWorkbench,
  onOpenDiplomacy,
  onOpenQuickChat,
  onOpenWorldBuilder,
  onOpenConstruction,
  onOpenEntrepreneur,
  experienceMode,
  activeWorldTitle,
  activeWorldTipEnabled,
  onTipActiveWorld,
  profile,
  vaultSecondsLeft = 30,
  onRunSmartSplit,
  chatMessages,
  mutedPlayerIds,
  onSwitchWeapon,
  onCycleWeapon,
  onReload,
  onSetPlayStyle,
  onSetGadget,
  onCycleGadget,
  onTouchAimToggle,
  onToggleMute,
  onCycleTime,
  onReturnLobby,
  onLaunchMission,
  onClearWanted,
  onLeavePortal,
  touchUIEnabled,
  onOpenSettings,
  onSetBuildPiece,
  onToggleBuildMode,
  onTouchMove,
  onTouchLookDelta,
  onTouchBoostHold,
  onTouchDriftHold,
  onTouchAction,
}: GameHUDProps) {
  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const [showMissionPicker, setShowMissionPicker] = useState(false);

  // Draw crisp circular Mini-Radar on canvas
  useEffect(() => {
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const half = size * 0.5;
    const range = 90;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    // Background
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    [0.35, 0.7].forEach((f) => {
      ctx.beginPath();
      ctx.arc(half, half, half * f, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();

    // Rotate blips relative to camera heading so UP = forward
    const cos = Math.cos(hud.playerHeading);
    const sin = Math.sin(hud.playerHeading);
    hud.radarBlips.forEach((b) => {
      const rx = (b.dx * cos - b.dz * sin) / range;
      const rz = (b.dx * sin + b.dz * cos) / range;
      const clampedDist = Math.min(0.92, Math.hypot(rx, rz));
      const ang = Math.atan2(rz, rx);
      const px = half + Math.cos(ang) * clampedDist * half;
      const py = half + Math.sin(ang) * clampedDist * half;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(px, py, b.type === 'convoy' || b.type === 'checkpoint' ? 4.5 : b.type === 'portal' ? 3.8 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player chevron
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(half, half - 5);
    ctx.lineTo(half - 4, half + 4);
    ctx.lineTo(half + 4, half + 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Outer ring
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }, [hud.radarBlips, hud.playerHeading]);

  const formatTimer = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  };

  const bloomPx = Math.round((hud.aiming ? 3 : 8) + hud.crosshairBloom * 14);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* Adaptive Multi-Touch Controls: look zone sits at z-0, buttons at z-30 */}
      {touchUIEnabled && (
        <TouchControls
          inVehicle={hud.inVehicle}
          buildMode={hud.buildMode}
          buildPiece={hud.buildPiece}
          activeWeapon={hud.activeWeapon}
          aiming={hud.aiming}
          nearVehicle={hud.nearVehicle}
          nearChest={hud.nearChest}
          nearPortal={hud.nearPortal}
          experienceMode={experienceMode}
          activeGadget={hud.activeGadget}
          onCycleGadget={onCycleGadget}
          onMove={onTouchMove}
          onLookDelta={onTouchLookDelta}
          onAction={onTouchAction}
          onCycleWeapon={onCycleWeapon}
          onReload={onReload}
          onAimToggle={onTouchAimToggle}
          onBoostHold={onTouchBoostHold}
          onDriftHold={onTouchDriftHold}
          onSetBuildPiece={onSetBuildPiece}
        />
      )}

      {/* Shield-Crack Impact Flash Border */}
      {hud.shieldCrackFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 90px ${hud.shield > 0 ? 'rgba(34, 211, 238, 0.7)' : 'rgba(244, 63, 94, 0.75)'}`,
            opacity: hud.shieldCrackFlash,
          }}
        />
      )}

      {/* 3D-Projected Floating Gamertags, Portal Labels & Convoy HP */}
      {hud.tags.map((t) => (
        <div
          key={t.id}
          className="absolute -translate-x-1/2 -translate-y-full text-center whitespace-nowrap"
          style={{ left: t.x, top: t.y }}
        >
          {t.kind === 'gamertag' && (
            <div
              className="px-2 py-0.5 rounded bg-slate-950/88 border text-[11px] font-display font-bold tracking-wide flex items-center gap-1.5"
              style={{ borderColor: t.color, color: '#f8fafc' }}
            >
              {t.team && (
                <span className="text-[9px] font-mono-num" style={{ color: TEAMS_META[t.team]?.hex ?? '#94a3b8' }}>
                  {TEAMS_META[t.team]?.short}
                </span>
              )}
              <span>{t.label}</span>
              {t.isLive && (
                <span
                  className="px-1 py-0.5 rounded text-[8px] font-extrabold text-white tracking-wider flex items-center gap-0.5"
                  style={{ backgroundColor: '#e11d48', boxShadow: '0 0 8px rgba(225,29,72,0.75)' }}
                >
                  <Tv className="w-2.5 h-2.5" />
                  LIVE{t.streamPlatform ? `·${t.streamPlatform.slice(0, 2).toUpperCase()}` : ''}
                </span>
              )}
              {!t.isLive && t.socialBadge === 'twitch' && (
                <span className="px-1 py-0.5 rounded text-[8px] font-extrabold bg-[#9146FF] text-white">TW</span>
              )}
              {!t.isLive && t.socialBadge === 'discord' && (
                <span className="px-1 py-0.5 rounded text-[8px] font-extrabold bg-[#5865F2] text-white">DC</span>
              )}
              {!t.isLive && t.socialBadge === 'x' && (
                <span className="px-1 py-0.5 rounded text-[8px] font-extrabold bg-black border border-white/30 text-white">𝕏</span>
              )}
              {t.stance === 'hostile' && <span className="text-[9px] text-rose-400">!</span>}
            </div>
          )}
          {t.kind === 'portal' && (
            <div className="px-2.5 py-1 rounded bg-slate-950/88 border" style={{ borderColor: t.color }}>
              <div className="font-display font-bold text-xs" style={{ color: t.color }}>{t.label}</div>
              {t.subLabel && <div className="text-[10px] text-slate-300">{t.subLabel}</div>}
            </div>
          )}
          {t.kind === 'convoy' && (
            <div className="px-2.5 py-1 rounded bg-slate-950/90 border border-amber-400">
              <div className="font-display text-[11px] font-bold text-amber-400">{t.label}</div>
              <div className="w-28 h-1.5 bg-slate-800 rounded overflow-hidden mt-0.5">
                <div className="h-full bg-amber-400" style={{ width: `${Math.max(0, (t.hpRatio ?? 0) * 100)}%` }} />
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Floating Reward & Damage Popups */}
      {hud.popups.map((p) => (
        <div
          key={p.id}
          className={`absolute -translate-x-1/2 -translate-y-1/2 font-display font-extrabold font-mono-num ${
            p.isCrit ? 'text-base' : 'text-sm'
          }`}
          style={{ left: p.x, top: p.y, color: p.color, opacity: p.alpha, textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}
        >
          {p.text}
        </div>
      ))}

      {/* Dynamic Blooming Crosshair + Hit-Marker Flash */}
      {!hud.buildMode && !hud.inVehicle && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <span
              className={`absolute w-1 h-1 rounded-full ${hud.aiming ? 'bg-amber-300' : 'bg-cyan-300'}`}
            />
            <span
              className="absolute w-0.5 h-2.5 bg-cyan-200/85"
              style={{ transform: `translateY(-${bloomPx}px)` }}
            />
            <span
              className="absolute w-0.5 h-2.5 bg-cyan-200/85"
              style={{ transform: `translateY(${bloomPx}px)` }}
            />
            <span
              className="absolute w-2.5 h-0.5 bg-cyan-200/85"
              style={{ transform: `translateX(-${bloomPx}px)` }}
            />
            <span
              className="absolute w-2.5 h-0.5 bg-cyan-200/85"
              style={{ transform: `translateX(${bloomPx}px)` }}
            />
            {hud.hitMarkerFlash > 0.04 && (
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ opacity: hud.hitMarkerFlash }}
              >
                <span
                  className={`absolute w-3.5 h-0.5 rotate-45 -translate-x-1.5 -translate-y-1.5 ${
                    hud.hitMarkerCrit ? 'bg-amber-300' : 'bg-white'
                  }`}
                />
                <span
                  className={`absolute w-3.5 h-0.5 -rotate-45 translate-x-1.5 -translate-y-1.5 ${
                    hud.hitMarkerCrit ? 'bg-amber-300' : 'bg-white'
                  }`}
                />
                <span
                  className={`absolute w-3.5 h-0.5 -rotate-45 -translate-x-1.5 translate-y-1.5 ${
                    hud.hitMarkerCrit ? 'bg-amber-300' : 'bg-white'
                  }`}
                />
                <span
                  className={`absolute w-3.5 h-0.5 rotate-45 translate-x-1.5 translate-y-1.5 ${
                    hud.hitMarkerCrit ? 'bg-amber-300' : 'bg-white'
                  }`}
                />
              </div>
            )}
          </div>
          {hud.reloading && (
            <div className="text-center text-[10px] font-display font-bold text-amber-300 mt-1">
              RELOADING
            </div>
          )}
        </div>
      )}

      {/* Compact Two-Row Top HUD for Portrait Mobile (zero overlap!) */}
      <div
        className="md:hidden fixed left-0 right-0 z-20 flex flex-col gap-1.5 pointer-events-none"
        style={{
          top: 'max(0.5rem, env(safe-area-inset-top, 0.5rem))',
          paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0.5rem))',
          paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0.5rem))',
        }}
      >
        {/* Row 1: Compact HP/SH + Currency + Core Actions */}
        <div className="flex items-center justify-between gap-1.5 pointer-events-auto">
          <div className="hud-surface rounded-lg px-2 py-1 flex items-center gap-2 text-[10px] shrink-0">
            <span className="flex items-center gap-1 font-mono-num font-bold text-cyan-300">
              <Shield className="w-3 h-3 shrink-0" />
              {hud.shield}
            </span>
            <span className="flex items-center gap-1 font-mono-num font-bold text-emerald-300">
              <Heart className="w-3 h-3 shrink-0" />
              {hud.health}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenShop('bux')}
            className="hud-surface rounded-lg px-2 py-1 text-[10px] font-mono-num font-bold flex items-center gap-1.5 cursor-pointer min-w-0"
          >
            <span className="text-emerald-400 truncate">${hud.cash.toLocaleString()}</span>
            <span className="text-amber-400 inline-flex items-center gap-0.5 shrink-0">
              <OraIcon className="w-3 h-3" />
              {hud.cityBux.toLocaleString()}
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              title="Mute"
              className="hud-surface rounded-lg p-1.5 text-slate-200 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              className="hud-surface rounded-lg p-1.5 text-slate-200 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onReturnLobby}
              title="Lobby"
              className="hud-surface rounded-lg p-1.5 text-slate-200 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Row 2: Play Style Pill + Secrets + Scrollable Quick Action Icons */}
        <div className="flex items-center gap-1.5 overflow-x-auto modal-scroll-x pb-0.5 pointer-events-auto">
          {experienceMode === 'arena' ? (
            <span className="px-2 py-1 rounded-md text-[9px] font-display font-extrabold border bg-rose-500/20 border-rose-400/50 text-rose-200 flex items-center gap-1 whitespace-nowrap shrink-0">
              <Swords className="w-3 h-3" />
              <span>ARENA</span>
            </span>
          ) : (
            <div className="flex items-center rounded-md bg-slate-950/92 border border-white/15 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onSetPlayStyle?.('peaceful')}
                className={`px-1.5 py-0.5 rounded text-[9px] font-display font-extrabold flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                  hud.playStyle === 'peaceful' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                <ShieldCheck className="w-2.5 h-2.5" />
                <span>Peaceful</span>
              </button>
              <button
                type="button"
                onClick={() => onSetPlayStyle?.('action')}
                className={`px-1.5 py-0.5 rounded text-[9px] font-display font-extrabold flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                  hud.playStyle === 'action' ? 'bg-rose-500 text-white' : 'text-slate-300'
                }`}
              >
                <Swords className="w-2.5 h-2.5" />
                <span>Action</span>
              </button>
            </div>
          )}

          {experienceMode !== 'arena' && hud.secretsTotal > 0 && (
            <div className="px-2 py-1 rounded-md bg-slate-950/92 border border-amber-400/50 text-[9px] font-display font-extrabold text-amber-200 flex items-center gap-1 whitespace-nowrap shrink-0">
              <Compass className="w-3 h-3 text-amber-400" />
              <span>{hud.secretsFound}/{hud.secretsTotal}</span>
            </div>
          )}

          <button type="button" onClick={onOpenQuickChat} title="Quick-Chat" className="hud-surface rounded-md p-1.5 text-emerald-300 shrink-0 cursor-pointer">
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => onOpenShop('outfits')} title="Shop" className="hud-surface rounded-md p-1.5 text-slate-200 shrink-0 cursor-pointer">
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenWorldBuilder} title="World Studio" className="hud-surface rounded-md p-1.5 text-cyan-300 shrink-0 cursor-pointer">
            <Blocks className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenConstruction} title="Construction" className="hud-surface rounded-md p-1.5 text-amber-400 shrink-0 cursor-pointer">
            <HardHat className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenEntrepreneur} title="Academy" className="hud-surface rounded-md p-1.5 text-emerald-300 shrink-0 cursor-pointer">
            <Briefcase className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenAvatar} title="Avatar" className="hud-surface rounded-md p-1.5 text-cyan-200 shrink-0 cursor-pointer">
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setShowMissionPicker((v) => !v)} title="Missions" className="hud-surface rounded-md p-1.5 text-amber-400 shrink-0 cursor-pointer">
            <Flag className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenDiplomacy} title="Diplomacy" className="hud-surface rounded-md p-1.5 text-cyan-300 shrink-0 cursor-pointer">
            <Handshake className="w-3.5 h-3.5" />
          </button>
        </div>

        {(hud.stuntBanner || hud.activeMission) && (
          <div className="flex flex-col items-center gap-1 pt-0.5 pointer-events-none">
            {hud.activeMission && (
              <div className="hud-surface rounded-lg px-2.5 py-1 flex items-center gap-2 text-[10px]">
                <span className="font-display font-bold text-amber-400">{hud.missionLabel}</span>
                <span className="font-mono-num text-white">{formatTimer(hud.missionTimer)}</span>
              </div>
            )}
            {hud.stuntBanner && (
              <div className="px-3 py-1 rounded-md bg-amber-500 text-slate-950 font-display font-extrabold text-[11px] shadow-lg">
                {hud.stuntBanner}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top Left: Health, Shield, Active Weapon & Roster (Tablet / Landscape / Desktop) */}
      <div className="hidden md:flex absolute z-20 safe-top safe-left flex-col gap-2 max-w-[238px] lg:max-w-[250px] pointer-events-auto">
        <div className="hud-surface rounded-xl p-2 sm:p-3 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between text-xs gap-1.5">
            <div className="flex items-center gap-1 min-w-0">
              <span className="font-display font-bold text-white truncate">{username}</span>
              {playerIsLive && (
                <span
                  className="px-1 py-0.5 rounded text-[8px] font-extrabold text-white tracking-wider shrink-0 flex items-center gap-0.5"
                  style={{ backgroundColor: '#e11d48', boxShadow: '0 0 8px rgba(225,29,72,0.75)' }}
                >
                  <Tv className="w-2.5 h-2.5" />
                  LIVE{playerStreamPlatform ? `·${playerStreamPlatform.slice(0, 2).toUpperCase()}` : ''}
                </span>
              )}
            </div>
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/45 border border-white/10 shrink-0"
              style={{ color: TEAMS_META[hud.playerTeam]?.hex ?? '#06b6d4' }}
            >
              {TEAMS_META[hud.playerTeam]?.short} · Lv {hud.level}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <div className="flex-1 h-2 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-cyan-400 transition-all duration-100" style={{ width: `${(hud.shield / hud.maxShield) * 100}%` }} />
              </div>
              <span className="font-mono-num text-[11px] text-cyan-300 w-7 text-right">{hud.shield}</span>
            </div>

            <div className="flex items-center gap-2">
              <Heart className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <div className="flex-1 h-2 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-400 transition-all duration-100" style={{ width: `${(hud.health / hud.maxHealth) * 100}%` }} />
              </div>
              <span className="font-mono-num text-[11px] text-emerald-300 w-7 text-right">{hud.health}</span>
            </div>
          </div>

          {/* Active Weapon Ammo + Mats */}
          <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
            <span className="truncate font-semibold text-white">
              {hud.reloading ? 'Reloading...' : `${hud.ammoInMag}/${hud.magSize} · ${WEAPON_CATALOG[hud.activeWeapon].short}`}
            </span>
            <span className="font-mono-num text-amber-400 font-bold">{hud.materials} MATS</span>
          </div>

          {/* 3-Slot Weapon Switcher */}
          <div className="grid grid-cols-3 gap-1">
            {(['rifle', 'shotgun', 'sniper'] as WeaponId[]).map((wid, idx) => {
              const active = hud.activeWeapon === wid;
              return (
                <button
                  key={wid}
                  type="button"
                  onClick={() => onSwitchWeapon(wid)}
                  className={`py-1 rounded text-[10px] font-display font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/25 border-cyan-400 text-white'
                      : 'bg-black/30 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {idx + 1} {WEAPON_CATALOG[wid].short}
                </button>
              );
            })}
          </div>
        </div>

        {/* Squad / Lobby Roster */}
        {hud.squad.length > 1 && (
          <div className="hud-surface rounded-xl p-2.5 space-y-1 hidden sm:block max-h-44 overflow-y-auto">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 flex items-center justify-between gap-2">
              <span>ROOM ({hud.squad.length}/8)</span>
              <span className={`font-mono-num text-cyan-300 ${streamSnipeProtect ? 'blur-sm select-none' : ''}`}>
                {roomCode}
              </span>
            </div>
            {hud.squad.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 text-[10px]">
                <span
                  className="font-semibold truncate"
                  style={{
                    color: m.isPlayer
                      ? '#f8fafc'
                      : m.stance === 'hostile'
                        ? '#f87171'
                        : m.stance === 'allied'
                          ? '#34d399'
                          : '#94a3b8',
                  }}
                >
                  {m.isPlayer ? username : m.gamertag}
                </span>
                <span className="text-slate-400 font-mono-num shrink-0">{m.ridingWithPlayer ? 'In Car' : m.status}</span>
              </div>
            ))}
          </div>
        )}

        {/* Recent Filtered Squad Chat Feed */}
        {(() => {
          const recent = chatMessages.filter((m) => !mutedPlayerIds.includes(m.uid)).slice(-3);
          if (recent.length === 0) return null;
          return (
            <div className="hud-surface rounded-xl px-2.5 py-2 space-y-0.5 max-w-[240px]">
              {recent.map((m) => (
                <div key={m.id} className="text-[10px] leading-tight truncate">
                  <span className="font-bold mr-1" style={{ color: TEAMS_META[m.team]?.hex ?? '#94a3b8' }}>
                    {m.sender}:
                  </span>
                  <span className={m.isQuick ? 'text-cyan-200 font-semibold' : 'text-slate-200'}>{m.text}</span>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Top Center: Active Mission / Portal / Stunt Banner (Tablet / Landscape / Desktop) */}
      <div className="hidden md:flex absolute z-20 safe-top left-1/2 -translate-x-1/2 flex-col items-center gap-2 pointer-events-auto">
        {hud.activeMission && (
          <div className="hud-surface rounded-xl px-4 py-2 flex items-center gap-4">
            <div>
              <div className="font-display text-xs font-bold text-amber-400">{hud.missionLabel}</div>
              <div className="text-[11px] text-slate-200 font-mono-num">
                {hud.activeMission === 'convoy'
                  ? `Damage ${Math.round((hud.missionProgress / Math.max(1, hud.missionTarget)) * 100)}%`
                  : `${hud.missionProgress} / ${hud.missionTarget}`}
              </div>
            </div>
            <div className="font-mono-num text-base font-bold text-white border-l border-white/15 pl-3">
              {formatTimer(hud.missionTimer)}
            </div>
          </div>
        )}

        {hud.portalMode === 'obby' && (
          <div className="hud-surface rounded-xl px-4 py-2 flex items-center gap-4">
            <div>
              <div className="font-display text-xs font-bold text-cyan-400">SKY OBBY</div>
              <div className="text-[11px] text-slate-200 font-mono-num">
                Checkpoint {hud.obbyCheckpoint}/{hud.obbyTotalCheckpoints} · {hud.obbyTimer.toFixed(1)}s
              </div>
            </div>
            <button
              type="button"
              onClick={onLeavePortal}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white cursor-pointer"
            >
              Exit
            </button>
          </div>
        )}

        {hud.portalMode === 'arena' && (
          <div className="hud-surface rounded-xl px-4 py-2 flex items-center gap-4">
            <div>
              <div className="font-display text-xs font-bold text-red-400">SURVIVAL ARENA · WAVE {hud.arenaWave}</div>
              <div className="text-[11px] text-slate-200 font-mono-num">
                Drones Left {hud.arenaRemaining} · Score {hud.arenaScore}
              </div>
            </div>
            <button
              type="button"
              onClick={onLeavePortal}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white cursor-pointer"
            >
              Exit
            </button>
          </div>
        )}

        {hud.stuntBanner && (
          <div className="px-4 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-display font-extrabold text-sm tracking-wide shadow-lg">
            {hud.stuntBanner}
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-center pointer-events-auto">
          {experienceMode === 'arena' ? (
            <span className="px-2.5 py-1 rounded-md text-[10px] font-display font-extrabold tracking-wider border bg-rose-500/20 border-rose-400/50 text-rose-200 flex items-center gap-1">
              <Swords className="w-3 h-3" />
              <span>ACTION ARENA · COMBAT ON</span>
            </span>
          ) : (
            <div className="flex items-center rounded-lg bg-slate-950/90 border border-white/15 p-0.5 shadow-lg">
              <button
                type="button"
                onClick={() => onSetPlayStyle?.('peaceful')}
                title="Peaceful Explorer — Zero PvP damage"
                className={`px-2 py-1 rounded-md text-[10px] font-display font-extrabold tracking-wide flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  hud.playStyle === 'peaceful'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Peaceful</span>
              </button>
              <button
                type="button"
                onClick={() => onSetPlayStyle?.('action')}
                title="Open Action — Opt-in PvP against other Action players"
                className={`px-2 py-1 rounded-md text-[10px] font-display font-extrabold tracking-wide flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  hud.playStyle === 'action'
                    ? 'bg-rose-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Swords className="w-3 h-3" />
                <span>Action</span>
              </button>
            </div>
          )}

          {experienceMode !== 'arena' && hud.secretsTotal > 0 && (
            <div
              className={`px-2.5 py-1 rounded-md border text-[10px] font-display font-extrabold tracking-wide flex items-center gap-1.5 whitespace-nowrap ${
                hud.secretsFound >= hud.secretsTotal
                  ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                  : 'bg-slate-950/90 border-amber-400/50 text-amber-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                Secrets Found: {hud.secretsFound} / {hud.secretsTotal}
              </span>
            </div>
          )}

          {activeWorldTitle && (
            <div className="px-2.5 py-1 rounded-md bg-slate-950/90 border border-cyan-400/45 text-[10px] font-bold text-cyan-200 flex items-center gap-2">
              <span>World: {activeWorldTitle}</span>
              {activeWorldTipEnabled && onTipActiveWorld && (
                <button
                  type="button"
                  onClick={onTipActiveWorld}
                  className="px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <HeartHandshake className="w-3 h-3" />
                  <span>Tip $50</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Top Right: Currency, Quick Buttons, Wanted Stars & Mini-Radar (Tablet / Landscape / Desktop) */}
      <div className="hidden md:flex absolute z-20 safe-top safe-right flex-col items-end gap-1.5 sm:gap-2 max-w-none pointer-events-auto">
        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => onOpenShop('bux')}
            className="hud-surface rounded-lg px-2.5 py-1.5 text-xs font-mono-num font-bold flex items-center gap-2 hover:border-amber-400/60 cursor-pointer"
          >
            <span className="text-emerald-400">${hud.cash.toLocaleString()}</span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-400 flex items-center gap-1">
              <OraIcon className="w-3.5 h-3.5" />
              <span>{hud.cityBux.toLocaleString()} Oras</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowMissionPicker((v) => !v)}
            title="Missions"
            className="hud-surface rounded-lg p-2 text-amber-400 hover:text-white cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenDiplomacy}
            title="Allegiance & Diplomacy (Y)"
            className="hud-surface rounded-lg p-2 text-cyan-300 hover:text-white cursor-pointer"
          >
            <Handshake className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenWorldBuilder}
            title="3D World Builder Studio"
            className="hud-surface rounded-lg p-2 text-cyan-300 hover:text-white cursor-pointer"
          >
            <Blocks className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenConstruction}
            title="Construction Contracts"
            className="hud-surface rounded-lg p-2 text-amber-400 hover:text-white cursor-pointer"
          >
            <HardHat className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenEntrepreneur}
            title="Entrepreneur Academy"
            className="hud-surface rounded-lg p-2 text-emerald-300 hover:text-white cursor-pointer"
          >
            <Briefcase className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenQuickChat}
            title="Quick-Chat & Emotes (T)"
            className="hud-surface rounded-lg p-2 text-emerald-300 hover:text-white cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
          </button>

          {experienceMode === 'arena' && (
            <button
              type="button"
              onClick={onOpenWorkbench}
              title="Weapon Workbench (U)"
              className="hud-surface rounded-lg p-2 text-amber-300 hover:text-white cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenShop('outfits')}
            title="Item Shop (B)"
            className="hud-surface rounded-lg p-2 text-slate-200 hover:text-amber-400 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenAvatar}
            title="Avatar Studio (C)"
            className="hud-surface rounded-lg p-2 text-slate-200 hover:text-cyan-400 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCycleTime}
            title="Day / Sunset / Night (T)"
            className="hud-surface rounded-lg p-2 text-slate-200 hover:text-white cursor-pointer hidden sm:flex"
          >
            {hud.timeOfDay === 'day' ? <Sun className="w-4 h-4" /> : hud.timeOfDay === 'sunset' ? <Sunset className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title="Mute (M)"
            className="hud-surface rounded-lg p-2 text-slate-200 hover:text-white cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings &amp; Controls"
            className="hud-surface rounded-lg p-2 text-slate-200 hover:text-cyan-400 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onReturnLobby}
            title="Main Menu"
            className="hud-surface rounded-lg p-2 text-slate-200 hover:text-red-400 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Wanted Stars */}
        {hud.wantedStars > 0 && (
          <div className="hud-surface rounded-lg px-2.5 py-1 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-3.5 h-3.5 ${s <= hud.wantedStars ? 'text-red-500 fill-red-500' : 'text-slate-700'}`}
              />
            ))}
            <button
              type="button"
              onClick={onClearWanted}
              className="ml-1.5 text-[10px] font-semibold text-cyan-300 hover:text-white cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        {/* Mini-Radar */}
        <canvas ref={radarRef} width={116} height={116} className="rounded-full shadow-xl hidden sm:block" />

        {/* Glowing Bloodline Vault HUD Widget (peaceful & career modes) */}
        {profile && onRunSmartSplit && experienceMode !== 'arena' && (
          <div className="hidden md:block">
            <BloodlineVaultWidget
              profile={profile}
              secondsToNextTick={vaultSecondsLeft}
              compact
              onRunSmartSplit={onRunSmartSplit}
              onOpenEntrepreneur={onOpenEntrepreneur}
            />
          </div>
        )}

        {/* Quick Mission Picker dropdown */}
        {showMissionPicker && (
          <div className="hud-surface rounded-xl p-3 w-64 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-white">Launch Co-Op Mission</span>
              <button type="button" onClick={() => setShowMissionPicker(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {MISSIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onLaunchMission(m.id);
                  setShowMissionPicker(false);
                }}
                className="w-full text-left p-2 rounded-lg bg-slate-900 border border-white/10 hover:border-cyan-400 cursor-pointer"
              >
                <div className="font-display text-xs font-bold text-white">{m.title}</div>
                <div className="text-[10px] text-amber-400 font-mono-num">
                  ${m.totalCash.toLocaleString()} · {m.totalBux} Oras
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interaction Prompt */}
      {hud.interactPrompt && !touchUIEnabled && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-slate-950/92 border border-cyan-400 text-xs font-display font-bold text-cyan-300 tracking-wide">
          {hud.interactPrompt}
        </div>
      )}

      {/* Bottom Center: Build Bar / Vehicle Speedometer / Gadget Switcher / Keybind Hints */}
      <div
        className={`absolute z-20 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto max-w-[96vw] ${
          touchUIEnabled ? 'bottom-36 md:bottom-3' : ''
        }`}
        style={!touchUIEnabled ? { bottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' } : undefined}
      >
        {hud.buildMode && (
          <div className="hud-surface rounded-xl px-3 py-2 flex items-center gap-2">
            <Hammer className="w-4 h-4 text-cyan-400" />
            {(['wall', 'ramp', 'floor'] as BuildPieceType[]).map((piece, idx) => (
              <button
                key={piece}
                type="button"
                onClick={() => onSetBuildPiece(piece)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                  hud.buildPiece === piece ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {idx + 1} · {piece}
              </button>
            ))}
            <button
              type="button"
              onClick={onToggleBuildMode}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Done (Q)
            </button>
          </div>
        )}

        {hud.inVehicle && (
          <div className="hud-surface rounded-xl px-4 py-2.5 flex items-center gap-4">
            <div className="text-center">
              <div className="font-display font-extrabold text-2xl text-white font-mono-num leading-none">
                {hud.speedKmh}
              </div>
              <div className="text-[10px] text-slate-400">
                KM/H · {hud.gear < 0 ? 'R' : `G${hud.gear}`}
              </div>
            </div>
            <div className="w-24 space-y-1">
              <div className="flex justify-between text-[10px] font-semibold">
                <span className="text-cyan-400">NITRO</span>
                <span className="font-mono-num text-white">{hud.boostCharge}%</span>
              </div>
              <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-cyan-400" style={{ width: `${hud.boostCharge}%` }} />
              </div>
            </div>
            <div className="w-24 space-y-1">
              <div className="flex justify-between text-[10px] font-semibold">
                <span className="text-amber-400">DRIFT</span>
                <span className="font-mono-num text-white">{hud.driftCharge}%</span>
              </div>
              <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${hud.driftCharge}%` }} />
              </div>
            </div>
            <div className="text-[10px] font-mono-num text-slate-300 border-l border-white/10 pl-3">
              {hud.passengers}/4
            </div>
          </div>
        )}

        {!hud.buildMode && !hud.inVehicle && experienceMode !== 'arena' && onSetGadget && (
          <div className="hud-surface rounded-xl px-2 py-1.5 flex items-center gap-1.5">
            {(
              [
                { id: 'grapple' as ExplorerGadget, key: '1', label: 'Grapple', icon: Anchor, activeCls: 'bg-cyan-500 text-slate-950' },
                { id: 'blaster' as ExplorerGadget, key: '2', label: 'Blaster', icon: Sparkles, activeCls: 'bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-slate-950' },
                { id: 'pulse' as ExplorerGadget, key: '3', label: 'Pulse', icon: Crosshair, activeCls: 'bg-rose-500 text-white' },
              ]
            ).map((g) => {
              const Icon = g.icon;
              const isAct = hud.activeGadget === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSetGadget(g.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    isAct ? g.activeCls : 'bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{g.key} · {g.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {!touchUIEnabled && (
          <div className="hud-surface rounded-lg px-3.5 py-1.5 hidden sm:flex items-center gap-2.5 text-[10px] text-slate-300 whitespace-nowrap">
            <span><strong className="text-white">WASD</strong> Move</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">1-3</strong> {experienceMode === 'arena' ? 'Weapons' : 'Gadgets'}</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">RMB</strong> Aim</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">R</strong> Reload</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">E</strong> Car/Chest</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">Q</strong> Build</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">T</strong> Chat/Emotes</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">Y</strong> Diplomacy</span>
            <span className="text-slate-600">·</span>
            <span><strong className="text-white">U</strong> Guns</span>
          </div>
        )}
      </div>

      {/* Emote Quick Wheel */}
      {showEmoteWheel && (
        <div className="screen-overlay-scroll custom-scroll z-40 bg-black/45 pointer-events-auto" onClick={onCloseEmoteWheel}>
          <div className="modal-surface modal-card-auto rounded-2xl p-5 w-full max-w-sm space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-8">
              <h3 className="font-display text-sm font-bold text-white">Trigger Emote</h3>
              <button type="button" onClick={onCloseEmoteWheel} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['wave', 'dance', 'salute', 'backflip'] as EmoteId[]).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    onTriggerEmote(em);
                    onCloseEmoteWheel();
                  }}
                  className="px-4 py-3 rounded-lg bg-slate-900 border border-white/12 hover:border-cyan-400 font-display text-sm font-bold text-white capitalize cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Portrait Mobile Mission Picker Modal */}
      {showMissionPicker && (
        <div
          className="md:hidden screen-overlay-scroll custom-scroll z-40 bg-black/60 pointer-events-auto"
          onClick={() => setShowMissionPicker(false)}
        >
          <div
            className="modal-surface modal-card-auto rounded-2xl p-4 w-full max-w-sm space-y-2.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="font-display text-sm font-bold text-white">Launch Co-Op Mission</span>
              <button
                type="button"
                onClick={() => setShowMissionPicker(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {MISSIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onLaunchMission(m.id);
                  setShowMissionPicker(false);
                }}
                className="w-full text-left p-3 rounded-lg bg-slate-900 border border-white/10 hover:border-cyan-400 cursor-pointer"
              >
                <div className="font-display text-sm font-bold text-white">{m.title}</div>
                <div className="text-[11px] text-amber-400 font-mono-num mt-0.5">
                  ${m.totalCash.toLocaleString()} · {m.totalBux} {m.totalBux === 1 ? 'Ora' : 'Oras'}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
