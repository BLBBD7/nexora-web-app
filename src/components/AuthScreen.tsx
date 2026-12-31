import { useState } from 'react';
import { ShieldCheck, Mail, Lock, User, ArrowRight, ExternalLink, AlertTriangle, Shield } from 'lucide-react';
import { isFirebaseConfigured } from '../services/firebaseConfig';
import {
  createJuniorGuestProfileAsync,
  isInIframe,
  signInWithEmailAsync,
  signInWithProviderAsync,
  signUpWithEmailAsync,
} from '../services/profileService';
import type { AgeBracket, AuthProviderType, UserProfile } from '../types/game';
import type { LegalTab } from './LegalModal';

interface AuthScreenProps {
  onAuthenticated: (profile: UserProfile) => void;
  onOpenLegal: (tab: LegalTab) => void;
}

export function AuthScreen({ onAuthenticated, onOpenLegal }: AuthScreenProps) {
  const [ageBracket, setAgeBracket] = useState<AgeBracket | null>(null);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [blockedLabel, setBlockedLabel] = useState<string | null>(null);
  const [activeProvider, setActiveProvider] = useState<AuthProviderType | null>(null);
  const embedded = isInIframe();
  const busy = activeProvider !== null;

  const handleLaunchFullscreen = () => {
    window.open(window.location.href, '_blank', 'noopener,noreferrer');
  };

  const handleJuniorStart = async () => {
    if (busy) return;
    setError(null);
    setBlockedLabel(null);
    setActiveProvider('guest');
    try {
      const res = await createJuniorGuestProfileAsync();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.profile);
    } catch {
      setError('Could not start Junior Safe Mode right now. Please try again.');
    } finally {
      setActiveProvider(null);
    }
  };

  const handleSocial = async (provider: 'google' | 'guest') => {
    if (busy) return;
    setError(null);
    setBlockedLabel(null);
    setActiveProvider(provider);
    try {
      const res = await signInWithProviderAsync(provider);
      if (!res.ok) {
        if (res.reason === 'popup_blocked_iframe') {
          setBlockedLabel(provider === 'google' ? 'Google' : 'Guest');
        }
        setError(res.error);
        return;
      }
      onAuthenticated(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setActiveProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBlockedLabel(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (authMode === 'signup' && username.trim().replace(/[^a-zA-Z0-9_\- ]/g, '').length < 2) {
      setError('Gamertag must be at least 2 characters (letters, numbers, spaces, _ or -).');
      return;
    }

    setActiveProvider('email');
    try {
      const res =
        authMode === 'signup'
          ? await signUpWithEmailAsync(username, cleanEmail, password)
          : await signInWithEmailAsync(cleanEmail, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setActiveProvider(null);
    }
  };

  return (
    <div className="z-30 auth-overlay-scroll custom-scroll bg-slate-950/55">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start lg:items-center modal-card-auto">
        {/* Left Hero Branding over Live 3D City */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-5 text-left">
          <div className="text-[11px] sm:text-xs font-semibold tracking-widest text-cyan-400">
            2027 NEXT-GEN REMAKE · 2–8 PLAYER MULTIPLAYER
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-[0.08em] leading-none bg-gradient-to-r from-cyan-300 via-white to-amber-300 bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(34,211,238,0.45)]">
              NEXORA
            </h1>
            <p className="font-display text-base sm:text-xl font-bold tracking-[0.22em] uppercase text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.5)]">
              Build. Hustle. Rule.
            </p>
          </div>
          <p className="text-xs sm:text-base text-slate-300 max-w-xl leading-relaxed">
            Build neon 3D arcade worlds, crush contract construction jobs, scale startups into a Bloodline empire, and cruise open-world streets with 2–8 player squads.
          </p>
          <div className="hidden sm:flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
            <span>Google, Email &amp; Guest Sign-In</span>
            <span aria-hidden="true">·</span>
            <span>Smart Tactical Ally AI</span>
            <span aria-hidden="true">·</span>
            <span>2–8P Co-Op Rooms</span>
          </div>
        </div>

        {/* Right Auth Gate Card */}
        <div className="lg:col-span-5 modal-surface modal-card-auto rounded-xl p-5 sm:p-6 shadow-2xl w-full">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Player Sign-In</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {isFirebaseConfigured
                  ? 'Live Firebase Auth & Realtime Database connected'
                  : 'Local Demo Mode (paste firebaseConfig to go live)'}
              </p>
            </div>
            <ShieldCheck className={`w-5 h-5 shrink-0 ${isFirebaseConfigured ? 'text-emerald-400' : 'text-cyan-400'}`} />
          </div>

          {blockedLabel && (
            <div className="mb-3.5 p-3 rounded-lg bg-amber-500/12 border border-amber-400/50 space-y-2">
              <div className="flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {blockedLabel} Sign-In popup was blocked in this embedded preview. Launch full-screen to sign in with {blockedLabel}, or use Email/Password or Guest below.
                </span>
              </div>
              <button
                type="button"
                onClick={handleLaunchFullscreen}
                className="w-full h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Launch Full-Screen Window to Sign In with {blockedLabel}</span>
              </button>
            </div>
          )}

          {/* Required Age Gate Selector */}
          <div className="mb-3.5 p-3 rounded-xl bg-slate-950 border border-white/12 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-cyan-400" />
                <span>Select Your Age Bracket</span>
              </span>
              {ageBracket && (
                <span className="text-[10px] font-semibold text-emerald-300">
                  {ageBracket === 'under13' ? 'Junior Safe Mode' : 'Standard 13+'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setAgeBracket('under13');
                  setShowEmailForm(false);
                  setError(null);
                  setBlockedLabel(null);
                }}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  ageBracket === 'under13'
                    ? 'bg-cyan-500/20 border-cyan-400 text-white'
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                Under 13
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setAgeBracket('13plus');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  ageBracket === '13plus'
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                13+
              </button>
            </div>
          </div>

          {!ageBracket ? (
            <div className="p-3.5 rounded-xl bg-slate-900/70 border border-white/10 text-center space-y-1.5">
              <p className="text-xs font-semibold text-white">Choose an age bracket above to continue</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                This keeps chat, privacy settings, and store access safe for every player.
              </p>
            </div>
          ) : ageBracket === 'under13' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/40 space-y-1.5 text-xs text-cyan-100 leading-relaxed">
                <div className="font-display font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                  <span>Junior Safe Mode Enabled</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-200 list-disc pl-4">
                  <li>Plays as an anonymous Guest session (zero personal data collected)</li>
                  <li>Chat limited to safe preset quick-chat callouts only</li>
                  <li>Oras Store stays active — Parent / Guardian Authorization required for Oras pack purchases</li>
                </ul>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleJuniorStart}
                className="w-full h-11 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{busy ? 'Starting Safe Session...' : 'Play in Junior Safe Mode (Guest)'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {error && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-500/12 border border-rose-400/40 text-xs text-rose-200">
                  {error}
                </div>
              )}
            </div>
          ) : !showEmailForm ? (
            <div className="space-y-2.5">
              {/* Google */}
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSocial('google')}
                className="w-full h-11 px-4 rounded-lg bg-white text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span className="w-5 h-5 rounded-sm bg-slate-900 text-white font-bold text-xs flex items-center justify-center">G</span>
                <span>{activeProvider === 'google' ? 'Connecting Google...' : 'Continue with Google'}</span>
              </button>

              {embedded && !blockedLabel && (
                <button
                  type="button"
                  onClick={handleLaunchFullscreen}
                  className="w-full h-8 px-3 rounded-lg bg-slate-900/90 border border-white/12 text-cyan-300 hover:text-white text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Full-Screen (Best for Google Sign-In Popup)</span>
                </button>
              )}

              <div className="flex items-center gap-3 py-0.5">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] text-slate-500">or</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  setBlockedLabel(null);
                  setAuthMode('signup');
                  setShowEmailForm(true);
                }}
                className="w-full h-11 px-4 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-cyan-500/25 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>Email / Password Sign-Up &amp; Log In</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleSocial('guest')}
                className="w-full h-10 px-4 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-medium text-sm flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>{activeProvider === 'guest' ? 'Starting Guest Session...' : 'Play as Guest'}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              {error && !blockedLabel && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-500/12 border border-rose-400/40 text-xs text-rose-200 leading-relaxed">
                  {error}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleEmailSubmit} noValidate className="space-y-3">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-white/10">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setAuthMode('signup');
                    setError(null);
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authMode === 'signup' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setAuthMode('login');
                    setError(null);
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authMode === 'login' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Log In
                </button>
              </div>

              {authMode === 'signup' && (
                <div>
                  <label htmlFor="auth-username" className="block text-xs text-slate-400 mb-1">Gamertag</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      id="auth-username"
                      type="text"
                      autoComplete="username"
                      disabled={busy}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="APEX_RUNNER"
                      maxLength={18}
                      required
                      className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-900 border border-white/12 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 disabled:opacity-60"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs text-slate-400 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    disabled={busy}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="player@blockcityroyale.gg"
                    required
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-900 border border-white/12 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs text-slate-400 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    disabled={busy}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    minLength={6}
                    required
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-900 border border-white/12 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 disabled:opacity-60"
                  />
                </div>
              </div>

              {error && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-500/12 border border-rose-400/40 text-xs text-rose-200 leading-relaxed space-y-1">
                  <p>{error}</p>
                  {authMode === 'signup' && error.toLowerCase().includes('already exists') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setError(null);
                      }}
                      className="text-cyan-300 hover:text-cyan-200 font-semibold underline cursor-pointer"
                    >
                      Switch to Log In now
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
              >
                {busy
                  ? authMode === 'signup'
                    ? 'Creating Account...'
                    : 'Signing In...'
                  : authMode === 'signup'
                    ? 'Create Profile & Enter'
                    : 'Sign In & Enter'}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setShowEmailForm(false);
                  setError(null);
                }}
                className="w-full py-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Back to all sign-in options
              </button>
            </form>
          )}

          {/* Terms of Service & Privacy Policy Footer */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-cyan-300 underline cursor-pointer"
            >
              Terms of Service
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-emerald-300 underline cursor-pointer"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
