export type AuthProviderType = 'google' | 'x' | 'twitch' | 'discord' | 'email' | 'guest';

export type AvatarStyleId = 'stylized' | 'blocky' | 'tactical' | 'custom';

export type HeadgearId = 'none' | 'fade' | 'spiky' | 'visor' | 'crown' | 'helmet' | 'cap';

export type AuraId = 'none' | 'cyan' | 'gold' | 'crimson' | 'emerald' | 'violet';

export type EmoteId = 'wave' | 'dance' | 'backflip' | 'salute';

export type ShopCategory = 'outfits' | 'emotes' | 'wraps' | 'weapons' | 'builds' | 'bux';

export type PlayMode = 'solo' | 'coop';

export type ExperienceMode = 'creator' | 'construction' | 'tycoon' | 'explorer' | 'arena';

export type PlayStyleMode = 'peaceful' | 'action';

export type ExplorerGadget = 'grapple' | 'blaster' | 'pulse';

export type WorldGenre = 'obby' | 'stunt' | 'hangout' | 'tag';

export type WorldPieceType =
  | 'block'
  | 'ramp'
  | 'platform'
  | 'speed_pad'
  | 'bounce_pad'
  | 'moving_block'
  | 'laser_hoop'
  | 'lava_floor'
  | 'checkpoint'
  | 'scenery_tree'
  | 'scenery_arch'
  | 'goal_portal'
  | 'trophy_portal';

export interface WorldPiece {
  id: string;
  type: WorldPieceType;
  x: number;
  y: number;
  z: number;
  rotY: number;
  color: string;
}

export interface CommunityWorld {
  id: string;
  title: string;
  description: string;
  genre: WorldGenre;
  creatorUid: string;
  creatorName: string;
  entryFee: number;
  entryCurrency: 'free' | 'cash' | 'bux';
  tipJarEnabled: boolean;
  activePlayers: number;
  plays: number;
  revenueEarned: number;
  pieces: WorldPiece[];
  createdAt: number;
  featured?: boolean;
}

export type ConstructionContractId =
  | 'eco_tower'
  | 'suspension_bridge'
  | 'solar_campus'
  | 'neon_arena';

export type ConstructionPhase = 'foundation' | 'beams' | 'panels' | 'roof';

export interface ConstructionContract {
  id: ConstructionContractId;
  title: string;
  client: string;
  difficulty: 'Standard' | 'Skilled' | 'Master';
  timeLimitSec: number;
  totalCash: number;
  totalBux: number;
  reputationGain: number;
  phaseTargets: Record<ConstructionPhase, number>;
  accentHex: string;
  summary: string;
}

export type BusinessNicheId =
  | 'tech_ai'
  | 'ev_motors'
  | 'green_construction'
  | 'hospitality'
  | 'global_logistics';

export type CityDistrictId = 'downtown' | 'harbor' | 'tech_park' | 'skyline' | 'plaza';

export interface BusinessState {
  stage: 1 | 2 | 3 | 4;
  companyName: string;
  niche: BusinessNicheId | null;
  district: CityDistrictId | null;
  scoutedDistricts: CityDistrictId[];
  storefrontLeased: boolean;
  unitPrice: number;
  staffCount: number;
  staffTrainingLevel: number;
  rdLevel: number;
  marketingLevel: number;
  branchCount: number;
  contractsFulfilled: number;
  acquiredRivals: string[];
  mergedPartners: string[];
  executiveHqUnlocked: boolean;
  executiveFleetUnlocked: boolean;
  lifetimeProfit: number;
  lastMarginPct: number;
  lastDividendClaimAt: number | null;
  cyclesCompleted: number;
  conglomerateName: string;
  growthPoolCash: number;
  lifestylePoolCash: number;
  bloodlineVaultCash: number;
  smartSplitEnabled: boolean;
  vaultLastTickAt: number;
  answeredQuizzes: string[];
  starterVehicleCart: 'food_tech_cart' | 'custom_garage' | null;
  ownedSkyscrapers: string[];
  mentorTipsSeen: string[];
}

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type MissionId = 'convoy' | 'swarm' | 'extraction';

export type BuildPieceType = 'wall' | 'ramp' | 'floor';

export type PortalMode = 'none' | 'obby' | 'arena';

export type GraphicsQuality = 'low' | 'high';

export type AppScreen = 'auth' | 'lobby' | 'playing';

export type StreamPlatform = 'twitch' | 'kick' | 'youtube';

export type SocialBadge = 'google' | 'twitch' | 'discord' | 'x' | 'none';

export type TeamId = 'solo' | 'alpha' | 'bravo' | 'charlie' | 'delta';

export type DiplomacyStance = 'allied' | 'neutral' | 'hostile';

export type WeaponId = 'rifle' | 'shotgun' | 'sniper';

export type BarrelModId = 'standard' | 'compensator' | 'long' | 'suppressor';
export type ScopeModId = 'iron' | 'reflex' | 'holo' | 'zoom';
export type MagModId = 'standard' | 'extended' | 'rapid';

export interface WeaponCustomization {
  barrel: BarrelModId;
  scope: ScopeModId;
  mag: MagModId;
  tracerColor: string;
  skinHex: string;
}

export interface WeaponLoadout {
  rifle: WeaponCustomization;
  shotgun: WeaponCustomization;
  sniper: WeaponCustomization;
}

export interface AvatarSettings {
  style: AvatarStyleId;
  height: number; // 0.85 - 1.2
  build: number; // 0.85 - 1.25
  skinColor: string;
  primaryColor: string;
  accentColor: string;
  hairColor: string;
  headgear: HeadgearId;
  aura: AuraId;
}

export interface DailyChallengeProgress {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardBux: number;
  rewardCash: number;
  claimed: boolean;
}

export type AgeBracket = 'under13' | '13plus';

export interface VehicleTuning {
  speedLevel: number; // 1 - 5
  driftLevel: number; // 1 - 5
  nitroLevel: number; // 1 - 5
  underglowHex: string; // '' or 'off' disables glow
  unlockedUnderglows: string[];
}

export interface BattlePassState {
  seasonId: string;
  vipUnlocked: boolean;
  xp: number;
  claimedFreeTiers: number[];
  claimedVipTiers: number[];
  loginStreak: number;
  lastLoginClaimDate: string | null;
}

export interface BattlePassReward {
  kind: 'cash' | 'bux' | 'item' | 'materials';
  label: string;
  amount?: number;
  itemId?: string;
  accentHex: string;
}

export interface BattlePassTier {
  tier: number;
  xpRequired: number;
  free: BattlePassReward;
  vip: BattlePassReward;
}

export interface ChatMessage {
  id: string;
  uid: string;
  sender: string;
  team: TeamId;
  text: string;
  isQuick?: boolean;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  username: string;
  email?: string;
  provider: AuthProviderType;
  ageBracket?: AgeBracket;
  juniorSafeMode?: boolean;
  mutedPlayerIds?: string[];
  avatarUrl?: string;
  socialBadge?: SocialBadge;
  xHandle?: string;
  isLive?: boolean;
  streamPlatform?: StreamPlatform;
  streamUrl?: string;
  streamSnipeProtect?: boolean;
  creatorCode?: string;
  avatar: AvatarSettings;
  weaponLoadout: WeaponLoadout;
  vehicleTuning: VehicleTuning;
  battlePass: BattlePassState;
  preferredTeam: TeamId;
  cash: number;
  cityBux: number;
  xp: number;
  level: number;
  materials: number;
  unlockedItems: string[];
  unlockedWeaponMods: string[];
  equippedOutfit: string;
  equippedEmote: EmoteId;
  equippedWrap: string;
  equippedWeaponSkin: string;
  equippedBuildColor: string;
  missionsCompleted: number;
  cratesBroken: number;
  stuntsLanded: number;
  dronesEliminated: number;
  bountiesClaimed: number;
  bestObbyTime: number | null;
  builderReputation: number;
  contractsCompleted: number;
  businessState: BusinessState;
  dailyChallenges: DailyChallengeProgress[];
  createdAt: string;
  lastLoginAt: string;
}

export interface ShopItem {
  id: string;
  name: string;
  category: Exclude<ShopCategory, 'bux'>;
  description: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  currency: 'cash' | 'bux';
  price: number;
  previewColor: string;
  secondaryColor?: string;
  outfitPreset?: Partial<AvatarSettings>;
  emoteId?: EmoteId;
  wrapHex?: string;
  wrapAccent?: string;
  weaponSkinHex?: string;
  buildHex?: string;
}

export interface BuxPack {
  id: string;
  amount: number;
  bonus: number;
  priceUsd: number;
  label: string;
  highlight?: boolean;
}

export interface MissionDefinition {
  id: MissionId;
  title: string;
  subtitle: string;
  difficulty: 'Standard' | 'Hard' | 'Pro';
  durationLabel: string;
  totalCash: number;
  totalXp: number;
  totalBux: number;
  objectiveSummary: string;
  accentHex: string;
}

export interface RoomMember {
  id: string;
  gamertag: string;
  style: AvatarStyleId;
  accentColor: string;
  team: TeamId;
  isPlayer: boolean;
  ready: boolean;
}

export interface RoomState {
  code: string;
  isHost: boolean;
  isPublic: boolean;
  maxPlayers: number;
  members: RoomMember[];
}

export interface FloatingTag {
  id: string;
  label: string;
  subLabel?: string;
  x: number;
  y: number;
  color: string;
  kind: 'gamertag' | 'mission' | 'portal' | 'convoy' | 'prompt';
  team?: TeamId;
  stance?: DiplomacyStance;
  hpRatio?: number;
  isLive?: boolean;
  streamPlatform?: StreamPlatform;
  socialBadge?: SocialBadge;
}

export interface FloatingPopup {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
  alpha: number;
  isCrit?: boolean;
}

export interface SquadMemberHud {
  id: string;
  gamertag: string;
  hp: number;
  shield: number;
  team: TeamId;
  stance: DiplomacyStance;
  accentColor: string;
  status: string;
  isPlayer: boolean;
  ridingWithPlayer: boolean;
}

export interface RadarBlip {
  dx: number;
  dz: number;
  type: 'car' | 'crate' | 'chest' | 'drone' | 'squad' | 'hostile' | 'neutral' | 'portal' | 'mission' | 'convoy' | 'checkpoint' | 'secret';
  color: string;
}

export interface MissionVictoryData {
  missionId: MissionId;
  missionTitle: string;
  completionTime: number;
  squadCount: number;
  totalCash: number;
  totalXp: number;
  totalBux: number;
  perMemberCash: number;
  perMemberXp: number;
  perMemberBux: number;
  members: Array<{
    gamertag: string;
    team: TeamId;
    accentColor: string;
    isPlayer: boolean;
    contribution: string;
  }>;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  wantedStars: number;
  wantedCooldown: number;
  inVehicle: boolean;
  passengers: number;
  speedKmh: number;
  gear: number;
  boostCharge: number;
  driftCharge: number;
  isDrifting: boolean;
  buildMode: boolean;
  buildPiece: BuildPieceType;
  materials: number;
  activeWeapon: WeaponId;
  activeWeaponName: string;
  ammoInMag: number;
  magSize: number;
  reloading: boolean;
  aiming: boolean;
  crosshairBloom: number;
  shieldCrackFlash: number;
  hitMarkerFlash: number;
  hitMarkerCrit: boolean;
  timeOfDay: TimeOfDay;
  portalMode: PortalMode;
  obbyTimer: number;
  obbyCheckpoint: number;
  obbyTotalCheckpoints: number;
  arenaWave: number;
  arenaRemaining: number;
  arenaScore: number;
  activeMission: MissionId | null;
  missionLabel: string;
  missionProgress: number;
  missionTarget: number;
  missionTimer: number;
  interactPrompt: string | null;
  nearVehicle: boolean;
  nearChest: boolean;
  nearPortal: boolean;
  graphicsQuality: GraphicsQuality;
  playerTeam: TeamId;
  diplomacy: Record<TeamId, DiplomacyStance>;
  squad: SquadMemberHud[];
  tags: FloatingTag[];
  popups: FloatingPopup[];
  radarBlips: RadarBlip[];
  playerHeading: number;
  cash: number;
  cityBux: number;
  xp: number;
  level: number;
  muted: boolean;
  pointerLocked: boolean;
  stuntBanner: string | null;
  respawning: boolean;
  playStyle: PlayStyleMode;
  activeGadget: ExplorerGadget;
  grappling: boolean;
  secretsFound: number;
  secretsTotal: number;
  activeEmote: EmoteId | null;
  lastChallengeToast: string | null;
  playerIsLive?: boolean;
  playerStreamPlatform?: StreamPlatform;
  playerSocialBadge?: SocialBadge;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onCurrencyChange: (deltaCash: number, deltaBux: number, deltaXp: number, deltaMaterials?: number) => void;
  onStatEvent: (event: 'crate' | 'stunt' | 'drone' | 'mission' | 'obby_win' | 'bounty', value?: number) => void;
  onMissionVictory: (data: MissionVictoryData) => void;
  onOpenShop: () => void;
  onOpenAvatar: () => void;
  onOpenWorkbench: () => void;
  onOpenDiplomacy: () => void;
  onOpenEmoteWheel: () => void;
  onOpenQuickChat?: () => void;
  onOpenWorldBuilder?: () => void;
  onOpenConstruction?: () => void;
  onOpenEntrepreneur?: () => void;
  onCustomWorldGoal?: (worldTitle: string) => void;
  onToast: (message: string, tone?: 'cyan' | 'amber' | 'emerald' | 'red') => void;
}
