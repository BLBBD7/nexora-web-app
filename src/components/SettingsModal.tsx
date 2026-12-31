import { useState } from 'react';
import {
  X,
  Smartphone,
  Monitor,
  Volume2,
  VolumeX,
  Sun,
  Sunset,
  Moon,
  Crosshair,
  Music,
  LogOut,
  UserCircle2,
  Radio,
  FileText,
  ShieldCheck,
  Trash2,
  Swords,
} from 'lucide-react';
import type { GraphicsQuality, PlayStyleMode, TimeOfDay, UserProfile } from '../types/game';
import type { LegalTab } from './LegalModal';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  profile: UserProfile | null;
  touchUIEnabled: boolean;
  isTouchDevice: boolean;
  graphicsQuality: GraphicsQuality;
  timeOfDay: TimeOfDay;
  muted: boolean;
  musicEnabled: boolean;
  inGame: boolean;
  playStyle?: PlayStyleMode;
  onChangePlayStyle?: (style: PlayStyleMode) => void;
  onToggleTouchUI: (enabled: boolean) => void;
  onChangeGraphics: (quality: GraphicsQuality) => void;
  onCycleTime: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onLockPointer?: () => void;
  onOpenCreatorHub: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  onDeleteAccount: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignOut: () => void;
  onClose: () => void;
}

const PROVIDER_LABELS: Record<UserProfile['provider'], string> = {
  google: 'Google Account',
  x: 'X Account',
  twitch: 'Twitch Account',
  discord: 'Discord Account',
  email: 'Email Account',
  guest: 'Guest Session',
};

function AccountBanner({
  profile,
  onSignOut,
}: {
  profile: UserProfile | null;
  onSignOut: () => void;
}) {
  const isGuest = !profile || profile.provider === 'guest';
  const statusLabel = profile ? PROVIDER_LABELS[profile.provider] : 'Signed Out';
  const primaryText = profile?.email
    ? profile.email
    : profile
      ? isGuest
        ? `${profile.username} (Local Guest)`
        : profile.username
      : 'Not signed in';

  return (
    <div className="p-3 rounded-xl bg-slate-950 border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border ${
            isGuest
              ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
              : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
          }`}
        >
          <UserCircle2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-white truncate max-w-[200px] sm:max-w-[230px]">
              {primaryText}
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                isGuest
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
              }`}
            >
              {statusLabel}
            </span>
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            {profile
              ? isGuest
                ? 'Switch to Google or Email to sync across devices'
                : `Signed in as ${profile.username} · Lv.${profile.level}`
              : 'Sign in to save progress'}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onSignOut}
        className="w-full sm:w-auto shrink-0 px-3 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Sign Out / Switch Account</span>
      </button>
    </div>
  );
}

export function SettingsModal({
  profile,
  touchUIEnabled,
  isTouchDevice,
  graphicsQuality,
  timeOfDay,
  muted,
  musicEnabled,
  inGame,
  playStyle = 'peaceful',
  onChangePlayStyle,
  onToggleTouchUI,
  onChangeGraphics,
  onCycleTime,
  onToggleMute,
  onToggleMusic,
  onLockPointer,
  onOpenCreatorHub,
  onOpenLegal,
  onDeleteAccount,
  onSignOut,
  onClose,
}: SettingsModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSignOutClick = () => {
    onClose();
    onSignOut();
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const res = await onDeleteAccount();
    setDeleting(false);
    if (!res.ok) {
      setDeleteError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/78" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-md p-4 sm:p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-white leading-tight">Settings &amp; Controls</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Detected device: {isTouchDevice ? 'Touch (Phone / Tablet)' : 'Desktop / Laptop'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prominent Free-Will Play Style Switch (Top of Settings) */}
        {onChangePlayStyle && (
          <div className="p-3 rounded-xl bg-slate-950/90 border border-white/15 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-xs font-extrabold uppercase tracking-wide text-white">
                Play Style · Instant Switch
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                  playStyle === 'peaceful'
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                }`}
              >
                {playStyle === 'peaceful' ? 'PvP OFF' : 'OPT-IN PvP'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangePlayStyle('peaceful')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer active:scale-[0.98] ${
                  playStyle === 'peaceful'
                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.25)]'
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Peaceful Explorer</span>
                </div>
                <div className="text-[10px] text-slate-300/90 mt-1">Zero PvP damage · Protected</div>
              </button>
              <button
                type="button"
                onClick={() => onChangePlayStyle('action')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer active:scale-[0.98] ${
                  playStyle === 'action'
                    ? 'bg-rose-500/22 border-rose-400 text-white shadow-[0_0_16px_rgba(244,63,94,0.25)]'
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold">
                  <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Open Action</span>
                </div>
                <div className="text-[10px] text-slate-300/90 mt-1">Combat vs Action players &amp; drones</div>
              </button>
            </div>
            <p className="text-[10px] text-slate-400 leading-snug">
              Switch instantly without leaving your room. Peaceful players always stay immune to PvP damage.
            </p>
          </div>
        )}

        {/* Top Account Status Badge & Sign Out / Switch Account */}
        <AccountBanner profile={profile} onSignOut={handleSignOutClick} />

        {profile?.juniorSafeMode && (
          <div className="px-3 py-2 rounded-lg bg-cyan-500/12 border border-cyan-400/40 text-xs text-cyan-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Junior Safe Mode active (anonymous Guest, preset quick-chat, Parent / Guardian Authorization required for Oras packs).</span>
          </div>
        )}

        {/* Graphics Quality */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">Graphics Quality</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeGraphics('low')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                graphicsQuality === 'low'
                  ? 'bg-cyan-500/15 border-cyan-400 text-white'
                  : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <Smartphone className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Low / Mobile</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">1.25x cap · No shadows · 60 FPS target</div>
            </button>

            <button
              type="button"
              onClick={() => onChangeGraphics('high')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                graphicsQuality === 'high'
                  ? 'bg-cyan-500/15 border-cyan-400 text-white'
                  : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <Monitor className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>High / Desktop</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">2x retina cap · Soft shadows</div>
            </button>
          </div>
        </div>

        {/* Touch UI Toggle */}
        <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-slate-950 border border-white/10">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white">On-Screen Touch UI</div>
            <div className="text-xs text-slate-400">Thumbstick, right drag camera &amp; action buttons</div>
          </div>
          <button
            type="button"
            onClick={() => onToggleTouchUI(!touchUIEnabled)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              touchUIEnabled ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {touchUIEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* 2027 Synth-Bass Background Groove Toggle */}
        <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-slate-950 border border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <Music className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">2027 Synth-Bass Groove</div>
              <div className="text-xs text-slate-400">Dynamic lobby &amp; action procedural beat</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMusic}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              musicEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {musicEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Lighting & Audio row */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCycleTime}
            className="h-11 px-3 rounded-lg bg-slate-950 border border-white/10 hover:border-white/25 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            {timeOfDay === 'day' ? <Sun className="w-4 h-4 text-amber-400" /> : timeOfDay === 'sunset' ? <Sunset className="w-4 h-4 text-orange-400" /> : <Moon className="w-4 h-4 text-cyan-300" />}
            <span>Sky: {timeOfDay.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="h-11 px-3 rounded-lg bg-slate-950 border border-white/10 hover:border-white/25 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>{muted ? 'Audio Muted' : 'Audio On'}</span>
          </button>
        </div>

        {inGame && !touchUIEnabled && onLockPointer && (
          <button
            type="button"
            onClick={() => {
              onLockPointer();
              onClose();
            }}
            className="w-full h-11 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-cyan-500/30 cursor-pointer"
          >
            <Crosshair className="w-4 h-4" />
            <span>Lock Mouse Cursor (FPS / TPS Look)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenCreatorHub();
          }}
          className="w-full h-11 rounded-lg bg-rose-500/15 border border-rose-400/45 text-rose-200 hover:bg-rose-500/25 hover:text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <Radio className="w-4 h-4 text-rose-400" />
          <span>Streamer / Creator Hub{profile?.isLive ? ' · LIVE' : ''}</span>
        </button>

        {/* Install App (PWA) */}
        <PWAInstallButton variant="settings" />

        {/* Legal & Policies */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="h-10 px-3 rounded-lg bg-slate-950 border border-white/10 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            <span>Terms of Service</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="h-10 px-3 rounded-lg bg-slate-950 border border-white/10 hover:border-emerald-400/50 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Privacy Policy</span>
          </button>
        </div>

        {/* Delete Account & Wipe Data */}
        {profile && (
          <div className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/35 space-y-2.5">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full h-10 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/60 text-rose-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Account &amp; Wipe Data</span>
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-rose-200 leading-relaxed">
                  Permanently deletes your <strong>/users/{profile.uid.slice(0, 8)}...</strong> database record, local saves, and Firebase Auth login. This cannot be undone.
                </p>
                {deleteError && (
                  <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-400/40 rounded-lg p-2">
                    {deleteError}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      setConfirmDelete(false);
                      setDeleteError(null);
                    }}
                    className="h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleConfirmDelete}
                    className="h-9 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                  >
                    {deleting ? 'Wiping...' : 'Yes, Delete Forever'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Account Status Badge & Sign Out / Switch Account */}
        <div className="pt-2 border-t border-white/10">
          <AccountBanner profile={profile} onSignOut={handleSignOutClick} />
        </div>
      </div>
    </div>
  );
}

