import { Sparkles, TrendingUp, Vault } from 'lucide-react';
import type { UserProfile } from '../types/game';

interface BloodlineVaultWidgetProps {
  profile: UserProfile;
  secondsToNextTick: number;
  compact?: boolean;
  onRunSmartSplit: (amount: number) => void;
  onOpenEntrepreneur?: () => void;
}

export function BloodlineVaultWidget({
  profile,
  secondsToNextTick,
  compact = false,
  onRunSmartSplit,
  onOpenEntrepreneur,
}: BloodlineVaultWidgetProps) {
  const biz = profile.businessState;
  const vault = Math.round(biz?.bloodlineVaultCash ?? 0);
  const growth = Math.round(biz?.growthPoolCash ?? 0);
  const pct = Math.min(100, Math.max(0, Math.round(((30 - secondsToNextTick) / 30) * 100)));
  const estNextTick = vault >= 10 ? Math.min(2500, Math.max(5, Math.round(vault * 0.025))) : 0;

  if (compact) {
    return (
      <div className="pointer-events-auto rounded-xl bg-slate-950/90 border border-amber-400/50 shadow-lg px-2.5 py-2 w-[188px] space-y-1.5">
        <button
          type="button"
          onClick={onOpenEntrepreneur}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <Vault className="w-3.5 h-3.5" />
            <span>Bloodline Vault</span>
          </span>
          <span className="text-[10px] font-mono-num text-emerald-300 font-bold">
            +${estNextTick}
          </span>
        </button>

        <div className="flex items-baseline justify-between">
          <span className="font-mono-num text-sm font-extrabold text-white">
            ${vault.toLocaleString()}
          </span>
          <span className="text-[10px] font-mono-num text-amber-200/80">
            {secondsToNextTick}s
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <button
          type="button"
          disabled={profile.cash < 200}
          onClick={() => onRunSmartSplit(Math.min(500, profile.cash))}
          className="w-full py-1 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 text-[10px] font-display font-extrabold cursor-pointer transition-colors"
        >
          50/30/20 Smart Split
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-slate-950 border border-amber-400/45 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
            <Vault className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              50 / 30 / 20 Compounding Vault
            </div>
            <div className="font-mono-num text-lg font-extrabold text-white">
              ${vault.toLocaleString()}
            </div>
          </div>
        </div>
        <div className="text-right text-[11px] font-mono-num">
          <div className="text-emerald-300 font-bold flex items-center gap-1 justify-end">
            <TrendingUp className="w-3 h-3" />
            <span>+${estNextTick} in {secondsToNextTick}s</span>
          </div>
          <div className="text-slate-400">
            Growth Pool: <strong className="text-cyan-300">${growth.toLocaleString()}</strong>
          </div>
        </div>
      </div>

      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
        <div className="p-2 rounded-lg bg-cyan-500/12 border border-cyan-400/30">
          <div className="font-extrabold text-cyan-300">50% GROWTH</div>
          <div className="text-slate-400">Business &amp; R&amp;D</div>
        </div>
        <div className="p-2 rounded-lg bg-purple-500/12 border border-purple-400/30">
          <div className="font-extrabold text-purple-300">30% FUN</div>
          <div className="text-slate-400">Cars &amp; Outfits</div>
        </div>
        <div className="p-2 rounded-lg bg-amber-500/12 border border-amber-400/30">
          <div className="font-extrabold text-amber-300">20% VAULT</div>
          <div className="text-slate-400">Compounds +2.5%</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-amber-200/90 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Pay yourself first — compound interest works for you every 30s!</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={profile.cash < 500}
            onClick={() => onRunSmartSplit(500)}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-display font-extrabold text-[11px] cursor-pointer"
          >
            Split $500
          </button>
          <button
            type="button"
            disabled={profile.cash < 1000}
            onClick={() => onRunSmartSplit(1000)}
            className="px-3 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 disabled:opacity-40 text-slate-950 font-display font-extrabold text-[11px] cursor-pointer"
          >
            Split $1,000
          </button>
        </div>
      </div>
    </div>
  );
}
