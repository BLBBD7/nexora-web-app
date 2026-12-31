import { Handshake, Shield, Skull, Users, Volume2, VolumeX, X } from 'lucide-react';
import { TEAMS_META } from '../data/catalog';
import type { DiplomacyStance, RoomMember, TeamId } from '../types/game';

interface AllegiancePanelProps {
  playerTeam: TeamId;
  diplomacy: Record<TeamId, DiplomacyStance>;
  roomMembers: RoomMember[];
  mutedPlayerIds: string[];
  onChangeTeam: (team: TeamId) => void;
  onChangeStance: (target: TeamId, stance: DiplomacyStance) => void;
  onToggleMutePlayer: (playerId: string) => void;
  onClose: () => void;
}

const ALL_TEAMS: TeamId[] = ['alpha', 'bravo', 'charlie', 'delta', 'solo'];

export function AllegiancePanel({
  playerTeam,
  diplomacy,
  roomMembers,
  mutedPlayerIds,
  onChangeTeam,
  onChangeStance,
  onToggleMutePlayer,
  onClose,
}: AllegiancePanelProps) {
  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/70">
      <div className="modal-surface modal-card-auto w-full max-w-xl flex flex-col rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white leading-none">
                ALLEGIANCE &amp; DIPLOMACY
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Pick your squad and set live stances toward other teams
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer"
            aria-label="Close allegiance panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Your Team */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Your Active Team
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {ALL_TEAMS.map((tid) => {
                const meta = TEAMS_META[tid];
                const active = playerTeam === tid;
                return (
                  <button
                    key={tid}
                    onClick={() => onChangeTeam(tid)}
                    className={`rounded-xl px-2.5 py-2 border text-center transition cursor-pointer ${
                      active
                        ? 'bg-white/15 border-white/60 text-white'
                        : 'bg-black/25 border-white/10 text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div
                      className="mx-auto h-2 w-6 rounded-full mb-1"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <div className="font-display font-bold text-[11px] tracking-wide">{meta.short}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stance Effects Legend */}
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/25 px-2.5 py-2 text-emerald-200">
              <div className="font-bold flex items-center gap-1">
                <Shield className="w-3 h-3" /> Allied
              </div>
              <p className="text-emerald-200/75 mt-0.5">No friendly fire, shared radar &amp; payouts.</p>
            </div>
            <div className="rounded-lg bg-slate-500/10 border border-slate-400/25 px-2.5 py-2 text-slate-200">
              <div className="font-bold flex items-center gap-1">
                <Users className="w-3 h-3" /> Neutral
              </div>
              <p className="text-slate-300/75 mt-0.5">Coexist freely or contest missions solo.</p>
            </div>
            <div className="rounded-lg bg-rose-500/10 border border-rose-400/25 px-2.5 py-2 text-rose-200">
              <div className="font-bold flex items-center gap-1">
                <Skull className="w-3 h-3" /> Hostile
              </div>
              <p className="text-rose-200/75 mt-0.5">PvP live + $350 &amp; 25 B takedown bounty.</p>
            </div>
          </div>

          {/* Per-Team Diplomacy Rows */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Faction Stances
            </div>
            {ALL_TEAMS.map((tid) => {
              const meta = TEAMS_META[tid];
              const isSelf = tid === playerTeam;
              const stance: DiplomacyStance = isSelf ? 'allied' : diplomacy[tid] ?? 'neutral';

              return (
                <div
                  key={tid}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/25 border border-white/10 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 rounded-sm border border-white/25"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        {meta.label}
                        {isSelf && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                            Your Team
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isSelf ? (
                    <span className="text-[11px] font-semibold text-emerald-300">Always Allied</span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {(['allied', 'neutral', 'hostile'] as DiplomacyStance[]).map((s) => {
                        const active = stance === s;
                        const toneClass =
                          s === 'allied'
                            ? active
                              ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                              : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                            : s === 'neutral'
                              ? active
                                ? 'bg-slate-400/30 border-slate-300 text-white'
                                : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                              : active
                                ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white';
                        return (
                          <button
                            key={s}
                            onClick={() => onChangeStance(tid, s)}
                            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-wide transition cursor-pointer ${toneClass}`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Squad & Player Moderation (1-Tap Mute / Block) */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Players in Room (Mute / Block Chat)
            </div>
            <div className="space-y-1.5">
              {roomMembers.filter((m) => !m.isPlayer).map((m) => {
                const muted = mutedPlayerIds.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/45 border border-white/10 shrink-0"
                        style={{ color: TEAMS_META[m.team]?.hex ?? '#94a3b8' }}
                      >
                        {TEAMS_META[m.team]?.short ?? 'ROGUE'}
                      </span>
                      <span className="font-semibold text-white truncate">{m.gamertag}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleMutePlayer(m.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                        muted
                          ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                          : 'bg-slate-800 border-white/12 text-slate-300 hover:text-white'
                      }`}
                    >
                      {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      <span>{muted ? 'Muted / Blocked' : 'Mute / Block'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-black/30 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
