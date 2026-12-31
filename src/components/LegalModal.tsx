import { useState } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';

export type LegalTab = 'terms' | 'privacy';

interface LegalModalProps {
  initialTab?: LegalTab;
  onClose: () => void;
}

export function LegalModal({ initialTab = 'terms', onClose }: LegalModalProps) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  return (
    <div className="screen-overlay-scroll custom-scroll z-60 bg-black/82" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-2xl p-5 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {tab === 'terms' ? (
              <FileText className="w-5 h-5 text-cyan-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                {tab === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
              </h2>
              <p className="text-[11px] text-slate-400">NEXORA · Build. Hustle. Rule. · Effective December 2026</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal modal"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-950 border border-white/10">
          <button
            type="button"
            onClick={() => setTab('terms')}
            className={`py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              tab === 'terms' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Terms of Service
          </button>
          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              tab === 'privacy' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Privacy Policy
          </button>
        </div>

        {tab === 'terms' ? (
          <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">1. Virtual Currency &amp; Digital Licenses</h3>
              <p>
                <strong className="text-amber-300">Oras</strong> (singular: <strong className="text-cyan-300">Ora</strong>) and in-game <strong className="text-emerald-300">Cash</strong> are licensed digital items used exclusively inside NEXORA. They have <strong className="text-white">no real-world monetary value</strong>, cannot be exchanged for real money, and represent non-transferable, non-refundable digital licenses to use virtual cosmetics, Battle Pass tiers, and vehicle upgrades.
              </p>
              <p>
                Demo store checkouts simulate balance updates for preview purposes and do not process real payment cards. Virtual items and balances may be adjusted, rebalanced, or retired as seasons evolve.
              </p>
            </section>

            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">2. Community Conduct &amp; Fair Play</h3>
              <p>
                Players must keep gamertags and team chat respectful. Harassment, hate speech, explicit language, impersonation, and exploits are prohibited. Automated profanity filtering scrubs chat and usernames, and players may mute or block any participant at any time inside the Allegiance &amp; Squad panel.
              </p>
            </section>

            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">3. Age Requirements &amp; Junior Safe Mode</h3>
              <p>
                Before creating a standard account, players select their age bracket. Players under 13 are placed in <strong className="text-cyan-300">Junior Safe Mode</strong>, which uses an anonymous Guest session, limits communication to preset safe quick-chat phrases, and keeps the Oras Store active with required <strong className="text-amber-300">Parent / Guardian Authorization</strong> (18+ confirmation, adult math check, and non-refundable acknowledgment) before any Oras pack purchase.
              </p>
            </section>

            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">4. Original IP &amp; Trademarks</h3>
              <p>
                NEXORA is an original 3D sandbox experience. All names, assets, currencies (&ldquo;Cash&rdquo; and &ldquo;Oras&rdquo;), and seasonal content belong solely to NEXORA.
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">1. Data Stored in Firebase</h3>
              <p>
                For <strong className="text-white">13+ accounts</strong>, NEXORA uses Firebase Authentication and Firebase Realtime Database (<code className="text-cyan-300">/users/&#123;uid&#125;</code>) to save your gamertag, optional email (for Email or Google sign-in), avatar preferences, weapon loadouts, vehicle tuning, Season 1 Battle Pass progress, and virtual balances.
              </p>
              <p>
                Multiplayer room presence and live team chat sync temporarily under <code className="text-cyan-300">/rooms/&#123;roomCode&#125;</code> while you are in an online session.
              </p>
            </section>

            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">2. Under-13 Privacy &amp; Junior Safe Mode</h3>
              <p>
                When a player selects <strong className="text-cyan-300">Under 13</strong>, NEXORA starts an anonymous Guest session with <strong className="text-white">zero personal data collected</strong>: no email, no real name, no cloud profile write under <code className="text-cyan-300">/users/&#123;uid&#125;</code>, and no free-text chat. Any Oras pack purchase in Junior Safe Mode requires <strong className="text-amber-300">Parent / Guardian Authorization</strong> before checkout. Progress stays strictly local to the device browser.
              </p>
            </section>

            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">3. Your Right to Delete Account &amp; Data</h3>
              <p>
                You can permanently delete your account at any time from the <strong className="text-rose-300">Settings</strong> menu via the <strong className="text-white">&ldquo;Delete Account &amp; Wipe Data&rdquo;</strong> button. This removes your <code className="text-cyan-300">/users/&#123;uid&#125;</code> database record, deletes your Firebase Auth login credential (when recently signed in), and wipes your local browser session.
              </p>
            </section>

            <section className="p-3.5 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-white">4. No Third-Party Ad Tracking</h3>
              <p>
                NEXORA does not sell player data or share personal identifiers with third-party advertising networks.
              </p>
            </section>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
