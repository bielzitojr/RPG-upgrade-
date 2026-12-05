import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import { CHARACTERS } from './characters';
import { CrossplayClient } from './crossplayClient';
import {
  CityAnimatedTargets,
  buildCityBuilding,
  buildCityStall,
} from './cityBuildings';
import {
  CityBuildingMeta,
  CITY_BUILDING_ROSTER,
  findNearestBuildingDoor,
  getBuildingById,
  getNpcHomeBuildingId,
  selectResidentsEnteringBuilding,
} from './cityBuildingRoster';
import {
  ActiveInteriorScene,
  buildInteriorScene,
  disposeInteriorScene,
  resolveInteriorCollisions,
  updateInteriorScene,
} from './cityInteriors';
import {
  ActiveSewerScene,
  CITY_SEWER_ENTRANCE,
  buildCitySewerEntranceProp,
  buildSewerScene,
  disposeSewerScene,
  isNearCitySewerEntrance,
  updateSewerScene,
} from './citySewer';
import {
  CityNpcActor,
  CityNpcHomePortal,
  applyCityNpcTalkAnim,
  resolveCityNpcCollisions,
  spawnCityNpcs,
  updateCityNpcs,
} from './cityNpcs';
import {
  CITY_NPC_INTERACT_RADIUS,
  getCityNpcProfile,
} from './cityNpcInteractions';
import {
  DAY_CYCLE_DURATION_SEC,
  DEFAULT_TIME_OF_DAY,
  DayNightState,
  evaluateDayNightCycle,
  presetToTimeOfDay,
} from './dayNightCycle';
import {
  applyHeroTalkAnim,
  applyNpcTalkAnim,
  resetNpcTalkPose,
} from './dialogueAnim';
import { PvaEngine } from './pva/pvaSystem';
import {
  PvaDebugVisualizer3D,
  buildPvaDebugHudSummary,
} from './pva/pvaDebug3D';
import { PVA_ENVIRONMENT_PRESETS } from './pva/pvaEnvironment';
import {
  PvaDayPhase,
  PvaLightSource,
  PvaObstacle,
  PvaWorldObject,
} from './pva/pvaTypes';
import {
  buildStaticWorldPvaData,
  resolveCityNpcPvaProfile,
} from './pva/pvaWorldBuilder';
import {
  applyBielRebirthPose,
  applyFrancisRebirthPose,
  applyHeroDeathPose,
  getHeroDeathDuration,
  prepareCharacterOpacity,
  restoreCharacterOpacity,
  setCharacterDeathOpacity,
} from './heroDeathAnim';
import {
  BIEL_SKILL_META,
  MAX_EQUIPPED_SKILLS,
  getEffectiveHeroSkillMeta,
  getHeroSkillMeta,
  sanitizeBielSkillCooldowns,
  sanitizeEquippedSkills,
  sanitizeUnlockedSkills,
} from './bielSkills';
import {
  CharacterRig,
  EnemyRig,
  FrancisColossusRig,
  NpcRig,
  applyElyCombatAnimation,
  applyFrancisColossusCombatAnimation,
  applyFrancisCombatAnimation,
  applyMartinsCombatAnimation,
  applyMixamoHeroCombatAnimation,
  applySkinnedHeroCombatAnimation,
  createAltarArrowMesh,
  createAltarGroup,
  createBarrierGroup,
  createBielAnnotationBadgesGroup,
  createBielAxiomZoneMesh,
  createBielPortalMesh,
  createBielShowcaseVfx,
  createBielSkillVfx,
  createBielTemporalAnchorMesh,
  createBielWeaverVfx,
  createCharacterMesh,
  createCitySanctuaryGroup,
  createDropMesh,
  createEnemyMesh,
  createEnemyProjectileMesh,
  createEnemyTelegraphMesh,
  createFrancisColossusMesh,
  createFrancisSkillVfx,
  createGrassTuftGeometry,
  createMartinsSkillVfx,
  createMeleeEffectMesh,
  createNpcMesh,
  createOrbMesh,
  createPlayerTagSprite,
  createTaigaEnemyStatusGroup,
  createTaigaFireTrailMesh,
  createTaigaSkillVfx,
  preloadAllNewHeroModels,
  preloadArianaModel,
  preloadBielModel,
  preloadElyModel,
  preloadFrancisModel,
  preloadMartinsModel,
  preloadSlimeModel,
  preloadTigreModel,
  applySlimeSoftBodyPose,
} from './models';
import {
  DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  TigerTailPhysicsConfig,
  TigerTailPhysicsState,
  createTigerTailPhysicsState,
  resetTigerTailPhysicsState,
  sanitizeTigerTailPhysicsConfig,
} from './tigerTailPhysics';
import {
  SlimeAttackPhase,
  SlimeBodyRegionId,
  SlimeSoftBodyConfig,
  SlimeSoftBodyGlobalParams,
  SlimeSoftBodyState,
  createDefaultSlimeSoftBodyConfig,
  createSlimeSoftBodyState,
  evaluateSlimeAttackCycle,
  evaluateSlimeMoveCycle,
  resetSlimeSoftBodyState,
  sanitizeSlimeSoftBodyConfig,
  stepSlimeSoftBodyPhysics,
} from './slimeSoftBody';
import {
  NPC_DEFINITIONS,
  NPC_INTERACT_RADIUS,
  NPC_ORDER,
  areAllQuestsCompleted,
  isZoneBossDefeated,
  resolveNpcQuestView,
  sanitizeQuestMap,
} from './quests';
import {
  ALTAR_POS,
  ALTAR_RADIUS,
  BARRIER2_POS,
  BARRIER3_POS,
  BARRIER_POS,
  BASE_DASH_COOLDOWN,
  CITY_ALTAR_POS,
  CITY_ALTAR_RADIUS,
  CITY_BUFF_META,
  CITY_GARDEN_TREES,
  CITY_HOUSE_SPECS,
  CITY_LAMP_COORDS,
  CITY_STALL_SPECS,
  DROP_META,
  RETURN_SKILL_COOLDOWN,
  RustMirroredGameWorld,
  ZONE2_UNLOCK_COST,
  ZONE3_UNLOCK_COST,
  ZONE4_UNLOCK_COST,
  getBossHudTitle,
  getEnemyDisplayName,
  resolveCityCollisions,
} from './rustEngineBridge';
import {
  SEWER_BOUNDS,
  ZONE2_CRYSTAL_SPECS,
  ZONE3_CRYSTAL_SPECS,
  ZONE3_PILLAR_SPECS,
  ZONE3_RUNESTONE_SPECS,
  ZONE3_STUMP_SPECS,
} from './worldObstacles';
import { buildParte567Forests } from './forestSceneBuilder';
import {
  CITY_WALL_SEGMENTS,
  getZoneFromCoords,
  resolveCityAndForestMovement,
} from './forestZones';
import {
  DEFAULT_PRO_PIXELIZER_SETTINGS,
  ProPixelizerEffect,
  ProPixelizerSettings,
  ProPixelizerSnapConfig,
} from './proPixelizer';
import {
  createAltarRuneTexture,
  createChasmTexture,
  createContactShadowTexture,
  createPbrGroundMaps,
} from './textures';
import {
  ActiveInteriorHudInfo,
  ActiveSewerHudInfo,
  ArcaneOrb,
  BielAnimationShowcaseId,
  BielAxiomZone,
  BielPortalPair,
  BielSkillId,
  CharacterId,
  ChestState,
  CityBuffId,
  CrossplayRoomStatePayload,
  DayNightHudInfo,
  EnemyKind,
  EnemyProjectile,
  EnemyState,
  EnemyTelegraph,
  FrancisAnimationShowcaseId,
  FrancisColossusState,
  GameEvent,
  GameMode,
  GameSavePayload,
  GroundDrop,
  HudSnapshot,
  MartinsStrikeForm,
  NearbyChestHudInfo,
  NearbyCityNpcHudInfo,
  NearbyDoorHudInfo,
  NpcId,
  PlatformKind,
  QuestStateMap,
  RemotePlayerState,
  ReturnPoint,
  SaveSlotId,
  UpgradeKind,
  ZoneId,
} from './types';
import {
  UPGRADE_META,
  buildUpgradeCosts,
  sanitizeUpgrades,
} from './upgrades';
import { VfxEngine } from './vfxEngine';

// Helpers pré-alocados (Zero GC no loop)
const _camDesired = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _mouse = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _aimPoint = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _fountainDummy = new THREE.Object3D();
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpVecC = new THREE.Vector3();
const _tmpVecD = new THREE.Vector3();
const _tmpVecE = new THREE.Vector3();

interface MeleeSlashVfx {
  group: THREE.Group;
  life: number;
  maxLife: number;
  startScale?: number;
  endScale?: number;
}

interface StoneRainCircleVfx {
  group: THREE.Group;
  life: number;
  maxLife: number;
}

interface FallingBoulderVfx {
  group: THREE.Group;
  startY: number;
  targetX: number;
  targetZ: number;
  life: number;
  maxLife: number;
  radius: number;
}

type DeathAnimEnemyKind =
  | 'SlimeMusgo'
  | 'GolemBroto'
  | 'TitaClareira'
  | 'EspectroAmetista'
  | 'GuardiaoObsidiana'
  | 'SenhorObsidiana'
  | 'AranhaAbissal'
  | 'SentinelaRunica'
  | 'ColossoCarmesim'
  | 'MonarcaAbissal';

interface DyingEnemyEntry {
  rig: EnemyRig;
  kind: DeathAnimEnemyKind;
  elapsed: number;
  duration: number;
  burstSpawned: boolean;
  impactSpawned: boolean;
  slimeSoftBody?: SlimeSoftBodyState;
}

interface DyingHeroEntry {
  rig: CharacterRig;
  character: CharacterId;
  elapsed: number;
  duration: number;
  burstSpawned: boolean;
  impactSpawned: boolean;
}

interface ChestVisual {
  group: THREE.Group;
  lidPivot: THREE.Group;
  gem: THREE.Mesh;
  gemMat: THREE.MeshStandardMaterial;
  tier: 1 | 2 | 3;
}

function createTreasureChestVisual(tier: 1 | 2 | 3): ChestVisual {
  const group = new THREE.Group();
  const accentHex = tier === 1 ? 0x34d399 : tier === 2 ? 0x38bdf8 : 0xfbbf24;
  const trimHex = tier === 1 ? 0x64748b : tier === 2 ? 0x94a3b8 : 0xeab308;

  const woodMat = new THREE.MeshStandardMaterial({
    color: tier === 3 ? 0x5c2d16 : 0x6b3e26,
    roughness: 0.78,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.35,
    metalness: 0.65,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.5, 0.74), woodMat);
  base.position.y = 0.25;
  base.castShadow = true;
  base.receiveShadow = true;

  const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.53, 0.78), trimMat);
  bandL.position.set(-0.36, 0.26, 0);
  const bandR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.53, 0.78), trimMat);
  bandR.position.set(0.36, 0.26, 0);

  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.08), trimMat);
  lockPlate.position.set(0, 0.42, 0.38);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.5, -0.35);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.78), woodMat);
  lid.position.set(0, 0.12, 0.35);
  lid.castShadow = true;
  const lidTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.8), trimMat);
  lidTrimL.position.set(-0.36, 0.12, 0.35);
  const lidTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.8), trimMat);
  lidTrimR.position.set(0.36, 0.12, 0.35);
  lidPivot.add(lid, lidTrimL, lidTrimR);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), gemMat);
  gem.position.set(0, 0.96, 0);

  group.add(base, bandL, bandR, lockPlate, lidPivot, gem);
  group.userData.ppCategory = 'prop';
  return { group, lidPivot, gem, gemMat, tier };
}

interface SlimeMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  hopPhase: number;
  prevMoveLanded: boolean;
  attackAnim: number;
  prevAttackTimer: number;
  splashSpawned: boolean;
  softBody: SlimeSoftBodyState;
}

interface GolemMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  walkPhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  slamSpawned: boolean;
}

interface TitanMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  walkPhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  slamSpawned: boolean;
}

interface SpecterMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  glidePhase: number;
  orbitAngle: number;
  attackAnim: number;
  prevAttackTimer: number;
  slashSpawned: boolean;
}

interface GuardianMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  walkPhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  slashSpawned: boolean;
}

interface OverlordMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  walkPhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  slashSpawned: boolean;
}

interface SpiderMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  scuttlePhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  biteSpawned: boolean;
}

interface SentinelMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  hoverPhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  pulseSpawned: boolean;
}

interface ColossusMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  walkPhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  smashSpawned: boolean;
}

interface MonarchMotionState {
  lastX: number;
  lastZ: number;
  speedFactor: number;
  glidePhase: number;
  attackAnim: number;
  prevAttackTimer: number;
  novaSpawned: boolean;
}

interface PlayerMotionState {
  lastX: number;
  lastZ: number;
  lastYaw: number;
  turnLean: number;
  speedFactor: number;
  walkPhase: number;
  attackAnim: number;
  attackDuration: number;
  prevCastTimer: number;
  comboStep: number;
  attackLocked: boolean;
  skillAnimKind: BielSkillId | null;
  skillAnimTimer: number;
  skillAnimDuration: number;
  skillVariant: 'cast' | 'recast' | 'stepA' | 'stepB' | null;
  portalFoldTimer: number;
  footGlyphCooldown: number;
  martinsCapoeiraStep: number | null;
  martinsRodaKind: 'soco' | 'cotovelada' | 'joelhada' | 'chute' | 'final' | null;
  martinsRodaStep: number;
  martinsEmpoweredForm: MartinsStrikeForm | null;
  taigaRoarWindupTimer: number;
  taigaRoarWindupDuration: number;
  taigaLeapTimer: number;
  taigaLeapDuration: number;
  taigaPredatorPhase: 'pursuit' | 'slashes' | 'bite' | null;
  taigaPredatorTimer: number;
  tigerSpeedNorm: number;
  tigerAccel: number;
  tigerStopSettle: number;
  tigerTurnRate: number;
  tigerStridePhase: number;
  tigerVelX: number;
  tigerVelZ: number;
  tigerIdleAlertness: number;
  tigerCombatAlertTimer: number;
  tigerTailPhysics: TigerTailPhysicsState;
  formTransitionTimer: number;
}

function createPlayerMotionState(x: number, z: number, yaw = 0): PlayerMotionState {
  return {
    lastX: x,
    lastZ: z,
    lastYaw: yaw,
    turnLean: 0,
    speedFactor: 0,
    walkPhase: 0,
    attackAnim: 0,
    attackDuration: 0.32,
    prevCastTimer: 0,
    comboStep: 0,
    attackLocked: false,
    skillAnimKind: null,
    skillAnimTimer: 0,
    skillAnimDuration: 0.45,
    skillVariant: null,
    portalFoldTimer: 0,
    footGlyphCooldown: 0,
    martinsCapoeiraStep: null,
    martinsRodaKind: null,
    martinsRodaStep: 0,
    martinsEmpoweredForm: null,
    taigaRoarWindupTimer: 0,
    taigaRoarWindupDuration: 0.42,
    taigaLeapTimer: 0,
    taigaLeapDuration: 0.32,
    taigaPredatorPhase: null,
    taigaPredatorTimer: 0,
    tigerSpeedNorm: 0,
    tigerAccel: 0,
    tigerStopSettle: 0,
    tigerTurnRate: 0,
    tigerStridePhase: 0,
    tigerVelX: 0,
    tigerVelZ: 0,
    tigerIdleAlertness: 0.15,
    tigerCombatAlertTimer: 0,
    tigerTailPhysics: createTigerTailPhysicsState(),
    formTransitionTimer: 0,
  };
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  if (dt <= 0) return target;
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export interface SceneCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onNotification: (msg: string, tone?: 'info' | 'gold' | 'unlock' | 'warn') => void;
  onInteract?: (nearAltar: boolean, nearCityAltar?: boolean) => void;
  onNpcInteract?: (npcId: NpcId) => void;
  onCityNpcInteract?: (cityNpcId: string) => void;
  onCrossplayStatus?: (status: 'connecting' | 'connected' | 'disconnected') => void;
}

const REMOTE_ROBE_COLORS = [0x0f766e, 0x6d28d9, 0xb45309, 0xbe123c, 0x0369a1];

export class BielSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  public world: RustMirroredGameWorld;

  private mode: GameMode = 'solo';
  private localCharacter: CharacterId = 'biel';
  private playing = false;
  private paused = false;
  private activeDialogueNpcId: NpcId | null = null;
  private dialogueTalkElapsed = 0;
  private activeCityNpcId: string | null = null;
  private cityDialogueTalkElapsed = 0;
  private crossplayClient: CrossplayClient | null = null;
  private remoteState: CrossplayRoomStatePayload | null = null;
  private remoteLocalPlayerId = '';
  private remoteLastCastAt = 0;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private proPixelizer: ProPixelizerEffect;
  private proPixelizerSettings: ProPixelizerSettings = {
    ...DEFAULT_PRO_PIXELIZER_SETTINGS,
  };
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private playerRig: CharacterRig;
  private localPlayerMotion: PlayerMotionState = createPlayerMotionState(0, 0);
  private localColossusRig: FrancisColossusRig | null = null;
  private localColossusMotion: PlayerMotionState = createPlayerMotionState(0, 0);
  private altarArrow: THREE.Group;
  private remotePlayerRigs = new Map<
    string,
    {
      rig: CharacterRig;
      character: CharacterId;
      targetX: number;
      targetZ: number;
      targetYaw: number;
      motion: PlayerMotionState;
    }
  >();
  private remoteColossusRigs = new Map<
    string,
    {
      rig: FrancisColossusRig;
      motion: PlayerMotionState;
    }
  >();
  private altarVisual: ReturnType<typeof createAltarGroup>;
  private citySanctuaryVisual: ReturnType<typeof createCitySanctuaryGroup>;
  private barrierVisual: {
    group: THREE.Group;
    shield: THREE.Mesh;
    runeRing: THREE.Mesh;
  };
  private barrier2Visual: {
    group: THREE.Group;
    shield: THREE.Mesh;
    runeRing: THREE.Mesh;
  };
  private barrier3Visual: {
    group: THREE.Group;
    shield: THREE.Mesh;
    runeRing: THREE.Mesh;
  };
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private shadowTex: THREE.Texture;

  private pvaEngine = new PvaEngine();
  private pvaDebugger: PvaDebugVisualizer3D;
  private pvaDebugEnabled = false;
  private pvaEnvPreset: PvaDayPhase = 'day';
  private pvaTreePositions: Array<[number, number, ZoneId]> = [];
  private pvaStaticObstacles: PvaObstacle[] = [];
  private pvaStaticLights: PvaLightSource[] = [];
  private pvaLastBarrierHash = '';
  private pvaLastPlayerX = 0;
  private pvaLastPlayerZ = 0;
  private pvaObjectsScratch: PvaWorldObject[] = [];
  private pvaLightsScratch: PvaLightSource[] = [];
  private pvaInspectedAgentId: string | null = null;
  private npcHeadLookYaw = new Map<NpcId, number>();

  private enemyMeshes = new Map<number, EnemyRig>();
  private enemyMeshKinds = new Map<number, EnemyKind>();
  private npcRigs = new Map<NpcId, NpcRig>();
  private parte3AnimatedRunes: THREE.Object3D[] = [];
  private cityFountainRings: THREE.Mesh[] = [];
  private fountainWaterUniform = { value: 0 };
  private fountainStreams: Array<{
    mesh: THREE.Mesh;
    baseScale: number;
    phase: number;
  }> = [];
  private fountainPlume: THREE.Mesh | null = null;
  private fountainOrb: THREE.Mesh | null = null;
  private fountainDropletsMesh: THREE.InstancedMesh | null = null;
  private fountainDroplets: Array<{
    kind: 'top' | 'basin';
    angle: number;
    speed: number;
    phase: number;
    radius: number;
  }> = [];
  private cityAnimTargets: CityAnimatedTargets = {
    floatingCrystals: [],
    spinningRings: [],
    flickerGlows: [],
  };
  private cityNpcs: CityNpcActor[] = [];
  private outdoorGroup = new THREE.Group();
  private combatGroup = new THREE.Group();
  private interiorGroup = new THREE.Group();
  private chestVisuals = new Map<string, ChestVisual>();
  private dayNightTime = DEFAULT_TIME_OF_DAY;
  private stormOverride = false;
  private currentDayNightState: DayNightState = evaluateDayNightCycle(
    DEFAULT_TIME_OF_DAY,
    false,
  );
  private cityWarmGlowMat: THREE.MeshStandardMaterial | null = null;
  private cityLampLights: THREE.PointLight[] = [];
  private activeInterior: ActiveInteriorScene | null = null;
  private activeSewer: ActiveSewerScene | null = null;
  private outsideReturnState: { x: number; z: number; yaw: number } | null = null;
  private interiorPlayer = { x: 0, z: 0, yaw: Math.PI };
  private slimeStates = new Map<number, SlimeMotionState>();
  private golemStates = new Map<number, GolemMotionState>();
  private titanStates = new Map<number, TitanMotionState>();
  private specterStates = new Map<number, SpecterMotionState>();
  private guardianStates = new Map<number, GuardianMotionState>();
  private overlordStates = new Map<number, OverlordMotionState>();
  private spiderStates = new Map<number, SpiderMotionState>();
  private sentinelStates = new Map<number, SentinelMotionState>();
  private colossusStates = new Map<number, ColossusMotionState>();
  private monarchStates = new Map<number, MonarchMotionState>();
  private orbMeshes = new Map<number, THREE.Group>();
  private enemyProjectileMeshes = new Map<number, THREE.Group>();
  private enemyTelegraphMeshes = new Map<number, THREE.Group>();
  private seenTelegraphIds = new Set<number>();
  private dropMeshes = new Map<number, THREE.Group>();
  private meleeVfx: MeleeSlashVfx[] = [];
  private stoneCircles: StoneRainCircleVfx[] = [];
  private fallingBoulders: FallingBoulderVfx[] = [];
  private bielPortalMeshes = new Map<string, { group: THREE.Group; variant: string }>();
  private bielAxiomMeshes = new Map<number, THREE.Group>();
  private bielTemporalAnchorMeshes = new Map<number, THREE.Group>();
  private enemyAnnotationBadges = new Map<number, THREE.Group>();
  private taigaFireMeshes = new Map<number, THREE.Group>();
  private taigaEnemyStatusBadges = new Map<number, THREE.Group>();
  private enemyPortalFoldTimers = new Map<number, number>();
  private devBielAnim: BielAnimationShowcaseId | null = null;
  private devBielAnimElapsed = 0;
  private devBielPreviewProps: THREE.Group | null = null;
  private devBielShowcaseState = { cycle: -1, fxStep: 0 };
  private devFrancisAnim: FrancisAnimationShowcaseId | null = null;
  private devFrancisAnimElapsed = 0;
  private devFrancisPreviewProps: THREE.Group | null = null;
  private devFrancisShowcaseState = { cycle: -1, fxStep: 0 };
  private devColossusRig: FrancisColossusRig | null = null;
  private devColossusMotion: PlayerMotionState = createPlayerMotionState(0, 0);
  private colossusLinkBeams = new Map<string, THREE.Group>();
  private colossusAwakenTimers = new Map<string, number>();
  private tigerTailPhysicsConfig: TigerTailPhysicsConfig = {
    ...DEFAULT_TIGER_TAIL_PHYSICS_CONFIG,
  };
  private slimeSoftBodyConfig: SlimeSoftBodyConfig =
    createDefaultSlimeSoftBodyConfig();
  private cameraShakeTimer = 0;
  private cameraShakeAmp = 0;
  private vfxEngine!: VfxEngine;
  private localDashGhostAccum = 0;
  private dyingEnemies: DyingEnemyEntry[] = [];
  private dyingHeroes: DyingHeroEntry[] = [];
  private localDeathCamTimer = 0;
  private localDeathCamPos = new THREE.Vector3();

  private keys: Record<string, boolean> = {};
  private pointerDown = false;
  private hasPointerAim = false;
  private cameraZoom = 16.5;
  private virtualMove = { x: 0, z: 0 };
  private virtualAttackHeld = false;
  private rotatedLandscape = false;
  private lastHudSync = 0;
  private lastMartinsAimSend = 0;
  private elapsed = 0;
  private lastTime = performance.now();
  private grassWindUniform = { value: 0 };

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.world = new RustMirroredGameWorld('biel');

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    const drawSize = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(drawSize);
    this.proPixelizer = new ProPixelizerEffect(
      this.renderer,
      drawSize.x,
      drawSize.y,
    );

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1222);
    this.scene.fog = new THREE.FogExp2(0x0b1222, 0.011);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect =
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.2, 440);
    this.camera.position.set(this.world.biel.x, 14, this.world.biel.z + 13);
    this.camera.lookAt(this.world.biel.x, 0.8, this.world.biel.z);

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.keyLight.position.set(16, 26, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 26;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 70;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.55);
    this.rimLight.position.set(-18, 12, -25);
    this.scene.add(this.rimLight);

    this.scene.add(this.outdoorGroup);
    this.scene.add(this.combatGroup);
    this.vfxEngine = new VfxEngine(this.combatGroup, this.outdoorGroup);
    this.interiorGroup.visible = false;
    this.scene.add(this.interiorGroup);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();
    const runeTex = createAltarRuneTexture(maxAniso);

    this.buildWorldEnvironment(maxAniso);
    this.pvaDebugger = new PvaDebugVisualizer3D(this.outdoorGroup);
    this.initPvaWorldAndAgents();

    this.altarVisual = createAltarGroup(runeTex);
    this.altarVisual.group.position.set(ALTAR_POS.x, 0, ALTAR_POS.z);
    this.altarVisual.group.userData.ppCategory = 'prop';
    this.outdoorGroup.add(this.altarVisual.group);

    this.citySanctuaryVisual = createCitySanctuaryGroup(runeTex);
    this.citySanctuaryVisual.group.position.set(
      CITY_ALTAR_POS.x,
      0,
      CITY_ALTAR_POS.z,
    );
    this.citySanctuaryVisual.group.userData.ppCategory = 'prop';
    this.outdoorGroup.add(this.citySanctuaryVisual.group);

    for (const id of NPC_ORDER) {
      const def = NPC_DEFINITIONS[id];
      const npcRig = createNpcMesh(id, this.shadowTex);
      npcRig.group.position.set(def.x, 0, def.z);
      npcRig.group.rotation.y = def.yaw;
      npcRig.group.userData.ppCategory = 'actor';
      this.outdoorGroup.add(npcRig.group);
      this.npcRigs.set(id, npcRig);
    }

    this.barrierVisual = createBarrierGroup();
    this.barrierVisual.group.position.set(BARRIER_POS.x, 0, BARRIER_POS.z);
    this.barrierVisual.group.userData.ppCategory = 'prop';
    this.outdoorGroup.add(this.barrierVisual.group);

    this.barrier2Visual = createBarrierGroup({
      accentColor: 0xf43f5e,
      emissiveColor: 0xbe123c,
      shieldColor: 0xe11d48,
      halfSpan: 4.2,
    });
    this.barrier2Visual.group.position.set(BARRIER2_POS.x, 0, BARRIER2_POS.z);
    this.barrier2Visual.group.userData.ppCategory = 'prop';
    this.outdoorGroup.add(this.barrier2Visual.group);

    this.barrier3Visual = createBarrierGroup({
      accentColor: 0x38bdf8,
      emissiveColor: 0x0284c7,
      shieldColor: 0x0ea5e9,
      halfSpan: 4.3,
    });
    this.barrier3Visual.group.position.set(BARRIER3_POS.x, 0, BARRIER3_POS.z);
    this.barrier3Visual.group.userData.ppCategory = 'prop';
    this.outdoorGroup.add(this.barrier3Visual.group);

    void preloadBielModel();
    void preloadArianaModel();
    void preloadMartinsModel();
    void preloadElyModel();
    void preloadFrancisModel();
    void preloadSlimeModel();
    void preloadAllNewHeroModels();
    this.playerRig = createCharacterMesh('biel', this.shadowTex);
    this.playerRig.group.position.set(this.world.biel.x, 0, this.world.biel.z);
    this.playerRig.group.userData.ppCategory = 'actor';
    this.scene.add(this.playerRig.group);

    this.altarArrow = createAltarArrowMesh();
    this.altarArrow.visible = false;
    this.altarArrow.userData.ppCategory = 'actor';
    this.scene.add(this.altarArrow);
    this.applyDayNightVisuals();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
    this.startLoop();
  }

  private rebuildLocalRig(character: CharacterId): void {
    this.localCharacter = character;
    const prevRig = this.playerRig;
    const prevPos = prevRig.group.position.clone();
    const prevYaw = prevRig.group.rotation.y;
    this.scene.remove(prevRig.group);
    prevRig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.__sharedGlbAsset) {
          m.geometry.dispose();
        }
        const disposeMat = (mat: THREE.Material) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map && std.map !== this.shadowTex && !std.map.userData?.__sharedGlbAsset) {
            std.map.dispose();
          }
          if (std.normalMap && !std.normalMap.userData?.__sharedGlbAsset) {
            std.normalMap.dispose();
          }
          if (std.roughnessMap && !std.roughnessMap.userData?.__sharedGlbAsset) {
            std.roughnessMap.dispose();
          }
          if (std.emissiveMap && !std.emissiveMap.userData?.__sharedGlbAsset) {
            std.emissiveMap.dispose();
          }
          mat.dispose();
        };
        if (Array.isArray(m.material)) {
          m.material.forEach(disposeMat);
        } else if (m.material) {
          disposeMat(m.material);
        }
      }
    });
    this.playerRig = createCharacterMesh(character, this.shadowTex);
    this.playerRig.group.position.copy(prevPos);
    this.playerRig.group.rotation.y = prevYaw;
    this.playerRig.group.userData.ppCategory = 'actor';
    this.scene.add(this.playerRig.group);
    this.localPlayerMotion = createPlayerMotionState(
      prevPos.x,
      prevPos.z,
      prevYaw,
    );
  }

  private clearDynamicEntities(): void {
    this.exitBuildingInterior(true);
    this.exitSewer(true, true);
    for (const rig of this.enemyMeshes.values()) {
      this.combatGroup.remove(rig.group);
    }
    this.enemyMeshes.clear();
    this.enemyMeshKinds.clear();
    this.slimeStates.clear();
    this.golemStates.clear();
    this.titanStates.clear();
    this.specterStates.clear();
    this.guardianStates.clear();
    this.overlordStates.clear();
    this.spiderStates.clear();
    this.sentinelStates.clear();
    this.colossusStates.clear();
    this.monarchStates.clear();

    for (const mesh of this.orbMeshes.values()) {
      this.combatGroup.remove(mesh);
    }
    this.orbMeshes.clear();

    for (const mesh of this.enemyProjectileMeshes.values()) {
      this.combatGroup.remove(mesh);
    }
    this.enemyProjectileMeshes.clear();

    for (const mesh of this.enemyTelegraphMeshes.values()) {
      this.combatGroup.remove(mesh);
    }
    this.enemyTelegraphMeshes.clear();
    this.seenTelegraphIds.clear();

    for (const mesh of this.dropMeshes.values()) {
      this.combatGroup.remove(mesh);
    }
    this.dropMeshes.clear();

    for (const cv of this.chestVisuals.values()) {
      this.combatGroup.remove(cv.group);
    }
    this.chestVisuals.clear();

    for (const fx of this.meleeVfx) {
      this.combatGroup.remove(fx.group);
    }
    this.meleeVfx = [];

    for (const sc of this.stoneCircles) {
      this.combatGroup.remove(sc.group);
    }
    this.stoneCircles = [];

    for (const fb of this.fallingBoulders) {
      this.combatGroup.remove(fb.group);
    }
    this.fallingBoulders = [];

    for (const pm of this.bielPortalMeshes.values()) {
      this.combatGroup.remove(pm.group);
    }
    this.bielPortalMeshes.clear();

    for (const am of this.bielAxiomMeshes.values()) {
      this.combatGroup.remove(am);
    }
    this.bielAxiomMeshes.clear();

    for (const tm of this.bielTemporalAnchorMeshes.values()) {
      this.combatGroup.remove(tm);
    }
    this.bielTemporalAnchorMeshes.clear();
    this.enemyAnnotationBadges.clear();
    for (const tf of this.taigaFireMeshes.values()) {
      this.combatGroup.remove(tf);
    }
    this.taigaFireMeshes.clear();
    this.taigaEnemyStatusBadges.clear();
    this.enemyPortalFoldTimers.clear();
    this.devBielAnim = null;
    this.clearDevBielShowcaseProps();
    this.devFrancisAnim = null;
    this.clearDevFrancisShowcaseProps();
    for (const beam of this.colossusLinkBeams.values()) {
      this.combatGroup.remove(beam);
    }
    this.colossusLinkBeams.clear();
    this.colossusAwakenTimers.clear();
    this.cameraShakeTimer = 0;
    this.cameraShakeAmp = 0;

    this.vfxEngine.clear();

    for (const d of this.dyingEnemies) {
      this.disposeDyingRig(d.rig);
    }
    this.dyingEnemies = [];

    for (const h of this.dyingHeroes) {
      this.disposeDyingHeroRig(h.rig);
    }
    this.dyingHeroes = [];
    this.localDeathCamTimer = 0;
    this.paused = false;
    this.playerRig.group.visible = true;
    this.playerRig.bodyGroup.scale.set(1, 1, 1);
    if (this.localColossusRig) {
      this.combatGroup.remove(this.localColossusRig.group);
      this.localColossusRig = null;
    }
    this.localColossusMotion = createPlayerMotionState(0, 0);
    for (const entry of this.remoteColossusRigs.values()) {
      this.combatGroup.remove(entry.rig.group);
    }
    this.remoteColossusRigs.clear();
  }

  public startSoloSession(character: CharacterId = 'biel'): void {
    this.clearCrossplay();
    this.clearDynamicEntities();
    this.mode = 'solo';
    this.world = new RustMirroredGameWorld(character);
    this.rebuildLocalRig(character);
    this.playing = true;
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
  }

  public startDevTestSession(character: CharacterId = 'biel'): void {
    this.clearCrossplay();
    this.clearDynamicEntities();
    this.mode = 'devtest';
    this.world = RustMirroredGameWorld.createDevTest(character);
    this.rebuildLocalRig(character);
    this.playerRig.group.position.set(this.world.biel.x, 0, this.world.biel.z);
    this.playerRig.group.rotation.y = this.world.biel.yaw;
    this.camera.position.set(
      this.world.biel.x,
      this.cameraZoom * 0.88,
      this.world.biel.z + this.cameraZoom * 0.78,
    );
    this.camera.lookAt(this.world.biel.x, 0.9, this.world.biel.z - 0.6);
    this.playing = true;
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
  }

  public loadSavedSoloSession(save: GameSavePayload): void {
    this.clearCrossplay();
    this.clearDynamicEntities();
    this.mode = 'solo';
    this.world = RustMirroredGameWorld.fromSaveSnapshot(save);
    this.rebuildLocalRig(save.character);
    this.playerRig.group.position.set(this.world.biel.x, 0, this.world.biel.z);
    this.playerRig.group.rotation.y = this.world.biel.yaw;
    this.camera.position.set(
      this.world.biel.x,
      this.cameraZoom * 0.88,
      this.world.biel.z + this.cameraZoom * 0.78,
    );
    this.camera.lookAt(this.world.biel.x, 0.9, this.world.biel.z - 0.6);
    this.playing = true;
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
  }

  public exportCurrentSave(
    slotId: SaveSlotId,
    slotName: string,
  ): GameSavePayload | null {
    if (this.mode === 'devtest') return null;
    if (this.mode === 'crossplay' && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteState?.youId,
      );
      if (!me) return null;
      return {
        slotId,
        slotName: slotName.trim().slice(0, 40) || CHARACTERS[me.character].name,
        character: me.character,
        zone: me.zone,
        x: Number(me.x.toFixed(3)),
        z: Number(me.z.toFixed(3)),
        yaw: Number(me.yaw.toFixed(4)),
        hp: Math.max(1, Math.round(me.hp)),
        maxHp: Math.max(10, Math.round(me.maxHp)),
        speed: Number(me.speed.toFixed(2)),
        damage: Number(me.damage.toFixed(2)),
        fireRate: Number(me.fireRate.toFixed(2)),
        maxCarry: Math.max(1, Math.round(me.maxCarry)),
        gold: Math.max(0, Math.round(me.gold)),
        carriedDrops: [...me.carriedDrops].slice(0, me.maxCarry),
        upgrades: sanitizeUpgrades(me.upgrades),
        unlockedSkills: sanitizeUnlockedSkills(me.unlockedSkills),
        equippedSkills: sanitizeEquippedSkills(
          me.equippedSkills,
          sanitizeUnlockedSkills(me.unlockedSkills),
        ),
        zone1BossDefeated: Boolean(this.remoteState.zone1BossDefeated),
        zone2BossDefeated: Boolean(this.remoteState.zone2BossDefeated),
        zone3BossDefeated: Boolean(this.remoteState.zone3BossDefeated),
        zone2Unlocked: Boolean(this.remoteState.zone2Unlocked),
        zone3Unlocked: Boolean(this.remoteState.zone3Unlocked),
        zone4Unlocked: Boolean(this.remoteState.zone4Unlocked),
        returnPoint: me.returnPoint === 'cidade' ? 'cidade' : 'clareira',
        totalKills: Math.max(0, Math.round(me.totalKills)),
        totalGoldEarned: Math.max(0, Math.round(me.gold)),
      };
    }
    return this.world.exportSaveSnapshot(slotId, slotName);
  }

  public startCrossplaySession(
    roomCode: string,
    playerName: string,
    platform: PlatformKind,
    character: CharacterId = 'biel',
  ): void {
    this.clearCrossplay();
    this.clearDynamicEntities();
    this.mode = 'crossplay';
    this.rebuildLocalRig(character);
    this.playing = true;
    this.remoteState = null;
    this.remoteLocalPlayerId = '';

    this.crossplayClient = new CrossplayClient(
      roomCode,
      playerName,
      platform,
      character,
      {
        onStatusChange: (st) => {
          this.callbacks.onCrossplayStatus?.(st);
        },
        onState: (payload) => {
          this.remoteState = payload;
          this.remoteLocalPlayerId = payload.youId;
          if (payload.events.length > 0) {
            this.handleEvents(payload.events);
          }
          const hud = this.buildRemoteHudSnapshot(payload);
          if (hud) this.emitHud(hud);
        },
      },
    );
  }

  public returnToMenu(): void {
    this.exitBuildingInterior(true);
    this.exitSewer(true, true);
    this.clearCrossplay();
    this.clearDynamicEntities();
    this.mode = 'solo';
    this.playing = false;
    this.pointerDown = false;
    this.virtualAttackHeld = false;
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
    this.altarArrow.visible = false;
  }

  private clearCrossplay(): void {
    if (this.crossplayClient) {
      this.crossplayClient.disconnect();
      this.crossplayClient = null;
    }
    this.remoteState = null;
    for (const entry of this.remotePlayerRigs.values()) {
      this.combatGroup.remove(entry.rig.group);
    }
    this.remotePlayerRigs.clear();
    for (const entry of this.remoteColossusRigs.values()) {
      this.combatGroup.remove(entry.rig.group);
    }
    this.remoteColossusRigs.clear();
  }

  private buildRemoteHudSnapshot(
    payload: CrossplayRoomStatePayload,
  ): HudSnapshot | null {
    const me = payload.players.find((p) => p.id === payload.youId);
    if (!me) return null;

    const distAltar = me.inSewer
      ? Infinity
      : Math.hypot(me.x - ALTAR_POS.x, me.z - ALTAR_POS.z);
    const distCityAltar = me.inSewer
      ? Infinity
      : Math.hypot(me.x - CITY_ALTAR_POS.x, me.z - CITY_ALTAR_POS.z);
    const carryValue = me.carriedDrops.reduce(
      (sum, d) => sum + DROP_META[d].gold,
      0,
    );

    const cleanUpgrades = sanitizeUpgrades(me.upgrades);
    const boss = payload.enemies.find(
      (e) =>
        e.isBoss &&
        Boolean(e.inSewer) === Boolean(me.inSewer) &&
        (me.inSewer || e.zone === me.zone),
    );
    const returnPoint: ReturnPoint =
      me.returnPoint === 'cidade' ? 'cidade' : 'clareira';
    const hasArcanoBuff = Boolean(me.activeBuffs?.some((b) => b.id === 'arcano'));
    const baseCdr = Math.max(
      0.35,
      Math.pow(0.92, cleanUpgrades.reducaoDeRecarga),
    );
    const cdrScale = hasArcanoBuff ? Math.max(0.28, baseCdr * 0.8) : baseCdr;
    const impulseScale = Math.max(0.32, Math.pow(0.88, cleanUpgrades.impulso));
    const dashMaxCooldown = Number(
      Math.max(0.75, BASE_DASH_COOLDOWN * impulseScale * cdrScale).toFixed(2),
    );

    let nearChest: NearbyChestHudInfo | null = null;
    let bestChestDist = 2.65;
    for (const chest of payload.chests ?? []) {
      if (Boolean(chest.inSewer) !== Boolean(me.inSewer)) continue;
      const d = Math.hypot(me.x - chest.x, me.z - chest.z);
      if (d <= bestChestDist) {
        bestChestDist = d;
        nearChest = {
          id: chest.id,
          tier: chest.tier,
          ready: chest.cooldown <= 0,
          cooldown: Number(chest.cooldown.toFixed(1)),
        };
      }
    }

    const unlockedSkills = sanitizeUnlockedSkills(me.unlockedSkills);
    const equippedSkills = sanitizeEquippedSkills(me.equippedSkills, unlockedSkills);

    const francisColossusActive =
      me.character === 'francis' && Boolean(me.francisColossus?.active);
    const activeCooldowns = francisColossusActive
      ? {
          bolaDeFogo: Number(
            (me.francisColossus?.skillCooldowns?.bolaDeFogo ?? 0).toFixed(1),
          ),
          estacaDeGelo: Number(
            (me.francisColossus?.skillCooldowns?.estacaDeGelo ?? 0).toFixed(1),
          ),
          laminaDeAgua: Number(
            (me.francisColossus?.skillCooldowns?.laminaDeAgua ?? 0).toFixed(1),
          ),
          chuvaDePedras: 0,
        }
      : sanitizeBielSkillCooldowns(me.bielSkillCooldowns);

    return {
      character: me.character,
      hp: Math.ceil(me.hp),
      maxHp: Math.ceil(me.maxHp),
      gold: me.gold,
      carriedDrops: [...me.carriedDrops],
      maxCarry: me.maxCarry,
      carryValue,
      zone: me.zone,
      zone1BossDefeated: payload.zone1BossDefeated,
      zone2BossDefeated: payload.zone2BossDefeated,
      zone3BossDefeated: Boolean(payload.zone3BossDefeated),
      zone2Unlocked: payload.zone2Unlocked,
      zone2UnlockCost: ZONE2_UNLOCK_COST,
      zone3Unlocked: payload.zone3Unlocked,
      zone3UnlockCost: ZONE3_UNLOCK_COST,
      zone4Unlocked: Boolean(payload.zone4Unlocked),
      zone4UnlockCost: ZONE4_UNLOCK_COST,
      activeBoss: boss
        ? {
            name: getBossHudTitle(boss),
            zone: boss.zone,
            hp: Math.max(0, Math.ceil(boss.hp)),
            maxHp: Math.ceil(boss.maxHp),
            phase: boss.phase ?? 1,
            ascensionTier: boss.ascensionTier,
          }
        : null,
      nearAltar: !me.inSewer && distAltar <= ALTAR_RADIUS + 1.2,
      nearCityAltar: !me.inSewer && distCityAltar <= CITY_ALTAR_RADIUS + 1.2,
      nearBarrier:
        !me.inSewer &&
        !payload.zone2Unlocked &&
        me.z <= -16.0 &&
        me.z >= -25.0 &&
        Math.abs(me.x) <= 7.5,
      nearBarrier3:
        !me.inSewer &&
        payload.zone2Unlocked &&
        !payload.zone3Unlocked &&
        me.z <= -80.5 &&
        me.z >= -90.0 &&
        Math.abs(me.x) <= 8.0,
      nearBarrier4:
        !me.inSewer &&
        payload.zone3Unlocked &&
        !payload.zone4Unlocked &&
        me.z <= -175.0 &&
        me.z >= -184.5 &&
        Math.abs(me.x) <= 8.5,
      returnPoint,
      damage: Math.round(me.damage),
      fireRate: Number(
        (
          me.fireRate /
          Math.max(0.25, Math.pow(0.93, cleanUpgrades.velocidadeDeAtaque))
        ).toFixed(1),
      ),
      speed: Number(me.speed.toFixed(1)),
      returnCooldown: Number(me.returnCooldown.toFixed(1)),
      returnMaxCooldown: Number((RETURN_SKILL_COOLDOWN * cdrScale).toFixed(1)),
      dashCooldown: Number((me.dashCooldown ?? 0).toFixed(1)),
      dashMaxCooldown: me.dashMaxCooldown ?? dashMaxCooldown,
      activeBuffs: (me.activeBuffs ?? []).map((b) => ({
        ...b,
        remaining: Number(b.remaining.toFixed(1)),
      })),
      inSewer: Boolean(me.inSewer),
      nearChest,
      bielSkillCooldowns: activeCooldowns,
      bielSkillMaxCooldowns: {
        bolaDeFogo: Number(
          (
            getEffectiveHeroSkillMeta(
              me.character,
              'bolaDeFogo',
              francisColossusActive,
              Boolean(me.taigaTigerForm),
            ).cooldown * cdrScale
          ).toFixed(1),
        ),
        estacaDeGelo: Number(
          (
            getEffectiveHeroSkillMeta(
              me.character,
              'estacaDeGelo',
              francisColossusActive,
              Boolean(me.taigaTigerForm),
            ).cooldown * cdrScale
          ).toFixed(1),
        ),
        laminaDeAgua: Number(
          (
            getEffectiveHeroSkillMeta(
              me.character,
              'laminaDeAgua',
              francisColossusActive,
              Boolean(me.taigaTigerForm),
            ).cooldown * cdrScale
          ).toFixed(1),
        ),
        chuvaDePedras: Number(
          (
            getEffectiveHeroSkillMeta(
              me.character,
              'chuvaDePedras',
              francisColossusActive,
              Boolean(me.taigaTigerForm),
            ).cooldown * cdrScale
          ).toFixed(1),
        ),
      },
      bielSkillRecast: me.bielSkillRecast,
      unlockedSkills,
      equippedSkills,
      upgrades: cleanUpgrades,
      totalKills: me.totalKills,
      upgradeCosts: buildUpgradeCosts(cleanUpgrades),
      mode: 'crossplay',
      francisGraniteStacks: me.francisGraniteStacks ?? 0,
      francisMountainSkinTimer: Number((me.francisMountainSkinTimer ?? 0).toFixed(1)),
      francisMountainShield: Math.ceil(me.francisMountainShield ?? 0),
      francisExhaustionTimer: Number((me.francisExhaustionTimer ?? 0).toFixed(1)),
      francisColossus: me.francisColossus?.active
        ? {
            ...me.francisColossus,
            hp: Math.max(0, Math.ceil(me.francisColossus.hp)),
            maxHp: Math.ceil(me.francisColossus.maxHp),
            shield: Math.ceil(me.francisColossus.shield ?? 0),
            timer: Number(Math.max(0, me.francisColossus.timer).toFixed(1)),
          }
        : null,
      martinsCadenceStacks: me.martinsCadenceStacks ?? 0,
      martinsCadenceTimer: Number((me.martinsCadenceTimer ?? 0).toFixed(1)),
      martinsLastStrikeForm: me.martinsLastStrikeForm ?? 'soco',
      martinsStepReachBuffTimer: Number((me.martinsStepReachBuffTimer ?? 0).toFixed(1)),
      martinsGuardTimer: Number((me.martinsGuardTimer ?? 0).toFixed(1)),
      martinsGuardBlocked: Boolean(me.martinsGuardBlocked),
      martinsGuardCounterTimer: Number((me.martinsGuardCounterTimer ?? 0).toFixed(1)),
      martinsCapoeiraStep: me.martinsCapoeiraStep ?? 0,
      martinsUltTimer: Number((me.martinsUltTimer ?? 0).toFixed(1)),
      martinsUltEmpowered: Boolean(me.martinsUltEmpowered),
      taigaEssence: Math.floor((me.taigaEssence ?? 0) + 1e-6),
      taigaTigerForm: Boolean(me.taigaTigerForm),
      taigaQRecastTimer: Number((me.taigaQRecastTimer ?? 0).toFixed(1)),
      taigaGuardTimer: Number((me.taigaGuardTimer ?? 0).toFixed(1)),
      taigaGuardShield: Math.ceil(me.taigaGuardShield ?? 0),
      taigaGuardStoredEnergy: Math.round(me.taigaGuardStoredEnergy ?? 0),
      taigaRoarWindupTimer: Number((me.taigaRoarWindupTimer ?? 0).toFixed(1)),
      taigaPredatorHasteTimer: Number((me.taigaPredatorHasteTimer ?? 0).toFixed(1)),
      taigaPredatorExecActive: Boolean(me.taigaPredatorExecActive),
      quests: sanitizeQuestMap(me.quests),
      nearNpc: (() => {
        if (me.inSewer) return null;
        let bestId: NpcId | null = null;
        let bestDist = NPC_INTERACT_RADIUS;
        for (const id of NPC_ORDER) {
          const def = NPC_DEFINITIONS[id];
          const d = Math.hypot(me.x - def.x, me.z - def.z);
          if (d <= bestDist) {
            bestDist = d;
            bestId = id;
          }
        }
        if (!bestId) return null;
        const def = NPC_DEFINITIONS[bestId];
        const q = sanitizeQuestMap(me.quests)[bestId];
        const bossDefeated = isZoneBossDefeated(def.zone, {
          zone1BossDefeated: payload.zone1BossDefeated,
          zone2BossDefeated: payload.zone2BossDefeated,
          zone3BossDefeated: Boolean(payload.zone3BossDefeated),
        });
        const resolved = resolveNpcQuestView(bestId, q, bossDefeated);
        return {
          id: def.id,
          name: def.name,
          role: def.role,
          zone: def.zone,
          accentColor: def.accentColor,
          stage: resolved.stage,
          bossDefeated,
          extraUnlocked: resolved.extraUnlocked,
          questTitle: resolved.questTitle,
          questDescription: resolved.questDescription,
          rewardGold: resolved.rewardGold,
          targetKills: resolved.targetKills,
          progress: resolved.progress,
          status: resolved.status,
        };
      })(),
      roomCode: payload.roomCode,
      nearCityNpc: this.getNearbyCityNpcInfo(
        this.activeInterior ? this.interiorPlayer.x : me.x,
        this.activeInterior ? this.interiorPlayer.z : me.z,
        false,
      ),
      nearDoor: this.getNearbyDoorHudInfo(me.x, me.z),
      activeInterior: this.getActiveInteriorHudInfo(),
      nearSewerEntrance:
        !this.activeInterior &&
        !this.activeSewer &&
        !me.inSewer &&
        isNearCitySewerEntrance(me.x, me.z),
      activeSewer: this.getActiveSewerHudInfo(),
      dayNight: this.getDayNightHudInfo(),
      pvaDebug: buildPvaDebugHudSummary(
        this.pvaDebugEnabled,
        this.pvaEngine,
        this.pvaInspectedAgentId,
        this.pvaEngine.getEnvironment(),
      ),
      connectedPlayers: payload.players.map((p) => ({
        id: p.id,
        name: p.name,
        platform: p.platform,
        character: p.character,
      })),
      endgameUnlocked: areAllQuestsCompleted(sanitizeQuestMap(me.quests)),
      endgameBossTier: payload.endgameBossTier ?? 0,
      comboStep: me.comboStep ?? 0,
    };
  }

  private buildWorldEnvironment(maxAniso: number): void {
    const outerMaps = createPbrGroundMaps('exterior', maxAniso, 42, 56);
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 540),
      new THREE.MeshStandardMaterial({
        map: outerMaps.map,
        normalMap: outerMaps.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: outerMaps.roughnessMap,
        roughness: 1.0,
        metalness: 0.02,
      }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(0, -0.35, -140);
    outerGround.receiveShadow = true;
    outerGround.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(outerGround);

    // Parte 1 — Clareira: 46 x 44 (Área: 2.024)
    const z1Maps = createPbrGroundMaps('clareira', maxAniso, 8, 8);
    const z1Ground = new THREE.Mesh(
      new THREE.BoxGeometry(46, 0.4, 44),
      new THREE.MeshStandardMaterial({
        map: z1Maps.map,
        normalMap: z1Maps.normalMap,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: z1Maps.roughnessMap,
        roughness: 1.0,
        metalness: 0.03,
      }),
    );
    z1Ground.position.set(0, -0.2, 0);
    z1Ground.receiveShadow = true;
    z1Ground.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(z1Ground);

    // Parte 2 — Ruínas (maior que a Parte 1): 66 x 60 (Área: 3.960)
    const z2Maps = createPbrGroundMaps('ruinas', maxAniso, 12, 11);
    const z2Ground = new THREE.Mesh(
      new THREE.BoxGeometry(66, 0.4, 60),
      new THREE.MeshStandardMaterial({
        map: z2Maps.map,
        normalMap: z2Maps.normalMap,
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughnessMap: z2Maps.roughnessMap,
        roughness: 1.0,
        metalness: 0.08,
        emissive: 0xffffff,
        emissiveMap: z2Maps.emissiveMap,
        emissiveIntensity: 0.35,
      }),
    );
    z2Ground.position.set(0, -0.2, -58);
    z2Ground.receiveShadow = true;
    z2Ground.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(z2Ground);

    // Parte 3 — Cidadela Abissal (maior que a Parte 2): 94 x 88 (Área: 8.272)
    const z3Maps = createPbrGroundMaps('cidadela', maxAniso, 17, 16);
    const z3Ground = new THREE.Mesh(
      new THREE.BoxGeometry(94, 0.4, 88),
      new THREE.MeshStandardMaterial({
        map: z3Maps.map,
        normalMap: z3Maps.normalMap,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: z3Maps.roughnessMap,
        roughness: 1.0,
        metalness: 0.12,
        emissive: 0xffffff,
        emissiveMap: z3Maps.emissiveMap,
        emissiveIntensity: 0.42,
      }),
    );
    z3Ground.position.set(0, -0.2, -139);
    z3Ground.receiveShadow = true;
    z3Ground.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(z3Ground);

    // Parte 4 — Cidade Humana (maior que a Parte 3): 104 x 96 (Área: 9.984)
    const z4Maps = createPbrGroundMaps('cidade', maxAniso, 18, 17);
    const z4Ground = new THREE.Mesh(
      new THREE.BoxGeometry(104, 0.4, 96),
      new THREE.MeshStandardMaterial({
        map: z4Maps.map,
        normalMap: z4Maps.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: z4Maps.roughnessMap,
        roughness: 1.0,
        metalness: 0.06,
      }),
    );
    z4Ground.position.set(0, -0.2, -239.5);
    z4Ground.receiveShadow = true;
    z4Ground.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(z4Ground);

    // Abismo e Ponte 1 -> 2
    const chasmTex = createChasmTexture(maxAniso);
    const chasmMat = new THREE.MeshStandardMaterial({
      map: chasmTex,
      roughness: 0.25,
      metalness: 0.15,
      emissive: 0x082f49,
      emissiveIntensity: 0.35,
    });
    const chasm1 = new THREE.Mesh(new THREE.PlaneGeometry(72, 6.2), chasmMat);
    chasm1.rotation.x = -Math.PI / 2;
    chasm1.position.set(0, -0.32, -25);
    chasm1.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(chasm1);

    // Abismo 2 -> 3
    const chasm2 = new THREE.Mesh(new THREE.PlaneGeometry(102, 7.2), chasmMat);
    chasm2.rotation.x = -Math.PI / 2;
    chasm2.position.set(0, -0.32, -91.5);
    chasm2.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(chasm2);

    // Abismo 3 -> 4 (fronteira sul da Cidade Humana)
    const chasm3 = new THREE.Mesh(new THREE.PlaneGeometry(116, 8.8), chasmMat);
    chasm3.rotation.x = -Math.PI / 2;
    chasm3.position.set(0, -0.32, -187.25);
    chasm3.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(chasm3);

    const bridgeMaps = createPbrGroundMaps('ponte', maxAniso, 2, 2);
    const bridgeMat = new THREE.MeshStandardMaterial({
      map: bridgeMaps.map,
      normalMap: bridgeMaps.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: bridgeMaps.roughnessMap,
      roughness: 1.0,
      metalness: 0.08,
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.44, 7.6), bridgeMat);
    bridge.position.set(0, -0.18, -24.8);
    bridge.receiveShadow = true;
    bridge.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(bridge);

    const railGeo = new THREE.BoxGeometry(0.45, 0.55, 7.6);
    const lRail = new THREE.Mesh(railGeo, bridgeMat);
    lRail.position.set(-4.0, 0.3, -24.8);
    lRail.castShadow = true;
    const rRail = new THREE.Mesh(railGeo, bridgeMat);
    rRail.position.set(4.0, 0.3, -24.8);
    rRail.castShadow = true;
    this.outdoorGroup.add(lRail, rRail);

    // Ponte 2 -> 3 (mais larga para conectar às Ruínas e à Cidadela)
    const bridge2 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.44, 8.6), bridgeMat);
    bridge2.position.set(0, -0.18, -91.4);
    bridge2.receiveShadow = true;
    bridge2.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(bridge2);

    const rail2Geo = new THREE.BoxGeometry(0.5, 0.62, 8.6);
    const lRail2 = new THREE.Mesh(rail2Geo, bridgeMat);
    lRail2.position.set(-4.35, 0.32, -91.4);
    lRail2.castShadow = true;
    const rRail2 = new THREE.Mesh(rail2Geo, bridgeMat);
    rRail2.position.set(4.35, 0.32, -91.4);
    rRail2.castShadow = true;
    this.outdoorGroup.add(lRail2, rRail2);

    const bridgeTorchMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 1.7,
      roughness: 0.25,
    });
    [-4.35, 4.35].forEach((bx) => {
      [-87.6, -95.2].forEach((bz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.3, 0.65), bridgeMat);
        post.position.set(bx, 0.65, bz);
        post.castShadow = true;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bridgeTorchMat);
        gem.position.set(bx, 1.55, bz);
        this.outdoorGroup.add(post, gem);
      });
    });

    // Ponte Real 3 -> 4 (leva até os portões da Cidade Humana)
    const bridge3 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.44, 9.6), bridgeMat);
    bridge3.position.set(0, -0.18, -187.25);
    bridge3.receiveShadow = true;
    bridge3.userData.ppCategory = 'terrain';
    this.outdoorGroup.add(bridge3);

    const rail3Geo = new THREE.BoxGeometry(0.5, 0.66, 9.6);
    const lRail3 = new THREE.Mesh(rail3Geo, bridgeMat);
    lRail3.position.set(-4.55, 0.33, -187.25);
    lRail3.castShadow = true;
    const rRail3 = new THREE.Mesh(rail3Geo, bridgeMat);
    rRail3.position.set(4.55, 0.33, -187.25);
    rRail3.castShadow = true;
    this.outdoorGroup.add(lRail3, rRail3);

    const cityBridgeGemMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 1.65,
      roughness: 0.22,
    });
    [-4.55, 4.55].forEach((bx) => {
      [-183.0, -191.5].forEach((bz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.7), bridgeMat);
        post.position.set(bx, 0.7, bz);
        post.castShadow = true;
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.26, 0),
          cityBridgeGemMat,
        );
        gem.position.set(bx, 1.66, bz);
        this.outdoorGroup.add(post, gem);
      });
    });

    const treePositions: Array<[number, number, ZoneId]> = [];
    // Borda Parte 1 (Clareira)
    for (let i = -24; i <= 24; i += 4.5) {
      treePositions.push([i, 23.5, 1]);
    }
    for (let z = -19; z <= 20; z += 4.6) {
      treePositions.push([-25.0, z, 1]);
      treePositions.push([25.0, z, 1]);
    }
    for (let x = -24; x <= -6.5; x += 4.2) {
      treePositions.push([x, -22.5, 1]);
      treePositions.push([-x, -22.5, 1]);
    }

    // Borda Parte 2 (Ruínas expandida)
    for (let z = -85; z <= -30; z += 4.8) {
      treePositions.push([-35.4, z, 2]);
      treePositions.push([35.4, z, 2]);
    }
    for (let x = -33; x <= -6.5; x += 4.4) {
      treePositions.push([x, -27.5, 2]);
      treePositions.push([-x, -27.5, 2]);
    }
    for (let x = -33; x <= -7.2; x += 4.4) {
      treePositions.push([x, -88.8, 2]);
      treePositions.push([-x, -88.8, 2]);
    }

    // Borda Parte 3 (Cidadela Abissal)
    for (let z = -180; z <= -98; z += 5.4) {
      treePositions.push([-49.6, z, 3]);
      treePositions.push([49.6, z, 3]);
    }
    for (let x = -46; x <= -7.2; x += 4.8) {
      treePositions.push([x, -94.4, 3]);
      treePositions.push([-x, -94.4, 3]);
    }
    for (let x = -46; x <= -7.2; x += 5.0) {
      treePositions.push([x, -185.4, 3]);
      treePositions.push([-x, -185.4, 3]);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 1.8, 7);
    trunkGeo.translate(0, 0.9, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x452b1a,
      roughness: 0.9,
    });
    const canopyGeo = new THREE.ConeGeometry(1.45, 3.3, 8);
    canopyGeo.translate(0, 2.8, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(
      canopyGeo,
      canopyMat,
      treePositions.length,
    );
    trunks.castShadow = !this.isSoftwareGl;
    canopies.castShadow = !this.isSoftwareGl;

    const dummy = new THREE.Object3D();
    const z1TreeCoords: Array<[number, number]> = [];
    treePositions.forEach(([x, z, zone], i) => {
      const jitterX = Math.sin(i * 17.3) * 0.65;
      const jitterZ = Math.cos(i * 11.7) * 0.65;
      const tx = x + jitterX;
      const tz = z + jitterZ;
      const scale =
        (zone === 3 ? 1.05 : 0.86) + ((i * 37) % 10) * 0.03;
      dummy.position.set(tx, 0, tz);
      dummy.rotation.y = (i * 1.1) % (Math.PI * 2);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);

      if (zone === 1) {
        z1TreeCoords.push([tx, tz]);
        _tmpColor.setHSL(0.38 + (i % 4) * 0.015, 0.45, 0.25 + (i % 3) * 0.04);
      } else if (zone === 2) {
        _tmpColor.setHSL(0.74 + (i % 4) * 0.015, 0.45, 0.24 + (i % 3) * 0.04);
      } else if (zone === 3) {
        _tmpColor.setHSL(0.95 + (i % 4) * 0.012, 0.42, 0.16 + (i % 3) * 0.03);
      } else {
        _tmpColor.setHSL(0.31 + (i % 4) * 0.025, 0.5, 0.28 + (i % 3) * 0.04);
      }
      canopies.setColorAt(i, _tmpColor);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    trunks.userData.ppObjectId = 2;
    trunks.userData.ppCategory = 'prop';
    canopies.userData.ppObjectId = 2;
    canopies.userData.ppCategory = 'prop';
    this.outdoorGroup.add(trunks, canopies);
    const forestsBuild = buildParte567Forests(maxAniso, this.isSoftwareGl);
    this.outdoorGroup.add(forestsBuild.group);
    this.pvaTreePositions = [...treePositions, ...forestsBuild.treeEntries];

    this.buildForestGrass(z1TreeCoords);

    // Cristais das Ruínas (Parte 2)
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    });
    ZONE2_CRYSTAL_SPECS.forEach(([cx, cz, s]) => {
      const cluster = new THREE.Group();
      cluster.position.set(cx, 0, cz);
      const main = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s, 2.4 * s, 5), crystalMat);
      main.position.y = 1.1 * s;
      main.castShadow = true;
      const side = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 1.5 * s, 5), crystalMat);
      side.position.set(0.45 * s, 0.65 * s, 0.2 * s);
      side.rotation.z = -0.38;
      cluster.add(main, side);
      this.outdoorGroup.add(cluster);
    });

    // Cristais carmesins, obeliscos de obsidiana e círculo rúnico da Parte 3 (Cidadela Abissal)
    const crimsonCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xbe123c,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.35,
    });
    ZONE3_CRYSTAL_SPECS.forEach(([cx, cz, s]) => {
      const cluster = new THREE.Group();
      cluster.position.set(cx, 0, cz);
      const main = new THREE.Mesh(
        new THREE.ConeGeometry(0.6 * s, 2.7 * s, 5),
        crimsonCrystalMat,
      );
      main.position.y = 1.25 * s;
      main.castShadow = true;
      const side = new THREE.Mesh(
        new THREE.ConeGeometry(0.38 * s, 1.7 * s, 5),
        crimsonCrystalMat,
      );
      side.position.set(0.48 * s, 0.72 * s, 0.22 * s);
      side.rotation.z = -0.4;
      cluster.add(main, side);
      this.outdoorGroup.add(cluster);
    });

    const obsidianStoneMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b2e,
      roughness: 0.55,
      metalness: 0.35,
    });
    ZONE3_PILLAR_SPECS.forEach(([ox, oz, scale]) => {
      const col = new THREE.Group();
      col.position.set(ox, 0, oz);
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(1.55 * scale, 0.5, 1.55 * scale),
        obsidianStoneMat,
      );
      plinth.position.y = 0.25;
      plinth.castShadow = true;
      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(0.95 * scale, 3.6 * scale, 0.95 * scale),
        obsidianStoneMat,
      );
      shaft.position.y = 0.5 + 1.8 * scale;
      shaft.castShadow = true;
      const runeBand = new THREE.Mesh(
        new THREE.BoxGeometry(1.06 * scale, 0.22, 1.06 * scale),
        crimsonCrystalMat,
      );
      runeBand.position.y = 0.5 + 2.5 * scale;
      const tip = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42 * scale, 0),
        crimsonCrystalMat,
      );
      tip.position.y = 0.5 + 3.6 * scale + 0.55 * scale;
      col.add(plinth, shaft, runeBand, tip);
      this.outdoorGroup.add(col);
    });

    // Círculo central cerimonial da Parte 3 (caminhável)
    const daisRing = new THREE.Mesh(
      new THREE.RingGeometry(8.2, 8.8, 48),
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
      }),
    );
    daisRing.rotation.x = -Math.PI / 2;
    daisRing.position.set(0, 0.03, -139);
    const daisInner = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 4.75, 36),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    daisInner.rotation.x = -Math.PI / 2;
    daisInner.position.set(0, 0.035, -139);
    daisRing.userData.ppSkipMetadata = true;
    daisInner.userData.ppSkipMetadata = true;
    this.outdoorGroup.add(daisRing, daisInner);

    this.buildParte3Props(crimsonCrystalMat, obsidianStoneMat);
    this.buildParte4City();
  }

  private buildParte4City(): void {
    const cityGroup = new THREE.Group();
    cityGroup.userData.ppSplitChildren = true;

    const flagstoneMat = new THREE.MeshStandardMaterial({
      color: 0xb6bec8,
      roughness: 0.78,
      metalness: 0.06,
    });
    const ashlarMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.82,
      metalness: 0.08,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.86,
      metalness: 0.1,
    });
    const trimGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.75,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x4a2c16,
      roughness: 0.86,
      metalness: 0.04,
    });
    const woodPlankMat = new THREE.MeshStandardMaterial({
      color: 0x784724,
      roughness: 0.8,
      metalness: 0.05,
    });
    const slateRoofMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.55,
      metalness: 0.22,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.7,
    });
    const warmGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.25,
    });
    this.cityWarmGlowMat = warmGlowMat;
    const royalBannerMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.3,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });

    const residentialPathMat = new THREE.MeshStandardMaterial({
      color: 0xc8b48e,
      roughness: 0.82,
      metalness: 0.04,
    });
    const commercialCurbMat = new THREE.MeshStandardMaterial({
      color: 0xd6b888,
      roughness: 0.76,
      metalness: 0.06,
    });
    const gardenFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x2f855a,
      roughness: 0.84,
      metalness: 0.02,
    });
    const gardenBloomMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xbe185d,
      emissiveIntensity: 0.25,
      roughness: 0.55,
    });

    // 1. Avenida Principal, Área Comercial & Bairros Residenciais pavimentados (sem sobreposição em Z-fighting)
    const grandAvenue = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.03, 74),
      flagstoneMat,
    );
    grandAvenue.position.set(0, 0.015, -229.0);
    grandAvenue.receiveShadow = true;
    grandAvenue.userData.ppCategory = 'terrain';
    cityGroup.add(grandAvenue);

    // Rua do Comércio (ligando Padaria, Ferreiro, Taverna e Oficina à Avenida)
    [-19.2, 19.2].forEach((cx) => {
      const commStreet = new THREE.Mesh(
        new THREE.BoxGeometry(27.6, 0.03, 6.0),
        commercialCurbMat,
      );
      commStreet.position.set(cx, 0.015, -209.6);
      commStreet.receiveShadow = true;
      commStreet.userData.ppCategory = 'terrain';
      cityGroup.add(commStreet);
    });

    // Pátio da Praça do Mercado (entorno das barracas, Mercado Central, Alquimista e Herbalista)
    [-12.3, 12.3].forEach((mx) => {
      const marketApron = new THREE.Mesh(
        new THREE.BoxGeometry(13.8, 0.03, 24.9),
        flagstoneMat,
      );
      marketApron.position.set(mx, 0.015, -225.05);
      marketApron.receiveShadow = true;
      marketApron.userData.ppCategory = 'terrain';
      cityGroup.add(marketApron);
    });

    // Calçadas residenciais (Bairro Residencial Oeste & Leste + travessas para as praças)
    [-35.4, 35.4].forEach((rx) => {
      const resLane = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.03, 70.0),
        residentialPathMat,
      );
      resLane.position.set(rx, 0.015, -239.5);
      resLane.receiveShadow = true;
      resLane.userData.ppCategory = 'terrain';
      cityGroup.add(resLane);
    });

    [-19.2, 19.2].forEach((cx) => {
      const midConnector = new THREE.Mesh(
        new THREE.BoxGeometry(27.6, 0.03, 5.0),
        residentialPathMat,
      );
      midConnector.position.set(cx, 0.015, -241.5);
      midConnector.receiveShadow = true;
      midConnector.userData.ppCategory = 'terrain';
      cityGroup.add(midConnector);
    });

    [-24.75, 24.75].forEach((cx) => {
      const northConnector = new THREE.Mesh(
        new THREE.BoxGeometry(16.5, 0.03, 5.0),
        residentialPathMat,
      );
      northConnector.position.set(cx, 0.015, -263.5);
      northConnector.receiveShadow = true;
      northConnector.userData.ppCategory = 'terrain';
      cityGroup.add(northConnector);
    });

    // Caminhos frontais conectando todas as 10 casas residenciais à sua rua
    const resDoorZs = [-208.0, -223.5, -240.0, -256.0, -271.5];
    for (const rz of resDoorZs) {
      [-38.15, 38.15].forEach((wx) => {
        const doorstepWalk = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.03, 2.2),
          flagstoneMat,
        );
        doorstepWalk.position.set(wx, 0.015, rz);
        doorstepWalk.receiveShadow = true;
        doorstepWalk.userData.ppCategory = 'terrain';
        cityGroup.add(doorstepWalk);
      });
    }

    const centralPlaza = new THREE.Mesh(
      new THREE.CylinderGeometry(11.6, 11.8, 0.05, 40),
      flagstoneMat,
    );
    centralPlaza.position.set(0, 0.025, -225.0);
    centralPlaza.receiveShadow = true;
    centralPlaza.userData.ppCategory = 'terrain';
    const centralPlazaRing = new THREE.Mesh(
      new THREE.RingGeometry(11.1, 11.65, 48),
      trimGoldMat,
    );
    centralPlazaRing.rotation.x = -Math.PI / 2;
    centralPlazaRing.position.set(0, 0.055, -225.0);
    centralPlazaRing.userData.ppCategory = 'terrain';
    cityGroup.add(centralPlaza, centralPlazaRing);

    const royalSquare = new THREE.Mesh(
      new THREE.BoxGeometry(33.0, 0.05, 24.0),
      flagstoneMat,
    );
    royalSquare.position.set(0, 0.025, -258.0);
    royalSquare.receiveShadow = true;
    royalSquare.userData.ppCategory = 'terrain';
    const royalBorder = new THREE.Mesh(
      new THREE.RingGeometry(8.6, 9.0, 48),
      trimGoldMat,
    );
    royalBorder.rotation.x = -Math.PI / 2;
    royalBorder.position.set(0, 0.056, -256.0);
    royalBorder.userData.ppCategory = 'terrain';
    const observatoryWalk = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.03, 2.2),
      flagstoneMat,
    );
    observatoryWalk.position.set(0, 0.015, -271.1);
    observatoryWalk.receiveShadow = true;
    observatoryWalk.userData.ppCategory = 'terrain';
    cityGroup.add(royalSquare, royalBorder, observatoryWalk);

    // 2. Portão Sul da Cidade + Muralhas + Torres de Vigia
    [-6.2, 6.2].forEach((tx) => {
      const tower = new THREE.Group();
      tower.position.set(tx, 0, -194.2);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 5.4, 3.4),
        ashlarMat,
      );
      base.position.y = 2.7;
      base.castShadow = true;
      base.receiveShadow = true;

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(3.7, 0.6, 3.7),
        darkStoneMat,
      );
      plinth.position.y = 0.3;

      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(3.85, 0.65, 3.85),
        darkStoneMat,
      );
      parapet.position.y = 5.65;
      parapet.castShadow = true;

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.45, 2.7, 8),
        slateRoofMat,
      );
      roof.position.y = 7.25;
      roof.castShadow = true;

      const finial = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        trimGoldMat,
      );
      finial.position.y = 8.75;

      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.4, 0.08),
        royalBannerMat,
      );
      banner.position.set(0, 3.2, 1.75);

      const torch = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        warmGlowMat,
      );
      torch.position.set(tx < 0 ? 1.72 : -1.72, 3.1, 1.15);

      tower.add(base, plinth, parapet, roof, finial, banner, torch);
      cityGroup.add(tower);
    });

    const gateArch = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 1.15, 1.8),
      ashlarMat,
    );
    gateArch.position.set(0, 4.75, -194.2);
    gateArch.castShadow = true;
    const gateCrest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      trimGoldMat,
    );
    gateCrest.position.set(0, 4.8, -193.2);
    cityGroup.add(gateArch, gateCrest);

    // Muralhas perimetrais (divididas nos portões Sul, Oeste, Norte e Leste)
    for (const [wx, wz, ww, wd] of CITY_WALL_SEGMENTS) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 3.6, wd), ashlarMat);
      wall.position.set(wx, 1.8, wz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(ww + 0.25, 0.35, wd + 0.25),
        darkStoneMat,
      );
      cap.position.set(wx, 3.72, wz);
      cityGroup.add(wall, cap);
    }

    // 4 Torres de canto
    [
      [-50.5, -193.5],
      [50.5, -193.5],
      [-50.5, -285.5],
      [50.5, -285.5],
    ].forEach(([cx, cz]) => {
      const corner = new THREE.Group();
      corner.position.set(cx, 0, cz);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(2.15, 2.35, 6.2, 8),
        ashlarMat,
      );
      body.position.y = 3.1;
      body.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(2.65, 2.8, 8),
        slateRoofMat,
      );
      cap.position.y = 7.5;
      cap.castShadow = true;
      corner.add(body, cap);
      cityGroup.add(corner);
    });

    // 3. Fonte da Praça Central (x=0, z=-225) com água animada, quedas e respingos 3D
    const fountain = new THREE.Group();
    fountain.position.set(0, 0, -225.0);
    const basinOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.35, 0.65, 16),
      ashlarMat,
    );
    basinOuter.position.y = 0.325;
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    const basinRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.16, 10, 28),
      darkStoneMat,
    );
    basinRim.rotation.x = Math.PI / 2;
    basinRim.position.y = 0.66;

    const deepPoolMat = new THREE.MeshStandardMaterial({
      color: 0x0a304d,
      roughness: 0.55,
      metalness: 0.15,
    });
    const deepPoolDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.02, 32),
      deepPoolMat,
    );
    deepPoolDisc.rotation.x = -Math.PI / 2;
    deepPoolDisc.position.y = 0.44;
    deepPoolDisc.receiveShadow = true;

    const fountainWaterSurfaceMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.28,
    });
    fountainWaterSurfaceMat.customProgramCacheKey = () => 'city-fountain-water-v1';
    fountainWaterSurfaceMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = this.fountainWaterUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uWaterTime;
varying vec3 vWaterLocal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
float wDist = length(transformed.xy);
float wAngle = atan(transformed.y, transformed.x);
float rippleWave = sin(wDist * 9.5 - uWaterTime * 4.4) * 0.022;
float crossWave = cos(wAngle * 6.0 + uWaterTime * 2.4 + wDist * 3.0) * 0.011;
transformed.z += (rippleWave + crossWave) * smoothstep(0.25, 0.7, wDist);
vWaterLocal = transformed;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uWaterTime;
varying vec3 vWaterLocal;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
float fR = length(vWaterLocal.xy);
float fA = atan(vWaterLocal.y, vWaterLocal.x);
float caustic = 0.5 + 0.5 * sin(fR * 12.0 - uWaterTime * 4.6 + sin(fA * 4.0 + uWaterTime * 1.9));
float impactFoam = exp(-pow((fR - 1.52) / 0.24, 2.0)) * (0.55 + 0.45 * sin(fA * 8.0 - uWaterTime * 5.2));
float centerFoam = exp(-pow((fR - 0.56) / 0.22, 2.0)) * 0.45;
float edgeShimmer = smoothstep(2.65, 3.02, fR) * 0.35;
vec3 waterHighlight = vec3(0.55, 0.88, 1.0) * (caustic * 0.32 + impactFoam * 0.48 + centerFoam + edgeShimmer);
totalEmissiveRadiance += waterHighlight;`,
        );
    };

    const lowerWaterMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 3.02, 36, 8),
      fountainWaterSurfaceMat,
    );
    lowerWaterMesh.rotation.x = -Math.PI / 2;
    lowerWaterMesh.position.y = 0.59;
    lowerWaterMesh.receiveShadow = true;

    const fountainStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.72, 1.5, 12),
      ashlarMat,
    );
    fountainStem.position.y = 1.25;
    fountainStem.castShadow = true;

    const upperBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.26, 0.55, 0.38, 16),
      darkStoneMat,
    );
    upperBowl.position.y = 1.9;
    upperBowl.castShadow = true;

    const upperBowlRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.085, 8, 24),
      ashlarMat,
    );
    upperBowlRim.rotation.x = Math.PI / 2;
    upperBowlRim.position.y = 2.07;

    const upperWaterMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 1.16, 28, 5),
      fountainWaterSurfaceMat,
    );
    upperWaterMesh.rotation.x = -Math.PI / 2;
    upperWaterMesh.position.y = 2.06;

    const upperSpire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.34, 0.9, 10),
      ashlarMat,
    );
    upperSpire.position.y = 2.42;

    const waterCrystalMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.25,
    });
    const fountainOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 1),
      waterCrystalMat,
    );
    fountainOrb.position.y = 3.16;
    this.fountainOrb = fountainOrb;

    const waterStreamMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.15,
    });

    // Coluna central de água subindo até o cristal
    const plume = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.22, 0.82, 10),
      waterStreamMat,
    );
    plume.position.y = 3.16;
    plume.userData.ppSkipMetadata = true;
    this.fountainPlume = plume;

    // 4 jatos superiores em arco (do topo da fonte para a bacia superior)
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * Math.PI * 2 + Math.PI * 0.25;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cosA * 0.14, 2.94, sinA * 0.14),
        new THREE.Vector3(cosA * 0.56, 3.26, sinA * 0.56),
        new THREE.Vector3(cosA * 0.86, 2.04, sinA * 0.86),
      );
      const jetMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 12, 0.048, 6, false),
        waterStreamMat,
      );
      jetMesh.userData.ppSkipMetadata = true;
      fountain.add(jetMesh);
      this.fountainStreams.push({ mesh: jetMesh, baseScale: 1, phase: j * 1.1 });
    }

    // 8 quedas d'água transbordando da bacia superior para a bacia inferior
    for (let w = 0; w < 8; w++) {
      const a = (w / 8) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(cosA * 1.18, 2.06, sinA * 1.18),
        new THREE.Vector3(cosA * 1.44, 1.98, sinA * 1.44),
        new THREE.Vector3(cosA * 1.54, 1.25, sinA * 1.54),
        new THREE.Vector3(cosA * 1.56, 0.57, sinA * 1.56),
      );
      const fallMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, 0.068, 6, false),
        waterStreamMat,
      );
      fallMesh.userData.ppSkipMetadata = true;
      fountain.add(fallMesh);
      this.fountainStreams.push({ mesh: fallMesh, baseScale: 1, phase: w * 0.78 });
    }

    // Ondas concêntricas na bacia inferior
    for (let r = 0; r < 3; r++) {
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(1.18, 1.28, 32),
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = 0.615;
      ripple.userData.ppSkipMetadata = true;
      fountain.add(ripple);
      this.cityFountainRings.push(ripple);
    }

    // Respingos e gotículas 3D instanciados (zero GC no loop)
    const dropletCount = 28;
    const dropletGeo = new THREE.IcosahedronGeometry(0.055, 0);
    const dropletMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    const dropletsMesh = new THREE.InstancedMesh(
      dropletGeo,
      dropletMat,
      dropletCount,
    );
    dropletsMesh.userData.ppSkipMetadata = true;
    dropletsMesh.frustumCulled = false;
    this.fountainDroplets = [];
    for (let i = 0; i < dropletCount; i++) {
      const isTop = i < 10;
      this.fountainDroplets.push({
        kind: isTop ? 'top' : 'basin',
        angle: ((isTop ? i / 10 : (i - 10) / 18) * Math.PI * 2) + (i % 3) * 0.18,
        speed: isTop ? 1.15 + (i % 3) * 0.16 : 1.35 + (i % 4) * 0.18,
        phase: (i * 0.23) % 1,
        radius: isTop ? 0.85 : 1.56 + ((i % 3) - 1) * 0.18,
      });
    }
    this.fountainDropletsMesh = dropletsMesh;

    fountain.add(
      basinOuter,
      basinRim,
      deepPoolDisc,
      lowerWaterMesh,
      fountainStem,
      upperBowl,
      upperBowlRim,
      upperWaterMesh,
      upperSpire,
      fountainOrb,
      plume,
      dropletsMesh,
    );
    cityGroup.add(fountain);
    cityGroup.add(buildCitySewerEntranceProp());

    // 4. Construções Variadas da Cidade (Ferreiro, Alquimista, Torre de Mago, Biblioteca, Mercado, etc.)
    const cityPalette = {
      flagstoneMat,
      ashlarMat,
      darkStoneMat,
      trimGoldMat,
      timberMat,
      woodPlankMat,
      slateRoofMat,
      ironMat,
      warmGlowMat,
      royalBannerMat,
    };
    for (const spec of CITY_HOUSE_SPECS) {
      cityGroup.add(buildCityBuilding(spec, cityPalette, this.cityAnimTargets));
    }

    // 5. Barracas Temáticas do Mercado da Praça (CITY_STALL_SPECS)
    for (const stallSpec of CITY_STALL_SPECS) {
      cityGroup.add(buildCityStall(stallSpec, cityPalette));
    }

    // 6. Postes de Iluminação Urbana ao longo da Avenida e Praça Real
    const baseGeo = new THREE.CylinderGeometry(0.18, 0.25, 0.34, 8);
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 3.4, 8);
    const armGeo = new THREE.BoxGeometry(0.55, 0.08, 0.08);
    const lanternGeo = new THREE.OctahedronGeometry(0.22, 0);
    for (const [lx, lz] of CITY_LAMP_COORDS) {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      lamp.userData.ppCategory = 'prop';
      const lampBase = new THREE.Mesh(baseGeo, ironMat);
      lampBase.position.y = 0.17;
      lampBase.castShadow = true;
      lampBase.receiveShadow = true;
      const pole = new THREE.Mesh(poleGeo, ironMat);
      pole.position.y = 1.7;
      pole.castShadow = true;
      const inward = lx < 0 ? 1 : -1;
      const arm = new THREE.Mesh(armGeo, ironMat);
      arm.position.set(inward * 0.26, 3.3, 0);
      const lantern = new THREE.Mesh(lanternGeo, warmGlowMat);
      lantern.position.set(inward * 0.48, 3.1, 0);
      lamp.add(lampBase, pole, arm, lantern);
      cityGroup.add(lamp);
    }

    // 7. Jardins, Árvores e Bancos dos Bairros Residenciais + Canteiros Divisores Comerciais
    const gardenTrunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.85, 8);
    const gardenCrownLowGeo = new THREE.SphereGeometry(1.18, 10, 8);
    const gardenCrownTopGeo = new THREE.SphereGeometry(0.86, 9, 8);
    const benchSeatGeo = new THREE.BoxGeometry(0.62, 0.1, 1.75);
    const benchBackGeo = new THREE.BoxGeometry(0.1, 0.42, 1.75);
    const benchLegGeo = new THREE.BoxGeometry(0.5, 0.38, 0.14);

    for (const [gx, gz] of CITY_GARDEN_TREES) {
      const gardenSpot = new THREE.Group();
      gardenSpot.position.set(gx, 0, gz);
      gardenSpot.userData.ppCategory = 'prop';

      const ringBed = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.15, 0.24, 10),
        darkStoneMat,
      );
      ringBed.position.y = 0.12;
      ringBed.receiveShadow = true;

      const treeTrunk = new THREE.Mesh(gardenTrunkGeo, timberMat);
      treeTrunk.position.y = 0.925;
      treeTrunk.castShadow = true;

      const crownA = new THREE.Mesh(gardenCrownLowGeo, gardenFoliageMat);
      crownA.position.y = 2.35;
      crownA.castShadow = true;
      const crownB = new THREE.Mesh(gardenCrownTopGeo, gardenFoliageMat);
      crownB.position.set(0.18, 3.15, -0.1);
      crownB.castShadow = true;

      // Banco de jardim voltado para a rua residencial
      const benchSide = gx < 0 ? 1 : -1;
      const benchX = benchSide * 2.25;
      const seat = new THREE.Mesh(benchSeatGeo, woodPlankMat);
      seat.position.set(benchX, 0.42, 0);
      seat.castShadow = true;
      const back = new THREE.Mesh(benchBackGeo, timberMat);
      back.position.set(benchX - benchSide * 0.26, 0.66, 0);
      const legF = new THREE.Mesh(benchLegGeo, ironMat);
      legF.position.set(benchX, 0.19, 0.66);
      const legB = new THREE.Mesh(benchLegGeo, ironMat);
      legB.position.set(benchX, 0.19, -0.66);

      gardenSpot.add(ringBed, treeTrunk, crownA, crownB, seat, back, legF, legB);
      cityGroup.add(gardenSpot);
    }

    // Canteiros floridos demarcando a divisa entre a Praça Comercial e as Ruas Residenciais
    const planterBoxGeo = new THREE.BoxGeometry(0.75, 0.38, 2.8);
    const planterBushGeo = new THREE.BoxGeometry(0.55, 0.34, 2.55);
    const bloomGeo = new THREE.SphereGeometry(0.1, 6, 6);
    for (const [px, pz] of [
      [-31.2, -219.5],
      [-31.2, -230.5],
      [31.2, -215.8],
      [31.2, -235.2],
    ] as const) {
      const planter = new THREE.Group();
      planter.position.set(px, 0, pz);
      planter.userData.ppCategory = 'prop';
      const curb = new THREE.Mesh(planterBoxGeo, ashlarMat);
      curb.position.y = 0.19;
      curb.castShadow = true;
      curb.receiveShadow = true;
      const hedge = new THREE.Mesh(planterBushGeo, gardenFoliageMat);
      hedge.position.y = 0.52;
      hedge.castShadow = true;
      planter.add(curb, hedge);
      for (const fz of [-0.8, 0, 0.8]) {
        const bloom = new THREE.Mesh(bloomGeo, gardenBloomMat);
        bloom.position.set(0, 0.72, fz);
        planter.add(bloom);
      }
      cityGroup.add(planter);
    }

    // 8. Tapetes iluminados de entrada nas portas de todas as construções + postes dinâmicos
    const doorMatBaseGeo = new THREE.BoxGeometry(1.1, 0.032, 0.9);
    const doorMatGlowGeo = new THREE.BoxGeometry(0.86, 0.036, 0.52);
    for (const b of CITY_BUILDING_ROSTER) {
      const porchX = b.doorX + (b.exitX - b.doorX) * 0.56;
      const porchZ = b.doorZ + (b.exitZ - b.doorZ) * 0.56;
      const doorMarker = new THREE.Group();
      doorMarker.position.set(porchX, 0.018, porchZ);
      doorMarker.rotation.y = b.exitYaw;
      doorMarker.userData.ppSkipMetadata = true;
      const matTrim = new THREE.Mesh(doorMatBaseGeo, trimGoldMat);
      const matCore = new THREE.Mesh(doorMatGlowGeo, warmGlowMat);
      matCore.position.y = 0.004;
      doorMarker.add(matTrim, matCore);
      cityGroup.add(doorMarker);
    }

    this.cityLampLights = [];
    for (let i = 0; i < 3; i++) {
      const lp = new THREE.PointLight(0xffb74d, 0, 16, 1.45);
      lp.position.set(0, 3.15, -225);
      this.outdoorGroup.add(lp);
      this.cityLampLights.push(lp);
    }

    this.outdoorGroup.add(cityGroup);
    this.cityNpcs = spawnCityNpcs(
      this.outdoorGroup,
      this.shadowTex,
      getNpcHomeBuildingId,
    );
  }

  private buildParte3Props(
    crimsonCrystalMat: THREE.MeshStandardMaterial,
    obsidianStoneMat: THREE.MeshStandardMaterial,
  ): void {
    // 1. Tocos de árvores antigas petrificadas com seiva abissal
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x291c22,
      roughness: 0.92,
      metalness: 0.04,
    });
    const innerWoodMat = new THREE.MeshStandardMaterial({
      color: 0x451a2b,
      emissive: 0x881337,
      emissiveIntensity: 0.55,
      roughness: 0.5,
      metalness: 0.1,
    });
    const stumpShelfMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0f766e,
      emissiveIntensity: 0.7,
      roughness: 0.4,
    });
    const trunkBaseGeo = new THREE.CylinderGeometry(0.55, 0.72, 1.14, 9);
    const trunkStepGeo = new THREE.CylinderGeometry(0.32, 0.45, 0.36, 8);
    const coreSapGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.12, 8);
    const rootGeo = new THREE.BoxGeometry(0.26, 0.24, 0.62);
    const shelfGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.08, 7);

    ZONE3_STUMP_SPECS.forEach(([sx, sz, s, rot]) => {
      const stump = new THREE.Group();
      stump.position.set(sx, 0, sz);
      stump.rotation.y = rot;
      stump.scale.setScalar(s);

      const trunk = new THREE.Mesh(trunkBaseGeo, barkMat);
      trunk.position.y = 0.57;
      trunk.castShadow = true;
      trunk.receiveShadow = true;

      const step = new THREE.Mesh(trunkStepGeo, barkMat);
      step.position.set(-0.08, 1.24, 0.04);
      step.rotation.z = 0.12;
      step.castShadow = true;

      const sap = new THREE.Mesh(coreSapGeo, innerWoodMat);
      sap.position.set(0, 1.15, 0);

      for (let r = 0; r < 4; r++) {
        const ang = (r / 4) * Math.PI * 2 + 0.3;
        const root = new THREE.Mesh(rootGeo, barkMat);
        root.position.set(Math.cos(ang) * 0.68, 0.16, Math.sin(ang) * 0.68);
        root.rotation.y = -ang + Math.PI / 2;
        root.rotation.x = 0.34;
        root.castShadow = true;
        stump.add(root);
      }

      const shelf = new THREE.Mesh(shelfGeo, stumpShelfMat);
      shelf.position.set(0.56, 0.58, 0);
      shelf.rotation.z = -0.15;

      stump.add(trunk, step, sap, shelf);
      this.outdoorGroup.add(stump);
    });

    // 2. Fungos luminescentes (aglomerados em ciano-turquesa e magenta-carmesim)
    const stalkMat = new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      roughness: 0.65,
      metalness: 0.05,
    });
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.9,
    });
    const capCyanMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 1.45,
      roughness: 0.28,
      metalness: 0.1,
    });
    const capMagentaMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa21caf,
      emissiveIntensity: 1.45,
      roughness: 0.28,
      metalness: 0.1,
    });
    const gillMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });

    const mushroomCoords: Array<[number, number, number, boolean]> = [
      [-11, -102, 1.0, true],
      [-26, -104, 1.2, false],
      [26, -103, 1.15, true],
      [-15, -118, 1.05, false],
      [18, -120, 1.15, true],
      [-32, -130, 1.35, true],
      [31, -131, 1.25, false],
      [-21, -142, 1.1, false],
      [22, -143, 1.2, true],
      [-35, -149, 1.3, false],
      [36, -156, 1.2, true],
      [-14, -156, 1.0, true],
      [14, -158, 1.05, false],
      [-28, -169, 1.25, true],
      [27, -168, 1.3, false],
      [-10, -174, 1.15, false],
      [10, -175, 1.15, true],
      [-41, -115, 1.25, false],
      [41, -122, 1.2, true],
      [-42, -160, 1.3, true],
      [42, -166, 1.25, false],
      [-6, -114, 0.95, true],
    ];

    const padGeo = new THREE.CylinderGeometry(0.65, 0.78, 0.08, 9);
    const stalkGeo = new THREE.CylinderGeometry(0.075, 0.11, 0.72, 7);
    const capGeo = new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const gillGeo = new THREE.CylinderGeometry(0.32, 0.14, 0.05, 10);

    mushroomCoords.forEach(([mx, mz, scale, isCyan], idx) => {
      const cluster = new THREE.Group();
      cluster.position.set(mx, 0, mz);
      cluster.rotation.y = idx * 1.1;
      cluster.scale.setScalar(scale);

      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.y = 0.04;
      cluster.add(pad);

      const capMat = isCyan ? capCyanMat : capMagentaMat;
      const subSpecs: Array<[number, number, number, number, number]> = [
        [0, 0, 1.0, 0.08, -0.06],
        [-0.3, 0.2, 0.68, -0.22, 0.18],
        [0.28, -0.16, 0.56, 0.25, 0.16],
        [0.12, 0.32, 0.44, 0.15, -0.24],
      ];

      for (const [ox, oz, subScale, tiltX, tiltZ] of subSpecs) {
        const stemPivot = new THREE.Group();
        stemPivot.position.set(ox, 0, oz);
        stemPivot.rotation.set(tiltX, 0, tiltZ);
        stemPivot.scale.setScalar(subScale);

        const stalk = new THREE.Mesh(stalkGeo, stalkMat);
        stalk.position.y = 0.36;
        stalk.castShadow = true;

        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 0.68;

        const gill = new THREE.Mesh(gillGeo, gillMat);
        gill.position.y = 0.66;

        stemPivot.add(stalk, cap, gill);
        cluster.add(stemPivot);
      }

      this.outdoorGroup.add(cluster);
    });

    // 3. Pedras rúnicas antigas entalhadas (monólitos com glifos e fragmento orbital)
    const runeVioletMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const runeSkyMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    const plinthGeo = new THREE.CylinderGeometry(0.85, 1.02, 0.34, 6);
    const slabGeo = new THREE.CylinderGeometry(0.32, 0.62, 2.25, 5);
    const glyphVertGeo = new THREE.BoxGeometry(0.1, 1.15, 0.88);
    const glyphHorizGeo = new THREE.BoxGeometry(0.68, 0.1, 0.82);
    const shardGeo = new THREE.OctahedronGeometry(0.22, 0);

    ZONE3_RUNESTONE_SPECS.forEach(([rx, rz, scale, yaw, variant]) => {
      const stone = new THREE.Group();
      stone.position.set(rx, 0, rz);
      stone.rotation.y = yaw;
      stone.scale.setScalar(scale);

      const plinth = new THREE.Mesh(plinthGeo, obsidianStoneMat);
      plinth.position.y = 0.17;
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const slab = new THREE.Mesh(slabGeo, obsidianStoneMat);
      slab.position.y = 1.4;
      slab.rotation.z = variant === 1 ? 0.05 : variant === 2 ? -0.05 : 0;
      slab.castShadow = true;

      const glyphMat =
        variant === 0
          ? crimsonCrystalMat
          : variant === 1
            ? runeVioletMat
            : runeSkyMat;

      const glyphV = new THREE.Mesh(glyphVertGeo, glyphMat);
      glyphV.position.y = 1.45;
      const glyphH1 = new THREE.Mesh(glyphHorizGeo, glyphMat);
      glyphH1.position.y = 1.75;
      const glyphH2 = new THREE.Mesh(glyphHorizGeo, glyphMat);
      glyphH2.position.y = 1.18;
      glyphH2.scale.x = 0.72;

      const shard = new THREE.Mesh(shardGeo, glyphMat);
      shard.position.y = 2.85;
      this.parte3AnimatedRunes.push(shard);

      stone.add(plinth, slab, glyphV, glyphH1, glyphH2, shard);
      this.outdoorGroup.add(stone);
    });
  }

  private createGrassMaterial(maxHeight: number): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
      vertexColors: true,
    });
    mat.customProgramCacheKey = () => `forest-grass-wind-${maxHeight.toFixed(2)}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = this.grassWindUniform;
      shader.uniforms.uGrassMaxHeight = { value: maxHeight };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uWindTime;
uniform float uGrassMaxHeight;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
float grassTip = clamp(transformed.y / uGrassMaxHeight, 0.0, 1.0);
float windPhase = 0.0;
#ifdef USE_INSTANCING
  windPhase = instanceMatrix[3][0] * 0.42 + instanceMatrix[3][2] * 0.35;
#else
  windPhase = transformed.x * 0.42 + transformed.z * 0.35;
#endif
float windBend = grassTip * grassTip;
transformed.x += (sin(uWindTime * 2.0 + windPhase) * 0.075 + sin(uWindTime * 3.7 + windPhase * 1.9) * 0.025) * windBend;
transformed.z += cos(uWindTime * 1.65 + windPhase * 1.25) * 0.055 * windBend;`,
        );
    };
    return mat;
  }

  private buildForestGrass(treeCoords: Array<[number, number]>): void {
    // PRNG determinístico para distribuição consistente e orgânica
    let seed = 0x71e3a42b;
    const rand = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 0xffffffff;
    };

    const grassDensity = (x: number, z: number): number => {
      const n1 = Math.sin(x * 0.24 + 0.7) * Math.cos(z * 0.22 - 0.4);
      const n2 = Math.sin((x + z) * 0.41) * 0.45;
      const n3 = Math.cos((x - z) * 0.63) * 0.25;
      return 0.52 + 0.28 * n1 + 0.14 * n2 + 0.08 * n3;
    };

    const isBlocked = (x: number, z: number): boolean => {
      // Base de pedra do Altar de melhorias/venda
      const distAltar = Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z);
      if (distAltar < 4.35) return true;
      // Caminho da ponte e pilares da barreira da Parte 2
      if (Math.abs(x) < 4.45 && z < -17.4) return true;
      // Troncos das árvores da floresta
      for (let t = 0; t < treeCoords.length; t++) {
        const dx = x - treeCoords[t][0];
        const dz = z - treeCoords[t][1];
        if (dx * dx + dz * dz < 0.64) return true;
      }
      return false;
    };

    interface GrassSample {
      x: number;
      y: number;
      z: number;
      yaw: number;
      sx: number;
      sy: number;
      h: number;
      s: number;
      l: number;
    }

    const turfSamples: GrassSample[] = [];
    const tallSamples: GrassSample[] = [];

    // 1. Grama da Clareira (Parte 1: x in [-22.4, 22.4], z in [-21.4, 21.4], y = 0)
    const maxTurfClareira = 2850;
    let attempts = 0;
    while (turfSamples.length < maxTurfClareira && attempts < 14000) {
      attempts += 1;
      const x = (rand() * 2 - 1) * 22.4;
      const z = (rand() * 2 - 1) * 21.4;
      if (isBlocked(x, z)) continue;

      const density = grassDensity(x, z);
      const distAltar = Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z);
      const nearEdge =
        Math.abs(x) > 17.5 || z > 16.0 || z < -16.5 || (distAltar >= 4.35 && distAltar < 5.6);
      const prob = nearEdge ? 0.92 : density;
      if (rand() > prob) continue;

      const scaleXZ = 0.85 + rand() * 0.55;
      const scaleY = nearEdge ? 0.95 + rand() * 0.45 : 0.72 + rand() * 0.48;
      turfSamples.push({
        x,
        y: 0,
        z,
        yaw: rand() * Math.PI * 2,
        sx: scaleXZ,
        sy: scaleY,
        h: 0.25 + rand() * 0.085,
        s: 0.46 + rand() * 0.2,
        l: nearEdge ? 0.36 + rand() * 0.12 : 0.42 + rand() * 0.14,
      });
    }

    // 2. Grama baixa no entorno externo das árvores da floresta (y = -0.35)
    const maxTurfOuter = 680;
    attempts = 0;
    while (turfSamples.length < maxTurfClareira + maxTurfOuter && attempts < 5000) {
      attempts += 1;
      const x = (rand() * 2 - 1) * 32.0;
      const z = -21.2 + rand() * 51.0; // [-21.2, 29.8] — apenas ao redor da floresta
      if (Math.abs(x) <= 23.2 && z <= 22.2) continue; // já coberto pela clareira
      if (isBlocked(x, z)) continue;
      if (rand() > 0.72) continue;

      turfSamples.push({
        x,
        y: -0.35,
        z,
        yaw: rand() * Math.PI * 2,
        sx: 0.95 + rand() * 0.5,
        sy: 0.9 + rand() * 0.5,
        h: 0.27 + rand() * 0.08,
        s: 0.44 + rand() * 0.18,
        l: 0.32 + rand() * 0.12,
      });
    }

    // 3. Tufos de grama alta nas bordas da floresta, perto das árvores e bolsões naturais
    const maxTall = 920;
    attempts = 0;
    while (tallSamples.length < maxTall && attempts < 9000) {
      attempts += 1;
      const inOuter = rand() < 0.24;
      const x = inOuter ? (rand() * 2 - 1) * 30.5 : (rand() * 2 - 1) * 22.3;
      const z = inOuter ? -21.0 + rand() * 48.0 : (rand() * 2 - 1) * 21.3;
      if (inOuter && Math.abs(x) <= 23.2 && z <= 22.2) continue;
      if (isBlocked(x, z)) continue;

      const distAltar = Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z);
      const isPerimeter =
        inOuter ||
        Math.abs(x) > 16.5 ||
        z > 15.0 ||
        z < -16.5 ||
        (distAltar >= 4.4 && distAltar < 6.0);
      const density = grassDensity(x, z);
      if (!isPerimeter && density < 0.68) continue;
      if (rand() > (isPerimeter ? 0.78 : 0.42)) continue;

      tallSamples.push({
        x,
        y: inOuter ? -0.35 : 0,
        z,
        yaw: rand() * Math.PI * 2,
        sx: 0.85 + rand() * 0.45,
        sy: 0.82 + rand() * 0.48,
        h: 0.26 + rand() * 0.09,
        s: 0.44 + rand() * 0.22,
        l: inOuter ? 0.34 + rand() * 0.12 : 0.39 + rand() * 0.14,
      });
    }

    const dummy = new THREE.Object3D();

    if (turfSamples.length > 0) {
      const turfGeo = createGrassTuftGeometry(5, 0.31, 0.075, 0.16);
      const turfMat = this.createGrassMaterial(0.38);
      const turfMesh = new THREE.InstancedMesh(
        turfGeo,
        turfMat,
        turfSamples.length,
      );
      turfMesh.castShadow = false;
      turfMesh.receiveShadow = !this.isSoftwareGl;

      for (let i = 0; i < turfSamples.length; i++) {
        const s = turfSamples[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.set(s.sx, s.sy, s.sx);
        dummy.updateMatrix();
        turfMesh.setMatrixAt(i, dummy.matrix);
        _tmpColor.setHSL(s.h, s.s, s.l);
        turfMesh.setColorAt(i, _tmpColor);
      }
      turfMesh.instanceMatrix.needsUpdate = true;
      if (turfMesh.instanceColor) turfMesh.instanceColor.needsUpdate = true;
      turfMesh.computeBoundingSphere();
      turfMesh.userData.ppSkipMetadata = true;
      this.outdoorGroup.add(turfMesh);
    }

    if (tallSamples.length > 0) {
      const tallGeo = createGrassTuftGeometry(7, 0.56, 0.092, 0.24);
      const tallMat = this.createGrassMaterial(0.66);
      const tallMesh = new THREE.InstancedMesh(
        tallGeo,
        tallMat,
        tallSamples.length,
      );
      tallMesh.castShadow = false;
      tallMesh.receiveShadow = !this.isSoftwareGl;

      for (let i = 0; i < tallSamples.length; i++) {
        const s = tallSamples[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.set(s.sx, s.sy, s.sx);
        dummy.updateMatrix();
        tallMesh.setMatrixAt(i, dummy.matrix);
        _tmpColor.setHSL(s.h, s.s, s.l);
        tallMesh.setColorAt(i, _tmpColor);
      }
      tallMesh.instanceMatrix.needsUpdate = true;
      if (tallMesh.instanceColor) tallMesh.instanceColor.needsUpdate = true;
      tallMesh.computeBoundingSphere();
      tallMesh.userData.ppSkipMetadata = true;
      this.outdoorGroup.add(tallMesh);
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!e.repeat && e.code === 'F8') {
      e.preventDefault();
      this.togglePvaDebug();
      return;
    }
    if (!this.playing) {
      this.keys[e.code] = true;
      return;
    }
    if (this.paused) {
      if (e.code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        this.tryContextInteract();
      }
      return;
    }
    this.keys[e.code] = true;
    if (e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      this.tryContextInteract();
    }
    if (e.code === 'KeyR') {
      this.useReturnSkill();
    }
    if (!e.repeat && (e.code === 'ShiftLeft' || e.code === 'ShiftRight')) {
      e.preventDefault();
      this.useDash();
    }
    if (!e.repeat) {
      if (e.code === 'Digit1' || e.code === 'Numpad1') {
        this.useBielSkillSlot(0);
      } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        this.useBielSkillSlot(1);
      } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
        this.useBielSkillSlot(2);
      } else if (e.code === 'Digit4' || e.code === 'Numpad4') {
        this.useBielSkillSlot(3);
      }
    }
    if (e.code === 'Space') {
      e.preventDefault();
      soundEngine.unlock();
      this.castOrbFromInput();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (this.rotatedLandscape) {
      _mouse.x = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      _mouse.y = -((rect.right - e.clientX) / rect.width) * 2 + 1;
    } else {
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }
    this.hasPointerAim = true;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.playing || this.paused || e.button !== 0) return;
    soundEngine.unlock();
    this.pointerDown = true;
    this.updatePointerNdc(e);
    this.castOrbFromInput();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.playing || this.paused) return;
    this.updatePointerNdc(e);
  };

  private onPointerUp = (): void => {
    this.pointerDown = false;
  };

  private onWheel = (e: WheelEvent): void => {
    this.cameraZoom = Math.max(
      11.5,
      Math.min(24.0, this.cameraZoom + e.deltaY * 0.01),
    );
  };

  public setRotatedLandscape(rotated: boolean): void {
    this.rotatedLandscape = rotated;
    this.onResize();
  }

  public setProPixelizerSettings(settings: ProPixelizerSettings): void {
    this.proPixelizerSettings = { ...settings };
  }

  public getProPixelizerSettings(): ProPixelizerSettings {
    return { ...this.proPixelizerSettings };
  }

  public onResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    const drawSize = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(drawSize);
    this.proPixelizer?.setSize(drawSize.x, drawSize.y);
  };

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.pointerDown = false;
      this.virtualAttackHeld = false;
      this.virtualMove.x = 0;
      this.virtualMove.z = 0;
      this.keys = {};
      if (this.mode === 'crossplay' && this.crossplayClient) {
        this.crossplayClient.sendMove(0, 0);
      }
    }
  }

  public setActiveDialogueNpc(npcId: NpcId | null): void {
    if (this.activeDialogueNpcId !== npcId) {
      this.activeDialogueNpcId = npcId;
      this.dialogueTalkElapsed = 0;
    }
  }

  public setActiveCityNpc(cityNpcId: string | null): void {
    if (this.activeCityNpcId !== cityNpcId) {
      this.activeCityNpcId = cityNpcId;
      this.cityDialogueTalkElapsed = 0;
    }
  }

  private getCityNpcDoorPortal(npcId: string): CityNpcHomePortal | undefined {
    const b = getBuildingById(getNpcHomeBuildingId(npcId));
    if (!b) return undefined;
    return {
      buildingId: b.id,
      doorX: b.doorX,
      doorZ: b.doorZ,
      exitX: b.exitX,
      exitZ: b.exitZ,
    };
  }

  private getDayNightHudInfo(): DayNightHudInfo {
    const s = this.currentDayNightState;
    return {
      timeOfDay: s.timeOfDay,
      clockText: s.clockText,
      phaseLabel: s.phaseLabel,
      isNight: s.isNight,
      stormActive: this.stormOverride,
    };
  }

  private getNearbyDoorHudInfo(x: number, z: number): NearbyDoorHudInfo | null {
    if (this.activeInterior || this.activeSewer) return null;
    const meta = findNearestBuildingDoor(x, z, 2.55);
    if (!meta) return null;
    return {
      buildingId: meta.id,
      name: meta.name,
      kind: meta.kind,
      residents: meta.residents.map((resId) => {
        const actor = this.cityNpcs.find((a) => a.spec.id === resId);
        const questDef = (NPC_DEFINITIONS as Record<string, { name: string } | undefined>)[resId];
        const name = questDef ? questDef.name : getCityNpcProfile(resId).name;
        return {
          id: resId,
          name,
          atHome: Boolean(actor?.atHomeInside),
        };
      }),
    };
  }

  private getActiveInteriorHudInfo(): ActiveInteriorHudInfo | null {
    if (!this.activeInterior) return null;
    const distExit = Math.hypot(
      this.interiorPlayer.x - this.activeInterior.exitDoorX,
      this.interiorPlayer.z - this.activeInterior.exitDoorZ,
    );
    return {
      buildingId: this.activeInterior.meta.id,
      name: this.activeInterior.meta.name,
      kind: this.activeInterior.meta.kind,
      nearExitDoor: distExit <= 2.35,
      residentsCount: this.activeInterior.npcs.length,
    };
  }

  private getActiveSewerHudInfo(): ActiveSewerHudInfo | null {
    if (!this.activeSewer) return null;
    const coords = this.getLocalCoords();
    const distExit = Math.hypot(
      coords.x - this.activeSewer.exitLadderX,
      coords.z - this.activeSewer.exitLadderZ,
    );
    return {
      name: this.activeSewer.name,
      nearExit: distExit <= 2.55,
    };
  }

  private applyDayNightVisuals(): void {
    const state = evaluateDayNightCycle(this.dayNightTime, this.stormOverride);
    this.currentDayNightState = state;
    this.pvaEnvPreset = state.pvaDayPhase;
    this.pvaEngine.setEnvironment({
      dayPhase: state.pvaDayPhase,
      ambientLight: state.ambientLight,
      fogDensity: state.fogDensity,
      rainIntensity: state.rainIntensity,
    });

    if (this.activeSewer) {
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(0x091312);
      } else {
        this.scene.background = new THREE.Color(0x091312);
      }
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x091312);
        this.scene.fog.density = 0.014;
      }
      this.keyLight.color.setHex(0x99d5cc);
      this.keyLight.intensity = 0.72;
      this.hemiLight.color.setHex(0x4b7f78);
      this.hemiLight.groundColor.setHex(0x0d1715);
      this.hemiLight.intensity = 0.56;
      this.rimLight.color.setHex(0x2dd4bf);
      this.rimLight.intensity = 0.34;
      this.renderer.toneMappingExposure = 1.04;
      return;
    }

    if (this.activeInterior) {
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(0x111827);
      } else {
        this.scene.background = new THREE.Color(0x111827);
      }
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x111827);
        this.scene.fog.density = 0.003;
      }
      this.keyLight.color.setHex(0xfff1dc);
      this.keyLight.intensity = 1.05;
      this.hemiLight.color.setHex(0xfde68a);
      this.hemiLight.groundColor.setHex(0x271c15);
      this.hemiLight.intensity = 0.65;
      this.rimLight.color.setHex(0xfdba74);
      this.rimLight.intensity = 0.35;
      this.renderer.toneMappingExposure = 1.06;
      return;
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(state.skyColor);
    } else {
      this.scene.background = state.skyColor.clone();
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(state.fogColor);
      this.scene.fog.density = state.fogDensity;
    }
    this.keyLight.color.copy(state.keyColor);
    this.keyLight.intensity = state.keyIntensity;
    this.hemiLight.color.copy(state.hemiSkyColor);
    this.hemiLight.groundColor.copy(state.hemiGroundColor);
    this.hemiLight.intensity = state.hemiIntensity;
    this.rimLight.color.copy(state.rimColor);
    this.rimLight.intensity = state.rimIntensity;
    this.renderer.toneMappingExposure = state.exposure;

    if (this.cityWarmGlowMat) {
      this.cityWarmGlowMat.emissiveIntensity = state.windowGlow;
    }

    const px = this.playerRig.group.position.x;
    const pz = this.playerRig.group.position.z;
    if (pz <= -165 && this.cityLampLights.length > 0) {
      const sortedLamps = CITY_LAMP_COORDS.map(([lx, lz]) => ({
        lx,
        lz,
        d2: (lx - px) * (lx - px) + (lz - pz) * (lz - pz),
      }))
        .sort((a, b) => a.d2 - b.d2)
        .slice(0, this.cityLampLights.length);

      for (let i = 0; i < this.cityLampLights.length; i++) {
        const lp = this.cityLampLights[i];
        const target = sortedLamps[i];
        if (target && state.lampGlow > 0.2) {
          const inward = target.lx < 0 ? 1 : -1;
          lp.position.set(target.lx + inward * 0.48, 3.1, target.lz);
          lp.intensity = state.lampGlow * 1.15;
        } else {
          lp.intensity = 0;
        }
      }
    } else {
      for (const lp of this.cityLampLights) {
        lp.intensity = 0;
      }
    }
  }

  public enterBuildingDoor(buildingId?: string): boolean {
    if (!this.playing || this.paused || this.localDeathCamTimer > 0) return false;
    if (this.activeInterior || this.activeSewer) return false;
    soundEngine.unlock();

    const coords = this.getLocalCoords();
    const meta: CityBuildingMeta | null = buildingId
      ? getBuildingById(buildingId) ?? null
      : findNearestBuildingDoor(coords.x, coords.z, 2.55);
    if (!meta) return false;

    const { presentIds, accompaniedIds } = selectResidentsEnteringBuilding(
      meta,
      coords.x,
      coords.z,
      this.cityNpcs.map((actor) => ({
        id: actor.spec.id,
        x: actor.x,
        z: actor.z,
        atHomeInside: actor.atHomeInside,
      })),
    );
    const accompaniedNames: string[] = [];
    for (const actor of this.cityNpcs) {
      if (accompaniedIds.has(actor.spec.id)) {
        actor.accompaniedInside = true;
        actor.moving = false;
        actor.rig.group.visible = false;
        accompaniedNames.push(getCityNpcProfile(actor.spec.id).name);
      }
    }

    this.outsideReturnState = {
      x: meta.exitX,
      z: meta.exitZ,
      yaw: meta.exitYaw,
    };
    if (this.mode !== 'crossplay') {
      this.world.biel.x = meta.exitX;
      this.world.biel.z = meta.exitZ;
      this.world.biel.yaw = meta.exitYaw;
    }

    const interior = buildInteriorScene(
      meta,
      this.shadowTex,
      presentIds,
      accompaniedIds,
    );
    this.interiorGroup.clear();
    this.interiorGroup.add(interior.group);
    this.interiorGroup.visible = true;
    this.outdoorGroup.visible = false;
    this.combatGroup.visible = false;
    this.activeInterior = interior;

    this.interiorPlayer = {
      x: interior.spawnX,
      z: interior.spawnZ,
      yaw: interior.spawnYaw,
    };
    this.playerRig.group.position.set(interior.spawnX, 0, interior.spawnZ);
    this.playerRig.group.rotation.y = interior.spawnYaw;
    this.localPlayerMotion = createPlayerMotionState(
      interior.spawnX,
      interior.spawnZ,
      interior.spawnYaw,
    );
    this.altarArrow.visible = false;
    this.camera.position.set(
      interior.spawnX,
      this.cameraZoom * 0.88,
      interior.spawnZ + this.cameraZoom * 0.78,
    );
    this.camera.lookAt(interior.spawnX, 0.9, interior.spawnZ - 0.6);

    this.applyDayNightVisuals();
    soundEngine.playPickup();
    const enterMsg =
      accompaniedNames.length === 1
        ? `Entrou em ${meta.name} (${accompaniedNames[0]} entrou junto).`
        : accompaniedNames.length > 1
          ? `Entrou em ${meta.name} (${accompaniedNames.join(' e ')} entraram juntos).`
          : `Entrou em ${meta.name}.`;
    this.callbacks.onNotification(enterMsg, 'info');
    if (this.mode === 'crossplay' && this.remoteState) {
      const hud = this.buildRemoteHudSnapshot(this.remoteState);
      if (hud) this.emitHud(hud);
    } else {
      this.emitHud(this.world.getHudSnapshot());
    }
    return true;
  }

  public exitBuildingInterior(silent = false): void {
    if (!this.activeInterior) return;
    const exitedMeta = this.activeInterior.meta;
    const ret = this.outsideReturnState ?? {
      x: exitedMeta.exitX,
      z: exitedMeta.exitZ,
      yaw: exitedMeta.exitYaw,
    };
    disposeInteriorScene(this.activeInterior);
    this.interiorGroup.clear();
    this.interiorGroup.visible = false;
    this.outdoorGroup.visible = true;
    this.combatGroup.visible = true;
    this.activeInterior = null;
    this.outsideReturnState = null;

    const tangentX = Math.cos(exitedMeta.exitYaw);
    const tangentZ = -Math.sin(exitedMeta.exitYaw);
    let companionIdx = 0;
    for (const actor of this.cityNpcs) {
      if (!actor.accompaniedInside) continue;
      actor.accompaniedInside = false;
      if (!this.currentDayNightState.isNight || actor.isNightWatch) {
        const lateral =
          companionIdx === 0 ? 0.65 : companionIdx % 2 === 1 ? -0.65 : 1.15;
        companionIdx += 1;
        actor.atHomeInside = false;
        actor.nightCommuteTimer = 0;
        actor.moving = false;
        actor.x = exitedMeta.exitX + tangentX * lateral;
        actor.z = exitedMeta.exitZ + tangentZ * lateral;
        actor.yaw = exitedMeta.exitYaw;
        actor.rig.group.position.set(actor.x, 0, actor.z);
        actor.rig.group.rotation.y = actor.yaw;
        actor.rig.group.visible = true;
      } else {
        actor.atHomeInside = true;
        actor.moving = false;
        actor.nightCommuteTimer = 0;
        actor.rig.group.visible = false;
      }
    }

    if (this.mode !== 'crossplay') {
      this.world.biel.x = ret.x;
      this.world.biel.z = ret.z;
      this.world.biel.yaw = ret.yaw;
    }
    this.playerRig.group.position.set(ret.x, 0, ret.z);
    this.playerRig.group.rotation.y = ret.yaw;
    this.localPlayerMotion = createPlayerMotionState(ret.x, ret.z, ret.yaw);

    if (!silent) {
      this.camera.position.set(
        ret.x,
        this.cameraZoom * 0.88,
        ret.z + this.cameraZoom * 0.78,
      );
      this.camera.lookAt(ret.x, 0.9, ret.z - 0.6);
      soundEngine.playPickup();
      this.callbacks.onNotification('Saiu para a Cidade Humana.', 'info');
    }
    this.applyDayNightVisuals();
    if (!silent && this.playing) {
      if (this.mode === 'crossplay' && this.remoteState) {
        const hud = this.buildRemoteHudSnapshot(this.remoteState);
        if (hud) this.emitHud(hud);
      } else {
        this.emitHud(this.world.getHudSnapshot());
      }
    }
  }

  public enterSewer(): boolean {
    if (!this.playing || this.paused || this.localDeathCamTimer > 0) return false;
    if (this.activeInterior || this.activeSewer) return false;
    const coords = this.getLocalCoords();
    if (!isNearCitySewerEntrance(coords.x, coords.z, 3.1)) return false;
    soundEngine.unlock();

    this.outsideReturnState = {
      x: CITY_SEWER_ENTRANCE.exitX,
      z: CITY_SEWER_ENTRANCE.exitZ,
      yaw: CITY_SEWER_ENTRANCE.exitYaw,
    };

    const sewer = buildSewerScene(this.shadowTex);
    this.interiorGroup.clear();
    this.interiorGroup.add(sewer.group);
    this.interiorGroup.visible = true;
    this.outdoorGroup.visible = false;
    this.combatGroup.visible = true;
    this.activeSewer = sewer;

    if (this.mode === 'crossplay' && this.crossplayClient) {
      this.crossplayClient.sendEnterSewer();
    } else {
      this.world.enterSewer();
    }

    this.playerRig.group.position.set(sewer.spawnX, 0, sewer.spawnZ);
    this.playerRig.group.rotation.y = sewer.spawnYaw;
    this.localPlayerMotion = createPlayerMotionState(
      sewer.spawnX,
      sewer.spawnZ,
      sewer.spawnYaw,
    );
    this.altarArrow.visible = false;
    this.camera.position.set(
      sewer.spawnX,
      this.cameraZoom * 0.88,
      sewer.spawnZ + this.cameraZoom * 0.78,
    );
    this.camera.lookAt(sewer.spawnX, 0.9, sewer.spawnZ - 0.6);

    this.applyDayNightVisuals();
    soundEngine.playPickup();
    this.callbacks.onNotification('Desceu para o Esgoto da Cidade.', 'info');
    if (this.mode === 'crossplay' && this.remoteState) {
      const hud = this.buildRemoteHudSnapshot(this.remoteState);
      if (hud) this.emitHud(hud);
    } else {
      this.emitHud(this.world.getHudSnapshot());
    }
    return true;
  }

  public exitSewer(silent = false, skipServer = false): void {
    if (!this.activeSewer) return;
    let ret = this.outsideReturnState ?? {
      x: CITY_SEWER_ENTRANCE.exitX,
      z: CITY_SEWER_ENTRANCE.exitZ,
      yaw: CITY_SEWER_ENTRANCE.exitYaw,
    };
    disposeSewerScene(this.activeSewer);
    this.interiorGroup.clear();
    this.interiorGroup.visible = false;
    this.outdoorGroup.visible = true;
    this.combatGroup.visible = true;
    this.activeSewer = null;
    this.outsideReturnState = null;

    if (this.mode === 'crossplay' && this.crossplayClient) {
      if (!skipServer) {
        this.crossplayClient.sendExitSewer();
      } else {
        const coords = this.getLocalCoords();
        ret = { x: coords.x, z: coords.z, yaw: coords.yaw };
      }
    } else if (!skipServer) {
      ret = this.world.exitSewer();
    } else {
      ret = {
        x: this.world.biel.x,
        z: this.world.biel.z,
        yaw: this.world.biel.yaw,
      };
    }

    this.playerRig.group.position.set(ret.x, 0, ret.z);
    this.playerRig.group.rotation.y = ret.yaw;
    this.localPlayerMotion = createPlayerMotionState(ret.x, ret.z, ret.yaw);

    if (!silent) {
      this.camera.position.set(
        ret.x,
        this.cameraZoom * 0.88,
        ret.z + this.cameraZoom * 0.78,
      );
      this.camera.lookAt(ret.x, 0.9, ret.z - 0.6);
      soundEngine.playPickup();
      this.callbacks.onNotification('Subiu para a Cidade Humana.', 'info');
    }
    this.applyDayNightVisuals();
    if (!silent && this.playing) {
      if (this.mode === 'crossplay' && this.remoteState) {
        const hud = this.buildRemoteHudSnapshot(this.remoteState);
        if (hud) this.emitHud(hud);
      } else {
        this.emitHud(this.world.getHudSnapshot());
      }
    }
  }

  private getNearbyCityNpcInfo(
    x: number,
    z: number,
    hasQuestNpcNearby: boolean,
  ): NearbyCityNpcHudInfo | null {
    if (this.activeSewer) return null;
    if (this.activeInterior) {
      if (this.activeInterior.npcs.length === 0) return null;
      let bestActor: CityNpcActor | null = null;
      let bestDist = CITY_NPC_INTERACT_RADIUS;
      for (let i = 0; i < this.activeInterior.npcs.length; i++) {
        const actor = this.activeInterior.npcs[i];
        if (!actor.rig.group.visible) continue;
        const d = Math.hypot(x - actor.x, z - actor.z);
        if (d <= bestDist) {
          bestDist = d;
          bestActor = actor;
        }
      }
      if (!bestActor) return null;
      const profile = getCityNpcProfile(bestActor.spec.id);
      return {
        id: profile.id,
        name: profile.name,
        role: profile.role,
        accentColor: profile.accentColor,
        hasService: Boolean(profile.service),
        serviceLabel: profile.service?.buttonLabel,
      };
    }

    if (hasQuestNpcNearby || z > -185.0 || this.cityNpcs.length === 0) {
      return null;
    }
    let bestActor: CityNpcActor | null = null;
    let bestDist = CITY_NPC_INTERACT_RADIUS;
    for (let i = 0; i < this.cityNpcs.length; i++) {
      const actor = this.cityNpcs[i];
      if (actor.atHomeInside || actor.accompaniedInside) continue;
      const d = Math.hypot(x - actor.x, z - actor.z);
      if (d <= bestDist) {
        bestDist = d;
        bestActor = actor;
      }
    }
    if (!bestActor) return null;
    const profile = getCityNpcProfile(bestActor.spec.id);
    return {
      id: profile.id,
      name: profile.name,
      role: profile.role,
      accentColor: profile.accentColor,
      hasService: Boolean(profile.service),
      serviceLabel: profile.service?.buttonLabel,
    };
  }

  private emitHud(hud: HudSnapshot): void {
    const coords = this.getLocalCoords();
    const nearCityNpc = this.getNearbyCityNpcInfo(
      this.activeInterior ? this.interiorPlayer.x : coords.x,
      this.activeInterior ? this.interiorPlayer.z : coords.z,
      Boolean(hud.nearNpc),
    );
    const nearDoor = this.getNearbyDoorHudInfo(coords.x, coords.z);
    const activeInterior = this.getActiveInteriorHudInfo();
    const nearSewerEntrance =
      !this.activeInterior &&
      !this.activeSewer &&
      isNearCitySewerEntrance(coords.x, coords.z);
    const activeSewer = this.getActiveSewerHudInfo();
    const dayNight = this.getDayNightHudInfo();
    const pvaDebug = buildPvaDebugHudSummary(
      this.pvaDebugEnabled,
      this.pvaEngine,
      this.pvaInspectedAgentId,
      this.pvaEngine.getEnvironment(),
    );
    this.callbacks.onHudUpdate({
      ...hud,
      nearCityNpc,
      nearDoor,
      activeInterior,
      nearSewerEntrance,
      activeSewer,
      dayNight,
      pvaDebug,
      devBielAnim: this.mode === 'devtest' ? this.devBielAnim : null,
      devFrancisAnim: this.mode === 'devtest' ? this.devFrancisAnim : null,
      devTigerTailPhysics:
        this.mode === 'devtest' ? { ...this.tigerTailPhysicsConfig } : undefined,
      devSlimeSoftBodyConfig:
        this.mode === 'devtest'
          ? sanitizeSlimeSoftBodyConfig(this.slimeSoftBodyConfig)
          : undefined,
    });
  }

  public setVirtualMove(x: number, z: number): void {
    if (this.paused) {
      this.virtualMove.x = 0;
      this.virtualMove.z = 0;
      return;
    }
    this.virtualMove.x = x;
    this.virtualMove.z = z;
  }

  public setVirtualAttackHeld(held: boolean): void {
    if (this.paused) {
      this.virtualAttackHeld = false;
      return;
    }
    this.virtualAttackHeld = held;
    if (held) {
      soundEngine.unlock();
      this.castOrbAutoAim();
    }
  }

  private getLocalCoords(): { x: number; z: number; yaw: number } {
    if (this.mode === 'crossplay' && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (me) return { x: me.x, z: me.z, yaw: me.yaw };
    }
    return {
      x: this.world.biel.x,
      z: this.world.biel.z,
      yaw: this.world.biel.yaw,
    };
  }

  private getActiveCombatCoords(): { x: number; z: number; yaw: number } {
    if (this.mode === 'crossplay' && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (me?.character === 'francis' && me.francisColossus?.active) {
        return {
          x: me.francisColossus.x,
          z: me.francisColossus.z,
          yaw: me.francisColossus.yaw,
        };
      }
      if (me) return { x: me.x, z: me.z, yaw: me.yaw };
    }
    if (
      this.world.biel.character === 'francis' &&
      this.world.biel.francisColossus?.active
    ) {
      return {
        x: this.world.biel.francisColossus.x,
        z: this.world.biel.francisColossus.z,
        yaw: this.world.biel.francisColossus.yaw,
      };
    }
    return {
      x: this.world.biel.x,
      z: this.world.biel.z,
      yaw: this.world.biel.yaw,
    };
  }

  private dispatchAttack(dx: number, dz: number): void {
    if (this.activeInterior) return;
    if (this.mode === 'crossplay' && this.crossplayClient) {
      const now = performance.now();
      const me = this.remoteState?.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      const minInterval = me ? 1000 / Math.max(1, me.fireRate) : 320;
      if (now - this.remoteLastCastAt < minInterval * 0.9) return;
      this.remoteLastCastAt = now;
      this.crossplayClient.sendCast(dx, dz);
    } else if (this.world.performBasicAttack(dx, dz)) {
      this.handleEvents(this.world.events);
    }
  }

  public useDash(): boolean {
    if (!this.playing || this.paused || this.localDeathCamTimer > 0) return false;
    if (this.activeInterior) return false;
    soundEngine.unlock();

    let dx = this.virtualMove.x;
    let dz = this.virtualMove.z;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) dz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) dz += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) dx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) dx += 1;

    if (Math.hypot(dx, dz) < 0.05) {
      const coords = this.getActiveCombatCoords();
      if (this.hasPointerAim) {
        _raycaster.setFromCamera(_mouse, this.camera);
        if (_raycaster.ray.intersectPlane(_groundPlane, _aimPoint)) {
          dx = _aimPoint.x - coords.x;
          dz = _aimPoint.z - coords.z;
        }
      }
      if (Math.hypot(dx, dz) < 0.05) {
        dx = Math.sin(coords.yaw);
        dz = Math.cos(coords.yaw);
      }
    }

    if (this.mode === 'crossplay' && this.crossplayClient) {
      const me = this.remoteState?.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      const cd = me?.dashCooldown ?? 0;
      if (cd > 0) {
        this.callbacks.onNotification(
          `Esquiva em recarga (${cd.toFixed(1)}s).`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendDash(dx, dz);
      return true;
    }

    const ok = this.world.performDash(dx, dz);
    if (ok) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    } else {
      const cd = this.world.biel.dashCooldown ?? 0;
      this.callbacks.onNotification(
        `Esquiva em recarga (${cd.toFixed(1)}s).`,
        'warn',
      );
    }
    return ok;
  }

  public castOrbFromInput(): void {
    if (!this.playing || this.paused || this.localDeathCamTimer > 0) return;
    if (this.activeInterior) return;
    const coords = this.getActiveCombatCoords();

    if (this.hasPointerAim) {
      _raycaster.setFromCamera(_mouse, this.camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _aimPoint)) {
        const dx = _aimPoint.x - coords.x;
        const dz = _aimPoint.z - coords.z;
        if (Math.hypot(dx, dz) > 0.15) {
          this.dispatchAttack(dx, dz);
          return;
        }
      }
    }
    const fx = Math.sin(coords.yaw);
    const fz = Math.cos(coords.yaw);
    this.dispatchAttack(fx, fz);
  }

  public castOrbAutoAim(): void {
    if (!this.playing || this.paused || this.localDeathCamTimer > 0) return;
    if (this.activeInterior) return;
    soundEngine.unlock();
    const coords = this.getActiveCombatCoords();
    const enemies =
      this.mode === 'crossplay' && this.remoteState
        ? this.remoteState.enemies
        : this.world.enemies;

    let bestDx = Math.sin(coords.yaw);
    let bestDz = Math.cos(coords.yaw);
    let bestDist = 18.0;
    for (const enemy of enemies) {
      if (Boolean(enemy.inSewer) !== Boolean(this.activeSewer)) continue;
      const dx = enemy.x - coords.x;
      const dz = enemy.z - coords.z;
      const d = Math.hypot(dx, dz);
      if (d < bestDist) {
        bestDist = d;
        bestDx = dx;
        bestDz = dz;
      }
    }
    this.dispatchAttack(bestDx, bestDz);
  }

  public useReturnSkill(): boolean {
    if (!this.playing || this.paused) return false;
    soundEngine.unlock();
    if (this.activeInterior) {
      this.exitBuildingInterior(true);
    }
    if (this.activeSewer) {
      this.exitSewer(true, true);
    }
    if (this.mode === 'crossplay' && this.crossplayClient) {
      const me = this.remoteState?.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (me && me.returnCooldown > 0) {
        this.callbacks.onNotification(
          `Retorno em recarga (${me.returnCooldown.toFixed(1)}s).`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendReturnSkill();
      return true;
    }
    const ok = this.world.useReturnSkill();
    if (ok) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    } else {
      this.callbacks.onNotification(
        `Retorno em recarga (${this.world.biel.returnCooldown.toFixed(1)}s).`,
        'warn',
      );
    }
    return ok;
  }

  public useBielSkill(skill: BielSkillId, preferAutoAim = false): boolean {
    if (!this.playing || this.paused) return false;
    if (this.activeInterior) {
      this.callbacks.onNotification(
        'Magias de combate ficam desativadas dentro dos imóveis.',
        'info',
      );
      return false;
    }
    soundEngine.unlock();
    const coords = this.getActiveCombatCoords();

    let dx = Math.sin(coords.yaw);
    let dz = Math.cos(coords.yaw);
    let targetDist = 7.5;
    let resolvedAim = false;

    if (!preferAutoAim && this.hasPointerAim) {
      _raycaster.setFromCamera(_mouse, this.camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _aimPoint)) {
        const pdx = _aimPoint.x - coords.x;
        const pdz = _aimPoint.z - coords.z;
        const dist = Math.hypot(pdx, pdz);
        if (dist > 0.15) {
          dx = pdx;
          dz = pdz;
          targetDist = dist;
          resolvedAim = true;
        }
      }
    }

    if (!resolvedAim) {
      const enemies =
        this.mode === 'crossplay' && this.remoteState
          ? this.remoteState.enemies
          : this.world.enemies;
      let bestDist = 18.0;
      for (const enemy of enemies) {
        if (Boolean(enemy.inSewer) !== Boolean(this.activeSewer)) continue;
        const edx = enemy.x - coords.x;
        const edz = enemy.z - coords.z;
        const d = Math.hypot(edx, edz);
        if (d < bestDist) {
          bestDist = d;
          dx = edx;
          dz = edz;
          targetDist = d;
        }
      }
    }

    if (this.mode === 'crossplay' && this.crossplayClient) {
      const me = this.remoteState?.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (!me) return false;
      const colossusActive =
        me.character === 'francis' && Boolean(me.francisColossus?.active);
      const taigaTiger =
        me.character === 'taiga' && Boolean(me.taigaTigerForm);
      const skillMeta = getEffectiveHeroSkillMeta(
        me.character,
        skill,
        colossusActive,
        taigaTiger,
      );
      const unlocked = sanitizeUnlockedSkills(me.unlockedSkills);
      const equipped = sanitizeEquippedSkills(me.equippedSkills, unlocked);
      if (!unlocked.includes(skill)) {
        this.callbacks.onNotification(
          `Compre ${skillMeta.name} no Altar ou Santuário primeiro.`,
          'warn',
        );
        return false;
      }
      if (!equipped.includes(skill)) {
        this.callbacks.onNotification(
          `Equipe ${skillMeta.name} em um dos 4 espaços para usar.`,
          'warn',
        );
        return false;
      }
      const cd =
        colossusActive && skill !== 'chuvaDePedras'
          ? me.francisColossus?.skillCooldowns?.[skill] ?? 0
          : me.bielSkillCooldowns?.[skill] ?? 0;
      const recast = me.bielSkillRecast;
      const canRecast =
        (me.character === 'biel' &&
          Boolean(recast) &&
          ((skill === 'bolaDeFogo' && recast!.seedActive) ||
            (skill === 'estacaDeGelo' && recast!.portalAwaitingB) ||
            (skill === 'laminaDeAgua' && recast!.temporalActive))) ||
        (me.character === 'francis' &&
          Boolean(recast?.francisColossusActive) &&
          skill === 'chuvaDePedras') ||
        (me.character === 'martins' &&
          Boolean(recast) &&
          ((skill === 'bolaDeFogo' && (recast!.martinsCapoeiraStep ?? 0) > 0) ||
            (skill === 'estacaDeGelo' && Boolean(recast!.martinsGuardCounterReady)))) ||
        (me.character === 'taiga' &&
          Boolean(recast) &&
          !recast!.taigaTigerForm &&
          ((skill === 'bolaDeFogo' && Boolean(recast!.taigaQRecastActive)) ||
            (skill === 'estacaDeGelo' && Boolean(recast!.taigaGuardActive))));
      if (cd > 0 && !canRecast) {
        this.callbacks.onNotification(
          `${skillMeta.name} em recarga (${cd.toFixed(1)}s).`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendBielSkill(skill, dx, dz, targetDist);
      return true;
    }

    const colossusActive =
      this.world.biel.character === 'francis' &&
      Boolean(this.world.biel.francisColossus?.active);
    const taigaTiger =
      this.world.biel.character === 'taiga' &&
      Boolean(this.world.biel.taigaTigerForm);
    const skillMeta = getEffectiveHeroSkillMeta(
      this.world.biel.character,
      skill,
      colossusActive,
      taigaTiger,
    );
    const unlocked = sanitizeUnlockedSkills(this.world.biel.unlockedSkills);
    const equipped = sanitizeEquippedSkills(this.world.biel.equippedSkills, unlocked);
    if (!unlocked.includes(skill)) {
      this.callbacks.onNotification(
        `Compre ${skillMeta.name} no Altar ou Santuário primeiro.`,
        'warn',
      );
      return false;
    }
    if (!equipped.includes(skill)) {
      this.callbacks.onNotification(
        `Equipe ${skillMeta.name} em um dos 4 espaços para usar.`,
        'warn',
      );
      return false;
    }
    const ok = this.world.useBielSkill(skill, dx, dz, targetDist);
    if (ok) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    } else {
      const cd =
        colossusActive && skill !== 'chuvaDePedras'
          ? this.world.biel.francisColossus?.skillCooldowns?.[skill] ?? 0
          : this.world.biel.bielSkillCooldowns?.[skill] ?? 0;
      this.callbacks.onNotification(
        `${skillMeta.name} em recarga (${cd.toFixed(1)}s).`,
        'warn',
      );
    }
    return ok;
  }

  public useBielSkillSlot(slotIndex: number, preferAutoAim = false): boolean {
    if (!this.playing) return false;
    if (slotIndex < 0 || slotIndex >= MAX_EQUIPPED_SKILLS) return false;
    let equipped: BielSkillId[] = [];
    if (this.mode === 'crossplay' && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (!me) return false;
      const unlocked = sanitizeUnlockedSkills(me.unlockedSkills);
      equipped = sanitizeEquippedSkills(me.equippedSkills, unlocked);
    } else {
      const unlocked = sanitizeUnlockedSkills(this.world.biel.unlockedSkills);
      equipped = sanitizeEquippedSkills(this.world.biel.equippedSkills, unlocked);
    }
    const skill = equipped[slotIndex];
    if (!skill) {
      this.callbacks.onNotification(
        `Espaço ${slotIndex + 1} vazio. Compre e equipe habilidades no Altar!`,
        'info',
      );
      return false;
    }
    return this.useBielSkill(skill, preferAutoAim);
  }

  public buySkill(skill: BielSkillId): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (!me) return false;
      const meta = getHeroSkillMeta(me.character, skill);
      const distAltar = Math.hypot(me.x - ALTAR_POS.x, me.z - ALTAR_POS.z);
      const distCityAltar = Math.hypot(
        me.x - CITY_ALTAR_POS.x,
        me.z - CITY_ALTAR_POS.z,
      );
      if (distAltar > ALTAR_RADIUS + 1.2 && distCityAltar > CITY_ALTAR_RADIUS + 1.4) {
        this.callbacks.onNotification(
          'Aproxime-se do Altar da Clareira ou Santuário da Cidade para comprar habilidades.',
          'warn',
        );
        return false;
      }
      const unlocked = sanitizeUnlockedSkills(me.unlockedSkills);
      if (unlocked.includes(skill)) return false;
      if (me.gold < meta.cost) {
        this.callbacks.onNotification(
          `São necessários ${meta.cost} de ouro para comprar ${meta.name}.`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendBuySkill(skill);
      return true;
    }

    const meta = getHeroSkillMeta(this.world.biel.character, skill);
    const res = this.world.buySkill(skill);
    if (res.ok) {
      this.handleEvents(this.world.events);
      this.spawnBurst(this.world.biel.x, 1.3, this.world.biel.z, 0x38bdf8, 18);
      this.emitHud(this.world.getHudSnapshot());
      return true;
    }
    if (res.reason === 'not_at_altar') {
      this.callbacks.onNotification(
        'Aproxime-se do Altar da Clareira ou Santuário da Cidade para comprar habilidades.',
        'warn',
      );
    } else if (res.reason === 'no_gold') {
      this.callbacks.onNotification(
        `Ouro insuficiente: ${meta.name} custa ${meta.cost} de ouro.`,
        'warn',
      );
    }
    return false;
  }

  public toggleEquipSkill(skill: BielSkillId): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (!me) return false;
      const meta = getHeroSkillMeta(me.character, skill);
      const unlocked = sanitizeUnlockedSkills(me.unlockedSkills);
      if (!unlocked.includes(skill)) {
        this.callbacks.onNotification(
          `Compre ${meta.name} no local de melhorias primeiro.`,
          'warn',
        );
        return false;
      }
      const equipped = sanitizeEquippedSkills(me.equippedSkills, unlocked);
      if (!equipped.includes(skill) && equipped.length >= MAX_EQUIPPED_SKILLS) {
        this.callbacks.onNotification(
          `Limite de ${MAX_EQUIPPED_SKILLS} habilidades equipadas atingido. Desequipe uma para trocar.`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendToggleEquipSkill(skill);
      return true;
    }

    const meta = getHeroSkillMeta(this.world.biel.character, skill);
    const res = this.world.toggleEquipSkill(skill);
    if (res.ok) {
      soundEngine.playUpgrade();
      this.emitHud(this.world.getHudSnapshot());
      this.callbacks.onNotification(
        res.equipped
          ? `${meta.name} equipada!`
          : `${meta.name} desequipada.`,
        'info',
      );
      return true;
    }
    if (res.reason === 'slots_full') {
      this.callbacks.onNotification(
        `Limite de ${MAX_EQUIPPED_SKILLS} habilidades equipadas atingido. Desequipe uma para trocar.`,
        'warn',
      );
    } else if (res.reason === 'locked') {
      this.callbacks.onNotification(
        `Compre ${meta.name} no local de melhorias primeiro.`,
        'warn',
      );
    }
    return false;
  }

  public buyUpgrade(kind: UpgradeKind): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient) {
      this.crossplayClient.sendUpgrade(kind);
      return true;
    }
    const ok = this.world.buyUpgrade(kind);
    if (ok) {
      this.handleEvents(this.world.events);
      this.spawnBurst(this.world.biel.x, 1.2, this.world.biel.z, 0xfbbf24, 14);
      this.emitHud(this.world.getHudSnapshot());
    } else {
      this.callbacks.onNotification('Ouro insuficiente para esta melhoria.', 'warn');
    }
    return ok;
  }

  public unlockZone2(): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (this.remoteState.zone2Unlocked) return false;
      if (!this.remoteState.zone1BossDefeated) {
        this.callbacks.onNotification(
          'Derrote o Titã da Clareira (chefe da Parte 1) antes de liberar a Parte 2.',
          'warn',
        );
        return false;
      }
      if (!me || me.gold < ZONE2_UNLOCK_COST) {
        this.callbacks.onNotification(
          `São necessários ${ZONE2_UNLOCK_COST} de ouro para abrir a Parte 2.`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendUnlockZone2();
      return true;
    }

    if (this.world.zone2Unlocked) return false;
    if (!this.world.zone1BossDefeated) {
      this.callbacks.onNotification(
        'Derrote o Titã da Clareira (chefe da Parte 1) antes de liberar a Parte 2.',
        'warn',
      );
      return false;
    }
    if (this.world.biel.gold < ZONE2_UNLOCK_COST) {
      this.callbacks.onNotification(
        `São necessários ${ZONE2_UNLOCK_COST} de ouro para abrir a Parte 2.`,
        'warn',
      );
      return false;
    }
    const ok = this.world.unlockZone2();
    if (ok) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    }
    return ok;
  }

  public unlockZone3(): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (this.remoteState.zone3Unlocked) return false;
      if (!this.remoteState.zone2BossDefeated) {
        this.callbacks.onNotification(
          'Derrote o Senhor de Obsidiana (chefe da Parte 2) antes de liberar a Parte 3.',
          'warn',
        );
        return false;
      }
      if (!me || me.gold < ZONE3_UNLOCK_COST) {
        this.callbacks.onNotification(
          `São necessários ${ZONE3_UNLOCK_COST} de ouro para abrir a Parte 3.`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendUnlockZone3();
      return true;
    }

    if (this.world.zone3Unlocked) return false;
    if (!this.world.zone2BossDefeated) {
      this.callbacks.onNotification(
        'Derrote o Senhor de Obsidiana (chefe da Parte 2) antes de liberar a Parte 3.',
        'warn',
      );
      return false;
    }
    if (this.world.biel.gold < ZONE3_UNLOCK_COST) {
      this.callbacks.onNotification(
        `São necessários ${ZONE3_UNLOCK_COST} de ouro para abrir a Parte 3.`,
        'warn',
      );
      return false;
    }
    const ok = this.world.unlockZone3();
    if (ok) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    }
    return ok;
  }

  public unlockZone4(): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (this.remoteState.zone4Unlocked) return false;
      if (!this.remoteState.zone3BossDefeated) {
        this.callbacks.onNotification(
          'Derrote o Monarca Abissal (chefe da Parte 3) antes de liberar a Parte 4.',
          'warn',
        );
        return false;
      }
      if (!me || me.gold < ZONE4_UNLOCK_COST) {
        this.callbacks.onNotification(
          `São necessários ${ZONE4_UNLOCK_COST} de ouro para abrir a Parte 4 (Cidade Humana).`,
          'warn',
        );
        return false;
      }
      this.crossplayClient.sendUnlockZone4();
      return true;
    }

    if (this.world.zone4Unlocked) return false;
    if (!this.world.zone3BossDefeated) {
      this.callbacks.onNotification(
        'Derrote o Monarca Abissal (chefe da Parte 3) antes de liberar a Parte 4.',
        'warn',
      );
      return false;
    }
    if (this.world.biel.gold < ZONE4_UNLOCK_COST) {
      this.callbacks.onNotification(
        `São necessários ${ZONE4_UNLOCK_COST} de ouro para abrir a Parte 4 (Cidade Humana).`,
        'warn',
      );
      return false;
    }
    const ok = this.world.unlockZone4();
    if (ok) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    }
    return ok;
  }

  public interactWithCitySanctuary(): boolean {
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient) {
      this.crossplayClient.sendCitySanctuaryInteract();
      return true;
    }
    const changed = this.world.interactWithCitySanctuary();
    if (changed) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    }
    return changed;
  }

  public teleportToZone(zone: ZoneId): void {
    if (this.mode !== 'devtest') return;
    this.exitBuildingInterior(true);
    this.exitSewer(true);
    soundEngine.unlock();
    const { toX, toZ } = this.world.teleportToZone(zone);
    this.playerRig.group.position.set(toX, 0, toZ);
    this.playerRig.group.rotation.y = this.world.biel.yaw;
    this.localPlayerMotion.lastX = toX;
    this.localPlayerMotion.lastZ = toZ;
    this.localPlayerMotion.lastYaw = this.world.biel.yaw;
    this.localPlayerMotion.speedFactor = 0;
    this.camera.position.set(
      toX,
      this.cameraZoom * 0.88,
      toZ + this.cameraZoom * 0.78,
    );
    this.camera.lookAt(toX, 0.9, toZ - 0.6);
    this.spawnBurst(toX, 1.0, toZ, 0x38bdf8, 18);
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
  }

  public resetDevEnemies(): void {
    if (this.mode !== 'devtest') return;
    this.world.resetDevEnemyQueue();
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
    this.callbacks.onNotification('Fila de inimigos resetada nos mapas!', 'info');
  }

  public addDevGold(amount = 1000): void {
    if (this.mode !== 'devtest') return;
    this.world.addDevGold(amount);
    this.spawnBurst(this.world.biel.x, 1.2, this.world.biel.z, 0xfbbf24, 14);
    this.emitHud(this.world.getHudSnapshot());
  }

  public healDevPlayer(): void {
    if (this.mode !== 'devtest') return;
    this.world.healDevFull();
    this.spawnBurst(this.world.biel.x, 1.2, this.world.biel.z, 0x34d399, 14);
    this.emitHud(this.world.getHudSnapshot());
  }

  public toggleDevInvincible(): void {
    if (this.mode !== 'devtest') return;
    const on = this.world.toggleDevInvincible();
    this.emitHud(this.world.getHudSnapshot());
    this.callbacks.onNotification(
      on ? 'Invencibilidade ativada.' : 'Invencibilidade desativada.',
      'info',
    );
  }

  public toggleDevEnemiesPassive(): void {
    if (this.mode !== 'devtest') return;
    const passive = this.world.toggleDevEnemiesPassive();
    this.emitHud(this.world.getHudSnapshot());
    this.callbacks.onNotification(
      passive
        ? 'Inimigos em modo Passivo (parados na fila).'
        : 'Inimigos em modo Ativo (perseguem e atacam).',
      'info',
    );
  }

  public switchDevCharacter(character: CharacterId): void {
    if (this.mode !== 'devtest') return;
    if (this.world.biel.character === character) return;
    if (!this.world.switchDevCharacter(character)) return;
    if (character !== 'biel' && this.devBielAnim !== null) {
      this.devBielAnim = null;
      this.clearDevBielShowcaseProps();
    }
    if (character !== 'francis' && this.devFrancisAnim !== null) {
      this.devFrancisAnim = null;
      this.clearDevFrancisShowcaseProps();
    }
    soundEngine.unlock();
    this.rebuildLocalRig(character);
    this.playerRig.group.rotation.y = this.world.biel.yaw;
    this.localPlayerMotion.lastYaw = this.world.biel.yaw;
    const profile = CHARACTERS[character];
    this.spawnBurst(
      this.world.biel.x,
      1.1,
      this.world.biel.z,
      profile.primaryColor,
      16,
    );
    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
    this.callbacks.onNotification(
      `Personagem alterado para ${profile.name}.`,
      'info',
    );
  }

  public switchDevCharacterForm(formId: string): void {
    if (this.mode !== 'devtest') return;
    if (!this.world.switchDevCharacterForm(formId)) return;

    const formMeta = this.world.getActiveCharacterFormMeta();
    const isTiger =
      this.world.biel.character === 'taiga' && Boolean(this.world.biel.taigaTigerForm);

    if (isTiger) {
      void preloadTigreModel();
    }

    resetTigerTailPhysicsState(this.localPlayerMotion.tigerTailPhysics);
    this.localPlayerMotion.tigerVelX = 0;
    this.localPlayerMotion.tigerVelZ = 0;
    this.localPlayerMotion.tigerSpeedNorm = 0;
    this.localPlayerMotion.tigerAccel = 0;
    this.localPlayerMotion.tigerStopSettle = 0;
    this.localPlayerMotion.attackAnim = 0;
    this.localPlayerMotion.skillAnimTimer = 0;
    this.localPlayerMotion.skillAnimKind = null;
    this.localPlayerMotion.taigaLeapTimer = 0;
    this.localPlayerMotion.taigaRoarWindupTimer = 0;
    this.localPlayerMotion.taigaPredatorPhase = null;
    this.localPlayerMotion.taigaPredatorTimer = 0;
    this.localPlayerMotion.formTransitionTimer = 0.26;

    // Preserva exatamente posição e rotação e aplica transição visual limpa sem duplicar malhas
    const pos = this.playerRig.group.position;
    if (this.playerRig.mixamoHeroParts?.loaded) {
      applyMixamoHeroCombatAnimation(
        this.playerRig.mixamoHeroParts,
        this.world.biel.character,
        {
          elapsed: this.elapsed,
          walkPhase: this.localPlayerMotion.walkPhase,
          runBlend: this.localPlayerMotion.speedFactor,
          turnLean: this.localPlayerMotion.turnLean,
          boxerIdlePulse: Math.sin(this.elapsed * 3.8),
          attackProgress: null,
          comboStep: 0,
          taigaTigerForm: isTiger,
        },
      );
    }

    soundEngine.unlock();
    if (isTiger) {
      soundEngine.playTaigaTransform();
      this.vfxEngine.emitShockwave(pos.x, pos.z, 0xf59e0b, 2.8, 0.36);
      this.spawnBurst(pos.x, 0.9, pos.z, 0xfbbf24, 22);
    } else {
      this.vfxEngine.emitShockwave(pos.x, pos.z, 0x34d399, 2.4, 0.32);
      this.spawnBurst(pos.x, 1.0, pos.z, 0x34d399, 18);
    }

    this.syncEntities(0);
    this.emitHud(this.world.getHudSnapshot());
    this.callbacks.onNotification(
      `Forma alterada para ${formMeta.label}.`,
      'info',
    );
  }

  public setTigerTailPhysicsConfig(partial: Partial<TigerTailPhysicsConfig>): void {
    if (this.mode !== 'devtest') return;
    this.tigerTailPhysicsConfig = sanitizeTigerTailPhysicsConfig({
      ...this.tigerTailPhysicsConfig,
      ...partial,
    });
    this.emitHud(this.world.getHudSnapshot());
  }

  public resetTigerTailPhysicsConfig(): void {
    if (this.mode !== 'devtest') return;
    this.tigerTailPhysicsConfig = { ...DEFAULT_TIGER_TAIL_PHYSICS_CONFIG };
    resetTigerTailPhysicsState(this.localPlayerMotion.tigerTailPhysics);
    this.emitHud(this.world.getHudSnapshot());
  }

  public setSlimeSoftBodyConfig(partial: {
    global?: Partial<SlimeSoftBodyGlobalParams>;
    regions?: Partial<
      Record<SlimeBodyRegionId, Partial<SlimeSoftBodyGlobalParams>>
    >;
  }): void {
    if (this.mode !== 'devtest') return;
    const cur = this.slimeSoftBodyConfig;
    const nextRegions = { ...cur.regions };
    if (partial.regions) {
      for (const regionKey of Object.keys(partial.regions) as SlimeBodyRegionId[]) {
        const regPatch = partial.regions[regionKey];
        if (regPatch) {
          nextRegions[regionKey] = {
            ...cur.regions[regionKey],
            ...regPatch,
          };
        }
      }
    }
    this.slimeSoftBodyConfig = sanitizeSlimeSoftBodyConfig({
      global: partial.global ? { ...cur.global, ...partial.global } : cur.global,
      regions: nextRegions,
    });
    this.emitHud(this.world.getHudSnapshot());
  }

  public resetSlimeSoftBodyConfig(): void {
    if (this.mode !== 'devtest') return;
    this.slimeSoftBodyConfig = createDefaultSlimeSoftBodyConfig();
    for (const st of this.slimeStates.values()) {
      resetSlimeSoftBodyState(st.softBody);
    }
    this.emitHud(this.world.getHudSnapshot());
  }

  private clearDevBielShowcaseProps(): void {
    if (!this.devBielPreviewProps) return;
    this.combatGroup.remove(this.devBielPreviewProps);
    this.devBielPreviewProps.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (!m.geometry?.userData?.__sharedGlbAsset) {
          m.geometry?.dispose();
        }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          mat?.dispose();
        }
      }
    });
    this.devBielPreviewProps = null;
  }

  public triggerDevBielAnimation(animId: BielAnimationShowcaseId | null): void {
    if (this.mode !== 'devtest') return;
    if (animId === null || this.devBielAnim === animId) {
      this.devBielAnim = null;
      this.devBielAnimElapsed = 0;
      this.devBielShowcaseState.cycle = -1;
      this.devBielShowcaseState.fxStep = 0;
      this.clearDevBielShowcaseProps();
      this.playerRig.bodyGroup.scale.set(1, 1, 1);
      restoreCharacterOpacity(this.playerRig);
      this.localPlayerMotion.attackAnim = 0;
      this.localPlayerMotion.skillAnimTimer = 0;
      this.localPlayerMotion.skillAnimKind = null;
      this.localPlayerMotion.skillVariant = null;
      this.emitHud(this.world.getHudSnapshot());
      return;
    }

    if (this.devFrancisAnim !== null) {
      this.devFrancisAnim = null;
      this.clearDevFrancisShowcaseProps();
    }

    if (this.world.biel.character !== 'biel') {
      this.switchDevCharacter('biel');
    }

    this.devBielAnim = animId;
    this.devBielAnimElapsed = 0;
    this.devBielShowcaseState.cycle = -1;
    this.devBielShowcaseState.fxStep = 0;
    this.clearDevBielShowcaseProps();
    this.playerRig.bodyGroup.scale.set(1, 1, 1);
    prepareCharacterOpacity(this.playerRig);
    restoreCharacterOpacity(this.playerRig);

    const props = new THREE.Group();
    if (animId === 'retorno') {
      props.add(createBielShowcaseVfx('libraryPortal'));
    } else if (animId === 'dancar') {
      props.add(createBielShowcaseVfx('danceNotes'));
    } else if (animId === 'atordoado') {
      props.add(createBielShowcaseVfx('stunOrbit'));
    } else if (animId === 'enraizado') {
      props.add(createBielShowcaseVfx('rootBind'));
    } else if (animId === 'suprimido') {
      props.add(createBielShowcaseVfx('suppressChains'));
    } else if (animId === 'renascer') {
      props.add(createBielShowcaseVfx('rebirthPages'));
    } else if (animId === 'w_atravessar') {
      const pA = createBielPortalMesh('A');
      pA.position.set(0, 0, -1.35);
      pA.name = 'previewPortalA';
      const pB = createBielPortalMesh('B');
      pB.position.set(0, 0, 1.45);
      pB.name = 'previewPortalB';
      props.add(pA, pB);
    } else if (animId === 'e_cast' || animId === 'e_recarga') {
      const sil = createBielTemporalAnchorMesh(false);
      sil.position.set(0, 0, 2.3);
      sil.name = 'previewTemporalSil';
      props.add(sil);
    } else if (animId === 'r_completo') {
      const zone = createBielAxiomZoneMesh(4.2);
      zone.position.set(0, 0, 2.2);
      zone.name = 'previewAxiomZone';
      props.add(zone);
    }
    if (props.children.length > 0) {
      this.devBielPreviewProps = props;
      this.combatGroup.add(props);
    }

    this.emitHud(this.world.getHudSnapshot());
  }

  private updateDevBielShowcase(dt: number): void {
    const id = this.devBielAnim;
    const mp = this.playerRig.mixamoHeroParts;
    if (!id || !mp || !mp.loaded) return;

    this.devBielAnimElapsed += dt;
    const t = this.devBielAnimElapsed;
    const bx = this.playerRig.group.position.x;
    const bz = this.playerRig.group.position.z;
    const yaw = this.playerRig.group.rotation.y;
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    this.playerRig.auraRing.rotation.z = this.elapsed * 0.85;
    this.playerRig.bodyGroup.position.set(0, 0, 0);
    this.playerRig.bodyGroup.scale.set(1, 1, 1);

    if (this.devBielPreviewProps) {
      this.devBielPreviewProps.position.set(bx, 0, bz);
      this.devBielPreviewProps.rotation.y = yaw;
    }

    const spawnFx = (
      group: THREE.Group,
      wx: number,
      wz: number,
      rotY: number,
      life: number,
      s0 = 0.65,
      s1 = 1.2,
    ) => {
      group.position.set(wx, 0, wz);
      group.rotation.y = rotY;
      this.combatGroup.add(group);
      this.meleeVfx.push({ group, life, maxLife: life, startScale: s0, endScale: s1 });
    };

    const st = this.devBielShowcaseState;
    const nextCycle = (dur: number): number => {
      const cyc = Math.floor(t / dur);
      if (cyc !== st.cycle) {
        st.cycle = cyc;
        st.fxStep = 0;
      }
      return t % dur;
    };

    if (id === 'caminhar') {
      const lt = nextCycle(0.55);
      if (lt >= 0.2 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitPuff(bx, 0.08, bz, 0x7dd3fc, 0.24, 0.62, 0.34);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: t * 6.4,
        runBlend: 0.4,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'caminhar', progress: 0, elapsed: t },
      });
    } else if (id === 'correr') {
      const lt = nextCycle(0.16);
      if (lt >= 0.04 && st.fxStep === 0) {
        st.fxStep = 1;
        const gx = bx + fwdX * 0.52 - rightX * 0.28;
        const gz = bz + fwdZ * 0.52 - rightZ * 0.28;
        this.vfxEngine.emitTrail(gx, 1.24, gz, fwdX * 3.5, fwdZ * 3.5, 0x38bdf8, 0.72, false);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: t * 11.4,
        runBlend: 1,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'correr', progress: 0, elapsed: t },
      });
    } else if (id === 'ataque') {
      const lt = nextCycle(1.1);
      const attP = lt < 0.72 ? lt / 0.72 : null;
      if (lt >= 0.34 && st.fxStep === 0) {
        st.fxStep = 1;
        const gx = bx + fwdX * 0.42 - rightX * 0.44;
        const gz = bz + fwdZ * 0.42 - rightZ * 0.44;
        this.vfxEngine.emitDirectionalBurst(gx, 1.26, gz, yaw, 0x7dd3fc, 8, 0.28, 7.5);
        spawnFx(
          createBielShowcaseVfx('inkImpact'),
          bx + fwdX * 2.6,
          bz + fwdZ * 2.6,
          yaw,
          0.48,
          0.7,
          1.28,
        );
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: attP,
        comboStep: st.cycle % 2,
      });
    } else if (id === 'q_cast') {
      const lt = nextCycle(1.65);
      const skP = lt < 0.85 ? lt / 0.85 : null;
      if (lt >= 0.46 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitDirectionalBurst(bx, 1.18, bz, yaw, 0x34d399, 10, 0.4, 6.4);
      }
      if (lt >= 0.84 && st.fxStep === 1) {
        st.fxStep = 2;
        const tx = bx + fwdX * 2.6;
        const tz = bz + fwdZ * 2.6;
        spawnFx(
          createBielWeaverVfx('seedGermination', { radius: 2.2, dirX: fwdX, dirZ: fwdZ }),
          tx,
          tz,
          0,
          0.62,
          0.55,
          1.08,
        );
        this.vfxEngine.emitShockwave(tx, tz, 0x10b981, 2.4, 0.36);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'bolaDeFogo' : null,
        skillProgress: skP,
        skillVariant: 'cast',
      });
    } else if (id === 'q_recarga') {
      const lt = nextCycle(1.4);
      const skP = lt < 0.74 ? lt / 0.74 : null;
      if (lt >= 0.34 && st.fxStep === 0) {
        st.fxStep = 1;
        const tx = bx + fwdX * 2.4;
        const tz = bz + fwdZ * 2.4;
        spawnFx(
          createBielWeaverVfx('seedGermination', {
            radius: 2.7,
            dirX: fwdX,
            dirZ: fwdZ,
            projected: true,
            empowered: true,
          }),
          tx,
          tz,
          0,
          0.58,
          0.55,
          1.12,
        );
        this.vfxEngine.emitShockwave(tx, tz, 0x34d399, 2.9, 0.38);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'bolaDeFogo' : null,
        skillProgress: skP,
        skillVariant: 'recast',
      });
    } else if (id === 'w_portal1') {
      const lt = nextCycle(1.55);
      const skP = lt < 0.78 ? lt / 0.78 : null;
      if (lt >= 0.32 && st.fxStep === 0) {
        st.fxStep = 1;
        const tx = bx + fwdX * 1.9;
        const tz = bz + fwdZ * 1.9;
        spawnFx(createBielShowcaseVfx('portalSliceA'), bx + fwdX * 1.15, bz + fwdZ * 1.15, yaw, 0.45, 0.7, 1.15);
        spawnFx(createBielPortalMesh('A'), tx, tz, yaw, 1.05, 0.85, 1.0);
        this.vfxEngine.emitShockwave(tx, tz, 0x38bdf8, 2.2, 0.35);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'estacaDeGelo' : null,
        skillProgress: skP,
        skillVariant: 'stepA',
      });
    } else if (id === 'w_portal2') {
      const lt = nextCycle(1.55);
      const skP = lt < 0.78 ? lt / 0.78 : null;
      if (lt >= 0.32 && st.fxStep === 0) {
        st.fxStep = 1;
        const tx = bx + fwdX * 2.1;
        const tz = bz + fwdZ * 2.1;
        spawnFx(createBielShowcaseVfx('portalSliceB'), bx + fwdX * 1.15, bz + fwdZ * 1.15, yaw, 0.45, 0.7, 1.15);
        spawnFx(createBielPortalMesh('B'), tx, tz, yaw, 1.05, 0.85, 1.0);
        this.vfxEngine.emitShockwave(tx, tz, 0xa855f7, 2.4, 0.36);
        this.spawnBurst(tx, 1.05, tz, 0xa855f7, 16);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'estacaDeGelo' : null,
        skillProgress: skP,
        skillVariant: 'stepB',
      });
    } else if (id === 'w_atravessar') {
      const lt = nextCycle(1.4);
      if (this.devBielPreviewProps) {
        for (const name of ['previewPortalA', 'previewPortalB']) {
          const portal = this.devBielPreviewProps.getObjectByName(name);
          const vortex = portal?.getObjectByName('portalVortex');
          if (vortex) vortex.rotation.z = -t * 3.0;
        }
      }
      if (lt >= 0.32 && lt <= 0.64) {
        if (st.fxStep === 0) {
          st.fxStep = 1;
          this.vfxEngine.emitShockwave(bx, bz, 0xa855f7, 2.0, 0.32);
          this.spawnBurst(bx, 1.05, bz, 0x38bdf8, 12);
        }
        const fp = (lt - 0.32) / 0.32;
        const foldX = Math.max(0.08, Math.abs(Math.cos(fp * Math.PI)));
        const foldY = 1 + 0.16 * Math.sin(fp * Math.PI);
        this.playerRig.bodyGroup.scale.set(foldX, foldY, 1);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: t * 6.4,
        runBlend: 0.4,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'caminhar', progress: 0, elapsed: t },
      });
    } else if (id === 'e_cast') {
      const lt = nextCycle(1.65);
      const skP = lt < 0.82 ? lt / 0.82 : null;
      const sil = this.devBielPreviewProps?.getObjectByName('previewTemporalSil');
      if (sil) sil.visible = lt >= 0.34;
      if (lt >= 0.32 && st.fxStep === 0) {
        st.fxStep = 1;
        const tx = bx + fwdX * 2.3;
        const tz = bz + fwdZ * 2.3;
        spawnFx(createBielWeaverVfx('temporalCast', { radius: 2.9 }), tx, tz, 0, 0.56, 0.4, 1.08);
        this.vfxEngine.emitShockwave(tx, tz, 0xfbbf24, 3.0, 0.4);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'laminaDeAgua' : null,
        skillProgress: skP,
        skillVariant: 'cast',
      });
    } else if (id === 'e_recarga') {
      const lt = nextCycle(1.45);
      const skP = lt < 0.74 ? lt / 0.74 : null;
      if (lt >= 0.28 && st.fxStep === 0) {
        st.fxStep = 1;
        const tx = bx + fwdX * 2.3;
        const tz = bz + fwdZ * 2.3;
        this.vfxEngine.emitDirectionalBurst(
          bx + fwdX * 3.8,
          1.05,
          bz + fwdZ * 3.8,
          yaw + Math.PI,
          0xfbbf24,
          14,
          0.35,
          7.2,
        );
        spawnFx(createBielWeaverVfx('temporalSnapback'), tx, tz, 0, 0.45, 0.5, 1.25);
        this.spawnBurst(tx, 1.0, tz, 0xfbbf24, 14);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'laminaDeAgua' : null,
        skillProgress: skP,
        skillVariant: 'recast',
      });
    } else if (id === 'r_completo') {
      const lt = nextCycle(3.4);
      const p = lt / 3.4;
      const zone = this.devBielPreviewProps?.getObjectByName('previewAxiomZone');
      if (zone) {
        const rGreen = zone.getObjectByName('axiomRuneGreen');
        if (rGreen) rGreen.rotation.z = t * 1.5;
        const rGold = zone.getObjectByName('axiomRuneGold');
        if (rGold) rGold.rotation.z = -t * 1.9;
        const rViolet = zone.getObjectByName('axiomRuneViolet');
        if (rViolet) rViolet.rotation.z = t * 2.3;
        const distort = zone.getObjectByName('axiomDistort');
        if (distort) {
          distort.rotation.z = -t * 1.1;
          distort.scale.setScalar(1 + Math.sin(t * 10) * 0.05);
        }
        const charge = zone.getObjectByName('axiomCharge');
        if (charge) charge.scale.setScalar(THREE.MathUtils.clamp(p / 0.72, 0.04, 1));
        if (p < 0.72) {
          zone.visible = true;
          zone.scale.setScalar(1);
        } else if (p < 0.84) {
          zone.visible = true;
          zone.scale.setScalar(Math.max(0.22, 1 - (p - 0.72) / 0.12));
        } else {
          zone.visible = false;
        }
      }
      if (p >= 0.12 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitRisingSpiral(bx + fwdX * 1.1, 1.0, bz + fwdZ * 1.1, 0xa855f7, 14, 1.1);
        this.spawnBurst(bx + fwdX * 1.1, 1.5, bz + fwdZ * 1.1, 0xfbbf24, 10);
      }
      if (p >= 0.82 && st.fxStep === 1) {
        st.fxStep = 2;
        const tx = bx + fwdX * 2.2;
        const tz = bz + fwdZ * 2.2;
        spawnFx(createBielWeaverVfx('axiomRupture', { radius: 4.2 }), tx, tz, 0, 0.56, 0.45, 1.18);
        this.vfxEngine.emitShockwave(tx, tz, 0xc084fc, 4.8, 0.48);
        this.vfxEngine.emitShockwave(tx, tz, 0xfbbf24, 3.6, 0.38);
        this.spawnBurst(tx, 1.25, tz, 0xa855f7, 26);
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'r_completo', progress: p, elapsed: t },
      });
    } else if (id === 'retorno') {
      const lt = nextCycle(3.2);
      const p = lt / 3.2;
      if (this.devBielPreviewProps) {
        for (let i = 0; i < 6; i++) {
          const book = this.devBielPreviewProps.getObjectByName(`libFloat_${i}`);
          if (book) {
            const a = (i / 6) * Math.PI * 2 + t * 0.8;
            book.position.set(Math.cos(a) * 0.78, 1.35 + Math.sin(a * 1.4) * 0.55, -0.95);
            book.rotation.y = a + t;
          }
        }
      }
      const fade = p >= 0.74 ? Math.max(0, 1 - (p - 0.74) / 0.22) : 1;
      setCharacterDeathOpacity(this.playerRig, fade);
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'retorno', progress: p, elapsed: t },
      });
    } else if (id === 'dancar') {
      if (this.devBielPreviewProps) {
        for (let i = 0; i < 6; i++) {
          const note = this.devBielPreviewProps.getObjectByName(`note_${i}`);
          if (note) {
            const a = (i / 6) * Math.PI * 2 + t * 1.4;
            note.position.set(
              Math.cos(a) * 0.82,
              1.45 + Math.sin(t * 4.5 + i) * 0.22,
              Math.sin(a) * 0.82,
            );
            note.rotation.y = -a;
          }
        }
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'dancar', progress: (t % 2) / 2, elapsed: t },
      });
    } else if (id === 'atordoado') {
      if (this.devBielPreviewProps) {
        this.devBielPreviewProps.rotation.y = yaw + t * 3.8;
        for (let i = 0; i < 6; i++) {
          const item = this.devBielPreviewProps.getObjectByName(`stunItem_${i}`);
          if (item) {
            item.position.y = 2.02 + Math.sin(t * 5.5 + i) * 0.1;
            item.rotation.y = t * 4.2 + i;
          }
        }
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'atordoado', progress: (t % 2) / 2, elapsed: t },
      });
    } else if (id === 'enraizado') {
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'enraizado', progress: (t % 1.4) / 1.4, elapsed: t },
      });
    } else if (id === 'suprimido') {
      if (this.devBielPreviewProps) {
        const lock1 = this.devBielPreviewProps.getObjectByName('suppressBookLock');
        const lock2 = this.devBielPreviewProps.getObjectByName('suppressBookLock2');
        if (lock1) lock1.rotation.z = t * 2.2;
        if (lock2) lock2.rotation.z = -t * 2.2;
      }
      applyMixamoHeroCombatAnimation(mp, 'biel', {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
        bielStateOverride: { id: 'suprimido', progress: (t % 2) / 2, elapsed: t },
      });
    } else if (id === 'morte') {
      const lt = nextCycle(2.35);
      const p = Math.min(1, lt / 1.65);
      if (p >= 0.36 && st.fxStep === 0) {
        st.fxStep = 1;
        this.spawnBurst(bx, 0.9, bz, 0x38bdf8, 12);
        this.spawnBurst(bx, 0.85, bz, 0x10b981, 10);
        this.spawnBurst(bx, 0.95, bz, 0xfbbf24, 10);
      }
      const fade = applyHeroDeathPose(this.playerRig, 'biel', p, dt);
      setCharacterDeathOpacity(this.playerRig, lt >= 1.65 ? 0 : fade);
    } else if (id === 'renascer') {
      const lt = nextCycle(2.5);
      const p = Math.min(1, lt / 2.25);
      if (this.devBielPreviewProps) {
        const pillar = this.devBielPreviewProps.getObjectByName('rebirthLight') as THREE.Mesh | undefined;
        if (pillar && pillar.material) {
          const mat = pillar.material as THREE.MeshBasicMaterial;
          const burst = p >= 0.28 && p < 0.72 ? Math.sin(((p - 0.28) / 0.44) * Math.PI) : 0;
          mat.opacity = 0.08 + burst * 0.62;
        }
        for (let i = 0; i < 8; i++) {
          const pg = this.devBielPreviewProps.getObjectByName(`rebirthPage_${i}`);
          if (pg) {
            const lift = THREE.MathUtils.clamp((p - 0.28) / 0.44, 0, 1);
            const a = (i / 8) * Math.PI * 2 + t * 2.4;
            pg.visible = p >= 0.28 && p < 0.86;
            pg.position.set(
              Math.cos(a) * (0.65 - lift * 0.2),
              0.2 + ((lift * 2.2 + i * 0.22) % 2.1),
              Math.sin(a) * (0.65 - lift * 0.2),
            );
            pg.rotation.y = a;
          }
        }
      }
      if (p >= 0.08 && st.fxStep === 0) {
        st.fxStep = 1;
        this.spawnBurst(bx + rightX * 0.42, 0.25, bz + rightZ * 0.42, 0xfbbf24, 12);
      }
      if (p >= 0.28 && st.fxStep === 1) {
        st.fxStep = 2;
        this.vfxEngine.emitShockwave(bx, bz, 0xfde68a, 3.4, 0.44);
        this.vfxEngine.emitRisingSpiral(bx, 0.2, bz, 0xfbbf24, 16, 0.9);
      }
      const alpha = applyBielRebirthPose(this.playerRig, p, t);
      setCharacterDeathOpacity(this.playerRig, alpha);
    }
  }

  private clearDevFrancisShowcaseProps(): void {
    if (this.devFrancisPreviewProps) {
      this.combatGroup.remove(this.devFrancisPreviewProps);
      this.devFrancisPreviewProps.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (!m.geometry?.userData?.__sharedGlbAsset) {
            m.geometry?.dispose();
          }
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            mat?.dispose();
          }
        }
      });
      this.devFrancisPreviewProps = null;
    }
    if (this.devColossusRig) {
      this.combatGroup.remove(this.devColossusRig.group);
      this.devColossusRig.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (!m.geometry?.userData?.__sharedGlbAsset) {
            m.geometry?.dispose();
          }
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            mat?.dispose();
          }
        }
      });
      this.devColossusRig = null;
    }
    const devBeam = this.colossusLinkBeams.get('dev_preview');
    if (devBeam) {
      this.combatGroup.remove(devBeam);
      this.colossusLinkBeams.delete('dev_preview');
    }
  }

  public triggerDevFrancisAnimation(animId: FrancisAnimationShowcaseId | null): void {
    if (this.mode !== 'devtest') return;
    if (animId === null || this.devFrancisAnim === animId) {
      this.devFrancisAnim = null;
      this.devFrancisAnimElapsed = 0;
      this.devFrancisShowcaseState.cycle = -1;
      this.devFrancisShowcaseState.fxStep = 0;
      this.clearDevFrancisShowcaseProps();
      this.playerRig.bodyGroup.scale.set(1, 1, 1);
      this.playerRig.group.visible = true;
      restoreCharacterOpacity(this.playerRig);
      this.localPlayerMotion.attackAnim = 0;
      this.localPlayerMotion.skillAnimTimer = 0;
      this.localPlayerMotion.skillAnimKind = null;
      this.localPlayerMotion.skillVariant = null;
      this.emitHud(this.world.getHudSnapshot());
      return;
    }

    if (this.devBielAnim !== null) {
      this.devBielAnim = null;
      this.clearDevBielShowcaseProps();
    }

    if (this.world.biel.character !== 'francis') {
      this.switchDevCharacter('francis');
    }

    this.devFrancisAnim = animId;
    this.devFrancisAnimElapsed = 0;
    this.devFrancisShowcaseState.cycle = -1;
    this.devFrancisShowcaseState.fxStep = 0;
    this.clearDevFrancisShowcaseProps();
    this.playerRig.bodyGroup.scale.set(1, 1, 1);
    this.playerRig.group.visible = true;
    prepareCharacterOpacity(this.playerRig);
    restoreCharacterOpacity(this.playerRig);

    const props = new THREE.Group();
    if (animId === 'retorno') {
      const plat = createFrancisSkillVfx('returnPlatform');
      plat.name = 'previewReturnPlatform';
      props.add(plat);
    } else if (animId === 'dancar') {
      props.add(createFrancisSkillVfx('francisDanceNotes'));
    } else if (animId === 'atordoado' || animId === 'col_atordoado') {
      const stun = createFrancisSkillVfx('francisStunOrbit');
      if (animId === 'col_atordoado') {
        stun.position.y = 1.15;
        stun.scale.setScalar(1.45);
      }
      props.add(stun);
    } else if (animId === 'enraizado') {
      props.add(createFrancisSkillVfx('francisRootBind'));
    } else if (animId === 'suprimido') {
      props.add(createFrancisSkillVfx('francisSuppressChains'));
    } else if (animId === 'renascer') {
      props.add(createFrancisSkillVfx('francisRebirthStones'));
    } else if (animId === 'col_enraizado') {
      props.add(createFrancisSkillVfx('colossusRoots'));
    } else if (animId === 'col_suprimido') {
      props.add(createFrancisSkillVfx('colossusChains'));
    } else if (animId === 'col_morte') {
      const blocks = createFrancisSkillVfx('colossusDeathBlocks');
      blocks.name = 'colossusDeathBlocks';
      blocks.visible = false;
      props.add(blocks);
    }

    if (animId === 'r_colosso' || animId.startsWith('col_')) {
      const colRig = createFrancisColossusMesh(this.shadowTex);
      colRig.group.userData.ppCategory = 'actor';
      colRig.hpBarGroup.visible = false;
      this.combatGroup.add(colRig.group);
      this.devColossusRig = colRig;
      this.devColossusMotion = createPlayerMotionState(0, 0, 0);
    }

    if (props.children.length > 0) {
      this.devFrancisPreviewProps = props;
      this.combatGroup.add(props);
    }

    this.emitHud(this.world.getHudSnapshot());
  }

  private updateDevFrancisShowcase(dt: number): void {
    const id = this.devFrancisAnim;
    const fp = this.playerRig.francisParts;
    if (!id || !fp || !fp.loaded) return;

    this.devFrancisAnimElapsed += dt;
    const t = this.devFrancisAnimElapsed;
    const bx = this.playerRig.group.position.x;
    const bz = this.playerRig.group.position.z;
    const yaw = this.playerRig.group.rotation.y;
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    this.playerRig.auraRing.rotation.z = this.elapsed * 0.85;
    this.playerRig.bodyGroup.position.set(0, 0, 0);
    this.playerRig.bodyGroup.scale.set(1, 1, 1);

    const spawnFx = (
      group: THREE.Group,
      wx: number,
      wz: number,
      rotY: number,
      life: number,
      s0 = 0.65,
      s1 = 1.2,
    ) => {
      group.position.set(wx, 0, wz);
      group.rotation.y = rotY;
      this.combatGroup.add(group);
      this.meleeVfx.push({ group, life, maxLife: life, startScale: s0, endScale: s1 });
    };

    const st = this.devFrancisShowcaseState;
    const nextCycle = (dur: number): number => {
      const cyc = Math.floor(t / dur);
      if (cyc !== st.cycle) {
        st.cycle = cyc;
        st.fxStep = 0;
      }
      return t % dur;
    };

    const isColossusExclusive = id.startsWith('col_');
    if (isColossusExclusive && this.devColossusRig) {
      const col = this.devColossusRig;
      col.group.position.set(bx, 0, bz);
      col.group.rotation.y = yaw;
      col.auraRing.rotation.z = this.elapsed * 0.85;
      if (this.devFrancisPreviewProps) {
        this.devFrancisPreviewProps.position.set(bx, 0, bz);
        this.devFrancisPreviewProps.rotation.y = yaw;
      }
      // Francis fica ligeiramente atrás canalizando com o vínculo luminoso
      this.playerRig.group.visible = false;

      if (id === 'col_caminhar') {
        const lt = nextCycle(0.76);
        if (lt >= 0.32 && st.fxStep === 0) {
          st.fxStep = 1;
          this.vfxEngine.emitPuff(bx, 0.12, bz, 0xa8a29e, 0.52, 1.18, 0.38);
          this.cameraShakeTimer = 0.12;
          this.cameraShakeAmp = 0.05;
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: t * 3.8,
          runBlend: 0.55,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          colossusStateOverride: 'col_caminhar',
        });
      } else if (id === 'col_correr') {
        const lt = nextCycle(0.42);
        if (lt >= 0.16 && st.fxStep === 0) {
          st.fxStep = 1;
          this.vfxEngine.emitPuff(bx, 0.14, bz, 0x78716c, 0.65, 1.45, 0.34);
          this.vfxEngine.emitShockwave(bx, bz, 0xd97706, 1.85, 0.24);
          this.cameraShakeTimer = 0.14;
          this.cameraShakeAmp = 0.09;
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: t * 6.8,
          runBlend: 1,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          colossusStateOverride: 'col_correr',
        });
      } else if (id === 'col_ataque') {
        const lt = nextCycle(1.15);
        const attP = lt < 0.78 ? lt / 0.78 : null;
        if (lt >= 0.38 && st.fxStep === 0) {
          st.fxStep = 1;
          const hitX = bx + fwdX * 2.1;
          const hitZ = bz + fwdZ * 2.1;
          spawnFx(
            createMeleeEffectMesh('colossusSmash', { comboStep: (st.cycle % 2) + 1, reach: 3.4 }),
            hitX,
            hitZ,
            yaw,
            0.34,
            0.8,
            1.32,
          );
          this.spawnBurst(hitX, 1.0, hitZ, 0xfbbf24, 14);
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: attP,
          comboStep: st.cycle % 2,
        });
      } else if (id === 'col_q') {
        const lt = nextCycle(1.5);
        const skP = lt < 0.85 ? lt / 0.85 : null;
        if (lt >= 0.48 && st.fxStep === 0) {
          st.fxStep = 1;
          const hitX = bx + fwdX * 2.0;
          const hitZ = bz + fwdZ * 2.0;
          spawnFx(createFrancisSkillVfx('colossusQuake', 4.6), hitX, hitZ, yaw, 0.48, 0.45, 1.15);
          this.vfxEngine.emitShockwave(hitX, hitZ, 0xf59e0b, 4.8, 0.44);
          this.spawnBurst(hitX, 0.9, hitZ, 0xfbbf24, 24);
          this.cameraShakeTimer = 0.28;
          this.cameraShakeAmp = 0.18;
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          skillKind: skP !== null ? 'bolaDeFogo' : null,
          skillProgress: skP,
        });
      } else if (id === 'col_w') {
        const lt = nextCycle(2.2);
        const skP = lt < 0.5 ? lt / 0.5 : 1;
        col.fortressDome.visible = lt >= 0.28;
        col.fortressDome.rotation.y = this.elapsed * 1.25;
        if (lt >= 0.28 && st.fxStep === 0) {
          st.fxStep = 1;
          spawnFx(createFrancisSkillVfx('colossusFortress', 3.4), bx, bz, yaw, 0.48, 0.55, 1.15);
          this.vfxEngine.emitShockwave(bx, bz, 0xfbbf24, 3.6, 0.38);
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          skillKind: lt < 0.5 ? 'estacaDeGelo' : null,
          skillProgress: lt < 0.5 ? skP : null,
          fortalezaActive: lt >= 0.5,
        });
      } else if (id === 'col_e') {
        const lt = nextCycle(1.4);
        const skP = lt < 0.8 ? lt / 0.8 : null;
        if (Math.floor(lt * 6) > st.fxStep && lt < 0.72) {
          st.fxStep = Math.floor(lt * 6);
          this.vfxEngine.emitPuff(bx - fwdX * 0.4, 0.15, bz - fwdZ * 0.4, 0x78716c, 0.55, 1.35, 0.32);
          spawnFx(createFrancisSkillVfx('tectonicGroundCrack'), bx, bz, yaw, 0.45, 0.85, 1.2);
          this.cameraShakeTimer = 0.14;
          this.cameraShakeAmp = 0.11;
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: t * 5.2,
          runBlend: 0.9,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          skillKind: skP !== null ? 'laminaDeAgua' : null,
          skillProgress: skP,
        });
      } else if (id === 'col_atordoado') {
        if (this.devFrancisPreviewProps) {
          this.devFrancisPreviewProps.rotation.y = yaw + t * 3.0;
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: t,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          colossusStateOverride: 'col_atordoado',
        });
      } else if (id === 'col_enraizado') {
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: t,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          colossusStateOverride: 'col_enraizado',
        });
      } else if (id === 'col_suprimido') {
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: t,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          colossusStateOverride: 'col_suprimido',
        });
      } else if (id === 'col_morte') {
        const lt = nextCycle(2.4);
        const blocks = this.devFrancisPreviewProps?.getObjectByName('colossusDeathBlocks');
        if (blocks) blocks.visible = lt >= 1.1;
        if (lt >= 1.05 && st.fxStep === 0) {
          st.fxStep = 1;
          this.vfxEngine.emitShockwave(bx, bz, 0x78716c, 4.2, 0.45);
          this.spawnBurst(bx, 1.0, bz, 0x78716c, 22);
          this.spawnBurst(bx, 1.2, bz, 0xf59e0b, 10);
          this.cameraShakeTimer = 0.28;
          this.cameraShakeAmp = 0.16;
        }
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: lt,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          colossusStateOverride: 'col_morte',
        });
      }
      return;
    }

    if (this.devFrancisPreviewProps) {
      this.devFrancisPreviewProps.position.set(bx, 0, bz);
      this.devFrancisPreviewProps.rotation.y = yaw;
    }

    if (id === 'caminhar') {
      const lt = nextCycle(0.68);
      if (lt >= 0.3 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitPuff(bx, 0.08, bz, 0xa8a29e, 0.25, 0.58, 0.3);
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: t * 5.2,
        runBlend: 0.45,
        turnLean: 0,
        breathPulse: Math.sin(t * 2),
        attackProgress: null,
        comboStep: 0,
        isWalking: true,
        francisStateOverride: 'caminhar',
      });
    } else if (id === 'correr') {
      const lt = nextCycle(0.32);
      if (lt >= 0.12 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitPuff(bx - fwdX * 0.2, 0.08, bz - fwdZ * 0.2, 0xa8a29e, 0.36, 0.82, 0.3);
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: t * 9.8,
        runBlend: 1,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        francisStateOverride: 'correr',
      });
    } else if (id === 'ataque') {
      const lt = nextCycle(1.05);
      const attP = lt < 0.72 ? lt / 0.72 : null;
      if (lt >= 0.36 && st.fxStep === 0) {
        st.fxStep = 1;
        const hx = bx + fwdX * 1.45;
        const hz = bz + fwdZ * 1.45;
        spawnFx(
          createMeleeEffectMesh('hammer', { comboStep: (st.cycle % 2) + 1, reach: 2.3 }),
          bx,
          bz,
          yaw,
          0.26,
          0.95,
          1.18,
        );
        this.spawnBurst(hx, 0.85, hz, 0x78716c, 9);
        this.spawnBurst(hx, 0.9, hz, 0xfbbf24, 5);
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: Math.sin(t * 2.2),
        attackProgress: attP,
        comboStep: st.cycle % 2,
      });
    } else if (id === 'q_impacto') {
      const lt = nextCycle(1.45);
      const skP = lt < 0.78 ? lt / 0.78 : null;
      if (lt >= 0.48 && st.fxStep === 0) {
        st.fxStep = 1;
        const ix = bx + fwdX * 1.65;
        const iz = bz + fwdZ * 1.65;
        spawnFx(createFrancisSkillVfx('seismicCone', 4.5), bx, bz, yaw, 0.5, 0.45, 1.08);
        this.vfxEngine.emitShockwave(ix, iz, 0xf59e0b, 4.2, 0.4);
        this.spawnBurst(ix, 0.75, iz, 0x78716c, 16);
        this.spawnBurst(ix, 0.9, iz, 0xfbbf24, 12);
        this.cameraShakeTimer = 0.24;
        this.cameraShakeAmp = 0.14;
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: Math.sin(t * 2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'bolaDeFogo' : null,
        skillProgress: skP,
      });
    } else if (id === 'w_pele') {
      const lt = nextCycle(2.2);
      const skP = lt < 0.55 ? lt / 0.55 : null;
      if (lt >= 0.22 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitShockwave(bx, bz, 0xfbbf24, 2.6, 0.35);
        this.spawnBurst(bx, 1.25, bz, 0xfef08a, 14);
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: Math.sin(t * 2.2),
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'estacaDeGelo' : null,
        skillProgress: skP,
        mountainSkinActive: lt >= 0.5,
      });
    } else if (id === 'e_investida') {
      const lt = nextCycle(1.35);
      const skP = lt < 0.78 ? lt / 0.78 : null;
      if (Math.floor(lt * 8) > st.fxStep && lt < 0.72) {
        st.fxStep = Math.floor(lt * 8);
        spawnFx(createFrancisSkillVfx('tectonicGroundCrack'), bx, bz, yaw, 0.4, 0.85, 1.05);
        this.vfxEngine.emitPuff(bx - fwdX * 0.5, 0.12, bz - fwdZ * 0.5, 0x78716c, 0.42, 0.95, 0.26);
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: t * 8,
        runBlend: 0.9,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        skillKind: skP !== null ? 'laminaDeAgua' : null,
        skillProgress: skP,
      });
    } else if (id === 'r_colosso') {
      const lt = nextCycle(4.2);
      const col = this.devColossusRig;
      if (col) {
        const cx = bx + fwdX * 3.2;
        const cz = bz + fwdZ * 3.2;
        col.group.position.set(cx, 0, cz);
        col.group.rotation.y = yaw;
        col.auraRing.rotation.z = this.elapsed * 0.85;
        const awakenP = lt < 1.15 ? 0 : lt < 2.65 ? (lt - 1.15) / 1.5 : 1;
        col.group.visible = lt >= 1.15;
        applyFrancisColossusCombatAnimation(col.parts, {
          elapsed: this.elapsed,
          walkPhase: 0,
          runBlend: 0,
          turnLean: 0,
          attackProgress: null,
          comboStep: 0,
          awakenProgress: awakenP < 1 ? awakenP : null,
        });
        if (lt >= 1.15) {
          this.updateColossusLinkBeam('dev_preview', this.playerRig, col, dt);
        }
      }
      if (lt >= 0.4 && st.fxStep === 0) {
        st.fxStep = 1;
        this.vfxEngine.emitShockwave(bx, bz, 0xf59e0b, 2.8, 0.4);
      }
      if (lt >= 1.15 && st.fxStep === 1) {
        st.fxStep = 2;
        const cx = bx + fwdX * 3.2;
        const cz = bz + fwdZ * 3.2;
        spawnFx(createFrancisSkillVfx('colossusAwaken', 3.4), cx, cz, yaw, 0.72, 0.4, 1.2);
        this.vfxEngine.emitShockwave(cx, cz, 0xfbbf24, 4.4, 0.52);
        this.vfxEngine.emitRisingSpiral(cx, 0.2, cz, 0xf59e0b, 22, 1.6);
        this.cameraShakeTimer = 0.45;
        this.cameraShakeAmp = 0.2;
      }
      const castP = lt < 1.1 ? lt / 1.1 : null;
      applyFrancisCombatAnimation(fp, {
        elapsed: this.elapsed,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        skillKind: castP !== null ? 'chuvaDePedras' : null,
        skillProgress: castP,
        francisChannelingColossus: lt >= 1.1,
      });
    } else if (id === 'retorno') {
      const lt = nextCycle(3.2);
      const p = lt / 3.2;
      const slamIdx = Math.floor((p / 0.6) * 3);
      if (p < 0.6 && ((p / 0.6) * 3) % 1 >= 0.55 && slamIdx >= st.fxStep && st.fxStep < 3) {
        st.fxStep = slamIdx + 1;
        this.vfxEngine.emitShockwave(bx, bz, 0xfbbf24, 2.2, 0.34);
        this.spawnBurst(bx, 0.35, bz, 0xfef08a, 10);
      }
      const plat = this.devFrancisPreviewProps?.getObjectByName('previewReturnPlatform');
      if (plat) {
        const riseT = p >= 0.6 ? Math.max(0, (p - 0.6) / 0.4 - 0.25) / 0.75 : 0;
        const slab = plat.getObjectByName('returnStoneSlab');
        if (slab) {
          slab.position.y = p >= 0.6 ? -0.14 + Math.pow(riseT, 1.3) * 1.18 : -0.14;
        }
      }
      const fade = p >= 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.14) : 1;
      setCharacterDeathOpacity(this.playerRig, fade);
      applyFrancisCombatAnimation(fp, {
        elapsed: lt,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        francisStateOverride: 'retorno',
      });
    } else if (id === 'dancar') {
      if (this.devFrancisPreviewProps) {
        this.devFrancisPreviewProps.rotation.y = yaw + t * 1.2;
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: t,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        francisStateOverride: 'dancar',
      });
    } else if (id === 'atordoado') {
      if (this.devFrancisPreviewProps) {
        this.devFrancisPreviewProps.rotation.y = yaw + t * 3.4;
      }
      applyFrancisCombatAnimation(fp, {
        elapsed: t,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        francisStateOverride: 'atordoado',
      });
    } else if (id === 'enraizado') {
      applyFrancisCombatAnimation(fp, {
        elapsed: t,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        francisStateOverride: 'enraizado',
      });
    } else if (id === 'suprimido') {
      applyFrancisCombatAnimation(fp, {
        elapsed: t,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
        francisStateOverride: 'suprimido',
      });
    } else if (id === 'morte') {
      const lt = nextCycle(2.4);
      const p = Math.min(1, lt / 1.65);
      if (p >= 0.72 && st.fxStep === 0) {
        st.fxStep = 1;
        this.spawnBurst(bx, 0.45, bz, 0x78716c, 16);
        this.spawnBurst(bx, 0.4, bz, 0x57534e, 12);
      }
      const fade = applyHeroDeathPose(this.playerRig, 'francis', p, dt);
      setCharacterDeathOpacity(this.playerRig, lt >= 1.65 ? 0 : fade);
    } else if (id === 'renascer') {
      const lt = nextCycle(2.55);
      const p = Math.min(1, lt / 2.25);
      if (this.devFrancisPreviewProps) {
        for (let i = 0; i < 10; i++) {
          const stMesh = this.devFrancisPreviewProps.getObjectByName(`rebirthStone_${i}`);
          if (stMesh) {
            const gather = THREE.MathUtils.clamp(p / 0.55, 0, 1);
            const a = (i / 10) * Math.PI * 2 + t * 2.5;
            stMesh.visible = p < 0.72;
            const r = THREE.MathUtils.lerp(1.25, 0.25, gather);
            stMesh.position.set(
              Math.cos(a) * r,
              0.25 + ((i % 4) * 0.35 + Math.sin(t * 4 + i) * 0.14),
              Math.sin(a) * r,
            );
          }
        }
      }
      if (p >= 0.84 && st.fxStep === 0) {
        st.fxStep = 1;
        const sx = bx + fwdX * 1.1;
        const sz = bz + fwdZ * 1.1;
        this.vfxEngine.emitShockwave(sx, sz, 0xfbbf24, 3.0, 0.4);
        this.spawnBurst(sx, 0.35, sz, 0x78716c, 14);
        this.cameraShakeTimer = 0.2;
        this.cameraShakeAmp = 0.12;
      }
      const alpha = applyFrancisRebirthPose(this.playerRig, p, t);
      setCharacterDeathOpacity(this.playerRig, alpha);
    }
  }

  public togglePvaDebug(): boolean {
    return this.setPvaDebugEnabled(!this.pvaDebugEnabled);
  }

  public setPvaDebugEnabled(enabled: boolean): boolean {
    this.pvaDebugEnabled = enabled;
    this.pvaDebugger.setEnabled(enabled);
    if (enabled) {
      const coords = this.getLocalCoords();
      this.pvaInspectedAgentId = this.pvaEngine.findNearestAgentId(coords.x, coords.z);
    }
    this.emitHud(this.world.getHudSnapshot());
    this.callbacks.onNotification(
      enabled
        ? 'Modo Depuração PVA ativado (F8 para ocultar).'
        : 'Modo Depuração PVA desativado.',
      'info',
    );
    return enabled;
  }

  public setPvaEnvironmentPreset(phase: PvaDayPhase): void {
    this.dayNightTime = presetToTimeOfDay(phase);
    this.stormOverride = phase === 'storm';
    this.applyDayNightVisuals();
    this.emitHud(this.world.getHudSnapshot());
  }

  public lockNearestPvaAgent(): void {
    const coords = this.getLocalCoords();
    this.pvaInspectedAgentId = this.pvaEngine.findNearestAgentId(coords.x, coords.z);
    this.emitHud(this.world.getHudSnapshot());
  }

  private initPvaWorldAndAgents(): void {
    this.refreshPvaStaticWorld(false, false, false);

    for (const id of NPC_ORDER) {
      const def = NPC_DEFINITIONS[id];
      this.pvaEngine.registerAgent({
        id,
        name: def.name,
        speciesId: id === 'npc_p1' ? 'human_guard' : 'human_mage',
        temperament: id === 'npc_p1' ? 'guardian' : 'scholar',
        faction: 'quest',
        x: def.x,
        y: 0,
        z: def.z,
        bodyYaw: def.yaw,
        eyeHeight: 1.64,
        eyeForwardOffset: 0.23,
      });
    }

    for (const actor of this.cityNpcs) {
      const profileMeta = getCityNpcProfile(actor.spec.id);
      const pvaMeta = resolveCityNpcPvaProfile(actor.spec);
      const scale = actor.spec.visual.scale ?? 1.0;
      this.pvaEngine.registerAgent({
        id: actor.spec.id,
        name: profileMeta.name,
        speciesId: pvaMeta.speciesId,
        temperament: pvaMeta.temperament,
        faction: 'city',
        x: actor.x,
        y: 0,
        z: actor.z,
        bodyYaw: actor.yaw,
        eyeHeight: 1.5 * scale,
        eyeForwardOffset: 0.21 * scale,
        distractionAmount: pvaMeta.distractionAmount,
      });
    }
  }

  private refreshPvaStaticWorld(
    zone2Unlocked: boolean,
    zone3Unlocked: boolean,
    zone4Unlocked: boolean,
  ): void {
    const hash = `${zone2Unlocked ? 1 : 0}${zone3Unlocked ? 1 : 0}${zone4Unlocked ? 1 : 0}`;
    if (hash === this.pvaLastBarrierHash && this.pvaStaticObstacles.length > 0) {
      return;
    }
    this.pvaLastBarrierHash = hash;
    const data = buildStaticWorldPvaData(this.pvaTreePositions, {
      zone2Unlocked,
      zone3Unlocked,
      zone4Unlocked,
    });
    this.pvaStaticObstacles = data.obstacles;
    this.pvaStaticLights = data.lights;
    this.pvaEngine.setObstacles(this.pvaStaticObstacles);
    this.pvaEngine.setConcealmentZones(data.concealmentZones);
    this.pvaEngine.setLights(this.pvaStaticLights);
  }

  private updatePvaPerceptionStep(
    dt: number,
    playerX: number,
    playerZ: number,
    playerYaw: number,
    localChar: CharacterId,
    enemiesList: EnemyState[],
    orbsList: ArcaneOrb[],
    dropsList: GroundDrop[],
    zone2Unlocked: boolean,
    zone3Unlocked: boolean,
    zone4Unlocked: boolean,
  ): void {
    this.refreshPvaStaticWorld(zone2Unlocked, zone3Unlocked, zone4Unlocked);

    const safeDt = Math.max(0.008, dt);
    const pvx = dt > 0.001 ? (playerX - this.pvaLastPlayerX) / safeDt : 0;
    const pvz = dt > 0.001 ? (playerZ - this.pvaLastPlayerZ) / safeDt : 0;
    this.pvaLastPlayerX = playerX;
    this.pvaLastPlayerZ = playerZ;

    // 1. Atualiza objetos percebíveis do mundo
    const objs = this.pvaObjectsScratch;
    objs.length = 0;

    if (this.playing && this.localDeathCamTimer <= 0) {
      objs.push({
        id: 'local_player',
        displayName: CHARACTERS[localChar].name,
        category: 'player',
        lookalikeGroup: 'traveler',
        x: playerX,
        y: 0,
        z: playerZ,
        vx: pvx,
        vy: 0,
        vz: pvz,
        width: 0.72,
        height: 1.85,
        depth: 0.72,
        luminosity: localChar === 'ariana' ? 0.22 : 0.06,
        contrast: 0.96,
        camouflage: 0.04,
        isFriendly: true,
        isThreat: false,
        equipmentSummary: CHARACTERS[localChar].role,
      });
    }

    for (const [rid, entry] of this.remotePlayerRigs.entries()) {
      objs.push({
        id: `remote_${rid}`,
        displayName: CHARACTERS[entry.character].name,
        category: 'player',
        lookalikeGroup: 'traveler',
        x: entry.rig.group.position.x,
        y: 0,
        z: entry.rig.group.position.z,
        vx: 0,
        vy: 0,
        vz: 0,
        width: 0.72,
        height: 1.85,
        depth: 0.72,
        luminosity: 0.1,
        contrast: 0.95,
        camouflage: 0.04,
        isFriendly: true,
        equipmentSummary: CHARACTERS[entry.character].role,
      });
    }

    for (let i = 0; i < enemiesList.length; i++) {
      const e = enemiesList[i];
      const isGiant =
        e.kind === 'TitaClareira' ||
        e.kind === 'ColossoCarmesim' ||
        e.kind === 'MonarcaAbissal' ||
        e.kind === 'SenhorObsidiana';
      const isGlowing =
        e.kind === 'EspectroAmetista' ||
        e.kind === 'SentinelaRunica' ||
        e.kind === 'MonarcaAbissal';
      objs.push({
        id: `enemy_${e.id}`,
        displayName: getEnemyDisplayName(e.kind),
        category: isGiant || e.kind === 'AranhaAbissal' ? 'predator' : 'creature',
        lookalikeGroup:
          e.kind === 'SlimeMusgo'
            ? 'slime'
            : e.kind === 'EspectroAmetista'
              ? 'specter'
              : 'golem',
        x: e.x,
        y: 0,
        z: e.z,
        vx: 0,
        vy: 0,
        vz: 0,
        width: isGiant ? 2.1 : 1.0,
        height: isGiant ? 3.5 : e.kind === 'SlimeMusgo' ? 0.9 : 1.75,
        depth: isGiant ? 2.1 : 1.0,
        luminosity: isGlowing ? 0.65 : e.isBoss ? 0.35 : 0.08,
        contrast: 1.02,
        camouflage: e.kind === 'SlimeMusgo' ? 0.25 : 0.05,
        isThreat: true,
        isFriendly: false,
      });
    }

    for (let i = 0; i < dropsList.length; i++) {
      const d = dropsList[i];
      objs.push({
        id: `drop_${d.id}`,
        displayName: DROP_META[d.kind].label,
        category: 'drop',
        x: d.x,
        y: 0,
        z: d.z,
        vx: 0,
        vy: 0,
        vz: 0,
        width: 0.42,
        height: 0.72,
        depth: 0.42,
        luminosity: 0.55,
        contrast: 1.05,
        camouflage: 0,
      });
    }

    this.pvaEngine.syncObjects(objs);

    // 2. Luzes dinâmicas (luzes estáticas + orbes arcanos ativos no ar)
    const lights = this.pvaLightsScratch;
    lights.length = 0;
    for (let i = 0; i < this.pvaStaticLights.length; i++) {
      lights.push(this.pvaStaticLights[i]);
    }
    const maxOrbLights = Math.min(4, orbsList.length);
    for (let i = 0; i < maxOrbLights; i++) {
      const orb = orbsList[i];
      lights.push({
        id: `orb_light_${orb.id}`,
        x: orb.x,
        y: Math.max(0.8, orb.y),
        z: orb.z,
        intensity: orb.kind === 'fireball' ? 1.15 : 0.78,
        radius: 9.5,
        castOcclusion: true,
        active: true,
      });
    }
    this.pvaEngine.setLights(lights);

    // 3. Sincroniza posição e orientação real de cabeça/olhar dos agentes antes da avaliação visual
    for (let i = 0; i < this.cityNpcs.length; i++) {
      const actor = this.cityNpcs[i];
      if (actor.atHomeInside || actor.accompaniedInside) continue;
      this.pvaEngine.updateAgentTransform({
        id: actor.spec.id,
        x: actor.x,
        y: 0,
        z: actor.z,
        bodyYaw: actor.yaw,
        headYaw: actor.lookYaw,
        headPitch: -actor.lookPitch,
      });
    }
    for (let i = 0; i < NPC_ORDER.length; i++) {
      const id = NPC_ORDER[i];
      const def = NPC_DEFINITIONS[id];
      const rig = this.npcRigs.get(id);
      this.pvaEngine.updateAgentTransform({
        id,
        x: def.x,
        y: 0,
        z: def.z,
        bodyYaw: rig ? rig.group.rotation.y : def.yaw,
        headYaw: this.npcHeadLookYaw.get(id) ?? 0,
        headPitch: 0,
      });
    }

    // 4. Passo adaptativo do motor PVA
    this.pvaEngine.step(dt, { focalX: playerX, focalZ: playerZ });

    // 5. Atualiza respostas comportamentais e visuais dos NPCs (sem acesso onisciente)
    for (let i = 0; i < this.cityNpcs.length; i++) {
      const actor = this.cityNpcs[i];
      if (actor.atHomeInside || actor.accompaniedInside) continue;
      const look = this.pvaEngine.getAgentRelativeLookOffsets(actor.spec.id);
      if (look) {
        actor.pvaFocusYaw = look.relYaw;
        actor.pvaFocusPitch = look.relPitch;
        actor.pvaWantsStop = look.wantsStop;
      }
      const behavior = this.pvaEngine.getAgentBehavior(actor.spec.id);
      if (
        behavior &&
        behavior.intent === 'combat_alert' &&
        behavior.targetId &&
        behavior.alertShareRadius > 0
      ) {
        this.pvaEngine.triggerVocalAlert(
          actor.spec.id,
          behavior.targetId,
          behavior.alertShareRadius,
        );
      }
    }

    // Se depuração estiver ativa, atualiza visualizador 3D com o NPC inspecionado
    if (this.pvaDebugEnabled) {
      if (!this.pvaInspectedAgentId) {
        this.pvaInspectedAgentId = this.pvaEngine.findNearestAgentId(
          playerX,
          playerZ,
        );
      } else {
        // Mantém seleção dinâmica no NPC mais próximo quando o jogador anda bastante
        const nearest = this.pvaEngine.findNearestAgentId(playerX, playerZ);
        if (nearest) this.pvaInspectedAgentId = nearest;
      }
      const snap = this.pvaInspectedAgentId
        ? this.pvaEngine.getAgentSnapshot(this.pvaInspectedAgentId)
        : null;
      this.pvaDebugger.update(snap);
    }
    void playerYaw;
  }

  public interactWithNpc(npcId?: NpcId): 'accepted' | 'completed' | null {
    if (!this.playing) return null;
    soundEngine.unlock();
    if (this.mode === 'crossplay' && this.crossplayClient) {
      this.crossplayClient.sendNpcInteract(npcId);
      return null;
    }
    const res = this.world.interactWithNpc(npcId);
    if (res) {
      this.handleEvents(this.world.events);
      this.emitHud(this.world.getHudSnapshot());
    }
    return res;
  }

  public performCityNpcService(cityNpcId: string): {
    ok: boolean;
    action?: 'open_upgrades' | 'open_skills';
    feedback?: string;
  } {
    if (!this.playing) return { ok: false };
    soundEngine.unlock();
    const profile = getCityNpcProfile(cityNpcId);
    const svc = profile.service;
    if (!svc) return { ok: false };

    if (svc.kind === 'open_upgrades') {
      soundEngine.playUpgrade();
      return { ok: true, action: 'open_upgrades' };
    }
    if (svc.kind === 'open_skills') {
      soundEngine.playUpgrade();
      return { ok: true, action: 'open_skills' };
    }

    const coords = this.getLocalCoords();
    if (svc.kind === 'sell_drops') {
      if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
        const me = this.remoteState.players.find(
          (p) => p.id === this.remoteLocalPlayerId,
        );
        if (!me || me.carriedDrops.length === 0) {
          this.callbacks.onNotification(
            'Sua mochila está vazia! Colete drops antes de negociar.',
            'info',
          );
          return {
            ok: false,
            feedback: 'Sua mochila está vazia no momento. Traga drops das batalhas para vender!',
          };
        }
        this.crossplayClient.sendCityNpcSell();
        soundEngine.playSell();
        this.spawnBurst(coords.x, 1.3, coords.z, 0xfbbf24, 16);
        return {
          ok: true,
          feedback: 'Negócio fechado! Seus drops foram convertidos em ouro!',
        };
      }

      const sold = this.world.sellCarriedDropsAtMarket();
      if (!sold) {
        this.callbacks.onNotification(
          'Sua mochila está vazia! Colete drops antes de negociar.',
          'info',
        );
        return {
          ok: false,
          feedback: 'Sua mochila está vazia no momento. Traga drops das batalhas para vender!',
        };
      }
      this.handleEvents(this.world.events);
      this.spawnBurst(coords.x, 1.3, coords.z, 0xfbbf24, 16);
      this.emitHud(this.world.getHudSnapshot());
      return {
        ok: true,
        feedback: `Excelente negócio! Comprei ${sold.count} drop${sold.count > 1 ? 's' : ''} por +${sold.goldEarned} de ouro!`,
      };
    }

    const serviceKind: 'heal' | 'cooldowns' | 'wish' =
      svc.kind === 'heal_arcane'
        ? 'cooldowns'
        : svc.kind === 'fountain_wish'
          ? 'wish'
          : 'heal';

    const buffId: CityBuffId =
      serviceKind === 'wish'
        ? 'fonte'
        : serviceKind === 'cooldowns'
          ? 'arcano'
          : svc.goldCost > 0
            ? 'taverna'
            : svc.healAmount > 0
              ? 'padaria'
              : 'templo';
    const buffMeta = CITY_BUFF_META[buffId];

    if (this.mode === 'crossplay' && this.crossplayClient && this.remoteState) {
      const me = this.remoteState.players.find(
        (p) => p.id === this.remoteLocalPlayerId,
      );
      if (!me) return { ok: false };
      if (me.gold < svc.goldCost) {
        this.callbacks.onNotification(
          `São necessários ${svc.goldCost} de ouro.`,
          'warn',
        );
        return {
          ok: false,
          feedback: `Você precisa de ${svc.goldCost} de ouro para isso.`,
        };
      }
      const needsHeal = me.hp < me.maxHp;
      const cds = me.bielSkillCooldowns;
      const hasCd =
        me.returnCooldown > 0 ||
        (me.dashCooldown ?? 0) > 0 ||
        Boolean(
          cds &&
            (cds.bolaDeFogo > 0 ||
              cds.estacaDeGelo > 0 ||
              cds.laminaDeAgua > 0 ||
              cds.chuvaDePedras > 0),
        );
      const existingBuff = me.activeBuffs?.find((b) => b.id === buffId);
      const buffNeedsRefresh =
        !existingBuff || existingBuff.remaining <= buffMeta.duration * 0.8;

      if (serviceKind === 'heal' && !needsHeal && !buffNeedsRefresh) {
        this.callbacks.onNotification(
          `Vida cheia e ${buffMeta.label} já ativo!`,
          'info',
        );
        return {
          ok: false,
          feedback: `Sua vida está cheia e o efeito ${buffMeta.label} acabou de ser aplicado!`,
        };
      }
      if (serviceKind === 'cooldowns' && !needsHeal && !hasCd && !buffNeedsRefresh) {
        this.callbacks.onNotification(
          `Vida cheia, recargas prontas e ${buffMeta.label} já ativo!`,
          'info',
        );
        return {
          ok: false,
          feedback: `Sua vida, magias e ${buffMeta.label} já estão no máximo!`,
        };
      }
      if (serviceKind === 'wish' && !needsHeal && !buffNeedsRefresh) {
        this.callbacks.onNotification(
          `Vida cheia e ${buffMeta.label} já ativo!`,
          'info',
        );
        return {
          ok: false,
          feedback: `O efeito ${buffMeta.label} já está quase completo!`,
        };
      }
      this.crossplayClient.sendCityNpcService(
        serviceKind,
        svc.healAmount,
        svc.goldCost,
        buffId,
      );
      if (serviceKind === 'wish') {
        soundEngine.playPickup();
        this.spawnBurst(0, 1.0, -225, 0x38bdf8, 22);
        this.spawnBurst(coords.x, 1.2, coords.z, 0xfbbf24, 14);
        this.callbacks.onNotification(
          `${buffMeta.label} ativo (${buffMeta.duration}s): ${buffMeta.description}`,
          'gold',
        );
        return {
          ok: true,
          feedback: `Plim! Sua moeda brilhou nas águas e concedeu ${buffMeta.label} (${buffMeta.description})!`,
        };
      }
      soundEngine.playUpgrade();
      this.spawnBurst(coords.x, 1.2, coords.z, 0x34d399, 18);
      this.callbacks.onNotification(
        `${buffMeta.label} ativo (${buffMeta.duration}s): ${buffMeta.description}`,
        'unlock',
      );
      return {
        ok: true,
        feedback:
          serviceKind === 'cooldowns'
            ? `Sinta o vigor do elixir: vida cheia, recargas zeradas e ${buffMeta.label} por ${buffMeta.duration}s!`
            : `Revigorado! Você recebeu ${buffMeta.label} (${buffMeta.description}) por ${buffMeta.duration}s!`,
      };
    }

    const res = this.world.applyCityNpcService(
      serviceKind,
      svc.healAmount,
      svc.goldCost,
      buffId,
    );
    if (!res.ok) {
      if (res.reason === 'no_gold') {
        this.callbacks.onNotification(
          `São necessários ${svc.goldCost} de ouro.`,
          'warn',
        );
        return {
          ok: false,
          feedback: `Você precisa de ${svc.goldCost} de ouro para este serviço.`,
        };
      }
      if (res.reason === 'already_full') {
        const msg =
          serviceKind === 'cooldowns'
            ? `Vida, recargas e ${buffMeta.label} já estão no máximo!`
            : `Vida cheia e ${buffMeta.label} já ativo!`;
        this.callbacks.onNotification(msg, 'info');
        return { ok: false, feedback: msg };
      }
      return { ok: false };
    }

    this.handleEvents(this.world.events);
    if (serviceKind === 'wish') {
      soundEngine.playPickup();
      this.spawnBurst(0, 1.0, -225, 0x38bdf8, 22);
      this.spawnBurst(coords.x, 1.2, coords.z, 0xfbbf24, 14);
      this.emitHud(this.world.getHudSnapshot());
      return {
        ok: true,
        feedback:
          res.healed > 0
            ? `Plim! As águas curaram +${res.healed} de vida e concederam ${buffMeta.label} (${buffMeta.description})!`
            : `Plim! Você recebeu ${buffMeta.label} (${buffMeta.description}) por ${buffMeta.duration}s!`,
      };
    }

    soundEngine.playUpgrade();
    this.spawnBurst(
      coords.x,
      1.2,
      coords.z,
      serviceKind === 'cooldowns' ? 0x38bdf8 : 0x34d399,
      18,
    );
    this.emitHud(this.world.getHudSnapshot());
    return {
      ok: true,
      feedback:
        serviceKind === 'cooldowns'
          ? `Elixir aplicado! Vida cheia, recargas zeradas e ${buffMeta.label} por ${buffMeta.duration}s!`
          : res.healed > 0
            ? `Pronto! +${res.healed} de vida e ${buffMeta.label} (${buffMeta.description}) por ${buffMeta.duration}s!`
            : `Pronto! ${buffMeta.label} (${buffMeta.description}) ativo por ${buffMeta.duration}s!`,
    };
  }

  public tryContextInteract(): void {
    soundEngine.unlock();
    if (this.activeInterior) {
      let bestIndoorNpc: CityNpcActor | null = null;
      let bestIndoorDist = CITY_NPC_INTERACT_RADIUS;
      for (let i = 0; i < this.activeInterior.npcs.length; i++) {
        const actor = this.activeInterior.npcs[i];
        if (!actor.rig.group.visible) continue;
        const d = Math.hypot(
          this.interiorPlayer.x - actor.x,
          this.interiorPlayer.z - actor.z,
        );
        if (d <= bestIndoorDist) {
          bestIndoorDist = d;
          bestIndoorNpc = actor;
        }
      }
      const distExit = Math.hypot(
        this.interiorPlayer.x - this.activeInterior.exitDoorX,
        this.interiorPlayer.z - this.activeInterior.exitDoorZ,
      );
      if (bestIndoorNpc && (distExit > 2.35 || bestIndoorDist <= distExit)) {
        this.callbacks.onCityNpcInteract?.(bestIndoorNpc.spec.id);
        return;
      }
      if (distExit <= 2.35) {
        this.exitBuildingInterior();
      }
      return;
    }

    const coords = this.getLocalCoords();
    const zone2Unlocked =
      this.mode === 'crossplay' && this.remoteState
        ? this.remoteState.zone2Unlocked
        : this.world.zone2Unlocked;
    const zone3Unlocked =
      this.mode === 'crossplay' && this.remoteState
        ? this.remoteState.zone3Unlocked
        : this.world.zone3Unlocked;
    const zone4Unlocked =
      this.mode === 'crossplay' && this.remoteState
        ? Boolean(this.remoteState.zone4Unlocked)
        : this.world.zone4Unlocked;
    const nearBarrier =
      !zone2Unlocked &&
      coords.z <= -16.0 &&
      coords.z >= -25.0 &&
      Math.abs(coords.x) <= 7.5;
    if (nearBarrier) {
      this.unlockZone2();
      return;
    }
    const nearBarrier3 =
      zone2Unlocked &&
      !zone3Unlocked &&
      coords.z <= -80.5 &&
      coords.z >= -90.0 &&
      Math.abs(coords.x) <= 8.0;
    if (nearBarrier3) {
      this.unlockZone3();
      return;
    }
    const nearBarrier4 =
      zone3Unlocked &&
      !zone4Unlocked &&
      coords.z <= -175.0 &&
      coords.z >= -184.5 &&
      Math.abs(coords.x) <= 8.5;
    if (nearBarrier4) {
      this.unlockZone4();
      return;
    }

    let bestNpcId: NpcId | null = null;
    let bestNpcDist = NPC_INTERACT_RADIUS;
    for (const id of NPC_ORDER) {
      const def = NPC_DEFINITIONS[id];
      const d = Math.hypot(coords.x - def.x, coords.z - def.z);
      if (d <= bestNpcDist) {
        bestNpcDist = d;
        bestNpcId = id;
      }
    }
    if (bestNpcId) {
      if (this.callbacks.onNpcInteract) {
        this.callbacks.onNpcInteract(bestNpcId);
      } else {
        this.interactWithNpc(bestNpcId);
      }
      return;
    }

    if (this.activeSewer) {
      const sewerChest =
        this.mode === 'crossplay' && this.remoteState
          ? (() => {
              let best: ChestState | null = null;
              let bestDist = 2.65;
              for (const chest of this.remoteState.chests ?? []) {
                if (!chest.inSewer) continue;
                const d = Math.hypot(coords.x - chest.x, coords.z - chest.z);
                if (d <= bestDist) {
                  bestDist = d;
                  best = chest;
                }
              }
              return best;
            })()
          : this.world.getNearbyChest();
      if (sewerChest) {
        if (sewerChest.cooldown <= 0) {
          if (this.mode === 'crossplay' && this.crossplayClient) {
            this.crossplayClient.sendOpenChest();
          } else {
            this.world.openNearbyChest();
            this.handleEvents(this.world.events);
            this.emitHud(this.world.getHudSnapshot());
          }
        } else {
          this.callbacks.onNotification(
            `Baú recarregando (${sewerChest.cooldown.toFixed(1)}s).`,
            'info',
          );
        }
        return;
      }
      const distExit = Math.hypot(
        coords.x - this.activeSewer.exitLadderX,
        coords.z - this.activeSewer.exitLadderZ,
      );
      if (distExit <= 2.55) {
        this.exitSewer();
      }
      return;
    }

    const nearDoor = findNearestBuildingDoor(coords.x, coords.z, 2.55);
    const distDoor = nearDoor
      ? Math.hypot(coords.x - nearDoor.doorX, coords.z - nearDoor.doorZ)
      : Infinity;

    const nearSewer = isNearCitySewerEntrance(coords.x, coords.z);
    const distSewer = nearSewer
      ? Math.hypot(
          coords.x - CITY_SEWER_ENTRANCE.x,
          coords.z - CITY_SEWER_ENTRANCE.z,
        )
      : Infinity;

    let bestCityNpcId: string | null = null;
    let bestCityDist = CITY_NPC_INTERACT_RADIUS;
    if (coords.z <= -185.0 && this.cityNpcs.length > 0) {
      for (let i = 0; i < this.cityNpcs.length; i++) {
        const actor = this.cityNpcs[i];
        if (actor.atHomeInside || actor.accompaniedInside) continue;
        const d = Math.hypot(coords.x - actor.x, coords.z - actor.z);
        if (d <= bestCityDist) {
          bestCityDist = d;
          bestCityNpcId = actor.spec.id;
        }
      }
    }

    if (
      nearSewer &&
      distSewer <= distDoor &&
      (!bestCityNpcId || distSewer <= bestCityDist + 0.35)
    ) {
      this.enterSewer();
      return;
    }

    if (nearDoor && (!bestCityNpcId || distDoor <= bestCityDist + 0.35)) {
      this.enterBuildingDoor(nearDoor.id);
      return;
    }

    if (bestCityNpcId) {
      this.callbacks.onCityNpcInteract?.(bestCityNpcId);
      return;
    }

    const nearbyChest =
      this.mode === 'crossplay' && this.remoteState
        ? (() => {
            let best: ChestState | null = null;
            let bestDist = 2.65;
            for (const chest of this.remoteState.chests ?? []) {
              if (chest.inSewer) continue;
              const d = Math.hypot(coords.x - chest.x, coords.z - chest.z);
              if (d <= bestDist) {
                bestDist = d;
                best = chest;
              }
            }
            return best;
          })()
        : this.world.getNearbyChest();
    if (nearbyChest) {
      if (nearbyChest.cooldown <= 0) {
        if (this.mode === 'crossplay' && this.crossplayClient) {
          this.crossplayClient.sendOpenChest();
        } else {
          this.world.openNearbyChest();
          this.handleEvents(this.world.events);
          this.emitHud(this.world.getHudSnapshot());
        }
      } else {
        this.callbacks.onNotification(
          `Baú recarregando (${nearbyChest.cooldown.toFixed(1)}s).`,
          'info',
        );
      }
      return;
    }

    const distAltar = Math.hypot(
      coords.x - ALTAR_POS.x,
      coords.z - ALTAR_POS.z,
    );
    const nearAltar = distAltar <= ALTAR_RADIUS + 1.2;
    const distCityAltar = Math.hypot(
      coords.x - CITY_ALTAR_POS.x,
      coords.z - CITY_ALTAR_POS.z,
    );
    const nearCityAltar = distCityAltar <= CITY_ALTAR_RADIUS + 1.2;
    if (nearCityAltar) {
      this.interactWithCitySanctuary();
    }
    this.callbacks.onInteract?.(nearAltar, nearCityAltar);
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
  ): void {
    this.vfxEngine.emitBurst(x, y, z, colorHex, count);
  }

  private handleEvents(events: GameEvent[]): void {
    const isMine = (pid?: string) =>
      this.mode === 'solo' || !pid || pid === this.remoteLocalPlayerId;

    for (const ev of events) {
      switch (ev.type) {
        case 'BasicAttack': {
          const isTaigaTiger =
            ev.character === 'taiga' &&
            (isMine(ev.playerId)
              ? Boolean(
                  this.mode === 'crossplay'
                    ? this.remoteState?.players.find(
                        (p) => p.id === this.remoteLocalPlayerId,
                      )?.taigaTigerForm
                    : this.world.biel.taigaTigerForm,
                )
              : Boolean(
                  ev.playerId &&
                    this.remoteState?.players.find((p) => p.id === ev.playerId)
                      ?.taigaTigerForm,
                ));
          if (isMine(ev.playerId)) {
            soundEngine.playAttack(ev.character, ev.comboStep ?? 1, isTaigaTiger);
            this.localPlayerMotion.martinsEmpoweredForm = null;
            this.triggerPlayerAttackAnim(this.localPlayerMotion, ev.character);
            if (ev.character === 'martins' && ev.comboStep) {
              this.localPlayerMotion.comboStep = (ev.comboStep - 1) % 3;
            }
            this.localPlayerMotion.attackLocked = true;
          } else if (ev.playerId) {
            const remoteEntry = this.remotePlayerRigs.get(ev.playerId);
            if (remoteEntry) {
              remoteEntry.motion.martinsEmpoweredForm = null;
              this.triggerPlayerAttackAnim(remoteEntry.motion, ev.character);
              if (ev.character === 'martins' && ev.comboStep) {
                remoteEntry.motion.comboStep = (ev.comboStep - 1) % 3;
              }
              remoteEntry.motion.attackLocked = true;
            }
          }
          if (ev.character === 'francis' && Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const hx = ev.x + Math.sin(ev.yaw) * 1.45;
            const hz = ev.z + Math.cos(ev.yaw) * 1.45;
            this.spawnBurst(hx, 0.72, hz, 0x78716c, 8);
            this.spawnBurst(hx, 0.78, hz, 0xfbbf24, 4);
          } else if (ev.character === 'taiga' && Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const hx = ev.x + Math.sin(ev.yaw) * 1.35;
            const hz = ev.z + Math.cos(ev.yaw) * 1.35;
            this.spawnBurst(hx, 0.9, hz, isTaigaTiger ? 0xfbbf24 : 0xf97316, isTaigaTiger ? 7 : 9);
          }
          break;
        }
        case 'HeroDash':
          if (isMine(ev.playerId)) {
            soundEngine.playDash();
          }
          break;
        case 'EnemyTelegraphImpact':
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            soundEngine.playEnemyAttackImpact();
            const impactColor =
              ev.kind === 'void_rupture'
                ? 0xc084fc
                : ev.kind === 'abyssal_nova'
                  ? 0xf43f5e
                  : 0xf59e0b;
            const shock = createBielSkillVfx(
              ev.kind === 'void_rupture' || ev.kind === 'abyssal_nova'
                ? 'fireExplosion'
                : 'rockShockwave',
              Math.max(1.8, ev.radius * 0.85),
            );
            shock.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(shock);
            this.meleeVfx.push({
              group: shock,
              life: 0.3,
              maxLife: 0.3,
              startScale: 0.45,
              endScale: 1.15,
            });
            this.vfxEngine.emitShockwave(
              ev.x,
              ev.z,
              impactColor,
              ev.radius * 1.12,
              0.38,
            );
            this.vfxEngine.emitBurst(ev.x, 0.7, ev.z, impactColor, 16, {
              speed: 4.5,
              upward: 3.2,
              withPuff: true,
            });
          }
          break;
        case 'BossPhaseChanged':
          soundEngine.playBossPhaseTwo();
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xf43f5e, 3.8, 0.42);
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, 5.6, 0.52);
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xc084fc, 7.2, 0.62);
            this.vfxEngine.emitRisingSpiral(ev.x, 0.3, ev.z, 0xf43f5e, 24, 1.8);
            this.vfxEngine.emitBurst(ev.x, 1.6, ev.z, 0xf43f5e, 28, {
              speed: 5.0,
              upward: 4.0,
              scale: 1.25,
              withPuff: true,
            });
          }
          this.callbacks.onNotification(
            `${ev.name} entrou na Fase 2! Ataques intensificados!`,
            'warn',
          );
          break;
        case 'EndgameBossDefeated':
          soundEngine.playUnlockZone();
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, 5.8, 0.5);
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xa855f7, 7.8, 0.64);
            this.vfxEngine.emitRisingSpiral(ev.x, 0.4, ev.z, 0xfbbf24, 28, 2.0);
            this.vfxEngine.emitBurst(ev.x, 1.5, ev.z, 0xfbbf24, 34, {
              speed: 5.4,
              upward: 4.2,
              scale: 1.3,
              withPuff: true,
            });
          }
          this.callbacks.onNotification(
            `Chefe Ascendido derrotado! ${ev.name} (+${ev.goldEarned} Ouro · Núcleos Arcanos)`,
            'gold',
          );
          break;
        case 'ChestOpened':
          if (isMine(ev.playerId)) {
            soundEngine.playSell();
            this.callbacks.onNotification(
              `Baú aberto! +${ev.goldEarned} Ouro e ${ev.dropsCount} drop${
                ev.dropsCount > 1 ? 's' : ''
              }!`,
              'gold',
            );
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, 2.6, 0.38);
            this.vfxEngine.emitRisingSpiral(ev.x, 0.45, ev.z, 0xfbbf24, 14, 0.85);
            this.spawnBurst(ev.x, 0.85, ev.z, 0xfbbf24, 18);
          }
          break;
        case 'CityBuffApplied':
          if (isMine(ev.playerId)) {
            soundEngine.playUpgrade();
            this.callbacks.onNotification(
              `${ev.buff.label} ativo (${ev.buff.duration}s): ${ev.buff.description}`,
              'unlock',
            );
          }
          break;
        case 'OrbBlocked':
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            if (ev.byBielInk) {
              const inkFx = createBielShowcaseVfx('inkImpact');
              inkFx.position.set(ev.x, 0, ev.z);
              this.combatGroup.add(inkFx);
              this.meleeVfx.push({
                group: inkFx,
                life: 0.34,
                maxLife: 0.34,
                startScale: 0.72,
                endScale: 1.25,
              });
            }
            const orbColor = ev.byBielInk
              ? 0x7dd3fc
              : ev.kind === 'ice_spike'
                ? 0x38bdf8
                : ev.kind === 'water_blade'
                  ? 0x2dd4bf
                  : ev.kind === 'fireball'
                    ? 0xf97316
                    : 0xc084fc;
            this.vfxEngine.emitPuff(ev.x, 1.0, ev.z, orbColor, 0.42, 1.05, 0.2);
            this.vfxEngine.emitBurst(ev.x, 1.0, ev.z, orbColor, 7, {
              speed: 3.1,
              withPuff: false,
            });
          }
          break;
        case 'ReturnUsed':
          if (!this.activeSewer) {
            if (ev.character === 'biel') {
              const libPortal = createBielShowcaseVfx('libraryPortal');
              libPortal.position.set(ev.fromX, 0, ev.fromZ);
              this.combatGroup.add(libPortal);
              this.meleeVfx.push({
                group: libPortal,
                life: 0.58,
                maxLife: 0.58,
                startScale: 0.85,
                endScale: 1.05,
              });
            } else if (ev.character === 'francis') {
              const stonePlat = createFrancisSkillVfx('returnPlatform');
              stonePlat.position.set(ev.fromX, 0, ev.fromZ);
              this.combatGroup.add(stonePlat);
              this.meleeVfx.push({
                group: stonePlat,
                life: 0.65,
                maxLife: 0.65,
                startScale: 0.8,
                endScale: 1.05,
              });
            }
            this.vfxEngine.emitShockwave(ev.fromX, ev.fromZ, 0xfbbf24, 2.8, 0.42);
            this.vfxEngine.emitRisingSpiral(ev.fromX, 0.3, ev.fromZ, 0xfbbf24, 16, 1.0);
            this.vfxEngine.emitShockwave(ev.toX, ev.toZ, 0x38bdf8, 3.2, 0.45);
            this.vfxEngine.emitRisingSpiral(ev.toX, 0.3, ev.toZ, 0x38bdf8, 18, 1.1);
            this.spawnBurst(ev.fromX, 1.1, ev.fromZ, 0xfbbf24, 16);
            this.spawnBurst(ev.toX, 1.1, ev.toZ, 0x38bdf8, 20);
          }
          if (isMine(ev.playerId)) {
            if (this.activeSewer) this.exitSewer(true, true);
            soundEngine.playReturnSkill();
            const atCity = ev.toZ < -150;
            this.callbacks.onNotification(
              atCity
                ? 'Habilidade Retorno ativada: de volta ao Santuário da Cidade!'
                : 'Habilidade Retorno ativada: de volta ao Altar!',
              'gold',
            );
          }
          break;
        case 'EnemyHit':
          soundEngine.playHit();
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            if (ev.byBielInk) {
              const inkFx = createBielShowcaseVfx('inkImpact');
              inkFx.position.set(ev.x, 0, ev.z);
              this.combatGroup.add(inkFx);
              this.meleeVfx.push({
                group: inkFx,
                life: 0.36,
                maxLife: 0.36,
                startScale: 0.72,
                endScale: 1.28,
              });
              this.vfxEngine.emitBurst(ev.x, 1.05, ev.z, 0x7dd3fc, 8, {
                speed: 3.4,
                withPuff: false,
              });
            }
            this.vfxEngine.emitPuff(ev.x, 1.0, ev.z, 0x38bdf8, 0.45, 1.15, 0.22);
            this.vfxEngine.emitBurst(ev.x, 1.0, ev.z, 0x38bdf8, 7, {
              speed: 3.2,
              withPuff: false,
            });
          }
          break;
        case 'BielSkillCast': {
          const isFrancisColossusSkill =
            ev.character === 'francis' &&
            ev.skill !== 'chuvaDePedras' &&
            (isMine(ev.playerId)
              ? Boolean(
                  (this.mode === 'crossplay'
                    ? this.remoteState?.players.find(
                        (p) => p.id === this.remoteLocalPlayerId,
                      )?.francisColossus
                    : this.world.biel.francisColossus
                  )?.active,
                )
              : Boolean(
                  ev.playerId &&
                    this.remoteState?.players.find((p) => p.id === ev.playerId)
                      ?.francisColossus?.active,
                ));

          const isTaigaTigerCast =
            ev.character === 'taiga' &&
            (isMine(ev.playerId)
              ? Boolean(
                  this.mode === 'crossplay'
                    ? this.remoteState?.players.find(
                        (p) => p.id === this.remoteLocalPlayerId,
                      )?.taigaTigerForm
                    : this.world.biel.taigaTigerForm,
                )
              : Boolean(
                  ev.playerId &&
                    this.remoteState?.players.find((p) => p.id === ev.playerId)
                      ?.taigaTigerForm,
                ));

          if (isMine(ev.playerId)) {
            if (!isFrancisColossusSkill) {
              const skipGenericAudio =
                (ev.character === 'martins' &&
                  (ev.skill === 'bolaDeFogo' ||
                    (ev.skill === 'estacaDeGelo' && ev.variant === 'recast'))) ||
                (ev.character === 'taiga' &&
                  (ev.skill === 'bolaDeFogo' ||
                    (ev.skill === 'estacaDeGelo' && (isTaigaTigerCast || ev.variant === 'recast')) ||
                    (ev.skill === 'chuvaDePedras')));
              if (!skipGenericAudio) {
                soundEngine.playBielSkill(ev.skill, ev.character, isTaigaTigerCast);
              }
              if (ev.character !== 'martins' || ev.skill !== 'bolaDeFogo') {
                this.triggerBielSkillAnim(
                  this.localPlayerMotion,
                  ev.skill,
                  ev.variant ?? null,
                );
              }
              if (isTaigaTigerCast && ev.skill === 'chuvaDePedras') {
                this.localPlayerMotion.taigaPredatorPhase = 'pursuit';
                this.localPlayerMotion.taigaPredatorTimer = 0.45;
              }
            }
          } else if (ev.playerId) {
            const remoteEntry = this.remotePlayerRigs.get(ev.playerId);
            if (remoteEntry && !isFrancisColossusSkill) {
              if (ev.character !== 'martins' || ev.skill !== 'bolaDeFogo') {
                this.triggerBielSkillAnim(
                  remoteEntry.motion,
                  ev.skill,
                  ev.variant ?? null,
                );
              }
              if (isTaigaTigerCast && ev.skill === 'chuvaDePedras') {
                remoteEntry.motion.taigaPredatorPhase = 'pursuit';
                remoteEntry.motion.taigaPredatorTimer = 0.45;
              }
            }
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            if (ev.character === 'taiga' && !isTaigaTigerCast && ev.skill === 'estacaDeGelo' && ev.variant === 'cast') {
              const guardFx = createTaigaSkillVfx('guardianCast', 1.6);
              guardFx.position.set(ev.x, 0, ev.z);
              this.combatGroup.add(guardFx);
              this.meleeVfx.push({
                group: guardFx,
                life: 0.38,
                maxLife: 0.38,
                startScale: 0.72,
                endScale: 1.15,
              });
              this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfde047, 2.4, 0.35);
            }
            const isBielHero = ev.character === 'biel';
            if (isBielHero && ev.skill === 'estacaDeGelo') {
              const sliceKind =
                ev.variant === 'stepB' ? 'portalSliceB' : 'portalSliceA';
              const sliceFx = createBielShowcaseVfx(sliceKind);
              sliceFx.position.set(
                ev.x + Math.sin(ev.yaw) * 1.15,
                0,
                ev.z + Math.cos(ev.yaw) * 1.15,
              );
              sliceFx.rotation.y = ev.yaw;
              this.combatGroup.add(sliceFx);
              this.meleeVfx.push({
                group: sliceFx,
                life: 0.38,
                maxLife: 0.38,
                startScale: 0.7,
                endScale: 1.15,
              });
            }
            const castColor = isBielHero
              ? ev.skill === 'bolaDeFogo'
                ? 0x10b981
                : ev.skill === 'estacaDeGelo'
                  ? 0x38bdf8
                  : ev.skill === 'laminaDeAgua'
                    ? 0xf59e0b
                    : 0xa855f7
              : ev.character === 'martins'
                ? ev.skill === 'laminaDeAgua'
                  ? 0xfef3c7
                  : 0xf59e0b
                : ev.skill === 'bolaDeFogo'
                  ? 0xf97316
                  : ev.skill === 'estacaDeGelo'
                    ? 0x38bdf8
                    : ev.skill === 'laminaDeAgua'
                      ? 0x2dd4bf
                      : 0xf59e0b;
            this.vfxEngine.emitShockwave(ev.x, ev.z, castColor, 2.1, 0.32);
            this.vfxEngine.emitDirectionalBurst(
              ev.x,
              1.15,
              ev.z,
              ev.yaw,
              castColor,
              12,
              0.7,
              5.8,
            );
            this.spawnBurst(ev.x, 1.25, ev.z, castColor, 14);
            if (
              ev.skill === 'chuvaDePedras' &&
              !isBielHero &&
              ev.character !== 'francis' &&
              ev.character !== 'martins'
            ) {
              const dur = ev.duration ?? 1.45;
              const circle = createBielSkillVfx('stoneRainCircle', ev.radius ?? 4.4);
              circle.position.set(ev.targetX, 0, ev.targetZ);
              this.combatGroup.add(circle);
              this.stoneCircles.push({ group: circle, life: dur + 0.25, maxLife: dur + 0.25 });
            }
          }
          break;
        }
        case 'FrancisGraniteBurst': {
          if (isMine(ev.playerId)) {
            soundEngine.playFrancisGraniteBurst();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createFrancisSkillVfx('graniteBurst', 2.6);
            vfx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.55,
              endScale: 1.22,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, 3.0, 0.34);
            this.spawnBurst(ev.x, 1.0, ev.z, 0xfef08a, 16);
            if (ev.heal > 0) {
              this.spawnBurst(ev.x, 1.2, ev.z, 0x34d399, 10);
            }
          }
          break;
        }
        case 'FrancisSeismicSlam': {
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const cone = createFrancisSkillVfx('seismicCone', ev.reach);
            cone.position.set(ev.x, 0, ev.z);
            cone.rotation.y = ev.yaw;
            this.combatGroup.add(cone);
            this.meleeVfx.push({
              group: cone,
              life: 0.44,
              maxLife: 0.44,
              startScale: 0.45,
              endScale: 1.08,
            });
            const impactX = ev.x + Math.sin(ev.yaw) * 2.2;
            const impactZ = ev.z + Math.cos(ev.yaw) * 2.2;
            this.vfxEngine.emitShockwave(impactX, impactZ, 0xf59e0b, ev.reach * 0.9, 0.38);
            this.vfxEngine.emitDirectionalBurst(
              impactX,
              0.7,
              impactZ,
              ev.yaw,
              0xfbbf24,
              18,
              0.9,
              6.5,
            );
            this.spawnBurst(impactX, 0.75, impactZ, 0xb45309, 16);
            this.cameraShakeTimer = 0.22;
            this.cameraShakeAmp = 0.14;
          }
          break;
        }
        case 'FrancisMountainSkinShatter': {
          if (isMine(ev.playerId)) {
            soundEngine.playRockImpact();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createFrancisSkillVfx('mountainShatter', ev.radius);
            vfx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.4,
              maxLife: 0.4,
              startScale: 0.45,
              endScale: 1.15,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, ev.radius * 1.1, 0.36);
            this.spawnBurst(ev.x, 0.9, ev.z, 0xd97706, 18);
          }
          break;
        }
        case 'FrancisTectonicCrash': {
          if (isMine(ev.playerId)) {
            soundEngine.playFrancisTectonicCrash();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createFrancisSkillVfx('tectonicCrash', ev.radius);
            vfx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.45,
              endScale: 1.18,
            });
            this.vfxEngine.emitShockwave(
              ev.x,
              ev.z,
              ev.wallHit ? 0xea580c : 0xf59e0b,
              ev.radius * 1.15,
              0.38,
            );
            this.spawnBurst(ev.x, 1.0, ev.z, 0xfbbf24, 20);
          }
          break;
        }
        case 'FrancisColossusAwaken': {
          if (isMine(ev.playerId)) {
            soundEngine.playFrancisColossusAwaken();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createFrancisSkillVfx('colossusAwaken', 3.4);
            vfx.position.set(ev.colossusX, 0, ev.colossusZ);
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.56,
              maxLife: 0.56,
              startScale: 0.4,
              endScale: 1.18,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xf59e0b, 2.8, 0.38);
            this.vfxEngine.emitShockwave(ev.colossusX, ev.colossusZ, 0xfbbf24, 4.4, 0.52);
            this.vfxEngine.emitRisingSpiral(ev.colossusX, 0.25, ev.colossusZ, 0xf59e0b, 22, 1.6);
            this.spawnBurst(ev.colossusX, 1.2, ev.colossusZ, 0xfbbf24, 24);
            const ownerId = ev.playerId || 'local';
            this.colossusAwakenTimers.set(ownerId, 0);
            this.cameraShakeTimer = 0.48;
            this.cameraShakeAmp = 0.22;
          }
          break;
        }
        case 'FrancisColossusPunch': {
          if (isMine(ev.playerId)) {
            soundEngine.playFrancisColossusPunch(Boolean(ev.isQuake));
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const radius = ev.radius ?? (ev.isQuake ? 4.8 : 3.8);
            const vfx = ev.isQuake
              ? createFrancisSkillVfx('colossusQuake', radius)
              : createMeleeEffectMesh('colossusSmash', {
                  comboStep: ev.comboStep ?? 1,
                  reach: radius,
                });
            vfx.position.set(ev.x, 0, ev.z);
            if (!ev.isQuake) {
              vfx.rotation.y = ev.yaw;
            }
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: ev.isQuake ? 0.46 : 0.28,
              maxLife: ev.isQuake ? 0.46 : 0.28,
              startScale: ev.isQuake ? 0.45 : 0.85,
              endScale: ev.isQuake ? 1.15 : 1.35,
            });
            this.vfxEngine.emitShockwave(
              ev.x,
              ev.z,
              ev.isQuake ? 0xf59e0b : 0xfbbf24,
              ev.isQuake ? radius * 1.15 : 2.6,
              ev.isQuake ? 0.42 : 0.26,
            );
            this.spawnBurst(ev.x, 1.0, ev.z, 0xfbbf24, ev.isQuake ? 24 : 12);
            if (ev.isQuake) {
              this.cameraShakeTimer = 0.28;
              this.cameraShakeAmp = 0.17;
            }
          }
          break;
        }
        case 'FrancisColossusFortress': {
          if (isMine(ev.playerId)) {
            soundEngine.playBielSkill('estacaDeGelo', 'francis');
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createFrancisSkillVfx('colossusFortress', ev.radius);
            vfx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.44,
              maxLife: 0.44,
              startScale: 0.55,
              endScale: 1.15,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, ev.radius * 1.1, 0.36);
            this.spawnBurst(ev.x, 1.5, ev.z, 0xfef08a, 18);
          }
          break;
        }
        case 'FrancisColossusDash': {
          if (isMine(ev.playerId)) {
            soundEngine.playDash();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            this.vfxEngine.emitDirectionalBurst(
              ev.x,
              1.1,
              ev.z,
              ev.yaw,
              0xea580c,
              14,
              0.85,
              6.2,
            );
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xf59e0b, 2.4, 0.3);
          }
          break;
        }
        case 'FrancisColossusQuake': {
          if (isMine(ev.playerId)) {
            soundEngine.playRockImpact();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createFrancisSkillVfx('colossusQuake', ev.radius);
            vfx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.45,
              endScale: 1.15,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xea580c, ev.radius * 1.15, 0.38);
            this.spawnBurst(ev.x, 0.7, ev.z, 0xf59e0b, 18);
          }
          break;
        }
        case 'FrancisColossusReturn': {
          if (isMine(ev.playerId)) {
            soundEngine.playFrancisColossusReturn(Boolean(ev.exhausted));
            if (ev.exhausted) {
              this.callbacks.onNotification(
                'O Colosso foi destruído! Francis entrou em Exaustão (6s).',
                'warn',
              );
            }
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const color = ev.exhausted ? 0xf43f5e : 0xfbbf24;
            this.vfxEngine.emitShockwave(ev.fromX, ev.fromZ, color, 3.2, 0.42);
            this.vfxEngine.emitShockwave(ev.toX, ev.toZ, 0xfbbf24, 2.6, 0.38);
            this.spawnBurst(ev.fromX, 1.2, ev.fromZ, color, 20);
            this.spawnBurst(ev.toX, 1.0, ev.toZ, 0xfbbf24, 16);
          }
          break;
        }
        case 'MartinsEmpoweredHit': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.martinsEmpoweredForm = ev.form;
            st.attackDuration = 0.42;
            st.attackAnim = 0.42;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playMartinsStrike('empowered', ev.form);
            this.cameraShakeTimer = 0.14;
            this.cameraShakeAmp = 0.09;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createMartinsSkillVfx('empoweredHit', 2.4);
            vfx.position.set(ev.x, 0, ev.z);
            vfx.rotation.y = ev.yaw;
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.55,
              endScale: 1.25,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, 2.8, 0.34);
            this.spawnBurst(ev.x, 1.05, ev.z, 0xfef08a, 18);
            if (ev.heal > 0) {
              this.spawnBurst(ev.x, 1.35, ev.z, 0x34d399, 10);
            }
          }
          break;
        }
        case 'MartinsCapoeiraStrike': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.martinsCapoeiraStep = ev.step;
            const dur = ev.step === 1 ? 0.32 : ev.step === 2 ? 0.4 : 0.46;
            st.skillAnimKind = 'bolaDeFogo';
            st.skillVariant = ev.accelerated ? 'recast' : 'cast';
            st.skillAnimDuration = dur;
            st.skillAnimTimer = dur;
            st.attackAnim = 0;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playMartinsStrike(
              ev.step === 1 ? 'soco' : ev.step === 2 ? 'cotovelada' : 'chute',
            );
            if (ev.step === 3) {
              this.cameraShakeTimer = 0.15;
              this.cameraShakeAmp = 0.1;
            }
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const kind =
              ev.step === 1
                ? 'capoeiraPunch'
                : ev.step === 2
                  ? 'capoeiraElbow'
                  : 'capoeiraKick';
            const vfx = createMartinsSkillVfx(kind, ev.radius);
            vfx.position.set(ev.x, 0, ev.z);
            vfx.rotation.y = ev.yaw;
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.36,
              maxLife: 0.36,
              startScale: 0.6,
              endScale: 1.15,
            });
            this.vfxEngine.emitDirectionalBurst(
              ev.x,
              1.05,
              ev.z,
              ev.yaw,
              ev.step === 3 ? 0x10b981 : 0xfbbf24,
              ev.step === 3 ? 16 : 10,
              0.8,
              6.0,
            );
            if (ev.step === 3) {
              this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, ev.radius, 0.34);
            }
          }
          break;
        }
        case 'MartinsGuardBlock': {
          if (isMine(ev.playerId)) {
            soundEngine.playMartinsGuardBlock();
            this.callbacks.onNotification(
              'Golpe bloqueado! Reative W para Contra-atacar!',
              'gold',
            );
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createMartinsSkillVfx('guardBlock', 1.8);
            vfx.position.set(ev.x, 0, ev.z);
            vfx.rotation.y = ev.yaw;
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.3,
              maxLife: 0.3,
              startScale: 0.7,
              endScale: 1.15,
            });
            this.spawnBurst(
              ev.x + Math.sin(ev.yaw) * 0.9,
              1.1,
              ev.z + Math.cos(ev.yaw) * 0.9,
              0xfef08a,
              14,
            );
          }
          break;
        }
        case 'MartinsGuardCounter': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.skillAnimKind = 'estacaDeGelo';
            st.skillVariant = 'recast';
            st.skillAnimDuration = 0.48;
            st.skillAnimTimer = 0.48;
            st.attackAnim = 0;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playMartinsStrike('counter');
            this.cameraShakeTimer = 0.16;
            this.cameraShakeAmp = 0.11;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createMartinsSkillVfx('guardCounter', ev.radius);
            vfx.position.set(ev.x, 0, ev.z);
            vfx.rotation.y = ev.yaw;
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.55,
              endScale: 1.18,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xf97316, ev.radius * 1.1, 0.34);
            this.vfxEngine.emitDirectionalBurst(ev.x, 0.95, ev.z, ev.yaw, 0xfef08a, 18, 0.9, 6.8);
          }
          break;
        }
        case 'MartinsWorldStep': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.skillAnimKind = 'laminaDeAgua';
            st.skillVariant = 'cast';
            st.skillAnimDuration = 0.46;
            st.skillAnimTimer = 0.46;
            st.attackAnim = 0;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playMartinsWorldStep();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const flashFrom = createMartinsSkillVfx('worldStepFlash', 1.8);
            flashFrom.position.set(ev.fromX, 0, ev.fromZ);
            this.combatGroup.add(flashFrom);
            this.meleeVfx.push({
              group: flashFrom,
              life: 0.34,
              maxLife: 0.34,
              startScale: 0.85,
              endScale: 1.2,
            });
            const flashTo = createMartinsSkillVfx('worldStepFlash', 2.0);
            flashTo.position.set(ev.toX, 0, ev.toZ);
            this.combatGroup.add(flashTo);
            this.meleeVfx.push({
              group: flashTo,
              life: 0.36,
              maxLife: 0.36,
              startScale: 0.7,
              endScale: 1.25,
            });
            const wave = createMartinsSkillVfx('worldStepWave', ev.waveRadius);
            wave.position.set(ev.toX, 0, ev.toZ);
            this.combatGroup.add(wave);
            this.meleeVfx.push({
              group: wave,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.35,
              endScale: 1.12,
            });
            this.vfxEngine.emitShockwave(ev.toX, ev.toZ, 0xfef3c7, ev.waveRadius * 1.1, 0.36);
            this.spawnBurst(ev.fromX, 1.0, ev.fromZ, 0xfef08a, 14);
            this.spawnBurst(ev.toX, 1.0, ev.toZ, ev.rangeBuffed ? 0x10b981 : 0xfbbf24, 20);
          }
          break;
        }
        case 'MartinsRodaStep': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.martinsRodaKind = ev.kind;
            st.martinsRodaStep = ev.step;
            const dur = ev.kind === 'final' ? 0.46 : 0.24;
            st.skillAnimKind = 'chuvaDePedras';
            st.skillVariant = ev.empowered ? 'recast' : 'cast';
            st.skillAnimDuration = dur;
            st.skillAnimTimer = dur;
            st.attackAnim = 0;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playMartinsRodaStep(ev.kind, ev.empowered);
            if (ev.kind === 'final') {
              this.cameraShakeTimer = 0.22;
              this.cameraShakeAmp = ev.empowered ? 0.16 : 0.12;
            }
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfx = createMartinsSkillVfx(
              ev.kind === 'final' ? 'rodaFinal' : 'rodaStep',
              ev.radius,
            );
            vfx.position.set(ev.x, 0, ev.z);
            vfx.rotation.y = ev.yaw;
            this.combatGroup.add(vfx);
            this.meleeVfx.push({
              group: vfx,
              life: ev.kind === 'final' ? 0.44 : 0.24,
              maxLife: ev.kind === 'final' ? 0.44 : 0.24,
              startScale: ev.kind === 'final' ? 0.45 : 0.7,
              endScale: 1.15,
            });
            if (ev.kind === 'final') {
              this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, ev.radius * 1.15, 0.42);
              this.vfxEngine.emitRisingSpiral(ev.x, 0.2, ev.z, 0xfef08a, 18, 1.2);
              this.spawnBurst(ev.x, 0.9, ev.z, 0xfbbf24, 24);
            } else {
              this.vfxEngine.emitDirectionalBurst(ev.x, 1.0, ev.z, ev.yaw, 0xfbbf24, 8, 0.6, 5.5);
            }
          }
          break;
        }
        case 'MartinsRodaInterrupted': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.skillAnimTimer = 0;
            st.skillAnimKind = null;
            st.martinsRodaKind = null;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playHurt();
            this.callbacks.onNotification(
              'Roda de Combate interrompida por controle!',
              'warn',
            );
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xf43f5e, 2.8, 0.34);
            this.spawnBurst(ev.x, 1.0, ev.z, 0xf43f5e, 16);
          }
          break;
        }
        case 'BielSeedGerminated': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playBielSkill('bolaDeFogo', 'biel');
          const vfx = createBielWeaverVfx('seedGermination', {
            radius: ev.radius,
            dirX: ev.dirX,
            dirZ: ev.dirZ,
            projected: ev.projected,
            empowered: ev.empowered,
          });
          vfx.position.set(ev.x, 0, ev.z);
          this.combatGroup.add(vfx);
          this.meleeVfx.push({
            group: vfx,
            life: 0.48,
            maxLife: 0.48,
            startScale: 0.55,
            endScale: 1.05,
          });
          this.vfxEngine.emitShockwave(
            ev.x,
            ev.z,
            ev.empowered ? 0x34d399 : 0x10b981,
            ev.radius * 1.15,
            0.38,
          );
          this.spawnBurst(ev.x, 0.85, ev.z, 0x34d399, 16);
          break;
        }
        case 'BielPortalPlaced': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          const px = ev.step === 'B' && ev.bx !== undefined ? ev.bx : ev.ax;
          const pz = ev.step === 'B' && ev.bz !== undefined ? ev.bz : ev.az;
          const color = ev.step === 'B' ? 0xa78bfa : 0x38bdf8;
          this.vfxEngine.emitShockwave(px, pz, color, 2.4, 0.36);
          this.vfxEngine.emitRisingSpiral(px, 0.3, pz, color, 14, 1.05);
          break;
        }
        case 'BielPortalUsed': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playBielPortalWarp();
          if (ev.isEnemy) {
            let bestEnemyId: number | null = null;
            let bestDist = 2.6;
            const eList = this.remoteState ? this.remoteState.enemies : this.world.enemies;
            for (const e of eList) {
              const d = Math.hypot(e.x - ev.toX, e.z - ev.toZ);
              if (d < bestDist) {
                bestDist = d;
                bestEnemyId = e.id;
              }
            }
            if (bestEnemyId !== null) {
              this.enemyPortalFoldTimers.set(bestEnemyId, 0.26);
            }
          } else {
            const localDist = Math.hypot(
              this.playerRig.group.position.x - ev.toX,
              this.playerRig.group.position.z - ev.toZ,
            );
            if (localDist < 3.5 || this.world.biel.character === 'biel') {
              this.localPlayerMotion.portalFoldTimer = 0.26;
            }
            for (const remoteEntry of this.remotePlayerRigs.values()) {
              if (
                Math.hypot(
                  remoteEntry.rig.group.position.x - ev.toX,
                  remoteEntry.rig.group.position.z - ev.toZ,
                ) < 3.0
              ) {
                remoteEntry.motion.portalFoldTimer = 0.26;
              }
            }
          }
          this.vfxEngine.emitShockwave(ev.fromX, ev.fromZ, 0x38bdf8, 1.85, 0.3);
          this.vfxEngine.emitShockwave(ev.toX, ev.toZ, 0xa78bfa, 2.0, 0.32);
          this.spawnBurst(ev.fromX, 1.0, ev.fromZ, 0x38bdf8, 10);
          this.spawnBurst(ev.toX, 1.0, ev.toZ, 0x34d399, 12);
          break;
        }
        case 'BielTemporalCast': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          const wave = createBielWeaverVfx('temporalCast', { radius: ev.radius });
          wave.position.set(ev.x, 0, ev.z);
          this.combatGroup.add(wave);
          this.meleeVfx.push({
            group: wave,
            life: 0.42,
            maxLife: 0.42,
            startScale: 0.4,
            endScale: 1.05,
          });
          this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, ev.radius * 1.1, 0.4);
          if (ev.twinX !== undefined && ev.twinZ !== undefined) {
            const twin = createBielWeaverVfx('temporalCast', { radius: ev.radius * 0.9 });
            twin.position.set(ev.twinX, 0, ev.twinZ);
            this.combatGroup.add(twin);
            this.meleeVfx.push({
              group: twin,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.4,
              endScale: 1.05,
            });
            this.vfxEngine.emitShockwave(ev.twinX, ev.twinZ, 0xfbbf24, ev.radius, 0.38);
          }
          break;
        }
        case 'BielTemporalSnapback': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playBielTemporalSnap();
          for (const t of ev.targets) {
            const backYaw = Math.atan2(t.toX - t.fromX, t.toZ - t.fromZ);
            this.vfxEngine.emitDirectionalBurst(
              t.fromX,
              1.05,
              t.fromZ,
              backYaw,
              0xfbbf24,
              10,
              0.38,
              6.8,
            );
            const fromVfx = createBielWeaverVfx('temporalSnapback');
            fromVfx.position.set(t.fromX, 0, t.fromZ);
            this.combatGroup.add(fromVfx);
            this.meleeVfx.push({
              group: fromVfx,
              life: 0.34,
              maxLife: 0.34,
              startScale: 0.65,
              endScale: 1.2,
            });
            const toVfx = createBielWeaverVfx('temporalSnapback');
            toVfx.position.set(t.toX, 0, t.toZ);
            this.combatGroup.add(toVfx);
            this.meleeVfx.push({
              group: toVfx,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.45,
              endScale: 1.25,
            });
            this.spawnBurst(t.toX, 1.0, t.toZ, 0xfbbf24, 14);
          }
          break;
        }
        case 'BielCorrelationTriggered': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playBielCorrelation(Boolean(ev.empowered));
          const fx = createBielWeaverVfx(`corr_${ev.correlation}`, {
            empowered: ev.empowered,
          });
          fx.position.set(ev.x, 0, ev.z);
          this.combatGroup.add(fx);
          this.meleeVfx.push({
            group: fx,
            life: ev.correlation === 'tese_completa' ? 0.62 : 0.46,
            maxLife: ev.correlation === 'tese_completa' ? 0.62 : 0.46,
            startScale: 0.5,
            endScale: 1.25,
          });
          const burstColor =
            ev.correlation === 'jardim_impossivel'
              ? 0x22c55e
              : ev.correlation === 'paradoxo_espacial'
                ? 0x38bdf8
                : ev.correlation === 'floracao_prematura'
                  ? 0xf472b6
                  : 0xe879f9;
          this.vfxEngine.emitShockwave(ev.x, ev.z, burstColor, ev.empowered ? 4.2 : 2.8, 0.38);
          this.spawnBurst(ev.x, 1.0, ev.z, burstColor, ev.empowered ? 24 : 14);
          if (
            ev.correlation === 'paradoxo_espacial' &&
            ev.toX !== undefined &&
            ev.toZ !== undefined
          ) {
            const warpEnd = createBielWeaverVfx('corr_paradoxo_espacial');
            warpEnd.position.set(ev.toX, 0, ev.toZ);
            this.combatGroup.add(warpEnd);
            this.meleeVfx.push({
              group: warpEnd,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.5,
              endScale: 1.2,
            });
            this.vfxEngine.emitShockwave(ev.toX, ev.toZ, 0x38bdf8, 2.6, 0.34);
          }
          break;
        }
        case 'BielAxiomDetonated': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playBielAxiomDetonate();
          const rupture = createBielWeaverVfx('axiomRupture', { radius: ev.radius });
          rupture.position.set(ev.x, 0, ev.z);
          this.combatGroup.add(rupture);
          this.meleeVfx.push({
            group: rupture,
            life: 0.52,
            maxLife: 0.52,
            startScale: 0.45,
            endScale: 1.15,
          });
          this.vfxEngine.emitShockwave(ev.x, ev.z, 0xc084fc, ev.radius * 1.18, 0.45);
          this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, ev.radius * 0.85, 0.36);
          this.spawnBurst(ev.x, 1.2, ev.z, 0xc084fc, ev.isEcho ? 18 : 28);
          this.spawnBurst(ev.x, 1.0, ev.z, 0xfbbf24, ev.isEcho ? 10 : 18);
          break;
        }
        case 'FireballExploded': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playFireballExplosion();
          const explosion = createBielSkillVfx('fireExplosion', ev.radius);
          explosion.position.set(ev.x, 0, ev.z);
          this.combatGroup.add(explosion);
          this.meleeVfx.push({
            group: explosion,
            life: 0.34,
            maxLife: 0.34,
            startScale: 0.35,
            endScale: 1.15,
          });
          this.vfxEngine.emitShockwave(
            ev.x,
            ev.z,
            0xf97316,
            ev.radius * 1.18,
            0.38,
          );
          this.vfxEngine.emitPuff(ev.x, 0.85, ev.z, 0xf97316, 1.1, 3.2, 0.44);
          this.vfxEngine.emitBurst(ev.x, 0.9, ev.z, 0xf97316, 20, {
            speed: 4.8,
            upward: 3.4,
            withPuff: false,
          });
          this.vfxEngine.emitBurst(ev.x, 1.15, ev.z, 0xfef08a, 10, {
            speed: 3.5,
            upward: 4.2,
            withPuff: false,
          });
          break;
        }
        case 'RockImpact': {
          if (Boolean(ev.inSewer) !== Boolean(this.activeSewer)) break;
          soundEngine.playRockImpact();
          const rockCount = 3;
          for (let i = 0; i < rockCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.random() * Math.max(0.5, ev.radius * 0.72);
            const rx = ev.x + Math.cos(ang) * dist;
            const rz = ev.z + Math.sin(ang) * dist;
            const boulder = createBielSkillVfx('fallingBoulder');
            const startY = 8.5 + Math.random() * 3.2;
            boulder.position.set(rx, startY, rz);
            boulder.rotation.set(Math.random() * 2, Math.random() * 2, 0);
            this.combatGroup.add(boulder);
            const fallTime = 0.18 + i * 0.04;
            this.fallingBoulders.push({
              group: boulder,
              startY,
              targetX: rx,
              targetZ: rz,
              life: fallTime,
              maxLife: fallTime,
              radius: ev.radius,
            });
          }
          break;
        }
        case 'EnemyDefeated':
          soundEngine.playDefeat();
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const defColor = ev.isBoss ? 0xfbbf24 : 0x34d399;
            this.vfxEngine.emitShockwave(
              ev.x,
              ev.z,
              defColor,
              ev.isBoss ? 5.2 : 2.1,
              ev.isBoss ? 0.48 : 0.28,
            );
            if (ev.isBoss) {
              this.vfxEngine.emitRisingSpiral(ev.x, 0.35, ev.z, 0xfbbf24, 20, 1.4);
            }
            this.spawnBurst(ev.x, 1.1, ev.z, defColor, ev.isBoss ? 30 : 14);
          }
          if (ev.isBoss) {
            soundEngine.playUnlockZone();
            if (ev.customName) {
              this.callbacks.onNotification(
                `${ev.customName} derrotado!`,
                'unlock',
              );
            } else if (!ev.inSewer) {
              this.callbacks.onNotification(
                ev.kind === 'TitaClareira'
                  ? 'Titã da Clareira derrotado! Parte 2 e Missão Extra com Guardião Lira liberadas.'
                  : ev.kind === 'SenhorObsidiana'
                    ? 'Senhor de Obsidiana derrotado! Parte 3 e Missão Extra com Erudita Vesper liberadas.'
                    : 'Monarca Abissal derrotado! Parte 4 e Missão Extra com Sentinela Kael liberadas.',
                'unlock',
              );
            }
          }
          break;
        case 'Zone2Unlocked':
          soundEngine.playUnlockZone();
          this.vfxEngine.emitShockwave(BARRIER_POS.x, BARRIER_POS.z, 0xc084fc, 5.2, 0.55);
          this.vfxEngine.emitRisingSpiral(BARRIER_POS.x, 0.5, BARRIER_POS.z, 0xc084fc, 22, 1.6);
          this.spawnBurst(BARRIER_POS.x, 1.5, BARRIER_POS.z, 0xc084fc, 32);
          this.callbacks.onNotification(
            'Parte 2 (Ruínas) liberada! Atravesse a ponte.',
            'unlock',
          );
          break;
        case 'Zone3Unlocked':
          soundEngine.playUnlockZone();
          this.vfxEngine.emitShockwave(BARRIER2_POS.x, BARRIER2_POS.z, 0xf43f5e, 5.8, 0.55);
          this.vfxEngine.emitRisingSpiral(BARRIER2_POS.x, 0.5, BARRIER2_POS.z, 0xf43f5e, 24, 1.7);
          this.spawnBurst(BARRIER2_POS.x, 1.5, BARRIER2_POS.z, 0xf43f5e, 38);
          this.callbacks.onNotification(
            'Parte 3 (Cidadela Abissal) liberada! Atravesse a ponte norte.',
            'unlock',
          );
          break;
        case 'Zone4Unlocked':
          soundEngine.playUnlockZone();
          this.vfxEngine.emitShockwave(BARRIER3_POS.x, BARRIER3_POS.z, 0x38bdf8, 6.2, 0.58);
          this.vfxEngine.emitRisingSpiral(BARRIER3_POS.x, 0.5, BARRIER3_POS.z, 0x38bdf8, 26, 1.8);
          this.spawnBurst(BARRIER3_POS.x, 1.5, BARRIER3_POS.z, 0x38bdf8, 40);
          this.callbacks.onNotification(
            'Parte 4 (Cidade Humana) liberada! Atravesse a ponte real ao norte.',
            'unlock',
          );
          break;
        case 'ReturnPointUpdated':
          soundEngine.playUnlockZone();
          this.vfxEngine.emitShockwave(CITY_ALTAR_POS.x, CITY_ALTAR_POS.z, 0xfbbf24, 3.6, 0.45);
          this.vfxEngine.emitRisingSpiral(CITY_ALTAR_POS.x, 0.4, CITY_ALTAR_POS.z, 0xfbbf24, 18, 1.2);
          this.spawnBurst(CITY_ALTAR_POS.x, 2.0, CITY_ALTAR_POS.z, 0xfbbf24, 28);
          this.callbacks.onNotification(
            ev.point === 'cidade'
              ? 'Novo ponto de retorno definido: Santuário da Cidade Humana!'
              : 'Ponto de retorno definido: Altar da Clareira.',
            'gold',
          );
          break;
        case 'DropCollected':
          if (isMine(ev.playerId)) soundEngine.playPickup();
          break;
        case 'DropsSold':
          if (isMine(ev.playerId)) {
            soundEngine.playSell();
            const sellPos = ev.atCity ? CITY_ALTAR_POS : ALTAR_POS;
            this.vfxEngine.emitShockwave(sellPos.x, sellPos.z, 0xfbbf24, 3.0, 0.42);
            this.vfxEngine.emitRisingSpiral(sellPos.x, 0.4, sellPos.z, 0xfbbf24, 14, 1.0);
            this.spawnBurst(sellPos.x, 1.8, sellPos.z, 0xfbbf24, 18);
            this.callbacks.onNotification(
              `Vendeu ${ev.count} drop${ev.count > 1 ? 's' : ''} por +${ev.goldEarned} Ouro!`,
              'gold',
            );
          }
          break;
        case 'UpgradePurchased':
          if (isMine(ev.playerId)) {
            soundEngine.playUpgrade();
            const label = UPGRADE_META[ev.kind]?.label ?? 'Atributo';
            this.callbacks.onNotification(`${label} aprimorado!`, 'info');
          }
          break;
        case 'SkillPurchased':
          if (isMine(ev.playerId)) {
            soundEngine.playUnlockZone();
            const skillName =
              getHeroSkillMeta(this.localCharacter, ev.skill)?.name ??
              BIEL_SKILL_META[ev.skill]?.name ??
              'Habilidade';
            this.callbacks.onNotification(
              `Habilidade ${skillName} comprada e desbloqueada!`,
              'unlock',
            );
          }
          break;
        case 'QuestAccepted':
          if (isMine(ev.playerId)) {
            const npcDef = NPC_DEFINITIONS[ev.npcId];
            const desc =
              ev.title === npcDef.extraQuestTitle
                ? npcDef.extraQuestDescription
                : npcDef.questDescription;
            soundEngine.playUpgrade();
            this.spawnBurst(npcDef.x, 1.8, npcDef.z, npcDef.accentHex, 16);
            this.callbacks.onNotification(
              `Missão aceita: ${ev.title} (${desc})`,
              'unlock',
            );
          }
          break;
        case 'QuestCompleted':
          if (isMine(ev.playerId)) {
            const npcDef = NPC_DEFINITIONS[ev.npcId];
            soundEngine.playSell();
            this.vfxEngine.emitShockwave(npcDef.x, npcDef.z, 0xfbbf24, 3.4, 0.46);
            this.vfxEngine.emitRisingSpiral(npcDef.x, 0.4, npcDef.z, 0xfbbf24, 18, 1.1);
            this.spawnBurst(npcDef.x, 2.0, npcDef.z, 0xfbbf24, 24);
            this.callbacks.onNotification(
              `Missão "${ev.title}" concluída! +${ev.goldEarned} Ouro!`,
              'gold',
            );
            if (this.mode === 'solo' && areAllQuestsCompleted(this.world.quests)) {
              this.callbacks.onNotification(
                'Todas as 6 missões concluídas! Chefes Ascendidos desbloqueados!',
                'unlock',
              );
            }
          }
          break;
        case 'BielHurt':
          if (isMine(ev.playerId)) {
            soundEngine.playHurt();
            if (!this.activeInterior) {
              const hp = this.playerRig.group.position;
              this.vfxEngine.emitPuff(hp.x, 1.0, hp.z, 0xf43f5e, 0.55, 1.35, 0.25);
              this.vfxEngine.emitBurst(hp.x, 0.95, hp.z, 0xf43f5e, 8, {
                speed: 3.4,
                withPuff: false,
              });
            }
          }
          break;
        case 'BielRevived':
          if (isMine(ev.playerId)) {
            soundEngine.playUpgrade();
            const pos =
              this.mode === 'crossplay'
                ? this.remoteState?.players.find(
                    (p) => p.id === this.remoteLocalPlayerId,
                  )
                : this.world.biel;
            if (pos) {
              this.vfxEngine.emitShockwave(pos.x, pos.z, 0xfbbf24, 4.0, 0.48);
              this.vfxEngine.emitRisingSpiral(pos.x, 0.3, pos.z, 0xfbbf24, 22, 1.25);
              this.spawnBurst(pos.x, 1.4, pos.z, 0xfbbf24, 26);
            }
            this.callbacks.onNotification(
              'Ressurgimento ativado! Você voltou ao combate!',
              'gold',
            );
          }
          break;
        case 'BielRespawned':
          if (isMine(ev.playerId)) {
            if (this.activeSewer) {
              this.exitSewer(true, true);
            }
            if (this.playing) {
              const deathX = this.playerRig.group.position.x;
              const deathZ = this.playerRig.group.position.z;
              const deathYaw = this.playerRig.group.rotation.y;
              const dur = this.startHeroDeath(
                this.localCharacter,
                deathX,
                deathZ,
                deathYaw,
              );
              this.localDeathCamTimer = dur;
              this.localDeathCamPos.set(deathX, 0, deathZ);
              this.playerRig.group.visible = false;
              this.altarArrow.visible = false;
            }
            const rp =
              this.mode === 'crossplay'
                ? this.remoteState?.players.find(
                    (p) => p.id === this.remoteLocalPlayerId,
                  )?.returnPoint
                : this.world.biel.returnPoint;
            this.callbacks.onNotification(
              rp === 'cidade'
                ? 'Retornou ao Santuário da Cidade para recuperar suas forças.'
                : 'Retornou ao Altar para recuperar suas forças.',
              'warn',
            );
          } else if (ev.playerId && this.playing) {
            const remoteEntry = this.remotePlayerRigs.get(ev.playerId);
            if (remoteEntry) {
              this.startHeroDeath(
                remoteEntry.character,
                remoteEntry.rig.group.position.x,
                remoteEntry.rig.group.position.z,
                remoteEntry.rig.group.rotation.y,
              );
            }
          }
          break;
        case 'TaigaTransformed': {
          if (isMine(ev.playerId)) {
            soundEngine.playTaigaTransform();
            this.cameraShakeTimer = 0.28;
            this.cameraShakeAmp = 0.16;
            this.callbacks.onNotification(
              'Instinto da Divindade: Taiga assumiu a Forma de Tigresa Sobrenatural!',
              'gold',
            );
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('transformed', 3.4);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.6,
              maxLife: 0.6,
              startScale: 0.55,
              endScale: 1.25,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfbbf24, 4.4, 0.48);
            this.vfxEngine.emitRisingSpiral(ev.x, 0.3, ev.z, 0xf97316, 26, 1.5);
            this.spawnBurst(ev.x, 1.2, ev.z, 0xfef08a, 28);
          }
          break;
        }
        case 'TaigaIncandescentSlash': {
          if (isMine(ev.playerId)) {
            soundEngine.playBielSkill('bolaDeFogo', 'taiga', false);
            if ((ev.doubleHitCount ?? 0) > 0) {
              this.cameraShakeTimer = 0.14;
              this.cameraShakeAmp = 0.08;
            }
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx(ev.step === 2 ? 'slash2' : 'slash1', ev.radius);
            fx.position.set(ev.x, 0, ev.z);
            fx.rotation.y = ev.yaw;
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.58,
              endScale: 1.12,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, ev.step === 2 ? 0xf97316 : 0xfbbf24, ev.radius * 1.05, 0.34);
            this.spawnBurst(ev.x, 0.95, ev.z, 0xf97316, 16);
          }
          break;
        }
        case 'TaigaGuardianBlast': {
          if (isMine(ev.playerId)) {
            soundEngine.playTaigaGuardianBlast();
            this.cameraShakeTimer = 0.16;
            this.cameraShakeAmp = 0.1;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('guardianBlast', ev.radius);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.42,
              endScale: 1.15,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfde047, ev.radius * 1.1, 0.36);
            this.spawnBurst(ev.x, 1.0, ev.z, 0xfbbf24, 20 + Math.min(12, Math.floor(ev.storedEnergy / 8)));
          }
          break;
        }
        case 'TaigaFlameDash': {
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('flameDash', 1.7);
            fx.position.set(ev.toX, 0, ev.toZ);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.32,
              maxLife: 0.32,
              startScale: 0.7,
              endScale: 1.18,
            });
            this.vfxEngine.emitDirectionalBurst(ev.toX, 0.85, ev.toZ, ev.yaw, 0xf97316, 14, 0.8, 5.5);
          }
          break;
        }
        case 'TaigaCelestialJudgement': {
          if (isMine(ev.playerId)) {
            soundEngine.playBielSkill('chuvaDePedras', 'taiga', false);
            this.cameraShakeTimer = 0.24;
            this.cameraShakeAmp = 0.15;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('celestialJudgement', ev.radius);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.48,
              maxLife: 0.48,
              startScale: 0.48,
              endScale: 1.16,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xfef08a, ev.radius * 1.14, 0.42);
            this.vfxEngine.emitBurst(ev.x, 1.0, ev.z, 0xf97316, 26, {
              speed: 5.2,
              upward: 4.0,
              withPuff: true,
            });
          }
          break;
        }
        case 'TaigaTigerClaw': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.skillAnimKind = 'bolaDeFogo';
            st.skillVariant = ev.step === 2 ? 'stepB' : 'stepA';
            st.skillAnimDuration = 0.28;
            st.skillAnimTimer = 0.28;
            st.attackAnim = 0;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playBielSkill('bolaDeFogo', 'taiga', true);
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx(
              ev.step === 2 ? 'tigerClaw2' : 'tigerClaw1',
              ev.radius,
            );
            fx.position.set(ev.x, 0, ev.z);
            fx.rotation.y = ev.yaw;
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.28,
              maxLife: 0.28,
              startScale: 0.65,
              endScale: 1.15,
            });
            this.vfxEngine.emitDirectionalBurst(ev.x, 0.85, ev.z, ev.yaw, 0xf97316, 12, 0.7, 6.2);
          }
          break;
        }
        case 'TaigaHuntMarkProc': {
          if (isMine(ev.playerId)) {
            soundEngine.playTaigaHuntMarkProc();
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('huntMarkProc', 1.8);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.34,
              maxLife: 0.34,
              startScale: 0.65,
              endScale: 1.2,
            });
            this.spawnBurst(ev.x, 1.1, ev.z, 0xfbbf24, 14);
            if (ev.heal > 0) {
              this.spawnBurst(ev.x, 1.4, ev.z, 0x34d399, 8);
            }
          }
          break;
        }
        case 'TaigaRoarWindup': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.taigaRoarWindupDuration = Math.max(0.1, ev.duration);
            st.taigaRoarWindupTimer = ev.duration;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('roarWindup', 4.6);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: Math.max(0.25, ev.duration),
              maxLife: Math.max(0.25, ev.duration),
              startScale: 1.0,
              endScale: 0.32,
            });
          }
          break;
        }
        case 'TaigaRoarBlast': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.taigaRoarWindupTimer = 0;
            st.skillAnimKind = 'estacaDeGelo';
            st.skillVariant = 'cast';
            st.skillAnimDuration = 0.44;
            st.skillAnimTimer = 0.44;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playTaigaRoar();
            this.cameraShakeTimer = 0.24;
            this.cameraShakeAmp = 0.14;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('roarBlast', ev.radius);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.44,
              maxLife: 0.44,
              startScale: 0.35,
              endScale: 1.18,
            });
            this.vfxEngine.emitShockwave(ev.x, ev.z, 0xf59e0b, ev.radius * 1.15, 0.4);
            this.spawnBurst(ev.x, 1.0, ev.z, 0xfef08a, 24);
          }
          break;
        }
        case 'TaigaHunterLeap': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.taigaLeapDuration = 0.32;
            st.taigaLeapTimer = 0.32;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playBielSkill('laminaDeAgua', 'taiga', true);
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('hunterLeapStart', 1.8);
            fx.position.set(ev.fromX, 0, ev.fromZ);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.3,
              maxLife: 0.3,
              startScale: 0.65,
              endScale: 1.2,
            });
            this.spawnBurst(ev.fromX, 0.5, ev.fromZ, 0xfbbf24, 12);
          }
          break;
        }
        case 'TaigaHunterLeapImpact': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.taigaLeapTimer = 0;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playTaigaHunterLeapImpact();
            this.cameraShakeTimer = 0.18;
            this.cameraShakeAmp = ev.hitMarked ? 0.13 : 0.09;
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('hunterLeapImpact', ev.radius);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.45,
              endScale: 1.15,
            });
            this.vfxEngine.emitShockwave(
              ev.x,
              ev.z,
              ev.hitMarked ? 0xef4444 : 0xfbbf24,
              ev.radius * 1.1,
              0.35,
            );
            this.spawnBurst(ev.x, 0.8, ev.z, 0xf97316, 20);
          }
          break;
        }
        case 'TaigaLeapReset': {
          if (isMine(ev.playerId)) {
            this.callbacks.onNotification(
              'Salto do Caçador: recarga reduzida em 70%!',
              'gold',
            );
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const fx = createTaigaSkillVfx('leapReset', 2.4);
            fx.position.set(ev.x, 0, ev.z);
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: 0.36,
              maxLife: 0.36,
              startScale: 0.5,
              endScale: 1.25,
            });
            this.spawnBurst(ev.x, 1.1, ev.z, 0x34d399, 14);
          }
          break;
        }
        case 'TaigaPredatorStep': {
          const st = isMine(ev.playerId)
            ? this.localPlayerMotion
            : ev.playerId
              ? this.remotePlayerRigs.get(ev.playerId)?.motion
              : undefined;
          if (st) {
            st.taigaPredatorPhase =
              ev.kind === 'bite' ? 'bite' : 'slashes';
            st.taigaPredatorTimer = ev.kind === 'bite' ? 0.34 : 0.24;
          }
          if (isMine(ev.playerId)) {
            soundEngine.playTaigaPredatorStep(ev.kind);
            if (ev.kind === 'impact' || ev.kind === 'bite') {
              this.cameraShakeTimer = ev.kind === 'bite' ? 0.22 : 0.14;
              this.cameraShakeAmp = ev.kind === 'bite' ? 0.14 : 0.09;
            }
          }
          if (Boolean(ev.inSewer) === Boolean(this.activeSewer)) {
            const vfxKind =
              ev.kind === 'impact'
                ? 'predatorImpact'
                : ev.kind === 'claw'
                  ? 'predatorClaw'
                  : 'predatorBite';
            const fx = createTaigaSkillVfx(vfxKind, ev.radius ?? 2.8);
            fx.position.set(ev.x, 0, ev.z);
            fx.rotation.y = ev.yaw;
            this.combatGroup.add(fx);
            this.meleeVfx.push({
              group: fx,
              life: ev.kind === 'bite' ? 0.38 : 0.26,
              maxLife: ev.kind === 'bite' ? 0.38 : 0.26,
              startScale: 0.55,
              endScale: 1.18,
            });
            this.vfxEngine.emitDirectionalBurst(
              ev.x,
              0.95,
              ev.z,
              ev.yaw,
              ev.kind === 'bite' ? 0xef4444 : 0xfef08a,
              ev.kind === 'bite' ? 22 : 12,
              0.85,
              6.5,
            );
            if (ev.killed) {
              this.vfxEngine.emitRisingSpiral(ev.x, 0.3, ev.z, 0x34d399, 16, 1.1);
            }
          }
          break;
        }
        case 'PlayerJoined':
          this.callbacks.onNotification(
            `${ev.name} (${CHARACTERS[ev.character].name} · ${
              ev.platform === 'mobile' ? 'Celular' : 'PC'
            }) entrou na sala.`,
            'info',
          );
          break;
        case 'PlayerLeft':
          this.callbacks.onNotification(`${ev.name} saiu da sala.`, 'info');
          break;
      }
    }
  }

  private triggerPlayerAttackAnim(
    st: PlayerMotionState,
    character: CharacterId,
  ): void {
    if (character === 'biel') {
      st.attackDuration = 0.34;
      st.attackAnim = 0.34;
      st.comboStep = (st.comboStep + 1) % 2;
    } else if (character === 'martins') {
      st.attackDuration = 0.32;
      st.attackAnim = 0.32;
      st.comboStep = (st.comboStep + 1) % 3;
    } else if (character === 'ariana') {
      st.attackDuration = 0.34;
      st.attackAnim = 0.34;
      st.comboStep = (st.comboStep + 1) % 2;
    } else if (character === 'ely') {
      st.attackDuration = 0.27;
      st.attackAnim = 0.27;
      st.comboStep = (st.comboStep + 1) % 3;
    } else if (character === 'francis') {
      st.attackDuration = 0.42;
      st.attackAnim = 0.42;
      st.comboStep = (st.comboStep + 1) % 3;
    } else if (
      character === 'anchie' ||
      character === 'sandra' ||
      character === 'theo'
    ) {
      st.attackDuration = 0.32;
      st.attackAnim = 0.32;
      st.comboStep = (st.comboStep + 1) % 2;
    } else if (character === 'baldur') {
      st.attackDuration = 0.38;
      st.attackAnim = 0.38;
      st.comboStep = (st.comboStep + 1) % 3;
    } else if (character === 'harley') {
      st.attackDuration = 0.3;
      st.attackAnim = 0.3;
      st.comboStep = (st.comboStep + 1) % 3;
    } else if (character === 'taiga') {
      st.attackDuration = 0.29;
      st.attackAnim = 0.29;
      st.comboStep = (st.comboStep + 1) % 3;
    } else if (character === 'teka') {
      st.attackDuration = 0.26;
      st.attackAnim = 0.26;
      st.comboStep = (st.comboStep + 1) % 3;
    } else {
      st.attackDuration = 0.22;
      st.attackAnim = 0.22;
    }
  }

  private triggerBielSkillAnim(
    st: PlayerMotionState,
    skill: BielSkillId,
    variant: 'cast' | 'recast' | 'stepA' | 'stepB' | null = null,
  ): void {
    const dur =
      skill === 'chuvaDePedras'
        ? 0.56
        : skill === 'bolaDeFogo'
          ? 0.48
          : skill === 'laminaDeAgua'
            ? 0.46
            : 0.42;
    st.skillAnimKind = skill;
    st.skillVariant = variant;
    st.skillAnimDuration = dur;
    st.skillAnimTimer = dur;
    st.attackAnim = 0;
  }

  private animatePlayerRig(
    rig: CharacterRig,
    st: PlayerMotionState,
    character: CharacterId,
    curX: number,
    curZ: number,
    targetYaw: number,
    pCast: number,
    pHurt: number,
    dt: number,
    inputMovingFallback: boolean,
    dashTimer = 0,
    ownerKey = 'local',
    francisChannelingColossus = false,
    francisMountainSkinActive = false,
    martinsGuardActive = false,
    taigaTigerForm = false,
    taigaGuardActive = false,
    taigaPredatorExecActive = false,
  ): void {
    const prevX = st.lastX;
    const prevZ = st.lastZ;
    const disp = Math.hypot(curX - prevX, curZ - prevZ);
    st.lastX = curX;
    st.lastZ = curZ;

    if (dt > 0.0005 && disp < 3.5) {
      const instSpeed = disp / dt;
      st.tigerVelX = THREE.MathUtils.damp(st.tigerVelX, (curX - prevX) / dt, 16, dt);
      st.tigerVelZ = THREE.MathUtils.damp(st.tigerVelZ, (curZ - prevZ) / dt, 16, dt);
      const baseRef =
        character === 'martins'
          ? 6.4
          : character === 'ely'
            ? 6.8
            : character === 'ariana'
              ? 6.5
              : character === 'francis'
                ? 6.0
                : character === 'biel'
                  ? 6.3
                  : CHARACTERS[character].baseSpeed * 0.95;
      const targetSpeedFactor = Math.min(1.2, instSpeed / baseRef);
      st.speedFactor = THREE.MathUtils.damp(
        st.speedFactor,
        targetSpeedFactor,
        13,
        dt,
      );

      if (character === 'taiga' && taigaTigerForm) {
        const tigerBaseSpeed = CHARACTERS.taiga.baseSpeed;
        const targetTigerNorm = THREE.MathUtils.clamp(
          instSpeed / tigerBaseSpeed,
          0,
          1.42,
        );
        const prevTigerNorm = st.tigerSpeedNorm;
        const dampLambda = targetTigerNorm >= prevTigerNorm ? 9.2 : 6.0;
        st.tigerSpeedNorm = THREE.MathUtils.damp(
          prevTigerNorm,
          targetTigerNorm,
          dampLambda,
          dt,
        );
        if (targetTigerNorm < 0.01 && st.tigerSpeedNorm < 0.008) {
          st.tigerSpeedNorm = 0;
        }
        const rawAccel = THREE.MathUtils.clamp(
          (targetTigerNorm - prevTigerNorm) * 2.6,
          -1,
          1,
        );
        st.tigerAccel = THREE.MathUtils.damp(st.tigerAccel, rawAccel, 10, dt);

        if (targetTigerNorm < 0.08 && prevTigerNorm > 0.14) {
          st.tigerStopSettle = Math.max(
            st.tigerStopSettle,
            THREE.MathUtils.clamp(prevTigerNorm * 1.15, 0.25, 1),
          );
        } else if (targetTigerNorm > 0.25) {
          st.tigerStopSettle = THREE.MathUtils.damp(st.tigerStopSettle, 0, 12, dt);
        } else {
          st.tigerStopSettle = THREE.MathUtils.damp(st.tigerStopSettle, 0, 5.2, dt);
        }

        const s = st.tigerSpeedNorm;
        const strideLen =
          s < 0.42
            ? THREE.MathUtils.lerp(1.18, 1.56, s / 0.42)
            : s < 0.78
              ? THREE.MathUtils.lerp(1.56, 2.25, (s - 0.42) / 0.36)
              : THREE.MathUtils.lerp(
                  2.25,
                  3.15,
                  THREE.MathUtils.clamp((s - 0.78) / 0.48, 0, 1),
                );
        if (disp > 0.0005) {
          st.tigerStridePhase =
            (st.tigerStridePhase + (disp / strideLen) * Math.PI * 2) %
            (Math.PI * 2);
        } else if (st.tigerSpeedNorm > 0.04) {
          st.tigerStridePhase =
            (st.tigerStridePhase +
              ((st.tigerSpeedNorm * tigerBaseSpeed * dt * 0.45) / strideLen) *
                Math.PI *
                2) %
            (Math.PI * 2);
        }
      }
    } else if (disp >= 3.5) {
      st.speedFactor = 0;
      st.tigerSpeedNorm = 0;
      st.tigerAccel = 0;
      st.tigerStopSettle = 0;
      st.tigerVelX = 0;
      st.tigerVelZ = 0;
      resetTigerTailPhysicsState(st.tigerTailPhysics);
    }

    // Giro suave do corpo + inclinação lateral proporcional à curva
    rig.group.rotation.y = dampAngle(
      rig.group.rotation.y,
      targetYaw,
      24,
      dt,
    );
    let yawDiff = ((targetYaw - st.lastYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    st.lastYaw = targetYaw;
    if (dt > 0.0005) {
      const targetLean = THREE.MathUtils.clamp(yawDiff / Math.max(0.016, dt) * 0.018, -0.14, 0.14);
      st.turnLean = THREE.MathUtils.damp(st.turnLean, targetLean, 12, dt);
      const rawTurnRate = THREE.MathUtils.clamp(
        yawDiff / Math.max(0.016, dt) / 7.5,
        -1,
        1,
      );
      st.tigerTurnRate = THREE.MathUtils.damp(st.tigerTurnRate, rawTurnRate, 10, dt);
    } else {
      st.turnLean = 0;
      st.tigerTurnRate = 0;
    }

    if (!st.attackLocked && pCast > st.prevCastTimer + 0.05 && st.attackAnim <= 0.02) {
      this.triggerPlayerAttackAnim(st, character);
    }
    st.attackLocked = false;
    st.prevCastTimer = pCast;

    if (st.attackAnim > 0 && dt > 0) {
      st.attackAnim = Math.max(0, st.attackAnim - dt);
    }
    if (st.skillAnimTimer > 0 && dt > 0) {
      st.skillAnimTimer = Math.max(0, st.skillAnimTimer - dt);
      if (st.skillAnimTimer <= 0) {
        st.skillAnimKind = null;
        st.skillVariant = null;
      }
    }
    if (st.taigaRoarWindupTimer > 0 && dt > 0) {
      st.taigaRoarWindupTimer = Math.max(0, st.taigaRoarWindupTimer - dt);
    }
    if (st.taigaLeapTimer > 0 && dt > 0) {
      st.taigaLeapTimer = Math.max(0, st.taigaLeapTimer - dt);
    }
    if (st.taigaPredatorTimer > 0 && dt > 0) {
      st.taigaPredatorTimer = Math.max(0, st.taigaPredatorTimer - dt);
      if (st.taigaPredatorTimer <= 0) {
        st.taigaPredatorPhase = null;
      }
    }
    if (st.portalFoldTimer > 0 && dt > 0) {
      st.portalFoldTimer = Math.max(0, st.portalFoldTimer - dt);
      const fp = 1 - st.portalFoldTimer / 0.26;
      const foldX = Math.max(0.08, Math.abs(Math.cos(fp * Math.PI)));
      const foldY = 1 + 0.16 * Math.sin(fp * Math.PI);
      rig.bodyGroup.scale.set(foldX, foldY, 1);
    } else if (st.formTransitionTimer > 0 && dt > 0) {
      st.formTransitionTimer = Math.max(0, st.formTransitionTimer - dt);
      const tp = 1 - st.formTransitionTimer / 0.26;
      const pulse = 0.88 + Math.sin(tp * Math.PI * 0.5) * 0.12 + Math.sin(tp * Math.PI) * 0.08;
      rig.bodyGroup.scale.setScalar(pulse);
    } else {
      rig.bodyGroup.scale.set(1, 1, 1);
    }
    if (st.footGlyphCooldown > 0 && dt > 0) {
      st.footGlyphCooldown = Math.max(0, st.footGlyphCooldown - dt);
    }

    st.walkPhase += dt * (2.4 + st.speedFactor * 9.8);
    const runBlend = THREE.MathUtils.clamp(st.speedFactor, 0, 1);
    const bielSlowWalk =
      character === 'biel' &&
      (Boolean(this.activeInterior) || (runBlend > 0.08 && runBlend < 0.65));

    const francisSlowWalk =
      character === 'francis' &&
      (Boolean(this.activeInterior) || (runBlend > 0.06 && runBlend <= 0.56));
    const francisSprinting =
      character === 'francis' && !francisSlowWalk && runBlend > 0.56;

    if (
      character === 'biel' &&
      bielSlowWalk &&
      st.footGlyphCooldown <= 0 &&
      dt > 0
    ) {
      st.footGlyphCooldown = 0.56;
      this.vfxEngine.emitPuff(curX, 0.08, curZ, 0x7dd3fc, 0.22, 0.58, 0.34);
    } else if (
      character === 'francis' &&
      francisSprinting &&
      st.footGlyphCooldown <= 0 &&
      dt > 0
    ) {
      st.footGlyphCooldown = 0.26;
      this.vfxEngine.emitPuff(curX, 0.08, curZ, 0xa8a29e, 0.36, 0.78, 0.28);
    }

    if (
      character === 'francis' &&
      st.skillAnimKind === 'laminaDeAgua' &&
      st.skillAnimTimer > 0 &&
      st.footGlyphCooldown <= 0 &&
      dt > 0
    ) {
      st.footGlyphCooldown = 0.12;
      const crack = createFrancisSkillVfx('tectonicGroundCrack');
      crack.position.set(curX, 0, curZ);
      crack.rotation.y = targetYaw;
      this.combatGroup.add(crack);
      this.meleeVfx.push({
        group: crack,
        life: 0.36,
        maxLife: 0.36,
        startScale: 0.85,
        endScale: 1.08,
      });
      this.vfxEngine.emitPuff(
        curX - Math.sin(targetYaw) * 0.45,
        0.12,
        curZ - Math.cos(targetYaw) * 0.45,
        0x78716c,
        0.42,
        0.95,
        0.26,
      );
    }

    const activeBielAxiom =
      character === 'biel'
        ? (this.mode === 'crossplay' && this.remoteState
            ? (this.remoteState.bielAxiomZones ?? [])
            : this.world.bielAxiomZones
          ).find(
            (z) =>
              z.ownerId === ownerKey &&
              Boolean(z.inSewer) === Boolean(this.activeSewer),
          )
        : undefined;
    const bielAxiomHold = Boolean(activeBielAxiom && activeBielAxiom.timer > 0);
    const bielAxiomFinishing = Boolean(
      activeBielAxiom && activeBielAxiom.timer <= 0.34,
    );

    rig.auraRing.rotation.z = this.elapsed * 0.85;

    if (character === 'martins' && rig.martinsParts) {
      rig.bodyGroup.position.y = 0;
      applyMartinsCombatAnimation(rig.martinsParts, {
        elapsed: this.elapsed,
        walkPhase: st.walkPhase,
        runBlend,
        turnLean: st.turnLean,
        boxerIdlePulse: Math.sin(this.elapsed * 4.8),
        attackProgress:
          st.attackAnim > 0 ? 1 - st.attackAnim / st.attackDuration : null,
        comboStep: st.comboStep,
        skillKind: st.skillAnimTimer > 0 ? st.skillAnimKind : null,
        skillProgress:
          st.skillAnimTimer > 0 && st.skillAnimKind
            ? 1 - st.skillAnimTimer / st.skillAnimDuration
            : null,
        skillVariant: st.skillVariant,
        empoweredStrikeForm: st.attackAnim > 0 ? st.martinsEmpoweredForm : null,
        martinsCapoeiraStep: st.martinsCapoeiraStep,
        martinsGuardActive,
        martinsRodaKind: st.martinsRodaKind,
        martinsRodaStep: st.martinsRodaStep,
        dashProgress:
          dashTimer > 0 ? THREE.MathUtils.clamp(1 - dashTimer / 0.22, 0, 1) : null,
        hurtIntensity: pHurt,
      });
    } else if (character === 'ely' && rig.elyParts) {
      rig.bodyGroup.position.y = 0;
      applyElyCombatAnimation(rig.elyParts, {
        elapsed: this.elapsed,
        walkPhase: st.walkPhase,
        runBlend,
        turnLean: st.turnLean,
        idlePulse: Math.sin(this.elapsed * 3.6),
        attackProgress:
          st.attackAnim > 0 ? 1 - st.attackAnim / st.attackDuration : null,
        comboStep: st.comboStep,
        dashProgress:
          dashTimer > 0 ? THREE.MathUtils.clamp(1 - dashTimer / 0.22, 0, 1) : null,
        hurtIntensity: pHurt,
      });
    } else if (character === 'francis' && rig.francisParts) {
      rig.bodyGroup.position.y = 0;
      applyFrancisCombatAnimation(rig.francisParts, {
        elapsed: this.elapsed,
        walkPhase: st.walkPhase,
        runBlend,
        turnLean: st.turnLean,
        breathPulse: Math.sin(this.elapsed * 2.2),
        attackProgress:
          st.attackAnim > 0 ? 1 - st.attackAnim / st.attackDuration : null,
        comboStep: st.comboStep,
        dashProgress:
          dashTimer > 0 ? THREE.MathUtils.clamp(1 - dashTimer / 0.22, 0, 1) : null,
        hurtIntensity: pHurt,
        skillKind: st.skillAnimTimer > 0 ? st.skillAnimKind : null,
        skillProgress:
          st.skillAnimTimer > 0 && st.skillAnimKind
            ? 1 - st.skillAnimTimer / st.skillAnimDuration
            : null,
        francisChannelingColossus,
        isWalking: francisSlowWalk,
        mountainSkinActive: francisMountainSkinActive,
      });
    } else if (rig.mixamoHeroParts) {
      rig.bodyGroup.position.y = 0;
      if (!(character === 'taiga' && taigaTigerForm) && st.tigerTailPhysics.initialized) {
        resetTigerTailPhysicsState(st.tigerTailPhysics);
      }
      let targetIdleAlert = 0.15;
      if (character === 'taiga' && taigaTigerForm) {
        if (
          st.attackAnim > 0 ||
          st.skillAnimTimer > 0 ||
          pHurt > 0.02 ||
          taigaPredatorExecActive ||
          st.taigaRoarWindupTimer > 0
        ) {
          st.tigerCombatAlertTimer = 4.5;
        } else if (dt > 0) {
          st.tigerCombatAlertTimer = Math.max(0, st.tigerCombatAlertTimer - dt);
        }

        const enemies =
          this.mode === 'crossplay' && this.remoteState
            ? this.remoteState.enemies
            : this.world.enemies;
        let minEnemyDist = Infinity;
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (Boolean(e.inSewer) !== Boolean(this.activeSewer)) continue;
          const d = Math.hypot(e.x - curX, e.z - curZ);
          if (d < minEnemyDist) minEnemyDist = d;
        }

        const passiveMode =
          this.mode === 'devtest' && this.world.devEnemiesPassive;
        const attentiveRadius = passiveMode ? 5.0 : 16.5;
        if (st.tigerCombatAlertTimer > 0 || (!passiveMode && minEnemyDist < 7.5)) {
          targetIdleAlert = 0.95;
        } else if (minEnemyDist < attentiveRadius || st.tigerStopSettle > 0.06) {
          targetIdleAlert = 0.52;
        } else {
          targetIdleAlert =
            0.1 + 0.14 * Math.max(0, Math.sin(this.elapsed * 0.17 + 0.5));
        }
        st.tigerIdleAlertness = THREE.MathUtils.damp(
          st.tigerIdleAlertness,
          targetIdleAlert,
          2.2,
          dt,
        );
      }

      applyMixamoHeroCombatAnimation(rig.mixamoHeroParts, character, {
        elapsed: this.elapsed,
        walkPhase: st.walkPhase,
        runBlend,
        turnLean: st.turnLean,
        boxerIdlePulse: Math.sin(this.elapsed * 3.8),
        attackProgress:
          st.attackAnim > 0 ? 1 - st.attackAnim / st.attackDuration : null,
        comboStep: st.comboStep,
        skillKind: st.skillAnimTimer > 0 ? st.skillAnimKind : null,
        skillProgress:
          st.skillAnimTimer > 0 && st.skillAnimKind
            ? 1 - st.skillAnimTimer / st.skillAnimDuration
            : null,
        skillVariant: st.skillVariant,
        bielAxiomHold,
        bielAxiomFinishing,
        bielSlowWalk,
        dashProgress:
          dashTimer > 0 ? THREE.MathUtils.clamp(1 - dashTimer / 0.22, 0, 1) : null,
        hurtIntensity: pHurt,
        taigaTigerForm,
        taigaGuardActive,
        taigaRoarWindupProgress:
          st.taigaRoarWindupTimer > 0
            ? 1 - st.taigaRoarWindupTimer / Math.max(0.1, st.taigaRoarWindupDuration)
            : null,
        taigaLeapProgress:
          st.taigaLeapTimer > 0
            ? 1 - st.taigaLeapTimer / Math.max(0.1, st.taigaLeapDuration)
            : null,
        taigaPredatorPhase:
          st.taigaPredatorTimer > 0 && st.taigaPredatorPhase
            ? st.taigaPredatorPhase
            : taigaPredatorExecActive
              ? 'pursuit'
              : null,
        tigerLocomotion:
          character === 'taiga' && taigaTigerForm
            ? {
                speedNorm: st.tigerSpeedNorm,
                stridePhase: st.tigerStridePhase,
                accel: st.tigerAccel,
                stopSettle: st.tigerStopSettle,
                turnRate: st.tigerTurnRate,
                idleAlertness: st.tigerIdleAlertness,
              }
            : null,
        tigerTailPhysics:
          character === 'taiga' && taigaTigerForm
            ? {
                state: st.tigerTailPhysics,
                config: this.tigerTailPhysicsConfig,
                dt: Math.min(dt, 0.05),
                yaw: rig.group.rotation.y,
                vx: st.tigerVelX,
                vz: st.tigerVelZ,
                turnRate: st.tigerTurnRate,
                speedNorm: st.tigerSpeedNorm,
              }
            : null,
      });
    } else if (rig.skinnedHeroParts) {
      rig.bodyGroup.position.y = 0;
      applySkinnedHeroCombatAnimation(rig.skinnedHeroParts, character, {
        elapsed: this.elapsed,
        walkPhase: st.walkPhase,
        runBlend,
        turnLean: st.turnLean,
        idlePulse: Math.sin(this.elapsed * 3.4),
        attackProgress:
          st.attackAnim > 0 ? 1 - st.attackAnim / st.attackDuration : null,
        comboStep: st.comboStep,
        skillKind: st.skillAnimTimer > 0 ? st.skillAnimKind : null,
        skillProgress:
          st.skillAnimTimer > 0 && st.skillAnimKind
            ? 1 - st.skillAnimTimer / st.skillAnimDuration
            : null,
        dashProgress:
          dashTimer > 0 ? THREE.MathUtils.clamp(1 - dashTimer / 0.22, 0, 1) : null,
        hurtIntensity: pHurt,
      });
    } else {
      // Fallback genérico
      const moving = runBlend > 0.15 || inputMovingFallback;
      rig.bodyGroup.position.y = moving
        ? Math.abs(Math.sin(this.elapsed * 11)) * 0.12
        : Math.sin(this.elapsed * 2.5) * 0.03;

      const castProgress = pCast / 0.22;
      rig.weaponPivot.rotation.x =
        castProgress > 0 ? Math.sin(castProgress * Math.PI) * 0.78 : 0;
      if (rig.staffCrystal) {
        rig.staffCrystal.rotation.y = this.elapsed * 2.2;
      }
      if (rig.staffRing) {
        rig.staffRing.rotation.z = this.elapsed * 2.6;
        rig.staffRing.rotation.y = this.elapsed * 1.4;
      }
      if (rig.leftArmPivot) {
        rig.leftArmPivot.rotation.x =
          -0.32 +
          (moving
            ? Math.sin(this.elapsed * 11) * 0.18
            : Math.sin(this.elapsed * 2.2) * 0.04) -
          (castProgress > 0 ? Math.sin(castProgress * Math.PI) * 0.25 : 0);
      }
      if (rig.capeGroup) {
        rig.capeGroup.rotation.x = moving
          ? 0.22 + Math.abs(Math.sin(this.elapsed * 11)) * 0.14
          : 0.05 + Math.sin(this.elapsed * 2.2) * 0.03;
      }
    }

    const glbMats =
      rig.martinsParts?.materials ??
      rig.elyParts?.materials ??
      rig.francisParts?.materials ??
      rig.mixamoHeroParts?.materials ??
      rig.skinnedHeroParts?.materials;
    if (glbMats && glbMats.length > 0) {
      for (const mat of glbMats) {
        if (pHurt > 0) {
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = pHurt * 1.4;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    } else if (pHurt > 0) {
      rig.primaryMat.emissive.setHex(0xef4444);
      rig.primaryMat.emissiveIntensity = pHurt * 1.4;
    } else {
      rig.primaryMat.emissive.setHex(0x000000);
      rig.primaryMat.emissiveIntensity = 0;
    }
  }

  private startEnemyDeath(
    rig: EnemyRig,
    kind: DeathAnimEnemyKind,
    slimeSoftBody?: SlimeSoftBodyState,
  ): void {
    rig.hpBarGroup.visible = false;
    for (const m of rig.flashMaterials) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
    rig.group.userData.__deathOpacityPrepared = true;
    rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat) continue;
          if (mat.userData.__deathBaseOpacity === undefined) {
            mat.userData.__deathBaseOpacity = mat.opacity;
          }
          mat.transparent = true;
        }
      }
    });

    const duration =
      kind === 'SlimeMusgo'
        ? 0.78
        : kind === 'GolemBroto'
          ? 0.98
          : kind === 'TitaClareira'
            ? 1.38
            : kind === 'EspectroAmetista'
              ? 0.92
              : kind === 'GuardiaoObsidiana'
                ? 1.04
                : kind === 'SenhorObsidiana'
                  ? 1.45
                  : kind === 'AranhaAbissal'
                    ? 0.9
                    : kind === 'SentinelaRunica'
                      ? 1.02
                      : kind === 'ColossoCarmesim'
                        ? 1.12
                        : 1.65;

    this.dyingEnemies.push({
      rig,
      kind,
      elapsed: 0,
      duration,
      burstSpawned: false,
      impactSpawned: false,
      slimeSoftBody:
        slimeSoftBody ??
        (kind === 'SlimeMusgo' ? createSlimeSoftBodyState() : undefined),
    });
  }

  private setRigDeathOpacity(rig: EnemyRig, alpha: number): void {
    const clamped = Math.max(0, Math.min(1, alpha));
    rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat) continue;
          const base =
            typeof mat.userData.__deathBaseOpacity === 'number'
              ? mat.userData.__deathBaseOpacity
              : 1;
          mat.opacity = base * clamped;
        }
      }
    });
  }

  private disposeDyingRig(rig: EnemyRig): void {
    rig.group.userData.__disposed = true;
    this.combatGroup.remove(rig.group);
    rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (!m.geometry?.userData?.__sharedGlbAsset) {
          m.geometry?.dispose();
        }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          mat?.dispose();
        }
      }
    });
  }

  private startHeroDeath(
    character: CharacterId,
    x: number,
    z: number,
    yaw: number,
  ): number {
    const rig = createCharacterMesh(character, this.shadowTex);
    rig.group.position.set(x, 0, z);
    rig.group.rotation.y = yaw;
    rig.group.userData.ppCategory = 'actor';
    rig.auraRing.userData.ppSkipMetadata = true;
    prepareCharacterOpacity(rig);
    this.combatGroup.add(rig.group);

    const duration = getHeroDeathDuration(character);
    this.dyingHeroes.push({
      rig,
      character,
      elapsed: 0,
      duration,
      burstSpawned: false,
      impactSpawned: false,
    });
    return duration;
  }

  private disposeDyingHeroRig(rig: CharacterRig): void {
    this.combatGroup.remove(rig.group);
    rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (!m.geometry?.userData?.__sharedGlbAsset) {
          m.geometry?.dispose();
        }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          mat?.dispose();
        }
      }
    });
  }

  private updateDyingHeroes(dt: number): void {
    if (dt <= 0 || this.dyingHeroes.length === 0) return;

    for (let i = this.dyingHeroes.length - 1; i >= 0; i--) {
      const entry = this.dyingHeroes[i];
      entry.elapsed += dt;
      const p = Math.min(1, entry.elapsed / entry.duration);
      const { rig, character } = entry;
      const wx = rig.group.position.x;
      const wz = rig.group.position.z;
      const yaw = rig.group.rotation.y;

      if (p >= 0.34 && !entry.burstSpawned) {
        entry.burstSpawned = true;
        if (character === 'biel') {
          this.spawnBurst(wx, 0.9, wz, 0x38bdf8, 12);
          this.spawnBurst(wx, 0.85, wz, 0x10b981, 10);
          this.spawnBurst(wx, 0.95, wz, 0xfbbf24, 10);
        } else if (character === 'ariana') {
          this.spawnBurst(wx, 1.15, wz, 0xc084fc, 14);
          this.spawnBurst(wx, 1.05, wz, 0xf472b6, 8);
        } else if (character === 'ely') {
          this.spawnBurst(wx, 1.05, wz, 0x2dd4bf, 14);
          this.spawnBurst(wx, 0.95, wz, 0x99f6e4, 8);
        } else if (character === 'martins') {
          this.spawnBurst(wx, 1.05, wz, 0xfbbf24, 14);
          this.spawnBurst(wx, 0.95, wz, 0xfde68a, 8);
        } else if (character === 'francis') {
          this.spawnBurst(wx, 1.05, wz, 0xf97316, 12);
          this.spawnBurst(wx, 0.75, wz, 0x78716c, 16);
          this.spawnBurst(wx, 0.55, wz, 0x57534e, 10);
        } else {
          const hex = CHARACTERS[character].primaryColor;
          this.spawnBurst(wx, 1.05, wz, hex, 14);
          this.spawnBurst(wx, 0.95, wz, 0xe2e8f0, 8);
        }
      }

      if (p >= 0.66 && !entry.impactSpawned) {
        entry.impactSpawned = true;
        if (character === 'francis' || character === 'baldur') {
          const hitX = wx + Math.sin(yaw) * 0.5;
          const hitZ = wz + Math.cos(yaw) * 0.5;
          const shock = createBielSkillVfx('rockShockwave', 1.5);
          shock.position.set(hitX, 0, hitZ);
          this.combatGroup.add(shock);
          this.meleeVfx.push({
            group: shock,
            life: 0.34,
            maxLife: 0.34,
            startScale: 0.35,
            endScale: 1.15,
          });
          this.spawnBurst(hitX, 0.25, hitZ, 0x94a3b8, 10);
          this.spawnBurst(
            hitX,
            0.25,
            hitZ,
            character === 'baldur' ? 0x60a5fa : 0xf59e0b,
            6,
          );
        } else {
          const hex =
            character === 'biel'
              ? 0x38bdf8
              : character === 'ariana'
                ? 0xc084fc
                : character === 'ely'
                  ? 0x2dd4bf
                  : character === 'martins'
                    ? 0xfbbf24
                    : CHARACTERS[character].primaryColor;
          this.spawnBurst(wx, 0.25, wz, hex, 10);
        }
      }

      const fade = applyHeroDeathPose(rig, character, p, dt);
      setCharacterDeathOpacity(rig, fade);

      if (p >= 1) {
        this.disposeDyingHeroRig(rig);
        this.dyingHeroes.splice(i, 1);
      }
    }
  }

  private updateDyingEnemies(dt: number): void {
    if (dt <= 0 || this.dyingEnemies.length === 0) return;

    for (let i = this.dyingEnemies.length - 1; i >= 0; i--) {
      const entry = this.dyingEnemies[i];
      entry.elapsed += dt;
      const p = Math.min(1, entry.elapsed / entry.duration);
      const { rig, kind } = entry;
      const wx = rig.group.position.x;
      const wz = rig.group.position.z;
      const yaw = rig.bodyGroup.rotation.y;

      if (kind === 'SlimeMusgo' && rig.slimeParts) {
        const { domeGroup, puddleRing, sproutGroup, bubbles } = rig.slimeParts;
        let fade = 1;
        let hopY = 0;
        let deathMelt = 0;
        let externalImpact = 0;

        if (p < 0.22) {
          // Fase 1: Choque inicial gelatinoso com impacto e compressão elástica
          const t = p / 0.22;
          const ease = Math.sin((t * Math.PI) / 2);
          hopY = Math.sin(t * Math.PI) * 0.08;
          deathMelt = 0.22 * ease;
          if (!entry.impactSpawned) {
            entry.impactSpawned = true;
            externalImpact = 1.25;
          }
          puddleRing?.scale.set(1 + 0.16 * ease, 1, 1 + 0.16 * ease);
          if (sproutGroup) sproutGroup.rotation.z = 0.25 * ease;
        } else if (p < 0.72) {
          // Fase 2: Derretimento viscoso em poça orgânica
          if (!entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 0.45, wz, 0x34d399, 10);
            this.spawnBurst(wx, 0.3, wz, 0xa7f3d0, 5);
          }
          const t = (p - 0.22) / 0.5;
          const melt = 1 - Math.pow(1 - t, 2);
          deathMelt = THREE.MathUtils.lerp(0.22, 0.9, melt);
          puddleRing?.scale.set(
            THREE.MathUtils.lerp(1.16, 1.72, melt),
            THREE.MathUtils.lerp(1, 0.45, melt),
            THREE.MathUtils.lerp(1.16, 1.72, melt),
          );
          if (sproutGroup) {
            sproutGroup.rotation.z = THREE.MathUtils.lerp(0.25, 1.48, melt);
            sproutGroup.rotation.x = 0.65 * melt;
          }
          if (bubbles) {
            const bubbleScale = Math.max(0.01, 1 - melt * 1.15);
            for (const b of bubbles) {
              b.scale.setScalar(bubbleScale);
            }
          }
        } else {
          // Fase 3: Dissolução final da poça
          const t = (p - 0.72) / 0.28;
          fade = 1 - t;
          deathMelt = THREE.MathUtils.lerp(0.9, 1.0, t);
          puddleRing?.scale.set(1.72 + 0.16 * t, 0.35, 1.72 + 0.16 * t);
          if (sproutGroup) {
            sproutGroup.rotation.z = 1.48;
            sproutGroup.rotation.x = 0.65;
          }
          if (bubbles) {
            for (const b of bubbles) {
              b.scale.setScalar(0.01);
            }
          }
        }

        rig.bodyGroup.position.y = hopY;
        domeGroup.scale.set(1, 1, 1);
        domeGroup.rotation.x = 0;

        if (!entry.slimeSoftBody) {
          entry.slimeSoftBody = createSlimeSoftBodyState();
        }
        const frame = stepSlimeSoftBodyPhysics(
          entry.slimeSoftBody,
          {
            dt,
            elapsed: this.elapsed + entry.elapsed,
            worldX: wx,
            worldZ: wz,
            yaw,
            verticalY: hopY,
            isAirborne: hopY > 0.03,
            externalImpact,
            deathMelt,
          },
          this.slimeSoftBodyConfig,
        );
        applySlimeSoftBodyPose(rig.slimeParts, frame);
        this.setRigDeathOpacity(rig, fade);
      } else if (kind === 'GolemBroto' && rig.golemParts) {
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          chestCrystal,
        } = rig.golemParts;
        let fade = 1;

        if (p < 0.26) {
          // Fase 1: Desequilíbrio mineral e falha no cristal do peito
          const t = p / 0.26;
          const ease = Math.sin((t * Math.PI) / 2);
          const tremor = Math.sin(t * Math.PI * 6) * 0.09 * (1 - t * 0.4);
          rig.bodyGroup.position.y = 0;
          upperBodyGroup.position.set(0, 0.62 - 0.04 * ease, -0.06 * ease);
          upperBodyGroup.rotation.set(-0.26 * ease, tremor, tremor * 0.8);
          headGroup.rotation.set(-0.18 * ease, tremor * 1.4, tremor);
          leftArmPivot.rotation.set(-0.25 * ease, 0, -0.45 * ease);
          rightArmPivot.rotation.set(-0.25 * ease, 0, 0.45 * ease);
          leftLegPivot.rotation.x = -0.14 * ease;
          rightLegPivot.rotation.x = 0.16 * ease;
          chestCrystal.scale.setScalar(
            Math.max(0.15, 1 - 0.65 * ease + Math.sin(t * 28) * 0.16),
          );
          if (!entry.burstSpawned && t > 0.7) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 1.05, wz, 0xfbbf24, 9);
          }
        } else if (p < 0.72) {
          // Fase 2: Pernas cedem e o golem desaba pesadamente para frente
          const t = (p - 0.26) / 0.46;
          const fall = t * t;
          const rebound =
            t > 0.82 ? Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.06 : 0;
          rig.bodyGroup.position.y = -0.34 * fall + rebound;
          upperBodyGroup.position.set(0, 0.58 - 0.16 * fall, 0.24 * fall);
          upperBodyGroup.rotation.set(
            THREE.MathUtils.lerp(-0.26, 1.38, fall) - rebound * 0.8,
            0.08 * fall,
            0.14 * fall,
          );
          headGroup.rotation.set(0.32 * fall, 0.12 * fall, 0.1 * fall);
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.25, 0.92, fall),
            0,
            THREE.MathUtils.lerp(-0.45, -0.28, fall),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.25, 1.04, fall),
            0,
            THREE.MathUtils.lerp(0.45, 0.26, fall),
          );
          leftLegPivot.rotation.x = THREE.MathUtils.lerp(-0.14, 0.78, fall);
          rightLegPivot.rotation.x = THREE.MathUtils.lerp(0.16, 0.56, fall);
          chestCrystal.scale.setScalar(Math.max(0.02, 0.35 * (1 - fall)));

          if (t >= 0.82 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            const fx = wx + Math.sin(yaw) * 0.85;
            const fz = wz + Math.cos(yaw) * 0.85;
            this.spawnBurst(fx, 0.28, fz, 0x78716c, 11);
            this.spawnBurst(fx, 0.35, fz, 0x84cc16, 6);
          }
        } else {
          // Fase 3: Poeira assenta e o corpo desaparece
          const t = (p - 0.72) / 0.28;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.34 - 0.16 * t;
          upperBodyGroup.position.set(0, 0.42, 0.24);
          upperBodyGroup.rotation.set(1.38, 0.08, 0.14);
          leftArmPivot.rotation.set(0.92, 0, -0.28);
          rightArmPivot.rotation.set(1.04, 0, 0.26);
          leftLegPivot.rotation.x = 0.78;
          rightLegPivot.rotation.x = 0.56;
          chestCrystal.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (kind === 'TitaClareira' && rig.titanParts) {
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          coreRing,
          heartCore,
        } = rig.titanParts;
        let fade = 1;

        if (p < 0.32) {
          // Fase 1: Núcleo solar sobrecarrega enquanto o colosso cambaleia
          const t = p / 0.32;
          const ease = Math.sin((t * Math.PI) / 2);
          const shake = Math.sin(t * Math.PI * 8) * 0.08;
          rig.bodyGroup.position.y = -0.08 * ease;
          upperBodyGroup.position.set(0, 1.12 - 0.08 * ease, -0.1 * ease);
          upperBodyGroup.rotation.set(-0.28 * ease, shake, shake * 0.9);
          headGroup.rotation.set(-0.34 * ease, -shake * 1.4, 0);
          leftArmPivot.rotation.set(-0.45 * ease, 0, -0.52 * ease);
          rightArmPivot.rotation.set(-0.45 * ease, 0, 0.52 * ease);
          leftLegPivot.rotation.x = 0.22 * ease;
          rightLegPivot.rotation.x = -0.18 * ease;
          coreRing.rotation.z += dt * 11;
          heartCore.scale.setScalar(1 + 0.52 * ease + Math.sin(t * 36) * 0.2);

          if (t >= 0.85 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 1.9, wz, 0xfbbf24, 18);
            this.spawnBurst(wx, 1.8, wz, 0x84cc16, 10);
          }
        } else if (p < 0.76) {
          // Fase 2: Colosso cai de joelhos e tomba com tremor sísmico
          const t = (p - 0.32) / 0.44;
          const fall = Math.pow(t, 1.85);
          const bounce =
            t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.1 : 0;
          rig.bodyGroup.position.y =
            THREE.MathUtils.lerp(-0.08, -0.68, fall) + bounce;
          upperBodyGroup.position.set(
            0,
            THREE.MathUtils.lerp(1.04, 0.72, fall),
            THREE.MathUtils.lerp(-0.1, 0.46, fall),
          );
          upperBodyGroup.rotation.set(
            THREE.MathUtils.lerp(-0.28, 1.46, fall) - bounce * 0.7,
            THREE.MathUtils.lerp(0, -0.1, fall),
            THREE.MathUtils.lerp(0, -0.16, fall),
          );
          headGroup.rotation.set(
            THREE.MathUtils.lerp(-0.34, 0.36, fall),
            -0.12 * fall,
            -0.08 * fall,
          );
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.45, 0.96, fall),
            0,
            THREE.MathUtils.lerp(-0.52, -0.34, fall),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.45, 1.12, fall),
            0,
            THREE.MathUtils.lerp(0.52, 0.34, fall),
          );
          leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.22, 1.04, fall);
          rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.86, fall);
          coreRing.rotation.z += dt * 4 * (1 - fall);
          heartCore.scale.setScalar(Math.max(0.02, 1.4 * (1 - fall * 1.15)));

          if (t >= 0.8 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            const hitX = wx + Math.sin(yaw) * 1.5;
            const hitZ = wz + Math.cos(yaw) * 1.5;
            const shock = createBielSkillVfx('rockShockwave', 2.9);
            shock.position.set(hitX, 0, hitZ);
            this.combatGroup.add(shock);
            this.meleeVfx.push({
              group: shock,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.45,
              endScale: 1.35,
            });
            this.spawnBurst(hitX, 0.4, hitZ, 0xf59e0b, 18);
            this.spawnBurst(hitX, 0.3, hitZ, 0x84cc16, 12);
            this.spawnBurst(hitX, 0.25, hitZ, 0x78716c, 10);
          }
        } else {
          // Fase 3: Dissolução final das ruínas do titã
          const t = (p - 0.76) / 0.24;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.68 - 0.24 * t;
          upperBodyGroup.position.set(0, 0.72, 0.46);
          upperBodyGroup.rotation.set(1.46, -0.1, -0.16);
          leftArmPivot.rotation.set(0.96, 0, -0.34);
          rightArmPivot.rotation.set(1.12, 0, 0.34);
          leftLegPivot.rotation.x = 1.04;
          rightLegPivot.rotation.x = 0.86;
          heartCore.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (kind === 'EspectroAmetista' && rig.specterParts) {
        const {
          cloakGroup,
          headGroup,
          leftArmPivot,
          rightArmPivot,
          orbitGroup: specterOrbit,
          shards,
          chestGem,
        } = rig.specterParts;
        let fade = 1;

        if (p < 0.28) {
          // Fase 1: Contração espectral e sobrecarga dos fragmentos de ametista
          const t = p / 0.28;
          const ease = Math.sin((t * Math.PI) / 2);
          const tremor = Math.sin(t * Math.PI * 7) * 0.12;
          rig.bodyGroup.position.y = 0.24 + 0.22 * ease;
          cloakGroup.position.set(0, 1.0, 0);
          cloakGroup.rotation.set(-0.34 * ease, tremor, tremor * 0.8);
          headGroup.rotation.set(-0.28 * ease, -tremor * 1.4, 0);
          leftArmPivot.rotation.set(-0.95 * ease, 0, -0.75 * ease);
          rightArmPivot.rotation.set(-0.95 * ease, 0, 0.75 * ease);
          specterOrbit.rotation.y += dt * 9;
          const spread = 0.72 + 0.52 * ease;
          for (let sIdx = 0; sIdx < shards.length; sIdx++) {
            const a = (sIdx * Math.PI) / 2;
            shards[sIdx].position.set(
              Math.cos(a) * spread,
              Math.sin(a * 2 + entry.elapsed * 5) * 0.16,
              Math.sin(a) * spread,
            );
          }
          chestGem.scale.setScalar(1 + 0.45 * ease + Math.sin(t * 32) * 0.18);
          if (t >= 0.7 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 1.25, wz, 0xc084fc, 12);
          }
        } else if (p < 0.74) {
          // Fase 2: Manto desaba sobre o chão enquanto os cristais se dispersam
          const t = (p - 0.28) / 0.46;
          const drop = Math.pow(t, 1.5);
          rig.bodyGroup.position.y = THREE.MathUtils.lerp(0.46, 0.0, drop);
          cloakGroup.position.set(0, THREE.MathUtils.lerp(1.0, 0.22, drop), 0);
          cloakGroup.scale.set(
            1 + 0.35 * drop,
            Math.max(0.18, 1 - 0.78 * drop),
            1 + 0.35 * drop,
          );
          cloakGroup.rotation.set(
            THREE.MathUtils.lerp(-0.34, 0.42, drop),
            0.35 * drop,
            0.18 * drop,
          );
          headGroup.rotation.set(
            THREE.MathUtils.lerp(-0.28, 0.65, drop),
            0.22 * drop,
            0,
          );
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.95, 0.48, drop),
            0,
            THREE.MathUtils.lerp(-0.75, -0.22, drop),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.95, 0.48, drop),
            0,
            THREE.MathUtils.lerp(0.75, 0.22, drop),
          );
          specterOrbit.position.y = THREE.MathUtils.lerp(0.98, 0.18, drop);
          specterOrbit.rotation.y += dt * (9 - 6 * drop);
          const spread = THREE.MathUtils.lerp(1.24, 1.85, drop);
          const shardScale = Math.max(0.05, 1 - drop * 0.9);
          for (let sIdx = 0; sIdx < shards.length; sIdx++) {
            const a = (sIdx * Math.PI) / 2;
            shards[sIdx].position.set(
              Math.cos(a) * spread,
              0.08 * (1 - drop),
              Math.sin(a) * spread,
            );
            shards[sIdx].scale.set(
              0.75 * shardScale,
              1.55 * shardScale,
              0.75 * shardScale,
            );
          }
          chestGem.scale.setScalar(Math.max(0.02, 1.45 * (1 - drop * 1.1)));

          if (t >= 0.75 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            this.spawnBurst(wx, 0.45, wz, 0xa855f7, 12);
            this.spawnBurst(wx, 0.3, wz, 0x3b0764, 8);
          }
        } else {
          // Fase 3: Dissolução etérea do espectro
          const t = (p - 0.74) / 0.26;
          fade = 1 - t;
          cloakGroup.scale.set(
            1.35 + 0.25 * t,
            Math.max(0.04, 0.22 * (1 - t)),
            1.35 + 0.25 * t,
          );
          chestGem.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (kind === 'GuardiaoObsidiana' && rig.guardianParts) {
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          core,
        } = rig.guardianParts;
        let fade = 1;

        if (p < 0.26) {
          // Fase 1: Falha no núcleo rúnico carmesim e cambaleio da armadura
          const t = p / 0.26;
          const ease = Math.sin((t * Math.PI) / 2);
          const tremor = Math.sin(t * Math.PI * 6) * 0.08 * (1 - t * 0.35);
          rig.bodyGroup.position.y = 0;
          upperBodyGroup.position.set(0, 0.78 - 0.05 * ease, -0.08 * ease);
          upperBodyGroup.rotation.set(-0.28 * ease, tremor, tremor * 0.8);
          headGroup.rotation.set(-0.22 * ease, -tremor * 1.3, 0);
          leftArmPivot.rotation.set(-0.45 * ease, -0.25 * ease, -0.42 * ease);
          rightArmPivot.rotation.set(-0.55 * ease, 0, 0.45 * ease);
          leftLegPivot.rotation.x = -0.18 * ease;
          rightLegPivot.rotation.x = 0.2 * ease;
          core.scale.setScalar(
            Math.max(0.12, 1 - 0.5 * ease + Math.sin(t * 30) * 0.18),
          );
          if (t >= 0.7 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 1.25, wz, 0xf43f5e, 10);
          }
        } else if (p < 0.72) {
          // Fase 2: Pernas cedem e a couraça de obsidiana desaba com impacto metálico
          const t = (p - 0.26) / 0.46;
          const fall = t * t;
          const rebound =
            t > 0.82 ? Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.05 : 0;
          rig.bodyGroup.position.y = -0.44 * fall + rebound;
          upperBodyGroup.position.set(0, 0.73 - 0.2 * fall, 0.26 * fall);
          upperBodyGroup.rotation.set(
            THREE.MathUtils.lerp(-0.28, 1.32, fall) - rebound * 0.7,
            -0.22 * fall,
            -0.26 * fall,
          );
          headGroup.rotation.set(0.36 * fall, -0.16 * fall, -0.12 * fall);
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.45, 0.88, fall),
            -0.25,
            THREE.MathUtils.lerp(-0.42, -0.65, fall),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.55, 1.05, fall),
            0,
            THREE.MathUtils.lerp(0.45, 0.58, fall),
          );
          leftLegPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.86, fall);
          rightLegPivot.rotation.x = THREE.MathUtils.lerp(0.2, 0.64, fall);
          core.scale.setScalar(Math.max(0.02, 0.5 * (1 - fall)));

          if (t >= 0.82 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            const fx = wx + Math.sin(yaw) * 0.95;
            const fz = wz + Math.cos(yaw) * 0.95;
            this.spawnBurst(fx, 0.3, fz, 0x475569, 12);
            this.spawnBurst(fx, 0.35, fz, 0xe11d48, 8);
          }
        } else {
          // Fase 3: Armadura cai em repouso e desaparece
          const t = (p - 0.72) / 0.28;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.44 - 0.16 * t;
          upperBodyGroup.position.set(0, 0.53, 0.26);
          upperBodyGroup.rotation.set(1.32, -0.22, -0.26);
          leftArmPivot.rotation.set(0.88, -0.25, -0.65);
          rightArmPivot.rotation.set(1.05, 0, 0.58);
          leftLegPivot.rotation.x = 0.86;
          rightLegPivot.rotation.x = 0.64;
          core.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (kind === 'SenhorObsidiana' && rig.overlordParts) {
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          capePivot,
          abyssOrb,
          core,
        } = rig.overlordParts;
        let fade = 1;

        if (p < 0.34) {
          // Fase 1: Sobrecarga abissal do soberano e rachadura da coroa
          const t = p / 0.34;
          const ease = Math.sin((t * Math.PI) / 2);
          const shake = Math.sin(t * Math.PI * 8) * 0.09;
          rig.bodyGroup.position.y = -0.06 * ease;
          upperBodyGroup.position.set(0, 1.24 - 0.1 * ease, -0.14 * ease);
          upperBodyGroup.rotation.set(-0.32 * ease, shake, shake * 0.85);
          headGroup.rotation.set(-0.36 * ease, -shake * 1.4, 0);
          leftArmPivot.rotation.set(-0.68 * ease, 0, -0.58 * ease);
          rightArmPivot.rotation.set(-0.68 * ease, 0, 0.58 * ease);
          leftLegPivot.rotation.x = 0.24 * ease;
          rightLegPivot.rotation.x = -0.2 * ease;
          capePivot.rotation.x = 0.42 * ease;
          abyssOrb.scale.setScalar(1 + 0.65 * ease + Math.sin(t * 34) * 0.22);
          core.scale.setScalar(1 + 0.55 * ease + Math.sin(t * 38) * 0.2);
          if (rig.haloRing) {
            rig.haloRing.rotation.z += dt * 12;
          }

          if (t >= 0.82 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 2.0, wz, 0xc084fc, 18);
            this.spawnBurst(wx, 1.9, wz, 0xf43f5e, 12);
          }
        } else if (p < 0.76) {
          // Fase 2: Senhor de Obsidiana cai de joelhos e tomba sobre a arena
          const t = (p - 0.34) / 0.42;
          const fall = Math.pow(t, 1.85);
          const bounce =
            t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.1 : 0;
          rig.bodyGroup.position.y =
            THREE.MathUtils.lerp(-0.06, -0.82, fall) + bounce;
          upperBodyGroup.position.set(
            0,
            THREE.MathUtils.lerp(1.14, 0.78, fall),
            THREE.MathUtils.lerp(-0.14, 0.52, fall),
          );
          upperBodyGroup.rotation.set(
            THREE.MathUtils.lerp(-0.32, 1.44, fall) - bounce * 0.65,
            0.12 * fall,
            0.18 * fall,
          );
          headGroup.rotation.set(
            THREE.MathUtils.lerp(-0.36, 0.38, fall),
            0.14 * fall,
            0.1 * fall,
          );
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.68, 0.94, fall),
            0,
            THREE.MathUtils.lerp(-0.58, -0.38, fall),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.68, 1.12, fall),
            0,
            THREE.MathUtils.lerp(0.58, 0.36, fall),
          );
          leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.24, 1.06, fall);
          rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.2, 0.88, fall);
          capePivot.rotation.x = THREE.MathUtils.lerp(0.42, 0.08, fall);
          abyssOrb.scale.setScalar(Math.max(0.02, 1.65 * (1 - fall * 1.2)));
          core.scale.setScalar(Math.max(0.02, 1.55 * (1 - fall * 1.2)));
          if (rig.haloRing) {
            rig.haloRing.rotation.z += dt * 4 * (1 - fall);
            rig.haloRing.scale.setScalar(Math.max(0.15, 1 - fall * 0.85));
          }

          if (t >= 0.8 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            const hitX = wx + Math.sin(yaw) * 1.65;
            const hitZ = wz + Math.cos(yaw) * 1.65;
            const shock = createBielSkillVfx('rockShockwave', 2.9);
            shock.position.set(hitX, 0, hitZ);
            this.combatGroup.add(shock);
            this.meleeVfx.push({
              group: shock,
              life: 0.42,
              maxLife: 0.42,
              startScale: 0.45,
              endScale: 1.4,
            });
            this.spawnBurst(hitX, 0.42, hitZ, 0xe11d48, 18);
            this.spawnBurst(hitX, 0.35, hitZ, 0xa855f7, 14);
            this.spawnBurst(hitX, 0.28, hitZ, 0x334155, 12);
          }
        } else {
          // Fase 3: Dissolução final do Senhor de Obsidiana
          const t = (p - 0.76) / 0.24;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.82 - 0.24 * t;
          upperBodyGroup.position.set(0, 0.78, 0.52);
          upperBodyGroup.rotation.set(1.44, 0.12, 0.18);
          leftArmPivot.rotation.set(0.94, 0, -0.38);
          rightArmPivot.rotation.set(1.12, 0, 0.36);
          leftLegPivot.rotation.x = 1.06;
          rightLegPivot.rotation.x = 0.88;
          abyssOrb.scale.setScalar(0.02);
          core.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (entry.kind === 'AranhaAbissal' && rig.spiderParts) {
        const {
          thoraxGroup,
          abdomenMesh,
          leftMandible,
          rightMandible,
          legs,
        } = rig.spiderParts;
        const legYawOffsets = [0.42, 0.0, -0.45];
        let fade = 1;
        if (p < 0.3) {
          // Fase 1: Espasmo venenoso e abertura das quelíceras
          const t = p / 0.3;
          const ease = Math.sin((t * Math.PI) / 2);
          const jitter = Math.sin(t * Math.PI * 6) * 0.12;
          rig.bodyGroup.position.y = 0.16 * ease;
          rig.bodyGroup.rotation.set(0, 0, jitter);
          thoraxGroup.position.set(0, 0.56 + 0.08 * ease, -0.06 * ease);
          thoraxGroup.rotation.x = -0.35 * ease;
          leftMandible.rotation.y = -0.68 * ease;
          rightMandible.rotation.y = 0.68 * ease;
          const pulse = 1 + 0.32 * ease + Math.sin(t * 28) * 0.1;
          abdomenMesh.scale.set(0.95 * pulse, 0.85 * pulse, 1.28 * (1 + 0.24 * ease));
          for (const leg of legs) {
            leg.pivot.rotation.y =
              leg.side * legYawOffsets[leg.index] + Math.sin(t * 24 + leg.index) * 0.14;
            leg.pivot.rotation.z = leg.side * (0.38 * ease + Math.sin(t * 30 + leg.index) * 0.1);
            leg.knee.rotation.z = -leg.side * 0.3 * ease;
          }

          if (t >= 0.78 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 0.72, wz, 0xf43f5e, 14);
            this.spawnBurst(wx, 0.58, wz, 0x31102f, 8);
          }
        } else if (p < 0.72) {
          // Fase 2: Aranha vira de costas enquanto as 6 patas encolhem para dentro
          const t = (p - 0.3) / 0.42;
          const collapse = Math.pow(t, 1.65);
          const bounce =
            t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * 0.08 : 0;
          rig.bodyGroup.position.y =
            THREE.MathUtils.lerp(0.16, 0.84, collapse) + bounce;
          rig.bodyGroup.rotation.set(
            0.18 * collapse,
            0,
            THREE.MathUtils.lerp(0, 2.68, collapse),
          );
          thoraxGroup.position.set(
            0,
            THREE.MathUtils.lerp(0.64, 0.56, collapse),
            THREE.MathUtils.lerp(-0.06, 0, collapse),
          );
          thoraxGroup.rotation.x = THREE.MathUtils.lerp(-0.35, 0.16, collapse);
          leftMandible.rotation.y = THREE.MathUtils.lerp(-0.68, 0.08, collapse);
          rightMandible.rotation.y = THREE.MathUtils.lerp(0.68, -0.08, collapse);
          const shrink = 1.32 - 0.55 * collapse;
          abdomenMesh.scale.set(
            0.95 * shrink,
            0.85 * shrink,
            1.28 * (1.24 - 0.46 * collapse),
          );
          for (const leg of legs) {
            leg.pivot.rotation.y = leg.side * legYawOffsets[leg.index];
            leg.pivot.rotation.z =
              leg.side * THREE.MathUtils.lerp(0.38, 0.58, collapse);
            leg.knee.rotation.z =
              -leg.side * THREE.MathUtils.lerp(0.3, 0.98, collapse);
          }

          if (t >= 0.78 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            this.spawnBurst(wx, 0.3, wz, 0xe11d48, 14);
            this.spawnBurst(wx, 0.24, wz, 0x31102f, 10);
          }
        } else {
          // Fase 3: Dissolução da aranha abissal
          const t = (p - 0.72) / 0.28;
          fade = 1 - t;
          rig.bodyGroup.position.y = 0.84 - 0.16 * t;
          rig.bodyGroup.rotation.set(0.18, 0, 2.68);
          abdomenMesh.scale.set(0.95 * 0.77, 0.85 * 0.77, 1.28 * 0.78);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (entry.kind === 'SentinelaRunica' && rig.sentinelParts) {
        const {
          coreGroup,
          outerRing,
          innerRing,
          leftBladePivot,
          rightBladePivot,
          eyeCore,
        } = rig.sentinelParts;
        let fade = 1;
        if (p < 0.34) {
          // Fase 1: Sobrecarga dos anéis rúnicos e abertura brusca das lâminas
          const t = p / 0.34;
          const ease = Math.sin((t * Math.PI) / 2);
          rig.bodyGroup.position.y =
            0.22 * ease + Math.sin(t * Math.PI * 7) * 0.05;
          coreGroup.rotation.set(
            -0.28 * ease,
            Math.sin(t * 26) * 0.14,
            Math.sin(t * 22) * 0.1,
          );
          outerRing.rotation.z += dt * 15;
          outerRing.rotation.x += dt * 7;
          innerRing.rotation.y -= dt * 18;
          innerRing.rotation.x = Math.PI / 3;
          leftBladePivot.position.set(
            -0.96 - 0.46 * ease,
            1.28 + 0.14 * ease,
            -0.18 * ease,
          );
          rightBladePivot.position.set(
            0.96 + 0.46 * ease,
            1.28 + 0.14 * ease,
            -0.18 * ease,
          );
          leftBladePivot.rotation.set(-0.4 * ease, 0, 0.45 * ease);
          rightBladePivot.rotation.set(-0.4 * ease, 0, -0.45 * ease);
          eyeCore.scale.setScalar(1 + 0.75 * ease + Math.sin(t * 34) * 0.22);

          if (t >= 0.8 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 1.35, wz, 0x38bdf8, 16);
            this.spawnBurst(wx, 1.3, wz, 0xf59e0b, 10);
          }
        } else if (p < 0.74) {
          // Fase 2: Núcleo se apaga e monólito com lâminas desaba ao solo
          const t = (p - 0.34) / 0.4;
          const drop = Math.pow(t, 1.9);
          const bounce =
            t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.08 : 0;
          rig.bodyGroup.position.y =
            THREE.MathUtils.lerp(0.22, -0.88, drop) + bounce;
          coreGroup.rotation.set(
            THREE.MathUtils.lerp(-0.28, 1.22, drop),
            0.35 * drop,
            0.28 * drop,
          );
          outerRing.rotation.z += dt * 15 * (1 - drop);
          innerRing.rotation.y -= dt * 18 * (1 - drop);
          outerRing.scale.setScalar(1 - 0.18 * drop);
          innerRing.scale.setScalar(Math.max(0.15, 1 - 0.7 * drop));
          leftBladePivot.position.set(
            THREE.MathUtils.lerp(-1.42, -0.78, drop),
            THREE.MathUtils.lerp(1.42, 0.98, drop),
            0.22 * drop,
          );
          rightBladePivot.position.set(
            THREE.MathUtils.lerp(1.42, 0.78, drop),
            THREE.MathUtils.lerp(1.42, 0.98, drop),
            0.22 * drop,
          );
          leftBladePivot.rotation.set(
            THREE.MathUtils.lerp(-0.4, 1.38, drop),
            0,
            THREE.MathUtils.lerp(0.45, 0.92, drop),
          );
          rightBladePivot.rotation.set(
            THREE.MathUtils.lerp(-0.4, 1.24, drop),
            0,
            THREE.MathUtils.lerp(-0.45, -0.88, drop),
          );
          eyeCore.scale.setScalar(Math.max(0.02, 1.75 * (1 - drop * 1.18)));

          if (t >= 0.8 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            this.spawnBurst(wx, 0.36, wz, 0x0284c7, 14);
            this.spawnBurst(wx, 0.32, wz, 0xf59e0b, 10);
            this.spawnBurst(wx, 0.26, wz, 0x0f172a, 8);
          }
        } else {
          // Fase 3: Dissolução final da sentinela rúnica
          const t = (p - 0.74) / 0.26;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.88 - 0.22 * t;
          coreGroup.rotation.set(1.22, 0.35, 0.28);
          outerRing.scale.setScalar(0.82);
          innerRing.scale.setScalar(0.3);
          leftBladePivot.position.set(-0.78, 0.98, 0.22);
          rightBladePivot.position.set(0.78, 0.98, 0.22);
          leftBladePivot.rotation.set(1.38, 0, 0.92);
          rightBladePivot.rotation.set(1.24, 0, -0.88);
          eyeCore.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (entry.kind === 'ColossoCarmesim' && rig.colossusParts) {
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          furnaceCore,
        } = rig.colossusParts;
        const yaw = rig.group.rotation.y;
        let fade = 1;
        if (p < 0.34) {
          // Fase 1: Instabilidade da fornalha de magma e recuo cambaleante
          const t = p / 0.34;
          const ease = Math.sin((t * Math.PI) / 2);
          const shake = Math.sin(t * Math.PI * 7) * 0.09;
          rig.bodyGroup.position.y = -0.05 * ease;
          upperBodyGroup.position.set(0, 0.74 - 0.06 * ease, -0.1 * ease);
          upperBodyGroup.rotation.set(-0.28 * ease, shake, shake * 0.9);
          headGroup.rotation.set(-0.3 * ease, -shake * 1.3, 0);
          leftArmPivot.rotation.set(-0.55 * ease, 0, -0.42 * ease);
          rightArmPivot.rotation.set(-0.62 * ease, 0, 0.44 * ease);
          leftLegPivot.rotation.x = 0.2 * ease;
          rightLegPivot.rotation.x = -0.18 * ease;
          furnaceCore.scale.setScalar(1 + 0.62 * ease + Math.sin(t * 32) * 0.2);

          if (t >= 0.8 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 1.45, wz, 0xfb923c, 14);
            this.spawnBurst(wx, 1.35, wz, 0xea580c, 10);
          }
        } else if (p < 0.76) {
          // Fase 2: Colosso de basalto tomba pesadamente para frente
          const t = (p - 0.34) / 0.42;
          const fall = Math.pow(t, 1.85);
          const bounce =
            t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.09 : 0;
          rig.bodyGroup.position.y =
            THREE.MathUtils.lerp(-0.05, -0.62, fall) + bounce;
          upperBodyGroup.position.set(
            0,
            THREE.MathUtils.lerp(0.68, 0.44, fall),
            THREE.MathUtils.lerp(-0.1, 0.38, fall),
          );
          upperBodyGroup.rotation.set(
            THREE.MathUtils.lerp(-0.28, 1.38, fall) - bounce * 0.6,
            0.14 * fall,
            0.22 * fall,
          );
          headGroup.rotation.set(
            THREE.MathUtils.lerp(-0.3, 0.35, fall),
            0.16 * fall,
            0.1 * fall,
          );
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.55, 0.96, fall),
            0,
            THREE.MathUtils.lerp(-0.42, -0.52, fall),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.62, 1.15, fall),
            0,
            THREE.MathUtils.lerp(0.44, 0.48, fall),
          );
          leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.2, 0.96, fall);
          rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.78, fall);
          furnaceCore.scale.setScalar(Math.max(0.02, 1.62 * (1 - fall * 1.2)));

          if (t >= 0.8 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            const hitX = wx + Math.sin(yaw) * 1.35;
            const hitZ = wz + Math.cos(yaw) * 1.35;
            const shock = createBielSkillVfx('rockShockwave', 2.35);
            shock.position.set(hitX, 0, hitZ);
            this.combatGroup.add(shock);
            this.meleeVfx.push({
              group: shock,
              life: 0.38,
              maxLife: 0.38,
              startScale: 0.4,
              endScale: 1.3,
            });
            this.spawnBurst(hitX, 0.38, hitZ, 0xea580c, 16);
            this.spawnBurst(hitX, 0.3, hitZ, 0x292524, 12);
            this.spawnBurst(hitX, 0.28, hitZ, 0x991b1b, 10);
          }
        } else {
          // Fase 3: Dissolução do colosso carmesim
          const t = (p - 0.76) / 0.24;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.62 - 0.22 * t;
          upperBodyGroup.position.set(0, 0.44, 0.38);
          upperBodyGroup.rotation.set(1.38, 0.14, 0.22);
          leftArmPivot.rotation.set(0.96, 0, -0.52);
          rightArmPivot.rotation.set(1.15, 0, 0.48);
          leftLegPivot.rotation.x = 0.96;
          rightLegPivot.rotation.x = 0.78;
          furnaceCore.scale.setScalar(0.02);
        }
        this.setRigDeathOpacity(rig, fade);
      } else if (entry.kind === 'MonarcaAbissal' && rig.monarchParts) {
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          leftWingPivot,
          rightWingPivot,
          headGroup,
          voidStar,
          chestCore,
        } = rig.monarchParts;
        let fade = 1;

        if (p < 0.34) {
          // Fase 1: Sobrecarga imperial do Monarca Abissal e colapso das asas
          const t = p / 0.34;
          const ease = Math.sin((t * Math.PI) / 2);
          const shake = Math.sin(t * Math.PI * 8) * 0.095;
          rig.bodyGroup.position.y = THREE.MathUtils.lerp(0.14, 0.42, ease);
          upperBodyGroup.position.set(0, 1.24, -0.14 * ease);
          upperBodyGroup.rotation.set(-0.34 * ease, shake, shake * 0.9);
          headGroup.rotation.set(-0.38 * ease, -shake * 1.3, 0);
          leftArmPivot.rotation.set(-0.82 * ease, 0, -0.68 * ease);
          rightArmPivot.rotation.set(-0.78 * ease, 0, 0.65 * ease);
          leftLegPivot.rotation.x = 0.26 * ease;
          rightLegPivot.rotation.x = -0.22 * ease;
          leftWingPivot.rotation.set(
            -0.18 * ease,
            0.26 - 0.62 * ease,
            -0.22 * ease,
          );
          rightWingPivot.rotation.set(
            -0.18 * ease,
            -0.26 + 0.62 * ease,
            0.22 * ease,
          );
          voidStar.scale.setScalar(
            1 + 0.72 * ease + Math.sin(t * 36) * 0.24,
          );
          voidStar.rotation.y += dt * 9;
          voidStar.rotation.x += dt * 6;
          chestCore.scale.setScalar(
            1 + 0.6 * ease + Math.sin(t * 40) * 0.22,
          );
          if (rig.haloRing) {
            rig.haloRing.rotation.z += dt * 14;
          }

          if (t >= 0.8 && !entry.burstSpawned) {
            entry.burstSpawned = true;
            this.spawnBurst(wx, 2.35, wz, 0xf43f5e, 20);
            this.spawnBurst(wx, 2.2, wz, 0xc084fc, 16);
            this.spawnBurst(wx, 2.1, wz, 0xf59e0b, 10);
          }
        } else if (p < 0.78) {
          // Fase 2: Queda real da cidadela e impacto imperial na arena
          const t = (p - 0.34) / 0.44;
          const fall = Math.pow(t, 1.9);
          const bounce =
            t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.11 : 0;
          rig.bodyGroup.position.y =
            THREE.MathUtils.lerp(0.42, -0.84, fall) + bounce;
          upperBodyGroup.position.set(
            0,
            THREE.MathUtils.lerp(1.24, 0.74, fall),
            THREE.MathUtils.lerp(-0.14, 0.56, fall),
          );
          upperBodyGroup.rotation.set(
            THREE.MathUtils.lerp(-0.34, 1.48, fall) - bounce * 0.65,
            0.14 * fall,
            0.16 * fall,
          );
          headGroup.rotation.set(
            THREE.MathUtils.lerp(-0.38, 0.36, fall),
            0.16 * fall,
            0.12 * fall,
          );
          leftArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.82, 0.96, fall),
            0,
            THREE.MathUtils.lerp(-0.68, -0.42, fall),
          );
          rightArmPivot.rotation.set(
            THREE.MathUtils.lerp(-0.78, 1.18, fall),
            0,
            THREE.MathUtils.lerp(0.65, 0.38, fall),
          );
          leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.26, 1.08, fall);
          rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.22, 0.86, fall);
          leftWingPivot.rotation.set(
            THREE.MathUtils.lerp(-0.18, 0.58, fall),
            THREE.MathUtils.lerp(-0.36, 0.62, fall),
            THREE.MathUtils.lerp(-0.22, 0.48, fall),
          );
          rightWingPivot.rotation.set(
            THREE.MathUtils.lerp(-0.18, 0.58, fall),
            THREE.MathUtils.lerp(0.36, -0.62, fall),
            THREE.MathUtils.lerp(0.22, -0.48, fall),
          );
          voidStar.scale.setScalar(Math.max(0.02, 1.72 * (1 - fall * 1.25)));
          chestCore.scale.setScalar(Math.max(0.02, 1.6 * (1 - fall * 1.25)));
          if (rig.haloRing) {
            rig.haloRing.rotation.z += dt * 4 * (1 - fall);
            rig.haloRing.scale.setScalar(Math.max(0.12, 1 - fall * 0.88));
          }

          if (t >= 0.8 && !entry.impactSpawned) {
            entry.impactSpawned = true;
            const hitX = wx + Math.sin(yaw) * 1.75;
            const hitZ = wz + Math.cos(yaw) * 1.75;
            const shock = createBielSkillVfx('rockShockwave', 3.2);
            shock.position.set(hitX, 0, hitZ);
            this.combatGroup.add(shock);
            this.meleeVfx.push({
              group: shock,
              life: 0.46,
              maxLife: 0.46,
              startScale: 0.48,
              endScale: 1.48,
            });
            this.spawnBurst(hitX, 0.45, hitZ, 0xe11d48, 22);
            this.spawnBurst(hitX, 0.38, hitZ, 0x9333ea, 16);
            this.spawnBurst(hitX, 0.32, hitZ, 0xf59e0b, 12);
          }
        } else {
          // Fase 3: Dissolução final do Monarca Abissal
          const t = (p - 0.78) / 0.22;
          fade = 1 - t;
          rig.bodyGroup.position.y = -0.84 - 0.24 * t;
          upperBodyGroup.position.set(0, 0.74, 0.56);
          upperBodyGroup.rotation.set(1.48, 0.14, 0.16);
          leftArmPivot.rotation.set(0.96, 0, -0.42);
          rightArmPivot.rotation.set(1.18, 0, 0.38);
          leftLegPivot.rotation.x = 1.08;
          rightLegPivot.rotation.x = 0.86;
          leftWingPivot.rotation.set(0.58, 0.62, 0.48);
          rightWingPivot.rotation.set(0.58, -0.62, -0.48);
          voidStar.scale.setScalar(0.02);
          chestCore.scale.setScalar(0.02);
          if (rig.haloRing) {
            rig.haloRing.scale.setScalar(0.12);
          }
        }
        this.setRigDeathOpacity(rig, fade);
      }

      if (p >= 1) {
        this.disposeDyingRig(rig);
        this.dyingEnemies.splice(i, 1);
      }
    }
  }

  private syncEntities(dt: number): void {
    const isRemote = this.mode === 'crossplay' && this.remoteState !== null;
    const emitTrailTick = this.vfxEngine.shouldEmitTrail(dt);
    const emitAuraTick = this.vfxEngine.shouldEmitAura(dt);
    if (isRemote && typeof this.remoteState?.worldTimeOfDay === 'number') {
      this.dayNightTime = this.remoteState.worldTimeOfDay;
    }
    this.applyDayNightVisuals();
    if (!isRemote) {
      this.world.setDayNightState(this.currentDayNightState.isNight);
    }

    const remoteMe = isRemote
      ? this.remoteState!.players.find((p) => p.id === this.remoteLocalPlayerId)
      : undefined;

    const px = remoteMe ? remoteMe.x : this.world.biel.x;
    const pz = remoteMe ? remoteMe.z : this.world.biel.z;
    const pYaw = remoteMe ? remoteMe.yaw : this.world.biel.yaw;
    const pCast = remoteMe
      ? remoteMe.castAnimTimer
      : this.world.biel.castAnimTimer;
    const pHurt = remoteMe ? remoteMe.hurtFlash : this.world.biel.hurtFlash;
    const localChar: CharacterId = remoteMe
      ? remoteMe.character
      : this.localCharacter;

    const inputMoving =
      this.playing &&
      (Math.abs(this.virtualMove.x) > 0.05 ||
        Math.abs(this.virtualMove.z) > 0.05 ||
        Boolean(
          this.keys['KeyW'] ||
            this.keys['KeyS'] ||
            this.keys['KeyA'] ||
            this.keys['KeyD'] ||
            this.keys['ArrowUp'] ||
            this.keys['ArrowDown'] ||
            this.keys['ArrowLeft'] ||
            this.keys['ArrowRight'],
        ));

    if (this.activeSewer) {
      updateSewerScene(this.activeSewer, dt, this.elapsed);
    }

    if (this.activeInterior) {
      updateInteriorScene(
        this.activeInterior,
        dt,
        this.elapsed,
        this.interiorPlayer.x,
        this.interiorPlayer.z,
      );
      this.playerRig.group.position.set(
        this.interiorPlayer.x,
        0,
        this.interiorPlayer.z,
      );
      this.animatePlayerRig(
        this.playerRig,
        this.localPlayerMotion,
        localChar,
        this.interiorPlayer.x,
        this.interiorPlayer.z,
        this.interiorPlayer.yaw,
        0,
        0,
        dt,
        inputMoving,
      );
      this.playerRig.group.visible = true;
      this.altarArrow.visible = false;
    } else {
      if (isRemote && remoteMe) {
        const distJump = Math.hypot(
          px - this.playerRig.group.position.x,
          pz - this.playerRig.group.position.z,
        );
        if (dt <= 0 || distJump > 4.5) {
          this.playerRig.group.position.set(px, 0, pz);
        } else {
          const smooth = 1 - Math.exp(-16 * dt);
          this.playerRig.group.position.x = THREE.MathUtils.lerp(
            this.playerRig.group.position.x,
            px,
            smooth,
          );
          this.playerRig.group.position.z = THREE.MathUtils.lerp(
            this.playerRig.group.position.z,
            pz,
            smooth,
          );
        }
      } else {
        this.playerRig.group.position.set(px, 0, pz);
      }

      const localColossus = isRemote
        ? remoteMe?.francisColossus
        : this.world.biel.francisColossus;
      const localColossusActive =
        localChar === 'francis' && Boolean(localColossus?.active);
      const localMountainTimer = isRemote
        ? (remoteMe?.francisMountainSkinTimer ?? 0)
        : (this.world.biel.francisMountainSkinTimer ?? 0);

      const localDashTimer = !isRemote ? (this.world.biel.dashTimer ?? 0) : 0;
      const localEffectiveYaw =
        localColossusActive && localColossus && !this.activeInterior
          ? Math.atan2(
              localColossus.x - this.playerRig.group.position.x,
              localColossus.z - this.playerRig.group.position.z,
            )
          : pYaw;
      const localMartinsGuard = isRemote
        ? (remoteMe?.martinsGuardTimer ?? 0) > 0
        : (this.world.biel.martinsGuardTimer ?? 0) > 0;
      const localMartinsUlt = isRemote
        ? (remoteMe?.martinsUltTimer ?? 0) > 0
        : (this.world.biel.martinsUltTimer ?? 0) > 0;
      const localMartinsUltEmpowered = isRemote
        ? Boolean(remoteMe?.martinsUltEmpowered)
        : Boolean(this.world.biel.martinsUltEmpowered);
      const localMartinsCadence = isRemote
        ? (remoteMe?.martinsCadenceStacks ?? 0)
        : (this.world.biel.martinsCadenceStacks ?? 0);
      const localMartinsReachBuff = isRemote
        ? (remoteMe?.martinsStepReachBuffTimer ?? 0) > 0
        : (this.world.biel.martinsStepReachBuffTimer ?? 0) > 0;

      const localTaigaTiger =
        localChar === 'taiga' &&
        (isRemote ? Boolean(remoteMe?.taigaTigerForm) : Boolean(this.world.biel.taigaTigerForm));
      const localTaigaGuard =
        localChar === 'taiga' &&
        !localTaigaTiger &&
        (isRemote
          ? (remoteMe?.taigaGuardTimer ?? 0) > 0 && (remoteMe?.taigaGuardShield ?? 0) > 0
          : (this.world.biel.taigaGuardTimer ?? 0) > 0 &&
            (this.world.biel.taigaGuardShield ?? 0) > 0);
      const localTaigaPredatorExec =
        localChar === 'taiga' &&
        localTaigaTiger &&
        (isRemote
          ? Boolean(remoteMe?.taigaPredatorExecActive)
          : Boolean(this.world.biel.taigaPredatorExecActive));
      const localTaigaPredatorHaste =
        localChar === 'taiga' &&
        (isRemote
          ? (remoteMe?.taigaPredatorHasteTimer ?? 0) > 0
          : (this.world.biel.taigaPredatorHasteTimer ?? 0) > 0);

      if (this.mode === 'devtest' && this.devBielAnim && localChar === 'biel') {
        this.playerRig.group.rotation.y = dampAngle(
          this.playerRig.group.rotation.y,
          pYaw,
          24,
          dt,
        );
        this.updateDevBielShowcase(dt);
      } else if (
        this.mode === 'devtest' &&
        this.devFrancisAnim &&
        localChar === 'francis'
      ) {
        this.playerRig.group.rotation.y = dampAngle(
          this.playerRig.group.rotation.y,
          pYaw,
          24,
          dt,
        );
        this.updateDevFrancisShowcase(dt);
      } else {
        this.animatePlayerRig(
          this.playerRig,
          this.localPlayerMotion,
          localChar,
          this.playerRig.group.position.x,
          this.playerRig.group.position.z,
          localEffectiveYaw,
          pCast,
          pHurt,
          dt,
          inputMoving,
          localDashTimer,
          isRemote ? this.remoteLocalPlayerId : 'local',
          localColossusActive,
          localMountainTimer > 0,
          localMartinsGuard,
          localTaigaTiger,
          localTaigaGuard,
          localTaigaPredatorExec,
        );
      }

      this.playerRig.group.visible =
        this.localDeathCamTimer <= 0 &&
        !(
          this.mode === 'devtest' &&
          this.devFrancisAnim?.startsWith('col_')
        );
      if (localChar === 'martins') {
        if (this.playerRig.martinsRodaGroup) {
          this.playerRig.martinsRodaGroup.visible = localMartinsUlt && !this.activeInterior;
          if (localMartinsUlt) {
            this.playerRig.martinsRodaGroup.rotation.y =
              this.elapsed * (localMartinsUltEmpowered ? 2.4 : 1.7);
            this.playerRig.martinsRodaGroup.scale.setScalar(
              localMartinsUltEmpowered ? 1.34 : 1.0,
            );
          }
        }
        if (this.playerRig.martinsGuardMesh) {
          this.playerRig.martinsGuardMesh.visible = localMartinsGuard && !this.activeInterior;
        }
        if (localMartinsCadence > 0 || localMartinsReachBuff) {
          this.playerRig.auraRing.visible = true;
          const auraMat = this.playerRig.auraRing.material as THREE.MeshBasicMaterial;
          auraMat.color.setHex(
            localMartinsCadence >= 5
              ? 0xfef08a
              : localMartinsReachBuff
                ? 0x10b981
                : 0xf59e0b,
          );
          auraMat.opacity =
            localMartinsCadence >= 5
              ? 0.64 + Math.sin(this.elapsed * 8.0) * 0.16
              : 0.24 + localMartinsCadence * 0.08;
        } else {
          this.playerRig.auraRing.visible = false;
        }
      } else if (localChar === 'francis' && localMountainTimer > 0 && !localColossusActive) {
        this.playerRig.auraRing.visible = true;
        (this.playerRig.auraRing.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
        (this.playerRig.auraRing.material as THREE.MeshBasicMaterial).opacity =
          0.52 + Math.sin(this.elapsed * 6.5) * 0.14;
      } else if (localChar === 'taiga' && (localTaigaGuard || localTaigaPredatorHaste)) {
        this.playerRig.auraRing.visible = true;
        (this.playerRig.auraRing.material as THREE.MeshBasicMaterial).color.setHex(
          localTaigaPredatorHaste ? 0xf97316 : 0xfde047,
        );
        (this.playerRig.auraRing.material as THREE.MeshBasicMaterial).opacity =
          0.48 + Math.sin(this.elapsed * 7.2) * 0.16;
      } else {
        this.playerRig.auraRing.visible = false;
      }
      this.localDashGhostAccum = 0;

      // Colosso remoto de Francis (local)
      if (
        localColossusActive &&
        localColossus &&
        Boolean(localColossus.inSewer) === Boolean(this.activeSewer) &&
        this.localDeathCamTimer <= 0
      ) {
        if (!this.localColossusRig) {
          this.localColossusRig = createFrancisColossusMesh(this.shadowTex);
          this.localColossusRig.group.userData.ppCategory = 'actor';
          this.localColossusRig.group.position.set(localColossus.x, 0, localColossus.z);
          this.localColossusRig.group.rotation.y = localColossus.yaw;
          this.combatGroup.add(this.localColossusRig.group);
          this.localColossusMotion = createPlayerMotionState(
            localColossus.x,
            localColossus.z,
            localColossus.yaw,
          );
        }
        const localOwnerKey = isRemote ? this.remoteLocalPlayerId : 'local';
        this.syncColossusRigVisual(
          this.localColossusRig,
          this.localColossusMotion,
          localColossus,
          dt,
          isRemote,
          localOwnerKey,
        );
        this.updateColossusLinkBeam(
          localOwnerKey,
          this.playerRig,
          this.localColossusRig,
          dt,
        );
      } else {
        if (this.localColossusRig) {
          this.combatGroup.remove(this.localColossusRig.group);
          this.localColossusRig = null;
        }
        const localOwnerKey = isRemote ? this.remoteLocalPlayerId : 'local';
        const oldBeam = this.colossusLinkBeams.get(localOwnerKey);
        if (oldBeam) {
          this.combatGroup.remove(oldBeam);
          this.colossusLinkBeams.delete(localOwnerKey);
        }
      }

      // Seta dourada aponta para o ponto de retorno ativo (Altar da Clareira ou Santuário da Cidade)
      const activeReturnPoint: ReturnPoint =
        remoteMe?.returnPoint === 'cidade' ||
        (!isRemote && this.world.biel.returnPoint === 'cidade')
          ? 'cidade'
          : 'clareira';
      const guideTarget =
        activeReturnPoint === 'cidade' ? CITY_ALTAR_POS : ALTAR_POS;
      const guideRadius =
        activeReturnPoint === 'cidade' ? CITY_ALTAR_RADIUS : ALTAR_RADIUS;

      if (!this.activeSewer && this.playing && this.localDeathCamTimer <= 0) {
        const curX = this.localColossusRig
          ? this.localColossusRig.group.position.x
          : this.playerRig.group.position.x;
        const curZ = this.localColossusRig
          ? this.localColossusRig.group.position.z
          : this.playerRig.group.position.z;
        const dxAltar = guideTarget.x - curX;
        const dzAltar = guideTarget.z - curZ;
        const distAltar = Math.hypot(dxAltar, dzAltar);
        this.altarArrow.visible = true;
        if (distAltar > 0.2) {
          const angle = Math.atan2(dxAltar, dzAltar);
          const orbitR = distAltar <= guideRadius ? 1.25 : 1.75;
          this.altarArrow.position.set(
            curX + Math.sin(angle) * orbitR,
            0.32 + Math.sin(this.elapsed * 4.2) * 0.06,
            curZ + Math.cos(angle) * orbitR,
          );
          this.altarArrow.rotation.y = angle;
        } else {
          this.altarArrow.position.set(curX, 0.45, curZ);
        }
      } else {
        this.altarArrow.visible = false;
      }
    }

    if (this.activeInterior && this.localColossusRig) {
      this.combatGroup.remove(this.localColossusRig.group);
      this.localColossusRig = null;
    }

    // Outros jogadores em Crossplay
    const activeRemoteIds = new Set<string>();
    const activeRemoteColossusIds = new Set<string>();
    if (isRemote && this.remoteState) {
      let colorIdx = 0;
      for (const rp of this.remoteState.players as RemotePlayerState[]) {
        if (rp.id === this.remoteLocalPlayerId) continue;
        activeRemoteIds.add(rp.id);
        let entry = this.remotePlayerRigs.get(rp.id);
        if (!entry || entry.character !== rp.character) {
          if (entry) this.combatGroup.remove(entry.rig.group);
          const rig = createCharacterMesh(
            rp.character,
            this.shadowTex,
            REMOTE_ROBE_COLORS[colorIdx % REMOTE_ROBE_COLORS.length],
          );
          const tag = createPlayerTagSprite(rp.name, rp.platform);
          rig.group.add(tag);
          rig.group.position.set(rp.x, 0, rp.z);
          rig.group.userData.ppCategory = 'actor';
          this.combatGroup.add(rig.group);
          entry = {
            rig,
            character: rp.character,
            targetX: rp.x,
            targetZ: rp.z,
            targetYaw: rp.yaw,
            motion: createPlayerMotionState(rp.x, rp.z, rp.yaw),
          };
          this.remotePlayerRigs.set(rp.id, entry);
        }
        colorIdx += 1;
        entry.rig.group.visible = Boolean(rp.inSewer) === Boolean(this.activeSewer);
        entry.targetX = rp.x;
        entry.targetZ = rp.z;
        entry.targetYaw = rp.yaw;

        const rDistJump = Math.hypot(
          entry.targetX - entry.rig.group.position.x,
          entry.targetZ - entry.rig.group.position.z,
        );
        if (dt <= 0 || rDistJump > 4.5) {
          entry.rig.group.position.set(entry.targetX, 0, entry.targetZ);
        } else {
          const smooth = 1 - Math.exp(-14 * dt);
          entry.rig.group.position.x = THREE.MathUtils.lerp(
            entry.rig.group.position.x,
            entry.targetX,
            smooth,
          );
          entry.rig.group.position.z = THREE.MathUtils.lerp(
            entry.rig.group.position.z,
            entry.targetZ,
            smooth,
          );
        }

        const rColossus = rp.francisColossus;
        const rColossusActive =
          rp.character === 'francis' && Boolean(rColossus?.active);
        const rEffectiveYaw =
          rColossusActive && rColossus && !this.activeInterior
            ? Math.atan2(
                rColossus.x - entry.rig.group.position.x,
                rColossus.z - entry.rig.group.position.z,
              )
            : entry.targetYaw;
        const rMartinsGuard = (rp.martinsGuardTimer ?? 0) > 0;
        const rMartinsUlt = (rp.martinsUltTimer ?? 0) > 0;
        const rMartinsUltEmpowered = Boolean(rp.martinsUltEmpowered);
        const rMartinsCadence = rp.martinsCadenceStacks ?? 0;
        const rMartinsReachBuff = (rp.martinsStepReachBuffTimer ?? 0) > 0;
        const rTaigaTiger = rp.character === 'taiga' && Boolean(rp.taigaTigerForm);
        const rTaigaGuard =
          rp.character === 'taiga' &&
          !rTaigaTiger &&
          (rp.taigaGuardTimer ?? 0) > 0 &&
          (rp.taigaGuardShield ?? 0) > 0;
        const rTaigaPredatorExec =
          rp.character === 'taiga' && rTaigaTiger && Boolean(rp.taigaPredatorExecActive);
        this.animatePlayerRig(
          entry.rig,
          entry.motion,
          rp.character,
          entry.rig.group.position.x,
          entry.rig.group.position.z,
          rEffectiveYaw,
          rp.castAnimTimer,
          rp.hurtFlash ?? 0,
          dt,
          false,
          0,
          rp.id,
          rColossusActive,
          (rp.francisMountainSkinTimer ?? 0) > 0,
          rMartinsGuard,
          rTaigaTiger,
          rTaigaGuard,
          rTaigaPredatorExec,
        );
        if (rp.character === 'martins') {
          if (entry.rig.martinsRodaGroup) {
            entry.rig.martinsRodaGroup.visible = rMartinsUlt && !this.activeInterior;
            if (rMartinsUlt) {
              entry.rig.martinsRodaGroup.rotation.y =
                this.elapsed * (rMartinsUltEmpowered ? 2.4 : 1.7);
              entry.rig.martinsRodaGroup.scale.setScalar(
                rMartinsUltEmpowered ? 1.34 : 1.0,
              );
            }
          }
          if (entry.rig.martinsGuardMesh) {
            entry.rig.martinsGuardMesh.visible = rMartinsGuard && !this.activeInterior;
          }
          if (rMartinsCadence > 0 || rMartinsReachBuff) {
            entry.rig.auraRing.visible = true;
            const auraMat = entry.rig.auraRing.material as THREE.MeshBasicMaterial;
            auraMat.color.setHex(
              rMartinsCadence >= 5
                ? 0xfef08a
                : rMartinsReachBuff
                  ? 0x10b981
                  : 0xf59e0b,
            );
            auraMat.opacity =
              rMartinsCadence >= 5
                ? 0.64 + Math.sin(this.elapsed * 8.0) * 0.16
                : 0.24 + rMartinsCadence * 0.08;
          } else {
            entry.rig.auraRing.visible = false;
          }
        } else if (
          rp.character === 'francis' &&
          (rp.francisMountainSkinTimer ?? 0) > 0 &&
          !rColossusActive
        ) {
          entry.rig.auraRing.visible = true;
          (entry.rig.auraRing.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
          (entry.rig.auraRing.material as THREE.MeshBasicMaterial).opacity =
            0.52 + Math.sin(this.elapsed * 6.5) * 0.14;
        } else if (
          rp.character === 'taiga' &&
          (rTaigaGuard || (rp.taigaPredatorHasteTimer ?? 0) > 0)
        ) {
          entry.rig.auraRing.visible = true;
          (entry.rig.auraRing.material as THREE.MeshBasicMaterial).color.setHex(
            (rp.taigaPredatorHasteTimer ?? 0) > 0 ? 0xf97316 : 0xfde047,
          );
          (entry.rig.auraRing.material as THREE.MeshBasicMaterial).opacity =
            0.48 + Math.sin(this.elapsed * 7.2) * 0.16;
        } else {
          entry.rig.auraRing.visible = false;
        }

        if (
          rColossusActive &&
          rColossus &&
          Boolean(rColossus.inSewer) === Boolean(this.activeSewer) &&
          !this.activeInterior
        ) {
          activeRemoteColossusIds.add(rp.id);
          let colEntry = this.remoteColossusRigs.get(rp.id);
          if (!colEntry) {
            const cRig = createFrancisColossusMesh(this.shadowTex);
            cRig.group.userData.ppCategory = 'actor';
            cRig.group.position.set(rColossus.x, 0, rColossus.z);
            cRig.group.rotation.y = rColossus.yaw;
            this.combatGroup.add(cRig.group);
            colEntry = {
              rig: cRig,
              motion: createPlayerMotionState(rColossus.x, rColossus.z, rColossus.yaw),
            };
            this.remoteColossusRigs.set(rp.id, colEntry);
          }
          this.syncColossusRigVisual(colEntry.rig, colEntry.motion, rColossus, dt, true, rp.id);
          this.updateColossusLinkBeam(rp.id, entry.rig, colEntry.rig, dt);
        }
      }
    }
    for (const [id, entry] of this.remotePlayerRigs.entries()) {
      if (!activeRemoteIds.has(id)) {
        this.combatGroup.remove(entry.rig.group);
        this.remotePlayerRigs.delete(id);
      }
    }
    for (const [id, entry] of this.remoteColossusRigs.entries()) {
      if (!activeRemoteColossusIds.has(id)) {
        this.combatGroup.remove(entry.rig.group);
        this.remoteColossusRigs.delete(id);
        const oldBeam = this.colossusLinkBeams.get(id);
        if (oldBeam) {
          this.combatGroup.remove(oldBeam);
          this.colossusLinkBeams.delete(id);
        }
      }
    }

    // Altar, Santuário da Cidade e Barreiras animação
    this.altarVisual.obelisk.rotation.y = this.elapsed * 0.9;
    this.altarVisual.obelisk.position.y = 2.55 + Math.sin(this.elapsed * 2.4) * 0.14;
    this.altarVisual.ringA.rotation.y = this.elapsed * 0.78;
    this.altarVisual.ringA.rotation.x = 0.62 + Math.sin(this.elapsed * 1.2) * 0.22;
    this.altarVisual.ringB.rotation.z = -this.elapsed * 1.05;
    this.altarVisual.runeDisc.rotation.z = -this.elapsed * 0.25;

    this.citySanctuaryVisual.crystal.rotation.y = -this.elapsed * 1.1;
    this.citySanctuaryVisual.crystal.position.y =
      2.68 + Math.sin(this.elapsed * 2.6 + 0.5) * 0.14;
    this.citySanctuaryVisual.ringA.rotation.y = this.elapsed * 0.85;
    this.citySanctuaryVisual.ringA.rotation.x = 0.65 + Math.sin(this.elapsed * 1.3) * 0.2;
    this.citySanctuaryVisual.ringB.rotation.z = -this.elapsed * 1.15;
    this.citySanctuaryVisual.runeDisc.rotation.z = this.elapsed * 0.28;

    this.fountainWaterUniform.value = this.elapsed;
    if (this.fountainOrb) {
      this.fountainOrb.rotation.y = this.elapsed * 1.1;
      this.fountainOrb.position.y =
        3.16 + Math.sin(this.elapsed * 2.5) * 0.06;
    }
    if (this.fountainPlume) {
      const pPulse = 0.94 + Math.sin(this.elapsed * 9.5) * 0.08;
      this.fountainPlume.scale.set(pPulse, 1 + Math.cos(this.elapsed * 7.2) * 0.06, pPulse);
    }
    for (let s = 0; s < this.fountainStreams.length; s++) {
      const st = this.fountainStreams[s];
      const wobble = 0.9 + Math.sin(this.elapsed * 7.8 + st.phase) * 0.14;
      st.mesh.scale.set(wobble, 1, wobble);
    }
    for (let r = 0; r < this.cityFountainRings.length; r++) {
      const ripple = this.cityFountainRings[r];
      const phase = (this.elapsed * 0.62 + r / Math.max(1, this.cityFountainRings.length)) % 1;
      ripple.scale.setScalar(0.95 + phase * 1.38);
      (ripple.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.58;
    }
    if (this.fountainDropletsMesh) {
      for (let i = 0; i < this.fountainDroplets.length; i++) {
        const d = this.fountainDroplets[i];
        const t = (this.elapsed * d.speed + d.phase) % 1;
        const cosA = Math.cos(d.angle);
        const sinA = Math.sin(d.angle);
        if (d.kind === 'top') {
          const r = 0.14 + t * (d.radius - 0.14);
          const y = 2.94 + Math.sin(t * Math.PI) * 0.44 - t * 0.9;
          _fountainDummy.position.set(cosA * r, y, sinA * r);
          _fountainDummy.scale.setScalar(0.65 + (1 - Math.abs(t - 0.5)) * 0.45);
        } else {
          const r = d.radius + (t - 0.5) * 0.38;
          const y = 0.58 + Math.sin(t * Math.PI) * 0.52;
          _fountainDummy.position.set(cosA * r, y, sinA * r);
          _fountainDummy.scale.setScalar(0.55 + Math.sin(t * Math.PI) * 0.6);
        }
        _fountainDummy.rotation.set(t * 4, d.angle, t * 2);
        _fountainDummy.updateMatrix();
        this.fountainDropletsMesh.setMatrixAt(i, _fountainDummy.matrix);
      }
      this.fountainDropletsMesh.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < this.cityAnimTargets.floatingCrystals.length; i++) {
      const fc = this.cityAnimTargets.floatingCrystals[i];
      fc.mesh.rotation.y = this.elapsed * fc.speed * 0.6;
      fc.mesh.position.y =
        fc.baseY + Math.sin(this.elapsed * fc.speed + fc.phase) * fc.amp;
    }
    for (let i = 0; i < this.cityAnimTargets.spinningRings.length; i++) {
      const sr = this.cityAnimTargets.spinningRings[i];
      sr.mesh.rotation[sr.axis] = this.elapsed * sr.speed;
    }
    for (let i = 0; i < this.cityAnimTargets.flickerGlows.length; i++) {
      const fg = this.cityAnimTargets.flickerGlows[i];
      const pulse = 1 + Math.sin(this.elapsed * 6.5 + fg.phase) * 0.07;
      fg.mesh.scale.setScalar(fg.baseScale * pulse);
    }
    const zone2Unlocked = isRemote
      ? this.remoteState!.zone2Unlocked
      : this.world.zone2Unlocked;
    const zone3Unlocked = isRemote
      ? this.remoteState!.zone3Unlocked
      : this.world.zone3Unlocked;
    const zone4Unlocked = isRemote
      ? Boolean(this.remoteState!.zone4Unlocked)
      : this.world.zone4Unlocked;

    const enemiesForPva: EnemyState[] = isRemote
      ? this.remoteState!.enemies
      : this.world.enemies;
    const orbsForPva: ArcaneOrb[] = isRemote
      ? this.remoteState!.orbs
      : this.world.orbs;
    const dropsForPva: GroundDrop[] = isRemote
      ? this.remoteState!.drops
      : this.world.drops;

    if (!this.activeInterior && !this.activeSewer) {
      this.updatePvaPerceptionStep(
        dt,
        this.playerRig.group.position.x,
        this.playerRig.group.position.z,
        this.playerRig.group.rotation.y,
        localChar,
        enemiesForPva,
        orbsForPva,
        dropsForPva,
        zone2Unlocked,
        zone3Unlocked,
        zone4Unlocked,
      );
    }

    updateCityNpcs(
      this.cityNpcs,
      dt,
      this.elapsed,
      this.activeInterior || this.activeSewer
        ? undefined
        : this.playing
          ? this.playerRig.group.position.x
          : undefined,
      this.activeInterior || this.activeSewer
        ? undefined
        : this.playing
          ? this.playerRig.group.position.z
          : undefined,
      !this.activeInterior && !this.activeSewer,
      this.currentDayNightState.isNight,
      (npcId) => this.getCityNpcDoorPortal(npcId),
    );

    this.barrierVisual.group.visible = !zone2Unlocked;
    if (!zone2Unlocked) {
      this.barrierVisual.runeRing.rotation.z = this.elapsed * 1.4;
      (this.barrierVisual.shield.material as THREE.MeshBasicMaterial).opacity =
        0.28 + Math.sin(this.elapsed * 3.2) * 0.09;
    }

    this.barrier2Visual.group.visible = !zone3Unlocked;
    if (!zone3Unlocked) {
      this.barrier2Visual.runeRing.rotation.z = -this.elapsed * 1.55;
      (this.barrier2Visual.shield.material as THREE.MeshBasicMaterial).opacity =
        0.28 + Math.sin(this.elapsed * 3.4 + 1.1) * 0.09;
    }

    this.barrier3Visual.group.visible = !zone4Unlocked;
    if (!zone4Unlocked) {
      this.barrier3Visual.runeRing.rotation.z = this.elapsed * 1.65;
      (this.barrier3Visual.shield.material as THREE.MeshBasicMaterial).opacity =
        0.28 + Math.sin(this.elapsed * 3.6 + 2.1) * 0.09;
    }

    // Animação dos NPCs e marcadores de missão
    const questsState: QuestStateMap = isRemote && remoteMe
      ? sanitizeQuestMap(remoteMe.quests)
      : this.world.quests;
    const bossFlags =
      isRemote && this.remoteState
        ? {
            zone1BossDefeated: this.remoteState.zone1BossDefeated,
            zone2BossDefeated: this.remoteState.zone2BossDefeated,
            zone3BossDefeated: Boolean(this.remoteState.zone3BossDefeated),
          }
        : {
            zone1BossDefeated: this.world.zone1BossDefeated,
            zone2BossDefeated: this.world.zone2BossDefeated,
            zone3BossDefeated: this.world.zone3BossDefeated,
          };
    for (let i = 0; i < NPC_ORDER.length; i++) {
      const id = NPC_ORDER[i];
      const npcRig = this.npcRigs.get(id);
      if (!npcRig) continue;
      const bossDefeated = isZoneBossDefeated(
        NPC_DEFINITIONS[id].zone,
        bossFlags,
      );
      const resolved = resolveNpcQuestView(id, questsState[id], bossDefeated);
      const status = resolved.status;
      resetNpcTalkPose(npcRig);
      npcRig.group.rotation.y = dampAngle(
        npcRig.group.rotation.y,
        NPC_DEFINITIONS[id].yaw,
        10,
        dt,
      );
      const pvaLook = this.pvaEngine.getAgentRelativeLookOffsets(id);
      const targetNpcHeadYaw = pvaLook
        ? THREE.MathUtils.clamp(pvaLook.relYaw, -0.78, 0.78)
        : 0;
      const curNpcHeadYaw = this.npcHeadLookYaw.get(id) ?? 0;
      const nextNpcHeadYaw =
        curNpcHeadYaw + (targetNpcHeadYaw - curNpcHeadYaw) * (1 - Math.exp(-6.5 * dt));
      this.npcHeadLookYaw.set(id, nextNpcHeadYaw);
      npcRig.headGroup.rotation.y = nextNpcHeadYaw;
      if (pvaLook) {
        npcRig.headGroup.rotation.x = THREE.MathUtils.clamp(-pvaLook.relPitch, -0.3, 0.3);
      }
      npcRig.bodyGroup.position.y = Math.sin(this.elapsed * 2.2 + i * 1.3) * 0.03;
      npcRig.propGroup.rotation.y = Math.sin(this.elapsed * 1.6 + i) * 0.14;
      npcRig.auraRing.rotation.z = this.elapsed * 0.65;

      if (status === 'completed') {
        npcRig.markerGroup.visible = false;
      } else {
        npcRig.markerGroup.visible = true;
        if (status === 'available') {
          if (resolved.stage === 'extra') {
            npcRig.markerMat.color.setHex(0xfde047);
            npcRig.markerMat.emissive.setHex(0xf59e0b);
            npcRig.markerGroup.position.y =
              2.62 + Math.sin(this.elapsed * 5.0 + i) * 0.13;
            npcRig.markerGroup.rotation.y = this.elapsed * 2.8;
            npcRig.markerGroup.scale.setScalar(1.15);
          } else {
            npcRig.markerMat.color.setHex(0xfbbf24);
            npcRig.markerMat.emissive.setHex(0xf59e0b);
            npcRig.markerGroup.position.y =
              2.58 + Math.sin(this.elapsed * 4.2 + i) * 0.1;
            npcRig.markerGroup.rotation.y = this.elapsed * 2.1;
            npcRig.markerGroup.scale.setScalar(1.0);
          }
        } else if (status === 'active') {
          npcRig.markerMat.color.setHex(0x38bdf8);
          npcRig.markerMat.emissive.setHex(0x0284c7);
          npcRig.markerGroup.position.y =
            2.52 + Math.sin(this.elapsed * 2.5 + i) * 0.05;
          npcRig.markerGroup.rotation.y = this.elapsed * 1.1;
          npcRig.markerGroup.scale.setScalar(0.75);
        } else {
          npcRig.markerMat.color.setHex(0x34d399);
          npcRig.markerMat.emissive.setHex(0x10b981);
          npcRig.markerGroup.position.y =
            2.65 + Math.abs(Math.sin(this.elapsed * 5.2 + i)) * 0.16;
          npcRig.markerGroup.rotation.y = this.elapsed * 3.4;
          npcRig.markerGroup.scale.setScalar(1.18);
        }
      }
    }

    for (let i = 0; i < this.parte3AnimatedRunes.length; i++) {
      const shard = this.parte3AnimatedRunes[i];
      shard.position.y = 2.85 + Math.sin(this.elapsed * 2.4 + i * 0.9) * 0.12;
      shard.rotation.y = this.elapsed * 1.4 + i;
    }

    const orbsList: ArcaneOrb[] = (
      isRemote ? this.remoteState!.orbs : this.world.orbs
    ).filter((orb) => Boolean(orb.inSewer) === Boolean(this.activeSewer));
    const activeOrbIds = new Set<number>();
    for (const orb of orbsList) {
      activeOrbIds.add(orb.id);
      let mesh = this.orbMeshes.get(orb.id);
      if (!mesh) {
        mesh = createOrbMesh(orb.kind ?? 'arcane', orb.visualVariant);
        mesh.userData.ppCategory = 'actor';
        this.combatGroup.add(mesh);
        this.orbMeshes.set(orb.id, mesh);
      }
      mesh.position.set(orb.x, orb.y, orb.z);
      if (orb.kind === 'ice_spike') {
        mesh.rotation.y = Math.atan2(orb.vx, orb.vz);
        mesh.rotation.z += dt * 14;
      } else if (orb.kind === 'water_blade') {
        mesh.rotation.y = Math.atan2(orb.vx, orb.vz);
        mesh.rotation.z = Math.sin(this.elapsed * 16 + orb.id) * 0.08;
      } else if (orb.kind === 'melee_wave') {
        mesh.rotation.y = Math.atan2(orb.vx, orb.vz);
        mesh.rotation.z = 0;
      } else if (orb.kind === 'fireball') {
        mesh.rotation.y += dt * 11;
        mesh.rotation.x += dt * 9;
      } else {
        mesh.rotation.y += dt * 9;
        mesh.rotation.z += dt * 7;
      }
      if (emitTrailTick) {
        const trailColor =
          orb.visualVariant === 'biel_ink'
            ? 0x7dd3fc
            : orb.kind === 'fireball'
              ? 0xf97316
              : orb.kind === 'herbario_seed'
                ? 0x10b981
                : orb.kind === 'ice_spike'
                  ? 0x38bdf8
                  : orb.kind === 'water_blade'
                    ? 0x2dd4bf
                    : orb.kind === 'melee_wave'
                      ? 0xfbbf24
                      : orb.kind === 'dream'
                        ? 0xe879f9
                        : 0x38bdf8;
        this.vfxEngine.emitTrail(
          orb.x,
          orb.y,
          orb.z,
          orb.vx,
          orb.vz,
          trailColor,
          orb.kind === 'fireball' || orb.kind === 'herbario_seed' ? 1.05 : 0.74,
          orb.kind === 'fireball',
        );
      }
    }
    for (const [id, mesh] of this.orbMeshes.entries()) {
      if (!activeOrbIds.has(id)) {
        this.combatGroup.remove(mesh);
        this.orbMeshes.delete(id);
      }
    }

    // Portais Dimensionais de Biel (Dois Pontos no Espaço)
    const portalsList: BielPortalPair[] = (
      isRemote ? (this.remoteState!.bielPortals ?? []) : this.world.bielPortals
    ).filter((portal) => Boolean(portal.inSewer) === Boolean(this.activeSewer));
    const activePortalKeys = new Set<string>();
    portalsList.forEach((portal, pIdx) => {
      const endpoints: Array<{
        key: string;
        x: number;
        z: number;
        variant: 'A' | 'B' | 'pending';
      }> = [
        {
          key: `${portal.ownerId}_${pIdx}_A`,
          x: portal.ax,
          z: portal.az,
          variant: portal.awaitingB ? 'pending' : 'A',
        },
      ];
      if (!portal.awaitingB && portal.bx !== undefined && portal.bz !== undefined) {
        endpoints.push({
          key: `${portal.ownerId}_${pIdx}_B`,
          x: portal.bx,
          z: portal.bz,
          variant: 'B',
        });
      }
      for (const ep of endpoints) {
        activePortalKeys.add(ep.key);
        let entry = this.bielPortalMeshes.get(ep.key);
        if (entry && entry.variant !== ep.variant) {
          this.combatGroup.remove(entry.group);
          this.bielPortalMeshes.delete(ep.key);
          entry = undefined;
        }
        if (!entry) {
          const group = createBielPortalMesh(ep.variant);
          this.combatGroup.add(group);
          entry = { group, variant: ep.variant };
          this.bielPortalMeshes.set(ep.key, entry);
        }
        entry.group.position.set(ep.x, 0, ep.z);
        const arch = entry.group.getObjectByName('portalArch');
        const vortex = entry.group.getObjectByName('portalVortex');
        const beacon = entry.group.getObjectByName('portalBeacon');
        if (arch) {
          arch.rotation.y = this.elapsed * 1.4;
        }
        if (vortex) {
          vortex.rotation.y = this.elapsed * 1.4;
          vortex.rotation.z = -this.elapsed * 2.8;
        }
        if (beacon) {
          beacon.rotation.y = this.elapsed * 2.6;
          beacon.position.y = 2.15 + Math.sin(this.elapsed * 4.2) * 0.12;
        }
      }
    });
    for (const [key, entry] of this.bielPortalMeshes.entries()) {
      if (!activePortalKeys.has(key)) {
        this.combatGroup.remove(entry.group);
        this.bielPortalMeshes.delete(key);
      }
    }

    // Zonas de Axioma da Realidade de Biel (R — contagem de 2,5s)
    const axiomZonesList: BielAxiomZone[] = (
      isRemote ? (this.remoteState!.bielAxiomZones ?? []) : this.world.bielAxiomZones
    ).filter((z) => Boolean(z.inSewer) === Boolean(this.activeSewer));
    const activeAxiomIds = new Set<number>();
    for (const zone of axiomZonesList) {
      activeAxiomIds.add(zone.id);
      let mesh = this.bielAxiomMeshes.get(zone.id);
      if (!mesh) {
        mesh = createBielAxiomZoneMesh(zone.radius);
        this.combatGroup.add(mesh);
        this.bielAxiomMeshes.set(zone.id, mesh);
      }
      mesh.position.set(zone.x, 0, zone.z);
      const progress = THREE.MathUtils.clamp(
        1 - zone.timer / Math.max(0.1, zone.duration),
        0.04,
        1,
      );
      const chargeDisc = mesh.getObjectByName('axiomCharge');
      if (chargeDisc) {
        chargeDisc.scale.setScalar(progress);
      }
      const rGreen = mesh.getObjectByName('axiomRuneGreen');
      if (rGreen) rGreen.rotation.z = this.elapsed * 1.45;
      const rGold = mesh.getObjectByName('axiomRuneGold');
      if (rGold) rGold.rotation.z = -this.elapsed * 1.85;
      const rViolet = mesh.getObjectByName('axiomRuneViolet');
      if (rViolet) rViolet.rotation.z = this.elapsed * 2.25;
      const distort = mesh.getObjectByName('axiomDistort');
      if (distort) {
        distort.rotation.z = -this.elapsed * 1.1;
        distort.scale.setScalar(1 + Math.sin(this.elapsed * 9) * 0.045);
      }
      if (zone.timer <= 0.28) {
        const comp = Math.max(0.28, zone.timer / 0.28);
        mesh.scale.setScalar(comp);
      } else {
        mesh.scale.setScalar(1);
      }
    }
    for (const [id, mesh] of this.bielAxiomMeshes.entries()) {
      if (!activeAxiomIds.has(id)) {
        this.combatGroup.remove(mesh);
        this.bielAxiomMeshes.delete(id);
      }
    }

    // Rastros de fogo da habilidade E (Investida Flamejante) de Taiga
    const taigaFireList = (
      isRemote ? (this.remoteState!.taigaFireZones ?? []) : this.world.taigaFireZones
    ).filter((z) => Boolean(z.inSewer) === Boolean(this.activeSewer));
    const activeFireIds = new Set<number>();
    for (const fz of taigaFireList) {
      activeFireIds.add(fz.id);
      let mesh = this.taigaFireMeshes.get(fz.id);
      if (!mesh) {
        mesh = createTaigaFireTrailMesh(fz.radius);
        this.combatGroup.add(mesh);
        this.taigaFireMeshes.set(fz.id, mesh);
      }
      mesh.position.set(fz.x, 0, fz.z);
      const fade = Math.min(1, fz.remaining / 0.6);
      const flicker = (0.94 + Math.sin(this.elapsed * 14 + fz.id) * 0.06) * fade;
      mesh.scale.setScalar(Math.max(0.1, flicker));
      mesh.rotation.y = this.elapsed * 1.4;
    }
    for (const [id, mesh] of this.taigaFireMeshes.entries()) {
      if (!activeFireIds.has(id)) {
        this.combatGroup.remove(mesh);
        this.taigaFireMeshes.delete(id);
      }
    }

    // Efeitos de ataque corpo a corpo e explosões em área
    for (let i = this.meleeVfx.length - 1; i >= 0; i--) {
      const fx = this.meleeVfx[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.combatGroup.remove(fx.group);
        this.meleeVfx.splice(i, 1);
      } else {
        const progress = 1 - fx.life / fx.maxLife;
        const s0 = fx.startScale ?? 0.85;
        const s1 = fx.endScale ?? 1.4;
        fx.group.scale.setScalar(s0 + (s1 - s0) * progress);
        fx.group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (mat && 'opacity' in mat) {
              mat.opacity = 1 - progress;
            }
          }
        });
      }
    }

    // Círculos rúnicos de Chuva de Pedras
    for (let i = this.stoneCircles.length - 1; i >= 0; i--) {
      const sc = this.stoneCircles[i];
      sc.life -= dt;
      if (sc.life <= 0) {
        this.combatGroup.remove(sc.group);
        this.stoneCircles.splice(i, 1);
      } else {
        sc.group.rotation.y += dt * 1.8;
        const fade = Math.min(1, sc.life / 0.35);
        sc.group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (mat && 'opacity' in mat) {
              mat.opacity = Math.min(0.85, fade * 0.72);
            }
          }
        });
      }
    }

    // Rochas caindo da Chuva de Pedras
    for (let i = this.fallingBoulders.length - 1; i >= 0; i--) {
      const fb = this.fallingBoulders[i];
      fb.life -= dt;
      if (fb.life <= 0) {
        this.combatGroup.remove(fb.group);
        this.fallingBoulders.splice(i, 1);
        const shock = createBielSkillVfx('rockShockwave', Math.max(2.0, fb.radius * 0.55));
        shock.position.set(fb.targetX, 0, fb.targetZ);
        this.combatGroup.add(shock);
        this.meleeVfx.push({
          group: shock,
          life: 0.28,
          maxLife: 0.28,
          startScale: 0.45,
          endScale: 1.2,
        });
        this.vfxEngine.emitShockwave(
          fb.targetX,
          fb.targetZ,
          0xd97706,
          Math.max(2.2, fb.radius * 0.6),
          0.32,
        );
        this.spawnBurst(fb.targetX, 0.35, fb.targetZ, 0xd97706, 7);
        this.spawnBurst(fb.targetX, 0.25, fb.targetZ, 0x78716c, 5);
      } else {
        const progress = 1 - fb.life / fb.maxLife;
        fb.group.position.set(
          fb.targetX,
          THREE.MathUtils.lerp(fb.startY, 0.35, progress * progress),
          fb.targetZ,
        );
        fb.group.rotation.x += dt * 7;
        fb.group.rotation.z += dt * 5;
      }
    }

    const enemiesList: EnemyState[] = (
      isRemote ? this.remoteState!.enemies : this.world.enemies
    ).filter((enemy) => Boolean(enemy.inSewer) === Boolean(this.activeSewer));
    const activeEnemyIds = new Set<number>();
    for (const enemy of enemiesList) {
      activeEnemyIds.add(enemy.id);
      let rig = this.enemyMeshes.get(enemy.id);
      if (rig && this.enemyMeshKinds.get(enemy.id) !== enemy.kind) {
        this.combatGroup.remove(rig.group);
        this.enemyMeshes.delete(enemy.id);
        this.enemyMeshKinds.delete(enemy.id);
        this.slimeStates.delete(enemy.id);
        this.golemStates.delete(enemy.id);
        this.titanStates.delete(enemy.id);
        this.specterStates.delete(enemy.id);
        this.guardianStates.delete(enemy.id);
        this.overlordStates.delete(enemy.id);
        this.spiderStates.delete(enemy.id);
        this.sentinelStates.delete(enemy.id);
        this.colossusStates.delete(enemy.id);
        this.monarchStates.delete(enemy.id);
        rig = undefined;
      }
      if (!rig) {
        rig = createEnemyMesh(enemy.kind, this.shadowTex);
        rig.group.userData.ppCategory = 'actor';
        this.combatGroup.add(rig.group);
        this.enemyMeshes.set(enemy.id, rig);
        this.enemyMeshKinds.set(enemy.id, enemy.kind);
      }
      const suspendLift =
        (enemy.suspendTimer ?? 0) > 0
          ? 1.15 + Math.sin(this.elapsed * 7 + enemy.id) * 0.14
          : 0;
      if (isRemote) {
        const smooth = 1 - Math.exp(-15 * dt);
        rig.group.position.x = THREE.MathUtils.lerp(
          rig.group.position.x,
          enemy.x,
          smooth,
        );
        rig.group.position.y = THREE.MathUtils.lerp(
          rig.group.position.y,
          suspendLift,
          smooth,
        );
        rig.group.position.z = THREE.MathUtils.lerp(
          rig.group.position.z,
          enemy.z,
          smooth,
        );
      } else {
        rig.group.position.set(enemy.x, suspendLift, enemy.z);
      }
      rig.bodyGroup.rotation.y = enemy.yaw;
      const foldT = this.enemyPortalFoldTimers.get(enemy.id) ?? 0;
      if (foldT > 0 && dt > 0) {
        const nextFoldT = Math.max(0, foldT - dt);
        if (nextFoldT <= 0) {
          this.enemyPortalFoldTimers.delete(enemy.id);
          rig.bodyGroup.scale.set(1, 1, 1);
        } else {
          this.enemyPortalFoldTimers.set(enemy.id, nextFoldT);
          const fp = 1 - nextFoldT / 0.26;
          const foldX = Math.max(0.08, Math.abs(Math.cos(fp * Math.PI)));
          const foldY = 1 + 0.16 * Math.sin(fp * Math.PI);
          rig.bodyGroup.scale.set(foldX, foldY, 1);
        }
      } else {
        rig.bodyGroup.scale.set(1, 1, 1);
      }
      if (emitAuraTick) {
        if (enemy.phase === 2) {
          this.vfxEngine.emitRisingSpiral(
            rig.group.position.x,
            0.35,
            rig.group.position.z,
            0xf43f5e,
            3,
            enemy.radius * 0.9,
          );
        } else if ((enemy.ascensionTier ?? 0) > 0) {
          this.vfxEngine.emitRisingSpiral(
            rig.group.position.x,
            0.35,
            rig.group.position.z,
            0xfbbf24,
            3,
            enemy.radius * 0.85,
          );
        } else if (enemy.isNocturnal) {
          this.vfxEngine.emitTrail(
            rig.group.position.x,
            0.85,
            rig.group.position.z,
            0,
            0,
            0x7c3aed,
            0.78,
            false,
          );
        }
      }
      if (enemy.kind === 'SlimeMusgo' && rig.slimeParts) {
        let st = this.slimeStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            hopPhase: ((enemy.id * 0.37) % 1 + 1) % 1,
            prevMoveLanded: false,
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            splashSpawned: false,
            softBody: createSlimeSoftBodyState(),
          };
          this.slimeStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          dt > 0
            ? Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt
            : 0;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.5, instSpeed / 2.1);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          10,
          dt,
        );

        const SLIME_ATTACK_DUR = 0.62;
        // Dispara animação de ataque quando attackTimer sobe (novo golpe de contato)
        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = SLIME_ATTACK_DUR;
          st.splashSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let hopY = 0;
        let lungeZ = 0;
        let pitchX = 0;
        let rollZ = 0;
        let prepCompression = 0;
        let isAirborne = false;
        let externalImpact = 0;
        let attackPhase: SlimeAttackPhase = 'none';
        let attackProgress = 0;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / SLIME_ATTACK_DUR;
          const atkPose = evaluateSlimeAttackCycle(p);
          hopY = atkPose.hopY;
          lungeZ = atkPose.lungeZ;
          pitchX = atkPose.pitchX;
          rollZ = atkPose.rollZ;
          prepCompression = atkPose.prepCompression;
          isAirborne = atkPose.isAirborne;
          attackPhase = atkPose.phase;
          attackProgress = atkPose.phaseProgress;

          if (atkPose.shouldTriggerImpact && !st.splashSpawned) {
            st.splashSpawned = true;
            externalImpact = 1.05;
            const splash = createMeleeEffectMesh('slimeSplash');
            splash.position.set(
              rig.group.position.x,
              0,
              rig.group.position.z,
            );
            splash.rotation.y = enemy.yaw;
            this.combatGroup.add(splash);
            this.meleeVfx.push({ group: splash, life: 0.32, maxLife: 0.32 });

            this.spawnBurst(
              rig.group.position.x + Math.sin(enemy.yaw) * 0.65,
              0.35,
              rig.group.position.z + Math.cos(enemy.yaw) * 0.65,
              0x34d399,
              7,
            );
          }
        } else {
          // Movimentação diferenciada: Idle ondulante / Caminhada viscosa / Saltos com antecipação e pouso
          const cycleRate =
            st.speedFactor > 0.1
              ? 0.58 + Math.min(1.3, st.speedFactor) * 0.56
              : 0;
          st.hopPhase += dt * cycleRate;
          const movePose = evaluateSlimeMoveCycle(st.hopPhase, st.speedFactor);
          hopY = movePose.hopY;
          lungeZ = movePose.strideZOffset;
          pitchX = movePose.pitchX;
          rollZ = movePose.rollZ;
          prepCompression = movePose.prepCompression;
          isAirborne = movePose.isAirborne;

          if (movePose.shouldTriggerLandingImpact && !st.prevMoveLanded) {
            externalImpact = Math.min(0.65, 0.25 + st.speedFactor * 0.32);
          }
          st.prevMoveLanded = movePose.shouldTriggerLandingImpact;
        }

        const frame = stepSlimeSoftBodyPhysics(
          st.softBody,
          {
            dt,
            elapsed: this.elapsed,
            worldX: enemy.x + Math.sin(enemy.yaw) * lungeZ,
            worldZ: enemy.z + Math.cos(enemy.yaw) * lungeZ,
            yaw: enemy.yaw,
            verticalY: hopY,
            isAirborne,
            externalImpact,
            deathMelt: 0,
            prepCompression,
            attackPhase,
            attackProgress,
            seed: enemy.id,
          },
          this.slimeSoftBodyConfig,
        );
        applySlimeSoftBodyPose(rig.slimeParts, frame);

        rig.bodyGroup.position.y = hopY;
        const { domeGroup, puddleRing } = rig.slimeParts;
        domeGroup.scale.set(1, 1, 1);
        domeGroup.position.z = lungeZ;
        domeGroup.rotation.set(pitchX, 0, rollZ);

        if (puddleRing) {
          const puddleScale =
            frame.squashXZ * (1 - Math.min(0.35, hopY * 0.65));
          puddleRing.scale.set(puddleScale, 1, puddleScale);
          puddleRing.position.z = lungeZ * 0.6;
        }
      } else if (enemy.kind === 'GolemBroto' && rig.golemParts) {
        let st = this.golemStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            walkPhase: (enemy.id * 1.9) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            slamSpawned: false,
          };
          this.golemStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 1.8);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          9,
          dt,
        );

        // Dispara esmagamento duplo quando attackTimer sobe (novo golpe de contato)
        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.56;
          st.slamSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0;
        let leftLegRotX = 0;
        let rightLegRotX = 0;
        let upperY = 0.62;
        let upperZ = 0;
        let upperPitch = 0;
        let upperYaw = 0;
        let upperRoll = 0;
        let leftArmRotX = 0;
        let rightArmRotX = 0;
        let leftArmRotZ = 0;
        let rightArmRotZ = 0;
        let headYaw = 0;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.56;

          if (p < 0.3) {
            // Fase 1: Erguer os dois punhos acima da cabeça e flexionar o tronco
            const t = p / 0.3;
            const ease = Math.sin((t * Math.PI) / 2);
            leftArmRotX = -2.2 * ease;
            rightArmRotX = -2.2 * ease;
            leftArmRotZ = -0.25 * ease;
            rightArmRotZ = 0.25 * ease;
            upperPitch = -0.28 * ease;
            upperY = 0.62 - 0.06 * ease;
            leftLegRotX = -0.15 * ease;
            rightLegRotX = 0.15 * ease;
          } else if (p < 0.58) {
            // Fase 2: Descida brutal para esmagar o solo à frente
            const t = (p - 0.3) / 0.28;
            const smash = t * t;
            const armX = THREE.MathUtils.lerp(-2.2, 0.95, smash);
            const armZ = THREE.MathUtils.lerp(0.25, -0.06, smash);
            leftArmRotX = armX;
            rightArmRotX = armX;
            leftArmRotZ = -armZ;
            rightArmRotZ = armZ;
            upperPitch = THREE.MathUtils.lerp(-0.28, 0.44, smash);
            upperY = THREE.MathUtils.lerp(0.56, 0.54, smash);
            upperZ = 0.22 * smash;
            bodyY = Math.sin(t * Math.PI) * 0.18;
            leftLegRotX = 0.25 * smash;
            rightLegRotX = -0.22 * smash;
          } else {
            // Fase 3: Impacto sísmico + recuperação
            if (!st.slamSpawned) {
              st.slamSpawned = true;
              const slamVfx = createMeleeEffectMesh('golemSlam');
              slamVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              slamVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(slamVfx);
              this.meleeVfx.push({ group: slamVfx, life: 0.36, maxLife: 0.36 });

              this.spawnBurst(
                rig.group.position.x + Math.sin(enemy.yaw) * 0.92,
                0.24,
                rig.group.position.z + Math.cos(enemy.yaw) * 0.92,
                0xfbbf24,
                9,
              );
            }
            const t = (p - 0.58) / 0.42;
            const recover = 1 - Math.pow(t, 0.7);
            leftArmRotX = 0.95 * recover;
            rightArmRotX = 0.95 * recover;
            leftArmRotZ = 0.06 * recover;
            rightArmRotZ = -0.06 * recover;
            upperPitch = 0.44 * recover;
            upperY = 0.62 - 0.08 * recover;
            upperZ = 0.22 * recover;
            leftLegRotX = 0.25 * recover;
            rightLegRotX = -0.22 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          // Marcha pesada com pisadas alternadas e balanço de ombros
          st.walkPhase += dt * (2.4 + st.speedFactor * 4.4);
          const stride = Math.sin(st.walkPhase) * st.speedFactor;
          const sway = Math.cos(st.walkPhase) * st.speedFactor;

          leftLegRotX = stride * 0.42;
          rightLegRotX = -stride * 0.42;
          leftArmRotX = -stride * 0.38;
          rightArmRotX = stride * 0.38;
          bodyY = Math.abs(Math.sin(st.walkPhase)) * 0.08 * st.speedFactor;
          upperYaw = stride * 0.14;
          upperPitch = 0.1 * st.speedFactor;
          upperRoll = sway * 0.07;
          headYaw = -stride * 0.08;
        } else {
          // Guarda ociosa com respiração mineral e varredura lenta da cabeça
          const breath = Math.sin(this.elapsed * 2.1 + enemy.id);
          upperY = 0.62 + breath * 0.025;
          leftArmRotX = breath * 0.05;
          rightArmRotX = breath * 0.05;
          headYaw = Math.sin(this.elapsed * 1.1 + enemy.id) * 0.14;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          chestCrystal,
        } = rig.golemParts;

        leftLegPivot.rotation.x = leftLegRotX;
        rightLegPivot.rotation.x = rightLegRotX;

        upperBodyGroup.position.set(0, upperY, upperZ);
        upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);

        leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
        rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);

        headGroup.rotation.y = headYaw;
        chestCrystal.rotation.y = this.elapsed * 2.2 + enemy.id;
      } else if (enemy.kind === 'TitaClareira' && rig.titanParts) {
        let st = this.titanStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            walkPhase: (enemy.id * 1.3) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            slamSpawned: false,
          };
          this.titanStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 2.05);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          8,
          dt,
        );

        // Dispara impacto telúrico quando attackTimer sobe (novo golpe do chefe)
        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.66;
          st.slamSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0;
        let leftLegRotX = 0;
        let rightLegRotX = 0;
        let upperY = 1.12;
        let upperZ = 0;
        let upperPitch = 0;
        let upperYaw = 0;
        let upperRoll = 0;
        let leftArmRotX = 0;
        let rightArmRotX = 0;
        let leftArmRotZ = -0.05;
        let rightArmRotZ = 0.05;
        let headYaw = 0;
        let headPitch = 0;
        let coreScale = 1 + Math.sin(this.elapsed * 2.6 + enemy.id) * 0.07;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.66;

          if (p < 0.34) {
            // Fase 1: Erguer punhos colossais acima da galhada e carregar núcleo solar
            const t = p / 0.34;
            const ease = Math.sin((t * Math.PI) / 2);
            leftArmRotX = -2.35 * ease;
            rightArmRotX = -2.35 * ease;
            leftArmRotZ = -0.05 - 0.3 * ease;
            rightArmRotZ = 0.05 + 0.3 * ease;
            upperPitch = -0.32 * ease;
            upperY = 1.12 - 0.1 * ease;
            headPitch = -0.28 * ease;
            leftLegRotX = -0.18 * ease;
            rightLegRotX = 0.18 * ease;
            coreScale = 1 + 0.38 * ease;
          } else if (p < 0.6) {
            // Fase 2: Descida sísmica com salto curto e impacto duplo
            const t = (p - 0.34) / 0.26;
            const smash = t * t;
            const armX = THREE.MathUtils.lerp(-2.35, 1.05, smash);
            const armZ = THREE.MathUtils.lerp(0.35, -0.08, smash);
            leftArmRotX = armX;
            rightArmRotX = armX;
            leftArmRotZ = -armZ;
            rightArmRotZ = armZ;
            upperPitch = THREE.MathUtils.lerp(-0.32, 0.48, smash);
            upperY = THREE.MathUtils.lerp(1.02, 0.98, smash);
            upperZ = 0.32 * smash;
            headPitch = THREE.MathUtils.lerp(-0.28, 0.26, smash);
            bodyY = Math.sin(t * Math.PI) * 0.24;
            leftLegRotX = 0.28 * smash;
            rightLegRotX = -0.24 * smash;
            coreScale = 1.38 - 0.16 * smash;
          } else {
            // Fase 3: Terremoto solar + recuperação colossal
            if (!st.slamSpawned) {
              st.slamSpawned = true;
              const slamVfx = createMeleeEffectMesh('titanSlam');
              slamVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              slamVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(slamVfx);
              this.meleeVfx.push({ group: slamVfx, life: 0.44, maxLife: 0.44 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 1.45;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 1.45;
              this.spawnBurst(hitX, 0.32, hitZ, 0xf59e0b, 12);
              this.spawnBurst(hitX, 0.22, hitZ, 0x84cc16, 8);
            }
            const t = (p - 0.6) / 0.4;
            const recover = 1 - Math.pow(t, 0.72);
            leftArmRotX = 1.05 * recover;
            rightArmRotX = 1.05 * recover;
            leftArmRotZ = -0.05 + 0.13 * recover;
            rightArmRotZ = 0.05 - 0.13 * recover;
            upperPitch = 0.48 * recover;
            upperY = 1.12 - 0.14 * recover;
            upperZ = 0.32 * recover;
            headPitch = 0.26 * recover;
            leftLegRotX = 0.28 * recover;
            rightLegRotX = -0.24 * recover;
            coreScale = 1 + 0.22 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          // Marcha colossal com passadas profundas e balanço de ombros
          st.walkPhase += dt * (2.0 + st.speedFactor * 3.6);
          const stride = Math.sin(st.walkPhase) * st.speedFactor;
          const sway = Math.cos(st.walkPhase) * st.speedFactor;

          leftLegRotX = stride * 0.36;
          rightLegRotX = -stride * 0.36;
          leftArmRotX = -stride * 0.34;
          rightArmRotX = stride * 0.34;
          leftArmRotZ = -0.06;
          rightArmRotZ = 0.06;
          bodyY = Math.abs(Math.sin(st.walkPhase)) * 0.11 * st.speedFactor;
          upperYaw = stride * 0.15;
          upperPitch = 0.09 * st.speedFactor;
          upperRoll = sway * 0.075;
          headYaw = -stride * 0.08;
          headPitch = Math.abs(stride) * 0.05;
        } else {
          // Postura imponente de sentinela com respiração ancestral
          const breath = Math.sin(this.elapsed * 1.85 + enemy.id);
          upperY = 1.12 + breath * 0.035;
          leftArmRotX = breath * 0.05;
          rightArmRotX = breath * 0.05;
          leftArmRotZ = -0.05 - breath * 0.02;
          rightArmRotZ = 0.05 + breath * 0.02;
          headYaw = Math.sin(this.elapsed * 0.85 + enemy.id) * 0.16;
          headPitch = Math.sin(this.elapsed * 1.4 + enemy.id) * 0.04;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          coreRing,
          heartCore,
        } = rig.titanParts;

        leftLegPivot.rotation.x = leftLegRotX;
        rightLegPivot.rotation.x = rightLegRotX;

        upperBodyGroup.position.set(0, upperY, upperZ);
        upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);

        leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
        rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);

        headGroup.rotation.set(headPitch, headYaw, 0);
        coreRing.rotation.z = this.elapsed * 0.9 + enemy.id;
        heartCore.scale.setScalar(coreScale);
      } else if (enemy.kind === 'EspectroAmetista' && rig.specterParts) {
        let st = this.specterStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            glidePhase: (enemy.id * 1.4) % (Math.PI * 2),
            orbitAngle: (enemy.id * 0.9) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            slashSpawned: false,
          };
          this.specterStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 3.1);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          10,
          dt,
        );

        // Dispara bote espectral cruzado quando attackTimer sobe
        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.5;
          st.slashSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0.25 + Math.sin(this.elapsed * 2.8 + enemy.id) * 0.12;
        let cloakZ = 0;
        let cloakPitch = 0;
        let cloakYaw = 0;
        let cloakRoll = 0;
        let headYaw = 0;
        let headPitch = 0;
        let headRoll = 0;
        let leftArmRotX = 0;
        let rightArmRotX = 0;
        let leftArmRotZ = 0;
        let rightArmRotZ = 0;
        let orbitTiltX = 0;
        let shardSpread = 0.72;
        let orbitSpinBoost = 0;
        let gemScale = 1 + Math.sin(this.elapsed * 3.4 + enemy.id) * 0.1;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.5;

          if (p < 0.28) {
            // Fase 1: Recuo etéreo e abertura das garras cristalinas
            const t = p / 0.28;
            const ease = Math.sin((t * Math.PI) / 2);
            bodyY += 0.12 * ease;
            cloakZ = -0.22 * ease;
            cloakPitch = -0.25 * ease;
            headPitch = 0.18 * ease;
            leftArmRotX = -0.85 * ease;
            rightArmRotX = -0.85 * ease;
            leftArmRotZ = -0.65 * ease;
            rightArmRotZ = 0.65 * ease;
            shardSpread = 0.72 + 0.26 * ease;
            orbitSpinBoost = 4.5 * ease;
            gemScale = 1.25;
          } else if (p < 0.58) {
            // Fase 2: Bote veloz com corte cruzado frontal
            const t = (p - 0.28) / 0.3;
            const strike = Math.sin((t * Math.PI) / 2);
            bodyY += 0.18 * Math.sin(t * Math.PI);
            cloakZ = THREE.MathUtils.lerp(-0.22, 0.52, strike);
            cloakPitch = THREE.MathUtils.lerp(-0.25, 0.34, strike);
            headPitch = -0.18 * strike;
            leftArmRotX = THREE.MathUtils.lerp(-0.85, 0.72, strike);
            rightArmRotX = THREE.MathUtils.lerp(-0.85, 0.72, strike);
            leftArmRotZ = THREE.MathUtils.lerp(-0.65, 0.42, strike);
            rightArmRotZ = THREE.MathUtils.lerp(0.65, -0.42, strike);
            orbitTiltX = 0.38 * strike;
            shardSpread = THREE.MathUtils.lerp(0.98, 0.84, strike);
            orbitSpinBoost = 8.5;
            gemScale = 1.38;
          } else {
            // Fase 3: Corte de ametista + estabilização etérea
            if (!st.slashSpawned) {
              st.slashSpawned = true;
              const slashVfx = createMeleeEffectMesh('specterSlash');
              slashVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              slashVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(slashVfx);
              this.meleeVfx.push({ group: slashVfx, life: 0.34, maxLife: 0.34 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 0.85;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 0.85;
              this.spawnBurst(hitX, 1.05, hitZ, 0xc084fc, 9);
              this.spawnBurst(hitX, 0.85, hitZ, 0xe879f9, 5);
            }
            const t = (p - 0.58) / 0.42;
            const recover = 1 - Math.pow(t, 0.7);
            cloakZ = 0.52 * recover;
            cloakPitch = 0.34 * recover;
            headPitch = -0.18 * recover;
            leftArmRotX = 0.72 * recover;
            rightArmRotX = 0.72 * recover;
            leftArmRotZ = 0.42 * recover;
            rightArmRotZ = -0.42 * recover;
            orbitTiltX = 0.38 * recover;
            shardSpread = 0.72 + 0.12 * recover;
            orbitSpinBoost = 5.0 * recover;
            gemScale = 1 + 0.28 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          // Deslizamento sinuoso em voo rasante
          st.glidePhase += dt * (3.6 + st.speedFactor * 3.8);
          const sway = Math.sin(st.glidePhase) * st.speedFactor;
          const bank = Math.cos(st.glidePhase) * st.speedFactor;

          bodyY =
            0.25 +
            Math.sin(st.glidePhase * 1.4) * 0.11 +
            st.speedFactor * 0.08;
          cloakPitch = 0.26 * st.speedFactor + Math.sin(st.glidePhase * 2) * 0.04;
          cloakRoll = sway * 0.14;
          cloakYaw = bank * 0.1;
          headPitch = -cloakPitch * 0.65;
          headYaw = -cloakYaw * 0.7;
          leftArmRotX = 0.36 * st.speedFactor + sway * 0.12;
          rightArmRotX = 0.36 * st.speedFactor - sway * 0.12;
          leftArmRotZ = -0.14 - 0.08 * st.speedFactor;
          rightArmRotZ = 0.14 + 0.08 * st.speedFactor;
          orbitTiltX = 0.28 * st.speedFactor;
        } else {
          // Levitação espectral ociosa
          const floatWave = Math.sin(this.elapsed * 2.7 + enemy.id);
          bodyY = 0.24 + floatWave * 0.13;
          cloakPitch = Math.sin(this.elapsed * 1.9 + enemy.id) * 0.06;
          cloakRoll = Math.cos(this.elapsed * 1.5 + enemy.id) * 0.05;
          leftArmRotX = Math.sin(this.elapsed * 2.4 + enemy.id) * 0.14;
          rightArmRotX = Math.sin(this.elapsed * 2.4 + enemy.id + 0.7) * 0.14;
          headYaw = Math.sin(this.elapsed * 1.3 + enemy.id) * 0.2;
          headRoll = Math.cos(this.elapsed * 1.7 + enemy.id) * 0.1;
        }

        st.orbitAngle +=
          dt * (2.0 + st.speedFactor * 2.4 + orbitSpinBoost);

        rig.bodyGroup.position.y = bodyY;
        const {
          cloakGroup,
          headGroup,
          leftArmPivot,
          rightArmPivot,
          orbitGroup: specterOrbit,
          shards,
          chestGem,
        } = rig.specterParts;

        cloakGroup.position.set(0, 1.0, cloakZ);
        cloakGroup.rotation.set(cloakPitch, cloakYaw, cloakRoll);

        headGroup.rotation.set(headPitch, headYaw, headRoll);
        leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
        rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);

        specterOrbit.position.z = cloakZ * 0.5;
        specterOrbit.rotation.set(orbitTiltX, st.orbitAngle, 0);
        for (let i = 0; i < shards.length; i++) {
          const a = (i * Math.PI) / 2;
          shards[i].position.set(
            Math.cos(a) * shardSpread,
            Math.sin(a * 2 + this.elapsed * 3.5) * 0.14,
            Math.sin(a) * shardSpread,
          );
          shards[i].rotation.y = this.elapsed * 2.8 + i;
        }
        chestGem.scale.setScalar(gemScale);
        chestGem.rotation.y = this.elapsed * 2.5 + enemy.id;
      } else if (enemy.kind === 'GuardiaoObsidiana' && rig.guardianParts) {
        let st = this.guardianStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            walkPhase: (enemy.id * 1.5) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            slashSpawned: false,
          };
          this.guardianStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 2.0);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          9,
          dt,
        );

        // Dispara corte carmesim com lâmina de obsidiana quando attackTimer sobe
        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.54;
          st.slashSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0;
        let leftLegRotX = 0;
        let rightLegRotX = 0;
        let upperY = 0.78;
        let upperZ = 0;
        let upperPitch = 0;
        let upperYaw = 0;
        let upperRoll = 0;
        let leftArmRotX = -0.22;
        let leftArmRotY = 0.18;
        let rightArmRotX = 0;
        let rightArmRotY = 0;
        let rightArmRotZ = -0.05;
        let headYaw = 0;
        let coreScale = 1 + Math.sin(this.elapsed * 2.8 + enemy.id) * 0.08;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.54;

          if (p < 0.3) {
            // Fase 1: Escudo à frente e lâmina erguida para o corte
            const t = p / 0.3;
            const ease = Math.sin((t * Math.PI) / 2);
            upperYaw = -0.42 * ease;
            upperPitch = -0.18 * ease;
            leftArmRotX = -0.22 - 0.4 * ease;
            leftArmRotY = 0.18 + 0.18 * ease;
            rightArmRotX = -1.95 * ease;
            rightArmRotZ = -0.05 - 0.22 * ease;
            leftLegRotX = -0.14 * ease;
            rightLegRotX = 0.14 * ease;
            coreScale = 1 + 0.25 * ease;
          } else if (p < 0.58) {
            // Fase 2: Corte diagonal poderoso à frente
            const t = (p - 0.3) / 0.28;
            const slash = Math.sin((t * Math.PI) / 2);
            bodyY = Math.sin(t * Math.PI) * 0.12;
            upperZ = 0.24 * slash;
            upperPitch = THREE.MathUtils.lerp(-0.18, 0.34, slash);
            upperYaw = THREE.MathUtils.lerp(-0.42, 0.52, slash);
            leftArmRotX = THREE.MathUtils.lerp(-0.62, 0.18, slash);
            leftArmRotY = THREE.MathUtils.lerp(0.36, 0.08, slash);
            rightArmRotX = THREE.MathUtils.lerp(-1.95, 0.98, slash);
            rightArmRotY = -0.26 * slash;
            rightArmRotZ = THREE.MathUtils.lerp(-0.27, 0.36, slash);
            leftLegRotX = 0.26 * slash;
            rightLegRotX = -0.22 * slash;
            coreScale = 1.25 + 0.12 * slash;
          } else {
            // Fase 3: Arco carmesim no ar + retorno à guarda
            if (!st.slashSpawned) {
              st.slashSpawned = true;
              const slashVfx = createMeleeEffectMesh('guardianSlash');
              slashVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              slashVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(slashVfx);
              this.meleeVfx.push({ group: slashVfx, life: 0.34, maxLife: 0.34 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 1.0;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 1.0;
              this.spawnBurst(hitX, 1.05, hitZ, 0xe11d48, 9);
              this.spawnBurst(hitX, 0.45, hitZ, 0xfb7185, 5);
            }
            const t = (p - 0.58) / 0.42;
            const recover = 1 - Math.pow(t, 0.7);
            upperZ = 0.24 * recover;
            upperPitch = 0.34 * recover;
            upperYaw = 0.52 * recover;
            leftArmRotX = THREE.MathUtils.lerp(-0.22, 0.18, recover);
            leftArmRotY = THREE.MathUtils.lerp(0.18, 0.08, recover);
            rightArmRotX = 0.98 * recover;
            rightArmRotY = -0.26 * recover;
            rightArmRotZ = -0.05 + 0.41 * recover;
            leftLegRotX = 0.26 * recover;
            rightLegRotX = -0.22 * recover;
            coreScale = 1 + 0.28 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          // Marcha blindada com escudo em guarda e espada em avanço
          st.walkPhase += dt * (2.5 + st.speedFactor * 4.2);
          const stride = Math.sin(st.walkPhase) * st.speedFactor;
          const sway = Math.cos(st.walkPhase) * st.speedFactor;

          leftLegRotX = stride * 0.4;
          rightLegRotX = -stride * 0.4;
          leftArmRotX = -0.32 - stride * 0.16;
          leftArmRotY = 0.22;
          rightArmRotX = stride * 0.34;
          rightArmRotZ = -0.08;
          bodyY = Math.abs(stride) * 0.075;
          upperYaw = stride * 0.14;
          upperPitch = 0.08 * st.speedFactor;
          upperRoll = sway * 0.06;
          headYaw = -stride * 0.08;
        } else {
          // Guarda de combate ociosa com respiração pesada
          const breath = Math.sin(this.elapsed * 2.2 + enemy.id);
          upperY = 0.78 + breath * 0.022;
          leftArmRotX = -0.22 + breath * 0.04;
          leftArmRotY = 0.18;
          rightArmRotX = breath * 0.05;
          headYaw = Math.sin(this.elapsed * 1.0 + enemy.id) * 0.15;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          core,
        } = rig.guardianParts;

        leftLegPivot.rotation.x = leftLegRotX;
        rightLegPivot.rotation.x = rightLegRotX;

        upperBodyGroup.position.set(0, upperY, upperZ);
        upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);

        leftArmPivot.rotation.set(leftArmRotX, leftArmRotY, 0);
        rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, rightArmRotZ);

        headGroup.rotation.y = headYaw;
        core.rotation.y = this.elapsed * 2.2 + enemy.id;
        core.scale.setScalar(coreScale);
      } else if (enemy.kind === 'SenhorObsidiana' && rig.overlordParts) {
        let st = this.overlordStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            walkPhase: (enemy.id * 1.1) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            slashSpawned: false,
          };
          this.overlordStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 2.35);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          8,
          dt,
        );

        // Dispara talho abissal quando attackTimer sobe (novo golpe do chefe final)
        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.68;
          st.slashSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0;
        let leftLegRotX = 0;
        let rightLegRotX = 0;
        let upperY = 1.24;
        let upperZ = 0;
        let upperPitch = 0;
        let upperYaw = 0;
        let upperRoll = 0;
        let leftArmRotX = -0.22;
        let leftArmRotZ = 0.06;
        let rightArmRotX = 0;
        let rightArmRotY = 0;
        let rightArmRotZ = -0.05;
        let headYaw = 0;
        let headPitch = 0;
        let capeRotX = 0.04 + Math.sin(this.elapsed * 2.1 + enemy.id) * 0.04;
        let orbScale = 1 + Math.sin(this.elapsed * 3.2 + enemy.id) * 0.12;
        let coreScale = 1 + Math.sin(this.elapsed * 2.5 + enemy.id) * 0.08;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.68;

          if (p < 0.34) {
            // Fase 1: Erguer Espada Abissal e canalizar o Orbe com a capa aberta
            const t = p / 0.34;
            const ease = Math.sin((t * Math.PI) / 2);
            upperYaw = -0.52 * ease;
            upperPitch = -0.26 * ease;
            upperY = 1.24 - 0.08 * ease;
            headPitch = -0.14 * ease;
            leftArmRotX = -0.22 - 0.72 * ease;
            leftArmRotZ = 0.06 + 0.28 * ease;
            rightArmRotX = -2.28 * ease;
            rightArmRotZ = -0.05 - 0.29 * ease;
            leftLegRotX = -0.16 * ease;
            rightLegRotX = 0.16 * ease;
            capeRotX = 0.38 * ease;
            orbScale = 1 + 0.55 * ease;
            coreScale = 1 + 0.4 * ease;
          } else if (p < 0.6) {
            // Fase 2: Talho Abissal com salto curto e giro devastador
            const t = (p - 0.34) / 0.26;
            const cleave = Math.sin((t * Math.PI) / 2);
            bodyY = Math.sin(t * Math.PI) * 0.24;
            upperZ = 0.36 * cleave;
            upperPitch = THREE.MathUtils.lerp(-0.26, 0.46, cleave);
            upperYaw = THREE.MathUtils.lerp(-0.52, 0.62, cleave);
            headPitch = THREE.MathUtils.lerp(-0.14, 0.2, cleave);
            leftArmRotX = THREE.MathUtils.lerp(-0.94, 0.25, cleave);
            leftArmRotZ = THREE.MathUtils.lerp(0.34, 0.14, cleave);
            rightArmRotX = THREE.MathUtils.lerp(-2.28, 1.12, cleave);
            rightArmRotY = -0.32 * cleave;
            rightArmRotZ = THREE.MathUtils.lerp(-0.34, 0.44, cleave);
            leftLegRotX = 0.28 * cleave;
            rightLegRotX = -0.24 * cleave;
            capeRotX = 0.52 * cleave;
            orbScale = 1.55 - 0.2 * cleave;
            coreScale = 1.4 - 0.12 * cleave;
          } else {
            // Fase 3: Fenda abissal carmesim-ametista + recuperação imperial
            if (!st.slashSpawned) {
              st.slashSpawned = true;
              const cleaveVfx = createMeleeEffectMesh('overlordCleave');
              cleaveVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              cleaveVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(cleaveVfx);
              this.meleeVfx.push({ group: cleaveVfx, life: 0.44, maxLife: 0.44 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 1.48;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 1.48;
              this.spawnBurst(hitX, 0.45, hitZ, 0xe11d48, 12);
              this.spawnBurst(hitX, 0.95, hitZ, 0xa855f7, 8);
            }
            const t = (p - 0.6) / 0.4;
            const recover = 1 - Math.pow(t, 0.72);
            upperZ = 0.36 * recover;
            upperPitch = 0.46 * recover;
            upperYaw = 0.62 * recover;
            upperY = 1.24 - 0.1 * recover;
            headPitch = 0.2 * recover;
            leftArmRotX = THREE.MathUtils.lerp(-0.22, 0.25, recover);
            leftArmRotZ = 0.06 + 0.08 * recover;
            rightArmRotX = 1.12 * recover;
            rightArmRotY = -0.32 * recover;
            rightArmRotZ = -0.05 + 0.49 * recover;
            leftLegRotX = 0.28 * recover;
            rightLegRotX = -0.24 * recover;
            capeRotX = 0.04 + 0.48 * recover;
            orbScale = 1 + 0.35 * recover;
            coreScale = 1 + 0.28 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          // Marcha imperial com espada em balanço, orbe elevado e capa esvoaçante
          st.walkPhase += dt * (2.2 + st.speedFactor * 3.8);
          const stride = Math.sin(st.walkPhase) * st.speedFactor;
          const sway = Math.cos(st.walkPhase) * st.speedFactor;

          leftLegRotX = stride * 0.36;
          rightLegRotX = -stride * 0.36;
          leftArmRotX = -0.35 - stride * 0.18;
          leftArmRotZ = 0.1;
          rightArmRotX = stride * 0.32;
          rightArmRotZ = -0.06;
          bodyY = Math.abs(stride) * 0.1;
          upperYaw = stride * 0.15;
          upperPitch = 0.09 * st.speedFactor;
          upperRoll = sway * 0.065;
          headYaw = -stride * 0.08;
          capeRotX = 0.18 * st.speedFactor + Math.abs(stride) * 0.12;
        } else {
          // Postura soberana ociosa com levitação do orbe abissal
          const breath = Math.sin(this.elapsed * 1.9 + enemy.id);
          upperY = 1.24 + breath * 0.032;
          leftArmRotX = -0.22 + breath * 0.06;
          rightArmRotX = breath * 0.04;
          headYaw = Math.sin(this.elapsed * 0.8 + enemy.id) * 0.16;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          capePivot,
          abyssOrb,
          core,
        } = rig.overlordParts;

        leftLegPivot.rotation.x = leftLegRotX;
        rightLegPivot.rotation.x = rightLegRotX;

        upperBodyGroup.position.set(0, upperY, upperZ);
        upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);

        leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
        rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, rightArmRotZ);

        headGroup.rotation.set(headPitch, headYaw, 0);
        capePivot.rotation.x = capeRotX;

        abyssOrb.position.y =
          -1.06 + Math.sin(this.elapsed * 3.8 + enemy.id) * 0.08;
        abyssOrb.rotation.y = this.elapsed * 2.6 + enemy.id;
        abyssOrb.rotation.x = this.elapsed * 1.4;
        abyssOrb.scale.setScalar(orbScale);
        core.scale.setScalar(coreScale);
      } else if (enemy.kind === 'AranhaAbissal' && rig.spiderParts) {
        let st = this.spiderStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            scuttlePhase: (enemy.id * 1.3) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            biteSpawned: false,
          };
          this.spiderStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 3.4);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          12,
          dt,
        );

        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.44;
          st.biteSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0;
        let thoraxZ = 0;
        let thoraxPitch = 0;
        let mandibleSpread = 0.12;
        let abdomenScale = 1 + Math.sin(this.elapsed * 4.2 + enemy.id) * 0.06;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.44;
          if (p < 0.28) {
            const t = p / 0.28;
            thoraxZ = -0.18 * t;
            thoraxPitch = -0.22 * t;
            mandibleSpread = 0.12 + 0.55 * t;
          } else if (p < 0.6) {
            const t = (p - 0.28) / 0.32;
            const lunge = Math.sin((t * Math.PI) / 2);
            bodyY = Math.sin(t * Math.PI) * 0.22;
            thoraxZ = THREE.MathUtils.lerp(-0.18, 0.48, lunge);
            thoraxPitch = THREE.MathUtils.lerp(-0.22, 0.26, lunge);
            mandibleSpread = THREE.MathUtils.lerp(0.67, -0.12, lunge);
          } else {
            if (!st.biteSpawned) {
              st.biteSpawned = true;
              const biteVfx = createMeleeEffectMesh('spiderBite');
              biteVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              biteVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(biteVfx);
              this.meleeVfx.push({ group: biteVfx, life: 0.3, maxLife: 0.3 });

              this.spawnBurst(
                rig.group.position.x + Math.sin(enemy.yaw) * 0.85,
                0.55,
                rig.group.position.z + Math.cos(enemy.yaw) * 0.85,
                0xf43f5e,
                9,
              );
            }
            const t = (p - 0.6) / 0.4;
            const recover = 1 - Math.pow(t, 0.7);
            thoraxZ = 0.48 * recover;
            thoraxPitch = 0.26 * recover;
            mandibleSpread = 0.12 - 0.24 * recover;
          }
        } else if (st.speedFactor > 0.1) {
          st.scuttlePhase += dt * (7.5 + st.speedFactor * 9.0);
          bodyY = Math.abs(Math.sin(st.scuttlePhase * 2)) * 0.06 * st.speedFactor;
          thoraxPitch = 0.1 * st.speedFactor;
          mandibleSpread =
            0.14 + Math.sin(this.elapsed * 9.0 + enemy.id) * 0.08;
        } else {
          thoraxPitch = Math.sin(this.elapsed * 2.5 + enemy.id) * 0.05;
          mandibleSpread = 0.12 + Math.sin(this.elapsed * 3.5 + enemy.id) * 0.06;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          thoraxGroup,
          abdomenMesh,
          leftMandible,
          rightMandible,
          legs,
        } = rig.spiderParts;
        thoraxGroup.position.set(0, 0.56, thoraxZ);
        thoraxGroup.rotation.x = thoraxPitch;
        abdomenMesh.scale.set(
          0.95 * abdomenScale,
          0.85 * abdomenScale,
          1.28 * abdomenScale,
        );
        leftMandible.rotation.y = -mandibleSpread;
        rightMandible.rotation.y = mandibleSpread;

        const legYawOffsets = [0.42, 0.0, -0.45];
        for (const leg of legs) {
          const tripod =
            (leg.side === -1 ? 0 : Math.PI) + (leg.index % 2) * Math.PI;
          const step =
            st.speedFactor > 0.1
              ? Math.sin(st.scuttlePhase + tripod) * 0.34 * st.speedFactor
              : Math.sin(this.elapsed * 2.6 + tripod + enemy.id) * 0.05;
          const lift =
            st.speedFactor > 0.1
              ? Math.max(0, Math.cos(st.scuttlePhase + tripod)) *
                0.28 *
                st.speedFactor
              : 0;
          leg.pivot.rotation.y = leg.side * legYawOffsets[leg.index] + step;
          leg.pivot.rotation.z = leg.side * lift;
          leg.knee.rotation.z = -leg.side * lift * 0.65;
        }
      } else if (enemy.kind === 'SentinelaRunica' && rig.sentinelParts) {
        let st = this.sentinelStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            hoverPhase: (enemy.id * 1.6) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            pulseSpawned: false,
          };
          this.sentinelStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 2.6);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          9,
          dt,
        );

        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.54;
          st.pulseSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        st.hoverPhase += dt * (2.6 + st.speedFactor * 2.2);
        let bodyY = Math.sin(st.hoverPhase) * 0.14;
        let tiltX = 0.2 * st.speedFactor;
        let bladeSpread = 0.96;
        let bladeForward = 0;
        let bladePitch = 0;
        let ringSpinBoost = 1;
        let eyeScale = 1 + Math.sin(this.elapsed * 3.8 + enemy.id) * 0.12;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.54;
          if (p < 0.34) {
            const t = p / 0.34;
            const ease = Math.sin((t * Math.PI) / 2);
            bodyY += 0.2 * ease;
            tiltX = -0.22 * ease;
            bladeSpread = 0.96 + 0.42 * ease;
            bladeForward = -0.22 * ease;
            bladePitch = -0.5 * ease;
            ringSpinBoost = 3.2;
            eyeScale = 1.45;
          } else if (p < 0.62) {
            const t = (p - 0.34) / 0.28;
            const strike = Math.sin((t * Math.PI) / 2);
            tiltX = THREE.MathUtils.lerp(-0.22, 0.32, strike);
            bladeSpread = THREE.MathUtils.lerp(1.38, 0.68, strike);
            bladeForward = THREE.MathUtils.lerp(-0.22, 0.62, strike);
            bladePitch = THREE.MathUtils.lerp(-0.5, 1.05, strike);
            ringSpinBoost = 5.5;
            eyeScale = 1.65;
          } else {
            if (!st.pulseSpawned) {
              st.pulseSpawned = true;
              const pulseVfx = createMeleeEffectMesh('sentinelPulse');
              pulseVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              pulseVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(pulseVfx);
              this.meleeVfx.push({ group: pulseVfx, life: 0.34, maxLife: 0.34 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 0.95;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 0.95;
              this.spawnBurst(hitX, 1.05, hitZ, 0x38bdf8, 10);
              this.spawnBurst(hitX, 1.15, hitZ, 0xfde047, 5);
            }
            const t = (p - 0.62) / 0.38;
            const recover = 1 - Math.pow(t, 0.7);
            tiltX = 0.32 * recover;
            bladeSpread = 0.96 - 0.28 * recover;
            bladeForward = 0.62 * recover;
            bladePitch = 1.05 * recover;
            ringSpinBoost = 1 + 2.5 * recover;
            eyeScale = 1 + 0.45 * recover;
          }
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          coreGroup,
          outerRing,
          innerRing,
          leftBladePivot,
          rightBladePivot,
          eyeCore,
        } = rig.sentinelParts;

        coreGroup.rotation.x = tiltX;
        outerRing.rotation.z = this.elapsed * 1.4 * ringSpinBoost + enemy.id;
        outerRing.rotation.x = Math.sin(this.elapsed * 1.8) * 0.35;
        innerRing.rotation.y = -this.elapsed * 2.2 * ringSpinBoost + enemy.id;
        innerRing.rotation.x = Math.PI / 3;

        leftBladePivot.position.set(
          -bladeSpread,
          1.28 + Math.sin(this.elapsed * 3.6) * 0.08,
          bladeForward,
        );
        rightBladePivot.position.set(
          bladeSpread,
          1.28 + Math.cos(this.elapsed * 3.6) * 0.08,
          bladeForward,
        );
        leftBladePivot.rotation.x = bladePitch;
        rightBladePivot.rotation.x = bladePitch;
        eyeCore.scale.setScalar(eyeScale);
        eyeCore.rotation.y = this.elapsed * 2.4;
      } else if (enemy.kind === 'ColossoCarmesim' && rig.colossusParts) {
        let st = this.colossusStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            walkPhase: (enemy.id * 1.5) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            smashSpawned: false,
          };
          this.colossusStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 1.95);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          8,
          dt,
        );

        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.62;
          st.smashSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        let bodyY = 0;
        let leftLegRotX = 0;
        let rightLegRotX = 0;
        let upperY = 0.74;
        let upperZ = 0;
        let upperPitch = 0;
        let upperYaw = 0;
        let upperRoll = 0;
        let leftArmRotX = 0;
        let rightArmRotX = 0;
        let leftArmRotZ = -0.06;
        let rightArmRotZ = 0.06;
        let headYaw = 0;
        let coreScale = 1 + Math.sin(this.elapsed * 2.9 + enemy.id) * 0.09;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.62;
          if (p < 0.34) {
            const t = p / 0.34;
            const ease = Math.sin((t * Math.PI) / 2);
            upperPitch = -0.28 * ease;
            upperYaw = -0.4 * ease;
            rightArmRotX = -2.15 * ease;
            leftArmRotX = -0.8 * ease;
            coreScale = 1 + 0.35 * ease;
          } else if (p < 0.6) {
            const t = (p - 0.34) / 0.26;
            const smash = t * t;
            bodyY = Math.sin(t * Math.PI) * 0.18;
            upperZ = 0.28 * smash;
            upperPitch = THREE.MathUtils.lerp(-0.28, 0.44, smash);
            upperYaw = THREE.MathUtils.lerp(-0.4, 0.45, smash);
            rightArmRotX = THREE.MathUtils.lerp(-2.15, 1.05, smash);
            leftArmRotX = THREE.MathUtils.lerp(-0.8, 0.35, smash);
            leftLegRotX = 0.25 * smash;
            rightLegRotX = -0.22 * smash;
            coreScale = 1.35;
          } else {
            if (!st.smashSpawned) {
              st.smashSpawned = true;
              const smashVfx = createMeleeEffectMesh('colossusSmash');
              smashVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              smashVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(smashVfx);
              this.meleeVfx.push({ group: smashVfx, life: 0.38, maxLife: 0.38 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 1.15;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 1.15;
              this.spawnBurst(hitX, 0.35, hitZ, 0xfb923c, 11);
              this.spawnBurst(hitX, 0.55, hitZ, 0xef4444, 6);
            }
            const t = (p - 0.6) / 0.4;
            const recover = 1 - Math.pow(t, 0.7);
            upperZ = 0.28 * recover;
            upperPitch = 0.44 * recover;
            upperYaw = 0.45 * recover;
            rightArmRotX = 1.05 * recover;
            leftArmRotX = 0.35 * recover;
            leftLegRotX = 0.25 * recover;
            rightLegRotX = -0.22 * recover;
            coreScale = 1 + 0.25 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          st.walkPhase += dt * (2.2 + st.speedFactor * 4.0);
          const stride = Math.sin(st.walkPhase) * st.speedFactor;
          const sway = Math.cos(st.walkPhase) * st.speedFactor;
          leftLegRotX = stride * 0.38;
          rightLegRotX = -stride * 0.38;
          leftArmRotX = -stride * 0.35;
          rightArmRotX = stride * 0.35;
          bodyY = Math.abs(stride) * 0.09;
          upperYaw = stride * 0.14;
          upperPitch = 0.12 * st.speedFactor;
          upperRoll = sway * 0.08;
          headYaw = -stride * 0.08;
        } else {
          const breath = Math.sin(this.elapsed * 2.0 + enemy.id);
          upperY = 0.74 + breath * 0.025;
          leftArmRotX = breath * 0.05;
          rightArmRotX = breath * 0.05;
          headYaw = Math.sin(this.elapsed * 0.95 + enemy.id) * 0.14;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          headGroup,
          furnaceCore,
        } = rig.colossusParts;
        leftLegPivot.rotation.x = leftLegRotX;
        rightLegPivot.rotation.x = rightLegRotX;
        upperBodyGroup.position.set(0, upperY, upperZ);
        upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
        leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
        rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);
        headGroup.rotation.y = headYaw;
        furnaceCore.scale.setScalar(coreScale);
        furnaceCore.rotation.y = this.elapsed * 2.1 + enemy.id;
      } else if (enemy.kind === 'MonarcaAbissal' && rig.monarchParts) {
        let st = this.monarchStates.get(enemy.id);
        if (!st) {
          st = {
            lastX: enemy.x,
            lastZ: enemy.z,
            speedFactor: 0,
            glidePhase: (enemy.id * 1.2) % (Math.PI * 2),
            attackAnim: 0,
            prevAttackTimer: enemy.attackTimer,
            novaSpawned: false,
          };
          this.monarchStates.set(enemy.id, st);
        }

        const safeDt = Math.max(0.001, dt);
        const instSpeed =
          Math.hypot(enemy.x - st.lastX, enemy.z - st.lastZ) / safeDt;
        st.lastX = enemy.x;
        st.lastZ = enemy.z;
        const targetSpeedFactor = Math.min(1.25, instSpeed / 2.5);
        st.speedFactor = THREE.MathUtils.damp(
          st.speedFactor,
          targetSpeedFactor,
          8,
          dt,
        );

        if (enemy.attackTimer > st.prevAttackTimer + 0.15) {
          st.attackAnim = 0.72;
          st.novaSpawned = false;
        }
        st.prevAttackTimer = enemy.attackTimer;

        st.glidePhase += dt * (2.5 + st.speedFactor * 2.5);
        let bodyY = 0.14 + Math.sin(st.glidePhase) * 0.1;
        let leftLegRotX = 0.12;
        let rightLegRotX = -0.12;
        let upperY = 1.24;
        let upperZ = 0;
        let upperPitch = 0.1 * st.speedFactor;
        let upperYaw = 0;
        let upperRoll = 0;
        let leftArmRotX = -0.28;
        let leftArmRotZ = 0.12;
        let rightArmRotX = -0.15;
        let rightArmRotY = 0;
        let rightArmRotZ = -0.08;
        let wingFlap = Math.sin(st.glidePhase * 1.1) * 0.22;
        let headYaw = 0;
        let starScale = 1 + Math.sin(this.elapsed * 3.4 + enemy.id) * 0.14;
        let coreScale = 1 + Math.sin(this.elapsed * 2.8 + enemy.id) * 0.1;

        if (st.attackAnim > 0) {
          st.attackAnim = Math.max(0, st.attackAnim - dt);
          const p = 1 - st.attackAnim / 0.72;
          if (p < 0.34) {
            const t = p / 0.34;
            const ease = Math.sin((t * Math.PI) / 2);
            bodyY += 0.22 * ease;
            upperYaw = -0.56 * ease;
            upperPitch = -0.25 * ease;
            rightArmRotX = -2.2 * ease;
            rightArmRotZ = -0.38 * ease;
            leftArmRotX = -0.95 * ease;
            leftArmRotZ = 0.42 * ease;
            wingFlap = -0.58 * ease;
            starScale = 1 + 0.6 * ease;
            coreScale = 1 + 0.45 * ease;
          } else if (p < 0.62) {
            const t = (p - 0.34) / 0.28;
            const cleave = Math.sin((t * Math.PI) / 2);
            bodyY += 0.24 * Math.sin(t * Math.PI);
            upperZ = 0.42 * cleave;
            upperPitch = THREE.MathUtils.lerp(-0.25, 0.42, cleave);
            upperYaw = THREE.MathUtils.lerp(-0.56, 0.66, cleave);
            rightArmRotX = THREE.MathUtils.lerp(-2.2, 1.05, cleave);
            rightArmRotY = -0.35 * cleave;
            rightArmRotZ = THREE.MathUtils.lerp(-0.38, 0.44, cleave);
            leftArmRotX = THREE.MathUtils.lerp(-0.95, 0.25, cleave);
            wingFlap = THREE.MathUtils.lerp(-0.58, 0.42, cleave);
            starScale = 1.6;
            coreScale = 1.45;
          } else {
            if (!st.novaSpawned) {
              st.novaSpawned = true;
              const novaVfx = createMeleeEffectMesh('monarchNova');
              novaVfx.position.set(
                rig.group.position.x,
                0,
                rig.group.position.z,
              );
              novaVfx.rotation.y = enemy.yaw;
              this.combatGroup.add(novaVfx);
              this.meleeVfx.push({ group: novaVfx, life: 0.46, maxLife: 0.46 });

              const hitX = rig.group.position.x + Math.sin(enemy.yaw) * 1.55;
              const hitZ = rig.group.position.z + Math.cos(enemy.yaw) * 1.55;
              this.spawnBurst(hitX, 0.55, hitZ, 0xf43f5e, 14);
              this.spawnBurst(hitX, 1.05, hitZ, 0xfbbf24, 10);
              this.spawnBurst(hitX, 0.85, hitZ, 0xc084fc, 8);
            }
            const t = (p - 0.62) / 0.38;
            const recover = 1 - Math.pow(t, 0.72);
            upperZ = 0.42 * recover;
            upperPitch = 0.42 * recover;
            upperYaw = 0.66 * recover;
            rightArmRotX = THREE.MathUtils.lerp(-0.15, 1.05, recover);
            rightArmRotY = -0.35 * recover;
            rightArmRotZ = -0.08 + 0.52 * recover;
            leftArmRotX = THREE.MathUtils.lerp(-0.28, 0.25, recover);
            wingFlap = 0.42 * recover;
            starScale = 1 + 0.38 * recover;
            coreScale = 1 + 0.3 * recover;
          }
        } else if (st.speedFactor > 0.12) {
          const stride = Math.sin(st.glidePhase * 1.5) * st.speedFactor;
          leftLegRotX = 0.18 + stride * 0.25;
          rightLegRotX = 0.18 - stride * 0.25;
          upperRoll = Math.cos(st.glidePhase * 1.5) * 0.07 * st.speedFactor;
          upperYaw = stride * 0.12;
          leftArmRotX = -0.35 - stride * 0.15;
          rightArmRotX = -0.15 + stride * 0.22;
        } else {
          headYaw = Math.sin(this.elapsed * 0.85 + enemy.id) * 0.16;
        }

        rig.bodyGroup.position.y = bodyY;
        const {
          leftLegPivot,
          rightLegPivot,
          upperBodyGroup,
          leftArmPivot,
          rightArmPivot,
          leftWingPivot,
          rightWingPivot,
          headGroup,
          voidStar,
          chestCore,
        } = rig.monarchParts;
        leftLegPivot.rotation.x = leftLegRotX;
        rightLegPivot.rotation.x = rightLegRotX;
        upperBodyGroup.position.set(0, upperY, upperZ);
        upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
        leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
        rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, rightArmRotZ);
        leftWingPivot.rotation.y = 0.26 + wingFlap;
        rightWingPivot.rotation.y = -0.26 - wingFlap;
        headGroup.rotation.y = headYaw;
        voidStar.rotation.y = this.elapsed * 2.8 + enemy.id;
        voidStar.rotation.x = this.elapsed * 1.6;
        voidStar.scale.setScalar(starScale);
        chestCore.scale.setScalar(coreScale);
      } else {
        rig.bodyGroup.position.y =
          Math.abs(Math.sin(this.elapsed * 5 + enemy.id)) * 0.08;
      }

      if (rig.orbitGroup && !rig.specterParts && !rig.sentinelParts) {
        rig.orbitGroup.rotation.y = this.elapsed * 1.9 + enemy.id;
      }
      if (rig.haloRing && !rig.sentinelParts) {
        rig.haloRing.rotation.z = this.elapsed * 1.2 + enemy.id;
      }

      if (enemy.hitFlash > 0) {
        rig.flashMaterials.forEach((m) => {
          m.emissive.setHex(0xffffff);
          m.emissiveIntensity = enemy.hitFlash * 1.1;
        });
      } else if (enemy.phase === 2) {
        const pulse = 0.28 + Math.sin(this.elapsed * 8 + enemy.id) * 0.14;
        rig.flashMaterials.forEach((m) => {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = pulse;
        });
      } else if (enemy.isNocturnal) {
        const pulse = 0.22 + Math.sin(this.elapsed * 6 + enemy.id) * 0.1;
        rig.flashMaterials.forEach((m) => {
          m.emissive.setHex(0x7c3aed);
          m.emissiveIntensity = pulse;
        });
      } else {
        rig.flashMaterials.forEach((m) => {
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
        });
      }

      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      rig.hpBarGroup.visible = enemy.isBoss || ratio < 0.99;
      if (rig.hpBarGroup.visible) {
        rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
        rig.hpFill.scale.x = Math.max(0.01, ratio);
        const halfBar = enemy.isBoss ? 1.15 : 0.57;
        rig.hpFill.position.x = -halfBar * (1 - ratio);
      }

      // Marcadores visuais das Anotações de Biel (Semente / Coordenada / Instante)
      const ann = enemy.bielAnnotations;
      const hasAnyAnn = Boolean(
        ann && ((ann.semente ?? 0) > 0 || (ann.coordenada ?? 0) > 0 || (ann.instante ?? 0) > 0),
      );
      let badgeGroup = this.enemyAnnotationBadges.get(enemy.id);
      if (hasAnyAnn && !badgeGroup) {
        badgeGroup = createBielAnnotationBadgesGroup();
        rig.group.add(badgeGroup);
        this.enemyAnnotationBadges.set(enemy.id, badgeGroup);
      }
      if (badgeGroup) {
        badgeGroup.visible = hasAnyAnn;
        if (hasAnyAnn && ann) {
          badgeGroup.position.set(0, rig.hpBarGroup.position.y + 0.52, 0);
          badgeGroup.quaternion.copy(this.camera.quaternion);
          const sBadge = badgeGroup.getObjectByName('annSeed');
          const cBadge = badgeGroup.getObjectByName('annCoord');
          const iBadge = badgeGroup.getObjectByName('annInstant');
          if (sBadge) {
            sBadge.visible = (ann.semente ?? 0) > 0;
            sBadge.rotation.y = this.elapsed * 3.2;
          }
          if (cBadge) {
            cBadge.visible = (ann.coordenada ?? 0) > 0;
            cBadge.rotation.x = this.elapsed * 2.5;
            cBadge.rotation.y = this.elapsed * 3.0;
          }
          if (iBadge) {
            iBadge.visible = (ann.instante ?? 0) > 0;
            iBadge.rotation.y = -this.elapsed * 3.4;
          }
        }
      }

      // Marca de Caça e Atordoamento (Taiga)
      const hasHuntMark = (enemy.taigaHuntMarkTimer ?? 0) > 0;
      const isStunned = (enemy.stunTimer ?? 0) > 0;
      const hasTaigaStatus = hasHuntMark || isStunned;
      let statusGroup = this.taigaEnemyStatusBadges.get(enemy.id);
      if (hasTaigaStatus && !statusGroup) {
        statusGroup = createTaigaEnemyStatusGroup();
        rig.group.add(statusGroup);
        this.taigaEnemyStatusBadges.set(enemy.id, statusGroup);
      }
      if (statusGroup) {
        statusGroup.visible = hasTaigaStatus;
        if (hasTaigaStatus) {
          statusGroup.position.set(
            0,
            rig.hpBarGroup.position.y + (hasAnyAnn ? 0.92 : 0.56),
            0,
          );
          statusGroup.quaternion.copy(this.camera.quaternion);
          const hm = statusGroup.getObjectByName('huntMark');
          const sr = statusGroup.getObjectByName('stunRing');
          if (hm) {
            hm.visible = hasHuntMark;
            hm.position.y = Math.sin(this.elapsed * 5.2 + enemy.id) * 0.06;
            const pulse = 1 + Math.sin(this.elapsed * 7.0) * 0.1;
            hm.scale.setScalar(pulse);
          }
          if (sr) {
            sr.visible = isStunned;
            sr.rotation.y = this.elapsed * 4.8;
          }
        }
      }

      // Âncora Temporal da habilidade E de Biel
      if (enemy.bielTemporalMark && enemy.bielTemporalMark.remaining > 0) {
        let anchorMesh = this.bielTemporalAnchorMeshes.get(enemy.id);
        if (!anchorMesh) {
          anchorMesh = createBielTemporalAnchorMesh(enemy.isBoss);
          this.combatGroup.add(anchorMesh);
          this.bielTemporalAnchorMeshes.set(enemy.id, anchorMesh);
        }
        anchorMesh.position.set(
          enemy.bielTemporalMark.recordX,
          0,
          enemy.bielTemporalMark.recordZ,
        );
        const sil = anchorMesh.getObjectByName('temporalSilhouette');
        if (sil) {
          sil.rotation.y = enemy.yaw;
          sil.position.y = Math.sin(this.elapsed * 4.2 + enemy.id) * 0.04;
        }
      }
    }
    for (const [id, anchorMesh] of this.bielTemporalAnchorMeshes.entries()) {
      const enemy = enemiesList.find((e) => e.id === id);
      if (!enemy || !enemy.bielTemporalMark || enemy.bielTemporalMark.remaining <= 0) {
        this.combatGroup.remove(anchorMesh);
        this.bielTemporalAnchorMeshes.delete(id);
      }
    }
    for (const [id, rig] of this.enemyMeshes.entries()) {
      if (!activeEnemyIds.has(id)) {
        const kind = this.enemyMeshKinds.get(id);
        if (
          this.playing &&
          dt > 0 &&
          !this.activeSewer &&
          (kind === 'SlimeMusgo' ||
            kind === 'GolemBroto' ||
            kind === 'TitaClareira' ||
            kind === 'EspectroAmetista' ||
            kind === 'GuardiaoObsidiana' ||
            kind === 'SenhorObsidiana' ||
            kind === 'AranhaAbissal' ||
            kind === 'SentinelaRunica' ||
            kind === 'ColossoCarmesim' ||
            kind === 'MonarcaAbissal')
        ) {
          this.startEnemyDeath(rig, kind, this.slimeStates.get(id)?.softBody);
        } else {
          this.combatGroup.remove(rig.group);
        }
        this.enemyMeshes.delete(id);
        this.enemyMeshKinds.delete(id);
        this.enemyAnnotationBadges.delete(id);
        this.taigaEnemyStatusBadges.delete(id);
        this.slimeStates.delete(id);
        this.golemStates.delete(id);
        this.titanStates.delete(id);
        this.specterStates.delete(id);
        this.guardianStates.delete(id);
        this.overlordStates.delete(id);
        this.spiderStates.delete(id);
        this.sentinelStates.delete(id);
        this.colossusStates.delete(id);
        this.monarchStates.delete(id);
      }
    }
    this.updateDyingEnemies(dt);
    this.updateDyingHeroes(dt);

    const telegraphsList: EnemyTelegraph[] = (
      isRemote
        ? (this.remoteState!.enemyTelegraphs ?? [])
        : this.world.enemyTelegraphs
    ).filter((t) => Boolean(t.inSewer) === Boolean(this.activeSewer));
    const activeTelegraphIds = new Set<number>();
    for (const tel of telegraphsList) {
      activeTelegraphIds.add(tel.id);
      let mesh = this.enemyTelegraphMeshes.get(tel.id);
      if (!mesh) {
        const dx = (tel.targetX ?? tel.x) - tel.x;
        const dz = (tel.targetZ ?? tel.z) - tel.z;
        mesh = createEnemyTelegraphMesh(tel.kind, tel.radius, dx, dz);
        this.combatGroup.add(mesh);
        this.enemyTelegraphMeshes.set(tel.id, mesh);
        if (!this.seenTelegraphIds.has(tel.id)) {
          this.seenTelegraphIds.add(tel.id);
          soundEngine.playTelegraphWarning();
        }
      }
      mesh.position.set(tel.x, 0, tel.z);
      const progress = THREE.MathUtils.clamp(
        1 - tel.timer / Math.max(0.05, tel.duration),
        0,
        1,
      );
      const telegraphMat = mesh.userData.telegraphMat as
        | THREE.ShaderMaterial
        | undefined;
      if (telegraphMat) {
        telegraphMat.uniforms.uProgress.value = progress;
        telegraphMat.uniforms.uTime.value = this.elapsed;
      } else {
        const fillDisc = mesh.userData.fillDisc as THREE.Mesh | undefined;
        if (fillDisc) {
          const s = 0.08 + 0.92 * progress;
          fillDisc.scale.set(s, s, 1);
        }
      }
    }
    for (const [id, mesh] of this.enemyTelegraphMeshes.entries()) {
      if (!activeTelegraphIds.has(id)) {
        this.combatGroup.remove(mesh);
        this.enemyTelegraphMeshes.delete(id);
        this.seenTelegraphIds.delete(id);
      }
    }

    const enemyProjsList: EnemyProjectile[] = (
      isRemote
        ? (this.remoteState!.enemyProjectiles ?? [])
        : this.world.enemyProjectiles
    ).filter((p) => Boolean(p.inSewer) === Boolean(this.activeSewer));
    const activeEnemyProjIds = new Set<number>();
    for (const proj of enemyProjsList) {
      activeEnemyProjIds.add(proj.id);
      let mesh = this.enemyProjectileMeshes.get(proj.id);
      if (!mesh) {
        mesh = createEnemyProjectileMesh(proj.kind);
        mesh.userData.ppCategory = 'actor';
        this.combatGroup.add(mesh);
        this.enemyProjectileMeshes.set(proj.id, mesh);
      }
      mesh.position.set(proj.x, proj.y, proj.z);
      mesh.rotation.y = Math.atan2(proj.vx, proj.vz);
      mesh.rotation.z += dt * 10;
      if (emitTrailTick) {
        const epColor =
          proj.kind === 'amethyst'
            ? 0xe879f9
            : proj.kind === 'runic'
              ? 0x38bdf8
              : proj.kind === 'boss_void'
                ? 0xc084fc
                : proj.kind === 'boss_crimson'
                  ? 0xf43f5e
                  : 0x4ade80;
        this.vfxEngine.emitTrail(
          proj.x,
          proj.y,
          proj.z,
          proj.vx,
          proj.vz,
          epColor,
          0.78,
          false,
        );
      }
    }
    for (const [id, mesh] of this.enemyProjectileMeshes.entries()) {
      if (!activeEnemyProjIds.has(id)) {
        this.combatGroup.remove(mesh);
        this.enemyProjectileMeshes.delete(id);
      }
    }

    const dropsList: GroundDrop[] = (
      isRemote ? this.remoteState!.drops : this.world.drops
    ).filter((drop) => Boolean(drop.inSewer) === Boolean(this.activeSewer));
    const activeDropIds = new Set<number>();
    for (const drop of dropsList) {
      activeDropIds.add(drop.id);
      let mesh = this.dropMeshes.get(drop.id);
      if (!mesh) {
        mesh = createDropMesh(drop.kind);
        mesh.userData.ppCategory = 'actor';
        this.combatGroup.add(mesh);
        this.dropMeshes.set(drop.id, mesh);
      }
      mesh.position.set(drop.x, 0, drop.z);
      const crystal = mesh.children[0];
      if (crystal) {
        crystal.rotation.y = this.elapsed * 2.4 + drop.id;
        crystal.position.y = 0.48 + Math.sin(this.elapsed * 3.5 + drop.id) * 0.12;
      }
    }
    for (const [id, mesh] of this.dropMeshes.entries()) {
      if (!activeDropIds.has(id)) {
        this.combatGroup.remove(mesh);
        this.dropMeshes.delete(id);
      }
    }

    const chestsList: ChestState[] = (
      isRemote ? (this.remoteState!.chests ?? []) : this.world.chests
    ).filter((chest) => Boolean(chest.inSewer) === Boolean(this.activeSewer));
    const activeChestIds = new Set<string>();
    for (const chest of chestsList) {
      activeChestIds.add(chest.id);
      let cv = this.chestVisuals.get(chest.id);
      if (!cv) {
        cv = createTreasureChestVisual(chest.tier);
        this.combatGroup.add(cv.group);
        this.chestVisuals.set(chest.id, cv);
      }
      cv.group.position.set(chest.x, 0, chest.z);
      cv.group.rotation.y = chest.yaw;
      if (chest.cooldown > 0) {
        cv.lidPivot.rotation.x = -0.88;
        cv.gem.visible = false;
        cv.gemMat.emissiveIntensity = 0.2;
      } else {
        cv.lidPivot.rotation.x = 0;
        cv.gem.visible = true;
        cv.gem.rotation.y = this.elapsed * 2.2;
        cv.gem.position.y = 0.96 + Math.sin(this.elapsed * 3.2) * 0.08;
        cv.gemMat.emissiveIntensity = 1.25 + Math.sin(this.elapsed * 3.5) * 0.4;
      }
    }
    for (const [id, cv] of this.chestVisuals.entries()) {
      if (!activeChestIds.has(id)) {
        this.combatGroup.remove(cv.group);
        this.chestVisuals.delete(id);
      }
    }

    const playerZone: ZoneId = remoteMe
      ? remoteMe.zone
      : getZoneFromCoords(px, pz);
    const activeDevColossusFocus =
      this.mode === 'devtest' &&
      this.devColossusRig &&
      this.devColossusRig.group.visible &&
      (this.devFrancisAnim?.startsWith('col_') ||
        (this.devFrancisAnim === 'r_colosso' && this.devFrancisAnimElapsed >= 1.25));
    const activeFocusX =
      this.localDeathCamTimer > 0
        ? this.localDeathCamPos.x
        : activeDevColossusFocus && this.devColossusRig
          ? this.devColossusRig.group.position.x
          : !this.activeInterior && this.localColossusRig
            ? this.localColossusRig.group.position.x
            : this.playerRig.group.position.x;
    const activeFocusZ =
      this.localDeathCamTimer > 0
        ? this.localDeathCamPos.z
        : activeDevColossusFocus && this.devColossusRig
          ? this.devColossusRig.group.position.z
          : !this.activeInterior && this.localColossusRig
            ? this.localColossusRig.group.position.z
            : this.playerRig.group.position.z;

    this.vfxEngine.update({
      dt,
      elapsed: this.elapsed,
      camera: this.camera,
      focusX: activeFocusX,
      focusZ: activeFocusZ,
      zone: playerZone,
      isNight: this.currentDayNightState.isNight,
      rainIntensity: this.currentDayNightState.rainIntensity,
      inSewer: Boolean(this.activeSewer),
      inInterior: Boolean(this.activeInterior),
    });

    if (this.cameraShakeTimer > 0 && dt > 0) {
      this.cameraShakeTimer = Math.max(0, this.cameraShakeTimer - dt);
      if (this.cameraShakeTimer <= 0) this.cameraShakeAmp = 0;
    }

    const damp = 1 - Math.exp(-8 * dt);
    if (!this.playing) {
      const orbitA = this.elapsed * 0.16;
      _camDesired.set(
        -5 + Math.cos(orbitA) * 18,
        13.5,
        2 + Math.sin(orbitA) * 18,
      );
      this.camera.position.lerp(_camDesired, damp);
      _camLookAt.set(-5, 1.2, 2);
      this.camera.lookAt(_camLookAt);
    } else {
      const focusX = activeFocusX;
      const focusZ = activeFocusZ;
      const shakeDecay = this.cameraShakeTimer > 0 ? this.cameraShakeAmp : 0;
      const sx = shakeDecay > 0 ? Math.sin(this.elapsed * 58) * shakeDecay : 0;
      const sy = shakeDecay > 0 ? Math.cos(this.elapsed * 46) * shakeDecay * 0.65 : 0;
      _camDesired.set(
        focusX + sx,
        this.cameraZoom * 0.88 + sy,
        focusZ + this.cameraZoom * 0.78,
      );
      this.camera.position.lerp(_camDesired, damp);
      _camLookAt.set(focusX + sx * 0.5, 0.9 + sy * 0.5, focusZ - 0.6);
      this.camera.lookAt(_camLookAt);

      // Alinha a câmera ortográfica da sombra aos texéis no mundo para evitar cintilação nas bordas
      const shadowSpan = 52; // 2 * d (d = 26)
      const shadowTexel = shadowSpan / 1024;
      const sinElev = 26 / Math.hypot(16, 26, 16);
      const stepU = shadowTexel * Math.SQRT2;
      const stepV = (shadowTexel / sinElev) * Math.SQRT2;
      const snappedU = Math.round((focusX - focusZ) / stepU) * stepU;
      const snappedV = Math.round((focusX + focusZ) / stepV) * stepV;
      const lightFocusX = (snappedU + snappedV) * 0.5;
      const lightFocusZ = (snappedV - snappedU) * 0.5;

      this.keyLight.position.set(lightFocusX + 16, 26, lightFocusZ + 16);
      this.keyLight.target.position.set(lightFocusX, 0, lightFocusZ);
      this.keyLight.target.updateMatrixWorld();
    }
  }

  private updateColossusLinkBeam(
    ownerKey: string,
    francisRig: CharacterRig,
    colossusRig: FrancisColossusRig,
    _dt: number,
  ): void {
    let beam = this.colossusLinkBeams.get(ownerKey);
    if (!beam) {
      beam = new THREE.Group();
      const lineMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1, 8),
        lineMat,
      );
      cord.name = 'linkCord';
      beam.add(cord);
      for (let i = 0; i < 4; i++) {
        const mote = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xfef08a : 0xf59e0b,
            transparent: true,
            opacity: 0.9,
          }),
        );
        mote.name = `linkMote_${i}`;
        beam.add(mote);
      }
      this.combatGroup.add(beam);
      this.colossusLinkBeams.set(ownerKey, beam);
    }

    const start = _tmpVecA;
    if (francisRig.francisParts?.leftHand) {
      francisRig.francisParts.leftHand.bone.getWorldPosition(start);
    } else {
      start.set(
        francisRig.group.position.x,
        1.35,
        francisRig.group.position.z,
      );
    }
    const end = _tmpVecB.set(
      colossusRig.group.position.x,
      1.95,
      colossusRig.group.position.z,
    );
    const dir = _tmpVecC.subVectors(end, start);
    const len = dir.length();
    if (len < 0.08) {
      beam.visible = false;
      return;
    }
    beam.visible = true;
    const cord = beam.getObjectByName('linkCord') as THREE.Mesh | undefined;
    if (cord) {
      cord.position.copy(start).addScaledVector(dir, 0.5);
      cord.scale.set(1, len, 1);
      cord.quaternion.setFromUnitVectors(
        _tmpVecD.set(0, 1, 0),
        _tmpVecE.copy(dir).normalize(),
      );
    }
    for (let i = 0; i < 4; i++) {
      const mote = beam.getObjectByName(`linkMote_${i}`);
      if (mote) {
        const t = (this.elapsed * 0.95 + i * 0.25) % 1;
        mote.position.copy(start).addScaledVector(dir, t);
        mote.position.y += Math.sin(t * Math.PI * 2 + i) * 0.14;
        mote.rotation.y = this.elapsed * 3.5 + i;
      }
    }
  }

  private syncColossusRigVisual(
    rig: FrancisColossusRig,
    motion: PlayerMotionState,
    col: FrancisColossusState,
    dt: number,
    smoothPos: boolean,
    ownerKey = 'local',
  ): void {
    if (smoothPos) {
      const jump = Math.hypot(
        col.x - rig.group.position.x,
        col.z - rig.group.position.z,
      );
      if (dt <= 0 || jump > 4.5) {
        rig.group.position.set(col.x, 0, col.z);
      } else {
        const k = 1 - Math.exp(-16 * dt);
        rig.group.position.x = THREE.MathUtils.lerp(rig.group.position.x, col.x, k);
        rig.group.position.z = THREE.MathUtils.lerp(rig.group.position.z, col.z, k);
      }
    } else {
      rig.group.position.set(col.x, 0, col.z);
    }

    const curX = rig.group.position.x;
    const curZ = rig.group.position.z;
    const disp = Math.hypot(curX - motion.lastX, curZ - motion.lastZ);
    motion.lastX = curX;
    motion.lastZ = curZ;

    if (dt > 0.0005 && disp < 3.5) {
      const instSpeed = disp / dt;
      const targetSpeed = Math.min(1.2, instSpeed / 5.4);
      motion.speedFactor = THREE.MathUtils.damp(
        motion.speedFactor,
        targetSpeed,
        13,
        dt,
      );
    } else if (disp >= 3.5) {
      motion.speedFactor = 0;
    }

    rig.group.rotation.y = dampAngle(rig.group.rotation.y, col.yaw, 18, dt);
    let yawDiff = ((col.yaw - motion.lastYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    motion.lastYaw = col.yaw;
    if (dt > 0.0005) {
      const targetLean = THREE.MathUtils.clamp(
        (yawDiff / Math.max(0.016, dt)) * 0.018,
        -0.14,
        0.14,
      );
      motion.turnLean = THREE.MathUtils.damp(motion.turnLean, targetLean, 12, dt);
    } else {
      motion.turnLean = 0;
    }

    motion.walkPhase += dt * (1.8 + motion.speedFactor * 6.4);
    const runBlend = THREE.MathUtils.clamp(motion.speedFactor, 0, 1);

    if (motion.footGlyphCooldown > 0 && dt > 0) {
      motion.footGlyphCooldown = Math.max(0, motion.footGlyphCooldown - dt);
    }
    if (runBlend > 0.14 && motion.footGlyphCooldown <= 0 && dt > 0) {
      const sprinting = runBlend > 0.65;
      motion.footGlyphCooldown = sprinting ? 0.34 : 0.62;
      this.vfxEngine.emitPuff(
        curX,
        0.12,
        curZ,
        0xa8a29e,
        sprinting ? 0.62 : 0.44,
        sprinting ? 1.35 : 0.98,
        0.34,
      );
      if (sprinting) {
        this.cameraShakeTimer = Math.max(this.cameraShakeTimer, 0.12);
        this.cameraShakeAmp = Math.max(this.cameraShakeAmp, 0.065);
      }
    }

    let awakenProgress: number | null = null;
    const awakenElapsed = this.colossusAwakenTimers.get(ownerKey);
    if (typeof awakenElapsed === 'number') {
      const next = awakenElapsed + dt;
      if (next >= 1.4) {
        this.colossusAwakenTimers.delete(ownerKey);
      } else {
        this.colossusAwakenTimers.set(ownerKey, next);
        awakenProgress = next / 1.4;
      }
    }

    const castDur = Math.max(0.15, col.castAnimDuration ?? 0.45);
    const castRem = col.castAnimTimer ?? 0;
    const castProgress =
      castRem > 0 ? THREE.MathUtils.clamp(1 - castRem / castDur, 0, 1) : null;
    const isSkillAnim = Boolean(col.castSkillKind) && castProgress !== null;

    applyFrancisColossusCombatAnimation(rig.parts, {
      elapsed: this.elapsed,
      walkPhase: motion.walkPhase,
      runBlend,
      turnLean: motion.turnLean,
      attackProgress: !isSkillAnim ? castProgress : null,
      comboStep: ((col.comboStep ?? 1) - 1) % 2,
      skillKind: isSkillAnim ? col.castSkillKind : null,
      skillProgress: isSkillAnim ? castProgress : null,
      fortalezaActive: (col.fortalezaTimer ?? 0) > 0,
      hurtIntensity: col.hurtFlash ?? 0,
      awakenProgress,
    });

    const hurtFlash = col.hurtFlash ?? 0;
    for (const mat of rig.parts.materials) {
      if (hurtFlash > 0) {
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = hurtFlash * 1.4;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }

    rig.auraRing.rotation.z = this.elapsed * 0.85;
    const fortActive = (col.fortalezaTimer ?? 0) > 0;
    rig.fortressDome.visible = fortActive;
    if (fortActive) {
      rig.fortressDome.rotation.y = this.elapsed * 1.25;
      rig.fortressDome.rotation.x = Math.sin(this.elapsed * 1.8) * 0.12;
    }

    const hpRatio = THREE.MathUtils.clamp(
      col.hp / Math.max(1, col.maxHp),
      0.001,
      1,
    );
    rig.hpFill.scale.x = hpRatio;
    const shield = col.shield ?? 0;
    const maxShield = Math.max(1, col.maxShield ?? Math.max(1, col.maxHp * 0.3));
    if (shield > 0) {
      rig.shieldFill.visible = true;
      rig.shieldFill.scale.x = THREE.MathUtils.clamp(
        shield / maxShield,
        0.001,
        1,
      );
    } else {
      rig.shieldFill.visible = false;
    }
    rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
  }

  private getProPixelizerSnapConfig(): ProPixelizerSnapConfig | undefined {
    if (!this.playing) return undefined;
    const blockSize = this.proPixelizerSettings.blockSize;
    const drawH =
      this.proPixelizer?.getHeight() ??
      Math.max(1, this.container.clientHeight);
    const verticalBlocks = Math.max(1, drawH / blockSize);
    const dy = this.cameraZoom * 0.88 - 0.9;
    const dz = this.cameraZoom * 0.78 + 0.6;
    const focusDist = Math.hypot(dy, dz);
    const sinPitch = dy / Math.max(0.1, focusDist);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const stepX = (2 * focusDist * Math.tan(fovRad * 0.5)) / verticalBlocks;
    const stepZ = stepX / Math.max(0.1, sinPitch);
    return { stepX, stepZ };
  }

  private stepFrame(): void {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.playing && this.paused) {
      if (this.activeDialogueNpcId) {
        this.dialogueTalkElapsed += dt;
        const npcDef = NPC_DEFINITIONS[this.activeDialogueNpcId];
        const npcRig = this.npcRigs.get(this.activeDialogueNpcId);
        const px = this.playerRig.group.position.x;
        const pz = this.playerRig.group.position.z;
        const isRemote = this.mode === 'crossplay' && this.remoteState !== null;
        const remoteMe = isRemote
          ? this.remoteState!.players.find((p) => p.id === this.remoteLocalPlayerId)
          : undefined;
        const localChar: CharacterId = remoteMe
          ? remoteMe.character
          : this.localCharacter;

        const targetPlayerYaw = Math.atan2(npcDef.x - px, npcDef.z - pz);
        this.playerRig.group.rotation.y = dampAngle(
          this.playerRig.group.rotation.y,
          targetPlayerYaw,
          12,
          dt,
        );
        applyHeroTalkAnim(
          this.playerRig,
          localChar,
          this.dialogueTalkElapsed,
          false,
        );

        if (npcRig) {
          const targetNpcYaw = Math.atan2(px - npcDef.x, pz - npcDef.z);
          npcRig.group.rotation.y = dampAngle(
            npcRig.group.rotation.y,
            targetNpcYaw,
            12,
            dt,
          );
          applyNpcTalkAnim(npcRig, this.dialogueTalkElapsed, true);
        }
      } else if (this.activeCityNpcId) {
        this.cityDialogueTalkElapsed += dt;
        const npcPool = this.activeInterior?.npcs ?? this.cityNpcs;
        const cityActor = npcPool.find(
          (a) => a.spec.id === this.activeCityNpcId,
        );
        if (cityActor) {
          const px = this.playerRig.group.position.x;
          const pz = this.playerRig.group.position.z;
          const isRemote = this.mode === 'crossplay' && this.remoteState !== null;
          const remoteMe = isRemote
            ? this.remoteState!.players.find((p) => p.id === this.remoteLocalPlayerId)
            : undefined;
          const localChar: CharacterId = remoteMe
            ? remoteMe.character
            : this.localCharacter;

          const targetPlayerYaw = Math.atan2(cityActor.x - px, cityActor.z - pz);
          this.playerRig.group.rotation.y = dampAngle(
            this.playerRig.group.rotation.y,
            targetPlayerYaw,
            12,
            dt,
          );
          applyHeroTalkAnim(
            this.playerRig,
            localChar,
            this.cityDialogueTalkElapsed,
            false,
          );

          const targetNpcYaw = Math.atan2(px - cityActor.x, pz - cityActor.z);
          cityActor.rig.group.rotation.y = dampAngle(
            cityActor.rig.group.rotation.y,
            targetNpcYaw,
            12,
            dt,
          );
          applyCityNpcTalkAnim(
            cityActor.rig,
            cityActor.spec.visual,
            this.cityDialogueTalkElapsed,
            true,
          );
        }
      }
      if (this.proPixelizerSettings.enabled && this.proPixelizer) {
        this.proPixelizer.render(
          this.scene,
          this.camera,
          this.proPixelizerSettings,
          this.getProPixelizerSnapConfig(),
        );
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    this.elapsed += dt;
    this.grassWindUniform.value = this.elapsed;

    if (this.playing) {
      this.dayNightTime = (this.dayNightTime + dt / DAY_CYCLE_DURATION_SEC) % 1;

      if (this.localDeathCamTimer > 0) {
        this.localDeathCamTimer = Math.max(0, this.localDeathCamTimer - dt);
        if (this.localDeathCamTimer === 0) {
          this.playerRig.group.visible = true;
        }
      }

      const deadLocked = this.localDeathCamTimer > 0;
      let mx = deadLocked ? 0 : this.virtualMove.x;
      let mz = deadLocked ? 0 : this.virtualMove.z;
      if (!deadLocked) {
        if (this.keys['KeyW'] || this.keys['ArrowUp']) mz -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) mz += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
      }

      if (this.activeInterior) {
        const isRemote = this.mode === 'crossplay' && this.remoteState !== null;
        const remoteMe = isRemote
          ? this.remoteState!.players.find((p) => p.id === this.remoteLocalPlayerId)
          : undefined;
        const moveSpeed = remoteMe ? remoteMe.speed : this.world.biel.speed;
        const len = Math.hypot(mx, mz);
        if (len > 0.01) {
          const nx = mx / len;
          const nz = mz / len;
          const nextX = this.interiorPlayer.x + nx * moveSpeed * dt;
          const nextZ = this.interiorPlayer.z + nz * moveSpeed * dt;
          const [rx, rz] = resolveInteriorCollisions(
            this.activeInterior,
            nextX,
            nextZ,
          );
          this.interiorPlayer.x = rx;
          this.interiorPlayer.z = rz;
          const targetYaw = Math.atan2(nx, nz);
          this.interiorPlayer.yaw = dampAngle(
            this.interiorPlayer.yaw,
            targetYaw,
            14,
            dt,
          );
        }
        if (this.mode === 'crossplay' && this.crossplayClient) {
          this.crossplayClient.sendMove(0, 0);
        } else {
          this.world.advanceCooldownsOnly(dt);
          if (now - this.lastHudSync >= 75) {
            this.lastHudSync = now;
            this.emitHud(this.world.getHudSnapshot());
          }
        }
      } else if (this.mode === 'crossplay' && this.crossplayClient) {
        this.crossplayClient.sendMove(mx, mz);
        if (!deadLocked) {
          const remoteMeAim = this.remoteState?.players.find(
            (p) => p.id === this.remoteLocalPlayerId,
          );
          if (
            remoteMeAim?.character === 'martins' &&
            (remoteMeAim.martinsUltTimer ?? 0) > 0 &&
            this.hasPointerAim
          ) {
            _raycaster.setFromCamera(_mouse, this.camera);
            if (_raycaster.ray.intersectPlane(_groundPlane, _aimPoint)) {
              const adx = _aimPoint.x - remoteMeAim.x;
              const adz = _aimPoint.z - remoteMeAim.z;
              if (Math.hypot(adx, adz) > 0.12 && now - this.lastMartinsAimSend >= 50) {
                this.lastMartinsAimSend = now;
                this.crossplayClient.sendMartinsAim(adx, adz);
              }
            }
          }
          if (this.pointerDown || this.keys['Space']) {
            this.castOrbFromInput();
          } else if (this.virtualAttackHeld) {
            this.castOrbAutoAim();
          }
        }
      } else {
        if (!deadLocked) {
          if (
            this.world.biel.character === 'martins' &&
            (this.world.biel.martinsUltTimer ?? 0) > 0 &&
            this.hasPointerAim
          ) {
            _raycaster.setFromCamera(_mouse, this.camera);
            if (_raycaster.ray.intersectPlane(_groundPlane, _aimPoint)) {
              const adx = _aimPoint.x - this.world.biel.x;
              const adz = _aimPoint.z - this.world.biel.z;
              if (Math.hypot(adx, adz) > 0.12) {
                this.world.updateMartinsRodaAim(adx, adz);
              }
            }
          }
          if (this.pointerDown || this.keys['Space']) {
            this.castOrbFromInput();
          } else if (this.virtualAttackHeld) {
            this.castOrbAutoAim();
          }
        }
        const preTickX = this.world.biel.x;
        const preTickZ = this.world.biel.z;
        this.world.tick(dt, mx, mz);
        if (this.activeSewer && !this.world.biel.inSewer) {
          this.exitSewer(true, true);
        }
        if (
          !this.world.biel.inSewer &&
          this.world.biel.z <= -192.0 &&
          this.world.biel.z >= -285.0 &&
          Math.abs(this.world.biel.x) <= 49.5
        ) {
          const [nxNpc, nzNpc] = resolveCityNpcCollisions(
            this.world.biel.x,
            this.world.biel.z,
            this.cityNpcs,
          );
          const [nxResolved, nzResolved] = resolveCityAndForestMovement(
            preTickX,
            preTickZ,
            nxNpc,
            nzNpc,
            resolveCityCollisions,
            this.world.zone4Unlocked,
          );
          this.world.biel.x = nxResolved;
          this.world.biel.z = nzResolved;
        }
        if (this.world.events.length > 0) {
          this.handleEvents(this.world.events);
        }
        if (now - this.lastHudSync >= 75) {
          this.lastHudSync = now;
          this.emitHud(this.world.getHudSnapshot());
        }
      }
    }

    this.syncEntities(dt);
    if (this.proPixelizerSettings.enabled && this.proPixelizer) {
      this.proPixelizer.render(
        this.scene,
        this.camera,
        this.proPixelizerSettings,
        this.getProPixelizerSnapConfig(),
      );
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.stepFrame();
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.exitBuildingInterior(true);
    this.exitSewer(true, true);
    this.clearCrossplay();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerup', this.onPointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (!m.geometry?.userData?.__sharedGlbAsset) {
          m.geometry?.dispose();
        }
        const disposeMat = (mat: THREE.Material) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map && !std.map.userData?.__sharedGlbAsset) std.map.dispose();
          if (std.normalMap && !std.normalMap.userData?.__sharedGlbAsset)
            std.normalMap.dispose();
          if (std.roughnessMap && !std.roughnessMap.userData?.__sharedGlbAsset)
            std.roughnessMap.dispose();
          if (std.emissiveMap && !std.emissiveMap.userData?.__sharedGlbAsset)
            std.emissiveMap.dispose();
          mat.dispose();
        };
        if (Array.isArray(m.material)) {
          m.material.forEach(disposeMat);
        } else if (m.material) {
          disposeMat(m.material);
        }
      }
    });
    this.pvaDebugger?.dispose();
    this.proPixelizer?.dispose();
    this.vfxEngine?.dispose();
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
