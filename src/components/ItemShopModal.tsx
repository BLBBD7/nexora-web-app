import { useState } from 'react';
import { X, Check, ShoppingBag, ShieldCheck, ShieldAlert, Tag, CreditCard, Sparkles } from 'lucide-react';
import { BUX_PACKS, SHOP_ITEMS } from '../data/catalog';
import { OraIcon } from './OraIcon';
import { ParentalGateModal } from './ParentalGateModal';
import type { BuxPack, ShopCategory, UserProfile } from '../types/game';

interface ItemShopModalProps {
  profile: UserProfile;
  initialTab?: ShopCategory;
  onClose: () => void;
  onBuyOrEquip: (itemId: string) => { ok: boolean; error?: string };
  onCompleteBuxPack: (pack: BuxPack) => void;
  onSetCreatorCode: (code: string) => void;
}

const RARITY_COLOR: Record<string, string> = {
  Common: '#94a3b8',
  Rare: '#38bdf8',
  Epic: '#c084fc',
  Legendary: '#fbbf24',
};

export function ItemShopModal({
  profile,
  initialTab = 'outfits',
  onClose,
  onBuyOrEquip,
  onCompleteBuxPack,
  onSetCreatorCode,
}: ItemShopModalProps) {
  const [tab, setTab] = useState<ShopCategory>(initialTab);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [creatorInput, setCreatorInput] = useState(profile.creatorCode || '');
  const [pendingGatePack, setPendingGatePack] = useState<BuxPack | null>(null);
  const [previewPack, setPreviewPack] = useState<{ pack: BuxPack; parentApproved: boolean } | null>(null);

  const handleApplyCreatorCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = creatorInput.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 20);
    setCreatorInput(cleaned);
    onSetCreatorCode(cleaned);
    setFeedback({
      text: cleaned
        ? `Supporting creator code: ${cleaned}`
        : 'Support-a-Creator code cleared.',
    });
    setTimeout(() => setFeedback(null), 2600);
  };

  const tabs: Array<{ id: ShopCategory; label: string }> = [
    { id: 'outfits', label: 'Outfits' },
    { id: 'emotes', label: 'Emotes' },
    { id: 'wraps', label: 'Vehicle Wraps' },
    { id: 'weapons', label: 'Weapon Skins' },
    { id: 'builds', label: 'Build Energy' },
    { id: 'bux', label: 'Get Oras' },
  ];

  const isEquipped = (itemId: string, category: ShopCategory, emoteId?: string) => {
    if (category === 'outfits') return profile.equippedOutfit === itemId;
    if (category === 'wraps') return profile.equippedWrap === itemId;
    if (category === 'weapons') return profile.equippedWeaponSkin === itemId;
    if (category === 'builds') return profile.equippedBuildColor === itemId;
    if (category === 'emotes') return profile.equippedEmote === emoteId;
    return false;
  };

  const handleItemAction = (itemId: string, name: string, owned: boolean) => {
    const res = onBuyOrEquip(itemId);
    if (!res.ok) {
      setFeedback({ text: res.error || 'Unable to complete purchase.', isError: true });
    } else {
      setFeedback({ text: owned ? `Equipped ${name}.` : `Purchased & equipped ${name}!` });
    }
    setTimeout(() => setFeedback(null), 2600);
  };

  const handlePackSelect = (pack: BuxPack) => {
    if (juniorSafe) {
      setPendingGatePack(pack);
    } else {
      setPreviewPack({ pack, parentApproved: false });
    }
  };

  const handleParentAuthorized = (pack: BuxPack) => {
    setPendingGatePack(null);
    setPreviewPack({ pack, parentApproved: true });
    setFeedback({ text: `Parent / Guardian authorized ${pack.label}! Opening Beta Preview checkout.` });
    setTimeout(() => setFeedback(null), 3200);
  };

  const items = SHOP_ITEMS.filter((i) => i.category === tab && i.price < 9000);
  const juniorSafe = Boolean(profile.juniorSafeMode);

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/80">
      <div className="modal-surface modal-card-auto rounded-2xl w-full max-w-5xl flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-white leading-none">Item Shop &amp; Oras Store</h2>
              <p className="text-xs text-slate-400 mt-1">All cosmetics apply immediately to your 3D character, cars &amp; builds</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs font-mono-num flex items-center gap-2.5">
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
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 border-b border-white/8 modal-scroll-x shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === t.id
                  ? t.id === 'bux'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Support-a-Creator Code Bar */}
        <form
          onSubmit={handleApplyCreatorCode}
          className="px-4 sm:px-5 py-2.5 border-b border-white/8 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Tag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-semibold">Support-a-Creator:</span>
            {profile.creatorCode && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono-num text-[10px] font-bold">
                {profile.creatorCode}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={creatorInput}
              onChange={(e) => setCreatorInput(e.target.value.toUpperCase())}
              placeholder="Creator code..."
              maxLength={20}
              className="w-36 sm:w-44 h-8 px-2.5 rounded-lg bg-slate-900 border border-white/12 font-mono-num text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[11px] font-bold cursor-pointer"
            >
              Apply
            </button>
          </div>
        </form>

        {feedback && (
          <div
            className={`mx-5 mt-3 px-3.5 py-2 rounded-lg text-xs font-semibold ${
              feedback.isError ? 'bg-red-500/15 text-red-300 border border-red-500/30' : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Body Grid */}
        <div className="p-4 sm:p-5">
          {tab !== 'bux' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => {
                const owned = profile.unlockedItems.includes(item.id);
                const equipped = isEquipped(item.id, item.category, item.emoteId);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 bg-slate-950/75 ${
                      equipped ? 'border-cyan-400' : 'border-white/10'
                    }`}
                  >
                    <div className="space-y-3">
                      <div
                        className="h-24 rounded-lg relative overflow-hidden border border-white/10 flex items-center justify-center"
                        style={{
                          background: item.secondaryColor
                            ? `linear-gradient(135deg, ${item.previewColor} 0%, ${item.secondaryColor} 100%)`
                            : item.previewColor,
                        }}
                      >
                        <span className="font-display font-extrabold text-sm tracking-wider text-white bg-black/45 px-3 py-1 rounded">
                          {item.category.toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold" style={{ color: RARITY_COLOR[item.rarity] }}>
                          {item.rarity}
                        </div>
                        <h3 className="font-display text-base font-bold text-white mt-0.5">{item.name}</h3>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                      <div className="font-mono-num text-sm font-bold">
                        {owned ? (
                          <span className="text-emerald-400">Owned</span>
                        ) : item.currency === 'cash' ? (
                          <span className="text-emerald-400">${item.price.toLocaleString()}</span>
                        ) : (
                          <span className="text-amber-400 flex items-center gap-1">
                            <OraIcon className="w-3 h-3" />
                            <span>{item.price.toLocaleString()} {item.price === 1 ? 'Ora' : 'Oras'}</span>
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleItemAction(item.id, item.name, owned)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          equipped
                            ? 'bg-slate-800 text-cyan-300 border border-cyan-400/40'
                            : owned
                              ? 'bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-400/30'
                              : item.currency === 'bux'
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        {equipped ? (
                          <span className="flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Equipped
                          </span>
                        ) : owned ? (
                          'Equip'
                        ) : (
                          'Purchase'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/40 flex flex-wrap items-center justify-between gap-2.5 text-xs text-cyan-100">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>
                    <strong className="text-white">Beta Preview — Earn Oras Free In-Game:</strong> Live card checkout is opening soon. Keep earning Oras free from missions, CEO quizzes, daily challenges, contracts &amp; Creator Worlds!
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold text-[10px] uppercase tracking-wider shrink-0">
                  Stripe-Ready Preview
                </span>
              </div>
              {juniorSafe && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/40 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Under-13 Junior Safe Mode:</strong> The Oras Store is open! Select any pack below to open the <strong className="text-amber-300">Parent / Guardian Authorization</strong> check before continuing.
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {BUX_PACKS.map((pack) => (
                  <div
                    key={pack.id}
                    className={`rounded-xl border p-5 flex flex-col justify-between gap-5 relative ${
                      pack.highlight ? 'bg-amber-500/8 border-amber-400/45' : 'bg-slate-950/75 border-white/10'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-amber-400">{pack.label}</span>
                        <span className="text-[11px] font-mono-num font-bold text-slate-300">
                          ${pack.priceUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <OraIcon className="w-6 h-6 shrink-0" />
                        <span className="font-display text-3xl font-extrabold text-white font-mono-num">
                          {pack.amount.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300">
                        {pack.bonus > 0 ? `+${pack.bonus.toLocaleString()} bonus Oras` : 'Base pack'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePackSelect(pack)}
                      className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-xs leading-tight flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-[0.98]"
                    >
                      {juniorSafe ? (
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {juniorSafe ? 'Select · Parent Check' : `Preview · $${pack.priceUsd.toFixed(2)}`}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400 text-center">
                No payment is charged during Beta Preview and clicking a pack will not credit free Oras. Oras are licensed digital items within NEXORA with no real-world monetary value and are non-refundable.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Parent / Guardian Authorization Gate for Under-13 / Junior Safe Mode */}
      {pendingGatePack && (
        <ParentalGateModal
          pack={pendingGatePack}
          onAuthorized={handleParentAuthorized}
          onCancel={() => setPendingGatePack(null)}
        />
      )}

      {/* Clean Beta Preview / Stripe-Ready Flow Modal */}
      {previewPack && (
        <div
          className="screen-overlay-scroll custom-scroll z-[70] bg-black/82"
          onClick={() => setPreviewPack(null)}
        >
          <div
            className="modal-surface modal-card-auto rounded-2xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl border border-cyan-400/45"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-[10px] font-bold text-amber-200 uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>Beta Preview</span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-white mt-2 leading-tight">
                  {previewPack.pack.label}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Earn Oras Free In-Game · Stripe-ready checkout coming soon
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPack(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewPack.parentApproved && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-xs text-emerald-200 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Parent / Guardian Authorization verified for this pack interaction.</span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <OraIcon className="w-7 h-7 shrink-0" />
                <div>
                  <div className="font-display text-xl font-extrabold text-white font-mono-num">
                    {previewPack.pack.amount.toLocaleString()} Oras
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {previewPack.pack.bonus > 0 ? `Includes +${previewPack.pack.bonus.toLocaleString()} bonus Oras` : 'Standard digital pack'}
                  </div>
                </div>
              </div>
              <div className="font-mono-num text-base font-extrabold text-amber-300">
                ${previewPack.pack.priceUsd.toFixed(2)}
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Live billing is currently in <strong className="text-white">Beta Preview</strong> — no card is charged and no Oras are credited automatically. Continue playing missions, CEO quizzes, contracts, and Creator Worlds to earn Oras free!
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onCompleteBuxPack(previewPack.pack);
                  setPreviewPack(null);
                }}
                className="flex-1 h-11 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-extrabold text-xs sm:text-sm cursor-pointer"
              >
                Keep Playing &amp; Earning Oras
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
