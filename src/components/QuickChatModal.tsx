import { useState } from 'react';
import { MessageSquare, Send, ShieldCheck, Smile, X } from 'lucide-react';
import { TEAMS_META } from '../data/catalog';
import { QUICK_CHAT_PHRASES } from '../utils/moderation';
import type { ChatMessage, EmoteId } from '../types/game';

interface QuickChatModalProps {
  messages: ChatMessage[];
  mutedPlayerIds: string[];
  juniorSafeMode: boolean;
  roomCode: string;
  streamSnipeProtect: boolean;
  onTriggerEmote: (emote: EmoteId) => void;
  onSendQuickChat: (phrase: string) => void;
  onSendTextChat: (text: string) => void;
  onClose: () => void;
}

export function QuickChatModal({
  messages,
  mutedPlayerIds,
  juniorSafeMode,
  roomCode,
  streamSnipeProtect,
  onTriggerEmote,
  onSendQuickChat,
  onSendTextChat,
  onClose,
}: QuickChatModalProps) {
  const [text, setText] = useState('');

  const visibleMessages = messages.filter((m) => !mutedPlayerIds.includes(m.uid));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (juniorSafeMode) return;
    const cleaned = text.trim();
    if (!cleaned) return;
    onSendTextChat(cleaned);
    setText('');
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/68" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-xl p-4 sm:p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Squad Quick-Chat &amp; Emotes
              </h2>
              <p className="text-[11px] text-slate-400">
                Room{' '}
                <span className={`font-mono-num text-cyan-300 ${streamSnipeProtect ? 'blur-sm select-none' : ''}`}>
                  {roomCode}
                </span>{' '}
                · Instant squad callouts &amp; team chat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick-chat"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Radial Quick-Chat Wheel (sm+) + Compact Tap Grid (narrow phones) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-slate-400">
              Instant Squad Callouts (Safe Presets)
            </span>
            <span className="text-slate-500">Tap to send</span>
          </div>

          {/* Radial Dial */}
          <div className="hidden sm:flex items-center justify-center py-2">
            <div className="relative w-[320px] h-[320px] rounded-full bg-slate-950/90 border border-cyan-400/25 shadow-inner">
              <div className="absolute inset-8 rounded-full border border-dashed border-white/10 pointer-events-none" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-slate-900 border border-cyan-400/45 flex flex-col items-center justify-center text-center pointer-events-none">
                <MessageSquare className="w-5 h-5 text-cyan-300" />
                <span className="font-display text-[10px] font-bold text-white mt-0.5 leading-none">
                  SQUAD
                </span>
              </div>
              {QUICK_CHAT_PHRASES.map((p, idx) => {
                const angleDeg = -90 + idx * (360 / QUICK_CHAT_PHRASES.length);
                const rad = (angleDeg * Math.PI) / 180;
                const radius = 114;
                const cx = 160 + Math.cos(rad) * radius;
                const cy = 160 + Math.sin(rad) * radius;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSendQuickChat(p.text);
                      onClose();
                    }}
                    style={{ left: `${cx}px`, top: `${cy}px` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-[82px] px-1.5 py-2 rounded-xl bg-slate-900/95 border border-white/15 hover:border-cyan-400 hover:bg-slate-800 text-[10px] font-display font-bold text-white flex flex-col items-center justify-center gap-1 shadow-lg transition-colors cursor-pointer"
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                    <span className="leading-tight text-center">{p.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Narrow Phone Compact Grid */}
          <div className="grid grid-cols-2 gap-2 sm:hidden">
            {QUICK_CHAT_PHRASES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSendQuickChat(p.text);
                  onClose();
                }}
                className="px-2.5 py-2.5 rounded-xl bg-slate-950 border border-white/12 hover:border-cyan-400 text-xs font-display font-bold text-white flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="leading-tight text-center">{p.text}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Emotes */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Smile className="w-3.5 h-3.5 text-amber-400" />
            <span>Character Emotes</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(['wave', 'dance', 'salute', 'backflip'] as EmoteId[]).map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  onTriggerEmote(em);
                  onClose();
                }}
                className="py-2 rounded-lg bg-slate-900 border border-white/12 hover:border-amber-400 text-xs font-display font-bold text-white capitalize cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {/* Live Team Text Chat */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-slate-400">Live Room Chat</span>
            <span className="text-slate-500">Profanity filtered</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-1.5 min-h-[96px]">
            {visibleMessages.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-5">
                No squad messages yet. Tap a callout above to coordinate!
              </p>
            ) : (
              visibleMessages.slice(-12).map((m) => (
                <div key={m.id} className="text-xs leading-snug">
                  <span
                    className="font-bold mr-1.5"
                    style={{ color: TEAMS_META[m.team]?.hex ?? '#94a3b8' }}
                  >
                    {m.sender}:
                  </span>
                  <span className={m.isQuick ? 'text-cyan-200 font-semibold' : 'text-slate-200'}>
                    {m.text}
                  </span>
                </div>
              ))
            )}
          </div>

          {juniorSafeMode ? (
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-400/35 text-[11px] text-cyan-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Junior Safe Mode: free-text chat is disabled. Use the safe preset callouts above.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a team message (filtered)..."
                maxLength={140}
                className="flex-1 h-10 px-3 rounded-lg bg-slate-950 border border-white/12 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
