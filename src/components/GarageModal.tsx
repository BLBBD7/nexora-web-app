import { useState } from 'react';
import { Car, Check, Flame, Gauge, ShieldAlert, Sparkles, Wind, X } from 'lucide-react';
import { GARAGE_UPGRADES, UNDERGLOW_SWATCHES } from '../data/catalog';
import type { UserProfile } from '../types/game';
import { OraIcon } from './OraIcon';

interface GarageModalProps {
  profile: UserProfile;
  wrapPrimary: string;
  wrapAccent: string;
  onUpgradeStat: (stat: 'speedLevel' | 'driftLevel' | 'nitroLevel') => { ok: true } | { ok: false; error: string };
  onSelectUnderglow: (hex: string) => { ok: true } | { ok: false; error: string };
  onClose: () => void;
}

const ICONS = {
  speedLevel: Gauge,
  driftLevel: Wind,
  nitroLevel: Flame,
} as const;

export function GarageModal({
  profile,
  wrapPrimary,
  wrapAccent,
  onUpgradeStat,
  onSelectUnderglow,
  onClose,
}: GarageModalProps) {
  const [notice, setNotice] = useState<{ text: string; tone: 'emerald' | 'red' } | null>(null);
  const tuning = profile.vehicleTuning;
  const glowHex = tuning.underglowHex && tuning.underglowHex !== 'off' ? tuning.underglowHex : null;

  const flash = (text: string, tone: 'emerald' | 'red') => {
    setNotice({ text, tone });
    window.setTimeout(() => setNotice(null), 2400);
  };

  const handleUpgrade = (stat: 'speedLevel' | 'driftLevel' | 'nitroLevel', label: string) => {
    const res = onUpgradeStat(stat);
    if (!res.ok) {
      flash(res.error, 'red');
      return;
    }
    flash(`${label} upgraded! Applied live to all city vehicles.`, 'emerald');
  };

  const handleGlow = (hex: string, label: string) => {
    const res = onSelectUnderglow(hex);
    if (!res.ok) {
      flash(res.error, 'red');
      return;
    }
    flash(hex === 'off' ? 'Neon underglow turned off.' : `Equipped ${label} underglow!`, 'emerald');
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/82" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-4xl p-4 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
                Custom Car Garage &amp; Tuning
              </h2>
              <p className="text-xs text-slate-400">
                Upgrades boost every vehicle you drive across NEXORA
              </p>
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
              aria-label="Close Garage"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Chassis Underglow Preview */}
        <div className="p-5 rounded-xl bg-slate-950 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full max-w-[260px] h-24 flex items-center justify-center">
            {glowHex && (
              <div
                className="absolute bottom-2 w-48 h-6 rounded-full blur-md opacity-75"
                style={{ backgroundColor: glowHex }}
              />
            )}
            <div
              className="relative w-44 h-12 rounded-xl border-2 flex items-center justify-between px-3 shadow-xl"
              style={{
                backgroundColor: wrapPrimary,
                borderColor: wrapAccent,
                boxShadow: glowHex ? `0 12px 26px ${glowHex}90` : undefined,
              }}
            >
              <div className="w-8 h-3 rounded bg-slate-950/75" />
              <span className="font-display font-extrabold text-[11px] tracking-widest text-white">
                GT SPEC
              </span>
              <div className="w-6 h-3 rounded bg-red-500/85" />
            </div>
            <div className="absolute bottom-3 left-10 w-6 h-6 rounded-full bg-slate-900 border-2 border-slate-500" />
            <div className="absolute bottom-3 right-10 w-6 h-6 rounded-full bg-slate-900 border-2 border-slate-500" />
          </div>

          <div className="w-full sm:w-auto flex-1 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Top Street / Nitro Speed</span>
              <span className="font-mono-num font-bold text-cyan-300">
                {Math.round(36 * (1 + (tuning.speedLevel - 1) * 0.09) * 3.6)} /{' '}
                {Math.round(54 * (1 + (tuning.speedLevel - 1) * 0.09) * 3.6)} KM/H
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Drift Turn Authority</span>
              <span className="font-mono-num font-bold text-amber-300">
                +{Math.round((tuning.driftLevel - 1) * 14)}% Grip
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Nitro Tank Efficiency</span>
              <span className="font-mono-num font-bold text-emerald-300">
                +{Math.round((tuning.nitroLevel - 1) * 18)}% Duration
              </span>
            </div>
          </div>
        </div>

        {profile.juniorSafeMode && (
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/35 flex items-center gap-2 text-xs text-cyan-200">
            <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              Junior Safe Mode is active: Cash and Oras upgrades work normally. Buying new Oras packs in the Store requires Parent / Guardian Authorization.
            </span>
          </div>
        )}

        {notice && (
          <div
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
              notice.tone === 'emerald'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Performance Upgrades */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {GARAGE_UPGRADES.map((u) => {
            const Icon = ICONS[u.key];
            const level = tuning[u.key];
            const maxed = level >= 5;
            const nextCost = maxed ? null : u.costs[level - 1];
            return (
              <div key={u.key} className="p-4 rounded-xl bg-slate-950 border border-white/10 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-display font-bold text-sm text-white">
                      <Icon className="w-4 h-4" style={{ color: u.accent }} />
                      <span>{u.label}</span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-slate-300">Lv.{level}/5</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{u.desc}</p>
                  <div className="grid grid-cols-5 gap-1 pt-1">
                    {[1, 2, 3, 4, 5].map((pip) => (
                      <div
                        key={pip}
                        className="h-2 rounded-full"
                        style={{
                          backgroundColor: pip <= level ? u.accent : 'rgba(255,255,255,0.1)',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {maxed ? (
                  <div className="h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-display font-bold text-xs flex items-center justify-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>MAXED</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUpgrade(u.key, u.label)}
                    className={`h-9 rounded-lg font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      nextCost?.currency === 'bux'
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    <span>
                      Upgrade ·{' '}
                      {nextCost?.currency === 'bux'
                        ? `${nextCost.price} ${nextCost.price === 1 ? 'Ora' : 'Oras'}`
                        : `$${nextCost?.price.toLocaleString()}`}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Neon Underglow Selector */}
        <div className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-xs font-display font-bold text-white uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Neon Underglow Lighting</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {UNDERGLOW_SWATCHES.map((s) => {
              const owned = s.price === 0 || tuning.unlockedUnderglows.includes(s.hex);
              const active = tuning.underglowHex === s.hex;
              return (
                <button
                  key={s.hex}
                  type="button"
                  onClick={() => handleGlow(s.hex, s.label)}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/18 border-cyan-400 text-white'
                      : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                      style={{
                        backgroundColor: s.hex === 'off' ? '#1e293b' : s.hex,
                        boxShadow: s.hex !== 'off' ? `0 0 8px ${s.hex}` : undefined,
                      }}
                    />
                    {active ? (
                      <span className="text-[10px] font-bold text-cyan-300">Active</span>
                    ) : owned ? (
                      <span className="text-[10px] font-semibold text-emerald-300">Owned</span>
                    ) : (
                      <span
                        className={`font-mono-num text-[10px] font-bold ${
                          s.currency === 'bux' ? 'text-amber-300' : 'text-emerald-300'
                        }`}
                      >
                        {s.currency === 'bux' ? `${s.price} B` : `$${s.price}`}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-white mt-1.5">{s.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
