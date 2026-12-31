import { useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  Coins,
  Crown,
  FlaskConical,
  Plane,
  Radar,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  BUSINESS_DISTRICTS,
  BUSINESS_NICHES,
  MENTOR_TIPS,
  RIVAL_COMPANIES,
  SKYSCRAPERS,
} from '../data/platformCatalog';
import { BloodlineVaultWidget } from './BloodlineVaultWidget';
import { OraIcon } from './OraIcon';
import type { BusinessNicheId, BusinessState, CityDistrictId, RoomMember, UserProfile } from '../types/game';

interface EntrepreneurModalProps {
  profile: UserProfile;
  roomMembers: RoomMember[];
  secondsToNextVaultTick: number;
  onRunSmartSplit: (amount: number) => void;
  onTriggerQuiz: (quizId: string) => void;
  onPlaySfx?: (kind: 'click' | 'build' | 'boost' | 'coin' | 'victory' | 'hit') => void;
  onUpdateBusiness: (
    next: BusinessState,
    deltaCash?: number,
    deltaBux?: number,
    deltaXp?: number,
    toastText?: string,
  ) => void;
  onClose: () => void;
}

export function EntrepreneurModal({
  profile,
  roomMembers,
  secondsToNextVaultTick,
  onRunSmartSplit,
  onTriggerQuiz,
  onPlaySfx,
  onUpdateBusiness,
  onClose,
}: EntrepreneurModalProps) {
  const b = profile.businessState;
  const [tab, setTab] = useState<1 | 2 | 3 | 4>(b.stage || 1);
  const [companyInput, setCompanyInput] = useState(b.companyName || 'Bloodline Ventures');
  const [conglomInput, setConglomInput] = useState(b.conglomerateName || 'Bloodline Holdings Group');
  const [scanningId, setScanningId] = useState<CityDistrictId | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'emerald' | 'amber' | 'red' } | null>(null);

  const flash = (text: string, tone: 'emerald' | 'amber' | 'red' = 'emerald') => {
    setFeedback({ text, tone });
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const niche = BUSINESS_NICHES.find((n) => n.id === b.niche) ?? null;
  const district = BUSINESS_DISTRICTS.find((d) => d.id === b.district) ?? null;
  const ownedTowers = Array.isArray(b.ownedSkyscrapers) ? b.ownedSkyscrapers : [];

  const effectiveUnitCost = niche
    ? Math.max(12, Math.round(niche.baseUnitCost * (1 - (b.branchCount - 1) * 0.05)))
    : 40;
  const unitMargin = b.unitPrice - effectiveUnitCost;
  const marginPct = b.unitPrice > 0 ? Math.round((unitMargin / b.unitPrice) * 100) : 0;
  const qualityMult = 1 + (b.rdLevel - 1) * 0.25 + (b.staffTrainingLevel - 1) * 0.12;
  const demandScore = district ? district.demand / 100 : 0.8;
  const priceSensitivity = niche
    ? Math.max(0.35, 1.32 - (b.unitPrice / (niche.recommendedPrice * qualityMult)) * 0.44)
    : 0.9;
  const estUnits = niche
    ? Math.max(
        2,
        Math.round(
          niche.baseDemandUnits *
            demandScore *
            priceSensitivity *
            (1 + (b.marketingLevel - 1) * 0.28) *
            b.branchCount,
        ),
      )
    : 12;
  const estRevenue = estUnits * b.unitPrice;
  const estOperatingCosts = estUnits * effectiveUnitCost + b.staffCount * 70 + b.branchCount * 130;
  const estNetProfit = estRevenue - estOperatingCosts;

  const towerCashDiv = ownedTowers.reduce((acc, id) => {
    const t = SKYSCRAPERS.find((s) => s.id === id);
    return acc + (t?.dividendCash ?? 0);
  }, 0);
  const towerBuxDiv = ownedTowers.reduce((acc, id) => {
    const t = SKYSCRAPERS.find((s) => s.id === id);
    return acc + (t?.dividendBux ?? 0);
  }, 0);

  const passiveCashDiv =
    towerCashDiv +
    b.acquiredRivals.reduce((acc, id) => {
      const r = RIVAL_COMPANIES.find((c) => c.id === id);
      return acc + (r?.passiveCashBonus ?? 0);
    }, 0) +
    b.mergedPartners.length * 360 +
    (b.executiveHqUnlocked ? 550 : 0);

  const passiveBuxDiv =
    towerBuxDiv +
    b.acquiredRivals.reduce((acc, id) => {
      const r = RIVAL_COMPANIES.find((c) => c.id === id);
      return acc + (r?.passiveBuxBonus ?? 0);
    }, 0) +
    b.mergedPartners.length * 16 +
    (b.executiveHqUnlocked ? 28 : 0);

  const handleScanDistrict = (id: CityDistrictId) => {
    if (b.scoutedDistricts.includes(id) || scanningId) return;
    setScanningId(id);
    onPlaySfx?.('boost');
    window.setTimeout(() => {
      setScanningId(null);
      const next: BusinessState = {
        ...b,
        scoutedDistricts: [...b.scoutedDistricts, id],
        district: b.district ?? id,
      };
      onPlaySfx?.('coin');
      onUpdateBusiness(next, 250, 10, 60, 'Smart Research Bonus! +$250 · +10 Oras');
      flash('Radar scan complete! Smart Research Bonus: +$250 Cash & +10 Oras!');
      if (next.scoutedDistricts.length >= 1) {
        onTriggerQuiz('quiz_demand');
      }
    }, 450);
  };

  const handleSelectNiche = (id: BusinessNicheId) => {
    const picked = BUSINESS_NICHES.find((n) => n.id === id);
    if (!picked) return;
    onPlaySfx?.('click');
    const next: BusinessState = {
      ...b,
      niche: id,
      unitPrice: picked.recommendedPrice,
      companyName: companyInput.trim().slice(0, 28) || `${picked.name} Co.`,
    };
    onUpdateBusiness(next, 0, 0, 30);
    flash(`${picked.name} locked in! ${picked.lesson}`);
  };

  const handleSelectStarterRig = (rig: 'food_tech_cart' | 'custom_garage') => {
    onPlaySfx?.('build');
    onUpdateBusiness({ ...b, starterVehicleCart: rig }, 0, 0, 25);
    flash(
      rig === 'food_tech_cart'
        ? 'Neon Food/Tech Cart deployed with glowing signboards!'
        : 'Custom Garage Bay deployed with turbo tuning lifts!',
    );
  };

  const handleLeaseAndLaunch = () => {
    if (!niche || !district) {
      flash('Scan a district and pick a startup niche in Step 1 first.', 'red');
      return;
    }
    if (!b.storefrontLeased && profile.cash < district.leaseCost) {
      flash(`Need $${district.leaseCost.toLocaleString()} Cash to launch in ${district.name}.`, 'red');
      return;
    }
    const charge = b.storefrontLeased ? 0 : -district.leaseCost;
    const next: BusinessState = {
      ...b,
      storefrontLeased: true,
      companyName: companyInput.trim().slice(0, 28) || b.companyName,
      stage: Math.max(b.stage, 2) as 1 | 2 | 3 | 4,
    };
    onPlaySfx?.('victory');
    onUpdateBusiness(next, charge, 15, 130, `Launched ${next.companyName}!`);
    setTab(2);
    flash(`Storefront live in ${district.name}! Adjust Price vs Traffic & close your quarter.`);
    onTriggerQuiz('quiz_profit');
  };

  const handleRunCycle = () => {
    if (!b.storefrontLeased) {
      flash('Launch your storefront in Step 1 first!', 'red');
      return;
    }
    const deltaCash = Math.round(estNetProfit);
    const buxBonus = estNetProfit > 600 ? 20 : estNetProfit > 250 ? 12 : 5;
    const nextStage = b.cyclesCompleted + 1 >= 2 ? (Math.max(b.stage, 3) as 1 | 2 | 3 | 4) : b.stage;
    const next: BusinessState = {
      ...b,
      stage: nextStage,
      cyclesCompleted: b.cyclesCompleted + 1,
      contractsFulfilled: b.contractsFulfilled + 1,
      lifetimeProfit: b.lifetimeProfit + Math.max(0, deltaCash),
      lastMarginPct: marginPct,
    };
    onPlaySfx?.(deltaCash >= 0 ? 'coin' : 'hit');
    onUpdateBusiness(next, deltaCash, buxBonus, 95);
    flash(
      deltaCash >= 0
        ? `Quarter closed: +$${deltaCash.toLocaleString()} profit & +${buxBonus} Oras! (Margin ${marginPct}%)`
        : `Oops, loss of $${Math.abs(deltaCash).toLocaleString()} — tune your Price slider!`,
      deltaCash >= 0 ? 'emerald' : 'amber',
    );
  };

  const handleInvest = (kind: 'staff' | 'train' | 'rd' | 'marketing' | 'branch') => {
    const costMap = {
      staff: 450,
      train: 600 * b.staffTrainingLevel,
      rd: 850 * b.rdLevel,
      marketing: 750 * b.marketingLevel,
      branch: 1500 * b.branchCount,
    };
    const cost = costMap[kind];
    if (profile.cash < cost) {
      flash(`Need $${cost.toLocaleString()} Cash for this upgrade.`, 'red');
      return;
    }
    const next: BusinessState = { ...b };
    if (kind === 'staff') next.staffCount += 1;
    if (kind === 'train') next.staffTrainingLevel += 1;
    if (kind === 'rd') next.rdLevel += 1;
    if (kind === 'marketing') next.marketingLevel += 1;
    if (kind === 'branch') next.branchCount += 1;
    if (next.rdLevel >= 2 || next.branchCount >= 2) {
      next.stage = Math.max(next.stage, 4) as 1 | 2 | 3 | 4;
    }
    onPlaySfx?.('boost');
    onUpdateBusiness(next, -cost, kind === 'rd' ? 15 : 0, 85);
    flash(
      kind === 'rd'
        ? `R&D Booster Lv.${next.rdLevel} unlocked! Product quality jumped — higher pricing unlocked!`
        : `Upgraded! Your startup earns even faster now.`,
    );
    if (kind === 'rd') onTriggerQuiz('quiz_rd');
  };

  const handleBuySkyscraper = (towerId: string) => {
    const tower = SKYSCRAPERS.find((s) => s.id === towerId);
    if (!tower || ownedTowers.includes(towerId)) return;
    if (profile.cash < tower.cost) {
      flash(`Need $${tower.cost.toLocaleString()} Cash to buy ${tower.name}.`, 'red');
      return;
    }
    const next: BusinessState = {
      ...b,
      stage: 4,
      ownedSkyscrapers: [...ownedTowers, towerId],
    };
    onPlaySfx?.('victory');
    onUpdateBusiness(next, -tower.cost, 45, 240, `Acquired ${tower.name}!`);
    flash(`${tower.name} added to your Bloodline Empire! +$${tower.dividendCash} / +${tower.dividendBux} ${tower.dividendBux === 1 ? 'Ora' : 'Oras'} per dividend.`);
    onTriggerQuiz('quiz_legacy');
  };

  const handleAcquireRival = (id: string) => {
    const rival = RIVAL_COMPANIES.find((r) => r.id === id);
    if (!rival || b.acquiredRivals.includes(id)) return;
    if (profile.cash < rival.acquisitionCost) {
      flash(`Need $${rival.acquisitionCost.toLocaleString()} Cash to acquire ${rival.name}.`, 'red');
      return;
    }
    const next: BusinessState = {
      ...b,
      stage: 4,
      conglomerateName: conglomInput.trim().slice(0, 32) || b.conglomerateName,
      acquiredRivals: [...b.acquiredRivals, id],
    };
    onPlaySfx?.('victory');
    onUpdateBusiness(next, -rival.acquisitionCost, 40, 220);
    flash(`Acquired ${rival.name}! Bloodline dividends boosted!`);
    onTriggerQuiz('quiz_legacy');
  };

  const handleMergePartner = (member: RoomMember) => {
    if (b.mergedPartners.includes(member.id)) return;
    const next: BusinessState = {
      ...b,
      stage: 4,
      mergedPartners: [...b.mergedPartners, member.id],
    };
    onPlaySfx?.('coin');
    onUpdateBusiness(next, 0, 25, 140);
    flash(`Merged joint venture with ${member.gamertag}! +$360 & +16 Oras per dividend.`);
  };

  const handleUnlockPerk = (perk: 'hq' | 'fleet') => {
    const cost = perk === 'hq' ? 5000 : 3800;
    if (profile.cash < cost) {
      flash(`Need $${cost.toLocaleString()} Cash.`, 'red');
      return;
    }
    onPlaySfx?.('victory');
    onUpdateBusiness(
      {
        ...b,
        executiveHqUnlocked: perk === 'hq' ? true : b.executiveHqUnlocked,
        executiveFleetUnlocked: perk === 'fleet' ? true : b.executiveFleetUnlocked,
      },
      -cost,
      perk === 'hq' ? 60 : 35,
      250,
    );
    flash(
      perk === 'hq'
        ? 'Skyline Boardroom HQ unlocked! +$550 & +28 Oras per dividend!'
        : 'Executive Supercar unlocked in your fleet!',
    );
  };

  const handleClaimDividends = () => {
    if (passiveCashDiv <= 0 && passiveBuxDiv <= 0) {
      flash('Buy a skyscraper, acquire a rival, or merge with a squadmate first!', 'amber');
      return;
    }
    const now = Date.now();
    const cooldownMs = 30000;
    if (b.lastDividendClaimAt && now - b.lastDividendClaimAt < cooldownMs) {
      const waitSec = Math.ceil((cooldownMs - (now - b.lastDividendClaimAt)) / 1000);
      flash(`Next Bloodline Trust payout ready in ${waitSec}s.`, 'amber');
      return;
    }
    onPlaySfx?.('victory');
    onUpdateBusiness(
      { ...b, lastDividendClaimAt: now, lifetimeProfit: b.lifetimeProfit + passiveCashDiv },
      passiveCashDiv,
      passiveBuxDiv,
      110,
    );
    flash(`Bloodline Dividends paid: +$${passiveCashDiv.toLocaleString()} Cash · +${passiveBuxDiv} ${passiveBuxDiv === 1 ? 'Ora' : 'Oras'}!`);
  };

  const mentorKey = tab === 1 ? 'research' : tab === 2 ? 'startup' : tab === 3 ? 'rd' : 'conglomerate';

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/82" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-5xl p-4 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-white leading-tight">
                The Bloodline Blueprint · Wealth Academy
              </h2>
              <p className="text-xs text-slate-400">
                Learn real-world business, compounding &amp; generational wealth by growing {b.companyName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs font-mono-num flex items-center gap-2">
              <span className="font-bold text-emerald-400">${profile.cash.toLocaleString()}</span>
              <span className="text-slate-600">·</span>
              <span className="font-bold text-amber-400 inline-flex items-center gap-1">
                <OraIcon className="w-3.5 h-3.5" />
                {profile.cityBux.toLocaleString()} {profile.cityBux === 1 ? 'Ora' : 'Oras'}
              </span>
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

        {/* Punchy 1-Sentence Bloodline Mentor Tip */}
        <div className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/18 via-emerald-500/12 to-cyan-500/12 border border-amber-400/35 text-xs font-semibold text-amber-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{MENTOR_TIPS[mentorKey]}</span>
        </div>

        {/* 4 Step Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950 border border-white/10">
          {([
            [1, '1. Market Radar', Radar],
            [2, '2. Vault & Ops', TrendingUp],
            [3, '3. R&D Boosters', FlaskConical],
            [4, '4. Boardroom', Crown],
          ] as const).map(([s, label, Icon]) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setTab(s);
                onPlaySfx?.('click');
              }}
              className={`py-2 px-2.5 rounded-lg text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === s
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {feedback && (
          <div
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
              feedback.tone === 'emerald'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : feedback.tone === 'amber'
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Step 1: Market Research Scanner */}
        {tab === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BUSINESS_DISTRICTS.map((d) => {
                const scouted = b.scoutedDistricts.includes(d.id);
                const selected = b.district === d.id;
                const scanning = scanningId === d.id;
                return (
                  <div
                    key={d.id}
                    className={`p-3 rounded-xl bg-slate-950 border space-y-2 ${
                      selected ? 'border-emerald-400' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-white">{d.name}</span>
                      <span className="font-mono-num text-[11px] text-amber-300">${d.leaseCost}</span>
                    </div>
                    {scouted ? (
                      <>
                        <div className="grid grid-cols-3 gap-1 text-[10px] font-mono-num text-center">
                          <div className="p-1 rounded bg-slate-900 text-emerald-300">Dem {d.demand}</div>
                          <div className="p-1 rounded bg-slate-900 text-cyan-300">Traf {d.footTraffic}</div>
                          <div className="p-1 rounded bg-slate-900 text-rose-300">Comp {d.competition}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUpdateBusiness({ ...b, district: d.id })}
                          className={`w-full py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            selected
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-white hover:bg-slate-700'
                          }`}
                        >
                          {selected ? 'Best Spot Selected' : 'Pick District'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleScanDistrict(d.id)}
                        className="w-full py-2 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[11px] font-bold hover:bg-cyan-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Radar className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                        <span>{scanning ? 'Scanning Radar...' : 'Scan Market (+$250 Bonus)'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Pick Startup Niche &amp; Name
                </span>
                <input
                  type="text"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  maxLength={28}
                  placeholder="Your Company Name"
                  className="h-8 px-3 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {BUSINESS_NICHES.map((n) => {
                  const active = b.niche === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleSelectNiche(n.id)}
                      className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer ${
                        active
                          ? 'bg-slate-900 border-emerald-400'
                          : 'bg-slate-950 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="font-display font-bold text-sm" style={{ color: n.accentHex }}>
                        {n.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        Cost ${n.baseUnitCost} · Rec. Price ${n.recommendedPrice}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleLeaseAndLaunch}
                className="px-5 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
              >
                {b.storefrontLeased
                  ? 'Open Vault & Operations'
                  : `Launch Startup (${district ? `$${district.leaseCost}` : 'Scan District'})`}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: 50/30/20 Compounding Vault + Startup Operations */}
        {tab === 2 && (
          <div className="space-y-4">
            <BloodlineVaultWidget
              profile={profile}
              secondsToNextTick={secondsToNextVaultTick}
              onRunSmartSplit={(amt) => {
                onRunSmartSplit(amt);
                onTriggerQuiz('quiz_vault');
              }}
            />

            {/* Choose Mobile Rig */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectStarterRig('food_tech_cart')}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left cursor-pointer ${
                  b.starterVehicleCart === 'food_tech_cart'
                    ? 'bg-amber-500/15 border-amber-400'
                    : 'bg-slate-950 border-white/10 hover:border-white/25'
                }`}
              >
                <Store className="w-6 h-6 text-amber-300 shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm text-white">Neon Food / Tech Cart</div>
                  <div className="text-[11px] text-slate-400">High foot-traffic street sales &amp; quick profits.</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectStarterRig('custom_garage')}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left cursor-pointer ${
                  b.starterVehicleCart === 'custom_garage'
                    ? 'bg-cyan-500/15 border-cyan-400'
                    : 'bg-slate-950 border-white/10 hover:border-white/25'
                }`}
              >
                <Wrench className="w-6 h-6 text-cyan-300 shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm text-white">Custom Garage Bay</div>
                  <div className="text-[11px] text-slate-400">High-ticket tuning jobs with juicy profit margins.</div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">Price vs. Customer Traffic</h3>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      marginPct >= 35 ? 'text-emerald-400' : marginPct >= 15 ? 'text-amber-300' : 'text-rose-400'
                    }`}
                  >
                    Profit Margin: {marginPct}%
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Customer Price</span>
                    <span className="font-mono-num font-bold text-white">${b.unitPrice} / sale</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={350}
                    value={b.unitPrice}
                    onChange={(e) => onUpdateBusiness({ ...b, unitPrice: Number(e.target.value) })}
                    className="w-full accent-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-white/8">
                    <div className="text-[10px] text-slate-400">Traffic</div>
                    <div className="font-bold text-white">{estUnits} buyers</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-white/8">
                    <div className="text-[10px] text-slate-400">Cash In</div>
                    <div className="font-bold text-cyan-300">${estRevenue.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-white/8">
                    <div className="text-[10px] text-slate-400">Costs</div>
                    <div className="font-bold text-rose-300">${estOperatingCosts.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-white/8">
                    <div className="text-[10px] text-slate-400">Profit</div>
                    <div className={`font-bold ${estNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ${estNetProfit.toLocaleString()}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRunCycle}
                  className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
                >
                  Open Shop &amp; Collect Quarter Profit!
                </button>
              </div>

              <div className="md:col-span-5 p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <span>NPC Crew ({b.staffCount} active)</span>
                </h3>
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: Math.min(8, b.staffCount) }).map((_, i) => (
                    <span
                      key={i}
                      className="w-6 h-6 rounded-full bg-cyan-500/25 border border-cyan-400/50 text-[10px] flex items-center justify-center text-cyan-200 font-bold"
                    >
                      {i + 1}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleInvest('staff')}
                  className="w-full h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                >
                  Hire Animated NPC Staff · $450
                </button>
                <button
                  type="button"
                  onClick={() => handleInvest('train')}
                  className="w-full h-9 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold cursor-pointer"
                >
                  Train Crew (Lv.{b.staffTrainingLevel}) · ${600 * b.staffTrainingLevel}
                </button>
                <div className="text-[11px] text-slate-400 pt-1">
                  Lifetime Profit: <strong className="text-emerald-400 font-mono-num">${b.lifetimeProfit.toLocaleString()}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: R&D Boosters & Scaling */}
        {tab === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-950 border border-cyan-400/40 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-cyan-300">
                  <FlaskConical className="w-4 h-4" />
                  <span>R&amp;D Booster · Lv.{b.rdLevel}</span>
                </div>
                <p className="text-xs text-slate-300">
                  Supercharges product quality (+25% buyer value per level) so you earn huge margins!
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleInvest('rd')}
                className="w-full h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Upgrade R&amp;D · ${(850 * b.rdLevel).toLocaleString()}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-amber-400/40 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-amber-300">
                  <TrendingUp className="w-4 h-4" />
                  <span>Neon Ad Campaign · Lv.{b.marketingLevel}</span>
                </div>
                <p className="text-xs text-slate-300">
                  Draws crowds from across NEXORA (+28% customer traffic per level)!
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleInvest('marketing')}
                className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Boost Traffic · ${(750 * b.marketingLevel).toLocaleString()}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-emerald-400/40 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-display font-bold text-emerald-300">
                  <Building2 className="w-4 h-4" />
                  <span>New City Branch · {b.branchCount}</span>
                </div>
                <p className="text-xs text-slate-300">
                  Multiplies total sales AND lowers unit cost by 5% through bulk buying power!
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleInvest('branch')}
                className="w-full h-10 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Open Branch · ${(1500 * b.branchCount).toLocaleString()}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Skyline Boardroom (Skyscrapers + Mergers + Trust Dividends) */}
        {tab === 4 && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-slate-950 to-emerald-500/15 border border-amber-400/45 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  Skyline Boardroom · Bloodline Trust Dividends
                </div>
                <input
                  type="text"
                  value={conglomInput}
                  onChange={(e) => setConglomInput(e.target.value)}
                  maxLength={32}
                  className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1 font-display text-sm font-extrabold text-white"
                />
                <div className="text-xs font-mono-num text-emerald-300">
                  Dividend Payout: +${passiveCashDiv.toLocaleString()} Cash · +{passiveBuxDiv} {passiveBuxDiv === 1 ? 'Ora' : 'Oras'} / 30s
                </div>
              </div>
              <button
                type="button"
                onClick={handleClaimDividends}
                className="px-4 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                <span>Claim Trust Dividends</span>
              </button>
            </div>

            {/* Real Estate Skyscrapers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SKYSCRAPERS.map((tower) => {
                const owned = ownedTowers.includes(tower.id);
                return (
                  <div
                    key={tower.id}
                    className={`p-3 rounded-xl bg-slate-950 border space-y-2 ${
                      owned ? 'border-amber-400/60' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Building2 className="w-4 h-4" style={{ color: tower.accentHex }} />
                      <span className="text-[10px] font-mono-num text-emerald-300 font-bold">
                        +${tower.dividendCash} / +{tower.dividendBux}B
                      </span>
                    </div>
                    <div>
                      <div className="font-display text-xs font-extrabold text-white">{tower.name}</div>
                      <div className="text-[10px] text-slate-400">{tower.district}</div>
                    </div>
                    {owned ? (
                      <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Owned Asset
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBuySkyscraper(tower.id)}
                        className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                      >
                        Buy ${tower.cost.toLocaleString()}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Acquire Rival Companies
                </div>
                {RIVAL_COMPANIES.map((r) => {
                  const owned = b.acquiredRivals.includes(r.id);
                  return (
                    <div key={r.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-white/8 text-xs">
                      <div>
                        <div className="font-bold text-white">{r.name}</div>
                        <div className="text-[10px] text-slate-400">
                          +${r.passiveCashBonus} · +{r.passiveBuxBonus} {r.passiveBuxBonus === 1 ? 'Ora' : 'Oras'}
                        </div>
                      </div>
                      {owned ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Owned
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAcquireRival(r.id)}
                          className="px-2.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          Buy ${r.acquisitionCost.toLocaleString()}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Merge with 2–8P Squadmates
                  </div>
                  {roomMembers.filter((m) => !m.isPlayer).slice(0, 3).map((m) => {
                    const merged = b.mergedPartners.includes(m.id);
                    return (
                      <div key={m.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-white/8 text-xs">
                        <span className="font-semibold text-white">{m.gamertag}</span>
                        {merged ? (
                          <span className="text-cyan-300 font-bold">Partnered</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMergePartner(m)}
                            className="px-2.5 py-1 rounded bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 font-bold text-[11px] cursor-pointer"
                          >
                            Merge Empire
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={b.executiveHqUnlocked}
                    onClick={() => handleUnlockPerk('hq')}
                    className="p-2.5 rounded-lg bg-violet-500/18 border border-violet-400/45 text-left text-xs cursor-pointer disabled:opacity-60"
                  >
                    <Building2 className="w-4 h-4 text-violet-300 mb-1" />
                    <div className="font-bold text-white">Boardroom HQ</div>
                    <div className="text-[10px] text-violet-200">
                      {b.executiveHqUnlocked ? 'Unlocked!' : '$5,000 Cash'}
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={b.executiveFleetUnlocked}
                    onClick={() => handleUnlockPerk('fleet')}
                    className="p-2.5 rounded-lg bg-amber-500/18 border border-amber-400/45 text-left text-xs cursor-pointer disabled:opacity-60"
                  >
                    <Plane className="w-4 h-4 text-amber-300 mb-1" />
                    <div className="font-bold text-white">Exec Supercar</div>
                    <div className="text-[10px] text-amber-200">
                      {b.executiveFleetUnlocked ? 'Unlocked!' : '$3,800 Cash'}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
