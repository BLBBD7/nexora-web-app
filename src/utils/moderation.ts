/**
 * Client-side moderation utilities for usernames, team chat, and Junior Safe Mode.
 */

const BLOCKED_TERMS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'dick',
  'pussy',
  'cunt',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'slut',
  'whore',
  'damn',
  'crap',
  'piss',
  'cock',
  'rape',
  'nazi',
  'kys',
  'kill yourself',
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const TERM_REGEX = new RegExp(
  `\\b(${BLOCKED_TERMS.map((t) => escapeRegExp(t)).join('|')})\\b`,
  'gi',
);

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  TERM_REGEX.lastIndex = 0;
  return TERM_REGEX.test(text);
}

export function filterProfanity(text: string): string {
  if (!text) return '';
  TERM_REGEX.lastIndex = 0;
  return text.replace(TERM_REGEX, (match) => '*'.repeat(Math.max(3, match.length)));
}

export function sanitizeGamertag(input: string): string {
  const stripped = input.trim().replace(/[^a-zA-Z0-9_\- ]/g, '').slice(0, 18);
  if (!stripped) return 'RUNNER';
  if (containsProfanity(stripped)) {
    return stripped.replace(TERM_REGEX, 'SAFE').slice(0, 18) || 'RUNNER';
  }
  return stripped;
}

export function sanitizeChatInput(input: string): string {
  return filterProfanity(input.trim().replace(/\s+/g, ' ').slice(0, 140));
}

export const QUICK_CHAT_PHRASES: Array<{ id: string; text: string; short: string; color: string }> = [
  { id: 'backup', text: 'Need Backup!', short: 'BACKUP', color: '#ef4444' },
  { id: 'get_in', text: 'Get In!', short: 'GET IN', color: '#06b6d4' },
  { id: 'loot_here', text: 'Loot Here!', short: 'LOOT', color: '#f59e0b' },
  { id: 'alliance', text: 'Form Alliance!', short: 'ALLY', color: '#10b981' },
  { id: 'gg', text: 'GG!', short: 'GG!', color: '#a855f7' },
  { id: 'omw', text: 'On My Way!', short: 'OMW', color: '#38bdf8' },
  { id: 'watch_out', text: 'Watch Out!', short: 'ALERT', color: '#fb7185' },
  { id: 'push', text: 'Push Together!', short: 'PUSH', color: '#34d399' },
];
