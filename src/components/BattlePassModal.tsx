import { useState } from 'react';
import { Award, Check, Crown, Flame, Lock, Sparkles, X } from 'lucide-react';
import {
  BATTLE_PASS_VIP_COST_BUX,
  BATTLE_PASS_XP_PER_TIER,
  SEASON_1_BATTLE_PASS_TIERS,
} from '../data/catalog';
import type { UserProfile } from '../types/game';
import { OraIcon } from './OraIcon';

interface BattlePassModalProps {
  profile: UserProfile;
  onClaimDaily: () => { ok: true; streak: number; xpGain: number; cashGain: number } | { ok: false; error: string };
  onUnlockVip: () => { ok: true } | { ok: false; error: string };
  onClaimTier: (tier: number, track: 'free' | 'vip') => { ok: true; rewardLabel: string } | { ok: false; error: string };
  onClose: () => void;
}

export function BattlePassModal({
  profile,
  onClaimDaily,
  onUnlockVip,
  onClaimTier,
  onClose,
}: BattlePassModalProps) {
  const [notice, setNotice] = useState<{ text: string; tone: 'emerald' | 'amber' | 'red' } | null>(null);

  const bp = profile.battlePass;
  const currentTier = Math.min(20, Math.floor((bp?.xp ?? 0) / BATTLE_PASS_XP_PER_TIER));
  const tierRemainder = (bp?.xp ?? 0) % BATTLE_PASS_XP_PER_TIER;
  const tierPct = currentTier >= 20 ? 100 : Math.min(100, Math.round((tierRemainder / BATTLE_PASS_XP_PER_TIER) * 100));
  const today = new Date().toISOString().slice(0, 10);
  const dailyClaimed = bp?.lastLoginClaimDate === today;

  const flash = (text: string, tone: 'emerald' | 'amber' | 'red') => {
    setNotice({ text, tone });
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleDaily = () => {
    const res = onClaimDaily();
    if (!res.ok) {
      flash(res.error, 'amber');
      return;
    }
    flash(`Day ${res.streak} Streak! +${res.xpGain} Pass XP & +$${res.cashGain.toLocaleString()}`, 'emerald');
  };

  const handleUnlockVip = () => {
    const res = onUnlockVip();
    if (!res.ok) {
      flash(res.error, 'red');
      return;
    }
    flash('Season 1 VIP Track unlocked! Claim all eligible violet rewards.', 'emerald');
  };

  const handleClaim = (tier: number, track: 'free' | 'vip') => {
    const res = onClaimTier(tier, track);
    if (!res.ok) {
      flash(res.error, 'red');
      return;
    }
    flash(`Tier ${tier} (${track.toUpperCase()}): Claimed ${res.rewardLabel}!`, 'emerald');
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/82" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-4xl p-4 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-500/20 border border-violet-400/50 flex items-center justify-center text-violet-300 shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-widest text-violet-300 uppercase">
                Season 1 · 20-Tier Progression
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
                Neon Syndicate Battle Pass
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs font-mono-num flex items-center gap-2">
              <span className="font-bold text-emerald-400">${profile.cash.toLocaleString()}</span>
              <span className="text-slate-600">·</span>
              <span className="font-bold text-amber-400 flex items-center gap-1">
                <OraIcon className="w-3.5 h-3.5" />
                <span>{profile.cityBux.toLocaleString()} Oras</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Battle Pass"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress + Daily Login Streak Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 p-4 rounded-xl bg-slate-950 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-white">
                Tier {currentTier} / 20
              </span>
              <span className="font-mono-num text-cyan-300">
                {(bp?.xp ?? 0).toLocaleString()} Pass XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 transition-all"
                style={{ width: `${tierPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Earn XP from missions, stunts, crates &amp; daily streaks</span>
              {currentTier < 20 && (
                <span className="font-mono-num">{BATTLE_PASS_XP_PER_TIER - tierRemainder} XP to Tier {currentTier + 1}</span>
              )}
            </div>
          </div>

          <div className="md:col-span-5 p-4 rounded-xl bg-slate-950 border border-amber-400/30 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Daily Login Streak</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-white">
                Day {bp?.loginStreak ?? 0} / 7
              </span>
            </div>
            <button
              type="button"
              disabled={dailyClaimed}
              onClick={handleDaily}
              className={`w-full h-9 rounded-lg font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                dailyClaimed
                  ? 'bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 cursor-default'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {dailyClaimed ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Claimed Today</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Claim Daily XP + Cash</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* VIP Track Unlock Banner */}
        {!bp?.vipUnlocked ? (
          <div className="p-4 rounded-xl bg-violet-500/12 border border-violet-400/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-display text-sm font-extrabold text-white flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-400" />
                <span>Unlock Oras VIP Track</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Instantly unlock exclusive Season 1 outfits, Neon Prism weapon skins, Hyper Plasma GT wrap &amp; bonus Oras.
                {profile.juniorSafeMode ? ' Buying more Oras in the Store requires Parent / Guardian Authorization.' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleUnlockVip}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-xs whitespace-nowrap cursor-pointer shrink-0 flex items-center gap-1"
            >
              <span>Unlock VIP · {BATTLE_PASS_VIP_COST_BUX}</span>
              <OraIcon className="w-3.5 h-3.5" />
              <span>Oras</span>
            </button>
          </div>
        ) : (
          <div className="px-3.5 py-2 rounded-lg bg-emerald-500/12 border border-emerald-400/35 text-xs font-semibold text-emerald-200 flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400" />
            <span>Season 1 VIP Track Active — claim every unlocked violet tier below!</span>
          </div>
        )}

        {notice && (
          <div
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
              notice.tone === 'emerald'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : notice.tone === 'amber'
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                  : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* 20-Tier Track Grid */}
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <div className="col-span-2">Tier</div>
            <div className="col-span-5">Free Track</div>
            <div className="col-span-5 text-violet-300">Oras VIP Track</div>
          </div>

          <div className="space-y-2">
            {SEASON_1_BATTLE_PASS_TIERS.map((t) => {
              const unlocked = (bp?.xp ?? 0) >= t.xpRequired;
              const freeClaimed = (bp?.claimedFreeTiers ?? []).includes(t.tier);
              const vipClaimed = (bp?.claimedVipTiers ?? []).includes(t.tier);

              return (
                <div
                  key={t.tier}
                  className={`grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl border ${
                    unlocked ? 'bg-slate-900 border-white/15' : 'bg-slate-950/70 border-white/8'
                  }`}
                >
                  {/* Tier Badge */}
                  <div className="col-span-2 flex flex-col">
                    <span className="font-display font-extrabold text-sm text-white">T{t.tier}</span>
                    <span className="font-mono-num text-[10px] text-slate-400">{t.xpRequired} XP</span>
                  </div>

                  {/* Free Reward */}
                  <div className="col-span-5 flex items-center justify-between gap-2 p-2 rounded-lg bg-black/35 border border-white/8">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: t.free.accentHex }} />
                        <span className="text-[11px] font-semibold text-white truncate">{t.free.label}</span>
                      </div>
                      <span className="text-[9px] text-slate-400 uppercase">{t.free.kind}</span>
                    </div>
                    {freeClaimed ? (
                      <span className="text-[10px] font-bold text-emerald-400 shrink-0 flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Done
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(t.tier, 'free')}
                        className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Claim
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                  </div>

                  {/* VIP Reward */}
                  <div className="col-span-5 flex items-center justify-between gap-2 p-2 rounded-lg bg-violet-950/35 border border-violet-400/20">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3 h-3 shrink-0" style={{ color: t.vip.accentHex }} />
                        <span className="text-[11px] font-semibold text-white truncate">{t.vip.label}</span>
                      </div>
                      <span className="text-[9px] text-violet-300 uppercase">VIP · {t.vip.kind}</span>
                    </div>
                    {vipClaimed ? (
                      <span className="text-[10px] font-bold text-emerald-400 shrink-0 flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Done
                      </span>
                    ) : unlocked && bp?.vipUnlocked ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(t.tier, 'vip')}
                        className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Claim
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-violet-400/60 shrink-0" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
