import type {
  BusinessNicheId,
  BusinessState,
  CityDistrictId,
  CommunityWorld,
  ConstructionContract,
  ConstructionPhase,
  ExperienceMode,
  WorldGenre,
  WorldPieceType,
} from '../types/game';

export const EXPERIENCE_MODES: Array<{
  id: ExperienceMode;
  title: string;
  shortTitle: string;
  badge: string;
  description: string;
  accentHex: string;
  combat: boolean;
}> = [
  {
    id: 'creator',
    title: 'Creator Worlds & Mini-Games',
    shortTitle: 'Creator Worlds',
    badge: 'PEACEFUL · UGC',
    description: 'Build & play community obstacle courses, stunt parks, racing tracks, and hangout plazas.',
    accentHex: '#22d3ee',
    combat: false,
  },
  {
    id: 'construction',
    title: 'Contract Construction Career',
    shortTitle: 'Construction',
    badge: 'CO-OP · NO PvP',
    description: 'Team up on timed blueprint contracts using haulers and cranes to earn Cash & Builder Rep.',
    accentHex: '#f59e0b',
    combat: false,
  },
  {
    id: 'tycoon',
    title: 'Bloodline Entrepreneur',
    shortTitle: 'Bloodline Biz',
    badge: 'WEALTH · SIM',
    description: 'Scan markets, run the 50/30/20 Vault, scale startups, and build a global Bloodline conglomerate.',
    accentHex: '#10b981',
    combat: false,
  },
  {
    id: 'explorer',
    title: 'City Explorer & Social Hangout',
    shortTitle: 'City Explorer',
    badge: 'PEACEFUL · DEFAULT',
    description: 'Relaxed open-world driving, stunts, treasure chests, and squad socializing with PvP disabled.',
    accentHex: '#38bdf8',
    combat: false,
  },
  {
    id: 'arena',
    title: 'Tactical Action Arena (Optional)',
    shortTitle: 'Action Arena',
    badge: 'OPT-IN COMBAT',
    description: 'Dedicated opt-in combat, wanted patrol, and competitive co-op mission arena.',
    accentHex: '#f43f5e',
    combat: true,
  },
];

export const WORLD_GENRE_META: Record<
  WorldGenre,
  { label: string; color: string; rules: string }
> = {
  obby: {
    label: 'Neon Obby Chaos',
    color: '#22d3ee',
    rules: 'Leap moving parkour blocks, dodge lava floors, and dive into the Trophy Portal!',
  },
  stunt: {
    label: 'Mega Ramp Car Jump',
    color: '#f59e0b',
    rules: 'Blast off turbo boost ramps, thread laser hoops mid-air, and smash combos!',
  },
  tag: {
    label: 'Treasure Hunt Maze',
    color: '#a855f7',
    rules: 'Race through glowing neon arches, bounce pads, and secret checkpoints to win.',
  },
  hangout: {
    label: 'Chill Hangout Plaza',
    color: '#10b981',
    rules: 'Vibrant car-meet plaza with neon arches, bounce pads, emotes, and zero PvP.',
  },
};

export const WORLD_PIECE_CATALOG: Array<{
  type: WorldPieceType;
  label: string;
  color: string;
  costLabel: string;
}> = [
  { type: 'speed_pad', label: 'Turbo Boost Ramp', color: '#f59e0b', costLabel: 'Turbo' },
  { type: 'bounce_pad', label: 'Mega Bounce Pad', color: '#a855f7', costLabel: 'Launch' },
  { type: 'moving_block', label: 'Moving Block', color: '#06b6d4', costLabel: 'Parkour' },
  { type: 'laser_hoop', label: 'Laser Hoop', color: '#f43f5e', costLabel: 'Combo' },
  { type: 'lava_floor', label: 'Lava Floor', color: '#ef4444', costLabel: 'Hazard' },
  { type: 'trophy_portal', label: 'Trophy Portal', color: '#eab308', costLabel: 'Finish' },
  { type: 'ramp', label: 'Stunt Ramp', color: '#0ea5e9', costLabel: 'Track' },
  { type: 'platform', label: 'Obby Pad', color: '#22d3ee', costLabel: 'Parkour' },
  { type: 'checkpoint', label: 'Checkpoint', color: '#38bdf8', costLabel: 'Race' },
  { type: 'block', label: 'Mod Block', color: '#334155', costLabel: 'Structure' },
  { type: 'scenery_tree', label: 'City Tree', color: '#22c55e', costLabel: 'Scenery' },
  { type: 'scenery_arch', label: 'Neon Arch', color: '#ec4899', costLabel: 'Scenery' },
  { type: 'goal_portal', label: 'Goal Portal', color: '#10b981', costLabel: 'Finish' },
];

export const SEEDED_COMMUNITY_WORLDS: CommunityWorld[] = [
  {
    id: 'skyline_obby_01',
    title: 'Neon Obby Chaos',
    description: 'Leap across moving neon blocks over glowing lava floors, hit Mega Bounce Pads, and claim the Trophy Portal!',
    genre: 'obby',
    creatorUid: 'seed_aria',
    creatorName: 'ARIA_BUILDS',
    entryFee: 0,
    entryCurrency: 'free',
    tipJarEnabled: true,
    activePlayers: 6,
    plays: 1420,
    revenueEarned: 8650,
    createdAt: 1735000000000,
    featured: true,
    pieces: [
      { id: 's1_1', type: 'platform', x: 0, y: 0.4, z: -12, rotY: 0, color: '#22d3ee' },
      { id: 's1_2', type: 'lava_floor', x: 0, y: 0.05, z: -19, rotY: 0, color: '#ef4444' },
      { id: 's1_3', type: 'moving_block', x: 0, y: 1.4, z: -19, rotY: 0, color: '#06b6d4' },
      { id: 's1_4', type: 'bounce_pad', x: 0, y: 0.4, z: -26, rotY: 0, color: '#a855f7' },
      { id: 's1_5', type: 'laser_hoop', x: 0, y: 3.4, z: -31, rotY: 0, color: '#f43f5e' },
      { id: 's1_6', type: 'platform', x: 0, y: 2.2, z: -36, rotY: 0, color: '#38bdf8' },
      { id: 's1_7', type: 'moving_block', x: 3, y: 2.6, z: -43, rotY: 0, color: '#06b6d4' },
      { id: 's1_8', type: 'trophy_portal', x: 0, y: 2.2, z: -50, rotY: 0, color: '#eab308' },
    ],
  },
  {
    id: 'turbo_ridge_02',
    title: 'Mega Ramp Car Jump',
    description: 'High-speed Turbo Boost Ramps engineered to launch supercars straight through mid-air Laser Hoops!',
    genre: 'stunt',
    creatorUid: 'seed_vex',
    creatorName: 'VEX_MOTORS',
    entryFee: 100,
    entryCurrency: 'cash',
    tipJarEnabled: true,
    activePlayers: 5,
    plays: 980,
    revenueEarned: 14200,
    createdAt: 1735100000000,
    featured: true,
    pieces: [
      { id: 's2_1', type: 'speed_pad', x: 0, y: 0.1, z: -14, rotY: 0, color: '#f59e0b' },
      { id: 's2_2', type: 'ramp', x: 0, y: 0.1, z: -22, rotY: 0, color: '#0ea5e9' },
      { id: 's2_3', type: 'laser_hoop', x: 0, y: 3.2, z: -29, rotY: 0, color: '#f43f5e' },
      { id: 's2_4', type: 'checkpoint', x: 0, y: 0.1, z: -37, rotY: 0, color: '#38bdf8' },
      { id: 's2_5', type: 'speed_pad', x: 0, y: 0.1, z: -44, rotY: 0, color: '#f59e0b' },
      { id: 's2_6', type: 'laser_hoop', x: 0, y: 2.8, z: -51, rotY: 0, color: '#f43f5e' },
      { id: 's2_7', type: 'trophy_portal', x: 0, y: 0.1, z: -58, rotY: 0, color: '#eab308' },
    ],
  },
  {
    id: 'harbor_plaza_03',
    title: 'Chill Hangout Plaza',
    description: 'Tree-lined neon plaza for car meets, emotes, founder networking, and relaxing squad hangouts.',
    genre: 'hangout',
    creatorUid: 'seed_milo',
    creatorName: 'MILO_DESIGN',
    entryFee: 0,
    entryCurrency: 'free',
    tipJarEnabled: true,
    activePlayers: 7,
    plays: 2150,
    revenueEarned: 6400,
    createdAt: 1735200000000,
    featured: true,
    pieces: [
      { id: 's3_1', type: 'scenery_tree', x: -8, y: 0, z: -16, rotY: 0, color: '#22c55e' },
      { id: 's3_2', type: 'scenery_tree', x: 8, y: 0, z: -16, rotY: 0, color: '#22c55e' },
      { id: 's3_3', type: 'scenery_arch', x: 0, y: 0, z: -20, rotY: 0, color: '#ec4899' },
      { id: 's3_4', type: 'bounce_pad', x: -6, y: 0.1, z: -26, rotY: 0, color: '#a855f7' },
      { id: 's3_5', type: 'bounce_pad', x: 6, y: 0.1, z: -26, rotY: 0, color: '#a855f7' },
      { id: 's3_6', type: 'trophy_portal', x: 0, y: 0, z: -34, rotY: 0, color: '#eab308' },
    ],
  },
  {
    id: 'pulse_tag_04',
    title: 'Treasure Hunt Maze',
    description: 'Fast neon maze dodging lava tiles while chaining checkpoints and Laser Hoops to the Trophy Portal!',
    genre: 'tag',
    creatorUid: 'seed_kai',
    creatorName: 'KAI_CREATES',
    entryFee: 25,
    entryCurrency: 'bux',
    tipJarEnabled: true,
    activePlayers: 4,
    plays: 640,
    revenueEarned: 3900,
    createdAt: 1735300000000,
    pieces: [
      { id: 's4_1', type: 'scenery_arch', x: 0, y: 0, z: -12, rotY: 0, color: '#ec4899' },
      { id: 's4_2', type: 'block', x: -4, y: 0, z: -18, rotY: 0, color: '#334155' },
      { id: 's4_3', type: 'block', x: 4, y: 0, z: -18, rotY: 0, color: '#334155' },
      { id: 's4_4', type: 'lava_floor', x: 0, y: 0.05, z: -22, rotY: 0, color: '#ef4444' },
      { id: 's4_5', type: 'bounce_pad', x: -6, y: 0.1, z: -22, rotY: 0, color: '#a855f7' },
      { id: 's4_6', type: 'checkpoint', x: 0, y: 0.1, z: -29, rotY: 0, color: '#38bdf8' },
      { id: 's4_7', type: 'laser_hoop', x: 0, y: 2.2, z: -35, rotY: 0, color: '#f43f5e' },
      { id: 's4_8', type: 'trophy_portal', x: 0, y: 0.1, z: -42, rotY: 0, color: '#eab308' },
    ],
  },
];

export const CONSTRUCTION_PHASE_ORDER: ConstructionPhase[] = [
  'foundation',
  'beams',
  'panels',
  'roof',
];

export const CONSTRUCTION_PHASE_META: Record<
  ConstructionPhase,
  { label: string; toolLabel: string; color: string; desc: string }
> = {
  foundation: {
    label: 'Foundation Concrete',
    toolLabel: 'Pour Concrete Batch',
    color: '#94a3b8',
    desc: 'Level the holographic pad and lock rebar anchors.',
  },
  beams: {
    label: 'Steel Beam Frame',
    toolLabel: 'Hoist Steel Beam',
    color: '#f59e0b',
    desc: 'Operate the crane hook to snap primary load beams.',
  },
  panels: {
    label: 'Glass Curtain Panels',
    toolLabel: 'Fit Solar Glass Panel',
    color: '#38bdf8',
    desc: 'Install insulated exterior facade panels in sequence.',
  },
  roof: {
    label: 'Roof & Spire Assembly',
    toolLabel: 'Lock Roof Module',
    color: '#10b981',
    desc: 'Seal the deck, mount HVAC/solar arrays, and pass inspection.',
  },
};

export const CONSTRUCTION_CONTRACTS: ConstructionContract[] = [
  {
    id: 'eco_tower',
    title: 'Eco-Tower Frame',
    client: 'City Green Initiative',
    difficulty: 'Standard',
    timeLimitSec: 95,
    totalCash: 2400,
    totalBux: 60,
    reputationGain: 120,
    phaseTargets: { foundation: 3, beams: 4, panels: 4, roof: 2 },
    accentHex: '#10b981',
    summary: 'Assemble a low-carbon residential core with timber-hybrid beams and solar glazing.',
  },
  {
    id: 'suspension_bridge',
    title: 'Suspension Bridge',
    client: 'Harbor Transit Dept.',
    difficulty: 'Skilled',
    timeLimitSec: 110,
    totalCash: 3600,
    totalBux: 90,
    reputationGain: 190,
    phaseTargets: { foundation: 4, beams: 5, panels: 4, roof: 3 },
    accentHex: '#f59e0b',
    summary: 'Span the bay with reinforced pylons, tensioned deck trusses, and safety glass rails.',
  },
  {
    id: 'solar_campus',
    title: 'Solar Tech Campus',
    client: 'Skyline Founders Group',
    difficulty: 'Skilled',
    timeLimitSec: 120,
    totalCash: 4500,
    totalBux: 115,
    reputationGain: 240,
    phaseTargets: { foundation: 4, beams: 5, panels: 6, roof: 4 },
    accentHex: '#38bdf8',
    summary: 'Build an innovation hub featuring atrium curtain walls and full rooftop photovoltaic arrays.',
  },
  {
    id: 'neon_arena',
    title: 'Neon Arena',
    client: 'NEXORA Civic Board',
    difficulty: 'Master',
    timeLimitSec: 135,
    totalCash: 6200,
    totalBux: 160,
    reputationGain: 340,
    phaseTargets: { foundation: 5, beams: 6, panels: 6, roof: 5 },
    accentHex: '#a855f7',
    summary: 'Erect the city flagship events dome with mega-trusses, LED facade panels, and acoustic roof.',
  },
];

export const BUSINESS_DISTRICTS: Array<{
  id: CityDistrictId;
  name: string;
  demand: number; // 1-100
  footTraffic: number; // 1-100
  competition: number; // 1-100 (lower is easier)
  leaseCost: number;
  bestFor: BusinessNicheId;
  insight: string;
}> = [
  {
    id: 'downtown',
    name: 'Downtown Core',
    demand: 88,
    footTraffic: 94,
    competition: 76,
    leaseCost: 1200,
    bestFor: 'hospitality',
    insight: 'Massive daily foot traffic makes high-margin dining and entertainment thrive, though rent is steep.',
  },
  {
    id: 'tech_park',
    name: 'Tech Innovation Park',
    demand: 92,
    footTraffic: 72,
    competition: 64,
    leaseCost: 1500,
    bestFor: 'tech_ai',
    insight: 'Strong talent pool and enterprise buyers reward heavy R&D investment and software quality.',
  },
  {
    id: 'harbor',
    name: 'Harbor Logistics Zone',
    demand: 82,
    footTraffic: 60,
    competition: 42,
    leaseCost: 900,
    bestFor: 'global_logistics',
    insight: 'Low competition and port proximity keep shipping margins predictable for new founders.',
  },
  {
    id: 'skyline',
    name: 'Skyline Auto Row',
    demand: 85,
    footTraffic: 78,
    competition: 58,
    leaseCost: 1300,
    bestFor: 'ev_motors',
    insight: 'Affluent commuters love custom EVs, performance tuning, and fast-charging hubs.',
  },
  {
    id: 'plaza',
    name: 'Central Civic Plaza',
    demand: 79,
    footTraffic: 84,
    competition: 48,
    leaseCost: 1000,
    bestFor: 'green_construction',
    insight: 'Steady municipal contracts create reliable recurring demand for sustainable builders.',
  },
];

export const BUSINESS_NICHES: Array<{
  id: BusinessNicheId;
  name: string;
  startupCapital: number;
  baseUnitCost: number;
  recommendedPrice: number;
  baseDemandUnits: number;
  accentHex: string;
  lesson: string;
}> = [
  {
    id: 'tech_ai',
    name: 'Tech & AI Lab',
    startupCapital: 1200,
    baseUnitCost: 42,
    recommendedPrice: 95,
    baseDemandUnits: 14,
    accentHex: '#22d3ee',
    lesson: 'High gross margins come from R&D moats—investing early in quality unlocks premium pricing power.',
  },
  {
    id: 'ev_motors',
    name: 'EV Motors & Garage',
    startupCapital: 1400,
    baseUnitCost: 110,
    recommendedPrice: 210,
    baseDemandUnits: 9,
    accentHex: '#f59e0b',
    lesson: 'Capital-intensive products need smart inventory control and strong brand marketing.',
  },
  {
    id: 'green_construction',
    name: 'Green Construction Firm',
    startupCapital: 1000,
    baseUnitCost: 75,
    recommendedPrice: 145,
    baseDemandUnits: 11,
    accentHex: '#10b981',
    lesson: 'Reliable city contracts smooth out cash flow and pair naturally with your Builder Reputation.',
  },
  {
    id: 'hospitality',
    name: 'Hospitality & Entertainment',
    startupCapital: 900,
    baseUnitCost: 26,
    recommendedPrice: 58,
    baseDemandUnits: 22,
    accentHex: '#ec4899',
    lesson: 'High customer volume multiplies revenue quickly—well-trained staff protect guest satisfaction.',
  },
  {
    id: 'global_logistics',
    name: 'Global Logistics',
    startupCapital: 1100,
    baseUnitCost: 34,
    recommendedPrice: 68,
    baseDemandUnits: 18,
    accentHex: '#38bdf8',
    lesson: 'Scale economies lower unit cost per branch as your delivery network expands across districts.',
  },
];

export const RIVAL_COMPANIES: Array<{
  id: string;
  name: string;
  industry: string;
  acquisitionCost: number;
  passiveCashBonus: number;
  passiveBuxBonus: number;
}> = [
  {
    id: 'rival_nova_chips',
    name: 'Nova Circuits Co.',
    industry: 'Semiconductors',
    acquisitionCost: 3500,
    passiveCashBonus: 420,
    passiveBuxBonus: 18,
  },
  {
    id: 'rival_harbor_freight',
    name: 'Bayline Freight',
    industry: 'Port Shipping',
    acquisitionCost: 4800,
    passiveCashBonus: 580,
    passiveBuxBonus: 24,
  },
  {
    id: 'rival_solar_grid',
    name: 'HelioGrid Energy',
    industry: 'Renewables',
    acquisitionCost: 6500,
    passiveCashBonus: 800,
    passiveBuxBonus: 36,
  },
  {
    id: 'rival_apex_suites',
    name: 'Horizon Hospitality',
    industry: 'Resorts & Plazas',
    acquisitionCost: 8200,
    passiveCashBonus: 1050,
    passiveBuxBonus: 50,
  },
];

export const CONSTRUCTION_VEHICLES: Array<{
  id: 'hauler' | 'crane' | 'bulldozer';
  name: string;
  tagline: string;
  accentHex: string;
  speedStat: number;
  smashStat: number;
  liftStat: number;
  bonusLabel: string;
}> = [
  {
    id: 'hauler',
    name: 'Turbo Flatbed Hauler',
    tagline: 'Blasts material crates over city ramps at lightning speed.',
    accentHex: '#f59e0b',
    speedStat: 96,
    smashStat: 62,
    liftStat: 70,
    bonusLabel: '+35% Crate Race Speed',
  },
  {
    id: 'crane',
    name: 'Neon Crane Truck',
    tagline: 'Supercharges the Holo-Builder Beam to snap steel beams fast.',
    accentHex: '#22d3ee',
    speedStat: 74,
    smashStat: 68,
    liftStat: 98,
    bonusLabel: '+40% Holo-Beam Combo',
  },
  {
    id: 'bulldozer',
    name: 'Titan Bulldozer',
    tagline: 'Smashes concrete rubble stacks in half the hits for mega Cash.',
    accentHex: '#10b981',
    speedStat: 64,
    smashStat: 99,
    liftStat: 76,
    bonusLabel: '2x Rubble Smash Power',
  },
];

export const SKYSCRAPERS: Array<{
  id: string;
  name: string;
  district: string;
  cost: number;
  dividendCash: number;
  dividendBux: number;
  accentHex: string;
}> = [
  {
    id: 'tower_aurora',
    name: 'Aurora Heights Spire',
    district: 'Downtown Core',
    cost: 4000,
    dividendCash: 450,
    dividendBux: 20,
    accentHex: '#22d3ee',
  },
  {
    id: 'tower_solaris',
    name: 'Solaris Tech Exchange',
    district: 'Tech Park',
    cost: 6500,
    dividendCash: 760,
    dividendBux: 32,
    accentHex: '#10b981',
  },
  {
    id: 'tower_apex',
    name: 'Crown Plaza Residences',
    district: 'Skyline Row',
    cost: 9000,
    dividendCash: 1080,
    dividendBux: 45,
    accentHex: '#f59e0b',
  },
  {
    id: 'tower_legacy',
    name: 'Bloodline Reserve Tower',
    district: 'Civic Plaza',
    cost: 12500,
    dividendCash: 1550,
    dividendBux: 68,
    accentHex: '#eab308',
  },
];

export const MENTOR_TIPS: Record<string, string> = {
  research: 'Bloodline Mentor: Smart founders check demand and competition BEFORE spending a single dollar!',
  vault: 'Bloodline Mentor: Pay yourself first — 20% in the Vault compounds while you sleep!',
  startup: 'Bloodline Mentor: Profit equals Cash In minus Expenses — price smart so customers keep flocking in!',
  rd: 'Bloodline Mentor: Reinvesting into R&D doubles quality so buyers happily pay premium prices!',
  conglomerate: 'Bloodline Mentor: Real wealth comes from owning buildings and businesses that pay dividends forever!',
  construction: 'Bloodline Mentor: Teamwork multiplies speed — smash rubble, race crates, and lock that Holo-Beam!',
};

export const CEO_QUIZZES: Array<{
  id: string;
  milestone: string;
  question: string;
  options: string[];
  correctIndex: number;
  rewardCash: number;
  rewardBux: number;
  rewardXp: number;
  explanation: string;
}> = [
  {
    id: 'quiz_demand',
    milestone: 'Market Research Complete',
    question: 'Which city block gives a brand-new shop the best head start?',
    options: [
      'High foot traffic with low competition',
      'Empty street nobody visits',
      'Block with 20 identical rivals',
    ],
    correctIndex: 0,
    rewardCash: 450,
    rewardBux: 30,
    rewardXp: 160,
    explanation: 'Lots of customers and fewer rivals means faster sales and stronger profits!',
  },
  {
    id: 'quiz_profit',
    milestone: 'First Startup Launched',
    question: 'Your shop makes $1,000 today but costs $700 to run — what is your real profit?',
    options: ['$1,700', '$300', '$700'],
    correctIndex: 1,
    rewardCash: 600,
    rewardBux: 35,
    rewardXp: 180,
    explanation: 'Profit is always what stays AFTER you subtract costs ($1,000 - $700 = $300).',
  },
  {
    id: 'quiz_vault',
    milestone: '50/30/20 Smart Split Activated',
    question: 'Why do smart CEOs send 20% of their money into the Bloodline Vault?',
    options: [
      'So compound interest grows it automatically over time',
      'To hide it under a mattress forever',
      'So it disappears after 30 seconds',
    ],
    correctIndex: 0,
    rewardCash: 500,
    rewardBux: 40,
    rewardXp: 200,
    explanation: 'Paying yourself first lets interest earn more interest — money working for YOU!',
  },
  {
    id: 'quiz_rd',
    milestone: 'R&D Quality Upgraded',
    question: 'What happens when you reinvest profits into R&D and better quality?',
    options: [
      'Customers love it more and you can charge fair premium prices',
      'Your product breaks faster',
      'Nobody ever buys from you again',
    ],
    correctIndex: 0,
    rewardCash: 750,
    rewardBux: 45,
    rewardXp: 220,
    explanation: 'Better products win loyal fans and create stronger profit margins.',
  },
  {
    id: 'quiz_legacy',
    milestone: 'Conglomerate Milestone',
    question: 'How does owning skyscrapers and partner companies build generational wealth?',
    options: [
      'They pay ongoing dividends even when you are not clocking in',
      'They only look cool from the street',
      'They charge you extra fees with zero return',
    ],
    correctIndex: 0,
    rewardCash: 1000,
    rewardBux: 65,
    rewardXp: 300,
    explanation: 'Income-producing assets keep creating Cash and opportunities for your whole bloodline!',
  },
];

export const DEFAULT_BUSINESS_STATE: BusinessState = {
  stage: 1,
  companyName: 'New Venture Inc.',
  niche: null,
  district: null,
  scoutedDistricts: [],
  storefrontLeased: false,
  unitPrice: 80,
  staffCount: 2,
  staffTrainingLevel: 1,
  rdLevel: 1,
  marketingLevel: 1,
  branchCount: 1,
  contractsFulfilled: 0,
  acquiredRivals: [],
  mergedPartners: [],
  executiveHqUnlocked: false,
  executiveFleetUnlocked: false,
  lifetimeProfit: 0,
  lastMarginPct: 0,
  lastDividendClaimAt: null,
  cyclesCompleted: 0,
  conglomerateName: 'Skyline Holdings Group',
  growthPoolCash: 600,
  lifestylePoolCash: 0,
  bloodlineVaultCash: 500,
  smartSplitEnabled: true,
  vaultLastTickAt: Date.now(),
  answeredQuizzes: [],
  starterVehicleCart: null,
  ownedSkyscrapers: [],
  mentorTipsSeen: [],
};
