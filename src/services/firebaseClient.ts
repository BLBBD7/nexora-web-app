import { FIREBASE_CDN_BASE, firebaseConfig, isFirebaseConfigured } from './firebaseConfig';

export interface FirebaseRuntime {
  configured: boolean;
  app: unknown;
  auth: unknown;
  db: unknown;
  authMod: Record<string, any>;
  dbMod: Record<string, any>;
}

let runtimePromise: Promise<FirebaseRuntime | null> | null = null;

/**
 * Dynamically imports Firebase v10 modular SDKs from gstatic.com CDN
 * ONLY when `firebaseConfig.apiKey` is populated. Never breaks offline/demo builds.
 */
export function getFirebaseRuntime(): Promise<FirebaseRuntime | null> {
  if (!isFirebaseConfigured) {
    return Promise.resolve(null);
  }
  if (runtimePromise) return runtimePromise;

  runtimePromise = (async () => {
    try {
      const appMod = await import(/* @vite-ignore */ `${FIREBASE_CDN_BASE}/firebase-app.js`);
      const authMod = await import(/* @vite-ignore */ `${FIREBASE_CDN_BASE}/firebase-auth.js`);
      const dbMod = await import(/* @vite-ignore */ `${FIREBASE_CDN_BASE}/firebase-database.js`);

      const app = appMod.initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      const db = dbMod.getDatabase(app);

      return { configured: true, app, auth, db, authMod, dbMod };
    } catch (err) {
      console.warn('[NEXORA] Firebase CDN unavailable, falling back to Local Demo Mode.', err);
      return null;
    }
  })();

  return runtimePromise;
}

export async function firebaseWriteUserProfile(uid: string, profile: unknown): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.set(rt.dbMod.ref(rt.db, `users/${uid}`), profile);
  } catch (err) {
    console.warn('[Firebase] Failed to sync /users profile:', err);
  }
}

export async function firebaseReadUserProfile<T>(uid: string): Promise<T | null> {
  const rt = await getFirebaseRuntime();
  if (!rt) return null;
  try {
    const snap = await rt.dbMod.get(rt.dbMod.ref(rt.db, `users/${uid}`));
    return snap.exists() ? (snap.val() as T) : null;
  } catch {
    return null;
  }
}

export interface RoomPlayerSyncPayload {
  uid: string;
  gamertag: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  shield: number;
  team: string;
  style: string;
  primaryColor: string;
  accentColor: string;
  activeWeapon: string;
  inVehicle: boolean;
  socialBadge?: string;
  isLive?: boolean;
  streamPlatform?: string;
  streamUrl?: string;
  avatarUrl?: string;
  playStyle?: 'peaceful' | 'action';
  updatedAt: number;
}

export interface RoomMissionSyncPayload {
  runId: string;
  missionId: string;
  status: 'active' | 'victory' | 'failed';
  progress: number;
  target: number;
  timer: number;
  elapsed: number;
  startedByUid: string;
  startedByName: string;
  squadCount: number;
  perMemberCash: number;
  perMemberXp: number;
  perMemberBux: number;
  updatedAt: number;
}

export async function firebasePushRoomPlayer(roomCode: string, payload: RoomPlayerSyncPayload): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.set(
      rt.dbMod.ref(rt.db, `rooms/${roomCode}/players/${payload.uid}`),
      payload,
    );
  } catch {
    // ignore transient sync error
  }
}

export async function firebaseRemoveRoomPlayer(roomCode: string, uid: string): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.remove(rt.dbMod.ref(rt.db, `rooms/${roomCode}/players/${uid}`));
  } catch {
    // ignore
  }
}

export async function firebaseSubscribeRoomPlayers(
  roomCode: string,
  onPlayers: (players: Record<string, RoomPlayerSyncPayload>) => void,
): Promise<() => void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return () => {};
  const playersRef = rt.dbMod.ref(rt.db, `rooms/${roomCode}/players`);
  const unsub = rt.dbMod.onValue(playersRef, (snap: any) => {
    onPlayers(snap.exists() ? (snap.val() as Record<string, RoomPlayerSyncPayload>) : {});
  });
  return () => {
    try {
      if (typeof unsub === 'function') unsub();
    } catch {
      // ignore
    }
  };
}

export async function firebaseWriteRoomMission(
  roomCode: string,
  payload: RoomMissionSyncPayload,
): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.set(rt.dbMod.ref(rt.db, `rooms/${roomCode}/mission`), payload);
  } catch {
    // ignore transient sync error
  }
}

export async function firebaseClearRoomMission(roomCode: string): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.remove(rt.dbMod.ref(rt.db, `rooms/${roomCode}/mission`));
  } catch {
    // ignore
  }
}

export async function firebaseSubscribeRoomMission(
  roomCode: string,
  onMission: (mission: RoomMissionSyncPayload | null) => void,
): Promise<() => void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return () => {};
  const missionRef = rt.dbMod.ref(rt.db, `rooms/${roomCode}/mission`);
  const unsub = rt.dbMod.onValue(missionRef, (snap: any) => {
    onMission(snap.exists() ? (snap.val() as RoomMissionSyncPayload) : null);
  });
  return () => {
    try {
      if (typeof unsub === 'function') unsub();
    } catch {
      // ignore
    }
  };
}

export async function firebaseDeleteUserAccountAndData(
  uid: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rt = await getFirebaseRuntime();
  if (!rt) return { ok: true };
  try {
    // 1. Delete /users/{uid} record from Realtime Database
    await rt.dbMod.remove(rt.dbMod.ref(rt.db, `users/${uid}`));
  } catch (err) {
    console.warn('[Firebase] Failed removing /users record:', err);
  }
  try {
    // 2. Delete the Firebase Auth user if signed in
    const authObj = rt.auth as { currentUser?: unknown } | null;
    if (authObj?.currentUser && typeof rt.authMod.deleteUser === 'function') {
      await rt.authMod.deleteUser(authObj.currentUser);
    }
    return { ok: true };
  } catch (err: any) {
    const code = String(err?.code || '');
    if (code.includes('requires-recent-login')) {
      return {
        ok: false,
        error:
          'Your database profile was wiped, but deleting your login credential requires a recent sign-in. Sign out, sign back in, and tap Delete Account again to finish.',
      };
    }
    return {
      ok: false,
      error: 'Profile data was cleared, though Firebase Auth could not delete the login record right now.',
    };
  }
}

export interface RoomChatPayload {
  id: string;
  uid: string;
  sender: string;
  team: string;
  text: string;
  isQuick?: boolean;
  createdAt: number;
}

export async function firebasePushRoomChat(roomCode: string, payload: RoomChatPayload): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.set(rt.dbMod.ref(rt.db, `rooms/${roomCode}/chat/${payload.id}`), payload);
  } catch {
    // ignore transient chat write errors
  }
}

export async function firebaseSubscribeRoomChat(
  roomCode: string,
  onMessages: (messages: RoomChatPayload[]) => void,
): Promise<() => void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return () => {};
  const chatRef = rt.dbMod.ref(rt.db, `rooms/${roomCode}/chat`);
  const unsub = rt.dbMod.onValue(chatRef, (snap: any) => {
    if (!snap.exists()) {
      onMessages([]);
      return;
    }
    const raw = snap.val() as Record<string, RoomChatPayload>;
    const list = Object.values(raw || {})
      .filter((m) => m && typeof m.text === 'string')
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .slice(-40);
    onMessages(list);
  });
  return () => {
    try {
      if (typeof unsub === 'function') unsub();
    } catch {
      // ignore
    }
  };
}

export async function firebasePublishWorld(world: { id: string } & Record<string, any>): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.set(rt.dbMod.ref(rt.db, `worlds/${world.id}`), world);
  } catch (err) {
    console.warn('[Firebase] Failed publishing world:', err);
  }
}

export async function firebaseSubscribeWorlds<T>(onWorlds: (worlds: T[]) => void): Promise<() => void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return () => {};
  const worldsRef = rt.dbMod.ref(rt.db, 'worlds');
  const unsub = rt.dbMod.onValue(worldsRef, (snap: any) => {
    if (!snap.exists()) {
      onWorlds([]);
      return;
    }
    const raw = snap.val() as Record<string, T>;
    onWorlds(Object.values(raw || {}).filter(Boolean));
  });
  return () => {
    try {
      if (typeof unsub === 'function') unsub();
    } catch {
      // ignore
    }
  };
}

export async function firebasePatchWorldMetrics(
  worldId: string,
  patch: { plays?: number; revenueEarned?: number; activePlayers?: number },
): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  try {
    await rt.dbMod.update(rt.dbMod.ref(rt.db, `worlds/${worldId}`), patch);
  } catch {
    // ignore transient metric update errors
  }
}



