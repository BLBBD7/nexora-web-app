import { useState } from 'react';
import {
  Play,
  Users,
  User,
  ShoppingBag,
  Sparkles,
  LogOut,
  Copy,
  Check,
  X,
  Trophy,
  Sun,
  Sunset,
  Moon,
  Volume2,
  VolumeX,
  Settings,
  Wrench,
  Zap,
  Radio,
  ShieldAlert,
  Crown,
  Car,
  Blocks,
  HardHat,
  Briefcase,
  Compass,
  Crosshair,
  Plus,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { BATTLE_PASS_XP_PER_TIER, SEASON_1_BATTLE_PASS_TIERS } from '../data/catalog';
import { MISSIONS, TEAMS_META } from '../data/catalog';
import {
  CONSTRUCTION_CONTRACTS,
  EXPERIENCE_MODES,
  WORLD_GENRE_META,
} from '../data/platformCatalog';
import { generateRoomCode } from '../services/profileService';
import { OraIcon } from './OraIcon';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  CommunityWorld,
  ExperienceMode,
  MissionId,
  PlayMode,
  PlayStyleMode,
  RoomState,
  TeamId,
  TimeOfDay,
  UserProfile,
} from '../types/game';

interface LobbyOverlayProps {
  profile: UserProfile;
  playMode: PlayMode;
  experienceMode: ExperienceMode;
  playStyle: PlayStyleMode;
  playerTeam: TeamId;
  room: RoomState;
  timeOfDay: TimeOfDay;
  muted: boolean;
  communityWorlds: CommunityWorld[];
  onSelectPlayMode: (mode: PlayMode) => void;
  onSelectExperienceMode: (mode: ExperienceMode) => void;
  onSelectPlayStyle: (style: PlayStyleMode) => void;
  onSelectTeam: (team: TeamId) => void;
  onUpdateRoom: (room: RoomState) => void;
  onDeploy: (missionId?: MissionId) => void;
  onJoinWorld: (world: CommunityWorld) => void;
  onOpenWorldBuilder: () => void;
  onOpenConstruction: () => void;
  onOpenEntrepreneur: () => void;
  onOpenShop: (initialTab?: 'outfits' | 'bux') => void;
  onOpenAvatar: () => void;
  onOpenWorkbench: () => void;
  onOpenGarage: () => void;
  onOpenBattlePass: () => void;
  onCycleTime: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenCreatorHub: () => void;
  onToggleStreamSnipe: () => void;
  onSignOut: () => void;
  onClaimChallenge: (challengeId: string) => void;
}

export function LobbyOverlay({
  profile,
  playMode,
  experienceMode,
  playStyle,
  playerTeam,
  room,
  timeOfDay,
  muted,
  communityWorlds,
  onSelectPlayMode,
  onSelectExperienceMode,
  onSelectPlayStyle,
  onSelectTeam,
  onUpdateRoom,
  onDeploy,
  onJoinWorld,
  onOpenWorldBuilder,
  onOpenConstruction,
  onOpenEntrepreneur,
  onOpenShop,
  onOpenAvatar,
  onOpenWorkbench,
  onOpenGarage,
  onOpenBattlePass,
  onCycleTime,
  onToggleMute,
  onOpenSettings,
  onOpenCreatorHub,
  onToggleStreamSnipe,
  onSignOut,
  onClaimChallenge,
}: LobbyOverlayProps) {
  const [selectedMission, setSelectedMission] = useState<MissionId | null>(null);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showChallenges, setShowChallenges] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(room.code);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyInvite = () => {
    const text = `${window.location.origin}/?room=${room.code}`;
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setInviteCopied(true);
    setTimeout(() => setInviteCopied(false), 2000);
  };

  const snipeHidden = Boolean(profile.streamSnipeProtect);

  const handleCreateRoom = () => {
    const newCode = generateRoomCode();
    onUpdateRoom({ ...room, code: newCode, isHost: true, isPublic: false });
  };

  const handleQuickMatch = () => {
    onSelectPlayMode('coop');
    onUpdateRoom({ ...room, code: 'PUB01', isHost: false, isPublic: true });
    onDeploy(selectedMission ?? undefined);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length < 4) return;
    onUpdateRoom({ ...room, code: code.slice(0, 5), isHost: false, isPublic: false });
    setJoinCodeInput('');
    onSelectPlayMode('coop');
  };

  const claimableCount = profile.dailyChallenges.filter((c) => c.progress >= c.target && !c.claimed).length;
  const bpXp = profile.battlePass?.xp ?? 0;
  const bpTier = Math.min(20, Math.floor(bpXp / BATTLE_PASS_XP_PER_TIER));
  const todayIso = new Date().toISOString().slice(0, 10);
  const bpClaimable =
    (profile.battlePass?.lastLoginClaimDate !== todayIso ? 1 : 0) +
    SEASON_1_BATTLE_PASS_TIERS.filter(
      (t) =>
        bpXp >= t.xpRequired &&
        (!(profile.battlePass?.claimedFreeTiers ?? []).includes(t.tier) ||
          (profile.battlePass?.vipUnlocked && !(profile.battlePass?.claimedVipTiers ?? []).includes(t.tier))),
    ).length;

  return (
    <div className="screen-overlay-scroll custom-scroll z-20 bg-slate-950/35">
      <div className="w-full max-w-7xl min-h-[calc(100dvh-132px)] flex flex-col justify-between gap-6 modal-card-auto">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="shrink-0 leading-tight">
            <div className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.1em] bg-gradient-to-r from-cyan-300 via-white to-amber-300 bg-clip-text text-transparent whitespace-nowrap drop-shadow-[0_0_16px_rgba(34,211,238,0.4)]">
              NEXORA
            </div>
            <div className="font-display text-[9px] sm:text-[10px] font-bold tracking-[0.22em] uppercase text-cyan-300/90 whitespace-nowrap">
              Build. Hustle. Rule.
            </div>
          </div>
          <nav className="hidden xl:flex items-center gap-4 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={onOpenAvatar}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Avatar Studio</span>
            </button>
            <button
              type="button"
              onClick={onOpenWorkbench}
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Wrench className="w-4 h-4" />
              <span>Workbench</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenShop('outfits')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Item Shop</span>
            </button>
            <button
              type="button"
              onClick={() => setShowChallenges((v) => !v)}
              className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Trophy className="w-4 h-4" />
              <span>Challenges{claimableCount > 0 ? ` (${claimableCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Car className="w-4 h-4 text-cyan-400" />
              <span>Garage</span>
            </button>
            <button
              type="button"
              onClick={onOpenBattlePass}
              className="hover:text-violet-200 text-violet-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Crown className="w-4 h-4 text-amber-400" />
              <span>
                S1: Neon Syndicate{bpClaimable > 0 ? ` (${bpClaimable})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenCreatorHub}
              className="hover:text-rose-300 text-rose-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Radio className="w-4 h-4 text-rose-400" />
              <span>Creator Hub{profile.isLive ? ' (LIVE)' : ''}</span>
            </button>
          </nav>
        </div>

        {/* Player Profile & Dual Currency Strip */}
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenShop('bux')}
            className="hud-surface rounded-lg px-3 py-1.5 flex items-center gap-3 text-xs hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <span className="font-mono-num font-bold text-emerald-400">${profile.cash.toLocaleString()}</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-num font-bold text-amber-400 inline-flex items-center gap-1">
              <OraIcon className="w-3.5 h-3.5" />
              {profile.cityBux.toLocaleString()} {profile.cityBux === 1 ? 'Ora' : 'Oras'}
            </span>
          </button>

          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={onCycleTime}
            title="Cycle time of day"
            className="hud-surface rounded-lg p-2 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {timeOfDay === 'day' ? <Sun className="w-4 h-4" /> : timeOfDay === 'sunset' ? <Sunset className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            className="hud-surface rounded-lg p-2 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings &amp; Controls"
            className="hud-surface rounded-lg p-2 text-slate-300 hover:text-cyan-400 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          <div className="hud-surface rounded-lg px-2.5 py-1.5 flex items-center gap-2 text-xs">
            <span className="hidden sm:inline font-semibold text-white truncate max-w-[110px]" title={profile.email || profile.username}>
              {profile.username}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out / Switch Account"
              className="px-2 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 hover:text-white font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch Account</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Bottom Lobby Controls (leaves center 3D city open) */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-4">
        {/* Left: Mode Selector + Squad + Co-Op Room Modal trigger */}
        <div className="hud-surface rounded-xl p-4 w-full lg:max-w-md space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 min-w-0">
              <span className="truncate">{profile.username} · Level {profile.level}</span>
              {profile.juniorSafeMode && (
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[9px] font-extrabold text-cyan-200 shrink-0">
                  SAFE MODE
                </span>
              )}
              {profile.isLive && (
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-[9px] font-extrabold text-white shrink-0">
                  LIVE
                </span>
              )}
            </span>
            <span className="font-mono-num text-xs text-slate-400 shrink-0">
              Room{' '}
              <span className={snipeHidden ? 'blur-sm select-none' : 'text-cyan-300'}>{room.code}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-950/80 border border-white/10">
            <button
              type="button"
              onClick={() => onSelectPlayMode('solo')}
              className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                playMode === 'solo' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Solo Open World</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPlayMode('coop')}
              className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                playMode === 'coop' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Online Room (2–8P)</span>
            </button>
          </div>

          {/* Team Selector */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {(['alpha', 'bravo', 'charlie', 'delta', 'solo'] as TeamId[]).map((tid) => {
              const meta = TEAMS_META[tid];
              const active = playerTeam === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => onSelectTeam(tid)}
                  className={`flex-1 min-w-[54px] py-1 px-1.5 rounded-md border text-[10px] font-bold transition cursor-pointer ${
                    active ? 'bg-white/15 border-white/55 text-white' : 'bg-black/25 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="inline-block w-1.5 h-1.5 rounded-full mr-1" style={{ backgroundColor: meta.hex }} />
                  {meta.short}
                </button>
              );
            })}
          </div>

          {playMode === 'coop' && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="text-slate-300 truncate">
                <strong className="text-white">{room.members.length}/{room.maxPlayers}</strong> Players ·{' '}
                <span className={`font-mono-num text-cyan-300 ${snipeHidden ? 'blur-sm select-none' : ''}`}>
                  {room.isPublic ? 'PUBLIC' : room.code}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleQuickMatch}
                  className="px-2.5 py-1.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3 h-3" />
                  Quick Match
                </button>
                <button
                  type="button"
                  onClick={() => setShowRoomModal(true)}
                  className="px-2.5 py-1.5 rounded-md bg-slate-800 border border-white/12 text-cyan-300 hover:bg-slate-700 font-semibold transition-colors cursor-pointer"
                >
                  Room Code
                </button>
              </div>
            </div>
          )}

          {/* Pre-Entry Free-Will Play Style Toggle Card */}
          <div className="p-2.5 rounded-xl bg-slate-950/88 border border-white/15 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[11px] font-extrabold tracking-wide uppercase text-white">
                Play Style · Choose Before Entering
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                  playStyle === 'peaceful'
                    ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-300'
                    : 'bg-rose-500/18 border-rose-400/50 text-rose-200'
                }`}
              >
                {playStyle === 'peaceful' ? 'PvP OFF' : 'OPT-IN PvP'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSelectPlayStyle('peaceful')}
                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer active:scale-[0.98] ${
                  playStyle === 'peaceful'
                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="truncate">Peaceful Explorer</span>
                </div>
                <p className="text-[10px] text-slate-300/90 leading-snug mt-1">
                  Zero PvP damage · Grapple roofs &amp; hunt 15 Oras Shards.
                </p>
              </button>
              <button
                type="button"
                onClick={() => onSelectPlayStyle('action')}
                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer active:scale-[0.98] ${
                  playStyle === 'action'
                    ? 'bg-rose-500/22 border-rose-400 text-white shadow-[0_0_16px_rgba(244,63,94,0.28)]'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold">
                  <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="truncate">Open Action</span>
                </div>
                <p className="text-[10px] text-slate-300/90 leading-snug mt-1">
                  Opt-in combat vs. other Action players (Peaceful stay safe).
                </p>
              </button>
            </div>
          </div>

          {/* 5 Peaceful-First Platform Modes (Combat strictly opt-in at #5) */}
          <div className="space-y-1.5">
            {EXPERIENCE_MODES.map((m, idx) => {
              const active = experienceMode === m.id;
              const Icon =
                m.id === 'creator'
                  ? Blocks
                  : m.id === 'construction'
                    ? HardHat
                    : m.id === 'tycoon'
                      ? Briefcase
                      : m.id === 'explorer'
                        ? Compass
                        : Crosshair;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectExperienceMode(m.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-center gap-2.5 cursor-pointer ${
                    active
                      ? m.combat
                        ? 'bg-rose-500/18 border-rose-400/75 text-white'
                        : 'bg-cyan-500/16 border-cyan-400/75 text-white'
                      : 'bg-slate-950/65 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: m.accentHex }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold truncate">
                        {idx + 1}. {m.title}
                      </span>
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/45 border border-white/10 whitespace-nowrap shrink-0"
                        style={{ color: m.accentHex }}
                      >
                        {m.badge}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                if (experienceMode === 'construction') {
                  onOpenConstruction();
                } else if (experienceMode === 'tycoon') {
                  onOpenEntrepreneur();
                } else if (experienceMode === 'creator') {
                  onOpenWorldBuilder();
                } else {
                  onDeploy(experienceMode === 'arena' ? (selectedMission ?? undefined) : undefined);
                }
              }}
              className={`flex-1 h-12 rounded-lg font-display font-extrabold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                experienceMode === 'arena'
                  ? 'bg-rose-500 hover:bg-rose-400 text-white'
                  : experienceMode === 'tycoon'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : experienceMode === 'construction'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {experienceMode === 'creator'
                  ? 'OPEN WORLD BUILDER STUDIO'
                  : experienceMode === 'construction'
                    ? 'OPEN CONSTRUCTION CONTRACTS'
                    : experienceMode === 'tycoon'
                      ? 'OPEN ENTREPRENEUR ACADEMY'
                      : experienceMode === 'arena'
                        ? selectedMission
                          ? 'ENTER ARENA MISSION'
                          : 'ENTER ACTION ARENA (OPT-IN)'
                        : 'EXPLORE PEACEFUL CITY'}
              </span>
            </button>
          </div>

          {/* Season 1 Battle Pass & Garage Quick Strip */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onOpenBattlePass}
              className="h-9 rounded-lg bg-violet-500/20 border border-violet-400/45 text-violet-200 hover:bg-violet-500/30 text-[11px] font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>Season 1 · T{bpTier}{bpClaimable > 0 ? ` (${bpClaimable})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25 text-[11px] font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Car className="w-3.5 h-3.5 text-cyan-300" />
              <span>Car Garage</span>
            </button>
          </div>

          {/* Mobile / Tablet Creator Hub Quick Row */}
          <div className="grid grid-cols-5 gap-1.5 xl:hidden">
            <button
              type="button"
              onClick={onOpenAvatar}
              className="h-9 rounded-lg bg-slate-800 border border-white/12 text-cyan-300 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Avatar
            </button>
            <button
              type="button"
              onClick={onOpenWorkbench}
              className="h-9 rounded-lg bg-slate-800 border border-white/12 text-amber-300 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Wrench className="w-3 h-3" />
              Guns
            </button>
            <button
              type="button"
              onClick={() => onOpenShop('outfits')}
              className="h-9 rounded-lg bg-slate-800 border border-white/12 text-white text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <ShoppingBag className="w-3 h-3" />
              Shop
            </button>
            <button
              type="button"
              onClick={() => setShowChallenges((v) => !v)}
              className="h-9 rounded-lg bg-slate-800 border border-white/12 text-amber-200 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3 h-3" />
              Tasks{claimableCount > 0 ? `(${claimableCount})` : ''}
            </button>
            <button
              type="button"
              onClick={onOpenCreatorHub}
              className="h-9 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Radio className="w-3 h-3 text-rose-400" />
              Live
            </button>
          </div>
        </div>

        {/* Right: 3 Co-Op & Rival Missions Selector */}
        {/* Right: Contextual Peaceful-First Activity Panel / Community Worlds Browser */}
        <div className="hud-surface rounded-xl p-4 w-full lg:max-w-2xl space-y-3">
          {experienceMode === 'arena' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-rose-200 flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4 text-rose-400" />
                  <span>Tactical Action Arena · Optional Combat Missions</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  Opt-in PvP &amp; Wanted Patrol active
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {MISSIONS.map((m) => {
                  const active = selectedMission === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMission(active ? null : m.id)}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-800 border-rose-400'
                          : 'bg-slate-950/65 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold" style={{ color: m.accentHex }}>
                        {m.difficulty} · {m.durationLabel}
                      </div>
                      <div className="font-display font-bold text-sm text-white mt-1 leading-tight">
                        {m.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-1.5 font-mono-num">
                        ${m.totalCash.toLocaleString()} · {m.totalBux} {m.totalBux === 1 ? 'Ora' : 'Oras'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : experienceMode === 'construction' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                  <HardHat className="w-4 h-4 text-amber-400" />
                  <span>Active Construction Contracts (Zero PvP)</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenConstruction}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  Launch Contract Bay
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CONSTRUCTION_CONTRACTS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={onOpenConstruction}
                    className="text-left p-3 rounded-lg bg-slate-950/70 border border-white/10 hover:border-amber-400/60 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-bold" style={{ color: c.accentHex }}>
                      {c.difficulty} · {c.timeLimitSec}s · +{c.reputationGain} Rep
                    </div>
                    <div className="font-display font-bold text-sm text-white mt-0.5">{c.title}</div>
                    <div className="text-[11px] text-slate-400 font-mono-num mt-1">
                      ${c.totalCash.toLocaleString()} · {c.totalBux} {c.totalBux === 1 ? 'Ora' : 'Oras'} crew split
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : experienceMode === 'tycoon' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-emerald-400" />
                  <span>Entrepreneur &amp; Conglomerate Academy</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenEntrepreneur}
                  className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  Open Academy
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-3 rounded-lg bg-slate-950/75 border border-white/10">
                  <div className="text-[10px] text-slate-400">Company</div>
                  <div className="font-display font-bold text-white truncate mt-0.5">
                    {profile.businessState.companyName}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/75 border border-white/10">
                  <div className="text-[10px] text-slate-400">Stage</div>
                  <div className="font-mono-num font-bold text-emerald-300 mt-0.5">
                    {profile.businessState.stage} / 4
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/75 border border-white/10">
                  <div className="text-[10px] text-slate-400">Branches</div>
                  <div className="font-mono-num font-bold text-cyan-300 mt-0.5">
                    {profile.businessState.branchCount}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/75 border border-white/10">
                  <div className="text-[10px] text-slate-400">Rivals Acquired</div>
                  <div className="font-mono-num font-bold text-amber-300 mt-0.5">
                    {profile.businessState.acquiredRivals.length}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Scout 5 city districts, balance pricing &amp; profit margins, invest in R&amp;D, and merge with allied players to unlock passive Oras dividends.
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                    <Blocks className="w-4 h-4 text-cyan-400" />
                    <span>Public Community Worlds (Peaceful · 2–8P)</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Creators earn revenue share from plays &amp; tips
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onOpenWorldBuilder}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Build World</span>
                  </button>
                  {experienceMode === 'explorer' && (
                    <button
                      type="button"
                      onClick={() => onDeploy()}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-white/12 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Free Roam
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1 custom-scroll">
                {communityWorlds.map((w) => {
                  const genreMeta = WORLD_GENRE_META[w.genre];
                  const feeText =
                    w.entryCurrency === 'free' || w.entryFee <= 0
                      ? 'FREE'
                      : w.entryCurrency === 'bux'
                        ? `${w.entryFee} ${w.entryFee === 1 ? 'Ora' : 'Oras'}`
                        : `$${w.entryFee}`;
                  return (
                    <div
                      key={w.id}
                      className="p-3 rounded-lg bg-slate-950/75 border border-white/10 hover:border-cyan-400/50 transition-colors flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-bold" style={{ color: genreMeta.color }}>
                            {genreMeta.label}
                          </span>
                          <span className="font-mono-num text-slate-400">
                            {w.activePlayers} playing · {feeText}
                          </span>
                        </div>
                        <div className="font-display font-bold text-sm text-white leading-tight truncate">
                          {w.title}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          by <strong className="text-slate-200">{w.creatorName}</strong> · {w.plays} plays
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinWorld(w)}
                        className="w-full py-1.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 font-display font-bold text-[11px] cursor-pointer"
                      >
                        Join World
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      </div>

      {/* Create / Join Room Code Modal */}
      {showRoomModal && (
        <div className="screen-overlay-scroll custom-scroll z-40 bg-black/70" onClick={() => setShowRoomModal(false)}>
          <div
            className="modal-surface modal-card-auto rounded-xl p-4 sm:p-6 w-full max-w-md space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Squad Room Lobby</h3>
                <p className="text-xs text-slate-400">Simulated AI squadmates active · Ready for WebSocket / Firebase sync</p>
              </div>
              <button
                type="button"
                onClick={() => setShowRoomModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-slate-950 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-400">Active Room Code</div>
                  <div className={`font-mono-num text-2xl font-bold tracking-widest text-cyan-400 mt-0.5 ${snipeHidden ? 'blur-md select-none' : ''}`}>
                    {room.code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleStreamSnipe}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    snipeHidden
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-slate-800 border-white/12 text-slate-300 hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{snipeHidden ? 'Code Hidden' : 'Hide Code'}</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="px-2.5 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-300 font-semibold hover:bg-emerald-500/30 cursor-pointer"
                >
                  {inviteCopied ? 'Invite Copied!' : 'Copy Squad Invite Link'}
                </button>
                <button
                  type="button"
                  onClick={handleCreateRoom}
                  className="px-2.5 py-2 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-xs text-cyan-300 font-semibold hover:bg-cyan-500/30 cursor-pointer"
                >
                  New
                </button>
              </div>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-2">
              <label className="block text-xs text-slate-400">Join Existing Room Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter 5-char code (e.g. X7K9P)"
                  maxLength={5}
                  className="flex-1 h-10 px-3 rounded-lg bg-slate-950 border border-white/12 font-mono-num text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="px-4 h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Room Roster ({room.members.length}/{room.maxPlayers})
              </div>
              {room.members.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-white/8 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/45 border border-white/10"
                      style={{ color: TEAMS_META[m.team]?.hex ?? '#94a3b8' }}
                    >
                      {TEAMS_META[m.team]?.short ?? 'ROGUE'}
                    </span>
                    <span className="font-semibold text-white">{m.isPlayer ? profile.username : m.gamertag}</span>
                  </div>
                  <span className="text-slate-400">
                    {m.style.toUpperCase()} · <span className="text-emerald-400">Ready</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Daily Challenges Drawer */}
      {showChallenges && (
        <div className="screen-overlay-scroll custom-scroll z-40 bg-black/70" onClick={() => setShowChallenges(false)}>
          <div
            className="modal-surface modal-card-auto rounded-xl p-4 sm:p-6 w-full max-w-md space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Daily Challenges</h3>
              <button
                type="button"
                onClick={() => setShowChallenges(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {profile.dailyChallenges.map((dc) => {
                const done = dc.progress >= dc.target;
                const pct = Math.min(100, Math.round((dc.progress / dc.target) * 100));
                return (
                  <div key={dc.id} className="p-3.5 rounded-lg bg-slate-950 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">{dc.title}</span>
                      <span className="font-mono-num text-xs text-amber-400">+{dc.rewardBux} {dc.rewardBux === 1 ? 'Ora' : 'Oras'} · ${dc.rewardCash}</span>
                    </div>
                    <p className="text-xs text-slate-400">{dc.description}</p>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-num text-slate-400">
                        {Math.min(dc.progress, dc.target)} / {dc.target}
                      </span>
                      {dc.claimed ? (
                        <span className="text-emerald-400 font-semibold">Claimed</span>
                      ) : done ? (
                        <button
                          type="button"
                          onClick={() => onClaimChallenge(dc.id)}
                          className="px-3 py-1 rounded-md bg-amber-500 text-slate-950 font-bold cursor-pointer"
                        >
                          Claim Reward
                        </button>
                      ) : (
                        <span className="text-slate-500">In progress</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
