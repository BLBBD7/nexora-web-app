import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BARREL_MODS,
  DEFAULT_DIPLOMACY,
  DEFAULT_VEHICLE_TUNING,
  DEFAULT_WEAPON_LOADOUT,
  MAG_MODS,
  MISSIONS,
  SCOPE_MODS,
  SQUAD_BOT_PRESETS,
  TEAMS_META,
  WEAPON_CATALOG,
} from '../data/catalog';
import type { RoomMissionSyncPayload, RoomPlayerSyncPayload } from '../services/firebaseClient';
import type {
  AvatarSettings,
  BuildPieceType,
  DiplomacyStance,
  EmoteId,
  EngineCallbacks,
  ExperienceMode,
  ExplorerGadget,
  FloatingPopup,
  FloatingTag,
  GraphicsQuality,
  MissionId,
  PlayMode,
  PlayStyleMode,
  PortalMode,
  RadarBlip,
  SocialBadge,
  SquadMemberHud,
  StreamPlatform,
  TeamId,
  TimeOfDay,
  VehicleTuning,
  WeaponId,
  WorldPiece,
  WorldPieceType,
  WeaponLoadout,
} from '../types/game';
import { SoundEngine } from './audio';
import { animateAvatarRig, buildAvatarRig, type AvatarRig } from './avatarBuilder';
import { createProceduralTextures, type ProceduralTextures } from './textures';

interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

interface RampSurface {
  cx: number;
  cz: number;
  width: number;
  length: number;
  height: number;
  yaw: number; // direction climbing UP
}

interface CrateEntity {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  hp: number;
  alive: boolean;
  respawnTimer: number;
}

interface ChestEntity {
  id: string;
  mesh: THREE.Group;
  lid: THREE.Mesh;
  beacon: THREE.Mesh;
  x: number;
  z: number;
  opened: boolean;
  respawnTimer: number;
}

interface CarEntity {
  id: string;
  mesh: THREE.Group;
  bodyMaterials: THREE.MeshPhysicalMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  brakeLightMat: THREE.MeshBasicMaterial;
  underGlowPoolMat: THREE.MeshBasicMaterial;
  wheels: THREE.Object3D[];
  frontWheels: THREE.Object3D[];
  nitroMesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  airTime: number;
  wasAirborne: boolean;
  driftTimer: number;
  driftCharge: number;
  bodyRoll: number;
  bodyPitch: number;
  wasDrifting: boolean;
  wasBoosting: boolean;
}

interface DroneEntity {
  id: string;
  mesh: THREE.Group;
  rotors: THREE.Mesh[];
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
  kind: 'patrol' | 'swarm' | 'arena' | 'escort';
}

interface Projectile {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromEnemy: boolean;
  owner: 'player' | 'enemy' | 'ally' | 'hostile_bot';
  damage: number;
  pierce: number;
  colorHex: number;
  trailAccum: number;
  isUtility?: boolean;
  isPulse?: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
}

interface ShellCasing {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  life: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface StuntTargetEntity {
  id: string;
  mesh: THREE.Group;
  core: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  baseY: number;
  phase: number;
  alive: boolean;
  respawnTimer: number;
  colorHex: number;
}

interface PaintSplat {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  scale0: number;
}

interface SecretCollectible {
  id: string;
  kind: 'shard' | 'sky_ring' | 'alley_chest';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseY: number;
  phase: number;
  found: boolean;
}

interface BillboardEntry {
  mesh: THREE.Mesh;
  baseEmissive: number;
  phase: number;
}

interface BuildPieceEntity {
  id: string;
  type: BuildPieceType;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface SquadBot {
  id: string;
  gamertag: string;
  rig: AvatarRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  shield: number;
  team: TeamId;
  accentColor: string;
  fireTimer: number;
  offsetAngle: number;
  status: string;
  alive: boolean;
  respawnTimer: number;
  ridingWithPlayer: boolean;
  coverPhase: number;
  buildCooldown: number;
  scoutCooldown: number;
}

interface RemotePlayerEntity {
  uid: string;
  gamertag: string;
  rig: AvatarRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  hp: number;
  shield: number;
  team: TeamId;
  accentColor: string;
  inVehicle: boolean;
  socialBadge?: SocialBadge;
  isLive?: boolean;
  streamPlatform?: StreamPlatform;
  playStyle?: PlayStyleMode;
  lastSeen: number;
}

interface ObbyPlatform {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  w: number;
  d: number;
  h: number;
  moving?: { axis: 'x' | 'z'; amp: number; speed: number; phase: number };
  checkpointIndex?: number;
  isFinish?: boolean;
}

interface PortalEntity {
  id: 'obby' | 'arena';
  label: string;
  subLabel: string;
  x: number;
  z: number;
  color: number;
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
}

interface ConvoyEntity {
  active: boolean;
  mesh: THREE.Group;
  hp: number;
  maxHp: number;
  pathIndex: number;
  progress: number;
  x: number;
  z: number;
  yaw: number;
}

interface WorldPopup {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

const CITY_HALF = 140;
const WORLD_LIMIT = 155;
const _tmpVec = new THREE.Vector3();

const CONVOY_WAYPOINTS = [
  new THREE.Vector2(-52, -52),
  new THREE.Vector2(52, -52),
  new THREE.Vector2(52, 52),
  new THREE.Vector2(-52, 52),
];

const EXTRACTION_NODES = [
  new THREE.Vector2(0, -52),
  new THREE.Vector2(52, -38),
  new THREE.Vector2(52, 42),
  new THREE.Vector2(-12, 52),
  new THREE.Vector2(-52, 18),
];

const TIME_PRESETS: Record<
  TimeOfDay,
  {
    bg: number;
    fog: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    windowEmissive: number;
    exposure: number;
  }
> = {
  day: {
    bg: 0x7cb8e8,
    fog: 0x93c5ea,
    fogDensity: 0.0042,
    sunColor: 0xfff3d6,
    sunIntensity: 2.0,
    sunPos: [80, 120, 60],
    hemiSky: 0xbae6fd,
    hemiGround: 0x475569,
    hemiIntensity: 1.0,
    windowEmissive: 0.28,
    exposure: 1.05,
  },
  sunset: {
    bg: 0x2c1b3d,
    fog: 0x4a2545,
    fogDensity: 0.0052,
    sunColor: 0xff8c52,
    sunIntensity: 1.85,
    sunPos: [-90, 42, -70],
    hemiSky: 0xfb923c,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.85,
    windowEmissive: 0.72,
    exposure: 1.08,
  },
  night: {
    bg: 0x070b18,
    fog: 0x0c1328,
    fogDensity: 0.006,
    sunColor: 0x93c5fd,
    sunIntensity: 0.95,
    sunPos: [40, 95, 40],
    hemiSky: 0x1e3a8a,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.85,
    windowEmissive: 1.15,
    exposure: 1.15,
  },
};

export class CityEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public audio = new SoundEngine();

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextures;
  private pmremGenerator: THREE.PMREMGenerator;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private buildingMaterials: THREE.MeshStandardMaterial[] = [];

  private colliders: BoxCollider[] = [];
  private ramps: RampSurface[] = [];
  private crates: CrateEntity[] = [];
  private chests: ChestEntity[] = [];
  private cars: CarEntity[] = [];
  private drones: DroneEntity[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private shells: ShellCasing[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private stuntTargets: StuntTargetEntity[] = [];
  private paintSplats: PaintSplat[] = [];
  private neonPaletteIdx = 0;
  private readonly neonPalette = [0x22d3ee, 0xf472b6, 0xfbbf24, 0x34d399, 0xa855f7, 0x38bdf8];
  private fxSplatGeo = new THREE.CircleGeometry(1.15, 12);
  private billboards: BillboardEntry[] = [];
  private helipadBeacons: THREE.Mesh[] = [];
  private builds: BuildPieceEntity[] = [];
  private squadBots: SquadBot[] = [];
  private remotePlayers = new Map<string, RemotePlayerEntity>();
  private portals: PortalEntity[] = [];
  private obbyPlatforms: ObbyPlatform[] = [];
  private obbyGroup = new THREE.Group();
  private obbyFinishMesh: THREE.Mesh | null = null;
  private arenaRingMesh: THREE.Mesh | null = null;
  private extractionGroup = new THREE.Group();
  private extractionNodes: THREE.Mesh[] = [];
  private extractionCaptured: boolean[] = [];
  private skidMarks: THREE.Mesh[] = [];
  private skidMarkIdx = 0;
  private popups: WorldPopup[] = [];

  private convoy: ConvoyEntity | null = null;

  private playerRig: AvatarRig;
  private playerShadow: THREE.Mesh;
  private muzzleFlashMesh: THREE.Mesh;
  private muzzleLight: THREE.PointLight;
  private muzzleFlashTimer = 0;
  private playerSettings: AvatarSettings;
  private buildColorHex = '#06b6d4';
  private wrapColors = { primary: '#0e7490', accent: '#22d3ee' };

  // Shared micro-geometries for FX performance
  private fxSparkGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private fxShellGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 6);
  private fxRingGeo = new THREE.RingGeometry(0.32, 0.56, 20);
  private fxTrailGeo = new THREE.SphereGeometry(0.11, 5, 5);

  // Build preview ghost
  private buildPreviewGroup = new THREE.Group();
  private buildPreviewWall: THREE.Mesh;
  private buildPreviewRamp: THREE.Mesh;
  private buildPreviewFloor: THREE.Mesh;

  // Game state
  private running = false;
  private paused = false;
  private mode: 'flyover' | 'playing' = 'flyover';
  private playMode: PlayMode = 'coop';
  private experienceMode: ExperienceMode = 'explorer';
  private playStyle: PlayStyleMode = 'peaceful';
  private activeGadget: ExplorerGadget = 'blaster';
  private grappleActive = false;
  private grappleTarget = new THREE.Vector3();
  private grappleNormal = new THREE.Vector3(0, 1, 0);
  private grappleTimer = 0;
  private grappleBeamMesh: THREE.Mesh | null = null;
  private grapplePulseRings: THREE.Mesh[] = [];
  private grappleAnchorSpark: THREE.Mesh | null = null;
  private grappleReticleGroup: THREE.Group | null = null;
  private grappleRaycaster = new THREE.Raycaster();
  private grappleSurfaces: THREE.Object3D[] = [];
  private grappleAimHit = new THREE.Vector3();
  private grappleAimNormal = new THREE.Vector3(0, 1, 0);
  private grappleHasLock = false;
  private grappleBeamStart = new THREE.Vector3();
  private grappleBeamDir = new THREE.Vector3();
  private grappleBeamUp = new THREE.Vector3(0, 1, 0);
  private grappleBeamQuat = new THREE.Quaternion();
  private grappleAimNdc = new THREE.Vector2(0, 0);
  private grappleWasActiveAtArrival = false;
  private grappleTargetIsRoof = false;
  private orientationResizeTimer: number | null = null;
  private secrets: SecretCollectible[] = [];
  private secretsFoundCount = 0;
  private explorerBonusAwarded = false;
  private customWorldGroup = new THREE.Group();
  private customWorldPieces: WorldPiece[] = [];
  private customWorldTitle = '';
  private customWorldTriggeredCheckpoints = new Set<string>();
  private customWorldAnimatedNodes: Array<{
    id: string;
    type: WorldPieceType;
    obj: THREE.Object3D;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
  }> = [];
  private customWorldGoalCooldown = 0;
  private customWorldPadCooldown = 0;
  private customWorldHoopCombo = 0;
  private customWorldLavaCooldown = 0;
  private playerTeam: TeamId = 'alpha';
  private diplomacy: Record<TeamId, DiplomacyStance> = { ...DEFAULT_DIPLOMACY };
  private timeOfDay: TimeOfDay = 'night';
  private time = 0;
  private lastTs = 0;
  private rafId = 0;
  private hudEmitAccum = 0;

  // Player kinematics
  private px = 0;
  private py = 0;
  private pz = 16;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private pyaw = Math.PI;
  private grounded = true;
  private health = 100;
  private maxHealth = 100;
  private shield = 50;
  private maxShield = 100;
  private materials = 150;
  private cash = 2500;
  private cityBux = 650;
  private xp = 0;
  private level = 1;
  private fireCooldown = 0;
  private respawning = false;
  private respawnTimer = 0;

  // 3-Weapon Loadout & ADS state
  private activeWeapon: WeaponId = 'rifle';
  private weaponLoadout: WeaponLoadout = {
    rifle: { ...DEFAULT_WEAPON_LOADOUT.rifle },
    shotgun: { ...DEFAULT_WEAPON_LOADOUT.shotgun },
    sniper: { ...DEFAULT_WEAPON_LOADOUT.sniper },
  };
  private ammoMap: Record<WeaponId, number> = {
    rifle: WEAPON_CATALOG.rifle.baseMag,
    shotgun: WEAPON_CATALOG.shotgun.baseMag,
    sniper: WEAPON_CATALOG.sniper.baseMag,
  };
  private reloading = false;
  private reloadTimer = 0;
  private aiming = false;
  private touchAim = false;
  private crosshairBloom = 0;
  private recoilKick = 0;
  private shieldCrackFlash = 0;
  private hitMarkerFlash = 0;
  private hitMarkerCrit = false;
  private playerStrafeTilt = 0;
  private allyBuildGlobalCooldown = 0;

  // Vehicle state
  private activeCar: CarEntity | null = null;
  private boostCharge = 100;
  private vehicleTuning: VehicleTuning = { ...DEFAULT_VEHICLE_TUNING, unlockedUnderglows: [...DEFAULT_VEHICLE_TUNING.unlockedUnderglows] };
  private stuntBanner: string | null = null;
  private stuntBannerTimer = 0;

  // Wanted state
  private wantedHeat = 0;
  private wantedStars = 0;
  private wantedCooldown = 0;
  private droneSpawnTimer = 0;

  // Build state
  private buildMode = false;
  private buildPiece: BuildPieceType = 'wall';

  // Emote state
  private activeEmote: EmoteId | null = null;
  private emoteTimer = 0;

  // Portal Mini-Games
  private portalMode: PortalMode = 'none';
  private obbyTimer = 0;
  private obbyCheckpoint = 0;
  private obbyRespawn = new THREE.Vector3(0, 12, -24);
  private arenaWave = 1;
  private arenaScore = 0;
  private arenaCenter = new THREE.Vector3(78, 0, -24);

  // Mission state
  private activeMission: MissionId | null = null;
  private missionProgress = 0;
  private missionTarget = 0;
  private missionTimer = 0;
  private missionRunId = '';
  private completedMissionRuns = new Set<string>();
  private lastVictoryMissionSync: RoomMissionSyncPayload | null = null;
  private missionElapsed = 0;

  // Camera
  private camYaw = 0;
  private camPitch = 0.34;
  private camPos = new THREE.Vector3(0, 18, 40);
  private camTarget = new THREE.Vector3(0, 2, 0);
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input & Quality state
  private keys = new Set<string>();
  private mouseDown = false;
  private touchMove = { x: 0, y: 0 };
  private touchSprint = false;
  private touchDrift = false;
  private touchBoost = false;
  private graphicsQuality: GraphicsQuality = 'high';

  // Bound handlers
  private handleResizeBound: () => void;
  private handleOrientationChangeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleContextMenuBound: (e: Event) => void;
  private handleWheelBound: (e: WheelEvent) => void;
  private handlePointerLockChangeBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    initialAvatar: AvatarSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.playerSettings = { ...initialAvatar };

    this.isSoftwareGl = (() => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(
      60,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      520,
    );

    this.textures = createProceduralTextures(this.renderer);

    // Three-point outdoor lighting rig
    this.sunLight = new THREE.DirectionalLight(0x93c5fd, 1.0);
    this.sunLight.position.set(45, 95, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const sd = 85;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x1e3a8a, 0x0f172a, 0.85);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    this.rimLight.position.set(-70, 50, -70);
    this.scene.add(this.rimLight);

    // Build city world
    this.buildWorld();
    this.scene.add(this.customWorldGroup);

    // Player Avatar + contact shadow
    this.playerRig = buildAvatarRig(this.playerSettings, this.textures.toonGradient);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.scene.add(this.playerRig.root);

    this.playerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      }),
    );
    this.playerShadow.rotation.x = -Math.PI * 0.5;
    this.playerShadow.position.set(this.px, 0.06, this.pz);
    this.scene.add(this.playerShadow);

    // Build mode preview holograms
    const previewMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.42,
      wireframe: false,
      depthWrite: false,
    });
    this.buildPreviewWall = new THREE.Mesh(new THREE.BoxGeometry(5, 3.8, 0.35), previewMat);
    this.buildPreviewWall.position.y = 1.9;
    this.buildPreviewRamp = new THREE.Mesh(new THREE.BoxGeometry(5, 0.32, 6), previewMat.clone());
    this.buildPreviewRamp.rotation.x = -0.58;
    this.buildPreviewRamp.position.y = 1.65;
    this.buildPreviewFloor = new THREE.Mesh(new THREE.BoxGeometry(5, 0.28, 5), previewMat.clone());
    this.buildPreviewFloor.position.y = 0.14;
    this.buildPreviewGroup.add(this.buildPreviewWall, this.buildPreviewRamp, this.buildPreviewFloor);
    this.buildPreviewGroup.visible = false;
    this.scene.add(this.buildPreviewGroup);

    // Muzzle flash sprite mesh + dynamic PointLight illuminating nearby walls
    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff7cc, transparent: true, opacity: 0.96 }),
    );
    this.muzzleFlashMesh.visible = false;
    this.scene.add(this.muzzleFlashMesh);

    this.muzzleLight = new THREE.PointLight(0x38bdf8, 0, 20, 1.8);
    this.scene.add(this.muzzleLight);

    this.setTimeOfDay('night');
    this.rebuildSquadBots();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore shader prewarm warning
      }
    }

    // Events
    this.handleResizeBound = this.handleResize.bind(this);
    this.handleOrientationChangeBound = this.handleOrientationChange.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleKeyUpBound = this.handleKeyUp.bind(this);
    this.handlePointerMoveBound = this.handlePointerMove.bind(this);
    this.handlePointerDownBound = this.handlePointerDown.bind(this);
    this.handlePointerUpBound = this.handlePointerUp.bind(this);
    this.handleContextMenuBound = (e: Event) => e.preventDefault();
    this.handleWheelBound = this.handleWheel.bind(this);
    this.handlePointerLockChangeBound = this.handlePointerLockChange.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
    };
    this.handleContextRestoredBound = () => {
      this.setTimeOfDay(this.timeOfDay);
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('orientationchange', this.handleOrientationChangeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    document.addEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMoveBound);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenuBound);
    this.renderer.domElement.addEventListener('wheel', this.handleWheelBound, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.startLoop();
  }

  private buildWorld(): void {
    // Extended horizon base ground (no boxed void!)
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 900),
      new THREE.MeshStandardMaterial({
        color: 0x161b26,
        roughness: 0.92,
        metalness: 0.04,
      }),
    );
    outerGround.rotation.x = -Math.PI * 0.5;
    outerGround.position.y = -0.05;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Reflective wet-asphalt city floor
    const cityFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(CITY_HALF * 2, CITY_HALF * 2),
      new THREE.MeshStandardMaterial({
        map: this.textures.asphalt,
        roughnessMap: this.textures.wetAsphaltRoughness,
        roughness: 0.56,
        metalness: 0.42,
      }),
    );
    cityFloor.rotation.x = -Math.PI * 0.5;
    cityFloor.receiveShadow = true;
    this.scene.add(cityFloor);

    // Main reflective wet-asphalt ring roads (north/south/east/west at ±52) + central cross avenue
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.roadStripe,
      roughnessMap: this.textures.wetAsphaltRoughness,
      roughness: 0.46,
      metalness: 0.48,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const addRoad = (x: number, z: number, len: number, horizontal: boolean) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(14, len), roadMat);
      road.rotation.x = -Math.PI * 0.5;
      if (horizontal) road.rotation.z = Math.PI * 0.5;
      road.position.set(x, 0.025, z);
      road.receiveShadow = true;
      this.scene.add(road);
    };
    addRoad(0, -52, 220, true);
    addRoad(0, 52, 220, true);
    addRoad(-52, 0, 220, false);
    addRoad(52, 0, 220, false);
    addRoad(0, 0, 118, false);
    addRoad(0, 0, 118, true);

    // Neon puddle reflection glow decals scattered across wet streets
    const puddleColors = [0x22d3ee, 0xec4899, 0xf59e0b, 0x38bdf8, 0x8b5cf6];
    const puddleCoords: Array<[number, number, number]> = [
      [-18, 0, 8.5], [18, 0, 8.5], [0, 24, 9.0], [0, -24, 9.0],
      [-52, -26, 9.5], [52, 26, 9.5], [-26, -52, 8.5], [26, 52, 8.5],
      [52, -52, 10], [-52, 52, 10], [28, -52, 7.5], [-28, 52, 7.5],
    ];
    puddleCoords.forEach(([px, pz, sz], i) => {
      const puddle = new THREE.Mesh(
        new THREE.PlaneGeometry(sz, sz),
        new THREE.MeshBasicMaterial({
          map: this.textures.glowSprite,
          color: puddleColors[i % puddleColors.length],
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      puddle.rotation.x = -Math.PI * 0.5;
      puddle.position.set(px, 0.045, pz);
      this.scene.add(puddle);
    });

    // Central Plaza raised deck
    const plazaMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalk,
      roughness: 0.72,
      metalness: 0.15,
    });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(24, 25, 0.12, 32), plazaMat);
    plaza.position.set(0, 0.03, 0);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    const plazaRing = new THREE.Mesh(
      new THREE.TorusGeometry(19.5, 0.24, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 }),
    );
    plazaRing.rotation.x = Math.PI * 0.5;
    plazaRing.position.set(0, 0.12, 0);
    this.scene.add(plazaRing);

    // Center Monument Spire
    const monumentGroup = new THREE.Group();
    const basePed = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.6, 0.7, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 }),
    );
    basePed.position.y = 0.35;
    monumentGroup.add(basePed);
    const corePillar = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.6, 0),
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.9,
        metalness: 0.8,
        roughness: 0.18,
      }),
    );
    corePillar.position.y = 4.2;
    corePillar.name = 'plazaCrystal';
    monumentGroup.add(corePillar);
    monumentGroup.position.set(0, 0.08, 0);
    this.scene.add(monumentGroup);
    this.colliders.push({ minX: -3.2, maxX: 3.2, minZ: -3.2, maxZ: 3.2, maxY: 3 });

    // Sidewalk city blocks & multi-part skyscrapers
    const blockCoords: Array<[number, number, number, number]> = [
      // inner quadrant blocks (leaving central plaza & avenues open)
      [-28, -28, 22, 22],
      [28, -28, 22, 22],
      [-28, 28, 22, 22],
      [28, 28, 22, 22],
      // outer ring skyline blocks
      [-86, -86, 30, 30],
      [-32, -86, 28, 24],
      [32, -86, 28, 24],
      [86, -86, 30, 30],
      [-86, -32, 24, 28],
      [-86, 32, 24, 28],
      [86, 32, 24, 28],
      [-86, 86, 30, 30],
      [-32, 86, 28, 24],
      [32, 86, 28, 24],
      [86, 86, 30, 30],
    ];

    const trimColors = [0x06b6d4, 0xf59e0b, 0xef4444, 0x10b981, 0x8b5cf6];
    blockCoords.forEach(([bx, bz, bw, bd], idx) => {
      // Sidewalk pad
      const pad = new THREE.Mesh(new THREE.BoxGeometry(bw + 4, 0.18, bd + 4), plazaMat);
      pad.position.set(bx, 0.06, bz);
      pad.receiveShadow = true;
      this.scene.add(pad);

      // Primary Tower
      const h = idx < 4 ? 26 + (idx % 3) * 10 : 34 + (idx % 4) * 16;
      const texIdx = idx % this.textures.buildingWindows.length;
      const mat = new THREE.MeshStandardMaterial({
        map: this.textures.buildingWindows[texIdx],
        emissiveMap: this.textures.buildingEmissives[texIdx],
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.9,
        roughness: 0.45,
        metalness: 0.35,
      });
      this.buildingMaterials.push(mat);

      const tw = bw * 0.78;
      const td = bd * 0.78;
      const tower = new THREE.Group();
      tower.position.set(bx, 0.12, bz);

      const shaft = new THREE.Mesh(new THREE.BoxGeometry(tw, h, td), mat);
      shaft.position.y = h * 0.5;
      shaft.castShadow = !this.isSoftwareGl;
      shaft.receiveShadow = true;
      tower.add(shaft);
      this.grappleSurfaces.push(shaft);

      // Podium lobby base
      const lobby = new THREE.Mesh(
        new THREE.BoxGeometry(tw + 2.2, 4.2, td + 2.2),
        new THREE.MeshStandardMaterial({ color: 0x172033, roughness: 0.32, metalness: 0.55 }),
      );
      lobby.position.y = 2.1;
      lobby.receiveShadow = true;
      tower.add(lobby);
      this.grappleSurfaces.push(lobby);

      // Neon roof crown trim
      const trimHex = trimColors[idx % trimColors.length];
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(tw + 0.7, 0.85, td + 0.7),
        new THREE.MeshBasicMaterial({ color: trimHex }),
      );
      trim.position.y = h - 0.6;
      tower.add(trim);

      // Stepped upper penthouse OR rooftop Helipad on the 4 inner towers
      if (idx < 4) {
        const padMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(tw * 0.84, td * 0.84),
          new THREE.MeshBasicMaterial({ map: this.textures.helipad }),
        );
        padMesh.rotation.x = -Math.PI * 0.5;
        padMesh.position.y = h + 0.06;
        tower.add(padMesh);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          const beacon = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 8, 8),
            new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x22d3ee : 0xfbbf24 }),
          );
          beacon.position.set(sx * tw * 0.42, h + 0.25, sz * td * 0.42);
          tower.add(beacon);
          this.helipadBeacons.push(beacon);
        });
      } else {
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(tw * 0.56, 4.8, td * 0.56),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.48 }),
        );
        crown.position.y = h + 2.4;
        tower.add(crown);
        this.grappleSurfaces.push(crown);
      }

      // Animated Holographic Billboards facing the plaza & ring roads
      if (idx < 8 && this.textures.billboards.length > 0) {
        const bbTex = this.textures.billboards[idx % this.textures.billboards.length];
        const bbMat = new THREE.MeshBasicMaterial({
          map: bbTex,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        });
        const bbMesh = new THREE.Mesh(new THREE.PlaneGeometry(tw * 0.86, tw * 0.43), bbMat);
        const faceZ = bz >= 0 ? -td * 0.5 - 0.35 : td * 0.5 + 0.35;
        bbMesh.position.set(0, Math.min(h * 0.62, 16), faceZ);
        if (bz >= 0) bbMesh.rotation.y = Math.PI;
        tower.add(bbMesh);
        this.billboards.push({ mesh: bbMesh, baseEmissive: 0.88, phase: idx * 1.1 });
      }

      // Roof beacon spire on tall towers
      if (h >= 34) {
        const antenna = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.22, 9, 6),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 }),
        );
        antenna.position.y = h + 9.2;
        tower.add(antenna);
        const tip = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xef4444 }),
        );
        tip.position.y = h + 13.7;
        tower.add(tip);
        this.helipadBeacons.push(tip);
      }

      this.scene.add(tower);
      this.colliders.push({
        minX: bx - (tw + 2.2) * 0.5,
        maxX: bx + (tw + 2.2) * 0.5,
        minZ: bz - (td + 2.2) * 0.5,
        maxZ: bz + (td + 2.2) * 0.5,
        maxY: h + 0.5,
      });
    });

    // Distant silhouette horizon skyline (InstancedMesh for low draw calls)
    const distCount = 48;
    const distGeo = new THREE.BoxGeometry(1, 1, 1);
    const distMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.8,
      metalness: 0.2,
    });
    const distMesh = new THREE.InstancedMesh(distGeo, distMat, distCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < distCount; i += 1) {
      const a = (i / distCount) * Math.PI * 2;
      const r = 185 + (i % 4) * 24;
      const w = 16 + (i % 5) * 6;
      const d = 16 + ((i + 2) % 4) * 6;
      const h = 42 + ((i * 17) % 68);
      dummy.position.set(Math.cos(a) * r, h * 0.5, Math.sin(a) * r);
      dummy.rotation.y = a;
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      distMesh.setMatrixAt(i, dummy.matrix);
    }
    distMesh.instanceMatrix.needsUpdate = true;
    distMesh.computeBoundingSphere();
    this.scene.add(distMesh);

    // Street trees & lamps around plaza
    const treePositions = [
      [-15, -15], [15, -15], [-15, 15], [15, 15],
      [-42, -16], [42, -16], [-42, 16], [42, 16],
      [-16, -42], [16, -42], [-16, 42], [16, 42],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.72 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    treePositions.forEach(([tx, tz], i) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 7), trunkMat);
      trunk.position.y = 1.1;
      trunk.castShadow = !this.isSoftwareGl;
      tree.add(trunk);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + (i % 2) * 0.35, 0), leafMat);
      canopy.position.y = 3.2;
      canopy.castShadow = !this.isSoftwareGl;
      tree.add(canopy);
      tree.position.set(tx, 0, tz);
      this.scene.add(tree);

      // Pair streetlamp
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6), poleMat);
      pole.position.y = 2.6;
      lamp.add(pole);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 0.35), bulbMat);
      bulb.position.y = 5.25;
      lamp.add(bulb);
      lamp.position.set(tx + (tx > 0 ? -3.4 : 3.4), 0, tz);
      this.scene.add(lamp);
    });

    // Survival Arena Ring Platform (East sector)
    const arenaGround = new THREE.Mesh(
      new THREE.CylinderGeometry(22, 22, 0.2, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.65, metalness: 0.25 }),
    );
    arenaGround.position.set(this.arenaCenter.x, 0.08, this.arenaCenter.z);
    arenaGround.receiveShadow = true;
    this.scene.add(arenaGround);
    this.arenaRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(21.5, 0.42, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    this.arenaRingMesh.rotation.x = Math.PI * 0.5;
    this.arenaRingMesh.position.set(this.arenaCenter.x, 0.4, this.arenaCenter.z);
    this.scene.add(this.arenaRingMesh);

    // Jump Ramps along avenues
    const rampConfigs: RampSurface[] = [
      { cx: 0, cz: -34, width: 7, length: 12, height: 3.6, yaw: 0 },
      { cx: 0, cz: 34, width: 7, length: 12, height: 3.6, yaw: Math.PI },
      { cx: 52, cz: -14, width: 7.5, length: 13, height: 3.8, yaw: Math.PI },
      { cx: -52, cz: 14, width: 7.5, length: 13, height: 3.8, yaw: 0 },
      { cx: 18, cz: -52, width: 7.5, length: 12, height: 3.6, yaw: Math.PI * 0.5 },
      { cx: -18, cz: 52, width: 7.5, length: 12, height: 3.6, yaw: -Math.PI * 0.5 },
    ];
    rampConfigs.forEach((r) => {
      this.ramps.push(r);
      const shape = new THREE.Shape();
      shape.moveTo(-r.length * 0.5, 0);
      shape.lineTo(r.length * 0.5, 0);
      shape.lineTo(r.length * 0.5, r.height);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: r.width, bevelEnabled: false });
      geo.translate(0, 0, -r.width * 0.5);
      geo.rotateY(-Math.PI * 0.5);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0x78350f,
          emissiveIntensity: 0.45,
          roughness: 0.42,
          metalness: 0.4,
        }),
      );
      mesh.position.set(r.cx, 0, r.cz);
      mesh.rotation.y = r.yaw;
      mesh.castShadow = !this.isSoftwareGl;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.grappleSurfaces.push(mesh);

      // Glowing chevron guide strips on top
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(r.width * 0.8, 0.14, 0.6),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
      );
      strip.position.set(
        r.cx + Math.sin(r.yaw) * (r.length * 0.45),
        r.height + 0.08,
        r.cz + Math.cos(r.yaw) * (r.length * 0.45),
      );
      strip.rotation.y = r.yaw;
      this.scene.add(strip);
    });

    // Mini-Game Portals on the Plaza
    this.buildPortal('obby', 'SKY OBBY', 'Timed Parkour Challenge', -11, -11, 0x06b6d4);
    this.buildPortal('arena', 'SURVIVAL ARENA', 'Wave Drone Combat', 11, -11, 0xef4444);

    // Floating Sky Obby course (elevated above the north plaza)
    this.buildSkyObby();
    this.scene.add(this.obbyGroup);

    // Supply Crates
    const crateCoords: Array<[number, number]> = [
      [-10, 8], [10, 8], [-14, 0], [14, 0],
      [-38, -52], [38, -52], [-38, 52], [38, 52],
      [52, -36], [52, 36], [-52, -36], [-52, 36],
      [-10, -24], [10, -24], [-10, 24], [10, 24],
      [68, -14], [88, -14], [68, -34], [88, -34],
    ];
    crateCoords.forEach(([x, z], i) => this.spawnCrate(`crate_${i}`, x, z));

    // Glowing Loot Chests
    const chestCoords: Array<[number, number]> = [
      [-8, 16], [8, 16], [0, -20],
      [-45, -45], [45, -45], [-45, 45], [45, 45],
      [78, -42],
    ];
    chestCoords.forEach(([x, z], i) => this.spawnChest(`chest_${i}`, x, z));

    // Glowing Floating Stunt Targets & Treasure Nodes (for Neon Utility & Stunt Blaster)
    const targetCoords: Array<[number, number, number]> = [
      [-16, 4.2, 12], [16, 4.2, 12], [-18, 4.6, -6], [18, 4.6, -6],
      [0, 5.8, -28], [0, 5.8, 28], [-28, 4.8, 0], [28, 4.8, 0],
      [-34, 6.2, -34], [34, 6.2, -34], [-34, 6.2, 34], [34, 6.2, 34],
      [52, 6.8, -14], [-52, 6.8, 14],
    ];
    targetCoords.forEach(([x, y, z], i) => this.spawnStuntTarget(`stunt_target_${i}`, x, y, z, i));

    // 15 Hidden Exploration Secrets (7 Rooftop Golden Oras Shards, 4 Sky-Rings, 4 Alleyway Treasure Chests)
    this.spawnCitySecrets();

    // Driveable Sports Cars
    this.spawnCar('car_plaza_1', -7, 22, Math.PI * 0.5);
    this.spawnCar('car_plaza_2', 7, 22, -Math.PI * 0.5);
    this.spawnCar('car_ring_1', 0, -48, Math.PI * 0.5);
    this.spawnCar('car_ring_2', 48, 8, Math.PI);

    // Neon Heist Extraction Vault Beacons (shown during Extraction mission)
    this.extractionGroup.visible = false;
    EXTRACTION_NODES.forEach((pt) => {
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.6, 0.45, 18),
        new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.7 }),
      );
      beacon.position.set(pt.x, 0.35, pt.y);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.85, 18, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      pillar.position.y = 9.0;
      beacon.add(pillar);
      this.extractionGroup.add(beacon);
      this.extractionNodes.push(beacon);
      this.extractionCaptured.push(false);
    });
    this.scene.add(this.extractionGroup);

    // Pre-allocate tire skid marks pool
    const skidGeo = new THREE.PlaneGeometry(0.42, 1.45);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x090b10,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    for (let i = 0; i < 60; i += 1) {
      const m = new THREE.Mesh(skidGeo, skidMat);
      m.rotation.x = -Math.PI * 0.5;
      m.visible = false;
      this.scene.add(m);
      this.skidMarks.push(m);
    }

    // Armored Bank Convoy truck (hidden until mission starts)
    this.buildConvoyEntity();
  }

  private buildPortal(
    id: 'obby' | 'arena',
    label: string,
    subLabel: string,
    x: number,
    z: number,
    colorHex: number,
  ): void {
    const group = new THREE.Group();
    group.position.set(x, 0.08, z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 0.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }),
    );
    base.position.y = 0.2;
    group.add(base);

    const archL = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 5.4, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 }),
    );
    archL.position.set(-2.2, 2.7, 0);
    group.add(archL);
    const archR = archL.clone();
    archR.position.x = 2.2;
    group.add(archR);

    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.65, 0.85),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.6,
        metalness: 0.6,
        roughness: 0.25,
      }),
    );
    topBar.position.set(0, 5.5, 0);
    group.add(topBar);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.16, 10, 32),
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    ring.position.set(0, 2.9, 0);
    group.add(ring);

    const core = new THREE.Mesh(
      new THREE.CircleGeometry(1.95, 24),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      }),
    );
    core.position.set(0, 2.9, 0);
    group.add(core);

    group.lookAt(0, 0.08, 12);
    this.scene.add(group);
    this.portals.push({ id, label, subLabel, x, z, color: colorHex, group, ring, core });
  }

  private buildSkyObby(): void {
    const platSpecs: Array<{
      x: number;
      y: number;
      z: number;
      w: number;
      d: number;
      color: number;
      moving?: ObbyPlatform['moving'];
      checkpointIndex?: number;
      isFinish?: boolean;
    }> = [
      { x: 0, y: 12, z: -24, w: 6, d: 6, color: 0x06b6d4, checkpointIndex: 0 },
      { x: 0, y: 13.4, z: -32, w: 4.5, d: 4.5, color: 0x3b82f6 },
      { x: 0, y: 14.8, z: -40, w: 5.5, d: 4, color: 0xf59e0b, moving: { axis: 'x', amp: 4.5, speed: 1.5, phase: 0 } },
      { x: 0, y: 16.2, z: -48, w: 6, d: 6, color: 0x10b981, checkpointIndex: 1 },
      { x: 7, y: 17.6, z: -53, w: 4.4, d: 4.4, color: 0x8b5cf6 },
      { x: 14, y: 19.0, z: -48, w: 5.2, d: 4.2, color: 0xec4899, moving: { axis: 'z', amp: 4.0, speed: 1.7, phase: 1.5 } },
      { x: 14, y: 20.5, z: -38, w: 6, d: 6, color: 0x10b981, checkpointIndex: 2 },
      { x: 7, y: 22.0, z: -31, w: 4.2, d: 4.2, color: 0x06b6d4 },
      { x: 0, y: 23.6, z: -24, w: 7, d: 7, color: 0xf59e0b, checkpointIndex: 3, isFinish: true },
    ];

    platSpecs.forEach((s) => {
      const mat = new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: s.color,
        emissiveIntensity: s.checkpointIndex !== undefined ? 0.45 : 0.25,
        roughness: 0.35,
        metalness: 0.4,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.7, s.d), mat);
      mesh.position.set(s.x, s.y - 0.35, s.z);
      mesh.receiveShadow = true;
      this.obbyGroup.add(mesh);

      if (s.isFinish) {
        const trophy = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.15, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xd97706,
            emissiveIntensity: 0.9,
            metalness: 0.9,
            roughness: 0.15,
          }),
        );
        trophy.position.set(s.x, s.y + 2.2, s.z);
        this.obbyGroup.add(trophy);
        this.obbyFinishMesh = trophy;
      }

      this.grappleSurfaces.push(mesh);
      this.obbyPlatforms.push({
        mesh,
        baseX: s.x,
        baseY: s.y,
        baseZ: s.z,
        w: s.w,
        d: s.d,
        h: 0.7,
        moving: s.moving,
        checkpointIndex: s.checkpointIndex,
        isFinish: s.isFinish,
      });
    });
  }

  private spawnCrate(id: string, x: number, z: number): void {
    const group = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.0, 2.0),
      new THREE.MeshStandardMaterial({
        map: this.textures.crate,
        roughness: 0.72,
        metalness: 0.1,
      }),
    );
    box.position.y = 1.0;
    box.castShadow = !this.isSoftwareGl;
    box.receiveShadow = true;
    group.add(box);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.08, 0.16, 2.08),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 }),
    );
    frame.position.y = 1.9;
    group.add(frame);
    group.position.set(x, 0, z);
    this.scene.add(group);
    this.crates.push({ id, mesh: group, x, z, hp: 30, alive: true, respawnTimer: 0 });
  }

  private spawnStuntTarget(id: string, x: number, y: number, z: number, index: number): void {
    const colorHex = this.neonPalette[index % this.neonPalette.length];
    const group = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.16, 8, 24),
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    group.add(outerRing);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.1, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    group.add(innerRing);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    );
    group.add(core);
    group.position.set(x, y, z);
    this.scene.add(group);
    this.stuntTargets.push({
      id,
      mesh: group,
      core,
      x,
      y,
      z,
      baseY: y,
      phase: index * 0.75,
      alive: true,
      respawnTimer: 0,
      colorHex,
    });
  }

  private spawnCitySecrets(): void {
    // Pick skyscraper colliders (skip central fountain collider where maxY <= 10)
    const roofs = this.colliders.filter((c) => c.maxY >= 18);
    // 7 Rooftop Golden Oras Shards
    const shardCount = Math.min(7, roofs.length);
    for (let i = 0; i < shardCount; i += 1) {
      const c = roofs[(i * 2) % roofs.length];
      const sx = (c.minX + c.maxX) * 0.5;
      const sz = (c.minZ + c.maxZ) * 0.5;
      const sy = c.maxY + 2.0;
      const g = new THREE.Group();
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      );
      g.add(gem);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.12, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 }),
      );
      halo.rotation.x = Math.PI * 0.5;
      g.add(halo);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.55, 16, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      beam.position.y = 8.0;
      g.add(beam);
      g.position.set(sx, sy, sz);
      this.scene.add(g);
      this.secrets.push({
        id: `secret_shard_${i}`,
        kind: 'shard',
        mesh: g,
        x: sx,
        y: sy,
        z: sz,
        baseY: sy,
        phase: i * 0.9,
        found: false,
      });
    }

    // 4 Rooftop Sky-Rings (hovered beside tall rooftop ledges & over ramps)
    const skyRingSpots: Array<[number, number, number]> = [
      [0, 14, -36],
      [0, 14, 36],
      [44, 22, 0],
      [-44, 22, 0],
    ];
    if (roofs.length >= 4) {
      skyRingSpots[2] = [roofs[1].minX - 2.5, roofs[1].maxY + 2.8, (roofs[1].minZ + roofs[1].maxZ) * 0.5];
      skyRingSpots[3] = [roofs[3].maxX + 2.5, roofs[3].maxY + 2.8, (roofs[3].minZ + roofs[3].maxZ) * 0.5];
    }
    skyRingSpots.forEach(([rx, ry, rz], i) => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.26, 8, 28),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22d3ee : 0xf472b6 }),
      );
      g.add(ring);
      const inner = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      );
      g.add(inner);
      g.position.set(rx, ry, rz);
      this.scene.add(g);
      this.secrets.push({
        id: `secret_ring_${i}`,
        kind: 'sky_ring',
        mesh: g,
        x: rx,
        y: ry,
        z: rz,
        baseY: ry,
        phase: i * 1.3,
        found: false,
      });
    });

    // 4 Hidden Alleyway Treasure Chests tucked around corners & underpasses
    const alleySpots: Array<[number, number]> = [
      [-64, -22],
      [64, 22],
      [-22, 66],
      [22, -66],
    ];
    alleySpots.forEach(([ax, az], i) => {
      const g = new THREE.Group();
      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.15, 1.3),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.55,
          metalness: 0.65,
          roughness: 0.25,
        }),
      );
      chest.position.y = 0.6;
      g.add(chest);
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.4, 0.12, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      );
      glowRing.rotation.x = Math.PI * 0.5;
      glowRing.position.y = 0.2;
      g.add(glowRing);
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.4, 10, 6, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      beacon.position.y = 5.0;
      g.add(beacon);
      g.position.set(ax, 0, az);
      this.scene.add(g);
      this.secrets.push({
        id: `secret_alley_${i}`,
        kind: 'alley_chest',
        mesh: g,
        x: ax,
        y: 1.0,
        z: az,
        baseY: 0,
        phase: i * 1.1,
        found: false,
      });
    });
  }

  private collectSecret(s: SecretCollectible): void {
    if (s.found) return;
    s.found = true;
    s.mesh.visible = false;
    this.secretsFoundCount += 1;
    const rewardCash = s.kind === 'shard' ? 220 : s.kind === 'sky_ring' ? 200 : 180;
    const rewardBux = s.kind === 'shard' ? 12 : s.kind === 'sky_ring' ? 10 : 9;
    this.spawnNeonConfetti(s.x, s.y + 0.8, s.z, 20);
    this.spawnShockwave(s.x, Math.max(0.2, s.y), s.z, 0xfbbf24, 4.2);
    this.addReward(s.x, s.y + 1.5, s.z, rewardCash, rewardBux, 110, 0);
    const label =
      s.kind === 'shard'
        ? 'GOLDEN ORAS SHARD'
        : s.kind === 'sky_ring'
          ? 'SKY-RING CLEARED'
          : 'ALLEY TREASURE FOUND';
    if (this.secretsFoundCount >= this.secrets.length && !this.explorerBonusAwarded) {
      this.explorerBonusAwarded = true;
      this.audio.playExplorerBonus();
      this.addReward(this.px, this.py + 2.4, this.pz, 2500, 150, 800, 50);
      this.stuntBanner = 'ALL 15 SECRETS FOUND! +$2,500 · +150 ORAS';
      this.stuntBannerTimer = 5.5;
      this.callbacks.onToast('Master Explorer! All 15 Secrets Found! +$2,500 · +150 Oras!', 'amber');
    } else {
      this.audio.playSecretShard();
      this.callbacks.onToast(
        `${label}! (${this.secretsFoundCount}/${this.secrets.length}) +$${rewardCash} · +${rewardBux} Oras`,
        'amber',
      );
    }
    this.emitHud();
  }

  private spawnChest(id: string, x: number, z: number): void {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.9, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.48, metalness: 0.25 }),
    );
    body.position.y = 0.45;
    body.castShadow = !this.isSoftwareGl;
    group.add(body);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.16, 1.18),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }),
    );
    trim.position.y = 0.88;
    group.add(trim);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.48, 1.12),
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.3,
        roughness: 0.4,
        metalness: 0.4,
      }),
    );
    lid.position.set(0, 1.12, 0);
    group.add(lid);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.85, 8.5, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beacon.position.y = 4.6;
    group.add(beacon);

    group.position.set(x, 0, z);
    this.scene.add(group);
    this.chests.push({ id, mesh: group, lid, beacon, x, z, opened: false, respawnTimer: 0 });
  }

  private spawnCar(id: string, x: number, z: number, yaw: number): void {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: this.wrapColors.primary,
      metalness: 0.78,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: this.wrapColors.accent,
      emissive: new THREE.Color(this.wrapColors.accent),
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.24,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.2,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.86, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 });

    // Main low-slung sports chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 4.9), bodyMat);
    chassis.position.y = 0.74;
    chassis.castShadow = !this.isSoftwareGl;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Front splitter & racing stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 4.94), accentMat);
    stripe.position.y = 1.11;
    group.add(stripe);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.55), bodyMat);
    hood.position.set(0, 1.06, 1.35);
    hood.rotation.x = 0.08;
    group.add(hood);

    // Cockpit canopy
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 2.2), glassMat);
    cabin.position.set(0, 1.34, -0.2);
    cabin.castShadow = !this.isSoftwareGl;
    group.add(cabin);

    // Rear spoiler
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.1, 0.48), accentMat);
    wing.position.set(0, 1.55, -2.18);
    group.add(wing);
    [-0.7, 0.7].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.22), tireMat);
      strut.position.set(sx, 1.3, -2.12);
      group.add(strut);
    });

    // Sculpted side skirts & rear diffuser
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.28, 0.52), tireMat);
    diffuser.position.set(0, 0.46, -2.32);
    group.add(diffuser);
    [-1.16, 1.16].forEach((sx) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 3.3), accentMat);
      skirt.position.set(sx, 0.42, 0);
      group.add(skirt);
    });
    // Dual glowing exhaust tips
    [-0.56, 0.56].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.35, 10), rimMat);
      pipe.rotation.x = Math.PI * 0.5;
      pipe.position.set(ex, 0.48, -2.52);
      group.add(pipe);
    });

    // Headlights, subtle light beams & dynamic Brake Lights
    const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    [-0.76, 0.76].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.12), new THREE.MeshBasicMaterial({ color: 0xf0f9ff }));
      hl.position.set(lx, 0.76, 2.47);
      group.add(hl);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.15, 6.2, 8, 1, true), beamMat);
      beam.rotation.x = -Math.PI * 0.5;
      beam.position.set(lx, 0.65, 5.55);
      group.add(beam);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.12), brakeLightMat);
      tl.position.set(lx, 0.82, -2.47);
      group.add(tl);
    });

    // Underglow strip + wet-street reflection pool decal
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 3.8), accentMat);
    under.position.y = 0.34;
    group.add(under);
    const underGlowPoolMat = new THREE.MeshBasicMaterial({
      map: this.textures.glowSprite,
      color: this.vehicleTuning.underglowHex && this.vehicleTuning.underglowHex !== 'off' ? this.vehicleTuning.underglowHex : this.wrapColors.accent,
      transparent: true,
      opacity: this.vehicleTuning.underglowHex === 'off' ? 0 : 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const underGlowPool = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 7.0),
      underGlowPoolMat,
    );
    underGlowPool.rotation.x = -Math.PI * 0.5;
    underGlowPool.position.y = 0.06;
    group.add(underGlowPool);

    // Nitro exhaust flame cone
    const nitroMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.85, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
    );
    nitroMesh.rotation.x = -Math.PI * 0.5;
    nitroMesh.position.set(0, 0.62, -3.3);
    nitroMesh.visible = false;
    group.add(nitroMesh);

    // Wheels
    const wheels: THREE.Object3D[] = [];
    const frontWheels: THREE.Object3D[] = [];
    const wheelOffsets: Array<[number, number, boolean]> = [
      [-1.18, 1.52, true],
      [1.18, 1.52, true],
      [-1.18, -1.52, false],
      [1.18, -1.52, false],
    ];
    wheelOffsets.forEach(([wx, wz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(wx, 0.44, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 14), tireMat);
      tire.rotation.z = Math.PI * 0.5;
      tire.castShadow = !this.isSoftwareGl;
      pivot.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.35, 10), rimMat);
      rim.rotation.z = Math.PI * 0.5;
      pivot.add(rim);
      group.add(pivot);
      wheels.push(tire);
      if (isFront) frontWheels.push(pivot);
    });

    // Ground contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 6.2),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      }),
    );
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.05;
    group.add(shadow);

    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    this.scene.add(group);

    this.cars.push({
      id,
      mesh: group,
      bodyMaterials: [bodyMat],
      accentMaterials: [accentMat],
      brakeLightMat,
      underGlowPoolMat,
      wheels,
      frontWheels,
      nitroMesh,
      x,
      y: 0,
      z,
      vy: 0,
      yaw,
      speed: 0,
      steerAngle: 0,
      airTime: 0,
      wasAirborne: false,
      driftTimer: 0,
      driftCharge: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      wasDrifting: false,
      wasBoosting: false,
    });
  }

  private buildConvoyEntity(): void {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.6,
    });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 2.8), hullMat);
    cab.position.set(0, 1.9, 3.6);
    cab.castShadow = !this.isSoftwareGl;
    group.add(cab);

    const vault = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.8, 7.6), hullMat);
    vault.position.set(0, 2.4, -1.6);
    vault.castShadow = !this.isSoftwareGl;
    group.add(vault);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.55, 7.8), trimMat);
    stripe.position.set(0, 2.8, -1.6);
    group.add(stripe);

    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.38, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    beacon.position.set(0, 4.45, -1.6);
    group.add(beacon);

    const wheelGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.55, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    [[-1.95, 3.2], [1.95, 3.2], [-1.95, -0.5], [1.95, -0.5], [-1.95, -3.5], [1.95, -3.5]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI * 0.5;
      w.position.set(wx, 0.75, wz);
      group.add(w);
    });

    group.visible = false;
    this.scene.add(group);
    this.convoy = {
      active: false,
      mesh: group,
      hp: 450,
      maxHp: 450,
      pathIndex: 0,
      progress: 0,
      x: CONVOY_WAYPOINTS[0].x,
      z: CONVOY_WAYPOINTS[0].y,
      yaw: 0,
    };
  }

  private spawnDrone(kind: DroneEntity['kind'], x: number, y: number, z: number): void {
    const group = new THREE.Group();
    const isSwarm = kind === 'swarm' || kind === 'arena';
    const bodyColor = kind === 'escort' ? 0xf59e0b : isSwarm ? 0xef4444 : 0x3b82f6;
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 }),
    );
    body.scale.set(1.2, 0.65, 1.2);
    group.add(body);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.28, 0.4),
      new THREE.MeshBasicMaterial({ color: bodyColor }),
    );
    visor.position.set(0, 0, 0.85);
    group.add(visor);

    const rotors: THREE.Mesh[] = [];
    const rMat = new THREE.MeshBasicMaterial({ color: bodyColor, transparent: true, opacity: 0.75 });
    [[-1.05, 0.9], [1.05, 0.9], [-1.05, -0.9], [1.05, -0.9]].forEach(([rx, rz]) => {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 }),
      );
      arm.position.set(rx * 0.5, 0.18, rz * 0.5);
      arm.lookAt(rx, 0.18, rz);
      group.add(arm);
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 8), rMat);
      rotor.position.set(rx, 0.28, rz);
      group.add(rotor);
      rotors.push(rotor);
    });

    group.position.set(x, y, z);
    this.scene.add(group);
    const maxHp = kind === 'escort' ? 75 : kind === 'swarm' ? 60 : 50;
    this.drones.push({
      id: `drone_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mesh: group,
      rotors,
      x,
      y,
      z,
      vx: 0,
      vz: 0,
      hp: maxHp,
      maxHp,
      fireCooldown: 1.4 + Math.random() * 1.4,
      kind,
    });
  }

  private rebuildSquadBots(): void {
    this.squadBots.forEach((b) => {
      this.scene.remove(b.rig.root);
      b.rig.dispose();
    });
    this.squadBots = [];

    if (this.playMode !== 'coop') return;

    SQUAD_BOT_PRESETS.forEach((preset, idx) => {
      const rig = buildAvatarRig(
        {
          style: preset.style,
          height: 1.0,
          build: 1.0,
          skinColor: preset.skinColor,
          primaryColor: preset.primaryColor,
          accentColor: preset.accentColor,
          hairColor: '#18181b',
          headgear: preset.headgear,
          aura: 'none',
        },
        this.textures.toonGradient,
      );
      const angle = (idx / SQUAD_BOT_PRESETS.length) * Math.PI * 2 + 0.5;
      const dist = preset.team === this.playerTeam ? 5 : 22 + (idx % 3) * 14;
      const sx = this.px + Math.cos(angle) * dist;
      const sz = this.pz + Math.sin(angle) * dist;
      rig.root.position.set(sx, 0, sz);
      this.scene.add(rig.root);
      this.squadBots.push({
        id: preset.id,
        gamertag: preset.gamertag,
        rig,
        x: sx,
        y: 0,
        z: sz,
        yaw: 0,
        hp: 100,
        maxHp: 100,
        shield: 50,
        team: preset.team,
        accentColor: TEAMS_META[preset.team].hex,
        fireTimer: 0.7 + idx * 0.25,
        offsetAngle: angle,
        status: 'On Foot',
        alive: true,
        respawnTimer: 0,
        ridingWithPlayer: false,
        coverPhase: idx * 1.7,
        buildCooldown: 2 + idx * 0.8,
        scoutCooldown: 0,
      });
    });
  }

  private getStanceForTeam(team: TeamId): DiplomacyStance {
    if (team === this.playerTeam) return 'allied';
    return this.diplomacy[team] ?? 'neutral';
  }

  private getEffectiveWeaponStats(weaponId: WeaponId) {
    const base = WEAPON_CATALOG[weaponId];
    const cust = this.weaponLoadout[weaponId];
    const barrel = BARREL_MODS.find((m) => m.id === cust.barrel) ?? BARREL_MODS[0];
    const scope = SCOPE_MODS.find((m) => m.id === cust.scope) ?? SCOPE_MODS[0];
    const mag = MAG_MODS.find((m) => m.id === cust.mag) ?? MAG_MODS[0];
    return {
      base,
      cust,
      damage: Math.round(base.baseDamage * barrel.damageMult),
      cooldown: base.baseCooldown / mag.fireRateMult,
      magSize: Math.max(1, Math.round(base.baseMag * mag.magMult)),
      spread: base.spread * barrel.spreadMult,
      recoil: base.recoil * barrel.spreadMult,
      adsFov: Math.max(16, base.adsFov - scope.fovBonus * 0.65),
      speed: base.baseSpeed * (cust.barrel === 'long' ? 1.15 : 1),
      suppressor: cust.barrel === 'suppressor',
    };
  }

  // Public API invoked by React Shell
  public startGame(
    playMode: PlayMode,
    profileData: {
      cash: number;
      cityBux: number;
      xp: number;
      level: number;
      materials: number;
      team?: TeamId;
      weaponLoadout?: WeaponLoadout;
    },
  ): void {
    this.audio.unlock();
    this.playMode = playMode;
    if (profileData.team) this.playerTeam = profileData.team;
    if (profileData.weaponLoadout) this.updateWeaponLoadout(profileData.weaponLoadout);
    this.cash = profileData.cash;
    this.cityBux = profileData.cityBux;
    this.xp = profileData.xp;
    this.level = profileData.level;
    this.materials = profileData.materials;
    this.mode = 'playing';
    this.paused = false;
    this.audio.setMusicMode('action');
    this.rebuildSquadBots();
    this.emitHud();
  }

  public returnToLobby(): void {
    this.mode = 'flyover';
    this.paused = false;
    this.aiming = false;
    this.touchAim = false;
    this.exitPointerLock();
    this.audio.updateEngine(false, 0, false, false, 0);
    this.audio.setMusicMode('lobby');
    this.activeMission = null;
    this.extractionGroup.visible = false;
    if (this.convoy) {
      this.convoy.active = false;
      this.convoy.mesh.visible = false;
    }
    this.portalMode = 'none';
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.mouseDown = false;
      this.aiming = false;
      this.exitPointerLock();
      this.audio.updateEngine(false, 0, false);
    }
  }

  public setPlayMode(playMode: PlayMode): void {
    this.playMode = playMode;
    this.rebuildSquadBots();
  }

  public setExperienceMode(mode: ExperienceMode, preferredPlayStyle?: PlayStyleMode): void {
    this.experienceMode = mode;
    if (mode === 'arena') {
      this.playStyle = 'action';
      this.activeGadget = 'pulse';
    } else {
      this.playStyle = preferredPlayStyle ?? this.playStyle;
      if (this.playStyle === 'peaceful' && this.activeGadget === 'pulse') {
        this.activeGadget = 'blaster';
      }
      if (this.playStyle === 'peaceful') {
        this.wantedHeat = 0;
        this.wantedStars = 0;
        this.wantedCooldown = 0;
        // Clear any active patrol drones immediately when returning to peaceful modes
        for (let i = this.drones.length - 1; i >= 0; i -= 1) {
          if (this.drones[i].kind === 'patrol') {
            this.scene.remove(this.drones[i].mesh);
            this.drones.splice(i, 1);
          }
        }
      }
      if (this.portalMode === 'arena') {
        this.leavePortalMode();
      }
    }
    this.emitHud();
  }

  public clearCustomWorld(): void {
    while (this.customWorldGroup.children.length > 0) {
      const child = this.customWorldGroup.children.pop();
      if (child) this.customWorldGroup.remove(child);
    }
    this.customWorldPieces = [];
    this.customWorldTitle = '';
    this.customWorldTriggeredCheckpoints.clear();
    this.customWorldAnimatedNodes = [];
    this.customWorldHoopCombo = 0;
  }

  public loadCustomWorld(title: string, pieces: WorldPiece[]): void {
    this.clearCustomWorld();
    this.customWorldTitle = title;
    this.customWorldPieces = pieces.map((p) => ({ ...p }));
    this.customWorldGoalCooldown = 0;
    this.customWorldPadCooldown = 0;
    this.customWorldLavaCooldown = 0;

    pieces.forEach((p) => {
      const color = new THREE.Color(p.color || '#22d3ee');
      let obj: THREE.Object3D;
      if (p.type === 'block') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(4, 2.2, 4),
          new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 }),
        );
        obj.position.set(p.x, p.y + 1.1, p.z);
      } else if (p.type === 'platform') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(5, 0.7, 5),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.28,
            roughness: 0.35,
          }),
        );
        obj.position.set(p.x, p.y + 0.35, p.z);
      } else if (p.type === 'ramp') {
        const g = new THREE.Group();
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(6, 0.6, 8),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.2,
            roughness: 0.4,
          }),
        );
        slab.rotation.x = -0.32;
        slab.position.y = 1.3;
        g.add(slab);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'speed_pad') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(4.5, 0.18, 6),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.85,
          }),
        );
        obj.position.set(p.x, p.y + 0.1, p.z);
      } else if (p.type === 'bounce_pad') {
        obj = new THREE.Mesh(
          new THREE.CylinderGeometry(2.1, 2.4, 0.45, 20),
          new THREE.MeshStandardMaterial({
            color: 0xa855f7,
            emissive: 0xa855f7,
            emissiveIntensity: 0.75,
          }),
        );
        obj.position.set(p.x, p.y + 0.22, p.z);
      } else if (p.type === 'checkpoint') {
        const g = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.8, 0.22, 12, 32),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.9,
          }),
        );
        ring.position.y = 2.9;
        g.add(ring);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'scenery_tree') {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.45, 2.8, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
        );
        trunk.position.y = 1.4;
        const crown = new THREE.Mesh(
          new THREE.ConeGeometry(2.1, 4.2, 8),
          new THREE.MeshStandardMaterial({ color, roughness: 0.7 }),
        );
        crown.position.y = 4.2;
        g.add(trunk, crown);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'scenery_arch') {
        const g = new THREE.Group();
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(4.4, 0.42, 10, 32, Math.PI),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.75,
          }),
        );
        g.add(arch);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'moving_block') {
        const g = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 0.9, 4.4),
          new THREE.MeshStandardMaterial({
            color: 0x06b6d4,
            emissive: 0x0891b2,
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.5,
          }),
        );
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 0.22, 4.8),
          new THREE.MeshStandardMaterial({
            color: 0x67e8f9,
            emissive: 0x22d3ee,
            emissiveIntensity: 0.95,
          }),
        );
        rail.position.y = -0.3;
        g.add(core, rail);
        g.position.set(p.x, p.y + 0.45, p.z);
        obj = g;
        this.customWorldAnimatedNodes.push({
          id: p.id,
          type: p.type,
          obj,
          baseX: p.x,
          baseY: p.y + 0.45,
          baseZ: p.z,
          phase: Math.abs(p.z * 0.23 + p.x * 0.37),
        });
      } else if (p.type === 'laser_hoop') {
        const g = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(3.4, 0.26, 12, 36),
          new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: 0xf43f5e,
            emissiveIntensity: 1.2,
          }),
        );
        const inner = new THREE.Mesh(
          new THREE.TorusGeometry(2.85, 0.1, 8, 32),
          new THREE.MeshBasicMaterial({ color: 0xfde047 }),
        );
        g.add(ring, inner);
        g.position.set(p.x, p.y + 3.0, p.z);
        obj = g;
        this.customWorldAnimatedNodes.push({
          id: p.id,
          type: p.type,
          obj,
          baseX: p.x,
          baseY: p.y + 3.0,
          baseZ: p.z,
          phase: Math.abs(p.z * 0.17),
        });
      } else if (p.type === 'lava_floor') {
        const g = new THREE.Group();
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(8.5, 0.28, 7.5),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xf97316,
            emissiveIntensity: 0.95,
            roughness: 0.25,
          }),
        );
        const glow = new THREE.Mesh(
          new THREE.BoxGeometry(7.6, 0.34, 6.6),
          new THREE.MeshBasicMaterial({
            color: 0xfacc15,
            transparent: true,
            opacity: 0.32,
          }),
        );
        g.add(slab, glow);
        g.position.set(p.x, p.y + 0.14, p.z);
        obj = g;
        this.customWorldAnimatedNodes.push({
          id: p.id,
          type: p.type,
          obj,
          baseX: p.x,
          baseY: p.y + 0.14,
          baseZ: p.z,
          phase: Math.abs(p.z * 0.31),
        });
      } else if (p.type === 'trophy_portal') {
        const g = new THREE.Group();
        const outer = new THREE.Mesh(
          new THREE.TorusGeometry(3.5, 0.42, 14, 36),
          new THREE.MeshStandardMaterial({
            color: 0xeab308,
            emissive: 0xf59e0b,
            emissiveIntensity: 1.25,
            metalness: 0.7,
            roughness: 0.2,
          }),
        );
        outer.position.y = 3.5;
        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(3.05, 32),
          new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
          }),
        );
        disc.position.y = 3.5;
        const cup = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.95, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xeab308,
            emissiveIntensity: 1.1,
            metalness: 0.85,
            roughness: 0.15,
          }),
        );
        cup.position.y = 3.6;
        g.add(outer, disc, cup);
        g.position.set(p.x, p.y, p.z);
        obj = g;
        this.customWorldAnimatedNodes.push({
          id: p.id,
          type: p.type,
          obj: cup,
          baseX: 0,
          baseY: 3.6,
          baseZ: 0,
          phase: 0,
        });
      } else {
        // goal_portal
        const g = new THREE.Group();
        const outer = new THREE.Mesh(
          new THREE.TorusGeometry(3.2, 0.36, 12, 32),
          new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x10b981,
            emissiveIntensity: 1.1,
          }),
        );
        outer.position.y = 3.2;
        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(2.8, 28),
          new THREE.MeshBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.38,
            side: THREE.DoubleSide,
          }),
        );
        disc.position.y = 3.2;
        g.add(outer, disc);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      }
      obj.rotation.y = p.rotY || 0;
      this.customWorldGroup.add(obj);
    });

    // Place player right at the entry of the custom world facing forward
    if (this.activeCar) {
      this.activeCar.x = 0;
      this.activeCar.z = 2;
      this.activeCar.yaw = Math.PI;
      this.activeCar.speed = 0;
    } else {
      this.px = 0;
      this.py = 0.2;
      this.pz = 2;
      this.pyaw = Math.PI;
      this.pvx = 0;
      this.pvy = 0;
      this.pvz = 0;
    }
    this.callbacks.onToast(`Loaded "${title}" — Peaceful Creator World live!`, 'cyan');
  }

  public setTeam(team: TeamId): void {
    this.playerTeam = team;
    this.emitHud();
  }

  public setDiplomacy(diplomacy: Record<TeamId, DiplomacyStance>): void {
    this.diplomacy = { ...diplomacy };
    this.emitHud();
  }

  public updateWeaponLoadout(loadout: WeaponLoadout): void {
    this.weaponLoadout = {
      rifle: { ...loadout.rifle },
      shotgun: { ...loadout.shotgun },
      sniper: { ...loadout.sniper },
    };
    (['rifle', 'shotgun', 'sniper'] as WeaponId[]).forEach((wid) => {
      const cap = this.getEffectiveWeaponStats(wid).magSize;
      this.ammoMap[wid] = Math.min(this.ammoMap[wid], cap);
      if (this.ammoMap[wid] <= 0) this.ammoMap[wid] = cap;
    });
  }

  public switchWeapon(weaponId: WeaponId): void {
    if (this.activeWeapon === weaponId) return;
    this.activeWeapon = weaponId;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0.12;
    this.audio.playClick();
    this.emitHud();
  }

  public cycleWeapon(): void {
    const order: WeaponId[] = ['rifle', 'shotgun', 'sniper'];
    const next = order[(order.indexOf(this.activeWeapon) + 1) % order.length];
    this.switchWeapon(next);
  }

  public triggerReload(): void {
    if (this.reloading) return;
    const cap = this.getEffectiveWeaponStats(this.activeWeapon).magSize;
    if (this.ammoMap[this.activeWeapon] >= cap) return;
    this.reloading = true;
    this.reloadTimer = this.activeWeapon === 'sniper' ? 1.4 : this.activeWeapon === 'shotgun' ? 1.3 : 1.05;
    this.audio.playClick();
    this.emitHud();
  }

  public setTouchAim(active: boolean): void {
    this.touchAim = active;
  }

  public getSyncState(): Omit<RoomPlayerSyncPayload, 'uid' | 'gamertag' | 'updatedAt'> {
    return {
      x: Number(this.px.toFixed(2)),
      y: Number(this.py.toFixed(2)),
      z: Number(this.pz.toFixed(2)),
      yaw: Number(this.pyaw.toFixed(3)),
      hp: Math.round(this.health),
      shield: Math.round(this.shield),
      team: this.playerTeam,
      style: this.playerSettings.style,
      primaryColor: this.playerSettings.primaryColor,
      accentColor: this.playerSettings.accentColor,
      activeWeapon: this.activeWeapon,
      inVehicle: Boolean(this.activeCar),
      playStyle: this.playStyle,
    };
  }

  public setPlayStyle(style: PlayStyleMode): void {
    this.playStyle = style;
    if (style === 'peaceful' && this.experienceMode !== 'arena') {
      this.wantedHeat = 0;
      this.wantedStars = 0;
      this.wantedCooldown = 0;
      for (let i = this.drones.length - 1; i >= 0; i -= 1) {
        if (this.drones[i].kind === 'patrol') {
          this.scene.remove(this.drones[i].mesh);
          this.drones.splice(i, 1);
        }
      }
    } else if (style === 'action' && this.mode === 'playing' && this.portalMode === 'none') {
      const existingPatrols = this.drones.filter((d) => d.kind === 'patrol').length;
      if (existingPatrols < 2) {
        for (let k = existingPatrols; k < 2; k += 1) {
          const ang = (k / 2) * Math.PI * 2 + Math.random() * 0.6;
          this.spawnDrone('patrol', this.px + Math.cos(ang) * 32, 8.5, this.pz + Math.sin(ang) * 32);
        }
      }
    }
    this.audio.playClick();
    this.callbacks.onToast(
      style === 'peaceful'
        ? 'Peaceful Explorer ON — You are protected from PvP damage.'
        : 'Open Action ON — Combat enabled only against other Open Action players & drones!',
      style === 'peaceful' ? 'emerald' : 'amber',
    );
    this.emitHud();
  }

  public getPlayStyle(): PlayStyleMode {
    return this.playStyle;
  }

  public setActiveGadget(gadget: ExplorerGadget): void {
    this.activeGadget = gadget;
    this.buildMode = false;
    this.audio.playClick();
    const label =
      gadget === 'grapple'
        ? 'Sky-Grapple Hook'
        : gadget === 'blaster'
          ? 'Neon Treasure & Paint Blaster'
          : 'Pulse Blaster';
    this.callbacks.onToast(`Equipped: ${label}`, 'cyan');
    this.emitHud();
  }

  public cycleGadget(): void {
    const order: ExplorerGadget[] = ['grapple', 'blaster', 'pulse'];
    const next = order[(order.indexOf(this.activeGadget) + 1) % order.length];
    this.setActiveGadget(next);
  }

  public syncRemotePlayers(localUid: string, players: Record<string, RoomPlayerSyncPayload>): void {
    const now = performance.now();
    const seen = new Set<string>();
    Object.values(players).forEach((p) => {
      if (!p || p.uid === localUid) return;
      if (now - (p.updatedAt || now) > 20000) return;
      seen.add(p.uid);
      const existing = this.remotePlayers.get(p.uid);
      if (existing) {
        existing.targetX = p.x;
        existing.targetY = p.y;
        existing.targetZ = p.z;
        existing.targetYaw = p.yaw;
        existing.hp = p.hp;
        existing.shield = p.shield;
        existing.team = (p.team || 'solo') as TeamId;
        existing.inVehicle = Boolean(p.inVehicle);
        existing.socialBadge = p.socialBadge as SocialBadge | undefined;
        existing.isLive = Boolean(p.isLive);
        existing.streamPlatform = p.streamPlatform as StreamPlatform | undefined;
        existing.playStyle = p.playStyle === 'action' ? 'action' : 'peaceful';
        existing.lastSeen = now;
      } else {
        const rig = buildAvatarRig(
          {
            style: (p.style as AvatarSettings['style']) || 'stylized',
            height: 1.0,
            build: 1.0,
            skinColor: '#e6b89c',
            primaryColor: p.primaryColor || '#1e293b',
            accentColor: p.accentColor || '#06b6d4',
            hairColor: '#18181b',
            headgear: 'visor',
            aura: 'none',
          },
          this.textures.toonGradient,
        );
        rig.root.position.set(p.x, p.y, p.z);
        this.scene.add(rig.root);
        this.remotePlayers.set(p.uid, {
          uid: p.uid,
          gamertag: p.gamertag || 'PLAYER',
          rig,
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
          targetX: p.x,
          targetY: p.y,
          targetZ: p.z,
          targetYaw: p.yaw,
          hp: p.hp ?? 100,
          shield: p.shield ?? 50,
          team: (p.team || 'solo') as TeamId,
          accentColor: p.accentColor || '#06b6d4',
          inVehicle: Boolean(p.inVehicle),
          socialBadge: p.socialBadge as SocialBadge | undefined,
          isLive: Boolean(p.isLive),
          streamPlatform: p.streamPlatform as StreamPlatform | undefined,
          playStyle: p.playStyle === 'action' ? 'action' : 'peaceful',
          lastSeen: now,
        });
      }
    });

    for (const [uid, ent] of this.remotePlayers.entries()) {
      if (!seen.has(uid)) {
        this.scene.remove(ent.rig.root);
        ent.rig.dispose();
        this.remotePlayers.delete(uid);
      }
    }
  }

  public syncProfileResources(cash: number, cityBux: number, xp: number, level: number, materials: number): void {
    this.cash = cash;
    this.cityBux = cityBux;
    this.xp = xp;
    this.level = level;
    this.materials = materials;
  }

  public updatePlayerAvatar(settings: AvatarSettings): void {
    this.playerSettings = { ...settings };
    const oldPos = this.playerRig.root.position.clone();
    const oldRot = this.playerRig.root.rotation.y;
    const oldVis = this.playerRig.root.visible;
    this.scene.remove(this.playerRig.root);
    this.playerRig.dispose();
    this.playerRig = buildAvatarRig(this.playerSettings, this.textures.toonGradient);
    this.playerRig.root.position.copy(oldPos);
    this.playerRig.root.rotation.y = oldRot;
    this.playerRig.root.visible = oldVis;
    this.scene.add(this.playerRig.root);
  }

  public updateVehicleWrap(primaryHex: string, accentHex: string): void {
    this.wrapColors = { primary: primaryHex, accent: accentHex };
    this.cars.forEach((car) => {
      car.bodyMaterials.forEach((m) => m.color.set(primaryHex));
      car.accentMaterials.forEach((m) => {
        m.color.set(accentHex);
        m.emissive.set(accentHex);
      });
    });
  }

  public updateVehicleTuning(tuning: VehicleTuning): void {
    this.vehicleTuning = { ...tuning, unlockedUnderglows: [...tuning.unlockedUnderglows] };
    const off = !tuning.underglowHex || tuning.underglowHex === 'off';
    this.cars.forEach((car) => {
      if (off) {
        car.underGlowPoolMat.opacity = 0;
      } else {
        car.underGlowPoolMat.color.set(tuning.underglowHex);
        car.underGlowPoolMat.opacity = 0.38;
      }
    });
  }

  public updateBuildColor(hex: string): void {
    this.buildColorHex = hex;
    [this.buildPreviewWall, this.buildPreviewRamp, this.buildPreviewFloor].forEach((m) => {
      (m.material as THREE.MeshBasicMaterial).color.set(hex);
    });
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    const p = TIME_PRESETS[tod];
    this.scene.background = new THREE.Color(p.bg);
    this.scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunLight.position.set(...p.sunPos);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.renderer.toneMappingExposure = p.exposure;
    this.buildingMaterials.forEach((bm) => {
      bm.emissiveIntensity = p.windowEmissive;
    });
  }

  public cycleTimeOfDay(): TimeOfDay {
    const order: TimeOfDay[] = ['night', 'sunset', 'day'];
    const next = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
    this.setTimeOfDay(next);
    return next;
  }

  public triggerEmote(emote: EmoteId): void {
    if (this.activeCar || this.mode !== 'playing') return;
    this.activeEmote = emote;
    this.emoteTimer = 0;
    this.audio.playEmote();
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public setBuildMode(enabled: boolean): void {
    if (this.activeCar) return;
    this.buildMode = enabled;
    this.buildPreviewGroup.visible = enabled;
    this.audio.playClick();
  }

  public setBuildPiece(piece: BuildPieceType): void {
    this.buildPiece = piece;
    this.audio.playClick();
  }

  public clearWantedStars(): void {
    this.wantedHeat = 0;
    this.wantedStars = 0;
    this.wantedCooldown = 0;
    for (let i = this.drones.length - 1; i >= 0; i -= 1) {
      if (this.drones[i].kind === 'patrol') {
        this.scene.remove(this.drones[i].mesh);
        this.drones.splice(i, 1);
      }
    }
    this.callbacks.onToast('Wanted level cleared.', 'emerald');
  }

  public leavePortalMode(): void {
    if (this.portalMode === 'none') return;
    this.portalMode = 'none';
    this.px = 0;
    this.py = 0;
    this.pz = 14;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    for (let i = this.drones.length - 1; i >= 0; i -= 1) {
      if (this.drones[i].kind === 'arena') {
        this.scene.remove(this.drones[i].mesh);
        this.drones.splice(i, 1);
      }
    }
    this.audio.playPortal();
    this.callbacks.onToast('Returned to NEXORA Plaza.', 'cyan');
  }

  public getMissionSyncState(
    localUid: string,
    localName: string,
  ): RoomMissionSyncPayload | null {
    if (this.lastVictoryMissionSync && Date.now() - this.lastVictoryMissionSync.updatedAt < 6000) {
      return this.lastVictoryMissionSync;
    }
    if (!this.activeMission) return null;
    const remoteAllies = Array.from(this.remotePlayers.values()).filter(
      (r) => this.getStanceForTeam(r.team) === 'allied',
    ).length;
    const botAllies =
      this.playMode === 'coop'
        ? this.squadBots.filter((b) => this.getStanceForTeam(b.team) === 'allied').length
        : 0;
    const squadCount = Math.min(8, Math.max(1, 1 + remoteAllies + botAllies));
    const def = MISSIONS.find((m) => m.id === this.activeMission);
    return {
      runId: this.missionRunId || `run_${Date.now().toString(36)}`,
      missionId: this.activeMission,
      status: 'active',
      progress: Math.round(this.missionProgress),
      target: Math.max(1, Math.round(this.missionTarget)),
      timer: Math.max(0, Math.round(this.missionTimer)),
      elapsed: Number(this.missionElapsed.toFixed(1)),
      startedByUid: localUid,
      startedByName: localName,
      squadCount,
      perMemberCash: def ? Math.round(def.totalCash / squadCount) : 0,
      perMemberXp: def ? Math.round(def.totalXp / squadCount) : 0,
      perMemberBux: def ? Math.round(def.totalBux / squadCount) : 0,
      updatedAt: Date.now(),
    };
  }

  public applyRemoteMissionState(state: RoomMissionSyncPayload | null, localUid: string): void {
    if (!state || !state.missionId) return;
    if (Date.now() - (state.updatedAt || 0) > 180000) return;

    const mid = state.missionId as MissionId;
    const def = MISSIONS.find((m) => m.id === mid);
    if (!def) return;

    if (state.status === 'victory') {
      if (this.completedMissionRuns.has(state.runId)) return;
      this.completedMissionRuns.add(state.runId);
      const alliedBots =
        this.playMode === 'coop'
          ? this.squadBots.filter((b) => this.getStanceForTeam(b.team) === 'allied')
          : [];
      const remoteAllies = Array.from(this.remotePlayers.values()).filter(
        (r) => this.getStanceForTeam(r.team) === 'allied',
      );
      const squadCount = Math.max(1, state.squadCount || 1 + alliedBots.length + remoteAllies.length);
      const perCash = state.perMemberCash || Math.round(def.totalCash / squadCount);
      const perXp = state.perMemberXp || Math.round(def.totalXp / squadCount);
      const perBux = state.perMemberBux || Math.round(def.totalBux / squadCount);

      this.cash += perCash;
      this.xp += perXp;
      this.cityBux += perBux;
      this.level = 1 + Math.floor(this.xp / 1000);
      this.callbacks.onCurrencyChange(perCash, perBux, perXp, 60);
      this.callbacks.onStatEvent('mission');
      this.audio.playVictory();
      this.callbacks.onMissionVictory({
        missionId: def.id,
        missionTitle: def.title,
        completionTime: state.elapsed || this.missionElapsed,
        squadCount,
        totalCash: def.totalCash,
        totalXp: def.totalXp,
        totalBux: def.totalBux,
        perMemberCash: perCash,
        perMemberXp: perXp,
        perMemberBux: perBux,
        members: [
          {
            gamertag: 'YOU',
            team: this.playerTeam,
            accentColor: this.playerSettings.accentColor,
            isPlayer: true,
            contribution: 'Squad Co-Op',
          },
          ...remoteAllies.map((r) => ({
            gamertag: r.gamertag,
            team: r.team,
            accentColor: r.accentColor,
            isPlayer: false,
            contribution: 'Live Teammate',
          })),
          ...alliedBots.slice(0, Math.max(0, 7 - remoteAllies.length)).map((b) => ({
            gamertag: b.gamertag,
            team: b.team,
            accentColor: b.accentColor,
            isPlayer: false,
            contribution: 'Tactical AI',
          })),
        ],
      });
      this.activeMission = null;
      this.extractionGroup.visible = false;
      if (this.convoy) {
        this.convoy.active = false;
        this.convoy.mesh.visible = false;
      }
      return;
    }

    if (state.status === 'active') {
      if (this.completedMissionRuns.has(state.runId)) return;
      if (this.activeMission !== mid || this.missionRunId !== state.runId) {
        if (state.startedByUid !== localUid) {
          this.launchMission(mid, state.runId);
          this.callbacks.onToast(
            `Joined squad mission: ${def.title} (hosted by ${state.startedByName})`,
            'cyan',
          );
        }
      }
      // Keep progress & timer synced (take highest progress & closest timer)
      if (state.progress > this.missionProgress) {
        this.missionProgress = state.progress;
      }
      if (Math.abs(state.timer - this.missionTimer) > 2.5) {
        this.missionTimer = state.timer;
      }
    }
  }

  public launchMission(missionId: MissionId, syncedRunId?: string): void {
    this.audio.unlock();
    this.audio.playPortal();
    this.portalMode = 'none';
    this.activeMission = missionId;
    this.missionRunId = syncedRunId || `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    this.lastVictoryMissionSync = null;
    this.missionElapsed = 0;
    this.missionProgress = 0;
    this.extractionGroup.visible = false;

    for (let i = this.drones.length - 1; i >= 0; i -= 1) {
      if (this.drones[i].kind === 'swarm' || this.drones[i].kind === 'escort') {
        this.scene.remove(this.drones[i].mesh);
        this.drones.splice(i, 1);
      }
    }
    if (this.convoy) {
      this.convoy.active = false;
      this.convoy.mesh.visible = false;
    }

    const activeCount = Math.min(8, Math.max(2, 1 + this.squadBots.length + this.remotePlayers.size));

    if (missionId === 'convoy' && this.convoy) {
      this.convoy.maxHp = 320 + activeCount * 95;
      this.convoy.hp = this.convoy.maxHp;
      this.missionTarget = this.convoy.maxHp;
      this.missionTimer = 150;
      this.convoy.active = true;
      this.convoy.pathIndex = 0;
      this.convoy.progress = 0;
      this.convoy.x = CONVOY_WAYPOINTS[0].x;
      this.convoy.z = CONVOY_WAYPOINTS[0].y;
      this.convoy.mesh.position.set(this.convoy.x, 0, this.convoy.z);
      this.convoy.mesh.visible = true;
      this.spawnDrone('escort', this.convoy.x + 8, 6.5, this.convoy.z + 6);
      this.spawnDrone('escort', this.convoy.x - 8, 6.5, this.convoy.z - 6);
      if (!this.activeCar) {
        this.px = -18;
        this.py = 0;
        this.pz = -44;
      }
      this.callbacks.onToast(`Convoy Mission (${activeCount}P scaling): Intercept the vault truck!`, 'amber');
    } else if (missionId === 'swarm') {
      const count = 5 + activeCount;
      this.missionTarget = count;
      this.missionTimer = 120;
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2;
        const r = 18 + (i % 2) * 14;
        this.spawnDrone('swarm', Math.cos(a) * r, 5.5 + (i % 3) * 2.5, Math.sin(a) * r);
      }
      this.px = 0;
      this.py = 0;
      this.pz = 14;
      this.callbacks.onToast(`Swarm Mission (${activeCount}P scaling): Clear ${count} drones!`, 'red');
    } else if (missionId === 'extraction') {
      this.missionTarget = EXTRACTION_NODES.length;
      this.missionTimer = 135;
      this.extractionCaptured = EXTRACTION_NODES.map(() => false);
      this.extractionNodes.forEach((n) => {
        n.visible = true;
      });
      this.extractionGroup.visible = true;
      this.callbacks.onToast('Neon Heist Extraction: Capture all 5 vault beacons!', 'cyan');
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public setTouchSprint(sprinting: boolean): void {
    this.touchSprint = sprinting;
  }

  public setTouchBoost(boosting: boolean): void {
    this.touchBoost = boosting;
  }

  public setTouchDrift(drifting: boolean): void {
    this.touchDrift = drifting;
  }

  public rotateCameraDelta(dx: number, dy: number): void {
    if (this.mode !== 'playing' || this.paused) return;
    const sens = this.aiming ? 0.55 : 1.0;
    this.camYaw -= dx * 0.0052 * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0044 * sens, 0.14, 1.15);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const targetPr = this.isSoftwareGl
      ? 1
      : quality === 'low'
        ? Math.min(window.devicePixelRatio || 1, 1.25)
        : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(targetPr);
    const shadowsOn = !this.isSoftwareGl && quality === 'high';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    this.renderer.shadowMap.needsUpdate = true;
    this.handleResize();
  }

  public getGraphicsQuality(): GraphicsQuality {
    return this.graphicsQuality;
  }

  public requestPointerLock(): void {
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // ignore if unsupported (e.g. iOS Safari)
    }
  }

  public triggerTouchAction(action: 'jump' | 'fire' | 'interact' | 'build' | 'boost'): void {
    if (this.mode !== 'playing' || this.paused) return;
    this.audio.unlock();
    if (action === 'jump') this.tryJump();
    else if (action === 'fire') {
      if (this.buildMode) this.placeBuildPiece();
      else this.tryFireBlaster();
    } else if (action === 'interact') this.tryInteract();
    else if (action === 'build') {
      if (!this.activeCar) this.setBuildMode(!this.buildMode);
    } else if (action === 'boost') {
      if (this.activeCar && this.boostCharge > 5) {
        this.activeCar.speed = Math.min(56, this.activeCar.speed + 16);
        this.boostCharge = Math.max(0, this.boostCharge - 18);
      }
    }
  }

  private dropSkidMark(x: number, y: number, z: number, yaw: number): void {
    if (this.skidMarks.length === 0) return;
    const mesh = this.skidMarks[this.skidMarkIdx];
    this.skidMarkIdx = (this.skidMarkIdx + 1) % this.skidMarks.length;
    mesh.position.set(x, y + 0.04, z);
    mesh.rotation.z = yaw;
    mesh.visible = true;
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
  }

  private handlePointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleOrientationChange(): void {
    this.handleResize();
    if (this.orientationResizeTimer !== null) {
      window.clearTimeout(this.orientationResizeTimer);
    }
    this.orientationResizeTimer = window.setTimeout(() => {
      this.orientationResizeTimer = null;
      this.handleResize();
    }, 120);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.mode !== 'playing' || this.paused) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const code = e.code;
    this.keys.add(code);

    if (code === 'Space' && !this.activeCar) {
      e.preventDefault();
      this.tryJump();
    } else if (code === 'KeyE') {
      this.tryInteract();
    } else if (code === 'KeyQ') {
      if (!this.activeCar) this.setBuildMode(!this.buildMode);
    } else if (code === 'KeyR') {
      this.triggerReload();
    } else if (code === 'Digit1') {
      if (this.buildMode) this.setBuildPiece('wall');
      else if (this.experienceMode !== 'arena') this.setActiveGadget('grapple');
      else this.switchWeapon('rifle');
    } else if (code === 'Digit2') {
      if (this.buildMode) this.setBuildPiece('ramp');
      else if (this.experienceMode !== 'arena') this.setActiveGadget('blaster');
      else this.switchWeapon('shotgun');
    } else if (code === 'Digit3') {
      if (this.buildMode) this.setBuildPiece('floor');
      else if (this.experienceMode !== 'arena') this.setActiveGadget('pulse');
      else this.switchWeapon('sniper');
    } else if (code === 'KeyB') {
      this.callbacks.onOpenShop();
    } else if (code === 'KeyC') {
      this.callbacks.onOpenAvatar();
    } else if (code === 'KeyU') {
      this.callbacks.onOpenWorkbench();
    } else if (code === 'KeyY') {
      this.callbacks.onOpenDiplomacy();
    } else if (code === 'KeyG') {
      this.callbacks.onOpenEmoteWheel();
    } else if (code === 'KeyT') {
      if (this.callbacks.onOpenQuickChat) {
        this.callbacks.onOpenQuickChat();
      } else {
        this.callbacks.onOpenEmoteWheel();
      }
    } else if (code === 'KeyL') {
      const next = this.cycleTimeOfDay();
      this.callbacks.onToast(`Lighting switched to ${next.toUpperCase()}.`, 'cyan');
    } else if (code === 'KeyM') {
      const m = this.toggleMute();
      this.callbacks.onToast(m ? 'Audio muted.' : 'Audio enabled.', 'cyan');
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.mode !== 'playing' || this.paused) return;
    this.audio.unlock();
    if (e.button === 2) {
      this.aiming = true;
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    this.mouseDown = true;
    this.isDraggingLook = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.buildMode) {
      this.placeBuildPiece();
    } else {
      this.tryFireBlaster();
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (e.button === 2) {
      this.aiming = false;
    } else {
      this.mouseDown = false;
    }
    this.isDraggingLook = false;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.mode !== 'playing' || this.paused) return;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX || 0;
      dy = e.movementY || 0;
    } else if (this.isDraggingLook) {
      dx = e.clientX - this.lastPointerX;
      dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
    if (dx !== 0 || dy !== 0) {
      this.camYaw -= dx * 0.0045;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0038, 0.14, 1.15);
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (this.mode !== 'playing' || this.paused || !this.buildMode) return;
    const order: BuildPieceType[] = ['wall', 'ramp', 'floor'];
    const idx = order.indexOf(this.buildPiece);
    const next = order[(idx + (e.deltaY > 0 ? 1 : 2)) % order.length];
    this.setBuildPiece(next);
  }

  private tryJump(): void {
    if (this.grounded) {
      this.pvy = 13.8;
      this.grounded = false;
      this.activeEmote = null;
      this.audio.playClick();
    }
  }

  private tryInteract(): void {
    // 1. If in vehicle, exit
    if (this.activeCar) {
      const sideX = Math.cos(this.activeCar.yaw) * 3.1;
      const sideZ = -Math.sin(this.activeCar.yaw) * 3.1;
      this.px = this.activeCar.x + sideX;
      this.pz = this.activeCar.z + sideZ;
      this.py = this.activeCar.y;
      this.activeCar = null;
      this.playerRig.root.visible = true;
      this.playerShadow.visible = true;
      this.audio.updateEngine(false, 0, false);
      this.audio.playClick();
      return;
    }

    // 2. Check Loot Chests
    for (const chest of this.chests) {
      if (!chest.opened && Math.hypot(chest.x - this.px, chest.z - this.pz) < 4.2) {
        this.openChest(chest);
        return;
      }
    }

    // 3. Check Portals
    for (const p of this.portals) {
      if (Math.hypot(p.x - this.px, p.z - this.pz) < 4.8) {
        this.enterPortal(p.id);
        return;
      }
    }

    // 4. Check Cars
    let nearestCar: CarEntity | null = null;
    let bestDist = 5.4;
    for (const car of this.cars) {
      const d = Math.hypot(car.x - this.px, car.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        nearestCar = car;
      }
    }
    if (nearestCar) {
      this.activeCar = nearestCar;
      this.buildMode = false;
      this.buildPreviewGroup.visible = false;
      this.activeEmote = null;
      this.playerRig.root.visible = false;
      this.playerShadow.visible = false;
      this.audio.playClick();
      this.callbacks.onToast('Entered Sports Car · Shift to Boost · Space to Drift', 'cyan');
    }
  }

  private openChest(chest: ChestEntity): void {
    chest.opened = true;
    chest.respawnTimer = 45;
    chest.lid.rotation.x = -1.1;
    chest.lid.position.set(0, 1.32, -0.45);
    chest.beacon.visible = false;
    this.audio.playChestOpen();
    this.spawnBurst(chest.x, 1.3, chest.z, 0xfbbf24, 14);

    this.shield = Math.min(this.maxShield, this.shield + 60);
    this.health = Math.min(this.maxHealth, this.health + 40);
    (['rifle', 'shotgun', 'sniper'] as WeaponId[]).forEach((wid) => {
      this.ammoMap[wid] = this.getEffectiveWeaponStats(wid).magSize;
    });
    this.addReward(chest.x, 2.2, chest.z, 250, 35, 120, 40);
    this.callbacks.onToast('Loot Chest! +$250 · +35 Oras · Shield & Ammo Refilled', 'amber');
  }

  private enterPortal(id: 'obby' | 'arena'): void {
    this.audio.playPortal();
    this.portalMode = id;
    if (id === 'obby') {
      this.obbyTimer = 0;
      this.obbyCheckpoint = 0;
      this.obbyRespawn.set(0, 12.2, -24);
      this.px = 0;
      this.py = 12.4;
      this.pz = -24;
      this.pvx = 0;
      this.pvy = 0;
      this.pvz = 0;
      this.callbacks.onToast('Sky Obby started! Reach the golden trophy!', 'cyan');
    } else {
      this.arenaWave = 1;
      this.arenaScore = 0;
      this.px = this.arenaCenter.x;
      this.py = 0.2;
      this.pz = this.arenaCenter.z + 12;
      this.shield = this.maxShield;
      this.health = this.maxHealth;
      this.spawnArenaWave(1);
      this.callbacks.onToast('Survival Arena — Wave 1 incoming!', 'red');
    }
  }

  private spawnArenaWave(wave: number): void {
    const count = 3 + wave * 2;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      this.spawnDrone(
        'arena',
        this.arenaCenter.x + Math.cos(a) * 16,
        5.5 + (i % 2) * 2,
        this.arenaCenter.z + Math.sin(a) * 16,
      );
    }
  }

  private tryFireBlaster(): void {
    if (this.experienceMode !== 'arena') {
      if (this.activeGadget === 'grapple') {
        this.fireSkyGrapple();
      } else if (this.activeGadget === 'blaster') {
        this.fireNeonUtilityBlaster();
      } else {
        this.firePulseBlaster();
      }
      return;
    }
    if (this.fireCooldown > 0 || this.respawning || this.reloading) return;
    const stats = this.getEffectiveWeaponStats(this.activeWeapon);
    if (this.ammoMap[this.activeWeapon] <= 0) {
      this.triggerReload();
      return;
    }

    this.ammoMap[this.activeWeapon] -= 1;
    this.fireCooldown = stats.cooldown;
    this.activeEmote = null;
    this.audio.playWeaponShot(this.activeWeapon, stats.suppressor);

    const originX = this.activeCar ? this.activeCar.x : this.px;
    const originY = this.activeCar ? this.activeCar.y + 1.9 : this.py + 1.65;
    const originZ = this.activeCar ? this.activeCar.z : this.pz;

    const dirX = -Math.sin(this.camYaw) * Math.cos(this.camPitch * 0.45);
    const dirY = -Math.sin(this.camPitch * 0.22) + 0.03;
    const dirZ = -Math.cos(this.camYaw) * Math.cos(this.camPitch * 0.45);

    // Slight magnetism to nearest drone, convoy, or hostile bot inside cone
    let bestDirX = dirX;
    let bestDirY = dirY;
    let bestDirZ = dirZ;
    let bestDot = 0.9;
    const aimCandidates: Array<{ x: number; y: number; z: number }> = this.drones.map((d) => ({ x: d.x, y: d.y, z: d.z }));
    if (this.convoy && this.convoy.active) {
      aimCandidates.push({ x: this.convoy.x, y: 2.5, z: this.convoy.z });
    }
    this.squadBots.forEach((b) => {
      if (b.alive && this.getStanceForTeam(b.team) === 'hostile') {
        aimCandidates.push({ x: b.x, y: b.y + 1.4, z: b.z });
      }
    });
    for (const c of aimCandidates) {
      const vx = c.x - originX;
      const vy = c.y - originY;
      const vz = c.z - originZ;
      const len = Math.hypot(vx, vy, vz);
      if (len > 1 && len < stats.base.baseRange) {
        const dot = (vx * dirX + vy * dirY + vz * dirZ) / len;
        if (dot > bestDot) {
          bestDot = dot;
          bestDirX = vx / len;
          bestDirY = vy / len;
          bestDirZ = vz / len;
        }
      }
    }

    const tracerHex = new THREE.Color(stats.cust.tracerColor).getHex();

    // Hyper-real muzzle flash + dynamic PointLight illuminating nearby walls!
    this.muzzleFlashTimer = 0.075;
    this.muzzleFlashMesh.visible = true;
    const mx = originX + bestDirX * 1.45;
    const my = originY;
    const mz = originZ + bestDirZ * 1.45;
    this.muzzleFlashMesh.position.set(mx, my, mz);
    this.muzzleFlashMesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    (this.muzzleFlashMesh.material as THREE.MeshBasicMaterial).color.set(tracerHex);
    this.muzzleFlashMesh.scale.setScalar(this.activeWeapon === 'shotgun' ? 1.65 : this.activeWeapon === 'sniper' ? 2.0 : 1.05);
    this.muzzleLight.position.set(mx, my, mz);
    this.muzzleLight.color.setHex(tracerHex);
    this.muzzleLight.intensity = this.activeWeapon === 'sniper' ? 14 : this.activeWeapon === 'shotgun' ? 11 : 7;

    this.crosshairBloom = Math.min(1.0, this.crosshairBloom + (this.activeWeapon === 'shotgun' ? 0.5 : 0.22));
    this.recoilKick = Math.min(0.08, this.recoilKick + stats.recoil);

    // Eject spinning brass / energy shell casing laterally
    this.ejectShellCasing(originX, originY, originZ, bestDirX, bestDirZ, this.activeWeapon === 'sniper' ? tracerHex : 0xfbbf24);

    const isAds = this.aiming || this.touchAim;
    const spreadEff = stats.spread * (isAds ? 0.45 : 1.0) * (1 + this.crosshairBloom * 0.4);

    for (let p = 0; p < stats.base.pellets; p += 1) {
      const sx = bestDirX + (Math.random() - 0.5) * spreadEff;
      const sy = bestDirY + (Math.random() - 0.5) * spreadEff * 0.55;
      const sz = bestDirZ + (Math.random() - 0.5) * spreadEff;
      const slen = Math.hypot(sx, sy, sz) || 1;
      const bolt = this.createPlasmaBolt(
        originX + (sx / slen) * 1.35,
        originY,
        originZ + (sz / slen) * 1.35,
        sx,
        sy,
        sz,
        tracerHex,
        this.activeWeapon === 'sniper' ? 'sniper' : this.activeWeapon === 'shotgun' ? 'pellet' : 'bolt',
      );
      this.projectiles.push({
        mesh: bolt,
        x: bolt.position.x,
        y: bolt.position.y,
        z: bolt.position.z,
        vx: (sx / slen) * stats.speed,
        vy: (sy / slen) * stats.speed,
        vz: (sz / slen) * stats.speed,
        life: stats.base.baseRange / stats.speed,
        fromEnemy: false,
        owner: 'player',
        damage: stats.damage,
        pierce: this.activeWeapon === 'sniper' ? 2 : 0,
        colorHex: tracerHex,
        trailAccum: 0,
      });
    }

    if (this.ammoMap[this.activeWeapon] <= 0) {
      this.triggerReload();
    }
  }

  private createPlasmaBolt(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    colorHex: number,
    kind: 'bolt' | 'pellet' | 'sniper',
  ): THREE.Group {
    const group = new THREE.Group();
    const coreLen = kind === 'sniper' ? 2.4 : kind === 'pellet' ? 0.52 : 1.05;
    const coreRad = kind === 'sniper' ? 0.08 : kind === 'pellet' ? 0.065 : 0.085;
    // White-hot plasma core
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(coreRad, coreRad, coreLen, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    core.rotation.x = Math.PI * 0.5;
    group.add(core);
    // Colored energy jacket/halo
    const jacket = new THREE.Mesh(
      new THREE.CylinderGeometry(coreRad * 2.2, coreRad * 1.8, coreLen * 1.25, 6),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    jacket.rotation.x = Math.PI * 0.5;
    group.add(jacket);
    group.position.set(x, y, z);
    group.lookAt(x + dx, y + dy, z + dz);
    this.scene.add(group);
    return group;
  }

  private ejectShellCasing(x: number, y: number, z: number, dirX: number, dirZ: number, colorHex: number): void {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.25,
    });
    const m = new THREE.Mesh(this.fxShellGeo, mat);
    m.position.set(x + dirX * 0.4, y + 0.08, z + dirZ * 0.4);
    this.scene.add(m);
    const rightX = -dirZ;
    const rightZ = dirX;
    this.shells.push({
      mesh: m,
      vx: rightX * (3.2 + Math.random() * 1.6) + (Math.random() - 0.5) * 0.8,
      vy: 3.4 + Math.random() * 1.4,
      vz: rightZ * (3.2 + Math.random() * 1.6) + (Math.random() - 0.5) * 0.8,
      rx: 12 + Math.random() * 10,
      rz: 8 + Math.random() * 10,
      life: 0.85,
    });
    if (this.shells.length > 36) {
      const old = this.shells.shift();
      if (old) {
        this.scene.remove(old.mesh);
        (old.mesh.material as THREE.Material).dispose();
      }
    }
  }

  private spawnShockwave(x: number, y: number, z: number, colorHex: number, maxScale = 3.2): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.fxRingGeo, mat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, Math.max(0.09, y), z);
    this.scene.add(m);
    this.shockwaves.push({ mesh: m, life: 0.34, maxLife: 0.34, maxScale });
  }

  private fireNeonUtilityBlaster(): void {
    if (this.fireCooldown > 0 || this.respawning) return;
    this.fireCooldown = 0.22;
    this.activeEmote = null;
    const neonHex = this.neonPalette[this.neonPaletteIdx % this.neonPalette.length];
    this.neonPaletteIdx += 1;
    this.audio.playNeonBlaster();

    const originX = this.activeCar ? this.activeCar.x : this.px;
    const originY = this.activeCar ? this.activeCar.y + 1.9 : this.py + 1.65;
    const originZ = this.activeCar ? this.activeCar.z : this.pz;

    const dirX = -Math.sin(this.camYaw) * Math.cos(this.camPitch * 0.45);
    const dirY = -Math.sin(this.camPitch * 0.22) + 0.03;
    const dirZ = -Math.cos(this.camYaw) * Math.cos(this.camPitch * 0.45);

    // Friendly magnetism toward Stunt Targets, Crates, and Players/Squadmates
    let bestDirX = dirX;
    let bestDirY = dirY;
    let bestDirZ = dirZ;
    let bestDot = 0.88;
    const candidates: Array<{ x: number; y: number; z: number }> = [];
    this.stuntTargets.forEach((t) => {
      if (t.alive) candidates.push({ x: t.x, y: t.y, z: t.z });
    });
    this.crates.forEach((c) => {
      if (c.alive) candidates.push({ x: c.x, y: 1.1, z: c.z });
    });
    this.remotePlayers.forEach((rp) => {
      candidates.push({ x: rp.x, y: rp.y + 1.4, z: rp.z });
    });
    this.squadBots.forEach((b) => {
      if (b.alive) candidates.push({ x: b.x, y: b.y + 1.4, z: b.z });
    });
    for (const c of candidates) {
      const vx = c.x - originX;
      const vy = c.y - originY;
      const vz = c.z - originZ;
      const len = Math.hypot(vx, vy, vz);
      if (len > 1 && len < 68) {
        const dot = (vx * dirX + vy * dirY + vz * dirZ) / len;
        if (dot > bestDot) {
          bestDot = dot;
          bestDirX = vx / len;
          bestDirY = vy / len;
          bestDirZ = vz / len;
        }
      }
    }

    // Bright neon muzzle flash (zero shell casings!)
    this.muzzleFlashTimer = 0.07;
    this.muzzleFlashMesh.visible = true;
    const mx = originX + bestDirX * 1.45;
    const my = originY;
    const mz = originZ + bestDirZ * 1.45;
    this.muzzleFlashMesh.position.set(mx, my, mz);
    this.muzzleFlashMesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    (this.muzzleFlashMesh.material as THREE.MeshBasicMaterial).color.set(neonHex);
    this.muzzleFlashMesh.scale.setScalar(1.25);
    this.muzzleLight.position.set(mx, my, mz);
    this.muzzleLight.color.setHex(neonHex);
    this.muzzleLight.intensity = 9;

    this.crosshairBloom = Math.min(0.65, this.crosshairBloom + 0.16);
    this.recoilKick = Math.min(0.04, this.recoilKick + 0.015);

    const speed = 78;
    const bolt = this.createPlasmaBolt(
      originX + bestDirX * 1.35,
      originY,
      originZ + bestDirZ * 1.35,
      bestDirX,
      bestDirY,
      bestDirZ,
      neonHex,
      'bolt',
    );
    this.projectiles.push({
      mesh: bolt,
      x: bolt.position.x,
      y: bolt.position.y,
      z: bolt.position.z,
      vx: bestDirX * speed,
      vy: bestDirY * speed,
      vz: bestDirZ * speed,
      life: 1.05,
      fromEnemy: false,
      owner: 'player',
      damage: 0,
      pierce: 0,
      colorHex: neonHex,
      trailAccum: 0,
      isUtility: true,
    });
  }

  private spawnNeonConfetti(x: number, y: number, z: number, count = 14): void {
    const n = Math.min(count, 20);
    for (let i = 0; i < n; i += 1) {
      const hex = this.neonPalette[i % this.neonPalette.length];
      const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(this.fxSparkGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 18,
        vy: 4.5 + Math.random() * 12,
        vz: (Math.random() - 0.5) * 18,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        scale0: 0.75 + Math.random() * 0.9,
      });
    }
  }

  private spawnNeonPaintSplat(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    normal: 'up' | 'wallX' | 'wallZ',
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.fxSplatGeo, mat);
    if (normal === 'up') {
      m.rotation.x = -Math.PI * 0.5;
      m.position.set(x, Math.max(0.11, y), z);
    } else if (normal === 'wallX') {
      m.rotation.y = Math.PI * 0.5;
      m.position.set(x, Math.max(0.5, y), z);
    } else {
      m.position.set(x, Math.max(0.5, y), z);
    }
    const scale0 = 0.75 + Math.random() * 0.85;
    m.scale.setScalar(scale0);
    this.scene.add(m);
    this.paintSplats.push({ mesh: m, life: 3.6, maxLife: 3.6, scale0 });
    if (this.paintSplats.length > 36) {
      const old = this.paintSplats.shift();
      if (old) {
        this.scene.remove(old.mesh);
        (old.mesh.material as THREE.Material).dispose();
      }
    }
  }

  private popStuntTarget(t: StuntTargetEntity): void {
    if (!t.alive) return;
    t.alive = false;
    t.respawnTimer = 18;
    t.mesh.visible = false;
    this.audio.playTargetPop();
    this.spawnNeonConfetti(t.x, t.y, t.z, 18);
    this.spawnShockwave(t.x, Math.max(0.2, t.y - 0.5), t.z, t.colorHex, 3.8);
    this.addReward(t.x, t.y + 1.0, t.z, 150, 8, 75, 0);
    this.popups.push({
      id: `pop_${Math.random()}`,
      text: 'TARGET +8 ORAS!',
      color: '#fde047',
      x: t.x,
      y: t.y + 1.6,
      z: t.z,
      life: 1.25,
      maxLife: 1.25,
      isCrit: true,
    });
  }

  private ensureGrappleRig(): void {
    if (!this.grappleBeamMesh) {
      const beamGeo = new THREE.CylinderGeometry(0.085, 0.115, 1, 10, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.grappleBeamMesh = new THREE.Mesh(beamGeo, beamMat);
      this.grappleBeamMesh.visible = false;
      this.grappleBeamMesh.frustumCulled = false;
      this.scene.add(this.grappleBeamMesh);
    }

    if (this.grapplePulseRings.length === 0) {
      for (let i = 0; i < 3; i += 1) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.055, 8, 20),
          new THREE.MeshBasicMaterial({
            color: i === 1 ? 0xffffff : 0x38bdf8,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        ring.visible = false;
        ring.frustumCulled = false;
        this.scene.add(ring);
        this.grapplePulseRings.push(ring);
      }
    }

    if (!this.grappleAnchorSpark) {
      this.grappleAnchorSpark = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 12),
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      this.grappleAnchorSpark.visible = false;
      this.scene.add(this.grappleAnchorSpark);
    }

    if (!this.grappleReticleGroup) {
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.92, 28),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthTest: false,
        }),
      );
      const inner = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.3, 4),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthTest: false,
        }),
      );
      grp.add(outer);
      grp.add(inner);
      grp.visible = false;
      grp.renderOrder = 25;
      this.scene.add(grp);
      this.grappleReticleGroup = grp;
    }
  }

  private updateGrappleVisuals(dt: number): void {
    const canShowAim =
      this.mode === 'playing' &&
      !this.paused &&
      !this.respawning &&
      !this.activeCar &&
      !this.buildMode &&
      this.experienceMode !== 'arena' &&
      this.activeGadget === 'grapple';

    if (!canShowAim && !this.grappleActive) {
      if (this.grappleReticleGroup) this.grappleReticleGroup.visible = false;
      if (this.grappleBeamMesh) this.grappleBeamMesh.visible = false;
      if (this.grappleAnchorSpark) this.grappleAnchorSpark.visible = false;
      this.grapplePulseRings.forEach((r) => {
        r.visible = false;
      });
      this.grappleHasLock = false;
      return;
    }

    this.ensureGrappleRig();

    // Live Raycaster up to 120 units from camera/crosshair center
    if (canShowAim && !this.grappleActive) {
      this.grappleRaycaster.near = 1.5;
      this.grappleRaycaster.far = 120;
      this.grappleRaycaster.setFromCamera(this.grappleAimNdc, this.camera);
      const targets: THREE.Object3D[] =
        this.customWorldGroup.children.length > 0
          ? [...this.grappleSurfaces, this.customWorldGroup]
          : this.grappleSurfaces;
      const hits = this.grappleRaycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        const hit = hits[0];
        this.grappleHasLock = true;
        this.grappleAimHit.copy(hit.point);
        if (hit.face) {
          this.grappleAimNormal
            .copy(hit.face.normal)
            .transformDirection(hit.object.matrixWorld)
            .normalize();
        } else {
          this.grappleAimNormal.set(0, 1, 0);
        }
        if (this.grappleReticleGroup) {
          this.grappleReticleGroup.visible = true;
          this.grappleReticleGroup.position
            .copy(this.grappleAimHit)
            .addScaledVector(this.grappleAimNormal, 0.14);
          this.grappleReticleGroup.lookAt(
            this.grappleAimHit.x + this.grappleAimNormal.x,
            this.grappleAimHit.y + this.grappleAimNormal.y,
            this.grappleAimHit.z + this.grappleAimNormal.z,
          );
          const pulse = 1 + Math.sin(this.time * 8) * 0.14;
          this.grappleReticleGroup.scale.setScalar(pulse);
        }
      } else {
        this.grappleHasLock = false;
        if (this.grappleReticleGroup) this.grappleReticleGroup.visible = false;
      }
    } else if (this.grappleReticleGroup) {
      this.grappleReticleGroup.visible = false;
    }

    // Active 3D tether beam + animated energy pulse rings + anchor spark sphere
    if (this.grappleActive && this.grappleBeamMesh && this.grappleAnchorSpark) {
      const rightX = Math.cos(this.pyaw);
      const rightZ = -Math.sin(this.pyaw);
      this.grappleBeamStart.set(
        this.px + rightX * 0.42,
        this.py + 1.38,
        this.pz + rightZ * 0.42,
      );
      this.grappleBeamDir.subVectors(this.grappleTarget, this.grappleBeamStart);
      const len = Math.max(0.25, this.grappleBeamDir.length());
      const unitDir = this.grappleBeamDir.multiplyScalar(1 / len);

      this.grappleBeamQuat.setFromUnitVectors(this.grappleBeamUp, unitDir);
      this.grappleBeamMesh.visible = true;
      this.grappleBeamMesh.position
        .copy(this.grappleBeamStart)
        .addScaledVector(unitDir, len * 0.5);
      this.grappleBeamMesh.quaternion.copy(this.grappleBeamQuat);
      const beamPulse = 1 + Math.sin(this.time * 32) * 0.22;
      this.grappleBeamMesh.scale.set(beamPulse, len, beamPulse);

      this.grappleAnchorSpark.visible = true;
      this.grappleAnchorSpark.position.copy(this.grappleTarget);
      const sparkScale = 0.85 + Math.sin(this.time * 28) * 0.3;
      this.grappleAnchorSpark.scale.setScalar(sparkScale);

      this.grapplePulseRings.forEach((ring, i) => {
        ring.visible = true;
        const frac = (this.time * 3.4 + i / this.grapplePulseRings.length) % 1;
        ring.position
          .copy(this.grappleBeamStart)
          .addScaledVector(unitDir, frac * len);
        ring.lookAt(this.grappleTarget);
        const rScale = 0.75 + Math.sin(frac * Math.PI) * 0.65;
        ring.scale.setScalar(rScale);
      });
    } else if (!this.grappleActive) {
      if (this.grappleBeamMesh) this.grappleBeamMesh.visible = false;
      if (this.grappleAnchorSpark) this.grappleAnchorSpark.visible = false;
      this.grapplePulseRings.forEach((r) => {
        r.visible = false;
      });
    }

    if (this.grappleWasActiveAtArrival && !this.grappleActive) {
      this.grappleWasActiveAtArrival = false;
      this.spawnShockwave(this.px, this.py + 0.4, this.pz, 0x22d3ee, 2.2);
    }
    void dt;
  }

  private fireSkyGrapple(): void {
    if (this.fireCooldown > 0 || this.respawning) return;
    if (this.activeCar) {
      this.callbacks.onToast('Exit vehicle (E) to fire the Sky-Grapple Hook!', 'cyan');
      return;
    }
    this.ensureGrappleRig();
    this.fireCooldown = 0.35;
    this.activeEmote = null;

    // 1. Fresh Three.js Raycaster from camera/crosshair up to 120 units
    let bestAnchor: THREE.Vector3 | null = null;
    let bestNormal = new THREE.Vector3(0, 1, 0);
    let isRoof = false;

    this.grappleRaycaster.near = 1.5;
    this.grappleRaycaster.far = 120;
    this.grappleRaycaster.setFromCamera(this.grappleAimNdc, this.camera);
    const targets: THREE.Object3D[] =
      this.customWorldGroup.children.length > 0
        ? [...this.grappleSurfaces, this.customWorldGroup]
        : this.grappleSurfaces;
    const hits = this.grappleRaycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      bestAnchor = hits[0].point.clone();
      if (hits[0].face) {
        bestNormal
          .copy(hits[0].face.normal)
          .transformDirection(hits[0].object.matrixWorld)
          .normalize();
      }
      isRoof = bestAnchor.y > 4;
    }

    // 2. Fallback: nearest glowing Secret / Sky-Ring along look cone
    if (!bestAnchor) {
      const lookDir = new THREE.Vector3();
      this.camera.getWorldDirection(lookDir);
      let bestScore = -1;
      this.secrets.forEach((s) => {
        if (s.found) return;
        const vx = s.x - this.px;
        const vy = s.y - (this.py + 1.5);
        const vz = s.z - this.pz;
        const dist = Math.hypot(vx, vy, vz);
        if (dist > 4 && dist < 110) {
          const dot = (vx * lookDir.x + vy * lookDir.y + vz * lookDir.z) / dist;
          if (dot > 0.72 && dot > bestScore) {
            bestScore = dot;
            bestAnchor = new THREE.Vector3(s.x, s.y + 0.6, s.z);
            isRoof = s.y > 8;
          }
        }
      });
    }

    // 3. Fallback: zip forward/up along camera aim if aiming at open sky
    if (!bestAnchor) {
      const lookDir = new THREE.Vector3();
      this.camera.getWorldDirection(lookDir);
      bestAnchor = new THREE.Vector3(
        THREE.MathUtils.clamp(this.px + lookDir.x * 32, -WORLD_LIMIT, WORLD_LIMIT),
        Math.min(58, Math.max(8, this.py + Math.max(10, lookDir.y * 30))),
        THREE.MathUtils.clamp(this.pz + lookDir.z * 32, -WORLD_LIMIT, WORLD_LIMIT),
      );
      isRoof = false;
    }

    this.grappleTarget.copy(bestAnchor);
    this.grappleNormal.copy(bestNormal);
    this.grappleTargetIsRoof = isRoof;
    this.grappleActive = true;
    this.grappleWasActiveAtArrival = true;
    this.grappleTimer = 1.95;
    this.grounded = false;
    this.audio.playGrappleZip();
    this.spawnShockwave(bestAnchor.x, bestAnchor.y, bestAnchor.z, 0x22d3ee, 3.6);
    this.updateGrappleVisuals(0);
  }

  private firePulseBlaster(): void {
    if (this.fireCooldown > 0 || this.respawning) return;
    this.fireCooldown = 0.2;
    this.activeEmote = null;
    const isAction = this.playStyle === 'action';
    const pulseHex = isAction ? 0xf43f5e : 0x38bdf8;
    this.audio.playWeaponShot('rifle', false);

    const originX = this.activeCar ? this.activeCar.x : this.px;
    const originY = this.activeCar ? this.activeCar.y + 1.9 : this.py + 1.65;
    const originZ = this.activeCar ? this.activeCar.z : this.pz;

    const dirX = -Math.sin(this.camYaw) * Math.cos(this.camPitch * 0.45);
    const dirY = -Math.sin(this.camPitch * 0.22) + 0.03;
    const dirZ = -Math.cos(this.camYaw) * Math.cos(this.camPitch * 0.45);

    this.muzzleFlashTimer = 0.07;
    this.muzzleFlashMesh.visible = true;
    const mx = originX + dirX * 1.45;
    const mz = originZ + dirZ * 1.45;
    this.muzzleFlashMesh.position.set(mx, originY, mz);
    (this.muzzleFlashMesh.material as THREE.MeshBasicMaterial).color.set(pulseHex);
    this.muzzleFlashMesh.scale.setScalar(1.2);
    this.muzzleLight.position.set(mx, originY, mz);
    this.muzzleLight.color.setHex(pulseHex);
    this.muzzleLight.intensity = 9;
    this.recoilKick = Math.min(0.05, this.recoilKick + 0.02);

    const speed = 92;
    const bolt = this.createPlasmaBolt(
      originX + dirX * 1.35,
      originY,
      originZ + dirZ * 1.35,
      dirX,
      dirY,
      dirZ,
      pulseHex,
      'bolt',
    );
    this.projectiles.push({
      mesh: bolt,
      x: bolt.position.x,
      y: bolt.position.y,
      z: bolt.position.z,
      vx: dirX * speed,
      vy: dirY * speed,
      vz: dirZ * speed,
      life: 1.0,
      fromEnemy: false,
      owner: 'player',
      damage: isAction ? 26 : 0,
      pierce: 0,
      colorHex: pulseHex,
      trailAccum: 0,
      isPulse: true,
    });
  }

  private getBuildTransform(): { x: number; y: number; z: number; yaw: number } {
    const dist = 5.5;
    const rawX = this.px - Math.sin(this.camYaw) * dist;
    const rawZ = this.pz - Math.cos(this.camYaw) * dist;
    const snappedX = Math.round(rawX / 4) * 4;
    const snappedZ = Math.round(rawZ / 4) * 4;
    const snappedY = Math.round(this.py / 3) * 3;
    const yaw = Math.round(this.camYaw / (Math.PI * 0.5)) * (Math.PI * 0.5);
    return { x: snappedX, y: snappedY, z: snappedZ, yaw };
  }

  private placeBuildPiece(): void {
    const cost = this.buildPiece === 'ramp' ? 25 : 20;
    if (this.materials < cost) {
      this.callbacks.onToast(`Need ${cost} Materials — smash crates to harvest!`, 'red');
      return;
    }
    const tf = this.getBuildTransform();
    const color = new THREE.Color(this.buildColorHex);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.65,
      map: this.textures.energyGrid,
      transparent: true,
      opacity: 0.78,
      roughness: 0.25,
      metalness: 0.3,
    });
    let mesh: THREE.Mesh;
    if (this.buildPiece === 'wall') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(5, 3.8, 0.38), mat);
      mesh.position.set(tf.x, tf.y + 1.9, tf.z);
    } else if (this.buildPiece === 'ramp') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(5, 0.34, 6), mat);
      mesh.position.set(tf.x, tf.y + 1.65, tf.z);
      mesh.rotation.x = -0.58;
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 5), mat);
      mesh.position.set(tf.x, tf.y + 0.15, tf.z);
    }
    mesh.rotation.y = tf.yaw;
    this.scene.add(mesh);

    this.builds.push({
      id: `bld_${Date.now()}_${Math.random()}`,
      type: this.buildPiece,
      mesh,
      x: tf.x,
      y: tf.y,
      z: tf.z,
      yaw: tf.yaw,
    });

    // Cap builds to keep performance ultra crisp
    if (this.builds.length > 48) {
      const oldest = this.builds.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        oldest.mesh.geometry.dispose();
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }

    this.materials -= cost;
    this.callbacks.onCurrencyChange(0, 0, 10, -cost);
    this.audio.playBuild();
    this.spawnBurst(tf.x, tf.y + 1.5, tf.z, color.getHex(), 8);
  }

  private addWantedHeat(amount: number): void {
    if (this.experienceMode !== 'arena') return;
    if (this.portalMode !== 'none') return;
    this.wantedHeat = Math.min(100, this.wantedHeat + amount);
    const nextStars = Math.min(5, Math.ceil(this.wantedHeat / 20));
    if (nextStars > this.wantedStars) {
      this.wantedStars = nextStars;
      this.callbacks.onToast(`Wanted Level ${this.wantedStars} Star${this.wantedStars > 1 ? 's' : ''}!`, 'red');
    }
    this.wantedCooldown = 14;
  }

  private addReward(
    x: number,
    y: number,
    z: number,
    cash: number,
    bux: number,
    xp: number,
    materials = 0,
  ): void {
    this.cash += cash;
    this.cityBux += bux;
    this.xp += xp;
    this.level = 1 + Math.floor(this.xp / 1000);
    this.materials += materials;
    this.callbacks.onCurrencyChange(cash, bux, xp, materials);
    const parts: string[] = [];
    if (cash > 0) parts.push(`+$${cash}`);
    if (bux > 0) parts.push(`+${bux} B`);
    if (materials > 0) parts.push(`+${materials}M`);
    if (parts.length > 0) {
      this.popups.push({
        id: `pop_${Math.random()}`,
        text: parts.join(' '),
        color: bux > 0 ? '#fbbf24' : '#34d399',
        x,
        y,
        z,
        life: 1.25,
        maxLife: 1.25,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(this.fxSparkGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 16,
        vy: 3.5 + Math.random() * 11,
        vz: (Math.random() - 0.5) * 16,
        life: 0.42 + Math.random() * 0.34,
        maxLife: 0.76,
        scale0: 0.65 + Math.random() * 0.85,
      });
    }
  }

  private damagePlayer(amount: number): void {
    if (this.respawning) return;
    if (this.playStyle === 'peaceful' && this.experienceMode !== 'arena') return;
    let remaining = amount;
    if (this.shield > 0) {
      const absorb = Math.min(this.shield, remaining);
      this.shield -= absorb;
      remaining -= absorb;
      this.shieldCrackFlash = this.shield <= 0 ? 1.0 : Math.min(1.0, this.shieldCrackFlash + 0.55);
    } else {
      this.shieldCrackFlash = Math.min(1.0, this.shieldCrackFlash + 0.4);
    }
    this.health = Math.max(0, this.health - remaining);
    this.audio.playHit();
    if (this.health <= 0) {
      this.respawning = true;
      this.respawnTimer = 2.0;
      this.audio.playExplosion();
      this.callbacks.onToast('Downed! Respawning at NEXORA Plaza...', 'red');
    }
  }

  private getGroundHeight(x: number, z: number, currentY: number): number {
    let ground = 0;

    // Central plaza pad
    if (Math.hypot(x, z) < 24.5) ground = Math.max(ground, 0.09);

    // Jump ramps
    for (const r of this.ramps) {
      const dx = x - r.cx;
      const dz = z - r.cz;
      const cos = Math.cos(-r.yaw);
      const sin = Math.sin(-r.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= r.width * 0.5 + 0.6 && Math.abs(lz) <= r.length * 0.5 + 0.4) {
        const t = THREE.MathUtils.clamp((lz + r.length * 0.5) / r.length, 0, 1);
        const ry = t * r.height;
        if (currentY >= ry - 2.2) ground = Math.max(ground, ry);
      }
    }

    // Placed energy floors & ramps
    for (const b of this.builds) {
      if (b.type === 'wall') continue;
      const dx = x - b.x;
      const dz = z - b.z;
      const cos = Math.cos(-b.yaw);
      const sin = Math.sin(-b.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (b.type === 'floor' && Math.abs(lx) <= 2.7 && Math.abs(lz) <= 2.7) {
        const fy = b.y + 0.3;
        if (currentY >= fy - 1.4) ground = Math.max(ground, fy);
      } else if (b.type === 'ramp' && Math.abs(lx) <= 2.7 && Math.abs(lz) <= 3.1) {
        const t = THREE.MathUtils.clamp((3.0 - lz) / 6.0, 0, 1);
        const ry = b.y + t * 3.3;
        if (currentY >= ry - 1.8) ground = Math.max(ground, ry);
      }
    }

    // Sky Obby platforms
    for (const plat of this.obbyPlatforms) {
      const px = plat.mesh.position.x;
      const pz = plat.mesh.position.z;
      const pyTop = plat.baseY;
      if (Math.abs(x - px) <= plat.w * 0.5 + 0.55 && Math.abs(z - pz) <= plat.d * 0.5 + 0.55) {
        if (currentY >= pyTop - 1.4) ground = Math.max(ground, pyTop);
      }
    }

    // Skyscraper rooftops (walkable when grappled or landed on top!)
    for (const c of this.colliders) {
      if (c.maxY < 10) continue;
      if (x >= c.minX - 0.3 && x <= c.maxX + 0.3 && z >= c.minZ - 0.3 && z <= c.maxZ + 0.3) {
        if (currentY >= c.maxY - 2.0) {
          ground = Math.max(ground, c.maxY);
        }
      }
    }

    return ground;
  }

  private resolveBuildingCollision(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let nx = THREE.MathUtils.clamp(x, -WORLD_LIMIT, WORLD_LIMIT);
    let nz = THREE.MathUtils.clamp(z, -WORLD_LIMIT, WORLD_LIMIT);
    let hit = false;
    for (const c of this.colliders) {
      if (this.py >= c.maxY - 0.5) continue;
      if (nx > c.minX - radius && nx < c.maxX + radius && nz > c.minZ - radius && nz < c.maxZ + radius) {
        hit = true;
        const left = nx - (c.minX - radius);
        const right = c.maxX + radius - nx;
        const top = nz - (c.minZ - radius);
        const bottom = c.maxZ + radius - nz;
        const min = Math.min(left, right, top, bottom);
        if (min === left) nx = c.minX - radius;
        else if (min === right) nx = c.maxX + radius;
        else if (min === top) nz = c.minZ - radius;
        else nz = c.maxZ + radius;
      }
    }
    return { x: nx, z: nz, hit };
  }

  private finishMission(): void {
    if (!this.activeMission) return;
    const def = MISSIONS.find((m) => m.id === this.activeMission);
    if (!def) return;
    const alliedBots =
      this.playMode === 'coop'
        ? this.squadBots.filter((b) => this.getStanceForTeam(b.team) === 'allied')
        : [];
    const remoteAllies = Array.from(this.remotePlayers.values()).filter(
      (r) => this.getStanceForTeam(r.team) === 'allied',
    );
    const squadCount = Math.min(8, Math.max(1, 1 + alliedBots.length + remoteAllies.length));
    const perCash = Math.round(def.totalCash / squadCount);
    const perXp = Math.round(def.totalXp / squadCount);
    const perBux = Math.round(def.totalBux / squadCount);

    if (this.missionRunId) {
      this.completedMissionRuns.add(this.missionRunId);
      this.lastVictoryMissionSync = {
        runId: this.missionRunId,
        missionId: def.id,
        status: 'victory',
        progress: this.missionTarget,
        target: this.missionTarget,
        timer: Math.max(0, Math.round(this.missionTimer)),
        elapsed: Number(this.missionElapsed.toFixed(1)),
        startedByUid: 'local',
        startedByName: 'SQUAD',
        squadCount,
        perMemberCash: perCash,
        perMemberXp: perXp,
        perMemberBux: perBux,
        updatedAt: Date.now(),
      };
    }

    this.cash += perCash;
    this.xp += perXp;
    this.cityBux += perBux;
    this.level = 1 + Math.floor(this.xp / 1000);
    this.callbacks.onCurrencyChange(perCash, perBux, perXp, 60);
    this.callbacks.onStatEvent('mission');
    this.audio.playVictory();

    const members = [
      {
        gamertag: 'YOU',
        team: this.playerTeam,
        accentColor: this.playerSettings.accentColor,
        isPlayer: true,
        contribution: this.activeMission === 'extraction' ? 'Extraction Lead' : 'Strike Lead',
      },
      ...remoteAllies.map((r) => ({
        gamertag: r.gamertag,
        team: r.team,
        accentColor: r.accentColor,
        isPlayer: false,
        contribution: 'Live Teammate',
      })),
      ...alliedBots.slice(0, Math.max(0, 7 - remoteAllies.length)).map((b, i) => ({
        gamertag: b.gamertag,
        team: b.team,
        accentColor: b.accentColor,
        isPlayer: false,
        contribution: i === 0 ? 'Flank Support' : i === 1 ? 'Heavy Cover' : 'Squad Recon',
      })),
    ];

    this.callbacks.onMissionVictory({
      missionId: def.id,
      missionTitle: def.title,
      completionTime: this.missionElapsed,
      squadCount,
      totalCash: def.totalCash,
      totalXp: def.totalXp,
      totalBux: def.totalBux,
      perMemberCash: perCash,
      perMemberXp: perXp,
      perMemberBux: perBux,
      members,
    });

    this.activeMission = null;
    this.extractionGroup.visible = false;
    if (this.convoy) {
      this.convoy.active = false;
      this.convoy.mesh.visible = false;
    }
    for (let i = this.drones.length - 1; i >= 0; i -= 1) {
      if (this.drones[i].kind === 'swarm' || this.drones[i].kind === 'escort') {
        this.scene.remove(this.drones[i].mesh);
        this.drones.splice(i, 1);
      }
    }
  }

  private startLoop(): void {
    this.running = true;
    this.lastTs = performance.now();
    const tick = () => {
      if (!this.running) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.scheduleAfterDraw(tick);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private scheduleAfterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (!this.running) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (sync && state === gl.UNSIGNALED) {
        this.rafId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.rafId = window.setTimeout(cb, 80);
      }
    };
    this.rafId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.time += dt;

    // Animate city accents (portals, plaza crystal, chests, obby)
    const crystal = this.scene.getObjectByName('plazaCrystal');
    if (crystal) {
      crystal.rotation.y = this.time * 0.9;
      crystal.position.y = 4.2 + Math.sin(this.time * 2.2) * 0.4;
    }
    this.portals.forEach((p, idx) => {
      p.ring.rotation.z = this.time * (idx === 0 ? 1.4 : -1.4);
      (p.core.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(this.time * 3 + idx) * 0.1;
    });
    if (this.obbyFinishMesh) {
      this.obbyFinishMesh.rotation.y = this.time * 1.8;
      this.obbyFinishMesh.position.y = 25.8 + Math.sin(this.time * 2.6) * 0.4;
    }
    this.obbyPlatforms.forEach((plat) => {
      if (plat.moving) {
        const offset = Math.sin(this.time * plat.moving.speed + plat.moving.phase) * plat.moving.amp;
        if (plat.moving.axis === 'x') plat.mesh.position.x = plat.baseX + offset;
        else plat.mesh.position.z = plat.baseZ + offset;
      }
    });

    // Animate holographic billboards & blinking rooftop helipad beacons
    this.billboards.forEach((bb) => {
      const mat = bb.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.82 + Math.sin(this.time * 2.6 + bb.phase) * 0.14;
    });
    this.helipadBeacons.forEach((b, i) => {
      const s = 0.75 + Math.abs(Math.sin(this.time * 3.8 + i * 0.9)) * 0.65;
      b.scale.setScalar(s);
    });

    // Flyover camera when on Auth or Lobby screen
    if (this.mode === 'flyover') {
      const r = 64;
      const ang = this.time * 0.16;
      this.camera.position.set(Math.cos(ang) * r, 24 + Math.sin(ang * 1.5) * 4, Math.sin(ang) * r);
      this.camera.lookAt(0, 7, 0);
      animateAvatarRig(this.playerRig, this.time, 0, true, 'wave', 0);
      return;
    }

    if (this.paused) return;

    // Timers & combat decay
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.allyBuildGlobalCooldown > 0) this.allyBuildGlobalCooldown -= dt;
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      this.muzzleLight.intensity = Math.max(0, (this.muzzleFlashTimer / 0.075) * 11);
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlashMesh.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }
    this.crosshairBloom = Math.max(0, this.crosshairBloom - dt * 2.4);
    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 12, dt);
    this.shieldCrackFlash = Math.max(0, this.shieldCrackFlash - dt * 2.6);
    this.hitMarkerFlash = Math.max(0, this.hitMarkerFlash - dt * 4.2);
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammoMap[this.activeWeapon] = this.getEffectiveWeaponStats(this.activeWeapon).magSize;
        this.audio.playClick();
      }
    }
    if (this.stuntBannerTimer > 0) {
      this.stuntBannerTimer -= dt;
      if (this.stuntBannerTimer <= 0) this.stuntBanner = null;
    }

    // Handle respawn
    if (this.respawning) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.respawning = false;
        this.health = this.maxHealth;
        this.shield = 50;
        this.px = 0;
        this.py = 0;
        this.pz = 16;
        this.pvx = 0;
        this.pvy = 0;
        this.pvz = 0;
        this.activeCar = null;
        this.playerRig.root.visible = true;
        this.playerShadow.visible = true;
      }
      this.emitHud();
      return;
    }

    // Continuous fire
    if (this.mouseDown && !this.buildMode) {
      this.tryFireBlaster();
    }

    // Move Player or Vehicle
    if (this.activeCar) {
      this.updateVehicle(dt, this.activeCar);
    } else {
      this.updatePlayerOnFoot(dt);
    }

    // Update build mode holographic preview
    if (this.buildMode && !this.activeCar) {
      const tf = this.getBuildTransform();
      this.buildPreviewGroup.visible = true;
      this.buildPreviewGroup.position.set(tf.x, tf.y, tf.z);
      this.buildPreviewGroup.rotation.y = tf.yaw;
      this.buildPreviewWall.visible = this.buildPiece === 'wall';
      this.buildPreviewRamp.visible = this.buildPiece === 'ramp';
      this.buildPreviewFloor.visible = this.buildPiece === 'floor';
    } else {
      this.buildPreviewGroup.visible = false;
    }

    // Auto-trigger portals by walking into them
    if (this.portalMode === 'none' && !this.activeCar) {
      for (const p of this.portals) {
        if (Math.hypot(p.x - this.px, p.z - this.pz) < 2.2) {
          this.enterPortal(p.id);
          break;
        }
      }
    }

    // Update Sky Obby
    if (this.portalMode === 'obby') {
      this.obbyTimer += dt;
      if (this.py < 4) {
        this.px = this.obbyRespawn.x;
        this.py = this.obbyRespawn.y + 0.5;
        this.pz = this.obbyRespawn.z;
        this.pvy = 0;
        this.callbacks.onToast('Fell off! Returned to last checkpoint.', 'amber');
      } else {
        for (const plat of this.obbyPlatforms) {
          if (
            plat.checkpointIndex !== undefined &&
            Math.hypot(this.px - plat.mesh.position.x, this.pz - plat.mesh.position.z) < 3.6 &&
            Math.abs(this.py - plat.baseY) < 2.0
          ) {
            if (plat.checkpointIndex > this.obbyCheckpoint) {
              this.obbyCheckpoint = plat.checkpointIndex;
              this.obbyRespawn.set(plat.mesh.position.x, plat.baseY + 0.2, plat.mesh.position.z);
              this.audio.playCoin();
              if (plat.isFinish) {
                this.callbacks.onStatEvent('obby_win', this.obbyTimer);
                this.addReward(this.px, this.py + 2, this.pz, 1200, 80, 350, 0);
                this.audio.playVictory();
                this.callbacks.onToast(
                  `Sky Obby cleared in ${this.obbyTimer.toFixed(1)}s! +$1,200 · +80 Oras`,
                  'emerald',
                );
                this.leavePortalMode();
                break;
              }
            }
          }
        }
      }
    }

    // Custom Community World live triggers (turbo ramps, bounce pads, moving blocks, laser hoops, lava floors, trophy portals)
    if (this.customWorldPieces.length > 0) {
      this.customWorldGoalCooldown = Math.max(0, this.customWorldGoalCooldown - dt);
      this.customWorldPadCooldown = Math.max(0, this.customWorldPadCooldown - dt);
      this.customWorldLavaCooldown = Math.max(0, this.customWorldLavaCooldown - dt);

      // Animate moving parkour blocks, spinning laser hoops, pulsing lava, and trophy crystals
      for (const node of this.customWorldAnimatedNodes) {
        if (node.type === 'moving_block') {
          node.obj.position.x = node.baseX + Math.sin(this.time * 1.65 + node.phase) * 4.2;
        } else if (node.type === 'laser_hoop') {
          node.obj.rotation.z += dt * 1.8;
          node.obj.position.y = node.baseY + Math.sin(this.time * 2.2 + node.phase) * 0.35;
        } else if (node.type === 'lava_floor') {
          const pulse = 1 + Math.sin(this.time * 5.0 + node.phase) * 0.04;
          node.obj.scale.set(pulse, 1, pulse);
        } else if (node.type === 'trophy_portal') {
          node.obj.rotation.y += dt * 2.6;
          node.obj.position.y = node.baseY + Math.sin(this.time * 3.1) * 0.35;
        }
      }

      const ax = this.activeCar ? this.activeCar.x : this.px;
      const ay = this.activeCar ? this.activeCar.y : this.py;
      const az = this.activeCar ? this.activeCar.z : this.pz;
      for (const p of this.customWorldPieces) {
        const dist = Math.hypot(ax - p.x, az - p.z);
        if (p.type === 'speed_pad' && dist < 3.9 && this.customWorldPadCooldown <= 0) {
          this.customWorldPadCooldown = 0.6;
          if (this.activeCar) {
            this.activeCar.speed = Math.max(this.activeCar.speed, 54);
            this.boostCharge = Math.min(100, this.boostCharge + 45);
          } else {
            this.pvx += Math.sin(this.pyaw) * 20;
            this.pvz += Math.cos(this.pyaw) * 20;
          }
          this.spawnBurst(p.x, p.y + 0.5, p.z, 0xf59e0b, 14);
          this.audio.playNitro();
          this.callbacks.onToast('TURBO BOOST! +Speed Surge', 'amber');
        } else if (p.type === 'bounce_pad' && dist < 3.1 && this.customWorldPadCooldown <= 0) {
          this.customWorldPadCooldown = 0.6;
          if (this.activeCar) {
            this.activeCar.y = Math.max(this.activeCar.y, p.y + 2.2);
          } else {
            this.pvy = 21.5;
            this.grounded = false;
          }
          this.spawnBurst(p.x, p.y + 0.6, p.z, 0xa855f7, 16);
          this.audio.playPortal();
        } else if (p.type === 'laser_hoop' && dist < 3.9 && Math.abs(ay - (p.y + 2.4)) < 4.5 && !this.customWorldTriggeredCheckpoints.has(p.id)) {
          this.customWorldTriggeredCheckpoints.add(p.id);
          this.customWorldHoopCombo += 1;
          const bonusCash = 75 + this.customWorldHoopCombo * 25;
          const bonusBux = 4 + Math.min(10, this.customWorldHoopCombo);
          this.callbacks.onCurrencyChange(bonusCash, bonusBux, 50, 0);
          if (this.activeCar) this.boostCharge = Math.min(100, this.boostCharge + 30);
          this.spawnBurst(p.x, p.y + 3.0, p.z, 0xf43f5e, 18);
          this.audio.playCoin();
          this.callbacks.onToast(`LASER HOOP x${this.customWorldHoopCombo}! +$${bonusCash} · +${bonusBux} ${bonusBux === 1 ? 'Ora' : 'Oras'}`, 'amber');
        } else if (p.type === 'lava_floor' && dist < 3.6 && Math.abs(ay - p.y) < 1.25 && this.customWorldLavaCooldown <= 0) {
          this.customWorldLavaCooldown = 1.4;
          this.spawnBurst(ax, ay + 0.6, az, 0xf97316, 18);
          this.audio.playHit();
          if (this.activeCar) {
            this.activeCar.x = 0;
            this.activeCar.z = 2;
            this.activeCar.y = 0;
            this.activeCar.speed = 0;
          } else {
            this.px = 0;
            this.pz = 2;
            this.py = 0.5;
            this.pvy = 8;
          }
          this.callbacks.onToast('Hot lava bounce! Respawned at start — keep going!', 'amber');
        } else if (p.type === 'checkpoint' && dist < 3.6 && !this.customWorldTriggeredCheckpoints.has(p.id)) {
          this.customWorldTriggeredCheckpoints.add(p.id);
          this.callbacks.onCurrencyChange(50, 3, 40, 0);
          this.spawnBurst(p.x, p.y + 2.5, p.z, 0x38bdf8, 14);
          this.audio.playCoin();
          this.callbacks.onToast('Checkpoint reached! +$50 · +3 Oras', 'cyan');
        } else if ((p.type === 'goal_portal' || p.type === 'trophy_portal') && dist < 4.1 && Math.abs(ay - p.y) < 5.5 && this.customWorldGoalCooldown <= 0) {
          this.customWorldGoalCooldown = 5.0;
          this.customWorldTriggeredCheckpoints.clear();
          this.customWorldHoopCombo = 0;
          this.spawnBurst(p.x, p.y + 3.0, p.z, p.type === 'trophy_portal' ? 0xfacc15 : 0x10b981, 30);
          this.audio.playVictory();
          this.callbacks.onCustomWorldGoal?.(this.customWorldTitle);
        }
      }
    }

    // Update Wanted System (Tactical Action Arena or opt-in Open Action)
    if ((this.experienceMode === 'arena' || this.playStyle === 'action') && this.wantedStars > 0 && this.portalMode === 'none') {
      this.wantedCooldown -= dt;
      this.audio.maybePlaySiren(this.wantedStars);
      const targetPatrolCount = Math.min(4, this.wantedStars);
      const currentPatrols = this.drones.filter((d) => d.kind === 'patrol').length;
      this.droneSpawnTimer -= dt;
      if (currentPatrols < targetPatrolCount && this.droneSpawnTimer <= 0) {
        const ang = Math.random() * Math.PI * 2;
        this.spawnDrone('patrol', this.px + Math.cos(ang) * 34, 8.5, this.pz + Math.sin(ang) * 34);
        this.droneSpawnTimer = 3.2;
      }
      if (this.wantedCooldown <= 0) {
        this.wantedHeat = Math.max(0, this.wantedHeat - dt * 16);
        this.wantedStars = Math.ceil(this.wantedHeat / 20);
        if (this.wantedStars === 0) {
          this.callbacks.onToast('Evaded Patrol Drones — Wanted cleared!', 'emerald');
        }
      }
    }

    // Respawn crates & chests
    this.crates.forEach((c) => {
      if (!c.alive) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.alive = true;
          c.hp = 30;
          c.mesh.visible = true;
        }
      }
    });
    this.chests.forEach((ch) => {
      if (ch.opened) {
        ch.respawnTimer -= dt;
        if (ch.respawnTimer <= 0) {
          ch.opened = false;
          ch.lid.rotation.x = 0;
          ch.lid.position.set(0, 1.12, 0);
          ch.beacon.visible = true;
        }
      }
    });
    this.stuntTargets.forEach((t) => {
      if (t.alive) {
        t.mesh.rotation.y = this.time * 1.6 + t.phase;
        t.core.rotation.x = this.time * 2.8;
        t.core.rotation.z = this.time * 2.2;
        t.y = t.baseY + Math.sin(this.time * 2.4 + t.phase) * 0.45;
        t.mesh.position.y = t.y;
      } else {
        t.respawnTimer -= dt;
        if (t.respawnTimer <= 0) {
          t.alive = true;
          t.mesh.visible = true;
        }
      }
    });

    // Animate & collect the 15 Hidden Exploration Secrets
    this.secrets.forEach((s) => {
      if (s.found) return;
      s.mesh.rotation.y = this.time * (s.kind === 'sky_ring' ? 1.5 : 1.9) + s.phase;
      if (s.kind !== 'alley_chest') {
        s.y = s.baseY + Math.sin(this.time * 2.2 + s.phase) * 0.45;
        s.mesh.position.y = s.y;
      }
      const distXZ = Math.hypot(this.px - s.x, this.pz - s.z);
      const distY = Math.abs(this.py + 1.1 - s.y);
      const pickupR = s.kind === 'sky_ring' ? 3.8 : 2.9;
      if (distXZ < pickupR && distY < 3.2) {
        this.collectSecret(s);
      }
    });

    // Update Active Mission
    this.updateMission(dt);

    // Update Drones, AI Squadmates, Projectiles, Particles, Popups
    this.updateDrones(dt);
    this.updateSquadBots(dt);
    this.updateRemotePlayers(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);

    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += dt * 1.9;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    // Smooth Chase Camera
    this.updateCamera(dt);
    this.updateGrappleVisuals(dt);

    // Throttle HUD snapshots to ~20 Hz so React stays super responsive
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePlayerOnFoot(dt: number): void {
    const fwdInput = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - this.touchMove.y;
    const strafeInput = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) + this.touchMove.x;
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;

    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    let moveX = fwdX * fwdInput + rightX * strafeInput;
    let moveZ = fwdZ * fwdInput + rightZ * strafeInput;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 0.01) {
      moveX /= Math.max(1, moveLen);
      moveZ /= Math.max(1, moveLen);
      this.activeEmote = null;
    }

    const maxSpeed = sprinting ? 17 : 11.2;

    if (this.grappleActive) {
      this.grappleTimer -= dt;
      const dx = this.grappleTarget.x - this.px;
      const dy = this.grappleTarget.y - this.py;
      const dz = this.grappleTarget.z - this.pz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 2.6 || this.grappleTimer <= 0) {
        this.grappleActive = false;
        // Upward rooftop-vault boost + subtle inward ledge push so player lands cleanly on top
        this.pvy = this.grappleTargetIsRoof ? 10.2 : 7.8;
        const hLen = Math.hypot(dx, dz) || 1;
        if (this.grappleTargetIsRoof && hLen > 0.2) {
          this.pvx = (dx / hLen) * 5.8;
          this.pvz = (dz / hLen) * 5.8;
        } else {
          this.pvx = 0;
          this.pvz = 0;
        }
      } else {
        const zipSpeed = 52;
        const step = Math.min(dist, zipSpeed * dt);
        this.px += (dx / dist) * step;
        this.py += (dy / dist) * step;
        this.pz += (dz / dist) * step;
        this.pvy = 0;
        this.grounded = false;
      }
    } else {
      this.pvx = THREE.MathUtils.damp(this.pvx, moveX * maxSpeed, 11, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, moveZ * maxSpeed, 11, dt);

      const nextPos = this.resolveBuildingCollision(this.px + this.pvx * dt, this.pz + this.pvz * dt, 0.72);
      this.px = nextPos.x;
      this.pz = nextPos.z;

      // Gravity & Ground
      this.pvy -= 32 * dt;
      this.py += this.pvy * dt;
      const groundY = this.getGroundHeight(this.px, this.pz, this.py + 0.1);
      if (this.py <= groundY) {
        this.py = groundY;
        this.pvy = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
    }
    const groundY = this.getGroundHeight(this.px, this.pz, this.py + 0.1);

    const speedNorm = Math.min(1.3, Math.hypot(this.pvx, this.pvz) / 11);
    if (moveLen > 0.1) {
      const targetYaw = Math.atan2(moveX, moveZ);
      let deltaYaw = targetYaw - this.pyaw;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.pyaw += deltaYaw * Math.min(1, dt * 12);
    }

    if (this.activeEmote) {
      this.emoteTimer += dt;
      if (this.activeEmote === 'backflip' && this.emoteTimer > 1.15) {
        this.activeEmote = null;
      } else if (this.emoteTimer > 3.6) {
        this.activeEmote = null;
      }
    }

    this.playerStrafeTilt = THREE.MathUtils.damp(this.playerStrafeTilt, strafeInput, 10, dt);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pyaw;
    animateAvatarRig(
      this.playerRig,
      this.time,
      speedNorm,
      this.grounded,
      this.activeEmote,
      this.emoteTimer,
      this.aiming || this.touchAim,
      this.playerStrafeTilt,
      this.recoilKick,
    );

    this.playerShadow.position.set(this.px, groundY + 0.05, this.pz);
    const shScale = THREE.MathUtils.clamp(1.0 - (this.py - groundY) * 0.08, 0.45, 1.0);
    this.playerShadow.scale.setScalar(shScale);
  }

  private updateVehicle(dt: number, car: CarEntity): void {
    const accel = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - this.touchMove.y;
    const steer = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) - (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - this.touchMove.x;
    const drifting = this.keys.has('Space') || this.touchDrift;
    const boosting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost) && this.boostCharge > 2 && accel >= 0;

    const speedMult = 1 + (this.vehicleTuning.speedLevel - 1) * 0.09;
    const driftMult = 1 + (this.vehicleTuning.driftLevel - 1) * 0.14;
    const nitroDrainMult = Math.max(0.45, 1 - (this.vehicleTuning.nitroLevel - 1) * 0.13);
    const nitroRegenMult = 1 + (this.vehicleTuning.nitroLevel - 1) * 0.18;

    // Release drift boost burst!
    if (car.wasDrifting && !drifting && car.driftCharge > 35) {
      const surge = (car.driftCharge / 100) * 18 * speedMult;
      car.speed = Math.min(68, car.speed + surge);
      this.boostCharge = Math.min(100, this.boostCharge + car.driftCharge * 0.35 * nitroRegenMult);
      this.stuntBanner = `DRIFT BOOST +${Math.round(surge * 3)} KM/H`;
      this.stuntBannerTimer = 1.6;
      this.audio.playCoin();
    }
    car.wasDrifting = drifting;

    const topSpeed = (boosting ? 54 : 36) * speedMult;
    if (boosting && !car.wasBoosting) {
      this.audio.playNitro();
    }
    car.wasBoosting = boosting;
    // Dynamic brake light flare when reversing/decelerating/drifting
    const braking = accel < -0.1 || drifting;
    car.brakeLightMat.color.setHex(braking ? 0xff2244 : 0x7f1d1d);
    if (boosting) {
      this.boostCharge = Math.max(0, this.boostCharge - dt * 34 * nitroDrainMult);
      car.nitroMesh.visible = true;
      car.nitroMesh.scale.set(1, 0.8 + Math.random() * 0.65, 1);
    } else {
      this.boostCharge = Math.min(100, this.boostCharge + dt * 16 * nitroRegenMult);
      car.nitroMesh.visible = false;
    }

    if (Math.abs(accel) > 0.05) {
      car.speed += accel * (boosting ? 46 : 28) * speedMult * dt;
    } else {
      car.speed = THREE.MathUtils.damp(car.speed, 0, drifting ? 1.4 : 3.2, dt);
    }
    car.speed = THREE.MathUtils.clamp(car.speed, -18, topSpeed);

    const turnRate = (drifting ? 3.35 * driftMult : 2.2) * (Math.abs(car.speed) > 1.2 ? Math.sign(car.speed) : 0);
    const speedFactor = THREE.MathUtils.clamp(Math.abs(car.speed) / 14, 0, 1);
    car.yaw += steer * turnRate * speedFactor * dt;
    car.steerAngle = THREE.MathUtils.damp(car.steerAngle, steer * 0.42, 10, dt);

    const nextX = car.x + Math.sin(car.yaw) * car.speed * dt;
    const nextZ = car.z + Math.cos(car.yaw) * car.speed * dt;
    const col = this.resolveBuildingCollision(nextX, nextZ, 2.0);
    car.x = col.x;
    car.z = col.z;
    if (col.hit) car.speed *= -0.35;

    // Ramps & Air Time Stunts
    const groundY = this.getGroundHeight(car.x, car.z, car.y + 0.5);
    const prevGround = car.y <= groundY + 0.15;
    if (prevGround && car.vy <= 0.1) {
      const rampSlopeLift = (groundY - car.y) / Math.max(0.016, dt);
      car.y = groundY;
      if (rampSlopeLift > 4.5 && Math.abs(car.speed) > 18) {
        car.vy = Math.min(20, rampSlopeLift * 1.45 + Math.abs(car.speed) * 0.25);
        car.wasAirborne = true;
      } else {
        car.vy = 0;
      }
      if (car.wasAirborne && car.airTime > 0.65) {
        const cashBonus = Math.round(180 + car.airTime * 220);
        this.stuntBanner = `STUNT AIR ${car.airTime.toFixed(1)}s  +$${cashBonus}`;
        this.stuntBannerTimer = 2.6;
        this.addReward(car.x, car.y + 3, car.z, cashBonus, 10, 80, 0);
        this.callbacks.onStatEvent('stunt');
        this.audio.playCoin();
        car.airTime = 0;
        car.wasAirborne = false;
      } else {
        car.airTime = 0;
        car.wasAirborne = false;
      }
    } else {
      car.vy -= 28 * dt;
      car.y += car.vy * dt;
      car.airTime += dt;
      if (car.y < groundY) {
        car.y = groundY;
        car.vy = 0;
      }
    }

    // Drift charge, tire skid marks & sparks
    if (drifting && Math.abs(car.speed) > 12 && car.y <= groundY + 0.2) {
      car.driftTimer += dt;
      car.driftCharge = Math.min(100, car.driftCharge + dt * 62);
      const backX = -Math.sin(car.yaw) * 1.65;
      const backZ = -Math.cos(car.yaw) * 1.65;
      const sideX = Math.cos(car.yaw) * 1.05;
      const sideZ = -Math.sin(car.yaw) * 1.05;
      this.dropSkidMark(car.x + backX + sideX, groundY, car.z + backZ + sideZ, car.yaw);
      this.dropSkidMark(car.x + backX - sideX, groundY, car.z + backZ - sideZ, car.yaw);
      if (Math.random() < 0.45) {
        this.spawnBurst(car.x + backX, car.y + 0.35, car.z + backZ, 0xfbbf24, 1);
      }
      if (car.driftTimer > 1.8) {
        car.driftTimer = 0;
        this.addReward(car.x, car.y + 2.5, car.z, 120, 0, 35, 0);
        this.audio.playCoin();
      }
    } else {
      car.driftTimer = 0;
      car.driftCharge = Math.max(0, car.driftCharge - dt * 55);
    }

    // Smash crates with car
    if (Math.abs(car.speed) > 8) {
      for (const c of this.crates) {
        if (c.alive && Math.hypot(c.x - car.x, c.z - car.z) < 2.8) {
          this.breakCrate(c);
        }
      }
      if (this.convoy && this.convoy.active && Math.hypot(this.convoy.x - car.x, this.convoy.z - car.z) < 5.5) {
        this.damageConvoy(22);
        car.speed *= -0.4;
      }
    }

    // Suspension body roll & pitch squat/dive (+ airborne pitch control)
    const targetRoll = THREE.MathUtils.clamp(-steer * (car.speed / 30) * 0.14, -0.18, 0.18);
    const targetPitch =
      car.y > groundY + 0.4
        ? THREE.MathUtils.clamp(accel * 0.32 - car.vy * 0.02, -0.42, 0.42)
        : THREE.MathUtils.clamp(-accel * 0.06 - car.vy * 0.015, -0.22, 0.22);
    car.bodyRoll = THREE.MathUtils.damp(car.bodyRoll, targetRoll, 9, dt);
    car.bodyPitch = THREE.MathUtils.damp(car.bodyPitch, targetPitch, 9, dt);

    car.mesh.position.set(car.x, car.y, car.z);
    car.mesh.rotation.y = car.yaw;
    car.mesh.rotation.x = car.bodyPitch;
    car.mesh.rotation.z = car.bodyRoll;

    car.wheels.forEach((w) => {
      w.rotation.x += car.speed * dt * 1.4;
    });
    car.frontWheels.forEach((fw) => {
      fw.rotation.y = car.steerAngle;
    });

    this.px = car.x;
    this.py = car.y;
    this.pz = car.z;
    this.pyaw = car.yaw;

    if (!this.isDraggingLook && !this.pointerLocked) {
      const targetCamYaw = car.yaw + Math.PI;
      let d = targetCamYaw - this.camYaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.camYaw += d * Math.min(1, dt * 3.8);
    }

    const speedKmh = Math.round(Math.abs(car.speed) * 4.2);
    const gear = car.speed < -2 ? -1 : Math.min(5, Math.max(1, Math.ceil(speedKmh / 42)));
    this.audio.updateEngine(true, car.speed / 40, boosting, drifting, gear);
  }

  private breakCrate(c: CrateEntity): void {
    if (!c.alive) return;
    c.alive = false;
    c.respawnTimer = 28;
    c.mesh.visible = false;
    this.audio.playCrateBreak();
    this.spawnBurst(c.x, 1.0, c.z, 0xd97706, 10);
    this.addReward(c.x, 1.8, c.z, 120, 0, 35, 35);
    this.callbacks.onStatEvent('crate');
    this.addWantedHeat(10);
  }

  private damageConvoy(amount: number): void {
    if (!this.convoy || !this.convoy.active) return;
    this.convoy.hp = Math.max(0, this.convoy.hp - amount);
    this.missionProgress = this.convoy.maxHp - this.convoy.hp;
    this.spawnBurst(this.convoy.x, 2.5, this.convoy.z, 0xf59e0b, 6);
    if (this.convoy.hp <= 0) {
      this.audio.playExplosion();
      this.spawnBurst(this.convoy.x, 2.5, this.convoy.z, 0xef4444, 24);
      this.finishMission();
    }
  }

  private updateMission(dt: number): void {
    if (!this.activeMission) return;
    this.missionElapsed += dt;
    this.missionTimer -= dt;
    if (this.missionTimer <= 0) {
      this.callbacks.onToast('Mission timer expired! Try again from the Mission Board.', 'red');
      this.activeMission = null;
      this.extractionGroup.visible = false;
      if (this.convoy) {
        this.convoy.active = false;
        this.convoy.mesh.visible = false;
      }
      return;
    }

    if (this.activeMission === 'convoy' && this.convoy && this.convoy.active) {
      const a = CONVOY_WAYPOINTS[this.convoy.pathIndex];
      const b = CONVOY_WAYPOINTS[(this.convoy.pathIndex + 1) % CONVOY_WAYPOINTS.length];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      this.convoy.progress += (11.5 * dt) / dist;
      if (this.convoy.progress >= 1) {
        this.convoy.progress -= 1;
        this.convoy.pathIndex = (this.convoy.pathIndex + 1) % CONVOY_WAYPOINTS.length;
      }
      const p0 = CONVOY_WAYPOINTS[this.convoy.pathIndex];
      const p1 = CONVOY_WAYPOINTS[(this.convoy.pathIndex + 1) % CONVOY_WAYPOINTS.length];
      this.convoy.x = THREE.MathUtils.lerp(p0.x, p1.x, this.convoy.progress);
      this.convoy.z = THREE.MathUtils.lerp(p0.y, p1.y, this.convoy.progress);
      this.convoy.yaw = Math.atan2(p1.x - p0.x, p1.y - p0.y);
      this.convoy.mesh.position.set(this.convoy.x, 0, this.convoy.z);
      this.convoy.mesh.rotation.y = this.convoy.yaw;
    } else if (this.activeMission === 'extraction') {
      EXTRACTION_NODES.forEach((pt, idx) => {
        if (this.extractionCaptured[idx]) return;
        const node = this.extractionNodes[idx];
        node.rotation.y += dt * 1.6;
        if (Math.hypot(this.px - pt.x, this.pz - pt.y) < 6.5) {
          this.extractionCaptured[idx] = true;
          node.visible = false;
          this.missionProgress += 1;
          this.audio.playChestOpen();
          this.spawnBurst(pt.x, 2, pt.y, 0x22d3ee, 14);
          this.addReward(pt.x, 3, pt.y, 260, 20, 75, 0);
          if (this.missionProgress >= EXTRACTION_NODES.length) {
            this.finishMission();
          }
        }
      });
    }
  }

  private updateDrones(dt: number): void {
    for (let i = this.drones.length - 1; i >= 0; i -= 1) {
      const d = this.drones[i];
      d.rotors.forEach((r) => {
        r.rotation.y += dt * 22;
      });

      const tx = d.kind === 'escort' && this.convoy?.active ? this.convoy.x + Math.cos(this.time + i) * 7 : this.px;
      const tz = d.kind === 'escort' && this.convoy?.active ? this.convoy.z + Math.sin(this.time + i) * 7 : this.pz;
      const dx = tx - d.x;
      const dz = tz - d.z;
      const dist = Math.hypot(dx, dz) || 1;
      const hoverDist = d.kind === 'escort' ? 4 : 13;

      if (dist > hoverDist) {
        const sp = d.kind === 'patrol' ? 11.5 : 8.5;
        d.vx = THREE.MathUtils.damp(d.vx, (dx / dist) * sp, 4, dt);
        d.vz = THREE.MathUtils.damp(d.vz, (dz / dist) * sp, 4, dt);
      } else {
        // orbit
        d.vx = THREE.MathUtils.damp(d.vx, (-dz / dist) * 6, 3, dt);
        d.vz = THREE.MathUtils.damp(d.vz, (dx / dist) * 6, 3, dt);
      }

      d.x += d.vx * dt;
      d.z += d.vz * dt;
      d.y = (d.kind === 'arena' ? 5.2 : 6.2) + Math.sin(this.time * 3 + i) * 0.7;
      d.mesh.position.set(d.x, d.y, d.z);
      d.mesh.lookAt(this.px, this.py + 1.4, this.pz);

      d.fireCooldown -= dt;
      if (this.experienceMode === 'arena' && d.fireCooldown <= 0 && Math.hypot(this.px - d.x, this.pz - d.z) < 42) {
        d.fireCooldown = d.kind === 'patrol' ? 2.2 : 2.6;
        const bx = this.px - d.x;
        const by = this.py + 1.4 - d.y;
        const bz = this.pz - d.z;
        const len = Math.hypot(bx, by, bz) || 1;
        const bolt = this.createPlasmaBolt(d.x, d.y, d.z, bx, by, bz, 0xef4444, 'bolt');
        this.projectiles.push({
          mesh: bolt,
          x: d.x,
          y: d.y,
          z: d.z,
          vx: (bx / len) * 28,
          vy: (by / len) * 28,
          vz: (bz / len) * 28,
          life: 2.0,
          fromEnemy: true,
          owner: 'enemy',
          damage: d.kind === 'patrol' ? 7 : 6,
          pierce: 0,
          colorHex: 0xef4444,
          trailAccum: 0,
        });
      }
    }
  }

  private placeTacticalAllyBuild(type: 'wall' | 'ramp', x: number, y: number, z: number, yaw: number, colorHex: string): void {
    const color = new THREE.Color(colorHex);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.72,
      map: this.textures.energyGrid,
      transparent: true,
      opacity: 0.76,
      roughness: 0.22,
      metalness: 0.35,
    });
    const mesh =
      type === 'wall'
        ? new THREE.Mesh(new THREE.BoxGeometry(5, 3.8, 0.38), mat)
        : new THREE.Mesh(new THREE.BoxGeometry(5, 0.34, 6), mat);
    if (type === 'wall') {
      mesh.position.set(x, y + 1.9, z);
    } else {
      mesh.position.set(x, y + 1.65, z);
      mesh.rotation.x = -0.58;
    }
    mesh.rotation.y = yaw;
    this.scene.add(mesh);
    this.builds.push({
      id: `ally_bld_${Date.now()}_${Math.random()}`,
      type,
      mesh,
      x,
      y,
      z,
      yaw,
    });
    if (this.builds.length > 52) {
      const oldest = this.builds.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        oldest.mesh.geometry.dispose();
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }
    this.audio.playBuild();
    this.spawnBurst(x, y + 1.5, z, color.getHex(), 8);
    this.spawnShockwave(x, y + 0.12, z, color.getHex(), 3.6);
  }

  private updateSquadBots(dt: number): void {
    if (this.playMode !== 'coop') return;
    let passengers = 0;

    this.squadBots.forEach((bot, idx) => {
      if (!bot.alive) {
        bot.respawnTimer -= dt;
        bot.rig.root.visible = false;
        if (bot.respawnTimer <= 0) {
          bot.alive = true;
          bot.hp = bot.maxHp;
          bot.shield = 50;
          bot.x = this.px + Math.cos(idx * 1.1) * 18;
          bot.z = this.pz + Math.sin(idx * 1.1) * 18;
          bot.rig.root.visible = true;
        }
        return;
      }

      const stance = this.getStanceForTeam(bot.team);
      bot.fireTimer -= dt;
      bot.buildCooldown -= dt;
      bot.scoutCooldown -= dt;

      // Allied bots can ride inside the player's car (up to 4 passengers!)
      if (this.activeCar && stance === 'allied' && passengers < 4) {
        passengers += 1;
        bot.ridingWithPlayer = true;
        bot.rig.root.visible = false;
        bot.x = this.activeCar.x;
        bot.y = this.activeCar.y + 1.5;
        bot.z = this.activeCar.z;
        bot.status = 'Riding Along';
      } else {
        bot.ridingWithPlayer = false;
        bot.rig.root.visible = true;

        // Default anchor movement target
        let targetX = this.px + Math.cos(stance === 'allied' ? this.pyaw + bot.offsetAngle : this.time * 0.25 + bot.offsetAngle) * (stance === 'allied' ? 6.2 : 18 + (idx % 3) * 8);
        let targetZ = this.pz + Math.sin(stance === 'allied' ? this.pyaw + bot.offsetAngle : this.time * 0.25 + bot.offsetAngle) * (stance === 'allied' ? 6.2 : 18 + (idx % 3) * 8);
        let combatTarget: { x: number; y: number; z: number; label: string } | null = null;
        let isScouting = false;

        if (stance === 'allied') {
          // 1. Active Combat & Suppression: acquire closest hostile bot, drone, or convoy
          let bestDist = 48;
          for (const other of this.squadBots) {
            if (!other.alive || other.id === bot.id) continue;
            if (this.getStanceForTeam(other.team) === 'hostile') {
              const dd = Math.hypot(other.x - bot.x, other.z - bot.z);
              if (dd < bestDist) {
                bestDist = dd;
                combatTarget = { x: other.x, y: other.y + 1.4, z: other.z, label: 'Suppressing' };
              }
            }
          }
          for (const d of this.drones) {
            const dd = Math.hypot(d.x - bot.x, d.z - bot.z);
            if (dd < bestDist) {
              bestDist = dd;
              combatTarget = { x: d.x, y: d.y, z: d.z, label: 'Engaging Drone' };
            }
          }
          if (this.convoy && this.convoy.active) {
            const dc = Math.hypot(this.convoy.x - bot.x, this.convoy.z - bot.z);
            if (dc < bestDist) {
              combatTarget = { x: this.convoy.x, y: 2.5, z: this.convoy.z, label: 'Attacking Convoy' };
            }
          }

          if (combatTarget) {
            // Tactical lateral strafing & cover orbit around threat
            const tx = combatTarget.x - bot.x;
            const tz = combatTarget.z - bot.z;
            const td = Math.hypot(tx, tz) || 1;
            const strafe = Math.sin(this.time * 2.1 + bot.coverPhase);
            const desiredRange = 16;
            const pull = (td - desiredRange) * 0.4;
            targetX = bot.x + (tx / td) * pull + (-tz / td) * strafe * 6.5;
            targetZ = bot.z + (tz / td) * pull + (tx / td) * strafe * 6.5;
            bot.status = combatTarget.label;

            // Tactical Building: deploy protective energy wall when player takes heavy damage!
            if (
              (this.health < 55 || this.shieldCrackFlash > 0.35) &&
              this.allyBuildGlobalCooldown <= 0 &&
              bot.buildCooldown <= 0 &&
              !this.activeCar &&
              Math.hypot(bot.x - this.px, bot.z - this.pz) < 26
            ) {
              const wx = combatTarget.x - this.px;
              const wz = combatTarget.z - this.pz;
              const wl = Math.hypot(wx, wz) || 1;
              const wallX = this.px + (wx / wl) * 4.2;
              const wallZ = this.pz + (wz / wl) * 4.2;
              const wallYaw = Math.atan2(wx, wz);
              this.placeTacticalAllyBuild('wall', wallX, this.py, wallZ, wallYaw, bot.accentColor);
              this.popups.push({
                id: `ally_cov_${Math.random()}`,
                text: '+COVER WALL',
                color: '#22d3ee',
                x: wallX,
                y: this.py + 3.2,
                z: wallZ,
                life: 1.4,
                maxLife: 1.4,
              });
              this.callbacks.onToast(`${bot.gamertag} deployed a protective energy wall!`, 'cyan');
              bot.buildCooldown = 14;
              this.allyBuildGlobalCooldown = 9;
            }
          } else {
            // 2. Loot & Resource Scouting: autonomously open unopened Loot Chests / Supply Crates!
            let scoutChest: ChestEntity | null = null;
            let scoutCrate: CrateEntity | null = null;
            let bestLootDist = 42;
            for (const ch of this.chests) {
              if (ch.opened) continue;
              const dc = Math.hypot(ch.x - bot.x, ch.z - bot.z);
              if (dc < bestLootDist && Math.hypot(ch.x - this.px, ch.z - this.pz) < 55) {
                bestLootDist = dc;
                scoutChest = ch;
                scoutCrate = null;
              }
            }
            if (!scoutChest) {
              for (const cr of this.crates) {
                if (!cr.alive) continue;
                const dc = Math.hypot(cr.x - bot.x, cr.z - bot.z);
                if (dc < bestLootDist && Math.hypot(cr.x - this.px, cr.z - this.pz) < 46) {
                  bestLootDist = dc;
                  scoutCrate = cr;
                }
              }
            }

            if (scoutChest && bot.scoutCooldown <= 0) {
              isScouting = true;
              targetX = scoutChest.x;
              targetZ = scoutChest.z;
              bot.status = 'Scouting Chest';
              if (Math.hypot(scoutChest.x - bot.x, scoutChest.z - bot.z) < 2.6) {
                scoutChest.opened = true;
                scoutChest.respawnTimer = 45;
                scoutChest.lid.rotation.x = -1.1;
                scoutChest.lid.position.set(0, 1.32, -0.45);
                scoutChest.beacon.visible = false;
                this.shield = Math.min(this.maxShield, this.shield + 40);
                this.addReward(scoutChest.x, 2.3, scoutChest.z, 180, 22, 80, 30);
                this.popups.push({
                  id: `shared_${Math.random()}`,
                  text: '+Shared by Ally',
                  color: '#34d399',
                  x: this.px,
                  y: this.py + 2.9,
                  z: this.pz,
                  life: 1.65,
                  maxLife: 1.65,
                  isCrit: true,
                });
                this.spawnBurst(scoutChest.x, 1.2, scoutChest.z, 0xfbbf24, 10);
                this.audio.playSharedLoot();
                this.callbacks.onToast(`${bot.gamertag} looted a chest & shared +$180 · +22 Oras · +30 Mats!`, 'emerald');
                bot.scoutCooldown = 6;
              }
            } else if (scoutCrate && bot.scoutCooldown <= 0) {
              isScouting = true;
              targetX = scoutCrate.x;
              targetZ = scoutCrate.z;
              bot.status = 'Scouting Crate';
              if (Math.hypot(scoutCrate.x - bot.x, scoutCrate.z - bot.z) < 2.8) {
                scoutCrate.alive = false;
                scoutCrate.respawnTimer = 28;
                scoutCrate.mesh.visible = false;
                this.addReward(scoutCrate.x, 1.9, scoutCrate.z, 85, 0, 25, 25);
                this.popups.push({
                  id: `shared_cr_${Math.random()}`,
                  text: '+Shared by Ally',
                  color: '#34d399',
                  x: this.px,
                  y: this.py + 2.8,
                  z: this.pz,
                  life: 1.45,
                  maxLife: 1.45,
                });
                this.spawnBurst(scoutCrate.x, 1.0, scoutCrate.z, 0xd97706, 8);
                this.audio.playSharedLoot();
                bot.scoutCooldown = 5;
              }
            } else {
              bot.status = 'Allied Escort';
            }

            // 3. Tactical Ramp Assist: when player looks upward on foot toward rooftop/objective
            if (
              !isScouting &&
              !this.activeCar &&
              this.portalMode === 'none' &&
              this.camPitch < 0.21 &&
              this.allyBuildGlobalCooldown <= 0 &&
              bot.buildCooldown <= 0 &&
              this.grounded
            ) {
              const rx = this.px - Math.sin(this.camYaw) * 5.8;
              const rz = this.pz - Math.cos(this.camYaw) * 5.8;
              this.placeTacticalAllyBuild('ramp', rx, this.py, rz, this.camYaw, bot.accentColor);
              this.popups.push({
                id: `ally_rmp_${Math.random()}`,
                text: '+LAUNCH RAMP',
                color: '#fbbf24',
                x: rx,
                y: this.py + 2.6,
                z: rz,
                life: 1.4,
                maxLife: 1.4,
              });
              this.callbacks.onToast(`${bot.gamertag} built a launch ramp ahead!`, 'amber');
              bot.buildCooldown = 18;
              this.allyBuildGlobalCooldown = 11;
            }
          }
        }

        const dx = targetX - bot.x;
        const dz = targetZ - bot.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 56 && !isScouting) {
          bot.x = targetX;
          bot.z = targetZ;
        }
        const speed = dist > 1.2 ? Math.min(stance === 'hostile' ? 11.5 : 15.8, dist * 2.9) : 0;
        if (speed > 0.2) {
          bot.x += (dx / dist) * speed * dt;
          bot.z += (dz / dist) * speed * dt;
          bot.yaw = combatTarget
            ? Math.atan2(combatTarget.x - bot.x, combatTarget.z - bot.z)
            : Math.atan2(dx, dz);
        } else if (combatTarget) {
          bot.yaw = Math.atan2(combatTarget.x - bot.x, combatTarget.z - bot.z);
        }
        bot.y = this.getGroundHeight(bot.x, bot.z, bot.y + 0.3);
        bot.rig.root.position.set(bot.x, bot.y, bot.z);
        bot.rig.root.rotation.y = bot.yaw;
        animateAvatarRig(
          bot.rig,
          this.time + idx * 0.7,
          Math.min(1.1, speed / 10),
          true,
          null,
          0,
          Boolean(combatTarget),
          combatTarget ? Math.sin(this.time * 2.1 + bot.coverPhase) * 0.6 : 0,
        );
      }

      if (this.experienceMode === 'arena' && stance === 'hostile') {
        const dPlayer = Math.hypot(this.px - bot.x, this.pz - bot.z);
        bot.status = 'Hostile Rival';
        if (dPlayer < 42 && bot.fireTimer <= 0 && !this.respawning) {
          bot.fireTimer = 1.85 + idx * 0.2;
          bot.yaw = Math.atan2(this.px - bot.x, this.pz - bot.z);
          const vx = this.px - bot.x;
          const vy = this.py + 1.4 - (bot.y + 1.6);
          const vz = this.pz - bot.z;
          const len = Math.hypot(vx, vy, vz) || 1;
          const bolt = this.createPlasmaBolt(bot.x, bot.y + 1.6, bot.z, vx, vy, vz, 0xef4444, 'bolt');
          this.projectiles.push({
            mesh: bolt,
            x: bolt.position.x,
            y: bolt.position.y,
            z: bolt.position.z,
            vx: (vx / len) * 38,
            vy: (vy / len) * 38,
            vz: (vz / len) * 38,
            life: 1.5,
            fromEnemy: true,
            owner: 'hostile_bot',
            damage: 6,
            pierce: 0,
            colorHex: 0xef4444,
            trailAccum: 0,
          });
        }
      } else if (stance === 'allied') {
        // Shoot active combatTarget (hostile bot, drone, or convoy!)
        let target: { x: number; y: number; z: number } | null = null;
        let minDist = 46;
        for (const other of this.squadBots) {
          if (!other.alive || other.id === bot.id) continue;
          if (this.getStanceForTeam(other.team) === 'hostile') {
            const dd = Math.hypot(other.x - bot.x, other.z - bot.z);
            if (dd < minDist) {
              minDist = dd;
              target = { x: other.x, y: other.y + 1.4, z: other.z };
            }
          }
        }
        for (const d of this.drones) {
          const dd = Math.hypot(d.x - bot.x, d.z - bot.z);
          if (dd < minDist) {
            minDist = dd;
            target = { x: d.x, y: d.y, z: d.z };
          }
        }
        if (!target && this.convoy && this.convoy.active && Math.hypot(this.convoy.x - bot.x, this.convoy.z - bot.z) < 44) {
          target = { x: this.convoy.x, y: 2.5, z: this.convoy.z };
        }
        if (target && bot.fireTimer <= 0) {
          bot.fireTimer = 1.05 + (idx % 3) * 0.16;
          if (bot.ridingWithPlayer) bot.status = 'Car Gunner';
          bot.yaw = Math.atan2(target.x - bot.x, target.z - bot.z);
          const vx = target.x - bot.x;
          const vy = target.y - (bot.y + 1.6);
          const vz = target.z - bot.z;
          const len = Math.hypot(vx, vy, vz) || 1;
          const allyColor = new THREE.Color(bot.accentColor).getHex();
          const bolt = this.createPlasmaBolt(bot.x, bot.y + 1.6, bot.z, vx, vy, vz, allyColor, 'bolt');
          this.projectiles.push({
            mesh: bolt,
            x: bolt.position.x,
            y: bolt.position.y,
            z: bolt.position.z,
            vx: (vx / len) * 64,
            vy: (vy / len) * 64,
            vz: (vz / len) * 64,
            life: 1.25,
            fromEnemy: false,
            owner: 'ally',
            damage: 16,
            pierce: 0,
            colorHex: allyColor,
            trailAccum: 0,
          });
        }
      } else {
        bot.status = 'Neutral Roam';
      }
    });
  }

  private updateRemotePlayers(dt: number): void {
    const lerpAlpha = Math.min(1, dt * 10);
    this.remotePlayers.forEach((rp) => {
      rp.x = THREE.MathUtils.lerp(rp.x, rp.targetX, lerpAlpha);
      rp.y = THREE.MathUtils.lerp(rp.y, rp.targetY, lerpAlpha);
      rp.z = THREE.MathUtils.lerp(rp.z, rp.targetZ, lerpAlpha);
      let dy = rp.targetYaw - rp.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      rp.yaw += dy * lerpAlpha;
      rp.rig.root.position.set(rp.x, rp.y, rp.z);
      rp.rig.root.rotation.y = rp.yaw;
      rp.rig.root.visible = !rp.inVehicle;
      const moveAmt = Math.hypot(rp.targetX - rp.x, rp.targetZ - rp.z) > 0.2 ? 0.8 : 0;
      animateAvatarRig(rp.rig, this.time, moveAmt, true, null, 0);
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      // Dynamic trailing ribbon particle behind plasma bolts
      p.trailAccum += dt;
      if (p.trailAccum >= 0.032 && this.particles.length < 130) {
        p.trailAccum = 0;
        const tMat = new THREE.MeshBasicMaterial({
          color: p.colorHex,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const tMesh = new THREE.Mesh(this.fxTrailGeo, tMat);
        tMesh.position.set(p.x, p.y, p.z);
        this.scene.add(tMesh);
        this.particles.push({
          mesh: tMesh,
          vx: 0,
          vy: 0.4,
          vz: 0,
          life: 0.16,
          maxLife: 0.16,
          scale0: 0.85,
        });
      }

      let hit = false;
      if (p.fromEnemy) {
        if (Math.hypot(p.x - this.px, p.z - this.pz) < 1.8 && Math.abs(p.y - (this.py + 1.3)) < 2.2) {
          this.damagePlayer(p.damage);
          this.spawnShockwave(p.x, p.y, p.z, 0xef4444, 2.2);
          hit = true;
        }
      } else if (p.isUtility) {
        // Neon Utility & Stunt Blaster (100% peaceful: 0 player damage!)
        // 1. Destructible Loot Crates -> award Cash + Oras + confetti
        for (const c of this.crates) {
          if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 1.8 && p.y < 2.8) {
            this.spawnNeonConfetti(c.x, 1.2, c.z, 16);
            this.spawnShockwave(c.x, 0.25, c.z, p.colorHex, 2.8);
            this.audio.playTargetPop();
            this.breakCrate(c);
            this.addReward(c.x, 2.2, c.z, 0, 5, 25, 0);
            this.hitMarkerFlash = 1.0;
            this.hitMarkerCrit = true;
            hit = true;
            break;
          }
        }
        // 2. Treasure Nodes / Stunt Targets -> award Cash + Oras
        if (!hit) {
          for (const t of this.stuntTargets) {
            if (t.alive && Math.hypot(p.x - t.x, p.z - t.z) < 1.9 && Math.abs(p.y - t.y) < 1.9) {
              this.popStuntTarget(t);
              this.hitMarkerFlash = 1.0;
              this.hitMarkerCrit = true;
              hit = true;
              break;
            }
          }
        }
        // 2b. Floating Sky-Rings & Golden Oras Shards can also be collected by blasting!
        if (!hit) {
          for (const s of this.secrets) {
            if (!s.found && s.kind !== 'alley_chest' && Math.hypot(p.x - s.x, p.z - s.z) < 2.8 && Math.abs(p.y - s.y) < 2.8) {
              this.collectSecret(s);
              this.hitMarkerFlash = 1.0;
              this.hitMarkerCrit = true;
              hit = true;
              break;
            }
          }
        }
        // 3. Other Players (remotePlayers) & Squadmates -> 0 damage harmless neon sparkle burst!
        if (!hit) {
          for (const rp of this.remotePlayers.values()) {
            if (Math.hypot(p.x - rp.x, p.z - rp.z) < 1.75 && Math.abs(p.y - (rp.y + 1.3)) < 2.2) {
              this.spawnNeonConfetti(p.x, p.y, p.z, 14);
              this.spawnShockwave(rp.x, rp.y + 0.3, rp.z, p.colorHex, 2.6);
              this.audio.playSparklePop();
              this.popups.push({
                id: `spk_${Math.random()}`,
                text: 'SPARKLE!',
                color: '#f472b6',
                x: rp.x,
                y: rp.y + 2.4,
                z: rp.z,
                life: 1.0,
                maxLife: 1.0,
              });
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const bot of this.squadBots) {
            if (!bot.alive) continue;
            if (Math.hypot(p.x - bot.x, p.z - bot.z) < 1.75 && Math.abs(p.y - (bot.y + 1.3)) < 2.2) {
              this.spawnNeonConfetti(p.x, p.y, p.z, 14);
              this.spawnShockwave(bot.x, bot.y + 0.3, bot.z, p.colorHex, 2.6);
              this.audio.playSparklePop();
              this.popups.push({
                id: `spk_${Math.random()}`,
                text: 'SPARKLE!',
                color: '#67e8f9',
                x: bot.x,
                y: bot.y + 2.4,
                z: bot.z,
                life: 1.0,
                maxLife: 1.0,
              });
              hit = true;
              break;
            }
          }
        }
        // 4. Vehicles -> harmless neon paint & confetti splash!
        if (!hit) {
          for (const car of this.cars) {
            if (car === this.activeCar) continue;
            if (Math.hypot(p.x - car.x, p.z - car.z) < 2.7 && p.y < car.y + 2.2) {
              this.spawnNeonConfetti(p.x, p.y, p.z, 10);
              this.spawnShockwave(p.x, car.y + 0.3, p.z, p.colorHex, 2.4);
              this.audio.playNeonSplash();
              hit = true;
              break;
            }
          }
        }
        // 5. Buildings -> temporary glowing neon paint splat on wall!
        if (!hit) {
          for (const col of this.colliders) {
            if (p.y < col.maxY && p.x > col.minX && p.x < col.maxX && p.z > col.minZ && p.z < col.maxZ) {
              const dLeft = Math.abs(p.x - col.minX);
              const dRight = Math.abs(col.maxX - p.x);
              const dTop = Math.abs(p.z - col.minZ);
              const dBottom = Math.abs(col.maxZ - p.z);
              const m = Math.min(dLeft, dRight, dTop, dBottom);
              if (m === dLeft) this.spawnNeonPaintSplat(col.minX - 0.08, p.y, p.z, p.colorHex, 'wallX');
              else if (m === dRight) this.spawnNeonPaintSplat(col.maxX + 0.08, p.y, p.z, p.colorHex, 'wallX');
              else if (m === dTop) this.spawnNeonPaintSplat(p.x, p.y, col.minZ - 0.08, p.colorHex, 'wallZ');
              else this.spawnNeonPaintSplat(p.x, p.y, col.maxZ + 0.08, p.colorHex, 'wallZ');
              this.spawnNeonConfetti(p.x, p.y, p.z, 9);
              this.audio.playNeonSplash();
              hit = true;
              break;
            }
          }
        }
      } else if (p.isPulse) {
        // Pulse Blaster:
        // - Peaceful players are 100% protected (harmless sparkle burst!).
        // - Open Action players & drones take full damage ONLY when shooter is also Open Action!
        for (const t of this.stuntTargets) {
          if (t.alive && Math.hypot(p.x - t.x, p.z - t.z) < 1.9 && Math.abs(p.y - t.y) < 1.9) {
            this.popStuntTarget(t);
            this.hitMarkerFlash = 1.0;
            this.hitMarkerCrit = true;
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const c of this.crates) {
            if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 1.7 && p.y < 2.7) {
              this.spawnBurst(c.x, 1.1, c.z, p.colorHex, 10);
              this.breakCrate(c);
              this.hitMarkerFlash = 1.0;
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const rp of this.remotePlayers.values()) {
            if (Math.hypot(p.x - rp.x, p.z - rp.z) < 1.75 && Math.abs(p.y - (rp.y + 1.3)) < 2.2) {
              const bothAction = this.playStyle === 'action' && rp.playStyle === 'action';
              if (bothAction) {
                this.spawnBurst(p.x, p.y, p.z, 0xf43f5e, 10);
                this.spawnDamagePopup(rp.x, rp.y + 2.4, rp.z, 26, false);
                this.audio.playHitMarker(false);
                this.hitMarkerFlash = 1.0;
              } else {
                // Protected Peaceful player -> 0 damage harmless sparkle burst!
                this.spawnNeonConfetti(p.x, p.y, p.z, 12);
                this.audio.playSparklePop();
                this.popups.push({
                  id: `prot_${Math.random()}`,
                  text: 'SAFE · SPARKLE!',
                  color: '#67e8f9',
                  x: rp.x,
                  y: rp.y + 2.4,
                  z: rp.z,
                  life: 1.0,
                  maxLife: 1.0,
                });
              }
              hit = true;
              break;
            }
          }
        }
        if (!hit && this.playStyle === 'action') {
          for (let j = this.drones.length - 1; j >= 0; j -= 1) {
            const d = this.drones[j];
            if (Math.hypot(p.x - d.x, p.z - d.z) < 2.2 && Math.abs(p.y - d.y) < 1.9) {
              d.hp -= 26;
              this.spawnBurst(p.x, p.y, p.z, p.colorHex, 8);
              this.spawnDamagePopup(d.x, d.y + 1.0, d.z, 26, false);
              this.audio.playHitMarker(false);
              this.hitMarkerFlash = 1.0;
              if (d.hp <= 0) this.handleDroneDestroyed(j);
              hit = true;
              break;
            }
          }
        }
      } else {
        // Check stunt targets even in Arena mode for fun bonus rewards
        for (const t of this.stuntTargets) {
          if (t.alive && Math.hypot(p.x - t.x, p.z - t.z) < 1.9 && Math.abs(p.y - t.y) < 1.9) {
            this.popStuntTarget(t);
            if (p.owner === 'player') {
              this.hitMarkerFlash = 1.0;
              this.hitMarkerCrit = true;
            }
            hit = true;
            break;
          }
        }
        // Check crates
        if (!hit) for (const c of this.crates) {
          if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 1.5 && p.y < 2.5) {
            c.hp -= p.damage;
            this.spawnBurst(p.x, p.y, p.z, 0xfbbf24, 5);
            this.spawnShockwave(p.x, p.y, p.z, 0xfbbf24, 1.9);
            if (p.owner === 'player') {
              this.hitMarkerFlash = 1.0;
              this.hitMarkerCrit = false;
              this.audio.playHitMarker(false);
            }
            if (c.hp <= 0) this.breakCrate(c);
            hit = true;
            break;
          }
        }
        // Check convoy
        if (!hit && this.convoy && this.convoy.active && Math.hypot(p.x - this.convoy.x, p.z - this.convoy.z) < 4.5 && p.y < 5.0) {
          this.damageConvoy(p.damage);
          this.spawnDamagePopup(p.x, p.y + 0.8, p.z, p.damage, p.damage >= 60);
          this.spawnShockwave(p.x, p.y, p.z, p.colorHex, 2.5);
          if (p.owner === 'player') {
            this.hitMarkerFlash = 1.0;
            this.hitMarkerCrit = p.damage >= 60;
            this.audio.playHitMarker(this.hitMarkerCrit);
          }
          hit = true;
        }
        // Check hostile bots (both Player AND Smart Allies damage Hostiles!)
        if (!hit && (p.owner === 'player' || p.owner === 'ally')) {
          for (const bot of this.squadBots) {
            if (!bot.alive || this.getStanceForTeam(bot.team) !== 'hostile') continue;
            if (Math.hypot(p.x - bot.x, p.z - bot.z) < 1.7 && Math.abs(p.y - (bot.y + 1.3)) < 2.1) {
              const isCrit = p.damage >= 60;
              bot.hp -= p.damage;
              this.spawnBurst(p.x, p.y, p.z, 0xf43f5e, 6);
              this.spawnShockwave(p.x, bot.y + 0.2, p.z, p.colorHex, 2.3);
              this.spawnDamagePopup(bot.x, bot.y + 2.5, bot.z, p.damage, isCrit);
              if (p.owner === 'player') {
                this.hitMarkerFlash = 1.0;
                this.hitMarkerCrit = isCrit;
                this.audio.playHitMarker(isCrit);
              }
              if (bot.hp <= 0) {
                bot.alive = false;
                bot.respawnTimer = 8.0;
                this.audio.playExplosion();
                this.spawnBurst(bot.x, bot.y + 1.5, bot.z, 0xef4444, 18);
                this.spawnShockwave(bot.x, bot.y + 0.2, bot.z, 0xef4444, 4.5);
                this.callbacks.onStatEvent('bounty');
                this.addReward(bot.x, bot.y + 2.6, bot.z, 350, 25, 140, 20);
                this.callbacks.onToast(
                  `${p.owner === 'ally' ? 'ALLY ASSIST ' : ''}BOUNTY: ${bot.gamertag}! +$350 · +25 Oras`,
                  'amber',
                );
              }
              if (p.pierce > 0) p.pierce -= 1;
              else hit = true;
              break;
            }
          }
        }
        // Check drones
        if (!hit) {
          for (let j = this.drones.length - 1; j >= 0; j -= 1) {
            const d = this.drones[j];
            if (Math.hypot(p.x - d.x, p.z - d.z) < 2.2 && Math.abs(p.y - d.y) < 1.9) {
              const isCrit = p.damage >= 60;
              d.hp -= p.damage;
              this.spawnBurst(p.x, p.y, p.z, p.colorHex, 6);
              this.spawnShockwave(p.x, p.y, p.z, p.colorHex, 2.2);
              this.spawnDamagePopup(d.x, d.y + 1.0, d.z, p.damage, isCrit);
              if (p.owner === 'player') {
                this.hitMarkerFlash = 1.0;
                this.hitMarkerCrit = isCrit;
                this.audio.playHitMarker(isCrit);
              }
              if (d.hp <= 0) {
                this.handleDroneDestroyed(j);
              }
              if (p.pierce > 0) p.pierce -= 1;
              else hit = true;
              break;
            }
          }
        }
      }

      if (hit || p.life <= 0 || p.y < 0) {
        if (p.y < 0 && !hit) {
          if (p.isUtility) {
            this.spawnNeonPaintSplat(p.x, 0.12, p.z, p.colorHex, 'up');
            this.spawnNeonConfetti(p.x, 0.35, p.z, 8);
            this.audio.playNeonSplash();
          } else {
            this.spawnShockwave(p.x, 0.1, p.z, p.colorHex, 1.8);
          }
        }
        this.scene.remove(p.mesh);
        p.mesh.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.isMesh) {
            m.geometry.dispose();
            (m.material as THREE.Material).dispose();
          }
        });
        this.projectiles.splice(i, 1);
      }
    }
  }

  private spawnDamagePopup(x: number, y: number, z: number, amount: number, isCrit: boolean): void {
    this.popups.push({
      id: `dmg_${Math.random()}`,
      text: isCrit ? `${amount}!` : `${amount}`,
      color: isCrit ? '#fbbf24' : '#f8fafc',
      x: x + (Math.random() - 0.5) * 0.6,
      y,
      z,
      life: 0.72,
      maxLife: 0.72,
      isCrit,
    });
  }

  private handleDroneDestroyed(index: number): void {
    const d = this.drones[index];
    this.audio.playExplosion();
    this.spawnBurst(d.x, d.y, d.z, 0xef4444, 18);
    this.spawnShockwave(d.x, d.y, d.z, 0xf59e0b, 4.4);
    this.scene.remove(d.mesh);
    this.drones.splice(index, 1);
    this.callbacks.onStatEvent('drone');
    this.addReward(d.x, d.y, d.z, 180, d.kind === 'arena' ? 15 : 8, 90, 10);

    if (d.kind === 'patrol') {
      const suppressor = this.getEffectiveWeaponStats(this.activeWeapon).suppressor;
      this.addWantedHeat(suppressor ? 6 : 14);
    } else if (d.kind === 'swarm' && this.activeMission === 'swarm') {
      this.missionProgress += 1;
      if (this.missionProgress >= this.missionTarget) {
        this.finishMission();
      }
    } else if (d.kind === 'arena' && this.portalMode === 'arena') {
      this.arenaScore += 100;
      const remaining = this.drones.filter((x) => x.kind === 'arena').length;
      if (remaining === 0) {
        this.arenaWave += 1;
        this.addReward(this.px, this.py + 2.5, this.pz, 500, 45, 160, 25);
        this.audio.playVictory();
        this.callbacks.onToast(`Wave ${this.arenaWave - 1} cleared! +$500 · +45 Oras`, 'emerald');
        this.spawnArenaWave(this.arenaWave);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= (pt.maxLife < 0.25 ? 0 : 20) * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 6;
      pt.mesh.rotation.y += dt * 5;
      const ratio = Math.max(0, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(pt.scale0 * ratio);
      (pt.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }

    // Update spinning shell casings with ground bounce
    for (let i = this.shells.length - 1; i >= 0; i -= 1) {
      const s = this.shells[i];
      s.life -= dt;
      s.vy -= 22 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += s.rx * dt;
      s.mesh.rotation.z += s.rz * dt;
      if (s.mesh.position.y < 0.08) {
        s.mesh.position.y = 0.08;
        s.vy *= -0.45;
        s.vx *= 0.72;
        s.vz *= 0.72;
      }
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.shells.splice(i, 1);
      }
    }

    // Update expanding shockwave rings
    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const p = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.mesh.scale.setScalar(0.4 + p * sw.maxScale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    // Fade & dispose temporary neon paint splats
    for (let i = this.paintSplats.length - 1; i >= 0; i -= 1) {
      const sp = this.paintSplats[i];
      sp.life -= dt;
      const ratio = Math.max(0, sp.life / sp.maxLife);
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.85;
      sp.mesh.scale.setScalar(sp.scale0 * (0.9 + (1 - ratio) * 0.25));
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        (sp.mesh.material as THREE.Material).dispose();
        this.paintSplats.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    const isAds = (this.aiming || this.touchAim) && !this.activeCar && !this.buildMode;
    const dist = this.activeCar ? 11.2 + Math.abs(this.activeCar.speed) * 0.08 : isAds ? 4.4 : 8.6;
    const heightOff = this.activeCar ? 4.2 : isAds ? 2.15 : 3.2;
    const shoulderOffset = isAds ? 1.15 : 0;

    const rightX = Math.cos(this.camYaw) * shoulderOffset;
    const rightZ = -Math.sin(this.camYaw) * shoulderOffset;
    const effPitch = THREE.MathUtils.clamp(this.camPitch - this.recoilKick, 0.08, 1.18);

    const targetPosX = this.px + rightX + Math.sin(this.camYaw) * Math.cos(effPitch) * dist;
    const targetPosY = Math.max(1.4, this.py + heightOff + Math.sin(effPitch) * dist * 0.52);
    const targetPosZ = this.pz + rightZ + Math.cos(this.camYaw) * Math.cos(effPitch) * dist;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetPosX, isAds ? 16 : 10, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, targetPosY, isAds ? 16 : 10, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetPosZ, isAds ? 16 : 10, dt);

    const lookY = this.py + (this.activeCar ? 1.5 : 1.75);
    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, this.px + rightX * 0.7, 15, dt);
    this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, lookY, 15, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, this.pz + rightZ * 0.7, 15, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    // Dynamic FOV kick while boosting or zooming in ADS
    const stats = this.getEffectiveWeaponStats(this.activeWeapon);
    const targetFov = isAds
      ? stats.adsFov
      : this.activeCar && this.activeCar.speed > 36
        ? 74
        : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, isAds ? 14 : 7, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private projectToScreen(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    _tmpVec.set(x, y, z);
    _tmpVec.project(this.camera);
    const visible = _tmpVec.z >= -1 && _tmpVec.z <= 1;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return {
      x: (_tmpVec.x * 0.5 + 0.5) * w,
      y: (-_tmpVec.y * 0.5 + 0.5) * h,
      visible,
    };
  }

  private getInteractPrompt(): string | null {
    if (this.activeCar) return 'E · Exit Sports Car';
    for (const ch of this.chests) {
      if (!ch.opened && Math.hypot(ch.x - this.px, ch.z - this.pz) < 4.2) {
        return 'E · Open Loot Chest';
      }
    }
    for (const p of this.portals) {
      if (Math.hypot(p.x - this.px, p.z - this.pz) < 4.8) {
        return `E · Enter ${p.label}`;
      }
    }
    for (const car of this.cars) {
      if (Math.hypot(car.x - this.px, car.z - this.pz) < 5.4) {
        return 'E · Drive Sports Car';
      }
    }
    return null;
  }

  private emitHud(): void {
    const tags: FloatingTag[] = [];

    // Bot gamertags (with team & stance)
    if (this.playMode === 'coop') {
      this.squadBots.forEach((bot) => {
        if (!bot.alive || bot.ridingWithPlayer) return;
        const stance = this.getStanceForTeam(bot.team);
        const pt = this.projectToScreen(bot.x, bot.y + 3.0, bot.z);
        if (pt.visible && pt.x > -40 && pt.x < window.innerWidth + 40 && pt.y > -20 && pt.y < window.innerHeight + 20) {
          tags.push({
            id: bot.id,
            label: bot.gamertag,
            x: pt.x,
            y: pt.y,
            color: stance === 'hostile' ? '#ef4444' : stance === 'allied' ? '#10b981' : '#94a3b8',
            kind: 'gamertag',
            team: bot.team,
            stance,
            hpRatio: bot.hp / bot.maxHp,
          });
        }
      });
    }

    // Remote Firebase player gamertags
    this.remotePlayers.forEach((rp) => {
      const stance = this.getStanceForTeam(rp.team);
      const pt = this.projectToScreen(rp.x, rp.y + 3.0, rp.z);
      if (pt.visible && pt.x > -40 && pt.x < window.innerWidth + 40 && pt.y > -20 && pt.y < window.innerHeight + 20) {
        tags.push({
          id: rp.uid,
          label: rp.gamertag,
          x: pt.x,
          y: pt.y,
          color: stance === 'hostile' ? '#ef4444' : stance === 'allied' ? '#06b6d4' : '#94a3b8',
          kind: 'gamertag',
          team: rp.team,
          stance,
          isLive: rp.isLive,
          streamPlatform: rp.streamPlatform,
          socialBadge: rp.socialBadge,
        });
      }
    });

    // Portals
    this.portals.forEach((p) => {
      if (Math.hypot(p.x - this.px, p.z - this.pz) < 56) {
        const pt = this.projectToScreen(p.x, 6.8, p.z);
        if (pt.visible) {
          tags.push({
            id: `portal_${p.id}`,
            label: p.label,
            subLabel: p.subLabel,
            x: pt.x,
            y: pt.y,
            color: p.id === 'obby' ? '#22d3ee' : '#f87171',
            kind: 'portal',
          });
        }
      }
    });

    // Convoy tag
    if (this.convoy && this.convoy.active) {
      const pt = this.projectToScreen(this.convoy.x, 6.2, this.convoy.z);
      if (pt.visible) {
        tags.push({
          id: 'convoy',
          label: 'ARMORED CONVOY',
          x: pt.x,
          y: pt.y,
          color: '#f59e0b',
          kind: 'convoy',
          hpRatio: this.convoy.hp / this.convoy.maxHp,
        });
      }
    }

    // Floating reward & damage popups
    const popups: FloatingPopup[] = [];
    this.popups.forEach((pop) => {
      const pt = this.projectToScreen(pop.x, pop.y, pop.z);
      if (pt.visible) {
        popups.push({
          id: pop.id,
          text: pop.text,
          color: pop.color,
          x: pt.x,
          y: pt.y,
          alpha: Math.max(0, pop.life / pop.maxLife),
          isCrit: pop.isCrit,
        });
      }
    });

    // Radar blips
    const radarBlips: RadarBlip[] = [];
    this.cars.forEach((car) => {
      if (car !== this.activeCar) {
        radarBlips.push({ dx: car.x - this.px, dz: car.z - this.pz, type: 'car', color: '#38bdf8' });
      }
    });
    this.chests.forEach((ch) => {
      if (!ch.opened) radarBlips.push({ dx: ch.x - this.px, dz: ch.z - this.pz, type: 'chest', color: '#fbbf24' });
    });
    this.secrets.forEach((s) => {
      if (!s.found) {
        radarBlips.push({ dx: s.x - this.px, dz: s.z - this.pz, type: 'secret', color: '#fde047' });
      }
    });
    this.drones.forEach((d) => {
      radarBlips.push({ dx: d.x - this.px, dz: d.z - this.pz, type: 'drone', color: '#ef4444' });
    });
    this.portals.forEach((p) => {
      radarBlips.push({
        dx: p.x - this.px,
        dz: p.z - this.pz,
        type: 'portal',
        color: p.id === 'obby' ? '#22d3ee' : '#f87171',
      });
    });
    if (this.playMode === 'coop') {
      this.squadBots.forEach((b) => {
        if (!b.alive) return;
        const stance = this.getStanceForTeam(b.team);
        radarBlips.push({
          dx: b.x - this.px,
          dz: b.z - this.pz,
          type: stance === 'hostile' ? 'hostile' : stance === 'allied' ? 'squad' : 'neutral',
          color: stance === 'hostile' ? '#ef4444' : stance === 'allied' ? '#10b981' : '#94a3b8',
        });
      });
    }
    this.remotePlayers.forEach((rp) => {
      const stance = this.getStanceForTeam(rp.team);
      radarBlips.push({
        dx: rp.x - this.px,
        dz: rp.z - this.pz,
        type: stance === 'hostile' ? 'hostile' : stance === 'allied' ? 'squad' : 'neutral',
        color: stance === 'hostile' ? '#ef4444' : stance === 'allied' ? '#06b6d4' : '#94a3b8',
      });
    });
    if (this.convoy && this.convoy.active) {
      radarBlips.push({ dx: this.convoy.x - this.px, dz: this.convoy.z - this.pz, type: 'convoy', color: '#f59e0b' });
    }
    if (this.activeMission === 'extraction') {
      EXTRACTION_NODES.forEach((pt, idx) => {
        if (!this.extractionCaptured[idx]) {
          radarBlips.push({ dx: pt.x - this.px, dz: pt.y - this.pz, type: 'checkpoint', color: '#22d3ee' });
        }
      });
    }

    const squad: SquadMemberHud[] = [
      {
        id: 'player',
        gamertag: 'YOU',
        hp: Math.round(this.health),
        shield: Math.round(this.shield),
        team: this.playerTeam,
        stance: 'allied',
        accentColor: TEAMS_META[this.playerTeam].hex,
        status: this.activeCar ? 'Driving' : this.portalMode !== 'none' ? this.portalMode.toUpperCase() : 'On Foot',
        isPlayer: true,
        ridingWithPlayer: false,
      },
      ...(this.playMode === 'coop'
        ? this.squadBots.map((b) => ({
            id: b.id,
            gamertag: b.gamertag,
            hp: Math.max(0, Math.round(b.hp)),
            shield: Math.round(b.shield),
            team: b.team,
            stance: this.getStanceForTeam(b.team),
            accentColor: b.accentColor,
            status: b.alive ? b.status : 'Respawning',
            isPlayer: false,
            ridingWithPlayer: b.ridingWithPlayer,
          }))
        : []),
    ];

    const missionDef = this.activeMission ? MISSIONS.find((m) => m.id === this.activeMission) : null;
    const weaponStats = this.getEffectiveWeaponStats(this.activeWeapon);
    const speedKmh = this.activeCar ? Math.round(Math.abs(this.activeCar.speed) * 4.2) : 0;
    const gear = this.activeCar
      ? this.activeCar.speed < -2
        ? -1
        : Math.min(5, Math.max(1, Math.ceil(speedKmh / 42)))
      : 0;
    const passengers = this.activeCar ? this.squadBots.filter((b) => b.ridingWithPlayer).length : 0;

    this.callbacks.onHudUpdate({
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      shield: Math.round(this.shield),
      maxShield: this.maxShield,
      wantedStars: this.wantedStars,
      wantedCooldown: Math.max(0, this.wantedCooldown),
      inVehicle: Boolean(this.activeCar),
      passengers,
      speedKmh,
      gear,
      boostCharge: Math.round(this.boostCharge),
      driftCharge: this.activeCar ? Math.round(this.activeCar.driftCharge) : 0,
      isDrifting: Boolean(this.activeCar && (this.keys.has('Space') || this.touchDrift)),
      buildMode: this.buildMode,
      buildPiece: this.buildPiece,
      materials: this.materials,
      activeWeapon: this.activeWeapon,
      activeWeaponName: weaponStats.base.name,
      ammoInMag: this.ammoMap[this.activeWeapon],
      magSize: weaponStats.magSize,
      reloading: this.reloading,
      aiming: this.aiming || this.touchAim,
      crosshairBloom: this.crosshairBloom,
      shieldCrackFlash: this.shieldCrackFlash,
      hitMarkerFlash: this.hitMarkerFlash,
      hitMarkerCrit: this.hitMarkerCrit,
      timeOfDay: this.timeOfDay,
      portalMode: this.portalMode,
      obbyTimer: this.obbyTimer,
      obbyCheckpoint: this.obbyCheckpoint,
      obbyTotalCheckpoints: 3,
      arenaWave: this.arenaWave,
      arenaRemaining: this.drones.filter((x) => x.kind === 'arena').length,
      arenaScore: this.arenaScore,
      activeMission: this.activeMission,
      missionLabel: missionDef ? missionDef.title : '',
      missionProgress: this.missionProgress,
      missionTarget: this.missionTarget,
      missionTimer: Math.max(0, this.missionTimer),
      interactPrompt: this.getInteractPrompt(),
      nearVehicle: Boolean(this.activeCar) || this.cars.some((car) => Math.hypot(car.x - this.px, car.z - this.pz) < 6.4),
      nearChest: !this.activeCar && this.chests.some((ch) => !ch.opened && Math.hypot(ch.x - this.px, ch.z - this.pz) < 4.8),
      nearPortal: !this.activeCar && this.portals.some((p) => Math.hypot(p.x - this.px, p.z - this.pz) < 5.4),
      graphicsQuality: this.graphicsQuality,
      playerTeam: this.playerTeam,
      diplomacy: { ...this.diplomacy },
      squad,
      tags,
      popups,
      radarBlips,
      playerHeading: this.camYaw,
      cash: this.cash,
      cityBux: this.cityBux,
      xp: this.xp,
      level: this.level,
      muted: this.audio.isMuted(),
      pointerLocked: this.pointerLocked,
      stuntBanner: this.stuntBanner,
      respawning: this.respawning,
      playStyle: this.playStyle,
      activeGadget: this.activeGadget,
      grappling: this.grappleActive,
      secretsFound: this.secretsFoundCount,
      secretsTotal: this.secrets.length,
      activeEmote: this.activeEmote,
      lastChallengeToast: null,
    });
  }

  public dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);

    if (this.orientationResizeTimer !== null) {
      window.clearTimeout(this.orientationResizeTimer);
      this.orientationResizeTimer = null;
    }
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('orientationchange', this.handleOrientationChangeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenuBound);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheelBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    if (this.grappleBeamMesh) {
      this.grappleBeamMesh.geometry.dispose();
      (this.grappleBeamMesh.material as THREE.Material).dispose();
    }
    this.grapplePulseRings.forEach((r) => {
      r.geometry.dispose();
      (r.material as THREE.Material).dispose();
    });
    if (this.grappleAnchorSpark) {
      this.grappleAnchorSpark.geometry.dispose();
      (this.grappleAnchorSpark.material as THREE.Material).dispose();
    }
    if (this.grappleReticleGroup) {
      this.grappleReticleGroup.children.forEach((c) => {
        const m = c as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose();
      });
    }
    this.playerRig.dispose();
    this.squadBots.forEach((b) => b.rig.dispose());
    this.remotePlayers.forEach((rp) => rp.rig.dispose());
    this.remotePlayers.clear();
    this.fxSparkGeo.dispose();
    this.fxShellGeo.dispose();
    this.fxRingGeo.dispose();
    this.fxTrailGeo.dispose();
    this.textures.dispose();
    this.pmremGenerator.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
