import type {
  AvatarSettings,
  BarrelModId,
  BattlePassState,
  BattlePassTier,
  BuxPack,
  DailyChallengeProgress,
  DiplomacyStance,
  MagModId,
  MissionDefinition,
  ScopeModId,
  ShopItem,
  TeamId,
  VehicleTuning,
  WeaponId,
  WeaponLoadout,
} from '../types/game';

export const DEFAULT_AVATAR: AvatarSettings = {
  style: 'stylized',
  height: 1.0,
  build: 1.0,
  skinColor: '#e6b89c',
  primaryColor: '#1e293b',
  accentColor: '#06b6d4',
  hairColor: '#18181b',
  headgear: 'fade',
  aura: 'cyan',
};

export const DEFAULT_WEAPON_LOADOUT: WeaponLoadout = {
  rifle: { barrel: 'standard', scope: 'iron', mag: 'standard', tracerColor: '#22d3ee', skinHex: '#1e293b' },
  shotgun: { barrel: 'standard', scope: 'iron', mag: 'standard', tracerColor: '#f59e0b', skinHex: '#1e293b' },
  sniper: { barrel: 'standard', scope: 'reflex', mag: 'standard', tracerColor: '#f43f5e', skinHex: '#1e293b' },
};

export const DEFAULT_VEHICLE_TUNING: VehicleTuning = {
  speedLevel: 1,
  driftLevel: 1,
  nitroLevel: 1,
  underglowHex: '#22d3ee',
  unlockedUnderglows: ['#22d3ee', 'off'],
};

export const DEFAULT_BATTLE_PASS: BattlePassState = {
  seasonId: 'season1_neon_syndicate',
  vipUnlocked: false,
  xp: 0,
  claimedFreeTiers: [],
  claimedVipTiers: [],
  loginStreak: 0,
  lastLoginClaimDate: null,
};

export const BATTLE_PASS_VIP_COST_BUX = 500;
export const BATTLE_PASS_XP_PER_TIER = 500;

export const UNDERGLOW_SWATCHES: Array<{
  hex: string;
  label: string;
  currency: 'cash' | 'bux';
  price: number;
}> = [
  { hex: 'off', label: 'Off', currency: 'cash', price: 0 },
  { hex: '#22d3ee', label: 'Neon Cyan', currency: 'cash', price: 0 },
  { hex: '#f59e0b', label: 'Solar Amber', currency: 'cash', price: 400 },
  { hex: '#10b981', label: 'Bio Emerald', currency: 'cash', price: 450 },
  { hex: '#ef4444', label: 'Overdrive Red', currency: 'cash', price: 500 },
  { hex: '#a855f7', label: 'Syndicate Violet', currency: 'bux', price: 120 },
  { hex: '#ec4899', label: 'Pulse Pink', currency: 'bux', price: 140 },
  { hex: '#f8fafc', label: 'Hyper White', currency: 'bux', price: 180 },
];

export const GARAGE_UPGRADES: Array<{
  key: 'speedLevel' | 'driftLevel' | 'nitroLevel';
  label: string;
  desc: string;
  accent: string;
  costs: Array<{ currency: 'cash' | 'bux'; price: number }>; // index 0 = Lv 1->2, index 3 = Lv 4->5
}> = [
  {
    key: 'speedLevel',
    label: 'Top Speed',
    desc: 'Higher street & nitro velocity plus sharper acceleration.',
    accent: '#06b6d4',
    costs: [
      { currency: 'cash', price: 600 },
      { currency: 'cash', price: 1100 },
      { currency: 'cash', price: 1800 },
      { currency: 'bux', price: 160 },
    ],
  },
  {
    key: 'driftLevel',
    label: 'Drift Grip',
    desc: 'Tighter cornering authority & faster drift-boost charge.',
    accent: '#f59e0b',
    costs: [
      { currency: 'cash', price: 550 },
      { currency: 'cash', price: 1000 },
      { currency: 'cash', price: 1600 },
      { currency: 'bux', price: 150 },
    ],
  },
  {
    key: 'nitroLevel',
    label: 'Nitro Boost',
    desc: 'Lower boost drain, quicker recharge & extra exhaust surge.',
    accent: '#10b981',
    costs: [
      { currency: 'cash', price: 650 },
      { currency: 'cash', price: 1200 },
      { currency: 'cash', price: 1900 },
      { currency: 'bux', price: 180 },
    ],
  },
];

export const SKIN_SWATCHES = ['#f5d0b5', '#e6b89c', '#c68a64', '#9c6241', '#6e4229', '#3f271a'];
export const COLOR_SWATCHES = [
  '#06b6d4',
  '#f59e0b',
  '#ef4444',
  '#10b981',
  '#3b82f6',
  '#ec4899',
  '#8b5cf6',
  '#f8fafc',
  '#1e293b',
  '#111827',
];

export const TRACER_SWATCHES = ['#22d3ee', '#f59e0b', '#f43f5e', '#10b981', '#a855f7', '#f8fafc'];

export const TEAMS_META: Record<TeamId, { label: string; short: string; hex: string }> = {
  solo: { label: 'Solo (Rogue)', short: 'ROGUE', hex: '#94a3b8' },
  alpha: { label: 'Team Alpha', short: 'ALPHA', hex: '#06b6d4' },
  bravo: { label: 'Team Bravo', short: 'BRAVO', hex: '#f59e0b' },
  charlie: { label: 'Team Charlie', short: 'CHARLIE', hex: '#10b981' },
  delta: { label: 'Team Delta', short: 'DELTA', hex: '#ef4444' },
};

export const DEFAULT_DIPLOMACY: Record<TeamId, DiplomacyStance> = {
  solo: 'neutral',
  alpha: 'allied',
  bravo: 'neutral',
  charlie: 'allied',
  delta: 'hostile',
};

export const WEAPON_CATALOG: Record<
  WeaponId,
  {
    id: WeaponId;
    name: string;
    short: string;
    role: string;
    baseDamage: number;
    baseCooldown: number;
    baseMag: number;
    baseRange: number;
    baseSpeed: number;
    pellets: number;
    spread: number;
    recoil: number;
    adsFov: number;
  }
> = {
  rifle: {
    id: 'rifle',
    name: 'Pulse Assault Rifle',
    short: 'AR',
    role: 'Automatic mid-range',
    baseDamage: 24,
    baseCooldown: 0.13,
    baseMag: 28,
    baseRange: 90,
    baseSpeed: 84,
    pellets: 1,
    spread: 0.022,
    recoil: 0.008,
    adsFov: 44,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Scatter Plasma Shotgun',
    short: 'SG',
    role: 'Close-range spread burst',
    baseDamage: 15,
    baseCooldown: 0.62,
    baseMag: 8,
    baseRange: 44,
    baseSpeed: 68,
    pellets: 6,
    spread: 0.11,
    recoil: 0.028,
    adsFov: 48,
  },
  sniper: {
    id: 'sniper',
    name: 'Rail-Sniper Blaster',
    short: 'SR',
    role: 'High-velocity piercing',
    baseDamage: 88,
    baseCooldown: 0.85,
    baseMag: 5,
    baseRange: 170,
    baseSpeed: 165,
    pellets: 1,
    spread: 0.003,
    recoil: 0.036,
    adsFov: 28,
  },
};

export const BARREL_MODS: Array<{
  id: BarrelModId;
  label: string;
  desc: string;
  damageMult: number;
  spreadMult: number;
  currency: 'cash' | 'bux';
  price: number;
}> = [
  { id: 'standard', label: 'Standard', desc: 'Balanced factory shroud', damageMult: 1, spreadMult: 1, currency: 'cash', price: 0 },
  { id: 'compensator', label: 'Compensator', desc: '-30% bloom & recoil', damageMult: 1.0, spreadMult: 0.7, currency: 'cash', price: 450 },
  { id: 'long', label: 'Long Rifled', desc: '+22% damage & velocity', damageMult: 1.22, spreadMult: 0.82, currency: 'cash', price: 850 },
  { id: 'suppressor', label: 'Stealth Core', desc: 'Reduced wanted heat & tight grouping', damageMult: 1.12, spreadMult: 0.75, currency: 'bux', price: 220 },
];

export const SCOPE_MODS: Array<{
  id: ScopeModId;
  label: string;
  desc: string;
  fovBonus: number;
  currency: 'cash' | 'bux';
  price: number;
}> = [
  { id: 'iron', label: 'Iron Sights', desc: 'Clean open view', fovBonus: 0, currency: 'cash', price: 0 },
  { id: 'reflex', label: 'Reflex Dot', desc: '+4° sharper ADS zoom', fovBonus: 4, currency: 'cash', price: 350 },
  { id: 'holo', label: 'Holo Optic', desc: '+8° tighter ADS lock', fovBonus: 8, currency: 'cash', price: 650 },
  { id: 'zoom', label: 'Long Range 4x', desc: '+14° precision zoom', fovBonus: 14, currency: 'bux', price: 260 },
];

export const MAG_MODS: Array<{
  id: MagModId;
  label: string;
  desc: string;
  magMult: number;
  fireRateMult: number;
  currency: 'cash' | 'bux';
  price: number;
}> = [
  { id: 'standard', label: 'Standard Cell', desc: 'Factory capacity', magMult: 1, fireRateMult: 1, currency: 'cash', price: 0 },
  { id: 'extended', label: 'Extended Mag', desc: '+50% ammo capacity', magMult: 1.5, fireRateMult: 1, currency: 'cash', price: 500 },
  { id: 'rapid', label: 'Overclock Mag', desc: '+22% fire rate & +20% ammo', magMult: 1.2, fireRateMult: 1.22, currency: 'bux', price: 300 },
];

export const SHOP_ITEMS: ShopItem[] = [
  // Outfits
  {
    id: 'outfit_runner',
    name: 'District Runner',
    category: 'outfits',
    description: 'Clean cobalt street jacket with cyan trim and athletic runners.',
    rarity: 'Common',
    currency: 'cash',
    price: 0,
    previewColor: '#1e293b',
    secondaryColor: '#06b6d4',
    outfitPreset: { primaryColor: '#1e293b', accentColor: '#06b6d4', headgear: 'fade' },
  },
  {
    id: 'outfit_solar',
    name: 'Solar Drift',
    category: 'outfits',
    description: 'High-vis amber bomber shell built for rooftop parkour and night runs.',
    rarity: 'Rare',
    currency: 'cash',
    price: 1200,
    previewColor: '#292524',
    secondaryColor: '#f59e0b',
    outfitPreset: { primaryColor: '#292524', accentColor: '#f59e0b', headgear: 'visor', aura: 'gold' },
  },
  {
    id: 'outfit_crimson_ops',
    name: 'Crimson Vanguard',
    category: 'outfits',
    description: 'Armored obsidian plates with racing-red visor accents.',
    rarity: 'Epic',
    currency: 'bux',
    price: 450,
    previewColor: '#111827',
    secondaryColor: '#ef4444',
    outfitPreset: { style: 'tactical', primaryColor: '#111827', accentColor: '#ef4444', headgear: 'helmet', aura: 'crimson' },
  },
  {
    id: 'outfit_emerald_ghost',
    name: 'Vault Phantom',
    category: 'outfits',
    description: 'Low-signature tactical suit with emerald matrix energy trim.',
    rarity: 'Epic',
    currency: 'bux',
    price: 600,
    previewColor: '#0f172a',
    secondaryColor: '#10b981',
    outfitPreset: { primaryColor: '#0f172a', accentColor: '#10b981', headgear: 'cap', aura: 'emerald' },
  },
  {
    id: 'outfit_crown_king',
    name: 'Sovereign Gold',
    category: 'outfits',
    description: 'Championship white-and-gold kit topped with a floating city crown.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 1200,
    previewColor: '#f8fafc',
    secondaryColor: '#f59e0b',
    outfitPreset: { primaryColor: '#f8fafc', accentColor: '#f59e0b', headgear: 'crown', aura: 'gold' },
  },

  // Emotes
  {
    id: 'emote_wave',
    name: 'Squad Wave',
    category: 'emotes',
    description: 'Friendly overhead wave to greet teammates at the plaza.',
    rarity: 'Common',
    currency: 'cash',
    price: 0,
    previewColor: '#06b6d4',
    emoteId: 'wave',
  },
  {
    id: 'emote_salute',
    name: 'Royale Salute',
    category: 'emotes',
    description: 'Crisp tactical salute after clearing a patrol swarm.',
    rarity: 'Rare',
    currency: 'cash',
    price: 650,
    previewColor: '#10b981',
    emoteId: 'salute',
  },
  {
    id: 'emote_dance',
    name: 'Neon Shuffle',
    category: 'emotes',
    description: 'Full-body celebratory dance loop with rhythmic shoulder bounce.',
    rarity: 'Epic',
    currency: 'bux',
    price: 300,
    previewColor: '#f59e0b',
    emoteId: 'dance',
  },
  {
    id: 'emote_backflip',
    name: 'Zero-G Backflip',
    category: 'emotes',
    description: 'High-arc acrobatic backflip anywhere on the map.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 550,
    previewColor: '#ef4444',
    emoteId: 'backflip',
  },

  // Vehicle Wraps
  {
    id: 'wrap_cyan',
    name: 'Electric Cyan',
    category: 'wraps',
    description: 'Factory gloss obsidian with electric cyan aero stripes.',
    rarity: 'Common',
    currency: 'cash',
    price: 0,
    previewColor: '#0e7490',
    secondaryColor: '#06b6d4',
    wrapHex: '#0e7490',
    wrapAccent: '#22d3ee',
  },
  {
    id: 'wrap_redline',
    name: 'Redline GT',
    category: 'wraps',
    description: 'Track-spec racing crimson metallic with bright white accents.',
    rarity: 'Rare',
    currency: 'cash',
    price: 1500,
    previewColor: '#b91c1c',
    secondaryColor: '#f8fafc',
    wrapHex: '#dc2626',
    wrapAccent: '#f8fafc',
  },
  {
    id: 'wrap_gold',
    name: 'Bullion Spec',
    category: 'wraps',
    description: 'Brushed champagne gold clearcoat engineered to turn heads.',
    rarity: 'Epic',
    currency: 'bux',
    price: 500,
    previewColor: '#d97706',
    secondaryColor: '#fef3c7',
    wrapHex: '#d97706',
    wrapAccent: '#fef08a',
  },
  {
    id: 'wrap_stealth',
    name: 'Midnight Viper',
    category: 'wraps',
    description: 'Matte carbon chassis paired with emerald racing light strips.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 800,
    previewColor: '#111827',
    secondaryColor: '#10b981',
    wrapHex: '#18181b',
    wrapAccent: '#10b981',
  },

  // Weapon Skins
  {
    id: 'wskin_graphite',
    name: 'Graphite Issue',
    category: 'weapons',
    description: 'Matte tactical polymer finish issued to all city runners.',
    rarity: 'Common',
    currency: 'cash',
    price: 0,
    previewColor: '#1e293b',
    secondaryColor: '#64748b',
    weaponSkinHex: '#1e293b',
  },
  {
    id: 'wskin_cobalt',
    name: 'Cobalt Pulse',
    category: 'weapons',
    description: 'Metallic electric blue casing with high-contrast grip grooves.',
    rarity: 'Rare',
    currency: 'cash',
    price: 800,
    previewColor: '#0284c7',
    secondaryColor: '#38bdf8',
    weaponSkinHex: '#0284c7',
  },
  {
    id: 'wskin_gold',
    name: '24K Syndicate',
    category: 'weapons',
    description: 'Brushed gold championship skin built for high-bounty lobbies.',
    rarity: 'Epic',
    currency: 'bux',
    price: 420,
    previewColor: '#d97706',
    secondaryColor: '#fef08a',
    weaponSkinHex: '#f59e0b',
  },
  {
    id: 'wskin_crimson',
    name: 'Overdrive Core',
    category: 'weapons',
    description: 'Aggressive racing crimson alloy with carbon rail trim.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 680,
    previewColor: '#b91c1c',
    secondaryColor: '#fb7185',
    weaponSkinHex: '#dc2626',
  },

  // Build Energy Colors
  {
    id: 'build_cyan',
    name: 'Pulse Cyan',
    category: 'builds',
    description: 'Standard hard-light blue barrier energy.',
    rarity: 'Common',
    currency: 'cash',
    price: 0,
    previewColor: '#06b6d4',
    buildHex: '#06b6d4',
  },
  {
    id: 'build_amber',
    name: 'Solar Amber',
    category: 'builds',
    description: 'Superheated amber ramp and wall projections.',
    rarity: 'Rare',
    currency: 'cash',
    price: 900,
    previewColor: '#f59e0b',
    buildHex: '#f59e0b',
  },
  {
    id: 'build_emerald',
    name: 'Bio Matrix',
    category: 'builds',
    description: 'High-contrast emerald lattice shielding.',
    rarity: 'Epic',
    currency: 'bux',
    price: 350,
    previewColor: '#10b981',
    buildHex: '#10b981',
  },
  {
    id: 'build_crimson',
    name: 'Overdrive Red',
    category: 'builds',
    description: 'Intense red plasma fortifications.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 500,
    previewColor: '#ef4444',
    buildHex: '#ef4444',
  },
  // Season 1: Neon Syndicate Exclusive Battle Pass Cosmetics
  {
    id: 'outfit_syndicate_volt',
    name: 'Syndicate Volt',
    category: 'outfits',
    description: 'Season 1 exclusive ultraviolet street suit with electric violet aura.',
    rarity: 'Epic',
    currency: 'bux',
    price: 9999,
    previewColor: '#1e1b4b',
    secondaryColor: '#a855f7',
    outfitPreset: { style: 'tactical', primaryColor: '#1e1b4b', accentColor: '#a855f7', headgear: 'visor', aura: 'violet' },
  },
  {
    id: 'outfit_neon_apex',
    name: 'Neon Apex Sovereign',
    category: 'outfits',
    description: 'Season 1 Tier 20 championship armor with glowing crown and cyan aura.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 9999,
    previewColor: '#0f172a',
    secondaryColor: '#22d3ee',
    outfitPreset: { style: 'custom', primaryColor: '#0f172a', accentColor: '#22d3ee', headgear: 'crown', aura: 'cyan' },
  },
  {
    id: 'wrap_syndicate_pulse',
    name: 'Syndicate Pulse',
    category: 'wraps',
    description: 'Season 1 satin indigo finish with violet glow racing stripes.',
    rarity: 'Epic',
    currency: 'bux',
    price: 9999,
    previewColor: '#312e81',
    secondaryColor: '#c084fc',
    wrapHex: '#312e81',
    wrapAccent: '#c084fc',
  },
  {
    id: 'wrap_hyper_plasma',
    name: 'Hyper Plasma GT',
    category: 'wraps',
    description: 'Season 1 pearl magenta-black coat forged for night runs.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 9999,
    previewColor: '#09090b',
    secondaryColor: '#ec4899',
    wrapHex: '#09090b',
    wrapAccent: '#ec4899',
  },
  {
    id: 'wskin_syndicate_uv',
    name: 'Ultraviolet Frame',
    category: 'weapons',
    description: 'Season 1 alloy weapon coating with neon violet rail accents.',
    rarity: 'Epic',
    currency: 'bux',
    price: 9999,
    previewColor: '#4c1d95',
    secondaryColor: '#c084fc',
    weaponSkinHex: '#6d28d9',
  },
  {
    id: 'wskin_neon_prism',
    name: 'Neon Prism Core',
    category: 'weapons',
    description: 'Season 1 championship teal metallic casing.',
    rarity: 'Legendary',
    currency: 'bux',
    price: 9999,
    previewColor: '#0f766e',
    secondaryColor: '#2dd4bf',
    weaponSkinHex: '#0d9488',
  },
];

export const SEASON_1_BATTLE_PASS_TIERS: BattlePassTier[] = Array.from({ length: 20 }, (_, idx) => {
  const tier = idx + 1;
  const xpRequired = tier * BATTLE_PASS_XP_PER_TIER;
  const free = (() => {
    if (tier === 5) return { kind: 'item' as const, itemId: 'wskin_cobalt', label: 'Cobalt Pulse Skin', accentHex: '#38bdf8' };
    if (tier === 10) return { kind: 'item' as const, itemId: 'wrap_redline', label: 'Redline GT Wrap', accentHex: '#ef4444' };
    if (tier === 15) return { kind: 'item' as const, itemId: 'emote_salute', label: 'Royale Salute Emote', accentHex: '#10b981' };
    if (tier === 20) return { kind: 'item' as const, itemId: 'outfit_solar', label: 'Solar Drift Outfit', accentHex: '#f59e0b' };
    if (tier % 3 === 0) return { kind: 'bux' as const, amount: 40 + tier * 5, label: `${40 + tier * 5} Oras`, accentHex: '#f59e0b' };
    if (tier % 2 === 0) return { kind: 'materials' as const, amount: 60 + tier * 10, label: `${60 + tier * 10} Materials`, accentHex: '#06b6d4' };
    return { kind: 'cash' as const, amount: 300 + tier * 60, label: `$${(300 + tier * 60).toLocaleString()}`, accentHex: '#10b981' };
  })();

  const vip = (() => {
    if (tier === 1) return { kind: 'item' as const, itemId: 'wskin_syndicate_uv', label: 'Ultraviolet Frame Skin', accentHex: '#a855f7' };
    if (tier === 4) return { kind: 'item' as const, itemId: 'wrap_syndicate_pulse', label: 'Syndicate Pulse Wrap', accentHex: '#c084fc' };
    if (tier === 8) return { kind: 'item' as const, itemId: 'emote_dance', label: 'Neon Shuffle Emote', accentHex: '#f59e0b' };
    if (tier === 12) return { kind: 'item' as const, itemId: 'outfit_syndicate_volt', label: 'Syndicate Volt Outfit', accentHex: '#a855f7' };
    if (tier === 16) return { kind: 'item' as const, itemId: 'wskin_neon_prism', label: 'Neon Prism Weapon Skin', accentHex: '#2dd4bf' };
    if (tier === 18) return { kind: 'item' as const, itemId: 'wrap_hyper_plasma', label: 'Hyper Plasma GT Wrap', accentHex: '#ec4899' };
    if (tier === 20) return { kind: 'item' as const, itemId: 'outfit_neon_apex', label: 'Neon Apex Sovereign', accentHex: '#22d3ee' };
    if (tier % 2 === 1) return { kind: 'bux' as const, amount: 75 + tier * 10, label: `${75 + tier * 10} Oras`, accentHex: '#f59e0b' };
    return { kind: 'cash' as const, amount: 700 + tier * 120, label: `$${(700 + tier * 120).toLocaleString()}`, accentHex: '#10b981' };
  })();

  return { tier, xpRequired, free, vip };
});

export const BUX_PACKS: BuxPack[] = [
  { id: 'bux_400', amount: 400, bonus: 0, priceUsd: 4.99, label: 'Starter Pack' },
  { id: 'bux_1000', amount: 1000, bonus: 150, priceUsd: 9.99, label: 'Squad Value', highlight: true },
  { id: 'bux_2500', amount: 2500, bonus: 500, priceUsd: 19.99, label: 'Pro Bundle' },
  { id: 'bux_5000', amount: 5000, bonus: 1200, priceUsd: 34.99, label: 'Royale Vault' },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'convoy',
    title: 'Armored Bank Convoy',
    subtitle: 'Intercept & breach the vault truck while rival teams try to contest.',
    difficulty: 'Standard',
    durationLabel: '2:30 Timer',
    totalCash: 5200,
    totalXp: 880,
    totalBux: 240,
    objectiveSummary: 'Destroy the Armored Convoy Truck (scales with lobby size).',
    accentHex: '#f59e0b',
  },
  {
    id: 'swarm',
    title: 'Rooftop Drone Swarm',
    subtitle: 'Neutralize rogue patrol drones sweeping the downtown skyline.',
    difficulty: 'Hard',
    durationLabel: '2:00 Timer',
    totalCash: 6400,
    totalXp: 1040,
    totalBux: 300,
    objectiveSummary: 'Eliminate the Drone Swarm before time expires.',
    accentHex: '#ef4444',
  },
  {
    id: 'extraction',
    title: 'Neon Heist Extraction',
    subtitle: 'Capture and haul 5 encrypted vault nodes across the ring boulevard.',
    difficulty: 'Pro',
    durationLabel: '2:15 Timer',
    totalCash: 7200,
    totalXp: 1200,
    totalBux: 360,
    objectiveSummary: 'Secure all 5 Neon Vault Extraction beacons.',
    accentHex: '#06b6d4',
  },
];

export const SQUAD_BOT_PRESETS: Array<{
  id: string;
  gamertag: string;
  style: AvatarSettings['style'];
  team: TeamId;
  primaryColor: string;
  accentColor: string;
  skinColor: string;
  headgear: AvatarSettings['headgear'];
}> = [
  {
    id: 'bot_nova',
    gamertag: 'KAI_DRIFT',
    style: 'stylized',
    team: 'alpha',
    primaryColor: '#1e293b',
    accentColor: '#06b6d4',
    skinColor: '#c68a64',
    headgear: 'visor',
  },
  {
    id: 'bot_block',
    gamertag: 'BRIX_99',
    style: 'blocky',
    team: 'alpha',
    primaryColor: '#0f172a',
    accentColor: '#10b981',
    skinColor: '#f5d0b5',
    headgear: 'cap',
  },
  {
    id: 'bot_vex',
    gamertag: 'VALKYRIE_X',
    style: 'tactical',
    team: 'charlie',
    primaryColor: '#111827',
    accentColor: '#10b981',
    skinColor: '#9c6241',
    headgear: 'helmet',
  },
  {
    id: 'bot_solar',
    gamertag: 'ZED_VOLT',
    style: 'stylized',
    team: 'bravo',
    primaryColor: '#292524',
    accentColor: '#f59e0b',
    skinColor: '#e6b89c',
    headgear: 'spiky',
  },
  {
    id: 'bot_viper',
    gamertag: 'REDLINE_Q',
    style: 'tactical',
    team: 'delta',
    primaryColor: '#18181b',
    accentColor: '#ef4444',
    skinColor: '#6e4229',
    headgear: 'helmet',
  },
  {
    id: 'bot_ghost',
    gamertag: 'ZERO_ROGUE',
    style: 'blocky',
    team: 'solo',
    primaryColor: '#334155',
    accentColor: '#94a3b8',
    skinColor: '#f5d0b5',
    headgear: 'fade',
  },
  {
    id: 'bot_crown',
    gamertag: 'DELTA_REX',
    style: 'custom',
    team: 'delta',
    primaryColor: '#1f2937',
    accentColor: '#ef4444',
    skinColor: '#c68a64',
    headgear: 'crown',
  },
];

export function createInitialDailyChallenges(): DailyChallengeProgress[] {
  return [
    {
      id: 'dc_crates',
      title: 'Supply Raider',
      description: 'Smash 5 supply crates anywhere in the city.',
      target: 5,
      progress: 0,
      rewardBux: 50,
      rewardCash: 400,
      claimed: false,
    },
    {
      id: 'dc_stunts',
      title: 'Air Time',
      description: 'Land 2 vehicle jump stunts off city ramps.',
      target: 2,
      progress: 0,
      rewardBux: 75,
      rewardCash: 600,
      claimed: false,
    },
    {
      id: 'dc_drones',
      title: 'Sky Sweeper',
      description: 'Take down 4 patrol or swarm drones.',
      target: 4,
      progress: 0,
      rewardBux: 100,
      rewardCash: 800,
      claimed: false,
    },
  ];
}
