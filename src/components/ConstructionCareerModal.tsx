import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Hammer,
  HardHat,
  Sparkles,
  Truck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  CONSTRUCTION_CONTRACTS,
  CONSTRUCTION_PHASE_META,
  CONSTRUCTION_PHASE_ORDER,
  CONSTRUCTION_VEHICLES,
  MENTOR_TIPS,
} from '../data/platformCatalog';
import type { ConstructionContract, ConstructionPhase, UserProfile } from '../types/game';

interface ConstructionCareerModalProps {
  profile: UserProfile;
  crewSize: number;
  onCompleteContract: (
    contract: ConstructionContract,
    perMemberCash: number,
    perMemberBux: number,
    repGain: number,
  ) => void;
  onPlaySfx?: (kind: 'click' | 'build' | 'boost' | 'coin' | 'victory' | 'hit') => void;
  onClose: () => void;
}

type ActionStep = 'smash_rubble' | 'race_crate' | 'holo_beam';
type VehicleId = 'hauler' | 'crane' | 'bulldozer';

function getBuilderRank(rep: number): string {
  if (rep >= 1500) return 'Master Architect';
  if (rep >= 800) return 'Chief Engineer';
  if (rep >= 350) return 'Site Foreman';
  if (rep >= 120) return 'Steel Specialist';
  return 'Apprentice Builder';
}

export function ConstructionCareerModal({
  profile,
  crewSize,
  onCompleteContract,
  onPlaySfx,
  onClose,
}: ConstructionCareerModalProps) {
  const [active, setActive] = useState<ConstructionContract | null>(null);
  const [vehicleId, setVehicleId] = useState<VehicleId>('hauler');
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseDone, setPhaseDone] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [actionStep, setActionStep] = useState<ActionStep>('smash_rubble');
  const [rubbleHp, setRubbleHp] = useState(100);
  const [crateProgress, setCrateProgress] = useState(0);
  const [combo, setCombo] = useState(0);
  const [floatingPop, setFloatingPop] = useState<string | null>(null);
  const [beamFlash, setBeamFlash] = useState(false);
  const [completedInfo, setCompletedInfo] = useState<{
    title: string;
    cash: number;
    bux: number;
    rep: number;
    comboBonus: number;
  } | null>(null);

  const safeCrew = Math.max(1, Math.min(8, crewSize));
  const rep = profile.builderReputation ?? 0;
  const activeVehicle = CONSTRUCTION_VEHICLES.find((v) => v.id === vehicleId) ?? CONSTRUCTION_VEHICLES[0];

  useEffect(() => {
    if (!active || completedInfo) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setActive(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [active, completedInfo]);

  const showPop = (text: string) => {
    setFloatingPop(text);
    window.setTimeout(() => setFloatingPop(null), 650);
  };

  const startContract = (c: ConstructionContract) => {
    setCompletedInfo(null);
    setActive(c);
    setPhaseIdx(0);
    setPhaseDone(0);
    setTimeLeft(c.timeLimitSec);
    setActionStep('smash_rubble');
    setRubbleHp(100);
    setCrateProgress(0);
    setCombo(0);
    onPlaySfx?.('boost');
  };

  const currentPhase: ConstructionPhase = CONSTRUCTION_PHASE_ORDER[phaseIdx] ?? 'foundation';
  const currentTarget = active ? active.phaseTargets[currentPhase] : 1;

  const handleSmashRubble = () => {
    const dmg = vehicleId === 'bulldozer' ? 50 : 34;
    const nextHp = Math.max(0, rubbleHp - dmg);
    setRubbleHp(nextHp);
    setCombo((c) => c + 1);
    onPlaySfx?.('hit');
    showPop(vehicleId === 'bulldozer' ? 'SMASH x2! +$45' : 'CRUNCH! +$25');
    if (nextHp <= 0) {
      setActionStep('race_crate');
      setCrateProgress(0);
      onPlaySfx?.('coin');
    }
  };

  const handleRaceCrate = () => {
    const boost = vehicleId === 'hauler' ? 52 : 34;
    const nextProg = Math.min(100, crateProgress + boost);
    setCrateProgress(nextProg);
    setCombo((c) => c + 1);
    onPlaySfx?.('boost');
    showPop(vehicleId === 'hauler' ? 'TURBO HAUL! +$60' : 'DELIVERY BOOST! +$35');
    if (nextProg >= 100) {
      setActionStep('holo_beam');
    }
  };

  const handleFireHoloBeam = () => {
    if (!active) return;
    setBeamFlash(true);
    window.setTimeout(() => setBeamFlash(false), 260);
    const nextCombo = combo + 1;
    setCombo(nextCombo);
    onPlaySfx?.('build');
    const stepCash = vehicleId === 'crane' ? 85 : 55;
    showPop(`HOLO-LOCK x${nextCombo}! +$${stepCash}`);

    const nextDone = phaseDone + 1;
    if (nextDone >= currentTarget) {
      if (phaseIdx >= CONSTRUCTION_PHASE_ORDER.length - 1) {
        const speedBonus = Math.min(1.4, 1 + timeLeft / (active.timeLimitSec * 2.5));
        const comboBonus = Math.min(600, nextCombo * 25);
        const perCash = Math.round((active.totalCash * speedBonus + comboBonus) / safeCrew);
        const perBux = Math.max(10, Math.round((active.totalBux * speedBonus) / safeCrew));
        onPlaySfx?.('victory');
        onCompleteContract(active, perCash, perBux, active.reputationGain);
        setCompletedInfo({
          title: active.title,
          cash: perCash,
          bux: perBux,
          rep: active.reputationGain,
          comboBonus,
        });
        setPhaseDone(currentTarget);
      } else {
        setPhaseIdx((i) => i + 1);
        setPhaseDone(0);
        setActionStep('smash_rubble');
        setRubbleHp(100);
        setCrateProgress(0);
        onPlaySfx?.('coin');
      }
    } else {
      setPhaseDone(nextDone);
    }
  };

  const totalSteps = active
    ? CONSTRUCTION_PHASE_ORDER.reduce((acc, ph) => acc + active.phaseTargets[ph], 0)
    : 1;
  const completedSteps = active
    ? CONSTRUCTION_PHASE_ORDER.slice(0, phaseIdx).reduce((acc, ph) => acc + active.phaseTargets[ph], 0) +
      phaseDone
    : 0;
  const overallPct = Math.min(100, Math.round((completedSteps / totalSteps) * 100));

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/82" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-4xl p-4 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-white leading-tight">
                Turbo Contract Construction
              </h2>
              <p className="text-xs text-slate-400">
                Smash rubble, race crates over ramps &amp; fire the Holo-Builder Beam · Zero PvP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-400/30 text-xs flex items-center gap-2">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-bold text-white">{getBuilderRank(rep)}</span>
              <span className="font-mono-num text-amber-300">({rep} Rep)</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bloodline Mentor 1-liner */}
        <div className="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-400/30 text-[11px] font-semibold text-amber-200 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{MENTOR_TIPS.construction}</span>
        </div>

        {/* Heavy Construction Vehicle Bay */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {CONSTRUCTION_VEHICLES.map((v) => {
            const selected = vehicleId === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setVehicleId(v.id);
                  onPlaySfx?.('click');
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selected
                    ? 'bg-slate-900 border-2 shadow-lg'
                    : 'bg-slate-950 border-white/10 hover:border-white/25'
                }`}
                style={{ borderColor: selected ? v.accentHex : undefined }}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display text-xs font-extrabold text-white">{v.name}</span>
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: `${v.accentHex}28`, color: v.accentHex }}
                  >
                    {v.bonusLabel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-num text-slate-400">
                  <div>SPD {v.speedStat}</div>
                  <div>SMH {v.smashStat}</div>
                  <div>LFT {v.liftStat}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Completed Banner */}
        {completedInfo && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <div className="font-display text-base font-extrabold text-white">
                  {completedInfo.title} Passed City Inspection!
                </div>
                <div className="text-xs text-emerald-200 font-mono-num">
                  Crew Share: +${completedInfo.cash.toLocaleString()} Cash (+${completedInfo.comboBonus} Combo!) · +{completedInfo.bux} {completedInfo.bux === 1 ? 'Ora' : 'Oras'} · +{completedInfo.rep} Rep
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompletedInfo(null);
                setActive(null);
              }}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              Pick Next Contract
            </button>
          </div>
        )}

        {!active ? (
          <>
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                Active Crew Size: <strong className="text-white">{safeCrew} player{safeCrew > 1 ? 's' : ''}</strong>
              </span>
              <span className="text-slate-400">
                Completed: <strong className="text-emerald-300">{profile.contractsCompleted ?? 0}</strong> contracts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CONSTRUCTION_CONTRACTS.map((c) => {
                const splitCash = Math.round(c.totalCash / safeCrew);
                const splitBux = Math.max(8, Math.round(c.totalBux / safeCrew));
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-slate-950 border border-white/10 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span style={{ color: c.accentHex }}>
                          {c.difficulty.toUpperCase()} · {c.client}
                        </span>
                        <span className="font-mono-num text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {c.timeLimitSec}s
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-white">{c.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{c.summary}</p>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                      <div className="text-[11px] font-mono-num">
                        <div className="text-emerald-400 font-bold">
                          ${splitCash.toLocaleString()} / crew
                        </div>
                        <div className="text-amber-300">
                          {splitBux} {splitBux === 1 ? 'Ora' : 'Oras'} · +{c.reputationGain} Rep
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startContract(c)}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                      >
                        Launch Rig
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {/* Active Timed Blueprint Bar */}
            <div className="p-4 rounded-xl bg-slate-950 border border-amber-400/40 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                    Active Rig: {activeVehicle.name} · Combo x{combo}
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-white">{active.title}</h3>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 font-mono-num text-sm font-extrabold text-cyan-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{timeLeft}s</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActive(null)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Leave Site
                  </button>
                </div>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400 transition-all"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>

            {/* Holographic Assembly Stack + Live Arcade Action Rig */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-6 p-4 rounded-xl bg-slate-950 border border-white/10 flex flex-col-reverse gap-2 min-h-[210px] justify-center relative">
                {beamFlash && (
                  <div className="pointer-events-none absolute inset-0 rounded-xl border-2 border-cyan-300 bg-cyan-400/15 transition-opacity" />
                )}
                {CONSTRUCTION_PHASE_ORDER.map((ph, idx) => {
                  const meta = CONSTRUCTION_PHASE_META[ph];
                  const done = idx < phaseIdx || Boolean(completedInfo);
                  const current = idx === phaseIdx && !completedInfo;
                  const pct = done
                    ? 100
                    : current
                      ? Math.round((phaseDone / active.phaseTargets[ph]) * 100)
                      : 0;
                  return (
                    <div
                      key={ph}
                      className={`p-3 rounded-lg border transition-all ${
                        done
                          ? 'bg-emerald-500/18 border-emerald-400/60'
                          : current
                            ? 'bg-amber-500/15 border-amber-400/70'
                            : 'bg-slate-900/60 border-white/8 opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-white">{meta.label}</span>
                        <span className="font-mono-num text-cyan-200">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: meta.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="md:col-span-6 p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3 relative">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Phase {phaseIdx + 1} / 4 · {CONSTRUCTION_PHASE_META[currentPhase].label}
                  </div>
                  {floatingPop && (
                    <span className="text-xs font-mono-num font-extrabold text-amber-300 animate-bounce">
                      {floatingPop}
                    </span>
                  )}
                </div>

                {/* 3-Step Arcade Action Progress */}
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
                  <div className={`px-2 py-1 rounded text-center ${actionStep === 'smash_rubble' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                    1. Smash Rubble
                  </div>
                  <div className={`px-2 py-1 rounded text-center ${actionStep === 'race_crate' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                    2. Race Crate
                  </div>
                  <div className={`px-2 py-1 rounded text-center ${actionStep === 'holo_beam' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                    3. Holo-Beam
                  </div>
                </div>

                {!completedInfo && actionStep === 'smash_rubble' && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs font-mono-num text-slate-300">
                      <span>Concrete Rubble Stack</span>
                      <span className="text-emerald-300 font-bold">{rubbleHp}% left</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-400 transition-all" style={{ width: `${rubbleHp}%` }} />
                    </div>
                    <button
                      type="button"
                      onClick={handleSmashRubble}
                      className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Hammer className="w-4 h-4" />
                      <span>SMASH RUBBLE ({vehicleId === 'bulldozer' ? '2x Power!' : 'Clear Pad'})</span>
                    </button>
                  </div>
                )}

                {!completedInfo && actionStep === 'race_crate' && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs font-mono-num text-slate-300">
                      <span>Turbo Crate Sprint over Ramp</span>
                      <span className="text-amber-300 font-bold">{crateProgress}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-amber-400 transition-all" style={{ width: `${crateProgress}%` }} />
                    </div>
                    <button
                      type="button"
                      onClick={handleRaceCrate}
                      className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Truck className="w-4 h-4" />
                      <span>BOOST HAULER CRATE ({vehicleId === 'hauler' ? '+35% Speed!' : 'Sprint!'})</span>
                    </button>
                  </div>
                )}

                {!completedInfo && actionStep === 'holo_beam' && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs font-mono-num text-slate-300">
                      <span>Snap Blueprint Units</span>
                      <span className="text-cyan-300 font-bold">
                        {Math.min(phaseDone, currentTarget)} / {currentTarget}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleFireHoloBeam}
                      className="w-full h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Zap className="w-4 h-4 fill-current" />
                      <span>FIRE HOLO-BUILDER BEAM ({CONSTRUCTION_PHASE_META[currentPhase].toolLabel})</span>
                    </button>
                  </div>
                )}

                <p className="text-[11px] text-slate-400 text-center">
                  Chain fast combos for up to +$600 bonus Cash + 40% speed bonus for your crew!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
