import { useState } from 'react';
import { Radio, ShieldAlert, Copy, Check, X, Tv, Tag, Link2 } from 'lucide-react';
import type { StreamPlatform, UserProfile } from '../types/game';

interface CreatorHubModalProps {
  profile: UserProfile;
  roomCode: string;
  onUpdateCreator: (
    patch: Partial<
      Pick<UserProfile, 'isLive' | 'streamPlatform' | 'streamUrl' | 'streamSnipeProtect' | 'creatorCode'>
    >,
  ) => void;
  onOpenShop: () => void;
  onClose: () => void;
}

const PLATFORMS: Array<{ id: StreamPlatform; label: string; color: string; placeholder: string }> = [
  {
    id: 'twitch',
    label: 'Twitch',
    color: '#9146FF',
    placeholder: 'https://twitch.tv/yourchannel',
  },
  {
    id: 'kick',
    label: 'Kick',
    color: '#53FC18',
    placeholder: 'https://kick.com/yourchannel',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    color: '#FF0033',
    placeholder: 'https://youtube.com/@yourchannel',
  },
];

export function CreatorHubModal({
  profile,
  roomCode,
  onUpdateCreator,
  onOpenShop,
  onClose,
}: CreatorHubModalProps) {
  const [isLive, setIsLive] = useState(Boolean(profile.isLive));
  const [platform, setPlatform] = useState<StreamPlatform>(
    profile.streamPlatform || (profile.provider === 'twitch' ? 'twitch' : 'twitch'),
  );
  const [streamUrl, setStreamUrl] = useState(profile.streamUrl || '');
  const [snipeProtect, setSnipeProtect] = useState(Boolean(profile.streamSnipeProtect));
  const [creatorCode, setCreatorCode] = useState(profile.creatorCode || '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const activePlatformMeta = PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[0];
  const inviteUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?room=${roomCode}` : `/?room=${roomCode}`;

  const flash = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleToggleLive = () => {
    const next = !isLive;
    setIsLive(next);
    onUpdateCreator({ isLive: next, streamPlatform: platform, streamUrl: streamUrl.trim() });
    flash(next ? 'LIVE badge is now active in-game!' : 'LIVE badge turned off.');
  };

  const handleToggleSnipe = () => {
    const next = !snipeProtect;
    setSnipeProtect(next);
    onUpdateCreator({ streamSnipeProtect: next });
    flash(next ? 'Stream-Snipe Protection ON — room code blurred.' : 'Room code is now visible.');
  };

  const handleSaveStreamSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCreator({
      isLive,
      streamPlatform: platform,
      streamUrl: streamUrl.trim(),
      streamSnipeProtect: snipeProtect,
      creatorCode: creatorCode.trim().toUpperCase(),
    });
    flash('Creator Hub settings saved & synced!');
  };

  const handleCopyInvite = () => {
    try {
      navigator.clipboard?.writeText(inviteUrl);
    } catch {
      // ignore clipboard errors
    }
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 2000);
  };

  return (
    <div
      className="screen-overlay-scroll custom-scroll z-50 bg-black/78"
      onClick={onClose}
    >
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-lg p-4 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-400 shrink-0">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Streamer / Creator Hub
              </h2>
              <p className="text-[11px] font-display font-bold tracking-wider text-cyan-300">
                NEXORA · <span className="text-slate-300 font-normal tracking-normal">Build. Hustle. Rule.</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Creator Hub"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview of 3D Gamertag */}
        <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">3D Gamertag Preview:</span>
          <div className="px-2.5 py-1 rounded bg-slate-900 border border-cyan-400/60 text-xs font-display font-bold text-white flex items-center gap-1.5">
            <span className="text-[9px] text-cyan-400 font-mono-num">ALPHA</span>
            <span>{profile.username}</span>
            {isLive && (
              <span
                className="px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white tracking-wider flex items-center gap-1"
                style={{ backgroundColor: '#e11d48', boxShadow: '0 0 10px rgba(225,29,72,0.7)' }}
              >
                <Tv className="w-2.5 h-2.5" />
                LIVE · {activePlatformMeta.label.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        {/* Live Stream Badge Toggle */}
        <form onSubmit={handleSaveStreamSettings} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-white">I&apos;m Live Badge</div>
                <div className="text-[11px] text-slate-400">
                  Shows a glowing LIVE badge + platform icon next to your gamertag
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleLive}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  isLive
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {isLive ? 'LIVE ON' : 'OFF'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPlatform(p.id);
                    onUpdateCreator({ streamPlatform: p.id });
                  }}
                  className={`py-2 px-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    platform === p.id
                      ? 'bg-white/12 border-white/50 text-white'
                      : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1.5"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="creator-stream-url" className="block text-[11px] text-slate-400 mb-1">
                Channel URL ({activePlatformMeta.label})
              </label>
              <div className="relative">
                <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                <input
                  id="creator-stream-url"
                  type="url"
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder={activePlatformMeta.placeholder}
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-900 border border-white/12 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          </div>

          {/* Stream-Snipe Protection */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">Stream-Snipe Protection</div>
                  <div className="text-[11px] text-slate-400">
                    Blurs your 5-char Room Code on HUD &amp; Lobby
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleSnipe}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  snipeProtect
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {snipeProtect ? 'HIDDEN' : 'VISIBLE'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/8">
              <span className="text-xs font-mono-num text-cyan-300">
                Room:{' '}
                <span className={snipeProtect ? 'blur-sm select-none' : ''}>{roomCode}</span>
              </span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {inviteCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{inviteCopied ? 'Invite Copied!' : 'Copy Squad Invite Link'}</span>
              </button>
            </div>
          </div>

          {/* Support-a-Creator Code */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>Support-a-Creator Code</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShop();
                }}
                className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Open Item Shop →
              </button>
            </div>
            <input
              type="text"
              value={creatorCode}
              onChange={(e) => setCreatorCode(e.target.value.toUpperCase())}
              placeholder="Enter creator code (e.g. NEXORA27)"
              maxLength={20}
              className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-white/12 font-mono-num text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {savedNotice && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-200">
              {savedNotice}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              Save Creator Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
