import { useState } from 'react';
import { Award, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { OraIcon } from './OraIcon';

export interface CeoQuizData {
  id: string;
  milestone: string;
  question: string;
  options: string[];
  correctIndex: number;
  rewardCash: number;
  rewardBux: number;
  rewardXp: number;
  explanation: string;
}

interface CeoQuizModalProps {
  quiz: CeoQuizData;
  onAnswer: (quiz: CeoQuizData, correct: boolean) => void;
  onClose: () => void;
}

export function CeoQuizModal({ quiz, onAnswer, onClose }: CeoQuizModalProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const isCorrect = picked === quiz.correctIndex;

  const handlePick = (idx: number) => {
    if (answered) return;
    setPicked(idx);
    onAnswer(quiz, idx === quiz.correctIndex);
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-[60] bg-black/80" onClick={answered ? onClose : undefined}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-amber-400/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              CEO Quick-Quiz · {quiz.milestone}
            </div>
            <h3 className="font-display text-lg font-extrabold text-white leading-tight flex items-center gap-1.5 flex-wrap">
              <span>Win +{quiz.rewardBux}</span>
              <OraIcon className="w-4 h-4" />
              <span>{quiz.rewardBux === 1 ? 'Ora' : 'Oras'} &amp; +${quiz.rewardCash}</span>
            </h3>
          </div>
        </div>

        <p className="text-sm font-semibold text-slate-100 leading-relaxed">{quiz.question}</p>

        <div className="space-y-2">
          {quiz.options.map((opt, idx) => {
            let cls =
              'bg-slate-900 border-white/12 text-slate-200 hover:border-amber-400/60 hover:bg-slate-800';
            if (answered) {
              if (idx === quiz.correctIndex) {
                cls = 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
              } else if (idx === picked) {
                cls = 'bg-rose-500/20 border-rose-400 text-rose-100';
              } else {
                cls = 'bg-slate-900/50 border-white/8 text-slate-500';
              }
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handlePick(idx)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {answered && (
          <div
            className={`p-3 rounded-xl border text-xs space-y-2 ${
              isCorrect
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                : 'bg-amber-500/15 border-amber-400/40 text-amber-100'
            }`}
          >
            <div className="flex items-center gap-1.5 font-display font-extrabold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>GENIUS CEO MOVE! +${quiz.rewardCash} · +{quiz.rewardBux} {quiz.rewardBux === 1 ? 'Ora' : 'Oras'} · +{quiz.rewardXp} XP</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-amber-300" />
                  <span>Good try — here&apos;s the winning formula:</span>
                </>
              )}
            </div>
            <p className="text-[11px] leading-relaxed">{quiz.explanation}</p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Keep Building My Empire</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
