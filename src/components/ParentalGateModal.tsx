import { useState } from 'react';
import { Coins, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { BuxPack } from '../types/game';
import { OraIcon } from './OraIcon';

interface ParentalGateModalProps {
  pack: BuxPack;
  onAuthorized: (pack: BuxPack) => void;
  onCancel: () => void;
}

function makeMathChallenge(): { a: number; b: number; op: '+' | '×'; answer: number } {
  const isMultiply = Math.random() < 0.45;
  if (isMultiply) {
    const a = 11 + Math.floor(Math.random() * 9); // 11..19
    const b = 3 + Math.floor(Math.random() * 7); // 3..9
    return { a, b, op: '×', answer: a * b };
  }
  const a = 12 + Math.floor(Math.random() * 38); // 12..49
  const b = 11 + Math.floor(Math.random() * 29); // 11..39
  return { a, b, op: '+', answer: a + b };
}

export function ParentalGateModal({ pack, onAuthorized, onCancel }: ParentalGateModalProps) {
  const [challenge, setChallenge] = useState(() => makeMathChallenge());
  const [answerInput, setAnswerInput] = useState('');
  const [confirmAdult, setConfirmAdult] = useState(false);
  const [confirmNonRefundable, setConfirmNonRefundable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedAnswer = Number(answerInput.trim());
  const mathCorrect = answerInput.trim().length > 0 && Number.isFinite(parsedAnswer) && parsedAnswer === challenge.answer;
  const ready = confirmAdult && confirmNonRefundable && mathCorrect;

  const handleRefreshChallenge = () => {
    setChallenge(makeMathChallenge());
    setAnswerInput('');
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmAdult) {
      setError('A parent or legal guardian (18+) must check the age confirmation box.');
      return;
    }
    if (!mathCorrect) {
      setError(`Please solve the verification prompt correctly (${challenge.a} ${challenge.op} ${challenge.b}).`);
      return;
    }
    if (!confirmNonRefundable) {
      setError('Please acknowledge that Oras are licensed digital items with no real-world monetary value.');
      return;
    }
    setError(null);
    onAuthorized(pack);
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-[70] bg-black/82" onClick={onCancel}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl border border-amber-400/50"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-amber-500/18 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-white leading-tight">
                Parent / Guardian Authorization Required
              </h3>
              <p className="text-[11px] text-amber-200/85 mt-0.5 leading-snug">
                This session is in Under-13 Junior Safe Mode. An adult must approve before purchasing Oras.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel parental authorization"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Pack Summary */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Coins className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-bold text-white truncate">{pack.label}</div>
              <div className="text-slate-400 font-mono-num flex items-center gap-1">
                <OraIcon className="w-3.5 h-3.5" />
                <span>
                  {pack.amount.toLocaleString()}
                  {pack.bonus > 0 ? ` + ${pack.bonus.toLocaleString()} bonus` : ''} Oras
                </span>
              </div>
            </div>
          </div>
          <div className="font-mono-num text-sm font-extrabold text-amber-300 shrink-0">
            ${pack.priceUsd.toFixed(2)} USD
          </div>
        </div>

        {/* 18+ Parent Confirmation */}
        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-white/10 cursor-pointer hover:border-amber-400/40 transition-colors">
          <input
            type="checkbox"
            checked={confirmAdult}
            onChange={(e) => {
              setConfirmAdult(e.target.checked);
              if (error) setError(null);
            }}
            className="mt-0.5 h-4 w-4 accent-amber-400 rounded cursor-pointer shrink-0"
          />
          <span className="text-xs text-slate-200 leading-relaxed">
            I confirm that I am the player&apos;s <strong className="text-white">parent or legal guardian</strong> and I am <strong className="text-white">18 years of age or older</strong>.
          </span>
        </label>

        {/* Adult Two-Digit Math Check */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-400/30 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Adult Verification Check
            </span>
            <button
              type="button"
              onClick={handleRefreshChallenge}
              className="text-[11px] text-slate-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>New</span>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-lg bg-slate-900 border border-white/10 font-mono-num text-base font-extrabold text-white whitespace-nowrap">
              {challenge.a} {challenge.op} {challenge.b} =
            </div>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={answerInput}
              onChange={(e) => {
                setAnswerInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                if (error) setError(null);
              }}
              placeholder="Answer"
              aria-label={`What is ${challenge.a} ${challenge.op === '×' ? 'times' : 'plus'} ${challenge.b}?`}
              className={`flex-1 h-10 px-3 rounded-lg bg-slate-900 border font-mono-num text-sm font-bold text-white placeholder-slate-500 focus:outline-none ${
                answerInput.length === 0
                  ? 'border-white/15 focus:border-cyan-400'
                  : mathCorrect
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-rose-400/70 focus:border-rose-400'
              }`}
            />
          </div>
        </div>

        {/* Non-Refundable Digital License Acknowledgment */}
        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-white/10 cursor-pointer hover:border-amber-400/40 transition-colors">
          <input
            type="checkbox"
            checked={confirmNonRefundable}
            onChange={(e) => {
              setConfirmNonRefundable(e.target.checked);
              if (error) setError(null);
            }}
            className="mt-0.5 h-4 w-4 accent-amber-400 rounded cursor-pointer shrink-0"
          />
          <span className="text-xs text-slate-200 leading-relaxed">
            I acknowledge that <strong className="text-amber-300">Oras</strong> are licensed digital items within NEXORA with no real-world monetary value and are <strong className="text-white">non-refundable</strong>.
          </span>
        </label>

        {error && (
          <div role="alert" className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-400/45 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 h-11 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready}
            className="flex-1 h-11 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Authorize &amp; Continue</span>
          </button>
        </div>
      </form>
    </div>
  );
}
