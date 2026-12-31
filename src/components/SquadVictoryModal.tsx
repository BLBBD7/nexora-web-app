import { Trophy, Users, ArrowRight } from 'lucide-react';
import { OraIcon } from './OraIcon';
import { MISSIONS, TEAMS_META } from '../data/catalog';
import type { MissionId, MissionVictoryData } from '../types/game';

interface SquadVictoryModalProps {
  data: MissionVictoryData;
  username: string;
  onContinue: () => void;
  onNextMission: (id: MissionId) => void;
}

export function SquadVictoryModal({ data, username, onContinue, onNextMission }: SquadVictoryModalProps) {
  const nextMission = MISSIONS.find((m) => m.id !== data.missionId) ?? MISSIONS[0];

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/80">
      <div className="modal-surface modal-card-auto rounded-2xl w-full max-w-2xl p-5 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-amber-400 tracking-wider">SQUAD VICTORY · {data.completionTime.toFixed(1)}s</div>
            <h2 className="font-display text-3xl font-extrabold text-white mt-1">{data.missionTitle}</h2>
            <p className="text-xs text-slate-400 mt-1">
              Total pool split equally across {data.squadCount} squad {data.squadCount === 1 ? 'member' : 'members'}
            </p>
          </div>
          <Trophy className="w-9 h-9 text-amber-400 shrink-0" />
        </div>

        {/* Equal Split Payout Summary */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 text-center">
            <div className="text-[11px] text-slate-400">Cash / Member</div>
            <div className="font-display text-2xl font-extrabold text-emerald-400 font-mono-num mt-0.5">
              +${data.perMemberCash.toLocaleString()}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 text-center">
            <div className="text-[11px] text-slate-400">XP / Member</div>
            <div className="font-display text-2xl font-extrabold text-cyan-400 font-mono-num mt-0.5">
              +{data.perMemberXp.toLocaleString()}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 text-center">
            <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <OraIcon className="w-3.5 h-3.5" />
              <span>Oras / Member</span>
            </div>
            <div className="font-display text-2xl font-extrabold text-amber-400 font-mono-num mt-0.5">
              +{data.perMemberBux.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Squad Breakdown */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <Users className="w-3.5 h-3.5" />
            <span>Squad Payout Breakdown</span>
          </div>
          <div className="space-y-1.5">
            {data.members.map((m) => (
              <div
                key={m.gamertag}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-950/80 border border-white/10 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.accentColor }} />
                  <span className="font-display font-bold text-white">{m.isPlayer ? username : m.gamertag}</span>
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/40 border border-white/10"
                    style={{ color: TEAMS_META[m.team]?.hex ?? '#94a3b8' }}
                  >
                    {TEAMS_META[m.team]?.short ?? 'ROGUE'}
                  </span>
                  <span className="text-slate-500">· {m.contribution}</span>
                </div>
                <span className="font-mono-num text-emerald-400 font-semibold">
                  +${data.perMemberCash.toLocaleString()} · +{data.perMemberBux} B
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 h-11 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/12 text-white font-semibold text-sm cursor-pointer"
          >
            Claim &amp; Return to City
          </button>
          <button
            type="button"
            onClick={() => onNextMission(nextMission.id)}
            className="flex-1 h-11 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Next: {nextMission.title}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
