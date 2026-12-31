import {
  BATTLE_PASS_VIP_COST_BUX,
  createInitialDailyChallenges,
  DEFAULT_AVATAR,
  DEFAULT_BATTLE_PASS,
  DEFAULT_VEHICLE_TUNING,
  DEFAULT_WEAPON_LOADOUT,
  GARAGE_UPGRADES,
  SEASON_1_BATTLE_PASS_TIERS,
  SHOP_ITEMS,
  UNDERGLOW_SWATCHES,
} from '../data/catalog';
import {
  firebaseDeleteUserAccountAndData,
  firebaseReadUserProfile,
  firebaseWriteUserProfile,
  getFirebaseRuntime,
} from './firebaseClient';
import { sanitizeGamertag } from '../utils/moderation';
import { DEFAULT_BUSINESS_STATE } from '../data/platformCatalog';
import type {
  AuthProviderType,
  AvatarSettings,
  BusinessState,
  EmoteId,
  TeamId,
  UserProfile,
  VehicleTuning,
  WeaponLoadout,
} from '../types/game';

/**
 * Storage keys structured for Firebase Auth / Realtime Database (/users/{uid}).
 * Automatically syncs to Firebase when `firebaseConfig.apiKey` is populated,
 * while gracefully keeping a local cache fallback at all times.
 */
const STORAGE_PROFILES_KEY = 'block_city_royale_profiles_v2';
const STORAGE_SESSION_KEY = 'block_city_royale_active_uid_v2';

interface ProfileStore {
  profiles: Record<string, UserProfile>;
  credentials: Record<string, { passwordHash: string; uid: string }>;
}

function readStore(): ProfileStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) return { profiles: {}, credentials: {} };
    const parsed = JSON.parse(raw) as ProfileStore;
    return {
      profiles: parsed.profiles ?? {},
      credentials: parsed.credentials ?? {},
    };
  } catch {
    return { profiles: {}, credentials: {} };
  }
}

function writeStore(store: ProfileStore): void {
  try {
    window.localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function buildNewProfile(
  uid: string,
  username: string,
  provider: AuthProviderType,
  email?: string,
): UserProfile {
  const now = new Date().toISOString();
  return {
    uid,
    username: sanitizeGamertag(username).toUpperCase().slice(0, 18) || 'RUNNER',
    email,
    provider,
    ageBracket: '13plus',
    juniorSafeMode: false,
    mutedPlayerIds: [],
    avatar: { ...DEFAULT_AVATAR },
    weaponLoadout: {
      rifle: { ...DEFAULT_WEAPON_LOADOUT.rifle },
      shotgun: { ...DEFAULT_WEAPON_LOADOUT.shotgun },
      sniper: { ...DEFAULT_WEAPON_LOADOUT.sniper },
    },
    vehicleTuning: {
      ...DEFAULT_VEHICLE_TUNING,
      unlockedUnderglows: [...DEFAULT_VEHICLE_TUNING.unlockedUnderglows],
    },
    battlePass: {
      ...DEFAULT_BATTLE_PASS,
      claimedFreeTiers: [],
      claimedVipTiers: [],
    },
    preferredTeam: 'alpha',
    cash: 2800,
    cityBux: 750,
    xp: 0,
    level: 1,
    materials: 160,
    unlockedItems: ['outfit_runner', 'emote_wave', 'wrap_cyan', 'wskin_graphite', 'build_cyan'],
    unlockedWeaponMods: ['barrel_standard', 'scope_iron', 'scope_reflex', 'mag_standard'],
    equippedOutfit: 'outfit_runner',
    equippedEmote: 'wave',
    equippedWrap: 'wrap_cyan',
    equippedWeaponSkin: 'wskin_graphite',
    equippedBuildColor: 'build_cyan',
    missionsCompleted: 0,
    cratesBroken: 0,
    stuntsLanded: 0,
    dronesEliminated: 0,
    bountiesClaimed: 0,
    bestObbyTime: null,
    builderReputation: 0,
    contractsCompleted: 0,
    businessState: {
      ...DEFAULT_BUSINESS_STATE,
      scoutedDistricts: [],
      acquiredRivals: [],
      mergedPartners: [],
      answeredQuizzes: [],
      ownedSkyscrapers: [],
      mentorTipsSeen: [],
      vaultLastTickAt: Date.now(),
    },
    dailyChallenges: createInitialDailyChallenges(),
    createdAt: now,
    lastLoginAt: now,
  };
}

function sanitizeProfile(p: Partial<UserProfile> & { uid: string; username: string }): UserProfile {
  const rawProvider = String(p.provider || 'guest');
  const normalizedProvider: AuthProviderType =
    rawProvider === 'x_apple'
      ? 'x'
      : rawProvider === 'google' ||
          rawProvider === 'x' ||
          rawProvider === 'twitch' ||
          rawProvider === 'discord' ||
          rawProvider === 'email' ||
          rawProvider === 'guest'
        ? rawProvider
        : 'guest';
  return {
    ...buildNewProfile(p.uid, p.username, normalizedProvider, p.email),
    ...p,
    username: sanitizeGamertag(p.username).toUpperCase(),
    provider: normalizedProvider,
    ageBracket: p.ageBracket === 'under13' ? 'under13' : '13plus',
    juniorSafeMode: Boolean(p.juniorSafeMode || p.ageBracket === 'under13'),
    mutedPlayerIds: Array.isArray(p.mutedPlayerIds) ? p.mutedPlayerIds : [],
    avatar: { ...DEFAULT_AVATAR, ...(p.avatar ?? {}) },
    weaponLoadout: {
      rifle: { ...DEFAULT_WEAPON_LOADOUT.rifle, ...(p.weaponLoadout?.rifle ?? {}) },
      shotgun: { ...DEFAULT_WEAPON_LOADOUT.shotgun, ...(p.weaponLoadout?.shotgun ?? {}) },
      sniper: { ...DEFAULT_WEAPON_LOADOUT.sniper, ...(p.weaponLoadout?.sniper ?? {}) },
    },
    vehicleTuning: {
      ...DEFAULT_VEHICLE_TUNING,
      ...(p.vehicleTuning ?? {}),
      unlockedUnderglows: Array.from(
        new Set([...DEFAULT_VEHICLE_TUNING.unlockedUnderglows, ...(p.vehicleTuning?.unlockedUnderglows ?? [])]),
      ),
    },
    battlePass: {
      ...DEFAULT_BATTLE_PASS,
      ...(p.battlePass ?? {}),
      claimedFreeTiers: Array.isArray(p.battlePass?.claimedFreeTiers) ? p.battlePass.claimedFreeTiers : [],
      claimedVipTiers: Array.isArray(p.battlePass?.claimedVipTiers) ? p.battlePass.claimedVipTiers : [],
    },
    preferredTeam: (p.preferredTeam || 'alpha') as TeamId,
    dailyChallenges: p.dailyChallenges?.length ? p.dailyChallenges : createInitialDailyChallenges(),
    unlockedItems: Array.from(
      new Set([
        ...(p.unlockedItems ?? []),
        'outfit_runner',
        'emote_wave',
        'wrap_cyan',
        'wskin_graphite',
        'build_cyan',
      ]),
    ),
    unlockedWeaponMods: Array.from(
      new Set([...(p.unlockedWeaponMods ?? []), 'barrel_standard', 'scope_iron', 'scope_reflex', 'mag_standard']),
    ),
    equippedEmote: (p.equippedEmote || 'wave') as EmoteId,
    equippedWrap: p.equippedWrap || 'wrap_cyan',
    equippedWeaponSkin: p.equippedWeaponSkin || 'wskin_graphite',
    equippedBuildColor: p.equippedBuildColor || 'build_cyan',
    equippedOutfit: p.equippedOutfit || 'outfit_runner',
    builderReputation: typeof p.builderReputation === 'number' ? p.builderReputation : 0,
    contractsCompleted: typeof p.contractsCompleted === 'number' ? p.contractsCompleted : 0,
    businessState: {
      ...DEFAULT_BUSINESS_STATE,
      ...(p.businessState ?? {}),
      scoutedDistricts: Array.isArray(p.businessState?.scoutedDistricts) ? p.businessState.scoutedDistricts : [],
      acquiredRivals: Array.isArray(p.businessState?.acquiredRivals) ? p.businessState.acquiredRivals : [],
      mergedPartners: Array.isArray(p.businessState?.mergedPartners) ? p.businessState.mergedPartners : [],
      answeredQuizzes: Array.isArray(p.businessState?.answeredQuizzes) ? p.businessState.answeredQuizzes : [],
      ownedSkyscrapers: Array.isArray(p.businessState?.ownedSkyscrapers) ? p.businessState.ownedSkyscrapers : [],
      mentorTipsSeen: Array.isArray(p.businessState?.mentorTipsSeen) ? p.businessState.mentorTipsSeen : [],
      growthPoolCash: typeof p.businessState?.growthPoolCash === 'number' ? p.businessState.growthPoolCash : 600,
      lifestylePoolCash: typeof p.businessState?.lifestylePoolCash === 'number' ? p.businessState.lifestylePoolCash : 0,
      bloodlineVaultCash: typeof p.businessState?.bloodlineVaultCash === 'number' ? p.businessState.bloodlineVaultCash : 500,
      smartSplitEnabled: typeof p.businessState?.smartSplitEnabled === 'boolean' ? p.businessState.smartSplitEnabled : true,
      vaultLastTickAt: typeof p.businessState?.vaultLastTickAt === 'number' ? p.businessState.vaultLastTickAt : Date.now(),
    },
  };
}

export function getActiveProfile(): UserProfile | null {
  try {
    const uid = window.localStorage.getItem(STORAGE_SESSION_KEY);
    if (!uid) return null;
    const store = readStore();
    const profile = store.profiles[uid];
    return profile ? sanitizeProfile(profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: UserProfile): UserProfile {
  const store = readStore();
  const updated: UserProfile = { ...profile, lastLoginAt: new Date().toISOString() };
  store.profiles[updated.uid] = updated;
  writeStore(store);
  try {
    window.localStorage.setItem(STORAGE_SESSION_KEY, updated.uid);
  } catch {
    // ignore
  }
  // Fire-and-forget sync to Firebase Realtime Database (/users/{uid}) when configured
  // Zero personal data written for Junior Safe Mode anonymous sessions (no email/handle stored)
  if (!updated.juniorSafeMode) {
    void firebaseWriteUserProfile(updated.uid, updated);
  }
  return updated;
}

export function signOutProfile(): void {
  try {
    window.localStorage.removeItem(STORAGE_SESSION_KEY);
  } catch {
    // ignore
  }
  void getFirebaseRuntime().then((rt) => {
    if (rt) rt.authMod.signOut?.(rt.auth).catch(() => {});
  });
}

export async function createJuniorGuestProfileAsync(): Promise<SocialSignInResult> {
  let uid = `junior_${Date.now().toString(36)}`;
  const rt = await getFirebaseRuntime();
  if (rt) {
    try {
      const res = await rt.authMod.signInAnonymously(rt.auth);
      if (res?.user?.uid) uid = res.user.uid;
    } catch {
      // fall back to local anonymous session id
    }
  }
  const tag = `JR_RUNNER_${Math.floor(100 + Math.random() * 900)}`;
  const profile: UserProfile = {
    ...buildNewProfile(uid, tag, 'guest'),
    email: undefined,
    avatarUrl: undefined,
    ageBracket: 'under13',
    juniorSafeMode: true,
    isLive: false,
    streamUrl: undefined,
  };
  return { ok: true, profile: saveProfile(profile) };
}

export async function deleteAccountAndDataAsync(
  profile: UserProfile,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const remoteRes = await firebaseDeleteUserAccountAndData(profile.uid);
  // Always wipe local profile, credentials, and session immediately
  const store = readStore();
  delete store.profiles[profile.uid];
  if (profile.email) {
    delete store.credentials[profile.email.trim().toLowerCase()];
  }
  Object.keys(store.credentials).forEach((k) => {
    if (store.credentials[k].uid === profile.uid) delete store.credentials[k];
  });
  writeStore(store);
  try {
    window.localStorage.removeItem(STORAGE_SESSION_KEY);
  } catch {
    // ignore
  }
  if (!remoteRes.ok) {
    return remoteRes;
  }
  return { ok: true };
}

export function isInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
}

export type SocialSignInResult =
  | { ok: true; profile: UserProfile }
  | { ok: false; reason: 'popup_blocked_iframe' | 'cancelled' | 'error'; error: string };

function formatFirebaseAuthError(err: unknown, mode: 'signup' | 'login' | 'social'): string {
  const e = err as { code?: string; message?: string } | null;
  const code = String(e?.code || '');
  if (code.includes('email-already-in-use')) {
    return 'An account with this email already exists. Switch to Log In to sign in.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password')) {
    return 'Incorrect email or password. Please double-check and try again.';
  }
  if (code.includes('user-not-found')) {
    return 'No account found for that email. Switch to Sign Up to create one.';
  }
  if (code.includes('weak-password')) {
    return 'Password is too weak. Use at least 6 characters.';
  }
  if (code.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code.includes('operation-not-allowed')) {
    return mode === 'social'
      ? 'This sign-in provider is not enabled yet in Firebase Console.'
      : 'Email/Password sign-in is disabled in Firebase Console. Enable it under Authentication > Sign-in method.';
  }
  if (code.includes('network-request-failed')) {
    return 'Network error. Check your internet connection and try again.';
  }
  if (code.includes('user-disabled')) {
    return 'This account has been disabled.';
  }
  const msg = String(e?.message || '').replace(/^Firebase:\s*/i, '').trim();
  if (msg) return msg;
  return mode === 'signup'
    ? 'Could not create your account. Please try again.'
    : mode === 'login'
      ? 'Could not sign in. Please check your email and password.'
      : 'Sign-in failed. Please try again.';
}

export async function signInWithProviderAsync(
  provider: 'google' | 'guest',
): Promise<SocialSignInResult> {
  // Real Firebase v10 Auth for Google and Guest when firebaseConfig is populated
  const rt = await getFirebaseRuntime();
  if (rt) {
    try {
      if (provider === 'google') {
        const googleProvider = new rt.authMod.GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: 'select_account' });
        let result: any;
        try {
          result = await rt.authMod.signInWithPopup(rt.auth, googleProvider);
        } catch (popupErr: any) {
          const code = String(popupErr?.code || '');
          const inFrame = isInIframe();
          const blockedInEnv =
            code.includes('operation-not-supported-in-this-environment') ||
            code.includes('popup-blocked') ||
            code.includes('cancelled-popup-request') ||
            code.includes('web-storage-unsupported') ||
            code.includes('unauthorized-domain');

          if (inFrame || blockedInEnv) {
            return {
              ok: false,
              reason: 'popup_blocked_iframe',
              error:
                'Google Sign-In popup is restricted inside this embedded preview window. Launch the full-screen window to sign in with Google, or use Email/Password or Guest below.',
            };
          }
          if (isMobileBrowser()) {
            await rt.authMod.signInWithRedirect(rt.auth, googleProvider);
            return { ok: false, reason: 'error', error: 'Redirecting to Google Sign-In...' };
          }
          return {
            ok: false,
            reason: 'error',
            error: formatFirebaseAuthError(popupErr, 'social'),
          };
        }

        const fbUser = result?.user;
        if (fbUser) {
          const remote = await firebaseReadUserProfile<UserProfile>(fbUser.uid);
          if (remote) {
            return {
              ok: true,
              profile: saveProfile(
                sanitizeProfile({ ...remote, socialBadge: remote.socialBadge || 'google' }),
              ),
            };
          }
          return {
            ok: true,
            profile: saveProfile({
              ...buildNewProfile(
                fbUser.uid,
                (fbUser.displayName || 'ROYALE_USER').toUpperCase(),
                'google',
                fbUser.email || undefined,
              ),
              socialBadge: 'google',
              avatarUrl: fbUser.photoURL || undefined,
            }),
          };
        }
      } else if (provider === 'guest') {
        const result = await rt.authMod.signInAnonymously(rt.auth);
        const fbUser = result?.user;
        if (fbUser) {
          const remote = await firebaseReadUserProfile<UserProfile>(fbUser.uid);
          if (remote) return { ok: true, profile: saveProfile(sanitizeProfile(remote)) };
          return {
            ok: true,
            profile: saveProfile(
              buildNewProfile(fbUser.uid, `GUEST_${fbUser.uid.slice(-4).toUpperCase()}`, 'guest'),
            ),
          };
        }
      }
    } catch (err: any) {
      if (provider === 'google') {
        return {
          ok: false,
          reason: isInIframe() ? 'popup_blocked_iframe' : 'error',
          error: formatFirebaseAuthError(err, 'social'),
        };
      }
      console.warn('[Firebase Auth] Guest anonymous auth failed, using local guest session:', err);
    }
  }

  // Local Guest fallback only (never fakes Google login)
  if (provider === 'guest') {
    const providerUid = `guest_${Date.now().toString(36)}`;
    return {
      ok: true,
      profile: saveProfile(
        buildNewProfile(providerUid, `GUEST_${Math.floor(1000 + Math.random() * 9000)}`, 'guest'),
      ),
    };
  }
  return {
    ok: false,
    reason: 'error',
    error: 'Firebase Auth is unavailable right now. Please try again or play as Guest.',
  };
}

export async function signUpWithEmailAsync(
  username: string,
  email: string,
  password: string,
): Promise<{ ok: true; profile: UserProfile } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const cleanUser = sanitizeGamertag(username).toUpperCase();
  if (cleanUser.length < 2) {
    return { ok: false, error: 'Gamertag must be at least 2 characters.' };
  }

  const rt = await getFirebaseRuntime();
  if (rt) {
    try {
      const cred = await rt.authMod.createUserWithEmailAndPassword(rt.auth, cleanEmail, password);
      const fbUser = cred.user;
      if (typeof rt.authMod.updateProfile === 'function') {
        await rt.authMod.updateProfile(fbUser, { displayName: cleanUser }).catch(() => {});
      }
      const profile = buildNewProfile(fbUser.uid, cleanUser, 'email', cleanEmail);
      return { ok: true, profile: saveProfile(profile) };
    } catch (err: unknown) {
      return { ok: false, error: formatFirebaseAuthError(err, 'signup') };
    }
  }

  const store = readStore();
  if (store.credentials[cleanEmail]) {
    return { ok: false, error: 'An account with this email already exists. Switch to Log In to sign in.' };
  }
  const uid = `email_${simpleHash(cleanEmail)}_${Date.now().toString(36)}`;
  const profile = buildNewProfile(uid, cleanUser, 'email', cleanEmail);
  store.credentials[cleanEmail] = { passwordHash: simpleHash(password), uid };
  store.profiles[uid] = profile;
  writeStore(store);
  try {
    window.localStorage.setItem(STORAGE_SESSION_KEY, uid);
  } catch {
    // ignore
  }
  return { ok: true, profile };
}

export async function signInWithEmailAsync(
  email: string,
  password: string,
): Promise<{ ok: true; profile: UserProfile } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const rt = await getFirebaseRuntime();
  if (rt) {
    try {
      const cred = await rt.authMod.signInWithEmailAndPassword(rt.auth, cleanEmail, password);
      const fbUser = cred.user;
      const remote = await firebaseReadUserProfile<UserProfile>(fbUser.uid);
      const fallbackTag = (fbUser.displayName || cleanEmail.split('@')[0] || 'RUNNER').toUpperCase();
      const profile = remote
        ? sanitizeProfile(remote)
        : buildNewProfile(fbUser.uid, fallbackTag, 'email', cleanEmail);
      return { ok: true, profile: saveProfile(profile) };
    } catch (err: unknown) {
      return { ok: false, error: formatFirebaseAuthError(err, 'login') };
    }
  }

  const store = readStore();
  const cred = store.credentials[cleanEmail];
  if (!cred || cred.passwordHash !== simpleHash(password)) {
    return { ok: false, error: 'Incorrect email or password. Please double-check and try again.' };
  }
  const profile = store.profiles[cred.uid];
  if (!profile) {
    return { ok: false, error: 'Profile record not found.' };
  }
  return { ok: true, profile: saveProfile(sanitizeProfile(profile)) };
}

export function updateAvatar(profile: UserProfile, avatar: AvatarSettings): UserProfile {
  return saveProfile({ ...profile, avatar: { ...avatar } });
}

export function updateWeaponLoadout(profile: UserProfile, loadout: WeaponLoadout): UserProfile {
  return saveProfile({ ...profile, weaponLoadout: loadout });
}

export function updateCreatorSettings(
  profile: UserProfile,
  patch: Partial<Pick<UserProfile, 'isLive' | 'streamPlatform' | 'streamUrl' | 'streamSnipeProtect' | 'creatorCode'>>,
): UserProfile {
  return saveProfile({ ...profile, ...patch });
}

export function unlockWeaponMod(
  profile: UserProfile,
  modKey: string,
  currency: 'cash' | 'bux',
  price: number,
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  if (profile.unlockedWeaponMods.includes(modKey)) {
    return { ok: true, profile };
  }
  if (currency === 'cash' && profile.cash < price) return { ok: false, error: 'Not enough Cash.' };
  if (currency === 'bux' && profile.cityBux < price) return { ok: false, error: 'Not enough Oras.' };
  return {
    ok: true,
    profile: saveProfile({
      ...profile,
      cash: currency === 'cash' ? profile.cash - price : profile.cash,
      cityBux: currency === 'bux' ? profile.cityBux - price : profile.cityBux,
      unlockedWeaponMods: [...profile.unlockedWeaponMods, modKey],
    }),
  };
}

export function grantRewards(
  profile: UserProfile,
  deltaCash: number,
  deltaBux: number,
  deltaXp: number,
  deltaMaterials = 0,
): UserProfile {
  const nextXp = Math.max(0, profile.xp + deltaXp);
  const nextLevel = 1 + Math.floor(nextXp / 1000);
  const nextBpXp = Math.max(0, (profile.battlePass?.xp ?? 0) + Math.round(deltaXp));
  return saveProfile({
    ...profile,
    cash: Math.max(0, profile.cash + Math.round(deltaCash)),
    cityBux: Math.max(0, profile.cityBux + Math.round(deltaBux)),
    xp: nextXp,
    level: nextLevel,
    materials: Math.max(0, profile.materials + Math.round(deltaMaterials)),
    battlePass: {
      ...DEFAULT_BATTLE_PASS,
      ...(profile.battlePass ?? {}),
      xp: nextBpXp,
    },
  });
}

export function toggleMutePlayer(profile: UserProfile, targetId: string): UserProfile {
  const current = profile.mutedPlayerIds ?? [];
  const next = current.includes(targetId)
    ? current.filter((id) => id !== targetId)
    : [...current, targetId];
  return saveProfile({ ...profile, mutedPlayerIds: next });
}

export function upgradeVehicleStat(
  profile: UserProfile,
  stat: 'speedLevel' | 'driftLevel' | 'nitroLevel',
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const meta = GARAGE_UPGRADES.find((u) => u.key === stat);
  if (!meta) return { ok: false, error: 'Unknown upgrade.' };
  const tuning: VehicleTuning = { ...DEFAULT_VEHICLE_TUNING, ...(profile.vehicleTuning ?? {}) };
  const level = tuning[stat];
  if (level >= 5) return { ok: false, error: `${meta.label} is already maxed!` };
  const cost = meta.costs[level - 1];
  if (cost.currency === 'cash' && profile.cash < cost.price) {
    return { ok: false, error: `Need $${cost.price.toLocaleString()} Cash.` };
  }
  if (cost.currency === 'bux' && profile.cityBux < cost.price) {
    return { ok: false, error: `Need ${cost.price.toLocaleString()} ${cost.price === 1 ? 'Ora' : 'Oras'}.` };
  }
  return {
    ok: true,
    profile: saveProfile({
      ...profile,
      cash: cost.currency === 'cash' ? profile.cash - cost.price : profile.cash,
      cityBux: cost.currency === 'bux' ? profile.cityBux - cost.price : profile.cityBux,
      vehicleTuning: {
        ...tuning,
        [stat]: level + 1,
      },
    }),
  };
}

export function selectOrUnlockUnderglow(
  profile: UserProfile,
  hex: string,
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const swatch = UNDERGLOW_SWATCHES.find((s) => s.hex === hex);
  if (!swatch) return { ok: false, error: 'Invalid underglow color.' };
  const tuning: VehicleTuning = {
    ...DEFAULT_VEHICLE_TUNING,
    ...(profile.vehicleTuning ?? {}),
    unlockedUnderglows: [...(profile.vehicleTuning?.unlockedUnderglows ?? DEFAULT_VEHICLE_TUNING.unlockedUnderglows)],
  };
  const owned = swatch.price === 0 || tuning.unlockedUnderglows.includes(hex);
  if (owned) {
    return {
      ok: true,
      profile: saveProfile({
        ...profile,
        vehicleTuning: { ...tuning, underglowHex: hex },
      }),
    };
  }
  if (swatch.currency === 'cash' && profile.cash < swatch.price) {
    return { ok: false, error: `Need $${swatch.price.toLocaleString()} Cash.` };
  }
  if (swatch.currency === 'bux' && profile.cityBux < swatch.price) {
    return { ok: false, error: `Need ${swatch.price.toLocaleString()} ${swatch.price === 1 ? 'Ora' : 'Oras'}.` };
  }
  return {
    ok: true,
    profile: saveProfile({
      ...profile,
      cash: swatch.currency === 'cash' ? profile.cash - swatch.price : profile.cash,
      cityBux: swatch.currency === 'bux' ? profile.cityBux - swatch.price : profile.cityBux,
      vehicleTuning: {
        ...tuning,
        underglowHex: hex,
        unlockedUnderglows: [...tuning.unlockedUnderglows, hex],
      },
    }),
  };
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function claimDailyLoginReward(
  profile: UserProfile,
): { ok: true; profile: UserProfile; streak: number; xpGain: number; cashGain: number } | { ok: false; error: string } {
  const bp = { ...DEFAULT_BATTLE_PASS, ...(profile.battlePass ?? {}) };
  const today = getTodayIsoDate();
  if (bp.lastLoginClaimDate === today) {
    return { ok: false, error: 'Daily login reward already claimed today!' };
  }
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = bp.lastLoginClaimDate === yesterday ? Math.min(7, (bp.loginStreak || 0) + 1) : 1;
  const xpGain = 250 + nextStreak * 50;
  const cashGain = 250 + nextStreak * 75;
  const updated = grantRewards(
    {
      ...profile,
      battlePass: {
        ...bp,
        loginStreak: nextStreak,
        lastLoginClaimDate: today,
      },
    },
    cashGain,
    0,
    xpGain,
    0,
  );
  return { ok: true, profile: updated, streak: nextStreak, xpGain, cashGain };
}

export function unlockBattlePassVip(
  profile: UserProfile,
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const bp = { ...DEFAULT_BATTLE_PASS, ...(profile.battlePass ?? {}) };
  if (bp.vipUnlocked) return { ok: true, profile };
  if (profile.cityBux < BATTLE_PASS_VIP_COST_BUX) {
    return { ok: false, error: `Need ${BATTLE_PASS_VIP_COST_BUX} Oras to unlock the VIP Track.` };
  }
  return {
    ok: true,
    profile: saveProfile({
      ...profile,
      cityBux: profile.cityBux - BATTLE_PASS_VIP_COST_BUX,
      battlePass: { ...bp, vipUnlocked: true },
    }),
  };
}

export function claimBattlePassTier(
  profile: UserProfile,
  tier: number,
  track: 'free' | 'vip',
): { ok: true; profile: UserProfile; rewardLabel: string } | { ok: false; error: string } {
  const def = SEASON_1_BATTLE_PASS_TIERS.find((t) => t.tier === tier);
  if (!def) return { ok: false, error: 'Tier not found.' };
  const bp = {
    ...DEFAULT_BATTLE_PASS,
    ...(profile.battlePass ?? {}),
    claimedFreeTiers: [...(profile.battlePass?.claimedFreeTiers ?? [])],
    claimedVipTiers: [...(profile.battlePass?.claimedVipTiers ?? [])],
  };
  if (bp.xp < def.xpRequired) return { ok: false, error: `Requires ${def.xpRequired.toLocaleString()} Battle Pass XP.` };
  if (track === 'vip' && !bp.vipUnlocked) return { ok: false, error: 'Unlock the Oras VIP Track first.' };
  const list = track === 'free' ? bp.claimedFreeTiers : bp.claimedVipTiers;
  if (list.includes(tier)) return { ok: false, error: 'Already claimed.' };

  const reward = track === 'free' ? def.free : def.vip;
  let next: UserProfile = {
    ...profile,
    battlePass: {
      ...bp,
      claimedFreeTiers: track === 'free' ? [...bp.claimedFreeTiers, tier] : bp.claimedFreeTiers,
      claimedVipTiers: track === 'vip' ? [...bp.claimedVipTiers, tier] : bp.claimedVipTiers,
    },
  };

  if (reward.kind === 'cash') {
    next = { ...next, cash: next.cash + (reward.amount ?? 0) };
  } else if (reward.kind === 'bux') {
    next = { ...next, cityBux: next.cityBux + (reward.amount ?? 0) };
  } else if (reward.kind === 'materials') {
    next = { ...next, materials: next.materials + (reward.amount ?? 0) };
  } else if (reward.kind === 'item' && reward.itemId) {
    if (!next.unlockedItems.includes(reward.itemId)) {
      next = { ...next, unlockedItems: [...next.unlockedItems, reward.itemId] };
    }
    next = equipShopItem(next, reward.itemId);
    return { ok: true, profile: next, rewardLabel: reward.label };
  }
  return { ok: true, profile: saveProfile(next), rewardLabel: reward.label };
}

export function purchaseShopItem(
  profile: UserProfile,
  itemId: string,
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };
  if (profile.unlockedItems.includes(item.id)) {
    return { ok: true, profile: equipShopItem(profile, item.id) };
  }
  if (item.currency === 'cash' && profile.cash < item.price) {
    return { ok: false, error: 'Not enough Cash.' };
  }
  if (item.currency === 'bux' && profile.cityBux < item.price) {
    return { ok: false, error: 'Not enough Oras.' };
  }
  const updated: UserProfile = {
    ...profile,
    cash: item.currency === 'cash' ? profile.cash - item.price : profile.cash,
    cityBux: item.currency === 'bux' ? profile.cityBux - item.price : profile.cityBux,
    unlockedItems: [...profile.unlockedItems, item.id],
  };
  return { ok: true, profile: equipShopItem(updated, item.id) };
}

export function equipShopItem(profile: UserProfile, itemId: string): UserProfile {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || !profile.unlockedItems.includes(item.id)) return profile;
  const next: UserProfile = { ...profile };
  if (item.category === 'outfits') {
    next.equippedOutfit = item.id;
    if (item.outfitPreset) {
      next.avatar = { ...next.avatar, ...item.outfitPreset };
    }
  } else if (item.category === 'emotes' && item.emoteId) {
    next.equippedEmote = item.emoteId;
  } else if (item.category === 'wraps') {
    next.equippedWrap = item.id;
  } else if (item.category === 'weapons' && item.weaponSkinHex) {
    next.equippedWeaponSkin = item.id;
    next.weaponLoadout = {
      rifle: { ...next.weaponLoadout.rifle, skinHex: item.weaponSkinHex },
      shotgun: { ...next.weaponLoadout.shotgun, skinHex: item.weaponSkinHex },
      sniper: { ...next.weaponLoadout.sniper, skinHex: item.weaponSkinHex },
    };
  } else if (item.category === 'builds') {
    next.equippedBuildColor = item.id;
  }
  return saveProfile(next);
}

/** 5-character Room Code generator synced with Firebase Realtime Database */
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function getEquippedWrapColors(wrapId: string): { primary: string; accent: string } {
  const found = SHOP_ITEMS.find((i) => i.id === wrapId);
  return {
    primary: found?.wrapHex || '#0e7490',
    accent: found?.wrapAccent || '#22d3ee',
  };
}

export function getEquippedBuildHex(buildId: string): string {
  const found = SHOP_ITEMS.find((i) => i.id === buildId);
  return found?.buildHex || '#06b6d4';
}

export function updateBusinessState(
  profile: UserProfile,
  nextBusiness: BusinessState,
  deltaCash = 0,
  deltaBux = 0,
  deltaXp = 0,
): UserProfile {
  const rewarded =
    deltaCash !== 0 || deltaBux !== 0 || deltaXp !== 0
      ? grantRewards(profile, deltaCash, deltaBux, deltaXp, 0)
      : profile;
  return saveProfile({
    ...rewarded,
    businessState: {
      ...DEFAULT_BUSINESS_STATE,
      ...nextBusiness,
    },
  });
}

export function recordConstructionCompletion(
  profile: UserProfile,
  cashReward: number,
  buxReward: number,
  reputationGain: number,
): UserProfile {
  const rewarded = grantRewards(profile, cashReward, buxReward, Math.round(reputationGain * 2), 40);
  return saveProfile({
    ...rewarded,
    builderReputation: (rewarded.builderReputation ?? 0) + reputationGain,
    contractsCompleted: (rewarded.contractsCompleted ?? 0) + 1,
  });
}

export function applySmartSplit(
  profile: UserProfile,
  depositAmount: number,
): { ok: true; profile: UserProfile; growth: number; lifestyle: number; vault: number } | { ok: false; error: string } {
  const clean = Math.max(0, Math.round(depositAmount));
  if (clean < 100) return { ok: false, error: 'Need at least $100 Cash to run the 50/30/20 Smart Split.' };
  if (profile.cash < clean) return { ok: false, error: `Need $${clean.toLocaleString()} Cash available.` };
  const growth = Math.round(clean * 0.5);
  const lifestyle = Math.round(clean * 0.3);
  const vault = clean - growth - lifestyle;
  const biz = { ...DEFAULT_BUSINESS_STATE, ...(profile.businessState ?? {}) };
  const updated = saveProfile({
    ...profile,
    // Keep 30% lifestyle Cash usable immediately in pocket, route 50% Growth + 20% Bloodline Vault
    cash: profile.cash - growth - vault,
    businessState: {
      ...biz,
      smartSplitEnabled: true,
      growthPoolCash: (biz.growthPoolCash ?? 0) + growth,
      lifestylePoolCash: (biz.lifestylePoolCash ?? 0) + lifestyle,
      bloodlineVaultCash: (biz.bloodlineVaultCash ?? 0) + vault,
    },
  });
  return { ok: true, profile: updated, growth, lifestyle, vault };
}

export function withdrawGrowthPoolToCash(
  profile: UserProfile,
  amount: number,
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const biz = { ...DEFAULT_BUSINESS_STATE, ...(profile.businessState ?? {}) };
  const available = biz.growthPoolCash ?? 0;
  const take = Math.min(available, Math.max(0, Math.round(amount)));
  if (take <= 0) return { ok: false, error: 'No Growth Pool funds to transfer.' };
  return {
    ok: true,
    profile: saveProfile({
      ...profile,
      cash: profile.cash + take,
      businessState: { ...biz, growthPoolCash: available - take },
    }),
  };
}

export function tickBloodlineVault(
  profile: UserProfile,
): { profile: UserProfile; interestEarned: number } {
  const biz = { ...DEFAULT_BUSINESS_STATE, ...(profile.businessState ?? {}) };
  const current = Math.max(0, biz.bloodlineVaultCash ?? 0);
  if (current < 10) {
    return { profile, interestEarned: 0 };
  }
  // High-energy arcade compounding tick: 2.5% per 30s tick (capped so numbers feel exciting & readable)
  const interestEarned = Math.min(2500, Math.max(5, Math.round(current * 0.025)));
  const updated = saveProfile({
    ...profile,
    businessState: {
      ...biz,
      bloodlineVaultCash: current + interestEarned,
      vaultLastTickAt: Date.now(),
    },
  });
  return { profile: updated, interestEarned };
}

export function recordQuizAnswer(
  profile: UserProfile,
  quizId: string,
  correct: boolean,
  rewardCash: number,
  rewardBux: number,
  rewardXp: number,
): UserProfile {
  const biz = { ...DEFAULT_BUSINESS_STATE, ...(profile.businessState ?? {}) };
  const seen = Array.isArray(biz.answeredQuizzes) ? biz.answeredQuizzes : [];
  const nextSeen = seen.includes(quizId) ? seen : [...seen, quizId];
  const base = correct
    ? grantRewards(profile, rewardCash, rewardBux, rewardXp, 0)
    : profile;
  return saveProfile({
    ...base,
    businessState: {
      ...biz,
      answeredQuizzes: nextSeen,
    },
  });
}

