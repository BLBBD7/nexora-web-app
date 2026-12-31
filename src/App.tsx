import { useEffect, useRef, useState } from 'react';
import { DEFAULT_AVATAR, DEFAULT_DIPLOMACY, SQUAD_BOT_PRESETS } from './data/catalog';
import { CEO_QUIZZES, SEEDED_COMMUNITY_WORLDS } from './data/platformCatalog';
import { CityEngine } from './game/cityEngine';
import {
  firebasePatchWorldMetrics,
  firebasePublishWorld,
  firebasePushRoomChat,
  firebasePushRoomPlayer,
  firebaseRemoveRoomPlayer,
  firebaseSubscribeRoomChat,
  firebaseSubscribeRoomMission,
  firebaseSubscribeRoomPlayers,
  firebaseSubscribeWorlds,
  firebaseWriteRoomMission,
} from './services/firebaseClient';
import { isFirebaseConfigured } from './services/firebaseConfig';
import {
  applySmartSplit,
  claimBattlePassTier,
  claimDailyLoginReward,
  deleteAccountAndDataAsync,
  generateRoomCode,
  getActiveProfile,
  getEquippedBuildHex,
  getEquippedWrapColors,
  grantRewards,
  purchaseShopItem,
  recordConstructionCompletion,
  recordQuizAnswer,
  saveProfile,
  selectOrUnlockUnderglow,
  signOutProfile,
  tickBloodlineVault,
  toggleMutePlayer,
  unlockBattlePassVip,
  unlockWeaponMod,
  updateAvatar,
  updateBusinessState,
  updateCreatorSettings,
  updateWeaponLoadout,
  upgradeVehicleStat,
} from './services/profileService';
import { sanitizeChatInput } from './utils/moderation';
import type {
  AppScreen,
  AvatarSettings,
  BusinessState,
  BuxPack,
  ChatMessage,
  CommunityWorld,
  ConstructionContract,
  DiplomacyStance,
  ExperienceMode,
  GraphicsQuality,
  HudSnapshot,
  MissionId,
  MissionVictoryData,
  PlayMode,
  PlayStyleMode,
  RoomState,
  ShopCategory,
  TeamId,
  TimeOfDay,
  UserProfile,
  WeaponLoadout,
} from './types/game';
import { AuthScreen } from './components/AuthScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LobbyOverlay } from './components/LobbyOverlay';
import { ItemShopModal } from './components/ItemShopModal';
import { AvatarStudioModal } from './components/AvatarStudioModal';
import { GameHUD } from './components/GameHUD';
import { SquadVictoryModal } from './components/SquadVictoryModal';
import { SettingsModal } from './components/SettingsModal';
import { WeaponWorkbenchModal } from './components/WeaponWorkbenchModal';
import { AllegiancePanel } from './components/AllegiancePanel';
import { CreatorHubModal } from './components/CreatorHubModal';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { BattlePassModal } from './components/BattlePassModal';
import { GarageModal } from './components/GarageModal';
import { QuickChatModal } from './components/QuickChatModal';
import { WorldBuilderModal } from './components/WorldBuilderModal';
import { ConstructionCareerModal } from './components/ConstructionCareerModal';
import { EntrepreneurModal } from './components/EntrepreneurModal';
import { CeoQuizModal, type CeoQuizData } from './components/CeoQuizModal';

const PENDING_ROOM_KEY = 'block_city_royale_pending_room_v1';
const LOCAL_WORLDS_KEY = 'block_city_royale_worlds_v1';

function readLocalPublishedWorlds(): CommunityWorld[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_WORLDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CommunityWorld[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeCommunityWorlds(remote: CommunityWorld[], local: CommunityWorld[]): CommunityWorld[] {
  const map = new Map<string, CommunityWorld>();
  [...SEEDED_COMMUNITY_WORLDS, ...local, ...remote].forEach((w) => {
    if (w && w.id) map.set(w.id, w);
  });
  return Array.from(map.values()).sort((a, b) => (b.plays || 0) - (a.plays || 0));
}

function readInitialWorldIdParam(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const param = new URLSearchParams(window.location.search).get('world');
    return param && param.trim().length >= 3 ? param.trim() : null;
  } catch {
    return null;
  }
}

function readInitialRoomCodeParam(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const param = new URLSearchParams(window.location.search).get('room');
    if (param && param.trim().length >= 4) {
      const cleaned = param.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (cleaned.length >= 4) {
        window.sessionStorage.setItem(PENDING_ROOM_KEY, cleaned);
        return cleaned;
      }
    }
    return window.sessionStorage.getItem(PENDING_ROOM_KEY);
  } catch {
    return null;
  }
}

const INITIAL_HUD: HudSnapshot = {
  health: 100,
  maxHealth: 100,
  shield: 50,
  maxShield: 100,
  wantedStars: 0,
  wantedCooldown: 0,
  inVehicle: false,
  passengers: 0,
  speedKmh: 0,
  gear: 0,
  boostCharge: 100,
  driftCharge: 0,
  isDrifting: false,
  buildMode: false,
  buildPiece: 'wall',
  materials: 150,
  activeWeapon: 'rifle',
  activeWeaponName: 'Pulse Assault Rifle',
  ammoInMag: 28,
  magSize: 28,
  reloading: false,
  aiming: false,
  crosshairBloom: 0,
  shieldCrackFlash: 0,
  hitMarkerFlash: 0,
  hitMarkerCrit: false,
  timeOfDay: 'night',
  portalMode: 'none',
  obbyTimer: 0,
  obbyCheckpoint: 0,
  obbyTotalCheckpoints: 3,
  arenaWave: 1,
  arenaRemaining: 0,
  arenaScore: 0,
  activeMission: null,
  missionLabel: '',
  missionProgress: 0,
  missionTarget: 0,
  missionTimer: 0,
  interactPrompt: null,
  nearVehicle: false,
  nearChest: false,
  nearPortal: false,
  graphicsQuality: 'high',
  playerTeam: 'alpha',
  diplomacy: { ...DEFAULT_DIPLOMACY },
  squad: [],
  tags: [],
  popups: [],
  radarBlips: [],
  playerHeading: 0,
  cash: 2800,
  cityBux: 750,
  xp: 0,
  level: 1,
  muted: false,
  pointerLocked: false,
  stuntBanner: null,
  respawning: false,
  activeEmote: null,
  lastChallengeToast: null,
  playStyle: 'peaceful',
  activeGadget: 'blaster',
  grappling: false,
  secretsFound: 0,
  secretsTotal: 15,
};

function makeRoomState(profile: UserProfile | null): RoomState {
  return {
    code: generateRoomCode(),
    isHost: true,
    isPublic: false,
    maxPlayers: 8,
    members: [
      {
        id: profile?.uid ?? 'player',
        gamertag: profile?.username ?? 'YOU',
        style: profile?.avatar.style ?? 'stylized',
        accentColor: profile?.avatar.accentColor ?? '#06b6d4',
        team: profile?.preferredTeam ?? 'alpha',
        isPlayer: true,
        ready: true,
      },
      ...SQUAD_BOT_PRESETS.map((b) => ({
        id: b.id,
        gamertag: b.gamertag,
        style: b.style,
        accentColor: b.accentColor,
        team: b.team,
        isPlayer: false,
        ready: true,
      })),
    ],
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const profileRef = useRef<UserProfile | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(() => getActiveProfile());
  const [screen, setScreen] = useState<AppScreen>(() => (getActiveProfile() ? 'lobby' : 'auth'));
  const [playMode, setPlayMode] = useState<PlayMode>('coop');
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>('explorer');
  const [playStyle, setPlayStyle] = useState<PlayStyleMode>('peaceful');
  const [communityWorlds, setCommunityWorlds] = useState<CommunityWorld[]>(() =>
    mergeCommunityWorlds([], readLocalPublishedWorlds()),
  );
  const [activeWorld, setActiveWorld] = useState<CommunityWorld | null>(null);
  const [worldBuilderOpen, setWorldBuilderOpen] = useState(false);
  const [constructionOpen, setConstructionOpen] = useState(false);
  const [entrepreneurOpen, setEntrepreneurOpen] = useState(false);
  const [vaultSecondsLeft, setVaultSecondsLeft] = useState(30);
  const [activeQuiz, setActiveQuiz] = useState<CeoQuizData | null>(null);
  const [playerTeam, setPlayerTeam] = useState<TeamId>(() => getActiveProfile()?.preferredTeam ?? 'alpha');
  const [diplomacy, setDiplomacy] = useState<Record<TeamId, DiplomacyStance>>(() => ({ ...DEFAULT_DIPLOMACY }));
  const [room, setRoom] = useState<RoomState>(() => makeRoomState(getActiveProfile()));
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('night');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('block_city_royale_music') !== 'off';
    } catch {
      return true;
    }
  });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopCategory>('outfits');
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [diplomacyOpen, setDiplomacyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creatorHubOpen, setCreatorHubOpen] = useState(false);
  const [battlePassOpen, setBattlePassOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [quickChatOpen, setQuickChatOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [emoteWheelOpen, setEmoteWheelOpen] = useState(false);
  const [victoryData, setVictoryData] = useState<MissionVictoryData | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [isTouchDevice] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  });

  const [touchUIEnabled, setTouchUIEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('apex_district_prefs_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { touchUI?: boolean };
        if (typeof parsed.touchUI === 'boolean') return parsed.touchUI;
      }
    } catch {
      // ignore
    }
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  });

  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    try {
      const saved = window.localStorage.getItem('apex_district_prefs_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { graphics?: GraphicsQuality };
        if (parsed.graphics === 'low' || parsed.graphics === 'high') return parsed.graphics;
      }
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
      return 'low';
    }
    return 'high';
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'apex_district_prefs_v1',
        JSON.stringify({ touchUI: touchUIEnabled, graphics: graphicsQuality }),
      );
    } catch {
      // ignore
    }
  }, [touchUIEnabled, graphicsQuality]);

  // Unlock Web Audio automatically on first touch/pointer/key gesture (iOS Safari support)
  useEffect(() => {
    const unlock = () => {
      engineRef.current?.audio.unlock();
    };
    window.addEventListener('touchstart', unlock, { passive: true, once: true });
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Capture ?room=CODE invite links and apply immediately if already signed in
  useEffect(() => {
    const invited = readInitialRoomCodeParam();
    if (!invited) return;
    if (profile) {
      setPlayMode('coop');
      setRoom((prev) => ({ ...prev, code: invited, isHost: false, isPublic: false }));
      try {
        window.sessionStorage.removeItem(PENDING_ROOM_KEY);
      } catch {
        // ignore
      }
      const nextUrl = new URL(window.location.href);
      if (nextUrl.searchParams.has('room')) {
        nextUrl.searchParams.delete('room');
        window.history.replaceState(null, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
      }
      setToast({ text: `Joined squad invite room ${invited}!`, tone: 'emerald' });
    }
  }, [profile?.uid]);

  const showToast = (text: string, tone: 'cyan' | 'amber' | 'emerald' | 'red' = 'cyan') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const initialProf = profileRef.current;
    const engine = new CityEngine(el, initialProf?.avatar ?? DEFAULT_AVATAR, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onCurrencyChange: (deltaCash, deltaBux, deltaXp, deltaMaterials = 0) => {
        const current = profileRef.current;
        if (!current) return;
        const next = grantRewards(current, deltaCash, deltaBux, deltaXp, deltaMaterials);
        profileRef.current = next;
        setProfile(next);
      },
      onStatEvent: (event, value) => {
        const current = profileRef.current;
        if (!current) return;
        const nextChallenges = current.dailyChallenges.map((dc) => {
          if (dc.claimed) return dc;
          if (event === 'crate' && dc.id === 'dc_crates') return { ...dc, progress: dc.progress + 1 };
          if (event === 'stunt' && dc.id === 'dc_stunts') return { ...dc, progress: dc.progress + 1 };
          if (event === 'drone' && dc.id === 'dc_drones') return { ...dc, progress: dc.progress + 1 };
          return dc;
        });
        const updated: UserProfile = {
          ...current,
          cratesBroken: current.cratesBroken + (event === 'crate' ? 1 : 0),
          stuntsLanded: current.stuntsLanded + (event === 'stunt' ? 1 : 0),
          dronesEliminated: current.dronesEliminated + (event === 'drone' ? 1 : 0),
          bountiesClaimed: current.bountiesClaimed + (event === 'bounty' ? 1 : 0),
          missionsCompleted: current.missionsCompleted + (event === 'mission' ? 1 : 0),
          bestObbyTime:
            event === 'obby_win' && typeof value === 'number'
              ? current.bestObbyTime === null
                ? value
                : Math.min(current.bestObbyTime, value)
              : current.bestObbyTime,
          dailyChallenges: nextChallenges,
        };
        const saved = saveProfile(updated);
        profileRef.current = saved;
        setProfile(saved);
      },
      onMissionVictory: (data) => {
        setVictoryData(data);
        engine.setPaused(true);
      },
      onOpenShop: () => {
        setShopTab('outfits');
        setShopOpen(true);
      },
      onOpenAvatar: () => {
        setAvatarOpen(true);
      },
      onOpenWorkbench: () => {
        setWorkbenchOpen(true);
      },
      onOpenDiplomacy: () => {
        setDiplomacyOpen((v) => !v);
      },
      onOpenEmoteWheel: () => {
        setEmoteWheelOpen((v) => !v);
      },
      onOpenQuickChat: () => {
        setQuickChatOpen(true);
      },
      onOpenWorldBuilder: () => {
        setWorldBuilderOpen(true);
      },
      onOpenConstruction: () => {
        setConstructionOpen(true);
      },
      onOpenEntrepreneur: () => {
        setEntrepreneurOpen(true);
      },
      onCustomWorldGoal: (worldTitle) => {
        const cur = profileRef.current;
        if (cur) {
          const next = grantRewards(cur, 250, 15, 180, 20);
          profileRef.current = next;
          setProfile(next);
        }
        showToast(`Completed "${worldTitle}"! +$250 · +15 Oras · +180 XP`, 'emerald');
      },
      onToast: (msg, tone) => showToast(msg, tone),
    });

    if (initialProf) {
      const wrap = getEquippedWrapColors(initialProf.equippedWrap);
      engine.updateVehicleWrap(wrap.primary, wrap.accent);
      engine.updateVehicleTuning(initialProf.vehicleTuning);
      engine.updateBuildColor(getEquippedBuildHex(initialProf.equippedBuildColor));
      engine.updateWeaponLoadout(initialProf.weaponLoadout);
      engine.setTeam(initialProf.preferredTeam);
    }
    engine.setGraphicsQuality(graphicsQuality);

    engineRef.current = engine;
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Subscribe to published community worlds under Firebase /worlds/{worldId}
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    let unsub: (() => void) | null = null;
    void firebaseSubscribeWorlds<CommunityWorld>((remote) => {
      if (!active) return;
      setCommunityWorlds(mergeCommunityWorlds(remote, readLocalPublishedWorlds()));
    }).then((fn) => {
      if (active) unsub = fn;
      else fn();
    });
    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, []);

  // Auto-join ?world=ID invite link once signed in
  useEffect(() => {
    if (!profile) return;
    const worldId = readInitialWorldIdParam();
    if (!worldId) return;
    const found = communityWorlds.find((w) => w.id === worldId);
    if (!found) return;
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('world');
    window.history.replaceState(null, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
    handleJoinWorld(found);
  }, [profile?.uid, communityWorlds.length]);

  // Firebase Realtime Database room sync (/rooms/{roomCode}/players/{uid} + /rooms/{roomCode}/mission)
  useEffect(() => {
    if (!isFirebaseConfigured || screen !== 'playing' || !profile) return;
    let active = true;
    let unsubPlayers: (() => void) | null = null;
    let unsubMission: (() => void) | null = null;
    let unsubChat: (() => void) | null = null;
    const roomCode = room.code;
    const uid = profile.uid;
    let lastMissionPush = 0;

    void firebaseSubscribeRoomPlayers(roomCode, (players) => {
      if (!active) return;
      engineRef.current?.syncRemotePlayers(uid, players);
    }).then((fn) => {
      if (active) unsubPlayers = fn;
      else fn();
    });

    void firebaseSubscribeRoomMission(roomCode, (mission) => {
      if (!active) return;
      engineRef.current?.applyRemoteMissionState(mission, uid);
    }).then((fn) => {
      if (active) unsubMission = fn;
      else fn();
    });

    void firebaseSubscribeRoomChat(roomCode, (msgs) => {
      if (!active) return;
      setChatMessages(
        msgs.map((m) => ({
          ...m,
          team: (['alpha', 'bravo', 'charlie', 'delta', 'solo'].includes(m.team) ? m.team : 'alpha') as TeamId,
          text: sanitizeChatInput(m.text),
        })),
      );
    }).then((fn) => {
      if (active) unsubChat = fn;
      else fn();
    });

    const interval = window.setInterval(() => {
      const engine = engineRef.current;
      const curProf = profileRef.current;
      if (!engine || !curProf) return;
      void firebasePushRoomPlayer(roomCode, {
        uid: curProf.uid,
        gamertag: curProf.username,
        ...engine.getSyncState(),
        socialBadge: curProf.socialBadge || (curProf.provider !== 'email' && curProf.provider !== 'guest' ? curProf.provider : 'none'),
        isLive: Boolean(curProf.isLive),
        streamPlatform: curProf.streamPlatform,
        streamUrl: curProf.streamUrl,
        avatarUrl: curProf.avatarUrl,
        updatedAt: Date.now(),
      });

      const now = Date.now();
      if (now - lastMissionPush > 900) {
        const missionState = engine.getMissionSyncState(curProf.uid, curProf.username);
        if (missionState) {
          lastMissionPush = now;
          void firebaseWriteRoomMission(roomCode, missionState);
        }
      }
    }, 120);

    return () => {
      active = false;
      window.clearInterval(interval);
      if (unsubPlayers) unsubPlayers();
      if (unsubMission) unsubMission();
      if (unsubChat) unsubChat();
      void firebaseRemoveRoomPlayer(roomCode, uid);
    };
  }, [screen, room.code, profile?.uid]);

  // Pause simulation while full-screen modal is open during gameplay
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (screen === 'playing') {
      engine.setPaused(
        shopOpen ||
          avatarOpen ||
          workbenchOpen ||
          diplomacyOpen ||
          settingsOpen ||
          creatorHubOpen ||
          battlePassOpen ||
          garageOpen ||
          quickChatOpen ||
          worldBuilderOpen ||
          constructionOpen ||
          entrepreneurOpen ||
          Boolean(legalTab) ||
          Boolean(victoryData),
      );
    }
  }, [
    screen,
    shopOpen,
    avatarOpen,
    workbenchOpen,
    diplomacyOpen,
    settingsOpen,
    creatorHubOpen,
    battlePassOpen,
    garageOpen,
    quickChatOpen,
    worldBuilderOpen,
    constructionOpen,
    entrepreneurOpen,
    legalTab,
    victoryData,
  ]);

  // Sync profile visual customization into live 3D world
  const syncProfileToEngine = (next: UserProfile) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.updatePlayerAvatar(next.avatar);
    engine.updateWeaponLoadout(next.weaponLoadout);
    const wrap = getEquippedWrapColors(next.equippedWrap);
    engine.updateVehicleWrap(wrap.primary, wrap.accent);
    engine.updateVehicleTuning(next.vehicleTuning);
    engine.updateBuildColor(getEquippedBuildHex(next.equippedBuildColor));
    engine.syncProfileResources(next.cash, next.cityBux, next.xp, next.level, next.materials);
  };

  const handleAuthenticated = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    profileRef.current = nextProfile;
    setPlayerTeam(nextProfile.preferredTeam);
    const invitedRoom = readInitialRoomCodeParam();
    const nextRoom = makeRoomState(nextProfile);
    if (invitedRoom) {
      nextRoom.code = invitedRoom;
      nextRoom.isHost = false;
      nextRoom.isPublic = false;
      setPlayMode('coop');
      try {
        window.sessionStorage.removeItem(PENDING_ROOM_KEY);
      } catch {
        // ignore
      }
      showToast(`Auto-joined squad room ${invitedRoom}!`, 'emerald');
    }
    setRoom(nextRoom);
    syncProfileToEngine(nextProfile);
    engineRef.current?.setTeam(nextProfile.preferredTeam);
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playClick();
    setScreen('lobby');
  };

  const handleUpdateCreator = (
    patch: Partial<
      Pick<UserProfile, 'isLive' | 'streamPlatform' | 'streamUrl' | 'streamSnipeProtect' | 'creatorCode'>
    >,
  ) => {
    if (!profile) return;
    const saved = updateCreatorSettings(profile, patch);
    setProfile(saved);
    profileRef.current = saved;
  };

  const closeAllModals = () => {
    setShopOpen(false);
    setAvatarOpen(false);
    setWorkbenchOpen(false);
    setDiplomacyOpen(false);
    setSettingsOpen(false);
    setCreatorHubOpen(false);
    setBattlePassOpen(false);
    setGarageOpen(false);
    setQuickChatOpen(false);
    setWorldBuilderOpen(false);
    setConstructionOpen(false);
    setEntrepreneurOpen(false);
    setEmoteWheelOpen(false);
    setVictoryData(null);
  };

  const handleSelectPlayStyle = (style: PlayStyleMode) => {
    setPlayStyle(style);
    engineRef.current?.setPlayStyle(style);
    showToast(
      style === 'peaceful'
        ? 'Peaceful Explorer ON — Zero PvP damage. You are fully protected.'
        : 'Open Action ON — Combat enabled only against other Open Action players.',
      style === 'peaceful' ? 'emerald' : 'amber',
    );
  };

  const handleSelectExperienceMode = (mode: ExperienceMode) => {
    setExperienceMode(mode);
    if (mode === 'arena') {
      setPlayStyle('action');
      engineRef.current?.setExperienceMode(mode, 'action');
      showToast('Tactical Action Arena selected (optional combat enabled).', 'amber');
    } else {
      engineRef.current?.setExperienceMode(mode, playStyle);
      showToast(
        mode === 'creator'
          ? `Creator Worlds selected (${playStyle === 'peaceful' ? 'Peaceful' : 'Open Action'}).`
          : mode === 'construction'
            ? 'Contract Construction Career — peaceful co-op!'
            : mode === 'tycoon'
              ? 'Entrepreneur & Conglomerate Tycoon ready!'
              : `City Explorer selected (${playStyle === 'peaceful' ? 'Peaceful Explorer' : 'Open Action'}).`,
        playStyle === 'peaceful' ? 'emerald' : 'amber',
      );
    }
  };

  const handlePublishWorld = (world: CommunityWorld) => {
    const local = readLocalPublishedWorlds().filter((w) => w.id !== world.id);
    const nextLocal = [world, ...local].slice(0, 24);
    try {
      window.localStorage.setItem(LOCAL_WORLDS_KEY, JSON.stringify(nextLocal));
    } catch {
      // ignore storage errors
    }
    setCommunityWorlds((prev) => mergeCommunityWorlds(prev, [world]));
    if (isFirebaseConfigured) {
      void firebasePublishWorld(world);
    }
    showToast(`Published "${world.title}" to Community Worlds!`, 'emerald');
  };

  const handleJoinWorld = (world: CommunityWorld) => {
    if (!profile) return;
    if (world.entryCurrency === 'cash' && world.entryFee > 0 && profile.cash < world.entryFee) {
      showToast(`Need $${world.entryFee} Cash to enter "${world.title}".`, 'red');
      return;
    }
    if (world.entryCurrency === 'bux' && world.entryFee > 0 && profile.cityBux < world.entryFee) {
      showToast(`Need ${world.entryFee} ${world.entryFee === 1 ? 'Ora' : 'Oras'} to enter "${world.title}".`, 'red');
      return;
    }
    if (world.entryFee > 0 && world.entryCurrency !== 'free') {
      const paid = grantRewards(
        profile,
        world.entryCurrency === 'cash' ? -world.entryFee : 0,
        world.entryCurrency === 'bux' ? -world.entryFee : 0,
        10,
        0,
      );
      setProfile(paid);
      profileRef.current = paid;
    }
    const nextPlays = (world.plays || 0) + 1;
    const revShare = world.entryFee > 0 ? Math.round(world.entryFee * 0.7) : 15;
    const nextRev = (world.revenueEarned || 0) + revShare;
    setCommunityWorlds((prev) =>
      prev.map((w) => (w.id === world.id ? { ...w, plays: nextPlays, revenueEarned: nextRev } : w)),
    );
    if (isFirebaseConfigured) {
      void firebasePatchWorldMetrics(world.id, { plays: nextPlays, revenueEarned: nextRev });
    }
    setActiveWorld(world);
    setExperienceMode('creator');
    setWorldBuilderOpen(false);
    setRoom((prev) => ({
      ...prev,
      code: world.id.slice(0, 5).toUpperCase().replace(/[^A-Z0-9]/g, 'W') || 'WORLD',
      isPublic: true,
    }));
    engineRef.current?.setExperienceMode('creator', playStyle);
    setScreen('playing');
    engineRef.current?.startGame(playMode, {
      cash: profile.cash,
      cityBux: profile.cityBux,
      xp: profile.xp,
      level: profile.level,
      materials: profile.materials,
      team: playerTeam,
      weaponLoadout: profile.weaponLoadout,
    });
    engineRef.current?.loadCustomWorld(world.title, world.pieces);
  };

  const handleTipActiveWorld = () => {
    if (!profile || !activeWorld) return;
    if (profile.cash < 50) {
      showToast('Need $50 Cash to tip the creator.', 'amber');
      return;
    }
    const updated = grantRewards(profile, -50, 0, 25, 0);
    setProfile(updated);
    profileRef.current = updated;
    const nextRev = (activeWorld.revenueEarned || 0) + 50;
    setActiveWorld({ ...activeWorld, revenueEarned: nextRev });
    setCommunityWorlds((prev) =>
      prev.map((w) => (w.id === activeWorld.id ? { ...w, revenueEarned: nextRev } : w)),
    );
    if (isFirebaseConfigured) {
      void firebasePatchWorldMetrics(activeWorld.id, { revenueEarned: nextRev });
    }
    engineRef.current?.audio.playCoin();
    showToast(`Tipped $50 to ${activeWorld.creatorName}! Revenue share updated.`, 'emerald');
  };

  const handleCompleteContract = (
    contract: ConstructionContract,
    perMemberCash: number,
    perMemberBux: number,
    repGain: number,
  ) => {
    if (!profile) return;
    const saved = recordConstructionCompletion(profile, perMemberCash, perMemberBux, repGain);
    setProfile(saved);
    profileRef.current = saved;
    syncProfileToEngine(saved);
    engineRef.current?.audio.playChestOpen();
    showToast(`${contract.title} complete! +$${perMemberCash.toLocaleString()} · +${perMemberBux} ${perMemberBux === 1 ? 'Ora' : 'Oras'}`, 'emerald');
  };

  const handleUpdateBusiness = (
    nextBusiness: BusinessState,
    deltaCash = 0,
    deltaBux = 0,
    deltaXp = 0,
    toastText?: string,
  ) => {
    if (!profile) return;
    const saved = updateBusinessState(profile, nextBusiness, deltaCash, deltaBux, deltaXp);
    setProfile(saved);
    profileRef.current = saved;
    syncProfileToEngine(saved);
    if (toastText) showToast(toastText, 'emerald');
  };

  const playModalSfx = (kind: 'click' | 'build' | 'boost' | 'coin' | 'victory' | 'hit') => {
    const audio = engineRef.current?.audio;
    if (!audio) return;
    if (kind === 'click') audio.playClick();
    else if (kind === 'build') audio.playBuild();
    else if (kind === 'boost') audio.playNitro();
    else if (kind === 'coin') audio.playCoin();
    else if (kind === 'victory') audio.playVictory();
    else if (kind === 'hit') audio.playCrateBreak();
  };

  const handleRunSmartSplit = (amount: number) => {
    const cur = profileRef.current;
    if (!cur) return;
    const res = applySmartSplit(cur, amount);
    if (!res.ok) {
      showToast(res.error, 'amber');
      return;
    }
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playCoin();
    showToast(
      `50/30/20 Split! +$${res.growth} Growth · $${res.lifestyle} Pocket · +$${res.vault} Vault`,
      'amber',
    );
  };

  const handleTriggerQuiz = (quizId: string) => {
    const cur = profileRef.current;
    if (!cur) return;
    const seen = cur.businessState?.answeredQuizzes ?? [];
    if (seen.includes(quizId)) return;
    const found = CEO_QUIZZES.find((q) => q.id === quizId);
    if (found) setActiveQuiz(found);
  };

  const handleAnswerQuiz = (quiz: CeoQuizData, correct: boolean) => {
    const cur = profileRef.current;
    if (!cur) return;
    const saved = recordQuizAnswer(
      cur,
      quiz.id,
      correct,
      quiz.rewardCash,
      quiz.rewardBux,
      quiz.rewardXp,
    );
    setProfile(saved);
    profileRef.current = saved;
    syncProfileToEngine(saved);
    if (correct) {
      engineRef.current?.audio.playVictory();
    } else {
      engineRef.current?.audio.playClick();
    }
  };

  // Bloodline Vault 30-second live compounding interest timer
  useEffect(() => {
    if (!profile) return;
    let remaining = 30;
    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = 30;
        const cur = profileRef.current;
        if (cur) {
          const { profile: updated, interestEarned } = tickBloodlineVault(cur);
          if (interestEarned > 0) {
            setProfile(updated);
            profileRef.current = updated;
            syncProfileToEngine(updated);
            engineRef.current?.audio.playCoin();
            showToast(`Bloodline Vault compounded! +$${interestEarned.toLocaleString()} passive growth`, 'amber');
          }
        }
      }
      setVaultSecondsLeft(remaining);
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(profile)]);

  const handleSignOut = () => {
    signOutProfile();
    setProfile(null);
    profileRef.current = null;
    setChatMessages([]);
    closeAllModals();
    engineRef.current?.returnToLobby();
    setScreen('auth');
  };

  const handleDeleteAccount = async (): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!profile) return { ok: false, error: 'No active account.' };
    const res = await deleteAccountAndDataAsync(profile);
    setProfile(null);
    profileRef.current = null;
    setChatMessages([]);
    closeAllModals();
    engineRef.current?.returnToLobby();
    setScreen('auth');
    if (res.ok) {
      showToast('Account and saved data permanently deleted.', 'emerald');
    } else {
      showToast(res.error, 'amber');
    }
    return res;
  };

  const handleToggleMutePlayer = (targetId: string) => {
    if (!profile) return;
    const saved = toggleMutePlayer(profile, targetId);
    setProfile(saved);
    profileRef.current = saved;
    const mutedNow = saved.mutedPlayerIds?.includes(targetId);
    showToast(mutedNow ? 'Player muted.' : 'Player unmuted.', 'cyan');
  };

  const handleSendChat = (rawText: string, isQuick: boolean) => {
    if (!profile) return;
    if (profile.juniorSafeMode && !isQuick) return;
    const cleaned = sanitizeChatInput(rawText);
    if (!cleaned) return;
    const msg: ChatMessage = {
      id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      uid: profile.uid,
      sender: profile.username,
      team: playerTeam,
      text: cleaned,
      isQuick,
      createdAt: Date.now(),
    };
    setChatMessages((prev) => [...prev, msg].slice(-40));
    if (isFirebaseConfigured) {
      void firebasePushRoomChat(room.code, msg);
    }
    if (isQuick) {
      showToast(`${profile.username}: "${cleaned}"`, 'cyan');
    }
  };

  const handleUpgradeVehicleStat = (
    stat: 'speedLevel' | 'driftLevel' | 'nitroLevel',
  ): { ok: true } | { ok: false; error: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = upgradeVehicleStat(profile, stat);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playCoin();
    return { ok: true };
  };

  const handleSelectUnderglow = (hex: string): { ok: true } | { ok: false; error: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = selectOrUnlockUnderglow(profile, hex);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playClick();
    return { ok: true };
  };

  const handleClaimDailyLogin = ():
    | { ok: true; streak: number; xpGain: number; cashGain: number }
    | { ok: false; error: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = claimDailyLoginReward(profile);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playChestOpen();
    return { ok: true, streak: res.streak, xpGain: res.xpGain, cashGain: res.cashGain };
  };

  const handleUnlockBpVip = (): { ok: true } | { ok: false; error: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = unlockBattlePassVip(profile);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playChestOpen();
    return { ok: true };
  };

  const handleClaimBpTier = (
    tier: number,
    track: 'free' | 'vip',
  ): { ok: true; rewardLabel: string } | { ok: false; error: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = claimBattlePassTier(profile, tier, track);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playCoin();
    return { ok: true, rewardLabel: res.rewardLabel };
  };

  const handleChangeTeam = (team: TeamId) => {
    setPlayerTeam(team);
    engineRef.current?.setTeam(team);
    setRoom((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.isPlayer ? { ...m, team } : m)),
    }));
    if (profile) {
      const saved = saveProfile({ ...profile, preferredTeam: team });
      setProfile(saved);
      profileRef.current = saved;
    }
  };

  const handleChangeStance = (target: TeamId, stance: DiplomacyStance) => {
    setDiplomacy((prev) => {
      const next = { ...prev, [target]: stance };
      engineRef.current?.setDiplomacy(next);
      return next;
    });
  };

  const handleDeploy = (missionId?: MissionId) => {
    if (!profile) return;
    setScreen('playing');
    engineRef.current?.setDiplomacy(diplomacy);
    engineRef.current?.startGame(playMode, {
      cash: profile.cash,
      cityBux: profile.cityBux,
      xp: profile.xp,
      level: profile.level,
      materials: profile.materials,
      team: playerTeam,
      weaponLoadout: profile.weaponLoadout,
    });
    if (missionId) {
      engineRef.current?.launchMission(missionId);
    } else {
      showToast('Welcome to NEXORA — Build. Hustle. Rule.', 'cyan');
    }
  };

  const handleSaveAvatar = (avatar: AvatarSettings) => {
    if (!profile) return;
    const saved = updateAvatar(profile, avatar);
    setProfile(saved);
    profileRef.current = saved;
    engineRef.current?.updatePlayerAvatar(saved.avatar);
    engineRef.current?.audio.playClick();
    setAvatarOpen(false);
    showToast('Avatar updated!', 'emerald');
  };

  const handleSaveLoadout = (loadout: WeaponLoadout) => {
    if (!profile) return;
    const saved = updateWeaponLoadout(profile, loadout);
    setProfile(saved);
    profileRef.current = saved;
    engineRef.current?.updateWeaponLoadout(saved.weaponLoadout);
  };

  const handleUnlockWeaponMod = (
    modKey: string,
    currency: 'cash' | 'bux',
    price: number,
  ): { ok: boolean; error?: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = unlockWeaponMod(profile, modKey, currency, price);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playCoin();
    return { ok: true };
  };

  const handleBuyOrEquip = (itemId: string): { ok: boolean; error?: string } => {
    if (!profile) return { ok: false, error: 'Sign in required.' };
    const res = purchaseShopItem(profile, itemId);
    if (!res.ok) return { ok: false, error: res.error };
    setProfile(res.profile);
    profileRef.current = res.profile;
    syncProfileToEngine(res.profile);
    engineRef.current?.audio.playCoin();
    return { ok: true };
  };

  const handleCompleteBuxPack = (_pack: BuxPack) => {
    showToast('Coming Soon — Earn Oras Free In-Game via missions, quizzes & Creator Worlds!', 'amber');
  };

  const handleClaimChallenge = (challengeId: string) => {
    if (!profile) return;
    const target = profile.dailyChallenges.find((c) => c.id === challengeId);
    if (!target || target.claimed || target.progress < target.target) return;
    const rewarded = grantRewards(profile, target.rewardCash, target.rewardBux, 150, 0);
    const updated: UserProfile = {
      ...rewarded,
      dailyChallenges: rewarded.dailyChallenges.map((c) => (c.id === challengeId ? { ...c, claimed: true } : c)),
    };
    const saved = saveProfile(updated);
    setProfile(saved);
    profileRef.current = saved;
    syncProfileToEngine(saved);
    engineRef.current?.audio.playChestOpen();
    showToast(`Challenge claimed: +$${target.rewardCash} · +${target.rewardBux} ${target.rewardBux === 1 ? 'Ora' : 'Oras'}!`, 'amber');
  };

  const handleCycleTime = () => {
    const next = engineRef.current?.cycleTimeOfDay() ?? 'night';
    setTimeOfDay(next);
  };

  const handleToggleMute = () => {
    const nextMuted = engineRef.current?.toggleMute() ?? false;
    setMuted(nextMuted);
  };

  const handleToggleMusic = () => {
    setMusicEnabled((prev) => {
      const next = !prev;
      engineRef.current?.audio.setMusicEnabled(next);
      return next;
    });
  };

  const toastBorder: Record<string, string> = {
    cyan: 'border-cyan-400/70 text-cyan-200',
    amber: 'border-amber-400/70 text-amber-200',
    emerald: 'border-emerald-400/70 text-emerald-200',
    red: 'border-red-400/70 text-red-200',
  };

  const anyModalOpen =
    shopOpen ||
    avatarOpen ||
    workbenchOpen ||
    diplomacyOpen ||
    settingsOpen ||
    creatorHubOpen ||
    battlePassOpen ||
    garageOpen ||
    quickChatOpen ||
    worldBuilderOpen ||
    constructionOpen ||
    entrepreneurOpen ||
    Boolean(legalTab) ||
    emoteWheelOpen ||
    Boolean(victoryData);
  const canvasTouchLocked = screen === 'playing' && !anyModalOpen;

  useEffect(() => {
    document.documentElement.classList.toggle('gameplay-locked', canvasTouchLocked);
    document.body.classList.toggle('gameplay-locked', canvasTouchLocked);
    return () => {
      document.documentElement.classList.remove('gameplay-locked');
      document.body.classList.remove('gameplay-locked');
    };
  }, [canvasTouchLocked]);

  return (
    <div
      className={`relative w-full bg-[#070a12] ${
        canvasTouchLocked ? 'h-full overflow-hidden' : 'min-h-dvh overflow-y-auto'
      }`}
    >
      {/* Dedicated Isolated WebGL Canvas Container (touch-action: none only during active gameplay) */}
      <div
        ref={mountRef}
        className={`fixed inset-0 z-0 ${canvasTouchLocked ? 'game-canvas-wrap' : ''}`}
      />

      {/* Screen Overlays */}
      {screen === 'auth' && (
        <AuthScreen
          onAuthenticated={handleAuthenticated}
          onOpenLegal={(tab) => setLegalTab(tab)}
        />
      )}

      {screen === 'lobby' && profile && (
        <LobbyOverlay
          profile={profile}
          playMode={playMode}
          experienceMode={experienceMode}
          playStyle={playStyle}
          playerTeam={playerTeam}
          room={room}
          timeOfDay={timeOfDay}
          muted={muted}
          communityWorlds={communityWorlds}
          onSelectPlayMode={(mode) => {
            setPlayMode(mode);
            engineRef.current?.setPlayMode(mode);
          }}
          onSelectExperienceMode={handleSelectExperienceMode}
          onSelectPlayStyle={handleSelectPlayStyle}
          onSelectTeam={handleChangeTeam}
          onUpdateRoom={setRoom}
          onDeploy={(missionId) => {
            setActiveWorld(null);
            engineRef.current?.clearCustomWorld();
            engineRef.current?.setExperienceMode(experienceMode, experienceMode === 'arena' ? 'action' : playStyle);
            handleDeploy(missionId);
          }}
          onJoinWorld={handleJoinWorld}
          onOpenWorldBuilder={() => setWorldBuilderOpen(true)}
          onOpenConstruction={() => setConstructionOpen(true)}
          onOpenEntrepreneur={() => setEntrepreneurOpen(true)}
          onOpenShop={(tab = 'outfits') => {
            setShopTab(tab);
            setShopOpen(true);
          }}
          onOpenAvatar={() => setAvatarOpen(true)}
          onOpenWorkbench={() => setWorkbenchOpen(true)}
          onOpenGarage={() => setGarageOpen(true)}
          onOpenBattlePass={() => setBattlePassOpen(true)}
          onCycleTime={handleCycleTime}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenCreatorHub={() => setCreatorHubOpen(true)}
          onToggleStreamSnipe={() => {
            const next = !profile.streamSnipeProtect;
            handleUpdateCreator({ streamSnipeProtect: next });
            showToast(next ? 'Stream-Snipe Protection ON.' : 'Room code is now visible.', 'cyan');
          }}
          onSignOut={handleSignOut}
          onClaimChallenge={handleClaimChallenge}
        />
      )}

      {screen === 'playing' && profile && (
        <GameHUD
          hud={hud}
          username={profile.username}
          roomCode={room.code}
          streamSnipeProtect={Boolean(profile.streamSnipeProtect)}
          playerIsLive={Boolean(profile.isLive)}
          playerStreamPlatform={profile.streamPlatform}
          showEmoteWheel={emoteWheelOpen}
          onCloseEmoteWheel={() => setEmoteWheelOpen(false)}
          onTriggerEmote={(em) => engineRef.current?.triggerEmote(em)}
          onOpenShop={(tab = 'outfits') => {
            setShopTab(tab);
            setShopOpen(true);
          }}
          onOpenAvatar={() => setAvatarOpen(true)}
          onOpenWorkbench={() => setWorkbenchOpen(true)}
          onOpenDiplomacy={() => setDiplomacyOpen((v) => !v)}
          onOpenQuickChat={() => setQuickChatOpen(true)}
          onOpenWorldBuilder={() => setWorldBuilderOpen(true)}
          onOpenConstruction={() => setConstructionOpen(true)}
          onOpenEntrepreneur={() => setEntrepreneurOpen(true)}
          experienceMode={experienceMode}
          activeWorldTitle={activeWorld?.title ?? null}
          activeWorldTipEnabled={Boolean(activeWorld?.tipJarEnabled)}
          onTipActiveWorld={handleTipActiveWorld}
          profile={profile}
          vaultSecondsLeft={vaultSecondsLeft}
          onRunSmartSplit={handleRunSmartSplit}
          chatMessages={chatMessages}
          mutedPlayerIds={profile.mutedPlayerIds ?? []}
          onSwitchWeapon={(wid) => engineRef.current?.switchWeapon(wid)}
          onCycleWeapon={() => engineRef.current?.cycleWeapon()}
          onReload={() => engineRef.current?.triggerReload()}
          onSetPlayStyle={handleSelectPlayStyle}
          onSetGadget={(gadget) => engineRef.current?.setActiveGadget(gadget)}
          onCycleGadget={() => engineRef.current?.cycleGadget()}
          onTouchAimToggle={(active) => engineRef.current?.setTouchAim(active)}
          onToggleMute={handleToggleMute}
          onCycleTime={handleCycleTime}
          onReturnLobby={() => {
            setActiveWorld(null);
            engineRef.current?.clearCustomWorld();
            engineRef.current?.returnToLobby();
            setScreen('lobby');
          }}
          onLaunchMission={(id) => engineRef.current?.launchMission(id)}
          onClearWanted={() => engineRef.current?.clearWantedStars()}
          onLeavePortal={() => engineRef.current?.leavePortalMode()}
          onSetBuildPiece={(piece) => engineRef.current?.setBuildPiece(piece)}
          onToggleBuildMode={() => engineRef.current?.setBuildMode(!hud.buildMode)}
          touchUIEnabled={touchUIEnabled}
          onOpenSettings={() => setSettingsOpen(true)}
          onTouchMove={(x, y, sprinting) => {
            engineRef.current?.setTouchMove(x, y);
            engineRef.current?.setTouchSprint(sprinting);
          }}
          onTouchLookDelta={(dx, dy) => engineRef.current?.rotateCameraDelta(dx, dy)}
          onTouchBoostHold={(active) => engineRef.current?.setTouchBoost(active)}
          onTouchDriftHold={(active) => engineRef.current?.setTouchDrift(active)}
          onTouchAction={(act) => engineRef.current?.triggerTouchAction(act)}
        />
      )}

      {/* Cross-Platform Settings & Graphics Modal */}
      {settingsOpen && (
        <SettingsModal
          profile={profile}
          touchUIEnabled={touchUIEnabled}
          isTouchDevice={isTouchDevice}
          graphicsQuality={graphicsQuality}
          timeOfDay={timeOfDay}
          muted={muted}
          musicEnabled={musicEnabled}
          inGame={screen === 'playing'}
          playStyle={playStyle}
          onChangePlayStyle={handleSelectPlayStyle}
          onToggleTouchUI={(val) => {
            setTouchUIEnabled(val);
            showToast(val ? 'On-screen touch controls enabled.' : 'Touch controls hidden.', 'cyan');
          }}
          onChangeGraphics={(q) => {
            setGraphicsQuality(q);
            engineRef.current?.setGraphicsQuality(q);
            showToast(q === 'low' ? 'Graphics: Low / Mobile (60 FPS target)' : 'Graphics: High / Desktop', 'cyan');
          }}
          onCycleTime={handleCycleTime}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onLockPointer={() => engineRef.current?.requestPointerLock()}
          onOpenCreatorHub={() => setCreatorHubOpen(true)}
          onOpenLegal={(tab) => setLegalTab(tab)}
          onDeleteAccount={handleDeleteAccount}
          onSignOut={handleSignOut}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Streamer / Creator Hub Modal */}
      {creatorHubOpen && profile && (
        <CreatorHubModal
          profile={profile}
          roomCode={room.code}
          onUpdateCreator={handleUpdateCreator}
          onOpenShop={() => {
            setShopTab('bux');
            setShopOpen(true);
          }}
          onClose={() => setCreatorHubOpen(false)}
        />
      )}

      {/* Full-Screen Item Shop & Oras Store */}
      {shopOpen && profile && (
        <ItemShopModal
          profile={profile}
          initialTab={shopTab}
          onClose={() => setShopOpen(false)}
          onBuyOrEquip={handleBuyOrEquip}
          onCompleteBuxPack={handleCompleteBuxPack}
          onSetCreatorCode={(code) => handleUpdateCreator({ creatorCode: code })}
        />
      )}

      {/* Interactive 3D Avatar Studio */}
      {avatarOpen && profile && (
        <AvatarStudioModal
          initialAvatar={profile.avatar}
          onSave={handleSaveAvatar}
          onClose={() => setAvatarOpen(false)}
        />
      )}

      {/* Weapon Workbench Modal */}
      {workbenchOpen && profile && (
        <WeaponWorkbenchModal
          profile={profile}
          onClose={() => setWorkbenchOpen(false)}
          onSaveLoadout={handleSaveLoadout}
          onUnlockMod={handleUnlockWeaponMod}
          onOpenShop={() => {
            setWorkbenchOpen(false);
            setShopTab('weapons');
            setShopOpen(true);
          }}
        />
      )}

      {/* Allegiance & Diplomacy Panel */}
      {diplomacyOpen && (
        <AllegiancePanel
          playerTeam={playerTeam}
          diplomacy={diplomacy}
          roomMembers={room.members}
          mutedPlayerIds={profile?.mutedPlayerIds ?? []}
          onChangeTeam={handleChangeTeam}
          onChangeStance={handleChangeStance}
          onToggleMutePlayer={handleToggleMutePlayer}
          onClose={() => setDiplomacyOpen(false)}
        />
      )}

      {/* Season 1: Neon Syndicate Battle Pass */}
      {battlePassOpen && profile && (
        <BattlePassModal
          profile={profile}
          onClaimDaily={handleClaimDailyLogin}
          onUnlockVip={handleUnlockBpVip}
          onClaimTier={handleClaimBpTier}
          onClose={() => setBattlePassOpen(false)}
        />
      )}

      {/* Custom Car Garage & Tuning */}
      {garageOpen && profile && (() => {
        const wrap = getEquippedWrapColors(profile.equippedWrap);
        return (
          <GarageModal
            profile={profile}
            wrapPrimary={wrap.primary}
            wrapAccent={wrap.accent}
            onUpgradeStat={handleUpgradeVehicleStat}
            onSelectUnderglow={handleSelectUnderglow}
            onClose={() => setGarageOpen(false)}
          />
        );
      })()}

      {/* Squad Quick-Chat & Team Text Chat */}
      {quickChatOpen && profile && (
        <QuickChatModal
          messages={chatMessages}
          mutedPlayerIds={profile.mutedPlayerIds ?? []}
          juniorSafeMode={Boolean(profile.juniorSafeMode)}
          roomCode={room.code}
          streamSnipeProtect={Boolean(profile.streamSnipeProtect)}
          onTriggerEmote={(em) => engineRef.current?.triggerEmote(em)}
          onSendQuickChat={(phrase) => handleSendChat(phrase, true)}
          onSendTextChat={(text) => handleSendChat(text, false)}
          onClose={() => setQuickChatOpen(false)}
        />
      )}

      {/* Co-Op Squad Victory Payout Modal */}
      {victoryData && profile && (
        <SquadVictoryModal
          data={victoryData}
          username={profile.username}
          onContinue={() => {
            setVictoryData(null);
            engineRef.current?.setPaused(false);
          }}
          onNextMission={(id) => {
            setVictoryData(null);
            engineRef.current?.setPaused(false);
            engineRef.current?.launchMission(id);
          }}
        />
      )}

      {/* World Studio · 3D Arcade Toy-Box */}
      {worldBuilderOpen && profile && (
        <WorldBuilderModal
          profile={profile}
          existingWorlds={communityWorlds}
          onPublishWorld={handlePublishWorld}
          onPlayWorld={handleJoinWorld}
          onPlaySfx={playModalSfx}
          onClose={() => setWorldBuilderOpen(false)}
        />
      )}

      {/* Turbo Contract Construction */}
      {constructionOpen && profile && (
        <ConstructionCareerModal
          profile={profile}
          crewSize={room.members.length}
          onCompleteContract={handleCompleteContract}
          onPlaySfx={playModalSfx}
          onClose={() => setConstructionOpen(false)}
        />
      )}

      {/* The Bloodline Blueprint Entrepreneur Academy */}
      {entrepreneurOpen && profile && (
        <EntrepreneurModal
          profile={profile}
          roomMembers={room.members}
          secondsToNextVaultTick={vaultSecondsLeft}
          onRunSmartSplit={handleRunSmartSplit}
          onTriggerQuiz={handleTriggerQuiz}
          onPlaySfx={playModalSfx}
          onUpdateBusiness={handleUpdateBusiness}
          onClose={() => setEntrepreneurOpen(false)}
        />
      )}

      {/* Interactive CEO Quick-Quiz Popup */}
      {activeQuiz && profile && (
        <CeoQuizModal
          quiz={activeQuiz}
          onAnswer={handleAnswerQuiz}
          onClose={() => setActiveQuiz(null)}
        />
      )}

      {/* Terms of Service & Privacy Policy Modal (always topmost) */}
      {legalTab && <LegalModal initialTab={legalTab} onClose={() => setLegalTab(null)} />}

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Toast Notifications */}
      {toast && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-slate-950/92 border text-xs font-semibold shadow-xl pointer-events-none ${
            toastBorder[toast.tone] || toastBorder.cyan
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
