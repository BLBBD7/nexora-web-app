import { useState } from 'react';
import { Check, Coins, Crosshair, Lock, Sparkles, Wrench, X } from 'lucide-react';
import {
  BARREL_MODS,
  MAG_MODS,
  SCOPE_MODS,
  SHOP_ITEMS,
  TRACER_SWATCHES,
  WEAPON_CATALOG,
} from '../data/catalog';
import type {
  BarrelModId,
  MagModId,
  ScopeModId,
  UserProfile,
  WeaponCustomization,
  WeaponId,
  WeaponLoadout,
} from '../types/game';

interface WeaponWorkbenchModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSaveLoadout: (loadout: WeaponLoadout) => void;
  onUnlockMod: (modKey: string, currency: 'cash' | 'bux', price: number) => { ok: boolean; error?: string };
  onOpenShop: () => void;
}

const WEAPON_IDS: WeaponId[] = ['rifle', 'shotgun', 'sniper'];

export function WeaponWorkbenchModal({
  profile,
  onClose,
  onSaveLoadout,
  onUnlockMod,
  onOpenShop,
}: WeaponWorkbenchModalProps) {
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>('rifle');
  const [draft, setDraft] = useState<WeaponLoadout>(() => ({
    rifle: { ...profile.weaponLoadout.rifle },
    shotgun: { ...profile.weaponLoadout.shotgun },
    sniper: { ...profile.weaponLoadout.sniper },
  }));
  const [feedback, setFeedback] = useState<{ text: string; tone: 'emerald' | 'red' } | null>(null);

  const meta = WEAPON_CATALOG[selectedWeapon];
  const current: WeaponCustomization = draft[selectedWeapon];
  const barrel = BARREL_MODS.find((m) => m.id === current.barrel) ?? BARREL_MODS[0];
  const scope = SCOPE_MODS.find((m) => m.id === current.scope) ?? SCOPE_MODS[0];
  const mag = MAG_MODS.find((m) => m.id === current.mag) ?? MAG_MODS[0];

  const effDamage = Math.round(meta.baseDamage * barrel.damageMult * meta.pellets);
  const effRate = Math.round((1 / meta.baseCooldown) * mag.fireRateMult * 10) / 10;
  const effMag = Math.max(1, Math.round(meta.baseMag * mag.magMult));
  const effAccuracy = Math.min(100, Math.round((1 - meta.spread * barrel.spreadMult * 4.5) * 100));

  const weaponSkins = SHOP_ITEMS.filter(
    (item) => item.category === 'weapons' && profile.unlockedItems.includes(item.id),
  );

  const showNotice = (text: string, tone: 'emerald' | 'red') => {
    setFeedback({ text, tone });
    window.setTimeout(() => setFeedback(null), 2200);
  };

  const applyMod = (
    modKey: string,
    currency: 'cash' | 'bux',
    price: number,
    patch: Partial<WeaponCustomization>,
    label: string,
  ) => {
    const owned = price === 0 || profile.unlockedWeaponMods.includes(modKey);
    if (!owned) {
      const res = onUnlockMod(modKey, currency, price);
      if (!res.ok) {
        showNotice(res.error || 'Not enough funds.', 'red');
        return;
      }
      showNotice(`Unlocked ${label}!`, 'emerald');
    }
    const next: WeaponLoadout = {
      ...draft,
      [selectedWeapon]: { ...draft[selectedWeapon], ...patch },
    };
    setDraft(next);
    onSaveLoadout(next);
  };

  const setTracer = (hex: string) => {
    const next: WeaponLoadout = {
      ...draft,
      [selectedWeapon]: { ...draft[selectedWeapon], tracerColor: hex },
    };
    setDraft(next);
    onSaveLoadout(next);
  };

  const setSkin = (hex: string) => {
    const next: WeaponLoadout = {
      ...draft,
      [selectedWeapon]: { ...draft[selectedWeapon], skinHex: hex },
    };
    setDraft(next);
    onSaveLoadout(next);
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/75">
      <div className="modal-surface modal-card-auto w-full max-w-5xl flex flex-col rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-white leading-none">
                WEAPON WORKBENCH
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tune barrels, optics, magazines, neon tracers &amp; skins
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/12 border border-emerald-400/25 px-2.5 py-1 text-emerald-300 font-mono-num text-xs font-bold">
              <Coins className="w-3.5 h-3.5" />${profile.cash.toLocaleString()}
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/12 border border-amber-400/25 px-2.5 py-1 text-amber-300 font-mono-num text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              {profile.cityBux.toLocaleString()} B
            </div>
            <button
              onClick={onClose}
              className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-center text-slate-200 transition cursor-pointer"
              aria-label="Close workbench"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weapon Tabs */}
        <div className="grid grid-cols-3 gap-2 px-4 sm:px-5 py-2.5 border-b border-white/10 bg-black/25">
          {WEAPON_IDS.map((id) => {
            const w = WEAPON_CATALOG[id];
            const active = selectedWeapon === id;
            return (
              <button
                key={id}
                onClick={() => setSelectedWeapon(id)}
                className={`rounded-xl px-3 py-2 text-left border transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display font-bold text-xs sm:text-sm tracking-wide truncate">
                    {w.name}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 shrink-0">
                    {w.short}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">{w.role}</p>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mx-4 sm:mx-5 mt-3 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
              feedback.tone === 'emerald'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Preview & Stats */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl bg-[#070b14] border border-white/10 p-4 flex flex-col justify-between min-h-[168px]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Live Spec Preview
                </span>
                <Crosshair className="w-4 h-4 text-cyan-400" />
              </div>

              {/* Stylized SVG blueprint weapon preview */}
              <div className="my-4 flex items-center justify-center">
                <div className="relative w-full max-w-[260px] h-16 flex items-center">
                  {/* Body */}
                  <div
                    className="h-6 rounded-md border border-white/25 transition-all"
                    style={{
                      width: selectedWeapon === 'sniper' ? '68%' : selectedWeapon === 'shotgun' ? '56%' : '62%',
                      backgroundColor: current.skinHex,
                      boxShadow: `0 0 18px ${current.tracerColor}40`,
                    }}
                  />
                  {/* Barrel */}
                  <div
                    className="h-2.5 rounded-r-sm border-y border-r border-white/25 -ml-0.5 transition-all"
                    style={{
                      width:
                        current.barrel === 'long'
                          ? '30%'
                          : current.barrel === 'suppressor'
                            ? '26%'
                            : current.barrel === 'compensator'
                              ? '20%'
                              : '18%',
                      backgroundColor: '#0f172a',
                    }}
                  />
                  {/* Scope */}
                  {current.scope !== 'iron' && (
                    <div
                      className="absolute -top-0.5 left-12 h-3 rounded-sm border border-cyan-300/60"
                      style={{
                        width: current.scope === 'zoom' ? '56px' : current.scope === 'holo' ? '34px' : '24px',
                        backgroundColor: '#0f172a',
                      }}
                    />
                  )}
                  {/* Magazine */}
                  <div
                    className="absolute bottom-1 left-20 w-5 rounded-b-sm border border-white/20"
                    style={{
                      height: current.mag === 'extended' ? '26px' : current.mag === 'rapid' ? '22px' : '18px',
                      backgroundColor: current.tracerColor,
                    }}
                  />
                  {/* Tracer muzzle glow */}
                  <div
                    className="w-8 h-1 ml-1 rounded-full"
                    style={{ backgroundColor: current.tracerColor }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span>
                  Optic: <strong className="text-white">{scope.label}</strong>
                </span>
                <span>
                  +{scope.fovBonus}° Zoom
                </span>
              </div>
            </div>

            {/* Stats */}
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
              <StatRow
                label={meta.pellets > 1 ? `Damage (${meta.pellets} pellets)` : 'Damage'}
                value={String(effDamage)}
                pct={Math.min(100, (effDamage / 115) * 100)}
                color="#f59e0b"
              />
              <StatRow
                label="Fire Rate"
                value={`${effRate}/s`}
                pct={Math.min(100, (effRate / 10) * 100)}
                color="#06b6d4"
              />
              <StatRow
                label="Magazine"
                value={`${effMag} rds`}
                pct={Math.min(100, (effMag / 45) * 100)}
                color="#10b981"
              />
              <StatRow
                label="Accuracy"
                value={`${effAccuracy}%`}
                pct={effAccuracy}
                color="#8b5cf6"
              />
            </div>

            {/* Tracer Swatches */}
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                Neon Tracer Color
              </div>
              <div className="flex flex-wrap gap-2">
                {TRACER_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => setTracer(hex)}
                    className={`h-8 w-8 rounded-lg border-2 transition cursor-pointer ${
                      current.tracerColor === hex ? 'border-white scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Tracer color ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Skins */}
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Unlocked Weapon Skins
                </span>
                <button
                  onClick={onOpenShop}
                  className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  Shop More →
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {weaponSkins.map((skin) => (
                  <button
                    key={skin.id}
                    onClick={() => skin.weaponSkinHex && setSkin(skin.weaponSkinHex)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                      current.skinHex === skin.weaponSkinHex
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-white/15 bg-black/30 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-sm border border-white/25"
                      style={{ backgroundColor: skin.weaponSkinHex }}
                    />
                    {skin.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Mod Slots */}
          <div className="lg:col-span-8 space-y-4">
            <ModSection<BarrelModId>
              title="Barrel Attachment"
              mods={BARREL_MODS.map((m) => ({
                id: m.id,
                key: `barrel_${m.id}`,
                label: m.label,
                desc: m.desc,
                currency: m.currency,
                price: m.price,
              }))}
              activeId={current.barrel}
              unlockedKeys={profile.unlockedWeaponMods}
              onSelect={(m) => applyMod(m.key, m.currency, m.price, { barrel: m.id }, m.label)}
            />
            <ModSection<ScopeModId>
              title="Optic / Scope"
              mods={SCOPE_MODS.map((m) => ({
                id: m.id,
                key: `scope_${m.id}`,
                label: m.label,
                desc: m.desc,
                currency: m.currency,
                price: m.price,
              }))}
              activeId={current.scope}
              unlockedKeys={profile.unlockedWeaponMods}
              onSelect={(m) => applyMod(m.key, m.currency, m.price, { scope: m.id }, m.label)}
            />
            <ModSection<MagModId>
              title="Magazine Core"
              mods={MAG_MODS.map((m) => ({
                id: m.id,
                key: `mag_${m.id}`,
                label: m.label,
                desc: m.desc,
                currency: m.currency,
                price: m.price,
              }))}
              activeId={current.mag}
              unlockedKeys={profile.unlockedWeaponMods}
              onSelect={(m) => applyMod(m.key, m.currency, m.price, { mag: m.id }, m.label)}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-white/10 bg-black/30">
          <span className="text-[11px] text-slate-400">
            Changes sync immediately to your active weapon loadout.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-sm tracking-wide cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono-num font-bold text-white">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function ModSection<T extends string>({
  title,
  mods,
  activeId,
  unlockedKeys,
  onSelect,
}: {
  title: string;
  mods: Array<{ id: T; key: string; label: string; desc: string; currency: 'cash' | 'bux'; price: number }>;
  activeId: T;
  unlockedKeys: string[];
  onSelect: (m: { id: T; key: string; label: string; desc: string; currency: 'cash' | 'bux'; price: number }) => void;
}) {
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
      <div className="text-xs font-display font-bold uppercase tracking-wider text-slate-200 mb-2.5">
        {title}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {mods.map((m) => {
          const owned = m.price === 0 || unlockedKeys.includes(m.key);
          const active = activeId === m.id;
          return (
            <button
              key={m.id}
              onClick={() => onSelect(m)}
              className={`rounded-xl p-3 border text-left transition cursor-pointer ${
                active
                  ? 'bg-cyan-500/18 border-cyan-400/55 text-white'
                  : 'bg-black/25 border-white/10 text-slate-200 hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">{m.label}</span>
                {active ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300">
                    <Check className="w-3 h-3" /> Equipped
                  </span>
                ) : owned ? (
                  <span className="text-[10px] font-semibold text-emerald-300">Owned</span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 font-mono-num text-[10px] font-bold ${
                      m.currency === 'bux' ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    {m.currency === 'bux' ? `${m.price} B` : `$${m.price}`}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{m.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
