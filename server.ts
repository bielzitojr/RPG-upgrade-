import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

import type {
  ActiveBuff,
  BielAnnotationKind,
  BielAxiomZone,
  BielCorrelationKind,
  BielEnemyAnnotations,
  BielPortalPair,
  BielSkillCooldowns,
  BielSkillId,
  BielSkillRecastState,
  BielTemporalMark,
  CharacterId,
  ChestState,
  CityBuffId,
  DropKind,
  EnemyKind,
  EnemyProjectile,
  EnemyTelegraph,
  FrancisColossusState,
  GameEvent,
  MartinsStrikeForm,
  NpcId,
  PlatformKind,
  QuestStateMap,
  ReturnPoint,
  UpgradeKind,
  Upgrades,
  ZoneId,
} from './src/game/types.ts';
import {
  DAY_CYCLE_DURATION_SEC,
  DEFAULT_TIME_OF_DAY,
  evaluateDayNightCycle,
} from './src/game/dayNightCycle.ts';
import { areAllQuestsCompleted } from './src/game/quests.ts';
import {
  FOREST_ZONE_BOUNDS,
  getZoneFromCoords,
  resolveCityAndForestMovement,
  resolveSingleForestCollisions,
} from './src/game/forestZones.ts';
import {
  ALTAR_POS,
  ALTAR_RADIUS,
  CITY_ALTAR_POS,
  CITY_ALTAR_RADIUS,
  SEWER_BOUNDS,
  WORLD_CHEST_SPECS,
  pointHitsStaticObstacle,
  resolveCityCollisions,
  resolveSewerStaticCollisions,
  resolveTaigaLeapTrajectory,
  resolveZone1ActorObstacles,
  resolveZone2ActorObstacles,
  resolveZone3ActorObstacles,
} from './src/game/worldObstacles.ts';
import {
  BIEL_SKILL_META,
  BIEL_SKILL_ORDER,
  MAX_EQUIPPED_SKILLS,
  getEffectiveHeroSkillMeta,
  getHeroSkillMeta,
} from './src/game/bielSkills.ts';
import {
  BASE_DASH_COOLDOWN,
  CITY_BUFF_META,
  FRANCIS_COLOSSUS_DURATION,
  FRANCIS_EXHAUSTION_DURATION,
  FRANCIS_MAX_GRANITE_STACKS,
  FRANCIS_PASSIVE_ARMOR,
  FRANCIS_PASSIVE_HP_BONUS,
  MARTINS_CADENCE_DECAY_INTERVAL,
  MARTINS_CADENCE_HOLD_DURATION,
  MARTINS_CADENCE_WHIFF_HOLD,
  MARTINS_GUARD_COUNTER_WINDOW,
  MARTINS_GUARD_DURATION,
  MARTINS_MAX_CADENCE_STACKS,
  MARTINS_RODA_DURATION,
  MARTINS_RODA_STEP_INTERVAL,
  MARTINS_STEP_REACH_BONUS,
  MARTINS_STEP_REACH_DURATION,
  RETURN_SKILL_COOLDOWN,
  TAIGA_ESSENCE_BOSS_BONUS,
  TAIGA_ESSENCE_KILL,
  TAIGA_ESSENCE_MELEE,
  TAIGA_ESSENCE_RANGED,
  TAIGA_GUARD_DR,
  TAIGA_GUARD_DURATION,
  TAIGA_HUNT_MARK_DURATION,
  TAIGA_LEAP_DURATION,
  TAIGA_LEAP_KILL_MARK_DURATION,
  TAIGA_MAX_ESSENCE,
  TAIGA_PREDATOR_HASTE_DURATION,
  TAIGA_PREDATOR_HASTE_MULT,
  TAIGA_Q_RECAST_WINDOW,
  TAIGA_ROAR_STUN_DURATION,
  TAIGA_ROAR_WINDUP_DURATION,
  ZONE2_UNLOCK_COST,
  ZONE3_UNLOCK_COST,
  ZONE4_UNLOCK_COST,
  getBossHudTitle,
} from './src/game/rustEngineBridge.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

interface ServerPlayer {
  id: string;
  ws: WebSocket;
  name: string;
  character: CharacterId;
  platform: PlatformKind;
  x: number;
  z: number;
  yaw: number;
  moveX: number;
  moveZ: number;
  velX: number;
  velZ: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  speed: number;
  damage: number;
  fireRate: number;
  maxCarry: number;
  attackCooldown: number;
  castAnimTimer: number;
  hurtFlash: number;
  returnCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  dashVx: number;
  dashVz: number;
  bielSkillCooldowns: BielSkillCooldowns;
  unlockedSkills: BielSkillId[];
  equippedSkills: BielSkillId[];
  dodgeCooldown: number;
  invulnTimer: number;
  comboStep: number;
  comboResetTimer: number;
  reviveReady: boolean;
  auraTimer: number;
  summonTimer: number;
  gold: number;
  carriedDrops: DropKind[];
  upgrades: Upgrades;
  totalKills: number;
  quests: QuestStateMap;
  returnPoint: ReturnPoint;
  activeBuffs: ActiveBuff[];
  inSewer: boolean;
  preSewerPos: { x: number; z: number };
  portalCooldown?: number;
  francisGraniteStacks?: number;
  francisMountainSkinTimer?: number;
  francisMountainShield?: number;
  francisExhaustionTimer?: number;
  francisTectonicDash?: {
    timer: number;
    vx: number;
    vz: number;
    yaw: number;
    hitIds: number[];
    dmg: number;
  } | null;
  francisColossus?: FrancisColossusState | null;
  francisColossusDashHitIds?: number[];
  martinsCadenceStacks?: number;
  martinsCadenceTimer?: number;
  martinsLastStrikeForm?: MartinsStrikeForm;
  martinsStepReachBuffTimer?: number;
  martinsGuardTimer?: number;
  martinsGuardBlocked?: boolean;
  martinsGuardCounterTimer?: number;
  martinsCapoeira?: {
    nextStep: 2 | 3;
    timer: number;
    accelerated: boolean;
    yaw: number;
    hitCounts: Record<number, number>;
    bonusGranted: boolean;
    inSewer?: boolean;
  } | null;
  martinsRoda?: {
    timer: number;
    duration: number;
    stepTimer: number;
    stepIndex: number;
    empowered: boolean;
    yaw: number;
    targetDx: number;
    targetDz: number;
    inSewer?: boolean;
  } | null;
  taigaEssence?: number;
  taigaTigerForm?: boolean;
  taigaQRecastTimer?: number;
  taigaGuardTimer?: number;
  taigaGuardShield?: number;
  taigaGuardStoredEnergy?: number;
  taigaRoarWindupTimer?: number;
  taigaPredatorHasteTimer?: number;
  taigaFlameDash?: {
    timer: number;
    vx: number;
    vz: number;
    yaw: number;
    hitIds: number[];
    dmg: number;
    trailTimer: number;
    anyHit: boolean;
    inSewer?: boolean;
  } | null;
  taigaTigerQPending?: {
    timer: number;
    yaw: number;
    firstHitIds: number[];
    dmg: number;
    reach: number;
    inSewer?: boolean;
  } | null;
  taigaRoarPending?: {
    timer: number;
    duration: number;
    radius: number;
    dmg: number;
    durMult: number;
    inSewer?: boolean;
  } | null;
  taigaLeap?: {
    timer: number;
    duration: number;
    fromX: number;
    fromZ: number;
    toX: number;
    toZ: number;
    yaw: number;
    radius: number;
    dmg: number;
    castId: number;
    inSewer?: boolean;
  } | null;
  taigaPredatorExec?: {
    targetId: number;
    phase: 'pursuit' | 'slashes' | 'bite';
    timer: number;
    slashesLeft: number;
    slashTimer: number;
    dmg: number;
    yaw: number;
    durMult: number;
    inSewer?: boolean;
  } | null;
}

const BIEL_SKILL_BASE_COOLDOWNS: BielSkillCooldowns = {
  bolaDeFogo: BIEL_SKILL_META.bolaDeFogo.cooldown,
  estacaDeGelo: BIEL_SKILL_META.estacaDeGelo.cooldown,
  laminaDeAgua: BIEL_SKILL_META.laminaDeAgua.cooldown,
  chuvaDePedras: BIEL_SKILL_META.chuvaDePedras.cooldown,
};

const BIEL_SKILL_COSTS: Record<BielSkillId, number> = {
  bolaDeFogo: BIEL_SKILL_META.bolaDeFogo.cost,
  estacaDeGelo: BIEL_SKILL_META.estacaDeGelo.cost,
  laminaDeAgua: BIEL_SKILL_META.laminaDeAgua.cost,
  chuvaDePedras: BIEL_SKILL_META.chuvaDePedras.cost,
};

interface ServerOrb {
  id: number;
  ownerId: string;
  kind:
    | 'arcane'
    | 'dream'
    | 'fireball'
    | 'ice_spike'
    | 'water_blade'
    | 'melee_wave'
    | 'herbario_seed';
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  ttl: number;
  pierceLeft: number;
  ricochetLeft: number;
  hitIds: number[];
  extraRadius: number;
  explosionRadius?: number;
  slowDuration?: number;
  knockbackDist?: number;
  lifestealFlat?: number;
  inSewer?: boolean;
  stopsOnChampionOnly?: boolean;
  germinating?: boolean;
  germinationTimer?: number;
  germinationRadius?: number;
  portalEmpowered?: boolean;
  portalCrossed?: boolean;
}

interface ServerEnemy {
  id: number;
  kind: EnemyKind;
  isBoss: boolean;
  zone: ZoneId;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  contactDamage: number;
  attackTimer: number;
  hitFlash: number;
  homeX: number;
  homeZ: number;
  dotTimer?: number;
  dotDps?: number;
  dotOwnerId?: string;
  slowTimer?: number;
  rootTimer?: number;
  suspendTimer?: number;
  stunTimer?: number;
  taigaHuntMarkTimer?: number;
  taigaHuntMarkOwnerId?: string;
  portalCooldown?: number;
  bielAnnotations?: BielEnemyAnnotations;
  bielTemporalMark?: BielTemporalMark;
  inSewer?: boolean;
  customName?: string;
  phase?: 1 | 2;
  actionCooldown?: number;
  chargeTimer?: number;
  chargeVx?: number;
  chargeVz?: number;
  isNocturnal?: boolean;
  ascensionTier?: number;
}

interface ServerDrop {
  id: number;
  kind: DropKind;
  x: number;
  z: number;
  age: number;
  inSewer?: boolean;
}

type ServerEvent = GameEvent;

const CHAR_BASE: Record<
  CharacterId,
  { hp: number; speed: number; damage: number; fireRate: number; ranged: boolean }
> = {
  biel: { hp: 100, speed: 6.6, damage: 22, fireRate: 2.3, ranged: true },
  ariana: { hp: 95, speed: 6.8, damage: 23, fireRate: 2.15, ranged: true },
  ely: { hp: 105, speed: 7.1, damage: 25, fireRate: 2.6, ranged: false },
  martins: { hp: 120, speed: 6.7, damage: 28, fireRate: 2.5, ranged: false },
  francis: { hp: 135, speed: 6.3, damage: 36, fireRate: 1.65, ranged: false },
  anchie: { hp: 96, speed: 7.0, damage: 22, fireRate: 2.45, ranged: true },
  baldur: { hp: 145, speed: 6.2, damage: 34, fireRate: 1.75, ranged: false },
  harley: { hp: 112, speed: 7.0, damage: 27, fireRate: 2.55, ranged: false },
  sandra: { hp: 98, speed: 6.7, damage: 24, fireRate: 2.2, ranged: true },
  taiga: { hp: 118, speed: 7.2, damage: 26, fireRate: 2.65, ranged: false },
  teka: { hp: 100, speed: 7.35, damage: 23, fireRate: 2.85, ranged: false },
  theo: { hp: 102, speed: 6.75, damage: 24, fireRate: 2.25, ranged: true },
};

const DROP_GOLD: Record<DropKind, number> = {
  EssenciaVerde: 5,
  LascaQuartzo: 10,
  CristalEtereo: 22,
  NucleoArcano: 45,
};

const UPGRADE_FIELD_MAP: Record<UpgradeKind, keyof Upgrades> = {
  PoderArcano: 'poderArcano',
  Cadencia: 'cadencia',
  Precisao: 'precisao',
  DanoCritico: 'danoCritico',
  Perfuracao: 'perfuracao',
  AreaDeEfeito: 'areaDeEfeito',
  Alcance: 'alcance',
  Multidisparo: 'multidisparo',
  Ricochete: 'ricochete',
  DanoContinuo: 'danoContinuo',
  Agilidade: 'agilidade',
  Aceleracao: 'aceleracao',
  Esquiva: 'esquiva',
  VelocidadeDeAtaque: 'velocidadeDeAtaque',
  Impulso: 'impulso',
  Vitalidade: 'vitalidade',
  Regeneracao: 'regeneracao',
  Armadura: 'armadura',
  Resistencia: 'resistencia',
  Escudo: 'escudo',
  Tenacidade: 'tenacidade',
  Ressurgimento: 'ressurgimento',
  Sorte: 'sorte',
  Experiencia: 'experiencia',
  Ganancia: 'ganancia',
  Magnetismo: 'magnetismo',
  Descoberta: 'descoberta',
  Reciclagem: 'reciclagem',
  Mochila: 'mochila',
  Duracao: 'duracao',
  ReducaoDeRecarga: 'reducaoDeRecarga',
  Invocacao: 'invocacao',
  Aura: 'aura',
  Drenagem: 'drenagem',
  Explosao: 'explosao',
  Execucao: 'execucao',
};

const UPGRADE_BASE_COST: Record<UpgradeKind, number> = {
  PoderArcano: 35,
  Cadencia: 40,
  Precisao: 45,
  DanoCritico: 50,
  Perfuracao: 60,
  AreaDeEfeito: 45,
  Alcance: 40,
  Multidisparo: 65,
  Ricochete: 60,
  DanoContinuo: 45,
  Agilidade: 30,
  Aceleracao: 30,
  Esquiva: 50,
  VelocidadeDeAtaque: 45,
  Impulso: 40,
  Vitalidade: 35,
  Regeneracao: 35,
  Armadura: 45,
  Resistencia: 40,
  Escudo: 50,
  Tenacidade: 40,
  Ressurgimento: 120,
  Sorte: 45,
  Experiencia: 40,
  Ganancia: 45,
  Magnetismo: 30,
  Descoberta: 55,
  Reciclagem: 50,
  Mochila: 35,
  Duracao: 40,
  ReducaoDeRecarga: 45,
  Invocacao: 65,
  Aura: 50,
  Drenagem: 55,
  Explosao: 60,
  Execucao: 55,
};

function createInitialUpgrades(): Upgrades {
  return {
    poderArcano: 0,
    cadencia: 0,
    precisao: 0,
    danoCritico: 0,
    perfuracao: 0,
    areaDeEfeito: 0,
    alcance: 0,
    multidisparo: 0,
    ricochete: 0,
    danoContinuo: 0,
    agilidade: 0,
    aceleracao: 0,
    esquiva: 0,
    velocidadeDeAtaque: 0,
    impulso: 0,
    vitalidade: 0,
    regeneracao: 0,
    armadura: 0,
    resistencia: 0,
    escudo: 0,
    tenacidade: 0,
    ressurgimento: 0,
    sorte: 0,
    experiencia: 0,
    ganancia: 0,
    magnetismo: 0,
    descoberta: 0,
    reciclagem: 0,
    mochila: 0,
    duracao: 0,
    reducaoDeRecarga: 0,
    invocacao: 0,
    aura: 0,
    drenagem: 0,
    explosao: 0,
    execucao: 0,
  };
}

const NPC_INTERACT_RADIUS = 3.6;

const NPC_QUESTS: Record<
  NpcId,
  {
    zone: ZoneId;
    x: number;
    z: number;
    title: string;
    targetKills: number;
    rewardGold: number;
    extraTitle: string;
    extraTargetKills: number;
    extraRewardGold: number;
  }
> = {
  npc_p1: {
    zone: 1,
    x: 11.5,
    z: 11.5,
    title: 'Praga na Clareira',
    targetKills: 4,
    rewardGold: 90,
    extraTitle: 'Expurgo Pós-Titã',
    extraTargetKills: 6,
    extraRewardGold: 180,
  },
  npc_p2: {
    zone: 2,
    x: -12.5,
    z: -33.5,
    title: 'Ecos das Ruínas',
    targetKills: 5,
    rewardGold: 220,
    extraTitle: 'Fragmentos do Soberano',
    extraTargetKills: 8,
    extraRewardGold: 420,
  },
  npc_p3: {
    zone: 3,
    x: 13.0,
    z: -101.5,
    title: 'Expurgo Abissal',
    targetKills: 6,
    rewardGold: 450,
    extraTitle: 'Purificação da Cidadela',
    extraTargetKills: 10,
    extraRewardGold: 850,
  },
};

function createInitialQuests(): QuestStateMap {
  return {
    npc_p1: {
      status: 'available',
      progress: 0,
      extraStatus: 'available',
      extraProgress: 0,
    },
    npc_p2: {
      status: 'available',
      progress: 0,
      extraStatus: 'available',
      extraProgress: 0,
    },
    npc_p3: {
      status: 'available',
      progress: 0,
      extraStatus: 'available',
      extraProgress: 0,
    },
  };
}

class CrossplayRoom {
  public code: string;
  public players = new Map<string, ServerPlayer>();
  public orbs: ServerOrb[] = [];
  public enemies: ServerEnemy[] = [];
  public enemyTelegraphs: EnemyTelegraph[] = [];
  public enemyProjectiles: EnemyProjectile[] = [];
  public drops: ServerDrop[] = [];
  public chests: ChestState[] = [];
  public zone1BossDefeated = false;
  public zone2BossDefeated = false;
  public zone3BossDefeated = false;
  public zone2Unlocked = false;
  public zone3Unlocked = false;
  public zone4Unlocked = false;
  public worldTimeOfDay = DEFAULT_TIME_OF_DAY;
  public isNight = false;
  public endgameBossTier = 0;
  public pendingEvents: ServerEvent[] = [];
  public bielPortals: BielPortalPair[] = [];
  public bielAxiomZones: BielAxiomZone[] = [];
  public taigaFireZones: Array<{
    id: number;
    ownerId: string;
    x: number;
    z: number;
    radius: number;
    remaining: number;
    tickTimer: number;
    dps: number;
    inSewer?: boolean;
  }> = [];
  private taigaHitMarks = new Map<number, Map<string, number>>();
  private taigaLeapMarks = new Map<number, { ownerId: string; ttl: number; castId: number }>();
  private taigaRefundedLeapCastIds = new Set<number>();

  private nextId = 1;
  private spawnTimerZ1 = 0;
  private spawnTimerZ2 = 0;
  private spawnTimerZ3 = 0;
  private spawnTimerZ5 = 0;
  private spawnTimerZ6 = 0;
  private spawnTimerZ7 = 0;
  private spawnTimerSewer = 0;
  private nocturnalSpawnTimer = 0;
  private bossTimerZ1 = 0;
  private bossTimerZ2 = 0;
  private bossTimerZ3 = 0;
  private bossTimerZ5 = 0;
  private bossTimerZ6 = 0;
  private bossTimerZ7 = 0;
  private bossTimerSewer = 0;
  private stoneRainZones: Array<{
    ownerId: string;
    x: number;
    z: number;
    radius: number;
    damagePerWave: number;
    wavesLeft: number;
    waveTimer: number;
    waveInterval: number;
    inSewer?: boolean;
    lifestealFlat?: number;
  }> = [];
  private rngState = 0x5eedb1e1;

  constructor(code: string) {
    this.code = code;
    this.chests = WORLD_CHEST_SPECS.map((spec) => ({
      id: spec.id,
      zone: spec.zone,
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw,
      tier: spec.tier,
      cooldown: 0,
      maxCooldown: 65,
      inSewer: Boolean(spec.inSewer),
    }));
    for (let i = 0; i < 6; i++) this.spawnEnemy(1);
    this.spawnBoss(1);
    for (let i = 0; i < 8; i++) this.spawnEnemy(2);
    this.spawnBoss(2);
    for (let i = 0; i < 11; i++) this.spawnEnemy(3);
    this.spawnBoss(3);
    for (let i = 0; i < 5; i++) this.spawnEnemy(5);
    this.spawnBoss(5);
    for (let i = 0; i < 6; i++) this.spawnEnemy(6);
    this.spawnBoss(6);
    for (let i = 0; i < 5; i++) this.spawnEnemy(7);
    this.spawnBoss(7);
    for (let i = 0; i < 4; i++) this.spawnSewerEnemy();
    this.spawnSewerBoss();
  }

  private getZoneFromCoords(x: number, z: number): ZoneId {
    return getZoneFromCoords(x, z);
  }

  private nextRand(): number {
    let x = this.rngState >>> 0;
    x ^= (x << 13) >>> 0;
    x ^= x >>> 17;
    x ^= (x << 5) >>> 0;
    this.rngState = x >>> 0;
    return this.rngState / 0xffffffff;
  }

  private allocId(): number {
    const id = this.nextId;
    this.nextId += 1;
    return id;
  }

  public addPlayer(
    id: string,
    ws: WebSocket,
    name: string,
    platform: PlatformKind,
    character: CharacterId,
  ): ServerPlayer {
    const base = CHAR_BASE[character];
    const initialMaxHp =
      base.hp + (character === 'francis' ? FRANCIS_PASSIVE_HP_BONUS : 0);
    const offset = (this.players.size % 4) * 1.4 - 2.0;
    const player: ServerPlayer = {
      id,
      ws,
      name,
      character,
      platform,
      x: -10.0 + offset,
      z: 10.0,
      yaw: 0,
      moveX: 0,
      moveZ: 0,
      velX: 0,
      velZ: 0,
      hp: initialMaxHp,
      maxHp: initialMaxHp,
      shield: 0,
      maxShield: 0,
      shieldRegenDelay: 0,
      speed: base.speed,
      damage: base.damage,
      fireRate: base.fireRate,
      maxCarry: 5,
      attackCooldown: 0,
      castAnimTimer: 0,
      hurtFlash: 0,
      returnCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVz: 0,
      bielSkillCooldowns: {
        bolaDeFogo: 0,
        estacaDeGelo: 0,
        laminaDeAgua: 0,
        chuvaDePedras: 0,
      },
      unlockedSkills: [],
      equippedSkills: [],
      dodgeCooldown: 0,
      invulnTimer: 0,
      comboStep: 0,
      comboResetTimer: 0,
      reviveReady: false,
      auraTimer: 0,
      summonTimer: 0,
      gold: 0,
      carriedDrops: [],
      upgrades: createInitialUpgrades(),
      totalKills: 0,
      quests: createInitialQuests(),
      returnPoint: 'clareira',
      activeBuffs: [],
      inSewer: false,
      preSewerPos: { x: 8.6, z: -206.6 },
      portalCooldown: 0,
      francisGraniteStacks: 0,
      francisMountainSkinTimer: 0,
      francisMountainShield: 0,
      francisExhaustionTimer: 0,
      francisTectonicDash: null,
      francisColossus: null,
      francisColossusDashHitIds: [],
      martinsCadenceStacks: 0,
      martinsCadenceTimer: 0,
      martinsLastStrikeForm: 'soco',
      martinsStepReachBuffTimer: 0,
      martinsGuardTimer: 0,
      martinsGuardBlocked: false,
      martinsGuardCounterTimer: 0,
      martinsCapoeira: null,
      martinsRoda: null,
      taigaEssence: 0,
      taigaTigerForm: false,
      taigaQRecastTimer: 0,
      taigaGuardTimer: 0,
      taigaGuardShield: 0,
      taigaGuardStoredEnergy: 0,
      taigaRoarWindupTimer: 0,
      taigaPredatorHasteTimer: 0,
      taigaFlameDash: null,
      taigaTigerQPending: null,
      taigaRoarPending: null,
      taigaLeap: null,
      taigaPredatorExec: null,
    };
    this.players.set(id, player);
    this.pendingEvents.push({
      type: 'PlayerJoined',
      name,
      platform,
      character,
    });
    return player;
  }

  public removePlayer(id: string): void {
    const p = this.players.get(id);
    if (!p) return;
    this.players.delete(id);
    this.bielPortals = this.bielPortals.filter((portal) => portal.ownerId !== id);
    this.bielAxiomZones = this.bielAxiomZones.filter((zone) => zone.ownerId !== id);
    this.taigaFireZones = this.taigaFireZones.filter((fz) => fz.ownerId !== id);
    for (const [eid, markMap] of Array.from(this.taigaHitMarks.entries())) {
      markMap.delete(id);
      if (markMap.size === 0) this.taigaHitMarks.delete(eid);
    }
    for (const [eid, info] of Array.from(this.taigaLeapMarks.entries())) {
      if (info.ownerId === id) this.taigaLeapMarks.delete(eid);
    }
    for (const enemy of this.enemies) {
      if (enemy.bielTemporalMark?.ownerId === id) {
        delete enemy.bielTemporalMark;
      }
      if (enemy.taigaHuntMarkOwnerId === id) {
        delete enemy.taigaHuntMarkTimer;
        delete enemy.taigaHuntMarkOwnerId;
      }
    }
    this.pendingEvents.push({ type: 'PlayerLeft', name: p.name });
  }

  private hasBuff(p: ServerPlayer, id: CityBuffId): boolean {
    return p.activeBuffs.some((b) => b.id === id && b.remaining > 0);
  }

  private getEffectiveDamage(p: ServerPlayer): number {
    return p.damage * (this.hasBuff(p, 'taverna') ? 1.15 : 1.0);
  }

  private clearMartinsTransientStates(p: ServerPlayer, resetStacks = false): void {
    p.martinsCapoeira = null;
    p.martinsRoda = null;
    p.martinsGuardTimer = 0;
    p.martinsGuardBlocked = false;
    p.martinsGuardCounterTimer = 0;
    p.martinsStepReachBuffTimer = 0;
    if (resetStacks) {
      p.martinsCadenceStacks = 0;
      p.martinsCadenceTimer = 0;
      p.martinsLastStrikeForm = 'soco';
    }
  }

  private clearTaigaTransientStates(p: ServerPlayer, resetTransformation = false): void {
    p.taigaFlameDash = null;
    p.taigaTigerQPending = null;
    p.taigaRoarPending = null;
    p.taigaLeap = null;
    p.taigaPredatorExec = null;
    p.taigaQRecastTimer = 0;
    p.taigaGuardTimer = 0;
    p.taigaGuardShield = 0;
    p.taigaGuardStoredEnergy = 0;
    p.taigaRoarWindupTimer = 0;
    p.taigaPredatorHasteTimer = 0;
    if (resetTransformation) {
      p.taigaEssence = 0;
      p.taigaTigerForm = false;
      this.taigaFireZones = this.taigaFireZones.filter((fz) => fz.ownerId !== p.id);
      for (const [eid, markMap] of Array.from(this.taigaHitMarks.entries())) {
        markMap.delete(p.id);
        if (markMap.size === 0) this.taigaHitMarks.delete(eid);
      }
      for (const [eid, info] of Array.from(this.taigaLeapMarks.entries())) {
        if (info.ownerId === p.id) this.taigaLeapMarks.delete(eid);
      }
    }
  }

  private getEffectiveSpeed(p: ServerPlayer): number {
    const base =
      p.speed *
      (1 + Math.min(0.25, p.upgrades.aceleracao * 0.02)) *
      (this.hasBuff(p, 'taverna') ? 1.12 : 1.0);
    if (
      p.character === 'francis' &&
      !p.francisColossus?.active &&
      (p.francisMountainSkinTimer ?? 0) > 0
    ) {
      return Math.max(base * 0.85, base);
    }
    if (p.character === 'martins' && p.martinsRoda) {
      return base * 1.15;
    }
    if (p.character === 'martins' && (p.martinsGuardTimer ?? 0) > 0) {
      return base * 0.86;
    }
    if (p.character === 'taiga') {
      if ((p.taigaRoarWindupTimer ?? 0) > 0) {
        return base * 0.78;
      }
      if ((p.taigaPredatorHasteTimer ?? 0) > 0) {
        return base * TAIGA_PREDATOR_HASTE_MULT;
      }
    }
    return base;
  }

  private getColossusEffectiveSpeed(p: ServerPlayer): number {
    const base = Math.max(5.2, this.getEffectiveSpeed(p) * 0.94);
    const col = p.francisColossus;
    if (col?.active && (col.fortalezaTimer ?? 0) > 0) {
      return base * 0.7;
    }
    return base;
  }

  private constrainActorPosition(
    prevX: number,
    prevZ: number,
    nextX: number,
    nextZ: number,
    inSewer = false,
  ): [number, number] {
    return this.constrainPosition(nextX, nextZ, prevZ, prevX, inSewer);
  }

  private triggerFrancisMountainShatter(p: ServerPlayer): void {
    const areaMult = (1 + p.upgrades.areaDeEfeito * 0.12) * 1.15;
    const radius = 4.2 * areaMult;
    const baseDmg = this.getEffectiveDamage(p) * 0.65 + p.maxHp * 0.06;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
      if (Math.hypot(enemy.x - p.x, enemy.z - p.z) <= radius + enemy.radius) {
        const wasAlive = enemy.hp > 0;
        const dealt = this.computeHitDamage(p, enemy, baseDmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(p, dealt);
        this.creditOwnerKill(p, enemy, wasAlive);
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }
    this.pendingEvents.push({
      type: 'FrancisMountainSkinShatter',
      x: p.x,
      z: p.z,
      radius,
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  private triggerColossusQuake(
    p: ServerPlayer,
    cx: number,
    cz: number,
    radius: number,
    dmg: number,
    inSewer: boolean,
  ): void {
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(inSewer)) continue;
      if (Math.hypot(enemy.x - cx, enemy.z - cz) <= radius + enemy.radius) {
        const wasAlive = enemy.hp > 0;
        const dealt = this.computeHitDamage(p, enemy, dmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.5);
        this.creditOwnerKill(p, enemy, wasAlive);
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }
    this.pendingEvents.push({
      type: 'FrancisColossusQuake',
      x: cx,
      z: cz,
      radius,
      playerId: p.id,
      inSewer,
    });
  }

  private recallFrancisColossus(
    p: ServerPlayer,
    colossusDestroyed: boolean,
    silent = false,
  ): void {
    const col = p.francisColossus;
    if (!col || !col.active) return;

    const baseProfileHp = CHAR_BASE.francis.hp;
    const restoredMaxHp =
      baseProfileHp + FRANCIS_PASSIVE_HP_BONUS + p.upgrades.vitalidade * 20;
    const anchoredRatio = Math.max(
      0.05,
      Math.min(1, p.hp / Math.max(1, p.maxHp)),
    );
    p.maxHp = restoredMaxHp;
    p.hp = Math.max(
      1,
      Math.min(restoredMaxHp, Math.round(restoredMaxHp * anchoredRatio)),
    );

    if (colossusDestroyed) {
      p.francisExhaustionTimer = FRANCIS_EXHAUSTION_DURATION;
    }

    const cdrScale = this.getEffectiveCdrScale(p);
    p.bielSkillCooldowns.chuvaDePedras = Number(
      (getHeroSkillMeta('francis', 'chuvaDePedras').cooldown * cdrScale).toFixed(1),
    );

    const fromX = col.x;
    const fromZ = col.z;
    p.francisColossus = null;
    p.francisColossusDashHitIds = [];

    if (!silent) {
      this.pendingEvents.push({
        type: 'FrancisColossusReturn',
        fromX,
        fromZ,
        toX: p.x,
        toZ: p.z,
        exhausted: colossusDestroyed,
        playerId: p.id,
        inSewer: p.inSewer,
      });
    }
  }

  private getEffectiveCdrScale(p: ServerPlayer): number {
    const baseCdr = Math.max(
      0.35,
      Math.pow(0.92, p.upgrades.reducaoDeRecarga),
    );
    return this.hasBuff(p, 'arcano') ? Math.max(0.28, baseCdr * 0.8) : baseCdr;
  }

  private getEffectiveFireRate(p: ServerPlayer): number {
    const intervalMult = Math.max(
      0.25,
      Math.pow(0.93, p.upgrades.velocidadeDeAtaque),
    );
    const cadenceBonus =
      p.character === 'martins'
        ? 1 + (p.martinsCadenceStacks ?? 0) * 0.08
        : 1;
    return (p.fireRate * cadenceBonus) / intervalMult;
  }

  private getOrbSpeedMultiplier(p: ServerPlayer): number {
    return 1 + p.upgrades.velocidadeDeAtaque * 0.08;
  }

  private getDoubleStrikeChance(p: ServerPlayer): number {
    return Math.min(0.6, p.upgrades.cadencia * 0.07);
  }

  private getDashMaxCooldown(p: ServerPlayer): number {
    const impulseScale = Math.max(
      0.32,
      Math.pow(0.88, p.upgrades.impulso),
    );
    return Number(
      Math.max(
        0.75,
        BASE_DASH_COOLDOWN * impulseScale * this.getEffectiveCdrScale(p),
      ).toFixed(2),
    );
  }

  private getReturnMaxCooldown(p: ServerPlayer): number {
    return RETURN_SKILL_COOLDOWN * this.getEffectiveCdrScale(p);
  }

  private getGoldMultiplier(p: ServerPlayer): number {
    return (
      1 +
      p.upgrades.ganancia * 0.12 +
      p.upgrades.experiencia * 0.03 +
      (this.hasBuff(p, 'fonte') ? 0.25 : 0)
    );
  }

  private computeHitDamage(
    p: ServerPlayer,
    enemy: ServerEnemy,
    baseDamage: number,
  ): number {
    const u = p.upgrades;
    let dmg = baseDamage * (1 + u.experiencia * 0.03);
    if (enemy.maxHp > 0 && enemy.hp / enemy.maxHp <= 0.35 && u.execucao > 0) {
      dmg *= 1 + u.execucao * 0.15;
    }
    const critChance = Math.min(
      0.85,
      u.precisao * 0.05 + (this.hasBuff(p, 'arcano') ? 0.12 : 0),
    );
    if (critChance > 0 && this.nextRand() < critChance) {
      dmg *= 1.5 + u.danoCritico * 0.2;
    }
    return dmg;
  }

  private applyLifesteal(p: ServerPlayer, dealtDamage: number): void {
    if (p.upgrades.drenagem <= 0 || dealtDamage <= 0) return;
    const ratio = Math.min(0.45, p.upgrades.drenagem * 0.03);
    p.hp = Math.min(p.maxHp, p.hp + dealtDamage * ratio);
  }

  private applyEnemyDot(p: ServerPlayer, enemy: ServerEnemy): void {
    if (p.upgrades.danoContinuo <= 0) return;
    const dur = 3.0 * (1 + p.upgrades.duracao * 0.12);
    const dps =
      (4 + p.upgrades.danoContinuo * 4.5) * (1 + p.upgrades.poderArcano * 0.08);
    enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, dur);
    enemy.dotDps = Math.max(enemy.dotDps ?? 0, dps);
    enemy.dotOwnerId = p.id;
  }

  private upgradeDropTier(kind: DropKind): DropKind {
    if (kind === 'EssenciaVerde') return 'LascaQuartzo';
    if (kind === 'LascaQuartzo') return 'CristalEtereo';
    return 'NucleoArcano';
  }

  public performDash(playerId: string, dirX = 0, dirZ = 0): void {
    const p = this.players.get(playerId);
    if (!p || p.dashCooldown > 0) return;
    if (
      p.francisColossus?.active ||
      p.francisTectonicDash ||
      p.taigaFlameDash ||
      p.taigaLeap ||
      p.taigaPredatorExec
    ) {
      return;
    }
    const u = p.upgrades;
    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.001 ? dirX / len : Math.sin(p.yaw);
    const nz = len > 0.001 ? dirZ / len : Math.cos(p.yaw);
    const yaw = Math.atan2(nx, nz);

    p.yaw = yaw;
    const dashSpeed =
      this.getEffectiveSpeed(p) * (2.6 + Math.min(1.3, u.impulso * 0.14));
    p.dashTimer = 0.22;
    p.dashVx = nx * dashSpeed;
    p.dashVz = nz * dashSpeed;
    p.dashCooldown = this.getDashMaxCooldown(p);
    p.invulnTimer = Math.max(
      p.invulnTimer,
      Math.min(0.85, 0.28 + u.esquiva * 0.05),
    );
    this.pendingEvents.push({
      type: 'HeroDash',
      character: p.character,
      x: p.x,
      z: p.z,
      yaw,
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  public enterSewer(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || p.inSewer) return;
    if (Math.hypot(p.x - 8.6, p.z - -206.6) > 4.6) return;
    if (p.francisColossus?.active) {
      this.recallFrancisColossus(p, false, true);
    }
    p.francisTectonicDash = null;
    this.clearMartinsTransientStates(p);
    this.clearTaigaTransientStates(p);
    p.preSewerPos = { x: p.x, z: p.z };
    p.inSewer = true;
    p.x = SEWER_BOUNDS.spawnX;
    p.z = SEWER_BOUNDS.spawnZ;
    p.yaw = SEWER_BOUNDS.spawnYaw;
    p.velX = 0;
    p.velZ = 0;
    p.dashTimer = 0;
  }

  public exitSewer(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || !p.inSewer) return;
    if (
      Math.hypot(
        p.x - SEWER_BOUNDS.exitLadderX,
        p.z - SEWER_BOUNDS.exitLadderZ,
      ) > 4.6
    ) {
      return;
    }
    if (p.francisColossus?.active) {
      this.recallFrancisColossus(p, false, true);
    }
    p.francisTectonicDash = null;
    this.clearMartinsTransientStates(p);
    this.clearTaigaTransientStates(p);
    p.inSewer = false;
    const [cx, cz] = resolveCityCollisions(p.preSewerPos.x, p.preSewerPos.z);
    p.x = cx;
    p.z = cz;
    p.yaw = 0;
    p.velX = 0;
    p.velZ = 0;
    p.dashTimer = 0;
  }

  public openChest(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p) return;
    let best: ChestState | null = null;
    let bestDist = 2.85;
    for (const chest of this.chests) {
      if (chest.cooldown > 0) continue;
      if (Boolean(chest.inSewer) !== Boolean(p.inSewer)) continue;
      const d = Math.hypot(p.x - chest.x, p.z - chest.z);
      if (d <= bestDist) {
        bestDist = d;
        best = chest;
      }
    }
    if (!best) return;

    const u = p.upgrades;
    const respawnSec = Math.max(25, 65 - u.descoberta * 3.5);
    best.maxCooldown = respawnSec;
    best.cooldown = respawnSec;

    const baseGold = best.tier === 1 ? 24 : best.tier === 2 ? 52 : 95;
    const goldEarned = Math.round(
      baseGold * (1 + u.descoberta * 0.2) * this.getGoldMultiplier(p),
    );
    p.gold += goldEarned;

    const luckBonus = this.hasBuff(p, 'fonte') ? 0.15 : 0;
    const extraDropChance = Math.min(0.85, u.descoberta * 0.14 + luckBonus);
    const dropsCount =
      1 + (u.descoberta >= 2 ? 1 : 0) + (this.nextRand() < extraDropChance ? 1 : 0);
    const baseKind: DropKind =
      best.tier === 1
        ? 'EssenciaVerde'
        : best.tier === 2
          ? 'LascaQuartzo'
          : 'CristalEtereo';
    const upgradeChance = Math.min(
      0.85,
      u.descoberta * 0.08 + u.sorte * 0.08 + luckBonus,
    );

    for (let i = 0; i < dropsCount; i++) {
      let kind: DropKind = baseKind;
      if (this.nextRand() < upgradeChance) {
        kind = this.upgradeDropTier(kind);
      }
      const ang = (i / Math.max(1, dropsCount)) * Math.PI * 2 + 0.4;
      this.drops.push({
        id: this.allocId(),
        kind,
        x: best.x + Math.cos(ang) * 0.95,
        z: best.z + Math.sin(ang) * 0.95,
        age: 0,
        inSewer: best.inSewer,
      });
    }

    this.pendingEvents.push({
      type: 'ChestOpened',
      chestId: best.id,
      x: best.x,
      z: best.z,
      goldEarned,
      dropsCount,
      playerId: p.id,
      inSewer: best.inSewer,
    });
  }

  public performAttack(playerId: string, dirX: number, dirZ: number): void {
    const p = this.players.get(playerId);
    if (!p || p.attackCooldown > 0) return;
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.001) return;

    const u = p.upgrades;
    const nx = dirX / len;
    const nz = dirZ / len;
    const yaw = Math.atan2(nx, nz);

    const activeCol = p.francisColossus;
    if (p.character === 'francis' && activeCol?.active) {
      activeCol.yaw = yaw;
      p.attackCooldown = Math.max(
        0.45,
        1 / Math.max(0.65, this.getEffectiveFireRate(p)),
      );
      const nextColStep = (((activeCol.comboStep ?? 0) % 2) + 1) as 1 | 2;
      activeCol.comboStep = nextColStep;
      activeCol.castAnimTimer = 0.28;
      activeCol.castSkillKind = null;
      activeCol.castAnimDuration = 0.28;

      const reach = 4.05 * (1 + u.alcance * 0.08) * (1 + u.areaDeEfeito * 0.08);
      const colDmg =
        (this.getEffectiveDamage(p) * 1.32 + activeCol.maxHp * 0.04) *
        (nextColStep === 2 ? 1.18 : 1.0);
      const minDot = Math.max(-0.35, 0.0 - u.areaDeEfeito * 0.05);
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(activeCol.inSewer)) continue;
        const dx = enemy.x - activeCol.x;
        const dz = enemy.z - activeCol.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= reach + enemy.radius) {
          const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
          if (dot >= minDot) {
            const wasAlive = enemy.hp > 0;
            const dealt = this.computeHitDamage(p, enemy, colDmg);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyEnemyDot(p, enemy);
            const kb = enemy.isBoss ? 0.55 : 1.85;
            enemy.x += nx * kb;
            enemy.z += nz * kb;
            this.creditOwnerKill(p, enemy, wasAlive);
            this.pendingEvents.push({
              type: 'EnemyHit',
              x: enemy.x,
              z: enemy.z,
              inSewer: enemy.inSewer,
            });
          }
        }
      }
      this.pendingEvents.push({
        type: 'FrancisColossusPunch',
        x: activeCol.x,
        z: activeCol.z,
        yaw,
        comboStep: nextColStep,
        isQuake: false,
        radius: reach,
        playerId: p.id,
        inSewer: activeCol.inSewer,
      });
      return;
    }

    p.yaw = yaw;
    p.attackCooldown = 1 / this.getEffectiveFireRate(p);
    p.castAnimTimer = 0.22;

    const isFrancis = p.character === 'francis';
    const francisMaxHpBonus = isFrancis ? p.maxHp * 0.045 : 0;
    const baseDmg = this.getEffectiveDamage(p) + francisMaxHpBonus;
    const multiScore = u.multidisparo * 0.14;
    const extraCount =
      Math.floor(multiScore) + (this.nextRand() < (multiScore % 1) ? 1 : 0);
    const rangeMult = 1 + u.alcance * 0.12;
    const durMult = 1 + u.duracao * 0.12;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const orbSpeedScale = this.getOrbSpeedMultiplier(p);
    const doubleStrike =
      u.cadencia > 0 && this.nextRand() < this.getDoubleStrikeChance(p);

    let comboStep: 1 | 2 | 3 | undefined;
    let meleeReach: number | undefined;
    let meleeArc: number | undefined;

    if (CHAR_BASE[p.character].ranged) {
      const isDream = p.character === 'ariana';
      const isBielInk = p.character === 'biel';
      const orbSpeed = (isDream ? 16.5 : 18.0) * orbSpeedScale;
      const baseTtl = (isDream ? 0.54 : 0.42) * rangeMult * durMult;
      const extraR = (isDream ? 0.62 : 0.48) * areaMult;
      const totalShots = 1 + extraCount;

      for (let i = 0; i < totalShots; i++) {
        const offsetIdx = i - (totalShots - 1) / 2;
        const shotYaw = yaw + offsetIdx * 0.16;
        const sx = Math.sin(shotYaw);
        const sz = Math.cos(shotYaw);
        this.orbs.push({
          id: this.allocId(),
          ownerId: p.id,
          kind: isDream ? 'dream' : 'arcane',
          x: p.x + sx * 0.9,
          y: 1.15,
          z: p.z + sz * 0.9,
          vx: sx * orbSpeed,
          vz: sz * orbSpeed,
          damage: baseDmg,
          ttl: baseTtl,
          pierceLeft: u.perfuracao,
          ricochetLeft: u.ricochete,
          hitIds: [],
          extraRadius: extraR,
          inSewer: p.inSewer,
        });
      }
      if (doubleStrike) {
        this.orbs.push({
          id: this.allocId(),
          ownerId: p.id,
          kind: isDream ? 'dream' : 'arcane',
          x: p.x + nx * 1.45,
          y: 1.15,
          z: p.z + nz * 1.45,
          vx: nx * orbSpeed * 1.05,
          vz: nz * orbSpeed * 1.05,
          damage: baseDmg * 0.65,
          ttl: baseTtl,
          pierceLeft: u.perfuracao,
          ricochetLeft: u.ricochete,
          hitIds: [],
          extraRadius: extraR * 0.92,
          inSewer: p.inSewer,
        });
      }
      void isBielInk;
    } else {
      const nextStep = (((p.comboStep ?? 0) % 3) + 1) as 1 | 2 | 3;
      p.comboStep = nextStep;
      p.comboResetTimer = Math.max(
        1.15,
        (1 / Math.max(0.5, this.getEffectiveFireRate(p))) * 2.2,
      );
      comboStep = nextStep;

      const comboDmgMult =
        nextStep === 3 ? 1.45 : nextStep === 2 ? 1.12 : 1.0;
      const comboReachMult =
        nextStep === 3 ? 1.25 : nextStep === 2 ? 1.06 : 1.0;
      const comboArcBonus =
        nextStep === 3 ? 0.18 : nextStep === 2 ? 0.05 : 0;

      const isBaldur = p.character === 'baldur';
      const isMartins = p.character === 'martins';
      const isTaiga = p.character === 'taiga';
      const isTaigaTiger = isTaiga && Boolean(p.taigaTigerForm);
      const martinsReachBonus =
        isMartins && (p.martinsStepReachBuffTimer ?? 0) > 0
          ? MARTINS_STEP_REACH_BONUS
          : 0;
      if (isMartins && martinsReachBonus > 0) {
        p.martinsStepReachBuffTimer = 0;
      }
      const martinsPrevForm: MartinsStrikeForm = p.martinsLastStrikeForm ?? 'soco';
      const martinsEmpoweredReady =
        isMartins && (p.martinsCadenceStacks ?? 0) >= MARTINS_MAX_CADENCE_STACKS;

      const reach =
        ((isFrancis
          ? 3.55
          : isBaldur
            ? 3.35
            : isMartins
              ? 3.05
              : isTaiga
                ? isTaigaTiger
                  ? 3.25
                  : 3.45
                : 3.15) *
          (1 + u.alcance * 0.1) *
          (1 + u.areaDeEfeito * 0.08) *
          comboReachMult) +
        martinsReachBonus;
      const knockback =
        (isFrancis ? 1.35 : isBaldur ? 1.25 : isMartins ? 1.05 : isTaiga ? 0.55 : 0.45) *
        (nextStep === 3 ? 1.45 : nextStep === 2 ? 1.1 : 1.0) *
        (martinsEmpoweredReady ? 1.25 : 1.0);
      const minDot = Math.max(
        -0.55,
        (isFrancis ? -0.05 : isTaiga && !isTaigaTiger ? -0.15 : isBaldur ? 0.05 : 0.15) -
          u.areaDeEfeito * 0.06 -
          comboArcBonus,
      );
      meleeReach = Number(reach.toFixed(2));
      meleeArc = Number((Math.acos(Math.max(-1, Math.min(1, minDot))) * 2).toFixed(3));

      const graniteReady =
        isFrancis && (p.francisGraniteStacks ?? 0) >= FRANCIS_MAX_GRANITE_STACKS;
      let graniteConsumed = false;

      const runMeleePass = (dmgScale: number): number => {
        let passHits = 0;
        for (const enemy of this.enemies) {
          if (Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          const dx = enemy.x - p.x;
          const dz = enemy.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= reach + enemy.radius) {
            const dot =
              dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
            if (dot >= minDot) {
              const wasAlive = enemy.hp > 0;
              let rawHitDmg = baseDmg * comboDmgMult * dmgScale;
              if (isTaigaTiger && (enemy.taigaHuntMarkTimer ?? 0) > 0) {
                enemy.taigaHuntMarkTimer = 0;
                enemy.taigaHuntMarkOwnerId = undefined;
                rawHitDmg += baseDmg * 0.55 + Math.min(baseDmg * 2.2, enemy.maxHp * 0.04);
                const procMarkHeal = Math.max(10, Math.round(p.maxHp * 0.07));
                p.hp = Math.min(p.maxHp, p.hp + procMarkHeal);
                this.pendingEvents.push({
                  type: 'TaigaHuntMarkProc',
                  x: enemy.x,
                  z: enemy.z,
                  heal: procMarkHeal,
                  playerId: p.id,
                  inSewer: enemy.inSewer,
                });
              }
              const dealt = this.computeHitDamage(p, enemy, rawHitDmg);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.applyEnemyDot(p, enemy);
              if (isTaiga) {
                this.recordTaigaEnemyDamage(
                  p,
                  enemy,
                  TAIGA_ESSENCE_MELEE + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
                );
              }
              const kbScale = enemy.isBoss ? 0.35 : 1.0;
              enemy.x += nx * knockback * kbScale;
              enemy.z += nz * knockback * kbScale;
              passHits += 1;
              this.creditOwnerKill(p, enemy, wasAlive);
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
        }
        return passHits;
      };
      let hits = runMeleePass(martinsEmpoweredReady ? 1.55 : 1.0);
      if (doubleStrike) {
        hits += runMeleePass(martinsEmpoweredReady ? 0.85 : 0.6);
      }
      if (isMartins) {
        const nextForm: MartinsStrikeForm =
          nextStep === 1 ? 'soco' : nextStep === 2 ? 'cotovelada' : 'chute';
        if (martinsEmpoweredReady && hits > 0) {
          p.martinsCadenceStacks = 0;
          p.martinsCadenceTimer = 0;
          const healAmt = Math.max(8, Math.round(p.maxHp * 0.06));
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          this.pendingEvents.push({
            type: 'MartinsEmpoweredHit',
            form: martinsPrevForm,
            x: p.x + nx * 1.4,
            z: p.z + nz * 1.4,
            yaw,
            heal: healAmt,
            playerId: p.id,
            inSewer: p.inSewer,
          });
        } else if (hits > 0) {
          p.martinsCadenceStacks = Math.min(
            MARTINS_MAX_CADENCE_STACKS,
            (p.martinsCadenceStacks ?? 0) + 1,
          );
          p.martinsCadenceTimer = MARTINS_CADENCE_HOLD_DURATION;
        } else if ((p.martinsCadenceStacks ?? 0) > 0) {
          p.martinsCadenceTimer = Math.min(
            p.martinsCadenceTimer ?? MARTINS_CADENCE_HOLD_DURATION,
            MARTINS_CADENCE_WHIFF_HOLD,
          );
        }
        p.martinsLastStrikeForm = nextForm;
      }
      if (graniteReady && hits > 0 && !graniteConsumed) {
        graniteConsumed = true;
        p.francisGraniteStacks = 0;
        const burstX = p.x + nx * 1.45;
        const burstZ = p.z + nz * 1.45;
        const burstRadius = 3.4 * areaMult;
        const burstBonus = baseDmg * 0.55 + p.maxHp * 0.08;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          if (Math.hypot(enemy.x - burstX, enemy.z - burstZ) <= burstRadius + enemy.radius) {
            const wasAlive = enemy.hp > 0;
            const dealt = this.computeHitDamage(p, enemy, burstBonus);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.creditOwnerKill(p, enemy, wasAlive);
          }
        }
        const healAmt = Math.max(6, Math.round(p.maxHp * 0.07));
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        this.pendingEvents.push({
          type: 'FrancisGraniteBurst',
          x: burstX,
          z: burstZ,
          heal: healAmt,
          playerId: p.id,
          inSewer: p.inSewer,
        });
      }
      for (let i = 0; i < extraCount; i++) {
        const offsetIdx = i - (extraCount - 1) / 2;
        const waveYaw = yaw + offsetIdx * 0.24;
        const sx = Math.sin(waveYaw);
        const sz = Math.cos(waveYaw);
        this.orbs.push({
          id: this.allocId(),
          ownerId: p.id,
          kind: 'melee_wave',
          x: p.x + sx * 1.15,
          y: 0.95,
          z: p.z + sz * 1.15,
          vx: sx * 14.5 * orbSpeedScale,
          vz: sz * 14.5 * orbSpeedScale,
          damage: baseDmg * 0.72 * comboDmgMult,
          ttl: 0.28 * rangeMult * durMult,
          pierceLeft: 2 + u.perfuracao,
          ricochetLeft: 0,
          hitIds: [],
          extraRadius: 0.92 * areaMult,
          knockbackDist: isFrancis ? 0.95 : 0.45,
          inSewer: p.inSewer,
        });
      }
      if (p.character === 'ely' && hits > 0) {
        const drainPerHit = nextStep === 3 ? 5 : 3;
        p.hp = Math.min(p.maxHp, p.hp + hits * drainPerHit);
      }
    }

    this.pendingEvents.push({
      type: 'BasicAttack',
      character: p.character,
      x: p.x,
      z: p.z,
      yaw,
      comboStep,
      meleeReach,
      meleeArc,
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  public useReturnSkill(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || p.returnCooldown > 0) return;
    if (p.francisColossus?.active) {
      this.recallFrancisColossus(p, false, true);
    }
    p.francisTectonicDash = null;
    this.clearMartinsTransientStates(p);
    this.clearTaigaTransientStates(p);
    const fromX = p.x;
    const fromZ = p.z;
    const toX =
      p.returnPoint === 'cidade' ? CITY_ALTAR_POS.x : ALTAR_POS.x + 2.4;
    const toZ =
      p.returnPoint === 'cidade' ? CITY_ALTAR_POS.z + 3.2 : ALTAR_POS.z;
    p.inSewer = false;
    p.x = toX;
    p.z = toZ;
    p.dashTimer = 0;
    p.returnCooldown = this.getReturnMaxCooldown(p);
    this.pendingEvents.push({
      type: 'ReturnUsed',
      fromX,
      fromZ,
      toX,
      toZ,
      playerId: p.id,
    });
  }

  private constrainEnemyPosition(
    enemy: ServerEnemy,
    x: number,
    z: number,
  ): [number, number] {
    if (enemy.inSewer) {
      return resolveSewerStaticCollisions(x, z, Math.max(0.65, enemy.radius * 0.65));
    }
    if (enemy.zone === 1) {
      const [ex, ez] = resolveZone1ActorObstacles(x, z, enemy.radius * 0.35);
      return [Math.max(-21.0, Math.min(21.0, ex)), Math.max(-19.5, Math.min(19.5, ez))];
    }
    if (enemy.zone === 2) {
      const [ex, ez] = resolveZone2ActorObstacles(x, z, enemy.radius * 0.35);
      return [Math.max(-30.0, Math.min(30.0, ex)), Math.max(-84.5, Math.min(-30.5, ez))];
    }
    if (enemy.zone === 3) {
      const [ex, ez] = resolveZone3ActorObstacles(x, z, enemy.radius * 0.35);
      return [Math.max(-43.0, Math.min(43.0, ex)), Math.max(-177.0, Math.min(-97.5, ez))];
    }
    if (enemy.zone === 5 || enemy.zone === 6 || enemy.zone === 7) {
      return resolveSingleForestCollisions(enemy.zone, x, z);
    }
    return [x, z];
  }

  private countEnemyBielAnnotations(enemy: ServerEnemy): number {
    const a = enemy.bielAnnotations;
    if (!a) return 0;
    return (
      ((a.semente ?? 0) > 0 ? 1 : 0) +
      ((a.coordenada ?? 0) > 0 ? 1 : 0) +
      ((a.instante ?? 0) > 0 ? 1 : 0)
    );
  }

  private isEnemyInsideChargingAxiom(enemy: ServerEnemy): boolean {
    for (const zone of this.bielAxiomZones) {
      if (zone.timer <= 0) continue;
      if (Boolean(zone.inSewer) !== Boolean(enemy.inSewer)) continue;
      if (Math.hypot(enemy.x - zone.x, enemy.z - zone.z) <= zone.radius + enemy.radius) {
        return true;
      }
    }
    return false;
  }

  private creditOwnerKill(owner: ServerPlayer | undefined, enemy: ServerEnemy, wasAlive: boolean): void {
    if (!wasAlive || enemy.hp > 0 || !owner) return;
    owner.totalKills += 1;
    this.advanceQuestKill(owner, enemy.zone);
  }

  private triggerBielCorrelation(
    owner: ServerPlayer | undefined,
    enemy: ServerEnemy,
    baseDmg: number,
    empowered = false,
  ): BielCorrelationKind | null {
    const a = enemy.bielAnnotations;
    if (!a || enemy.hp <= 0) return null;
    const hasS = (a.semente ?? 0) > 0;
    const hasC = (a.coordenada ?? 0) > 0;
    const hasI = (a.instante ?? 0) > 0;
    const count = (hasS ? 1 : 0) + (hasC ? 1 : 0) + (hasI ? 1 : 0);
    if (count < 2) return null;

    const u = owner?.upgrades;
    const durMult = 1 + (u?.duracao ?? 0) * 0.12;
    const areaMult = 1 + (u?.areaDeEfeito ?? 0) * 0.12;
    const fromX = enemy.x;
    const fromZ = enemy.z;

    if (hasS && hasC && hasI) {
      const wasAlive = enemy.hp > 0;
      const dmg = owner
        ? this.computeHitDamage(owner, enemy, baseDmg * (empowered ? 2.55 : 1.75))
        : baseDmg * (empowered ? 2.55 : 1.75);
      enemy.hp -= dmg;
      enemy.hitFlash = 1.0;
      if (owner) {
        this.applyLifesteal(owner, dmg);
        this.creditOwnerKill(owner, enemy, wasAlive);
      }
      enemy.suspendTimer = Math.max(
        enemy.suspendTimer ?? 0,
        (empowered ? 1.55 : 1.05) * durMult,
      );
      delete a.semente;
      delete a.coordenada;
      delete a.instante;
      delete a.coordPortalX;
      delete a.coordPortalZ;
      enemy.bielAnnotations = undefined;
      this.pendingEvents.push({
        type: 'BielCorrelationTriggered',
        correlation: 'tese_completa',
        x: fromX,
        z: fromZ,
        empowered,
        inSewer: enemy.inSewer,
      });
      this.pendingEvents.push({
        type: 'EnemyHit',
        x: enemy.x,
        z: enemy.z,
        inSewer: enemy.inSewer,
      });
      return 'tese_completa';
    }

    if (hasS && hasC) {
      const wasAlive = enemy.hp > 0;
      const dmg = owner
        ? this.computeHitDamage(owner, enemy, baseDmg * 1.18)
        : baseDmg * 1.18;
      enemy.hp -= dmg;
      enemy.hitFlash = 1.0;
      if (owner) {
        this.applyLifesteal(owner, dmg);
        this.creditOwnerKill(owner, enemy, wasAlive);
      }
      enemy.rootTimer = Math.max(enemy.rootTimer ?? 0, 1.35 * durMult);
      delete a.semente;
      delete a.coordenada;
      delete a.coordPortalX;
      delete a.coordPortalZ;
      if ((a.instante ?? 0) <= 0) enemy.bielAnnotations = undefined;
      this.pendingEvents.push({
        type: 'BielCorrelationTriggered',
        correlation: 'jardim_impossivel',
        x: fromX,
        z: fromZ,
        inSewer: enemy.inSewer,
      });
      this.pendingEvents.push({
        type: 'EnemyHit',
        x: enemy.x,
        z: enemy.z,
        inSewer: enemy.inSewer,
      });
      return 'jardim_impossivel';
    }

    if (hasC && hasI) {
      const portalX = a.coordPortalX ?? fromX;
      const portalZ = a.coordPortalZ ?? fromZ;
      const [toX, toZ] = this.constrainEnemyPosition(enemy, portalX, portalZ);
      const wasAlive = enemy.hp > 0;
      const dmg = owner
        ? this.computeHitDamage(owner, enemy, baseDmg * 1.05)
        : baseDmg * 1.05;
      enemy.hp -= dmg;
      enemy.hitFlash = 1.0;
      if (owner) {
        this.applyLifesteal(owner, dmg);
        this.creditOwnerKill(owner, enemy, wasAlive);
      }
      enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.4 * durMult);
      enemy.x = toX;
      enemy.z = toZ;
      delete a.coordenada;
      delete a.instante;
      delete a.coordPortalX;
      delete a.coordPortalZ;
      if ((a.semente ?? 0) <= 0) enemy.bielAnnotations = undefined;
      this.pendingEvents.push({
        type: 'BielCorrelationTriggered',
        correlation: 'paradoxo_espacial',
        x: fromX,
        z: fromZ,
        toX,
        toZ,
        inSewer: enemy.inSewer,
      });
      this.pendingEvents.push({
        type: 'EnemyHit',
        x: enemy.x,
        z: enemy.z,
        inSewer: enemy.inSewer,
      });
      return 'paradoxo_espacial';
    }

    // hasS && hasI -> Floração Prematura
    const wasAlive = enemy.hp > 0;
    const dmg = owner
      ? this.computeHitDamage(owner, enemy, baseDmg * 1.28)
      : baseDmg * 1.28;
    enemy.hp -= dmg;
    enemy.hitFlash = 1.0;
    if (owner) {
      this.applyLifesteal(owner, dmg);
      this.creditOwnerKill(owner, enemy, wasAlive);
    }
    enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 2.2 * durMult);
    const splashR = 2.6 * areaMult;
    for (const other of this.enemies) {
      if (other.id === enemy.id || other.hp <= 0) continue;
      if (Boolean(other.inSewer) !== Boolean(enemy.inSewer)) continue;
      if (Math.hypot(other.x - fromX, other.z - fromZ) <= splashR + other.radius) {
        const otherAlive = other.hp > 0;
        const splashDmg = owner
          ? this.computeHitDamage(owner, other, baseDmg * 0.65)
          : baseDmg * 0.65;
        other.hp -= splashDmg;
        other.hitFlash = 1.0;
        other.slowTimer = Math.max(other.slowTimer ?? 0, 1.5 * durMult);
        this.creditOwnerKill(owner, other, otherAlive);
      }
    }
    delete a.semente;
    delete a.instante;
    if ((a.coordenada ?? 0) <= 0) enemy.bielAnnotations = undefined;
    this.pendingEvents.push({
      type: 'BielCorrelationTriggered',
      correlation: 'floracao_prematura',
      x: fromX,
      z: fromZ,
      inSewer: enemy.inSewer,
    });
    this.pendingEvents.push({
      type: 'EnemyHit',
      x: enemy.x,
      z: enemy.z,
      inSewer: enemy.inSewer,
    });
    return 'floracao_prematura';
  }

  private applyBielAnnotationAndCorrelation(
    owner: ServerPlayer | undefined,
    enemy: ServerEnemy,
    kind: BielAnnotationKind,
    baseDmg: number,
    portalCoord?: { x: number; z: number },
  ): void {
    if (owner && owner.character !== 'biel') return;
    if (enemy.hp <= 0) return;
    const prevCount = this.countEnemyBielAnnotations(enemy);
    const hadThisKind = Boolean(
      enemy.bielAnnotations && (enemy.bielAnnotations[kind] ?? 0) > 0,
    );
    const ann = enemy.bielAnnotations ?? {};
    ann[kind] = 6.0;
    if (kind === 'coordenada' && portalCoord) {
      ann.coordPortalX = portalCoord.x;
      ann.coordPortalZ = portalCoord.z;
    }
    enemy.bielAnnotations = ann;

    const preparingInsideR =
      this.isEnemyInsideChargingAxiom(enemy) && prevCount === 2 && !hadThisKind;
    if (!preparingInsideR && prevCount >= 2) {
      this.triggerBielCorrelation(owner, enemy, baseDmg, false);
    }
  }

  private getPlayerBielSkillRecast(p: ServerPlayer): BielSkillRecastState {
    if (p.character === 'francis') {
      const col = p.francisColossus;
      return {
        seedActive: false,
        portalAwaitingB: false,
        temporalActive: false,
        francisColossusActive: Boolean(col?.active),
        francisColossusRemaining: col?.active
          ? Number(Math.max(0, col.timer).toFixed(1))
          : undefined,
      };
    }
    if (p.character === 'martins') {
      return {
        seedActive: false,
        portalAwaitingB: false,
        temporalActive: false,
        martinsCapoeiraStep: p.martinsCapoeira ? p.martinsCapoeira.nextStep : 0,
        martinsGuardCounterReady:
          Boolean(p.martinsGuardBlocked) && (p.martinsGuardCounterTimer ?? 0) > 0,
        martinsUltActive: Boolean(p.martinsRoda),
      };
    }
    if (p.character === 'taiga') {
      const qTimer = p.taigaQRecastTimer ?? 0;
      const wTimer = p.taigaGuardTimer ?? 0;
      const wShield = p.taigaGuardShield ?? 0;
      return {
        seedActive: false,
        portalAwaitingB: false,
        temporalActive: false,
        taigaQRecastActive: !p.taigaTigerForm && qTimer > 0,
        taigaQRecastRemaining:
          !p.taigaTigerForm && qTimer > 0 ? Number(qTimer.toFixed(1)) : undefined,
        taigaGuardActive: !p.taigaTigerForm && wTimer > 0 && wShield > 0,
        taigaGuardRemaining:
          !p.taigaTigerForm && wTimer > 0 && wShield > 0
            ? Number(wTimer.toFixed(1))
            : undefined,
        taigaTigerForm: Boolean(p.taigaTigerForm),
      };
    }
    if (p.character !== 'biel') {
      return { seedActive: false, portalAwaitingB: false, temporalActive: false };
    }
    const seedActive = this.orbs.some(
      (o) => o.kind === 'herbario_seed' && o.ownerId === p.id,
    );
    const portalAwaitingB = this.bielPortals.some(
      (portal) => portal.ownerId === p.id && portal.awaitingB && portal.ttl > 0,
    );
    let temporalRemaining = 0;
    for (const enemy of this.enemies) {
      if (
        enemy.hp > 0 &&
        enemy.bielTemporalMark?.ownerId === p.id &&
        enemy.bielTemporalMark.remaining > temporalRemaining
      ) {
        temporalRemaining = enemy.bielTemporalMark.remaining;
      }
    }
    return {
      seedActive,
      portalAwaitingB,
      temporalActive: temporalRemaining > 0,
      temporalRemaining:
        temporalRemaining > 0 ? Number(temporalRemaining.toFixed(1)) : undefined,
    };
  }

  public updateMartinsRodaAim(playerId: string, dirX: number, dirZ: number): void {
    const p = this.players.get(playerId);
    if (!p || p.character !== 'martins' || !p.martinsRoda) return;
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.001) return;
    const nx = dirX / len;
    const nz = dirZ / len;
    p.martinsRoda.targetDx = nx;
    p.martinsRoda.targetDz = nz;
    p.martinsRoda.yaw = Math.atan2(nx, nz);
    p.yaw = p.martinsRoda.yaw;
  }

  private applyPlayerCrowdControl(p: ServerPlayer): boolean {
    if (p.invulnTimer > 0) return false;
    if (p.character === 'martins' && p.martinsRoda) {
      p.martinsRoda = null;
      this.pendingEvents.push({
        type: 'MartinsRodaInterrupted',
        x: p.x,
        z: p.z,
        playerId: p.id,
        inSewer: p.inSewer,
      });
      return true;
    }
    return false;
  }

  private getPlayerSkillMaxCooldown(p: ServerPlayer, skill: BielSkillId): number {
    const cdrScale = this.getEffectiveCdrScale(p);
    const colActive = p.character === 'francis' && Boolean(p.francisColossus?.active);
    const tigerForm = p.character === 'taiga' && Boolean(p.taigaTigerForm);
    return Number(
      (getEffectiveHeroSkillMeta(p.character, skill, colActive, tigerForm).cooldown * cdrScale).toFixed(1),
    );
  }

  private grantTaigaEssence(p: ServerPlayer, amount: number): void {
    if (p.character !== 'taiga' || p.taigaTigerForm || amount <= 0) return;
    const next = Math.min(TAIGA_MAX_ESSENCE, (p.taigaEssence ?? 0) + amount);
    p.taigaEssence = next;
    if (next >= TAIGA_MAX_ESSENCE) {
      p.taigaTigerForm = true;
      p.taigaFlameDash = null;
      p.taigaQRecastTimer = 0;
      p.taigaGuardTimer = 0;
      p.taigaGuardShield = 0;
      p.taigaGuardStoredEnergy = 0;
      p.bielSkillCooldowns.bolaDeFogo = 0;
      p.bielSkillCooldowns.estacaDeGelo = 0;
      p.bielSkillCooldowns.laminaDeAgua = 0;
      this.pendingEvents.push({
        type: 'TaigaTransformed',
        x: p.x,
        z: p.z,
        playerId: p.id,
        inSewer: p.inSewer,
      });
    }
  }

  private recordTaigaEnemyDamage(
    p: ServerPlayer,
    enemy: ServerEnemy,
    essenceAmount: number,
  ): void {
    if (p.character !== 'taiga') return;
    let map = this.taigaHitMarks.get(enemy.id);
    if (!map) {
      map = new Map<string, number>();
      this.taigaHitMarks.set(enemy.id, map);
    }
    map.set(p.id, 5.0);
    if (!p.taigaTigerForm && essenceAmount > 0) {
      this.grantTaigaEssence(p, essenceAmount);
    }
  }

  private detonateTaigaGuardianBlessing(p: ServerPlayer): void {
    if (p.character !== 'taiga') return;
    const u = p.upgrades;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const durMult = 1 + u.duracao * 0.12;
    const stored = p.taigaGuardStoredEnergy ?? 0;
    p.taigaGuardTimer = 0;
    p.taigaGuardShield = 0;
    p.taigaGuardStoredEnergy = 0;
    p.bielSkillCooldowns.estacaDeGelo = this.getPlayerSkillMaxCooldown(p, 'estacaDeGelo');

    const radius = 4.15 * areaMult;
    const baseDmg = this.getEffectiveDamage(p);
    const blastDmg = baseDmg * 0.95 + stored * 1.15;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
      const d = Math.hypot(enemy.x - p.x, enemy.z - p.z);
      if (d <= radius + enemy.radius) {
        const wasAlive = enemy.hp > 0;
        const dealt = this.computeHitDamage(p, enemy, blastDmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.2 * durMult);
        this.applyLifesteal(p, dealt);
        this.applyEnemyDot(p, enemy);
        this.creditOwnerKill(p, enemy, wasAlive);
        this.recordTaigaEnemyDamage(
          p,
          enemy,
          d <= 3.6 + enemy.radius ? TAIGA_ESSENCE_MELEE : TAIGA_ESSENCE_RANGED,
        );
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }

    this.pendingEvents.push({
      type: 'TaigaGuardianBlast',
      x: p.x,
      z: p.z,
      radius,
      storedEnergy: Math.round(stored),
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  private executeTaigaTigerQStep(
    p: ServerPlayer,
    step: 1 | 2,
    yaw: number,
    dmg: number,
    reach: number,
    firstHitIds: number[],
  ): void {
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const durMult = 1 + p.upgrades.duracao * 0.12;
    p.yaw = yaw;
    p.castAnimTimer = 0.24;

    let markedCount = 0;
    const hitMult = step === 1 ? 0.88 : 1.18;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
      const dx = enemy.x - p.x;
      const dz = enemy.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach + enemy.radius) {
        const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
        if (dot >= -0.15) {
          const wasAlive = enemy.hp > 0;
          const dealt = this.computeHitDamage(p, enemy, dmg * hitMult);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(p, dealt);
          this.applyEnemyDot(p, enemy);
          this.creditOwnerKill(p, enemy, wasAlive);
          this.recordTaigaEnemyDamage(p, enemy, 0);
          if (step === 1) {
            if (!firstHitIds.includes(enemy.id)) {
              firstHitIds.push(enemy.id);
            }
          } else if (firstHitIds.includes(enemy.id)) {
            enemy.taigaHuntMarkTimer = Math.max(
              enemy.taigaHuntMarkTimer ?? 0,
              TAIGA_HUNT_MARK_DURATION * durMult,
            );
            enemy.taigaHuntMarkOwnerId = p.id;
            markedCount += 1;
          }
          this.pendingEvents.push({
            type: 'EnemyHit',
            x: enemy.x,
            z: enemy.z,
            inSewer: enemy.inSewer,
          });
        }
      }
    }

    this.pendingEvents.push({
      type: 'TaigaTigerClaw',
      step,
      x: p.x + nx * 1.15,
      z: p.z + nz * 1.15,
      yaw,
      radius: reach,
      markedCount: step === 2 ? markedCount : undefined,
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  private executeTaigaTigerRoarBlast(p: ServerPlayer): void {
    const roar = p.taigaRoarPending;
    if (!roar) return;
    p.taigaRoarPending = null;
    p.taigaRoarWindupTimer = 0;
    p.castAnimTimer = 0.34;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(roar.inSewer)) continue;
      const d = Math.hypot(enemy.x - p.x, enemy.z - p.z);
      if (d <= roar.radius + enemy.radius) {
        const wasAlive = enemy.hp > 0;
        const dealt = this.computeHitDamage(p, enemy, roar.dmg * 1.42);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        enemy.stunTimer = Math.max(
          enemy.stunTimer ?? 0,
          TAIGA_ROAR_STUN_DURATION * roar.durMult,
        );
        enemy.taigaHuntMarkTimer = Math.max(
          enemy.taigaHuntMarkTimer ?? 0,
          TAIGA_HUNT_MARK_DURATION * roar.durMult,
        );
        enemy.taigaHuntMarkOwnerId = p.id;
        this.applyLifesteal(p, dealt);
        this.applyEnemyDot(p, enemy);
        this.creditOwnerKill(p, enemy, wasAlive);
        this.recordTaigaEnemyDamage(p, enemy, 0);
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }

    this.pendingEvents.push({
      type: 'TaigaRoarBlast',
      x: p.x,
      z: p.z,
      radius: roar.radius,
      playerId: p.id,
      inSewer: roar.inSewer,
    });
  }

  private finishTaigaHunterLeap(p: ServerPlayer): void {
    const leap = p.taigaLeap;
    if (!leap) return;
    p.taigaLeap = null;
    p.x = leap.toX;
    p.z = leap.toZ;
    p.velX = 0;
    p.velZ = 0;
    p.castAnimTimer = 0.25;

    let hitMarked = false;
    let killedAny = false;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(leap.inSewer)) continue;
      const d = Math.hypot(enemy.x - leap.toX, enemy.z - leap.toZ);
      if (d <= leap.radius + enemy.radius) {
        const wasAlive = enemy.hp > 0;
        const isMarked = (enemy.taigaHuntMarkTimer ?? 0) > 0;
        if (isMarked) hitMarked = true;
        const dmgMult = isMarked ? 1.35 * 1.45 : 1.35;
        const dealt = this.computeHitDamage(p, enemy, leap.dmg * dmgMult);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(p, dealt);
        this.applyEnemyDot(p, enemy);
        this.creditOwnerKill(p, enemy, wasAlive);
        this.recordTaigaEnemyDamage(p, enemy, 0);
        this.taigaLeapMarks.set(enemy.id, {
          ownerId: p.id,
          ttl: TAIGA_LEAP_KILL_MARK_DURATION,
          castId: leap.castId,
        });
        if (enemy.hp <= 0) killedAny = true;
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }

    this.pendingEvents.push({
      type: 'TaigaHunterLeapImpact',
      x: leap.toX,
      z: leap.toZ,
      radius: leap.radius,
      hitMarked,
      playerId: p.id,
      inSewer: leap.inSewer,
    });

    if (killedAny && !this.taigaRefundedLeapCastIds.has(leap.castId)) {
      this.taigaRefundedLeapCastIds.add(leap.castId);
      p.bielSkillCooldowns.laminaDeAgua = Number(
        (p.bielSkillCooldowns.laminaDeAgua * 0.3).toFixed(1),
      );
      this.pendingEvents.push({
        type: 'TaigaLeapReset',
        x: leap.toX,
        z: leap.toZ,
        playerId: p.id,
        inSewer: leap.inSewer,
      });
    }
  }

  private triggerTaigaPredatorKillReward(p: ServerPlayer, durMult: number): void {
    const healAmt = Math.max(22, Math.round(p.maxHp * 0.18));
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    p.taigaPredatorHasteTimer = Math.max(
      p.taigaPredatorHasteTimer ?? 0,
      TAIGA_PREDATOR_HASTE_DURATION * durMult,
    );
  }

  private executeMartinsCapoeiraStep(
    p: ServerPlayer,
    step: 1 | 2 | 3,
    yaw: number,
    accelerated: boolean,
    hitCounts: Record<number, number>,
    alreadyBonusGranted: boolean,
  ): boolean {
    const u = p.upgrades;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const dmgBase = this.getEffectiveDamage(p) * 1.12;
    const stepDmgMult = step === 1 ? 0.85 : step === 2 ? 1.32 : 1.2;
    const reach = (step === 1 ? 2.95 : step === 2 ? 3.15 : 3.2) * (1 + u.alcance * 0.1);
    const aoeRadius = (step === 3 ? 2.7 : 1.8) * areaMult;
    const impactX = p.x + nx * (step === 3 ? 1.35 : 1.05);
    const impactZ = p.z + nz * (step === 3 ? 1.35 : 1.05);

    p.yaw = yaw;
    p.castAnimTimer = accelerated ? 0.22 : 0.3;
    p.martinsLastStrikeForm =
      step === 1 ? 'soco' : step === 2 ? 'cotovelada' : 'chute';

    let bonusGranted = alreadyBonusGranted;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
      const dx = enemy.x - p.x;
      const dz = enemy.z - p.z;
      const distPlayer = Math.hypot(dx, dz);
      const distImpact = Math.hypot(enemy.x - impactX, enemy.z - impactZ);
      let hit = false;
      if (step === 3) {
        hit = distImpact <= aoeRadius + enemy.radius || distPlayer <= reach + enemy.radius * 0.5;
      } else {
        const dot = distPlayer > 0.01 ? (dx / distPlayer) * nx + (dz / distPlayer) * nz : 1.0;
        hit = distPlayer <= reach + enemy.radius && dot >= 0.05;
      }
      if (!hit) continue;
      const wasAlive = enemy.hp > 0;
      const dealt = this.computeHitDamage(p, enemy, dmgBase * stepDmgMult);
      enemy.hp -= dealt;
      enemy.hitFlash = 1.0;
      this.applyLifesteal(p, dealt);
      this.applyEnemyDot(p, enemy);
      if (step === 3) {
        const kb = enemy.isBoss ? 0.45 : 1.55;
        const kLen = Math.max(0.05, Math.hypot(enemy.x - p.x, enemy.z - p.z));
        enemy.x += ((enemy.x - p.x) / kLen) * kb;
        enemy.z += ((enemy.z - p.z) / kLen) * kb;
      }
      this.creditOwnerKill(p, enemy, wasAlive);
      hitCounts[enemy.id] = (hitCounts[enemy.id] ?? 0) + 1;
      if (!bonusGranted && hitCounts[enemy.id] >= 3) {
        bonusGranted = true;
        p.martinsCadenceStacks = Math.min(
          MARTINS_MAX_CADENCE_STACKS,
          (p.martinsCadenceStacks ?? 0) + 1,
        );
        p.martinsCadenceTimer = MARTINS_CADENCE_HOLD_DURATION;
      }
      this.pendingEvents.push({
        type: 'EnemyHit',
        x: enemy.x,
        z: enemy.z,
        inSewer: enemy.inSewer,
      });
    }

    this.pendingEvents.push({
      type: 'MartinsCapoeiraStrike',
      step,
      x: impactX,
      z: impactZ,
      yaw,
      radius: step === 3 ? aoeRadius : reach,
      accelerated,
      playerId: p.id,
      inSewer: p.inSewer,
    });
    return bonusGranted;
  }

  private executeMartinsRodaStep(
    p: ServerPlayer,
    stepIndex: number,
    isFinal: boolean,
  ): void {
    const roda = p.martinsRoda;
    if (!roda) return;
    const u = p.upgrades;
    const areaMult = 1 + u.areaDeEfeito * 0.12;
    const empowered = roda.empowered;
    const yaw = roda.yaw;
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const baseDmg = this.getEffectiveDamage(p) * 1.12;

    const cycleKinds: Array<'soco' | 'cotovelada' | 'joelhada' | 'chute'> = [
      'soco',
      'cotovelada',
      'joelhada',
      'chute',
    ];
    const kind = isFinal ? 'final' : cycleKinds[stepIndex % cycleKinds.length];
    const radius = isFinal
      ? (empowered ? 5.2 : 3.8) * areaMult
      : 3.15 * areaMult;
    const dmg = isFinal
      ? baseDmg * (empowered ? 2.25 : 1.38)
      : baseDmg * 0.56;

    const hitCenterX = isFinal ? p.x + nx * 0.9 : p.x + nx * 0.65;
    const hitCenterZ = isFinal ? p.z + nz * 0.9 : p.z + nz * 0.65;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
      const d = Math.hypot(enemy.x - hitCenterX, enemy.z - hitCenterZ);
      if (d <= radius + enemy.radius) {
        const wasAlive = enemy.hp > 0;
        const dealt = this.computeHitDamage(p, enemy, dmg);
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        this.applyLifesteal(p, dealt);
        this.applyEnemyDot(p, enemy);
        const kb = isFinal ? (enemy.isBoss ? 0.55 : 2.0) : (enemy.isBoss ? 0.1 : 0.35);
        const kLen = Math.max(0.05, Math.hypot(enemy.x - p.x, enemy.z - p.z));
        enemy.x += ((enemy.x - p.x) / kLen) * kb;
        enemy.z += ((enemy.z - p.z) / kLen) * kb;
        this.creditOwnerKill(p, enemy, wasAlive);
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }

    this.pendingEvents.push({
      type: 'MartinsRodaStep',
      step: stepIndex,
      kind,
      x: hitCenterX,
      z: hitCenterZ,
      yaw,
      radius,
      empowered,
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  private germinateBielSeed(
    seed: ServerOrb,
    projectedDir?: { nx: number; nz: number },
  ): void {
    const owner = this.players.get(seed.ownerId);
    const baseDmg = owner ? this.getEffectiveDamage(owner) : seed.damage;
    const radius = seed.germinationRadius ?? 2.9;
    const isProjected = Boolean(projectedDir);
    const projLength = isProjected ? radius * 1.9 : radius;
    const projHalfWidth = radius * 0.65;

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(seed.inSewer)) continue;
      const dx = enemy.x - seed.x;
      const dz = enemy.z - seed.z;
      const dist = Math.hypot(dx, dz);
      let hit = dist <= (isProjected ? radius * 0.78 : radius) + enemy.radius;
      if (!hit && projectedDir) {
        const along = dx * projectedDir.nx + dz * projectedDir.nz;
        const perp = Math.abs(-dx * projectedDir.nz + dz * projectedDir.nx);
        if (
          along >= -0.4 &&
          along <= projLength + enemy.radius &&
          perp <= projHalfWidth + enemy.radius
        ) {
          hit = true;
        }
      }
      if (hit) {
        const wasAlive = enemy.hp > 0;
        const dealt = owner
          ? this.computeHitDamage(owner, enemy, seed.damage)
          : seed.damage;
        enemy.hp -= dealt;
        enemy.hitFlash = 1.0;
        if (owner) {
          this.applyLifesteal(owner, dealt);
          this.applyEnemyDot(owner, enemy);
          this.creditOwnerKill(owner, enemy, wasAlive);
        }
        enemy.rootTimer = Math.max(enemy.rootTimer ?? 0, isProjected ? 0.75 : 0.6);
        this.applyBielAnnotationAndCorrelation(owner, enemy, 'semente', baseDmg);
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }

    this.pendingEvents.push({
      type: 'BielSeedGerminated',
      x: seed.x,
      z: seed.z,
      radius,
      dirX: projectedDir?.nx,
      dirZ: projectedDir?.nz,
      projected: isProjected,
      empowered: Boolean(seed.portalEmpowered),
      inSewer: seed.inSewer,
    });
    if (owner) {
      const cdrScale = this.getEffectiveCdrScale(owner);
      owner.bielSkillCooldowns.bolaDeFogo = Number(
        (getHeroSkillMeta(owner.character, 'bolaDeFogo').cooldown * cdrScale).toFixed(1),
      );
    }
  }

  private resolveTemporalSnapback(ownerId: string): boolean {
    const movedTargets: Array<{ fromX: number; fromZ: number; toX: number; toZ: number }> = [];
    let anyInSewer = false;
    for (const enemy of this.enemies) {
      const mark = enemy.bielTemporalMark;
      if (!mark || mark.ownerId !== ownerId) continue;
      if (enemy.hp > 0) {
        const fromX = enemy.x;
        const fromZ = enemy.z;
        const [toX, toZ] = this.constrainEnemyPosition(enemy, mark.recordX, mark.recordZ);
        enemy.x = toX;
        enemy.z = toZ;
        anyInSewer = anyInSewer || Boolean(enemy.inSewer);
        movedTargets.push({ fromX, fromZ, toX, toZ });
      }
      delete enemy.bielTemporalMark;
    }
    if (movedTargets.length > 0) {
      this.pendingEvents.push({
        type: 'BielTemporalSnapback',
        targets: movedTargets,
        inSewer: anyInSewer,
      });
      return true;
    }
    return false;
  }

  private detonateAxiomAt(
    owner: ServerPlayer | undefined,
    centerX: number,
    centerZ: number,
    radius: number,
    baseDmg: number,
    damageMultiplier: number,
    inSewer: boolean | undefined,
    isEcho: boolean,
  ): void {
    const durMult = 1 + (owner?.upgrades.duracao ?? 0) * 0.12;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(inSewer)) continue;
      const d = Math.hypot(enemy.x - centerX, enemy.z - centerZ);
      if (d <= radius + enemy.radius) {
        const count = this.countEnemyBielAnnotations(enemy);
        const wasAlive = enemy.hp > 0;
        if (count === 0) {
          const dealt = owner
            ? this.computeHitDamage(owner, enemy, baseDmg * 1.45 * damageMultiplier)
            : baseDmg * 1.45 * damageMultiplier;
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          if (owner) this.applyLifesteal(owner, dealt);
        } else if (count === 1) {
          const dealt = owner
            ? this.computeHitDamage(owner, enemy, baseDmg * 1.85 * damageMultiplier)
            : baseDmg * 1.85 * damageMultiplier;
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          if (owner) this.applyLifesteal(owner, dealt);
          enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 2.4 * durMult);
        } else if (count === 2) {
          const dealt = owner
            ? this.computeHitDamage(owner, enemy, baseDmg * 2.1 * damageMultiplier)
            : baseDmg * 2.1 * damageMultiplier;
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          if (owner) this.applyLifesteal(owner, dealt);
          this.triggerBielCorrelation(owner, enemy, baseDmg * damageMultiplier, false);
        } else {
          const dealt = owner
            ? this.computeHitDamage(owner, enemy, baseDmg * 1.25 * damageMultiplier)
            : baseDmg * 1.25 * damageMultiplier;
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          if (owner) this.applyLifesteal(owner, dealt);
          this.triggerBielCorrelation(
            owner,
            enemy,
            baseDmg * 1.35 * damageMultiplier,
            true,
          );
        }
        if (owner) this.creditOwnerKill(owner, enemy, wasAlive);
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }
    }
    this.pendingEvents.push({
      type: 'BielAxiomDetonated',
      x: centerX,
      z: centerZ,
      radius,
      isEcho,
      inSewer,
    });
  }

  public useBielSkill(
    playerId: string,
    skill: BielSkillId,
    dirX: number,
    dirZ: number,
    targetDist?: number,
  ): void {
    const p = this.players.get(playerId);
    if (!p) return;
    if (!(skill in BIEL_SKILL_BASE_COOLDOWNS)) return;
    if (!p.unlockedSkills.includes(skill) || !p.equippedSkills.includes(skill)) return;

    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.001 ? dirX / len : Math.sin(p.yaw);
    const nz = len > 0.001 ? dirZ / len : Math.cos(p.yaw);
    const yaw = Math.atan2(nx, nz);

    const u = p.upgrades;
    const char = p.character;
    const cdrScale = this.getEffectiveCdrScale(p);
    const rangeMult = (1 + u.alcance * 0.12) * (char === 'ariana' ? 1.12 : 1.0);
    const durMult = 1 + u.duracao * 0.12;
    const areaMult = (1 + u.areaDeEfeito * 0.12) * (char === 'francis' ? 1.15 : 1.0);
    const dmg =
      this.getEffectiveDamage(p) *
      (char === 'martins' || char === 'francis' ? 1.12 : 1.0);
    const orbSpeedScale = this.getOrbSpeedMultiplier(p);
    const elyDrain = char === 'ely' ? 5 : 0;

    if (char === 'biel') {
      if (skill === 'bolaDeFogo') {
        const seedIdx = this.orbs.findIndex(
          (o) => o.kind === 'herbario_seed' && o.ownerId === p.id,
        );
        if (seedIdx >= 0) {
          const [activeSeed] = this.orbs.splice(seedIdx, 1);
          p.yaw = yaw;
          p.castAnimTimer = 0.36;
          this.germinateBielSeed(activeSeed, { nx, nz });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            x: p.x,
            z: p.z,
            targetX: activeSeed.x + nx * 4,
            targetZ: activeSeed.z + nz * 4,
            yaw,
            radius: activeSeed.germinationRadius,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        p.yaw = yaw;
        p.castAnimTimer = 0.44;
        const germRadius = 2.9 * areaMult;
        this.orbs.push({
          id: this.allocId(),
          ownerId: p.id,
          kind: 'herbario_seed',
          x: p.x + nx * 0.9,
          y: 1.05,
          z: p.z + nz * 0.9,
          vx: nx * 14.5 * orbSpeedScale,
          vz: nz * 14.5 * orbSpeedScale,
          damage: dmg * 1.38,
          ttl: 0.78 * rangeMult * durMult,
          pierceLeft: 99,
          ricochetLeft: 0,
          hitIds: [],
          extraRadius: 0.52,
          inSewer: p.inSewer,
          stopsOnChampionOnly: true,
          germinating: false,
          germinationTimer: 0.34,
          germinationRadius: germRadius,
          portalEmpowered: false,
          portalCrossed: false,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: p.x,
          z: p.z,
          targetX: p.x + nx * 10,
          targetZ: p.z + nz * 10,
          yaw,
          radius: germRadius,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'estacaDeGelo') {
        const existingPending = this.bielPortals.find(
          (portal) =>
            portal.ownerId === p.id &&
            portal.awaitingB &&
            Boolean(portal.inSewer) === Boolean(p.inSewer),
        );
        const maxDist = 10.5 * rangeMult;
        const dist =
          targetDist !== undefined && Number.isFinite(targetDist)
            ? Math.min(maxDist, Math.max(1.2, targetDist))
            : Math.min(maxDist, 6.0);
        const [rawX, rawZ] = this.constrainPosition(
          p.x + nx * dist,
          p.z + nz * dist,
          p.z,
          p.x,
          p.inSewer,
        );
        if (existingPending) {
          let bx = rawX;
          let bz = rawZ;
          if (Math.hypot(bx - existingPending.ax, bz - existingPending.az) < 1.8) {
            [bx, bz] = this.constrainPosition(
              existingPending.ax + nx * 2.2,
              existingPending.az + nz * 2.2,
              p.z,
              p.x,
              p.inSewer,
            );
          }
          const linkedDuration = 8.5 * durMult;
          existingPending.bx = bx;
          existingPending.bz = bz;
          existingPending.awaitingB = false;
          existingPending.ttl = linkedDuration;
          existingPending.maxTtl = linkedDuration;
          p.yaw = yaw;
          p.castAnimTimer = 0.44;
          p.bielSkillCooldowns.estacaDeGelo = Number(
            (getHeroSkillMeta(char, 'estacaDeGelo').cooldown * cdrScale).toFixed(1),
          );
          this.pendingEvents.push({
            type: 'BielPortalPlaced',
            step: 'B',
            ax: existingPending.ax,
            az: existingPending.az,
            bx,
            bz,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            x: p.x,
            z: p.z,
            targetX: bx,
            targetZ: bz,
            yaw,
            duration: linkedDuration,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        this.bielPortals = this.bielPortals.filter((portal) => portal.ownerId !== p.id);
        this.bielPortals.push({
          ownerId: p.id,
          inSewer: p.inSewer,
          ax: rawX,
          az: rawZ,
          awaitingB: true,
          ttl: 7.5,
          maxTtl: 7.5,
        });
        p.yaw = yaw;
        p.castAnimTimer = 0.42;
        this.pendingEvents.push({
          type: 'BielPortalPlaced',
          step: 'A',
          ax: rawX,
          az: rawZ,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: p.x,
          z: p.z,
          targetX: rawX,
          targetZ: rawZ,
          yaw,
          duration: 7.5,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'laminaDeAgua') {
        const hasPendingTemporal = this.enemies.some(
          (e) =>
            e.hp > 0 &&
            e.bielTemporalMark?.ownerId === p.id &&
            e.bielTemporalMark.remaining > 0,
        );
        if (hasPendingTemporal) {
          p.yaw = yaw;
          p.castAnimTimer = 0.36;
          this.resolveTemporalSnapback(p.id);
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            x: p.x,
            z: p.z,
            targetX: p.x + nx * 4,
            targetZ: p.z + nz * 4,
            yaw,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        const maxDist = 9.5 * rangeMult;
        const dist =
          targetDist !== undefined && Number.isFinite(targetDist)
            ? Math.min(maxDist, Math.max(0.8, targetDist))
            : Math.min(maxDist, 5.5);
        const [cx, cz] = this.constrainPosition(
          p.x + nx * dist,
          p.z + nz * dist,
          p.z,
          p.x,
          p.inSewer,
        );
        const radius = 3.4 * areaMult;
        const markDuration = 3.0 * durMult;

        let twinCenter: { x: number; z: number } | undefined;
        const linkedPortal = this.bielPortals.find(
          (portal) =>
            portal.ownerId === p.id &&
            !portal.awaitingB &&
            portal.bx !== undefined &&
            portal.bz !== undefined &&
            Boolean(portal.inSewer) === Boolean(p.inSewer),
        );
        if (linkedPortal && linkedPortal.bx !== undefined && linkedPortal.bz !== undefined) {
          if (Math.hypot(linkedPortal.ax - cx, linkedPortal.az - cz) <= radius + 1.0) {
            twinCenter = { x: linkedPortal.bx, z: linkedPortal.bz };
          } else if (Math.hypot(linkedPortal.bx - cx, linkedPortal.bz - cz) <= radius + 1.0) {
            twinCenter = { x: linkedPortal.ax, z: linkedPortal.az };
          }
        }

        p.yaw = yaw;
        p.castAnimTimer = 0.46;
        p.bielSkillCooldowns.laminaDeAgua = Number(
          (getHeroSkillMeta(char, 'laminaDeAgua').cooldown * cdrScale).toFixed(1),
        );

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          const hitMain = Math.hypot(enemy.x - cx, enemy.z - cz) <= radius + enemy.radius;
          const hitTwin = twinCenter
            ? Math.hypot(enemy.x - twinCenter.x, enemy.z - twinCenter.z) <=
              radius * 0.9 + enemy.radius
            : false;
          if (!hitMain && !hitTwin) continue;
          const wasAlive = enemy.hp > 0;
          const dealt = this.computeHitDamage(p, enemy, dmg * 1.15);
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          this.applyLifesteal(p, dealt);
          this.creditOwnerKill(p, enemy, wasAlive);
          enemy.bielTemporalMark = {
            ownerId: p.id,
            recordX: enemy.x,
            recordZ: enemy.z,
            remaining: markDuration,
            duration: markDuration,
            inSewer: enemy.inSewer,
          };
          this.applyBielAnnotationAndCorrelation(p, enemy, 'instante', dmg);
          this.pendingEvents.push({
            type: 'EnemyHit',
            x: enemy.x,
            z: enemy.z,
            inSewer: enemy.inSewer,
          });
        }

        this.pendingEvents.push({
          type: 'BielTemporalCast',
          x: cx,
          z: cz,
          radius,
          duration: markDuration,
          twinX: twinCenter?.x,
          twinZ: twinCenter?.z,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: p.x,
          z: p.z,
          targetX: cx,
          targetZ: cz,
          yaw,
          radius,
          duration: markDuration,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      // skill === 'chuvaDePedras' -> R: Axioma da Realidade
      if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
      const maxDist = 10.5 * rangeMult;
      const dist =
        targetDist !== undefined && Number.isFinite(targetDist)
          ? Math.min(maxDist, Math.max(0.8, targetDist))
          : Math.min(maxDist, 6.0);
      const [cx, cz] = this.constrainPosition(
        p.x + nx * dist,
        p.z + nz * dist,
        p.z,
        p.x,
        p.inSewer,
      );
      const radius = 5.8 * areaMult;
      const duration = 2.5;
      p.yaw = yaw;
      p.castAnimTimer = 0.62;
      p.bielSkillCooldowns.chuvaDePedras = Number(
        (getHeroSkillMeta(char, 'chuvaDePedras').cooldown * cdrScale).toFixed(1),
      );
      this.bielAxiomZones.push({
        id: this.allocId(),
        ownerId: p.id,
        x: cx,
        z: cz,
        radius,
        timer: duration,
        duration,
        damage: dmg,
        inSewer: p.inSewer,
      });
      this.pendingEvents.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        x: p.x,
        z: p.z,
        targetX: cx,
        targetZ: cz,
        yaw,
        radius,
        duration,
        playerId: p.id,
        inSewer: p.inSewer,
      });
      return;
    }

    if (char === 'francis') {
      const col = p.francisColossus;
      if (col?.active) {
        if (skill === 'chuvaDePedras') {
          this.recallFrancisColossus(p, false);
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: p.x,
            z: p.z,
            targetX: p.x,
            targetZ: p.z,
            yaw: p.yaw,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }
        if (!col.skillCooldowns) {
          col.skillCooldowns = { bolaDeFogo: 0, estacaDeGelo: 0, laminaDeAgua: 0 };
        }
        if ((col.skillCooldowns[skill] ?? 0) > 0) return;

        col.yaw = yaw;
        const colDmg = dmg * 1.15 + col.maxHp * 0.05;

        if (skill === 'bolaDeFogo') {
          col.skillCooldowns.bolaDeFogo = Number((4.0 * cdrScale).toFixed(1));
          col.castAnimTimer = 0.52;
          col.castSkillKind = 'bolaDeFogo';
          col.castAnimDuration = 0.52;
          const slamX = col.x + nx * 2.2;
          const slamZ = col.z + nz * 2.2;
          const outerRadius = 4.9 * areaMult;
          const innerRadius = 2.35 * areaMult;
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(col.inSewer)) continue;
            const d = Math.hypot(enemy.x - slamX, enemy.z - slamZ);
            if (d <= outerRadius + enemy.radius) {
              const wasAlive = enemy.hp > 0;
              const isCenter = d <= innerRadius + enemy.radius * 0.4;
              const dealt = this.computeHitDamage(p, enemy, colDmg * (isCenter ? 1.65 : 1.15));
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.6 * durMult);
              const kb = enemy.isBoss ? 0.65 : 2.25;
              const kLen = Math.max(0.01, Math.hypot(enemy.x - col.x, enemy.z - col.z));
              enemy.x += ((enemy.x - col.x) / kLen) * kb;
              enemy.z += ((enemy.z - col.z) / kLen) * kb;
              this.creditOwnerKill(p, enemy, wasAlive);
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
          this.pendingEvents.push({
            type: 'FrancisColossusPunch',
            x: slamX,
            z: slamZ,
            yaw,
            isQuake: true,
            radius: outerRadius,
            playerId: p.id,
            inSewer: col.inSewer,
          });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            x: col.x,
            z: col.z,
            targetX: slamX,
            targetZ: slamZ,
            yaw,
            radius: outerRadius,
            playerId: p.id,
            inSewer: col.inSewer,
          });
          return;
        }

        if (skill === 'estacaDeGelo') {
          col.skillCooldowns.estacaDeGelo = Number((6.5 * cdrScale).toFixed(1));
          col.castAnimTimer = 0.44;
          col.castSkillKind = 'estacaDeGelo';
          col.castAnimDuration = 0.44;
          const shieldAmt = Math.round(col.maxHp * 0.24 + u.escudo * 16);
          col.maxShield = shieldAmt;
          col.shield = shieldAmt;
          col.fortalezaTimer = 4.0 * durMult;
          this.pendingEvents.push({
            type: 'FrancisColossusFortress',
            x: col.x,
            z: col.z,
            radius: 3.2,
            playerId: p.id,
            inSewer: col.inSewer,
          });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            x: col.x,
            z: col.z,
            targetX: col.x,
            targetZ: col.z,
            yaw,
            radius: 3.2,
            duration: col.fortalezaTimer,
            playerId: p.id,
            inSewer: col.inSewer,
          });
          return;
        }

        col.skillCooldowns.laminaDeAgua = Number((5.5 * cdrScale).toFixed(1));
        col.castAnimTimer = 0.44;
        col.castSkillKind = 'laminaDeAgua';
        col.castAnimDuration = 0.44;
        col.dashTimer = 0.42;
        col.dashVx = nx * 16.5;
        col.dashVz = nz * 16.5;
        p.francisColossusDashHitIds = [];
        this.pendingEvents.push({
          type: 'FrancisColossusDash',
          x: col.x,
          z: col.z,
          yaw,
          playerId: p.id,
          inSewer: col.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: col.x,
          z: col.z,
          targetX: col.x + nx * 6.5,
          targetZ: col.z + nz * 6.5,
          yaw,
          playerId: p.id,
          inSewer: col.inSewer,
        });
        return;
      }

      if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
      p.yaw = yaw;
      p.bielSkillCooldowns[skill] = Number(
        (getHeroSkillMeta(char, skill).cooldown * cdrScale).toFixed(1),
      );

      if (skill === 'bolaDeFogo') {
        p.castAnimTimer = 0.5;
        const reach = 5.8 * areaMult;
        const cosHalfAngle = Math.cos((48 * Math.PI) / 180);
        let hitCount = 0;
        let hitBoss = false;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          const dx = enemy.x - p.x;
          const dz = enemy.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= reach + enemy.radius) {
            const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
            if (dot >= cosHalfAngle || dist <= 1.65 + enemy.radius * 0.4) {
              const wasAlive = enemy.hp > 0;
              const isCenter = dist <= 2.75 + enemy.radius * 0.35 || dot >= 0.94;
              const dealt = this.computeHitDamage(
                p,
                enemy,
                (dmg * 1.15 + p.maxHp * 0.04) * (isCenter ? 1.75 : 1.2),
              );
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.8 * durMult);
              this.applyLifesteal(p, dealt);
              this.applyEnemyDot(p, enemy);
              this.creditOwnerKill(p, enemy, wasAlive);
              hitCount += 1;
              if (enemy.isBoss) hitBoss = true;
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
        }
        if (hitCount > 0) {
          const gain = hitBoss ? 3 : 2;
          p.francisGraniteStacks = Math.min(
            FRANCIS_MAX_GRANITE_STACKS,
            (p.francisGraniteStacks ?? 0) + gain,
          );
        }
        this.pendingEvents.push({
          type: 'FrancisSeismicSlam',
          x: p.x,
          z: p.z,
          yaw,
          reach,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: p.x,
          z: p.z,
          targetX: p.x + nx * reach,
          targetZ: p.z + nz * reach,
          yaw,
          radius: reach,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'estacaDeGelo') {
        p.castAnimTimer = 0.44;
        const shieldAmt = Math.round(p.maxHp * 0.26 + 22 + u.escudo * 12);
        p.francisMountainShield = shieldAmt;
        p.francisMountainSkinTimer = 4.5 * durMult;
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: p.x,
          z: p.z,
          targetX: p.x,
          targetZ: p.z,
          yaw,
          radius: 3.8 * areaMult,
          duration: p.francisMountainSkinTimer,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'laminaDeAgua') {
        p.castAnimTimer = 0.42;
        const dashSpd = 21.5 * (1 + Math.min(0.35, u.impulso * 0.05));
        p.francisTectonicDash = {
          timer: 0.35,
          vx: nx * dashSpd,
          vz: nz * dashSpd,
          yaw,
          hitIds: [],
          dmg: dmg + p.maxHp * 0.04,
        };
        this.pendingEvents.push({
          type: 'HeroDash',
          character: char,
          x: p.x,
          z: p.z,
          yaw,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          x: p.x,
          z: p.z,
          targetX: p.x + nx * 7.5,
          targetZ: p.z + nz * 7.5,
          yaw,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      // R — Despertar do Colosso
      p.bielSkillCooldowns.chuvaDePedras = 0;
      p.francisTectonicDash = null;
      p.castAnimTimer = 0.65;
      const baseProfileHp = CHAR_BASE.francis.hp;
      const bonusHp = Math.max(0, p.maxHp - baseProfileHp);
      const curHpRatio = Math.max(
        0.05,
        Math.min(1, p.hp / Math.max(1, p.maxHp)),
      );
      p.maxHp = baseProfileHp;
      p.hp = Math.max(
        1,
        Math.min(baseProfileHp, Math.round(baseProfileHp * curHpRatio)),
      );

      const spawnDist = 2.4;
      const [colX, colZ] = this.constrainActorPosition(
        p.x,
        p.z,
        p.x + nx * spawnDist,
        p.z + nz * spawnDist,
        Boolean(p.inSewer),
      );
      const colossusMaxHp = Math.round(
        baseProfileHp * 1.45 + bonusHp * 2.0 + u.poderArcano * 15,
      );
      const mountainActive = (p.francisMountainSkinTimer ?? 0) > 0;
      const mountainCarryShield = Math.round(p.francisMountainShield ?? 0);
      p.francisMountainShield = 0;
      p.francisMountainSkinTimer = 0;
      const duration = FRANCIS_COLOSSUS_DURATION * durMult;

      p.francisColossus = {
        active: true,
        ownerId: p.id,
        x: colX,
        z: colZ,
        yaw,
        hp: colossusMaxHp,
        maxHp: colossusMaxHp,
        shield: mountainCarryShield,
        maxShield: mountainCarryShield,
        timer: duration,
        maxDuration: duration,
        transferredMaxHp: bonusHp,
        armorBonus: FRANCIS_PASSIVE_ARMOR + u.armadura * 0.08 + (mountainActive ? 0.32 : 0),
        resBonus: u.resistencia * 0.08 + (mountainActive ? 0.32 : 0),
        fortalezaTimer: 0,
        dashTimer: 0,
        castAnimTimer: 0.45,
        castSkillKind: null,
        castAnimDuration: 0.45,
        hurtFlash: 0,
        comboStep: 0,
        skillCooldowns: { bolaDeFogo: 0, estacaDeGelo: 0, laminaDeAgua: 0 },
        inSewer: p.inSewer,
      };
      this.pendingEvents.push({
        type: 'FrancisColossusAwaken',
        x: p.x,
        z: p.z,
        colossusX: colX,
        colossusZ: colZ,
        playerId: p.id,
        inSewer: p.inSewer,
      });
      this.pendingEvents.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        x: p.x,
        z: p.z,
        targetX: colX,
        targetZ: colZ,
        yaw,
        duration,
        playerId: p.id,
        inSewer: p.inSewer,
      });
      return;
    }

    if (char === 'martins') {
      if (skill === 'bolaDeFogo') {
        if (p.martinsCapoeira) {
          const cap = p.martinsCapoeira;
          const execStep = cap.nextStep;
          cap.yaw = yaw;
          cap.accelerated = true;
          cap.bonusGranted = this.executeMartinsCapoeiraStep(
            p,
            execStep,
            yaw,
            true,
            cap.hitCounts,
            cap.bonusGranted,
          );
          if (execStep === 2) {
            cap.nextStep = 3;
            cap.timer = 0.14;
          } else {
            p.martinsCapoeira = null;
          }
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: p.x,
            z: p.z,
            targetX: p.x + nx * 3.0,
            targetZ: p.z + nz * 3.0,
            yaw,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        p.bielSkillCooldowns[skill] = Number(
          (getHeroSkillMeta(char, skill).cooldown * cdrScale).toFixed(1),
        );
        const hitCounts: Record<number, number> = {};
        const bonusGranted = this.executeMartinsCapoeiraStep(
          p,
          1,
          yaw,
          false,
          hitCounts,
          false,
        );
        p.martinsCapoeira = {
          nextStep: 2,
          timer: 0.26,
          accelerated: false,
          yaw,
          hitCounts,
          bonusGranted,
          inSewer: p.inSewer,
        };
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: p.x,
          z: p.z,
          targetX: p.x + nx * 3.0,
          targetZ: p.z + nz * 3.0,
          yaw,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'estacaDeGelo') {
        const counterReady =
          Boolean(p.martinsGuardBlocked) && (p.martinsGuardCounterTimer ?? 0) > 0;
        if (counterReady) {
          p.martinsGuardTimer = 0;
          p.martinsGuardBlocked = false;
          p.martinsGuardCounterTimer = 0;
          p.yaw = yaw;
          p.castAnimTimer = 0.48;
          p.martinsLastStrikeForm = 'soco';
          const reach = 3.55 * (1 + u.alcance * 0.1) * areaMult;
          let counterHits = 0;
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
            const dx = enemy.x - p.x;
            const dz = enemy.z - p.z;
            const d = Math.hypot(dx, dz);
            const dot = d > 0.01 ? (dx / d) * nx + (dz / d) * nz : 1.0;
            if (d <= reach + enemy.radius && dot >= -0.05) {
              const wasAlive = enemy.hp > 0;
              const dealt = this.computeHitDamage(p, enemy, dmg * 2.15);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.applyEnemyDot(p, enemy);
              const kb = enemy.isBoss ? 0.55 : 1.75;
              enemy.x += nx * kb;
              enemy.z += nz * kb;
              this.creditOwnerKill(p, enemy, wasAlive);
              counterHits += 1;
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
          if (counterHits > 0) {
            p.martinsCadenceStacks = Math.min(
              MARTINS_MAX_CADENCE_STACKS,
              (p.martinsCadenceStacks ?? 0) + 2,
            );
            p.martinsCadenceTimer = MARTINS_CADENCE_HOLD_DURATION;
          }
          this.pendingEvents.push({
            type: 'MartinsGuardCounter',
            x: p.x + nx * 1.25,
            z: p.z + nz * 1.25,
            yaw,
            radius: reach,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'recast',
            x: p.x,
            z: p.z,
            targetX: p.x + nx * reach,
            targetZ: p.z + nz * reach,
            yaw,
            radius: reach,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        p.bielSkillCooldowns[skill] = Number(
          (getHeroSkillMeta(char, skill).cooldown * cdrScale).toFixed(1),
        );
        p.yaw = yaw;
        p.castAnimTimer = 0.36;
        const guardDur = MARTINS_GUARD_DURATION * durMult;
        p.martinsGuardTimer = guardDur;
        p.martinsGuardBlocked = false;
        p.martinsGuardCounterTimer = 0;
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: p.x,
          z: p.z,
          targetX: p.x + nx * 2.2,
          targetZ: p.z + nz * 2.2,
          yaw,
          duration: guardDur,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'laminaDeAgua') {
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        p.bielSkillCooldowns[skill] = Number(
          (getHeroSkillMeta(char, skill).cooldown * cdrScale).toFixed(1),
        );
        p.yaw = yaw;
        p.castAnimTimer = 0.42;
        const maxDist = 8.5 * rangeMult;
        const dist =
          targetDist !== undefined && Number.isFinite(targetDist)
            ? Math.min(maxDist, Math.max(1.2, targetDist))
            : Math.min(maxDist, 6.2);
        const fromX = p.x;
        const fromZ = p.z;
        const [toX, toZ] = this.constrainPosition(
          fromX + nx * dist,
          fromZ + nz * dist,
          fromZ,
          fromX,
          p.inSewer,
        );
        p.x = toX;
        p.z = toZ;
        p.velX = 0;
        p.velZ = 0;

        const waveRadius = 3.2 * areaMult;
        let nearEnemy = false;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          const d = Math.hypot(enemy.x - toX, enemy.z - toZ);
          if (d <= waveRadius + enemy.radius) {
            const wasAlive = enemy.hp > 0;
            const dealt = this.computeHitDamage(p, enemy, dmg * 0.72);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            this.applyLifesteal(p, dealt);
            this.creditOwnerKill(p, enemy, wasAlive);
            this.pendingEvents.push({
              type: 'EnemyHit',
              x: enemy.x,
              z: enemy.z,
              inSewer: enemy.inSewer,
            });
          }
          if (d <= 4.8 * areaMult + enemy.radius) {
            nearEnemy = true;
          }
        }
        if (nearEnemy) {
          p.martinsStepReachBuffTimer = MARTINS_STEP_REACH_DURATION * durMult;
        }
        if ((p.martinsCadenceStacks ?? 0) > 0) {
          p.martinsCadenceTimer = Math.max(
            p.martinsCadenceTimer ?? 0,
            MARTINS_CADENCE_HOLD_DURATION,
          );
        }

        this.pendingEvents.push({
          type: 'MartinsWorldStep',
          fromX,
          fromZ,
          toX,
          toZ,
          yaw,
          waveRadius,
          rangeBuffed: nearEnemy,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: fromX,
          z: fromZ,
          targetX: toX,
          targetZ: toZ,
          yaw,
          radius: waveRadius,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
      p.bielSkillCooldowns[skill] = Number(
        (getHeroSkillMeta(char, skill).cooldown * cdrScale).toFixed(1),
      );
      p.yaw = yaw;
      p.castAnimTimer = 0.55;
      const empowered =
        (p.martinsCadenceStacks ?? 0) >= MARTINS_MAX_CADENCE_STACKS;
      const duration = MARTINS_RODA_DURATION * durMult;
      p.martinsRoda = {
        timer: duration,
        duration,
        stepTimer: 0.04,
        stepIndex: 0,
        empowered,
        yaw,
        targetDx: nx,
        targetDz: nz,
        inSewer: p.inSewer,
      };
      this.pendingEvents.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        variant: 'cast',
        x: p.x,
        z: p.z,
        targetX: p.x + nx * 3.8,
        targetZ: p.z + nz * 3.8,
        yaw,
        radius: (empowered ? 5.2 : 3.8) * areaMult,
        duration,
        playerId: p.id,
        inSewer: p.inSewer,
      });
      return;
    }

    if (char === 'taiga') {
      const tigerForm = Boolean(p.taigaTigerForm);
      const baseDmg = this.getEffectiveDamage(p);
      const maxCd = this.getPlayerSkillMaxCooldown(p, skill);

      if (!tigerForm) {
        if (skill === 'bolaDeFogo') {
          const recastReady = (p.taigaQRecastTimer ?? 0) > 0;
          if (!recastReady && (p.bielSkillCooldowns[skill] ?? 0) > 0) return;
          const step: 1 | 2 = recastReady ? 2 : 1;
          if (recastReady) {
            p.taigaQRecastTimer = 0;
            p.bielSkillCooldowns[skill] = maxCd;
          } else {
            p.taigaQRecastTimer = TAIGA_Q_RECAST_WINDOW * durMult;
            p.bielSkillCooldowns[skill] = 0;
          }
          p.yaw = yaw;
          p.castAnimTimer = 0.36;
          const radius = 3.85 * areaMult;
          const innerDualR = radius * 0.76;
          const burnDps = Math.max(
            10 + baseDmg * 0.28,
            (4 + u.danoContinuo * 4.5) * (1 + u.poderArcano * 0.08),
          );
          const burnDur = 3.2 * durMult;
          let doubleHitCount = 0;

          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
            const dx = enemy.x - p.x;
            const dz = enemy.z - p.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= radius + enemy.radius) {
              const wasAlive = enemy.hp > 0;
              const dot = dist > 0.01 ? (dx / dist) * nx + (dz / dist) * nz : 1.0;
              const hitBothBlades = dist <= innerDualR + enemy.radius * 0.45 && dot >= -0.25;
              const totalMult = hitBothBlades ? 1.95 : 1.35;
              if (hitBothBlades) doubleHitCount += 1;
              const dealt = this.computeHitDamage(p, enemy, dmg * totalMult);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, burnDur);
              enemy.dotDps = Math.max(enemy.dotDps ?? 0, burnDps);
              enemy.dotOwnerId = p.id;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, enemy, wasAlive);
              this.recordTaigaEnemyDamage(
                p,
                enemy,
                (dist <= 3.6 + enemy.radius ? TAIGA_ESSENCE_MELEE : TAIGA_ESSENCE_RANGED) +
                  (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
              );
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }

          this.pendingEvents.push({
            type: 'TaigaIncandescentSlash',
            step,
            x: p.x,
            z: p.z,
            yaw,
            radius,
            doubleHitCount,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: step === 2 ? 'recast' : 'cast',
            x: p.x,
            z: p.z,
            targetX: p.x + nx * radius,
            targetZ: p.z + nz * radius,
            yaw,
            radius,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }

        if (skill === 'estacaDeGelo') {
          const guardActive = (p.taigaGuardTimer ?? 0) > 0 && (p.taigaGuardShield ?? 0) > 0;
          if (guardActive) {
            p.yaw = yaw;
            p.castAnimTimer = 0.34;
            this.detonateTaigaGuardianBlessing(p);
            this.pendingEvents.push({
              type: 'BielSkillCast',
              skill,
              character: char,
              variant: 'recast',
              x: p.x,
              z: p.z,
              targetX: p.x,
              targetZ: p.z,
              yaw,
              radius: 4.15 * areaMult,
              playerId: p.id,
              inSewer: p.inSewer,
            });
            return;
          }
          if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
          p.bielSkillCooldowns[skill] = 0;
          p.yaw = yaw;
          p.castAnimTimer = 0.36;
          const guardDur = TAIGA_GUARD_DURATION * durMult;
          const guardShield = Math.round(p.maxHp * 0.22 + 20 + u.escudo * 12);
          p.taigaGuardTimer = guardDur;
          p.taigaGuardShield = guardShield;
          p.taigaGuardStoredEnergy = 0;
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'cast',
            x: p.x,
            z: p.z,
            targetX: p.x,
            targetZ: p.z,
            yaw,
            radius: 4.15 * areaMult,
            duration: guardDur,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }

        if (skill === 'laminaDeAgua') {
          if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
          p.bielSkillCooldowns[skill] = maxCd;
          p.yaw = yaw;
          p.castAnimTimer = 0.34;
          const dashSpd = 24.0 * (1 + Math.min(0.35, u.impulso * 0.04));
          const fireRadius = 1.85 * areaMult;
          const fireDps = 14 + baseDmg * 0.45 + u.danoContinuo * 4.0;
          this.taigaFireZones.push({
            id: this.allocId(),
            ownerId: p.id,
            x: p.x,
            z: p.z,
            radius: fireRadius,
            remaining: 3.2 * durMult,
            tickTimer: 0.15,
            dps: fireDps,
            inSewer: p.inSewer,
          });
          p.taigaFlameDash = {
            timer: 0.26,
            vx: nx * dashSpd,
            vz: nz * dashSpd,
            yaw,
            hitIds: [],
            dmg: dmg * 1.15,
            trailTimer: 0.07,
            anyHit: false,
            inSewer: p.inSewer,
          };
          this.pendingEvents.push({
            type: 'HeroDash',
            character: char,
            x: p.x,
            z: p.z,
            yaw,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          this.pendingEvents.push({
            type: 'BielSkillCast',
            skill,
            character: char,
            variant: 'cast',
            x: p.x,
            z: p.z,
            targetX: p.x + nx * 6.5,
            targetZ: p.z + nz * 6.5,
            yaw,
            radius: fireRadius,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          return;
        }

        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        p.bielSkillCooldowns[skill] = maxCd;
        p.yaw = yaw;
        p.castAnimTimer = 0.56;
        const impactX = p.x + nx * 2.35;
        const impactZ = p.z + nz * 2.35;
        const radius = 4.5 * areaMult;
        const centerRadius = 2.35 * areaMult;

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          const d = Math.hypot(enemy.x - impactX, enemy.z - impactZ);
          if (d <= radius + enemy.radius) {
            const wasAlive = enemy.hp > 0;
            const missingRatio = Math.max(0, Math.min(1, 1 - enemy.hp / Math.max(1, enemy.maxHp)));
            const isCenter = d <= centerRadius + enemy.radius * 0.4;
            const totalMult = 2.15 * (1 + missingRatio * 0.75) * (isCenter ? 1.35 : 1.0);
            const dealt = this.computeHitDamage(p, enemy, dmg * totalMult);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 2.0 * durMult);
            this.applyLifesteal(p, dealt);
            this.applyEnemyDot(p, enemy);
            this.creditOwnerKill(p, enemy, wasAlive);
            this.recordTaigaEnemyDamage(
              p,
              enemy,
              (Math.hypot(enemy.x - p.x, enemy.z - p.z) <= 3.6 + enemy.radius
                ? TAIGA_ESSENCE_MELEE
                : TAIGA_ESSENCE_RANGED) + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
            );
            this.pendingEvents.push({
              type: 'EnemyHit',
              x: enemy.x,
              z: enemy.z,
              inSewer: enemy.inSewer,
            });
          }
        }

        this.pendingEvents.push({
          type: 'TaigaCelestialJudgement',
          x: impactX,
          z: impactZ,
          yaw,
          radius,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: p.x,
          z: p.z,
          targetX: impactX,
          targetZ: impactZ,
          yaw,
          radius,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      // === FORMA DE TIGRESA — PREDADORA ===
      if (skill === 'bolaDeFogo') {
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;
        p.bielSkillCooldowns[skill] = maxCd;
        const reach = 3.65 * (1 + u.alcance * 0.1) * areaMult;
        const firstHitIds: number[] = [];
        this.executeTaigaTigerQStep(p, 1, yaw, dmg, reach, firstHitIds);
        p.taigaTigerQPending = {
          timer: 0.18,
          yaw,
          firstHitIds,
          dmg,
          reach: reach * 1.05,
          inSewer: p.inSewer,
        };
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: p.x,
          z: p.z,
          targetX: p.x + nx * reach,
          targetZ: p.z + nz * reach,
          yaw,
          radius: reach,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'estacaDeGelo') {
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0 || p.taigaRoarPending) return;
        p.bielSkillCooldowns[skill] = maxCd;
        p.yaw = yaw;
        p.castAnimTimer = TAIGA_ROAR_WINDUP_DURATION;
        const windupDur = TAIGA_ROAR_WINDUP_DURATION;
        const radius = 4.9 * areaMult;
        p.taigaRoarWindupTimer = windupDur;
        p.taigaRoarPending = {
          timer: windupDur,
          duration: windupDur,
          radius,
          dmg,
          durMult,
          inSewer: p.inSewer,
        };
        this.pendingEvents.push({
          type: 'TaigaRoarWindup',
          x: p.x,
          z: p.z,
          duration: windupDur,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: p.x,
          z: p.z,
          targetX: p.x,
          targetZ: p.z,
          yaw,
          radius,
          duration: windupDur,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if (skill === 'laminaDeAgua') {
        if ((p.bielSkillCooldowns[skill] ?? 0) > 0 || p.taigaLeap) return;
        p.bielSkillCooldowns[skill] = maxCd;
        p.yaw = yaw;
        p.castAnimTimer = TAIGA_LEAP_DURATION;

        const maxDist = 8.8 * rangeMult;
        const dist =
          targetDist !== undefined && Number.isFinite(targetDist)
            ? Math.min(maxDist, Math.max(1.5, targetDist))
            : Math.min(maxDist, 6.8);
        const fromX = p.x;
        const fromZ = p.z;
        const [toX, toZ] = resolveTaigaLeapTrajectory(
          fromX,
          fromZ,
          fromX + nx * dist,
          fromZ + nz * dist,
          {
            inSewer: Boolean(p.inSewer),
            zone2Unlocked: this.zone2Unlocked,
            zone3Unlocked: this.zone3Unlocked,
            zone4Unlocked: this.zone4Unlocked,
          },
          (px, pz, lx, lz) =>
            this.constrainActorPosition(px, pz, lx, lz, Boolean(p.inSewer)),
        );

        const impactRadius = 3.7 * areaMult;
        const castId = this.allocId();
        p.invulnTimer = Math.max(p.invulnTimer, 0.18);
        p.taigaLeap = {
          timer: TAIGA_LEAP_DURATION,
          duration: TAIGA_LEAP_DURATION,
          fromX,
          fromZ,
          toX,
          toZ,
          yaw,
          radius: impactRadius,
          dmg,
          castId,
          inSewer: p.inSewer,
        };
        this.pendingEvents.push({
          type: 'TaigaHunterLeap',
          fromX,
          fromZ,
          toX,
          toZ,
          yaw,
          radius: impactRadius,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        this.pendingEvents.push({
          type: 'BielSkillCast',
          skill,
          character: char,
          variant: 'cast',
          x: fromX,
          z: fromZ,
          targetX: toX,
          targetZ: toZ,
          yaw,
          radius: impactRadius,
          duration: TAIGA_LEAP_DURATION,
          playerId: p.id,
          inSewer: p.inSewer,
        });
        return;
      }

      if ((p.bielSkillCooldowns[skill] ?? 0) > 0 || p.taigaPredatorExec) return;
      const execRange = 11.5 * rangeMult;
      const aimX = p.x + nx * Math.min(execRange, Math.max(2.0, targetDist ?? 6.0));
      const aimZ = p.z + nz * Math.min(execRange, Math.max(2.0, targetDist ?? 6.0));
      let bestEnemy: ServerEnemy | null = null;
      let bestScore = Infinity;
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
        const dPlayer = Math.hypot(enemy.x - p.x, enemy.z - p.z);
        if (dPlayer > execRange + enemy.radius) continue;
        const dAim = Math.hypot(enemy.x - aimX, enemy.z - aimZ);
        const score = dAim * 0.75 + dPlayer * 0.25;
        if (score < bestScore) {
          bestScore = score;
          bestEnemy = enemy;
        }
      }
      if (!bestEnemy) return;

      p.bielSkillCooldowns[skill] = maxCd;
      const execYaw = Math.atan2(bestEnemy.x - p.x, bestEnemy.z - p.z);
      p.yaw = execYaw;
      p.castAnimTimer = 0.72;
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      p.taigaPredatorExec = {
        targetId: bestEnemy.id,
        phase: 'pursuit',
        timer: 0.3,
        slashesLeft: 3,
        slashTimer: 0.08,
        dmg,
        yaw: execYaw,
        durMult,
        inSewer: p.inSewer,
      };
      this.pendingEvents.push({
        type: 'BielSkillCast',
        skill,
        character: char,
        variant: 'cast',
        x: p.x,
        z: p.z,
        targetX: bestEnemy.x,
        targetZ: bestEnemy.z,
        yaw: execYaw,
        radius: 2.8,
        playerId: p.id,
        inSewer: p.inSewer,
      });
      return;
    }

    if ((p.bielSkillCooldowns[skill] ?? 0) > 0) return;

    p.yaw = yaw;
    p.castAnimTimer = 0.44;
    p.bielSkillCooldowns[skill] = Number(
      (getHeroSkillMeta(char, skill).cooldown * cdrScale).toFixed(1),
    );

    let targetX = p.x + nx * 8;
    let targetZ = p.z + nz * 8;
    let castRadius: number | undefined;
    let castDuration: number | undefined;

    if (skill === 'bolaDeFogo') {
      const expRadius = 3.6 * areaMult;
      this.orbs.push({
        id: this.allocId(),
        ownerId: p.id,
        kind: 'fireball',
        x: p.x + nx * 1.0,
        y: 1.25,
        z: p.z + nz * 1.0,
        vx: nx * 16.5 * orbSpeedScale,
        vz: nz * 16.5 * orbSpeedScale,
        damage: dmg * 1.45,
        ttl: 0.62 * rangeMult * durMult,
        pierceLeft: 0,
        ricochetLeft: 0,
        hitIds: [],
        extraRadius: 0.62 * areaMult,
        explosionRadius: expRadius,
        lifestealFlat: elyDrain,
        inSewer: p.inSewer,
      });
      castRadius = expRadius;
    } else if (skill === 'estacaDeGelo') {
      this.orbs.push({
        id: this.allocId(),
        ownerId: p.id,
        kind: 'ice_spike',
        x: p.x + nx * 1.0,
        y: 1.2,
        z: p.z + nz * 1.0,
        vx: nx * 24.5 * orbSpeedScale,
        vz: nz * 24.5 * orbSpeedScale,
        damage: dmg * 1.35,
        ttl: 0.48 * rangeMult * durMult,
        pierceLeft: 4 + u.perfuracao,
        ricochetLeft: 0,
        hitIds: [],
        extraRadius: 0.55 * areaMult,
        slowDuration: (char === 'ariana' ? 4.4 : 3.2) * durMult,
        lifestealFlat: elyDrain,
        inSewer: p.inSewer,
      });
    } else if (skill === 'laminaDeAgua') {
      this.orbs.push({
        id: this.allocId(),
        ownerId: p.id,
        kind: 'water_blade',
        x: p.x + nx * 1.2,
        y: 1.05,
        z: p.z + nz * 1.2,
        vx: nx * 18.0 * orbSpeedScale,
        vz: nz * 18.0 * orbSpeedScale,
        damage: dmg * 1.3,
        ttl: 0.5 * rangeMult * durMult,
        pierceLeft: 99,
        ricochetLeft: 0,
        hitIds: [],
        extraRadius: 1.65 * areaMult,
        knockbackDist: 2.0,
        lifestealFlat: elyDrain,
        inSewer: p.inSewer,
      });
    } else {
      const maxDist = 8.5 * rangeMult;
      const dist =
        targetDist !== undefined && Number.isFinite(targetDist)
          ? Math.min(maxDist, Math.max(1.5, targetDist))
          : Math.min(maxDist, 6.5);
      const [cx, cz] = this.constrainPosition(
        p.x + nx * dist,
        p.z + nz * dist,
        p.z,
        p.x,
        p.inSewer,
      );
      targetX = cx;
      targetZ = cz;
      const radius = 4.4 * areaMult;
      const duration = 1.45 * durMult;
      const waves = 4;
      const waveInterval = duration / waves;
      this.stoneRainZones.push({
        ownerId: p.id,
        x: targetX,
        z: targetZ,
        radius,
        damagePerWave: dmg * 0.72,
        wavesLeft: waves,
        waveTimer: 0.2,
        waveInterval,
        inSewer: p.inSewer,
        lifestealFlat: elyDrain,
      });
      castRadius = radius;
      castDuration = duration;
    }

    this.pendingEvents.push({
      type: 'BielSkillCast',
      skill,
      character: char,
      x: p.x,
      z: p.z,
      targetX,
      targetZ,
      yaw,
      radius: castRadius,
      duration: castDuration,
      playerId: p.id,
      inSewer: p.inSewer,
    });
  }

  private detonateFireball(
    ownerId: string,
    x: number,
    z: number,
    radius: number,
    aoeDamage: number,
    skipEnemyId?: number,
    inSewer = false,
    lifestealFlat = 0,
  ): void {
    const owner = this.players.get(ownerId);
    const u = owner?.upgrades;
    const durMult = u ? 1 + u.duracao * 0.12 : 1;
    const burnDur = 3.2 * durMult;
    const burnDps =
      owner && u
        ? (10 + u.danoContinuo * 5 + this.getEffectiveDamage(owner) * 0.35) *
          (1 + u.poderArcano * 0.08)
        : 14;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(inSewer)) continue;
      const d = Math.hypot(enemy.x - x, enemy.z - z);
      if (d <= radius + enemy.radius) {
        if (enemy.id !== skipEnemyId) {
          const wasAlive = enemy.hp > 0;
          const dealt = owner ? this.computeHitDamage(owner, enemy, aoeDamage) : aoeDamage;
          enemy.hp -= dealt;
          enemy.hitFlash = 1.0;
          if (owner) {
            this.applyLifesteal(owner, dealt);
            if (lifestealFlat > 0) {
              owner.hp = Math.min(owner.maxHp, owner.hp + lifestealFlat);
            }
          }
          if (wasAlive && enemy.hp <= 0 && owner) {
            owner.totalKills += 1;
            this.advanceQuestKill(owner, enemy.zone);
          }
        }
        enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, burnDur);
        enemy.dotDps = Math.max(enemy.dotDps ?? 0, burnDps);
        enemy.dotOwnerId = ownerId;
      }
    }
    this.pendingEvents.push({
      type: 'FireballExploded',
      x,
      z,
      radius,
      inSewer,
    });
  }

  public upgradeCost(p: ServerPlayer, kind: UpgradeKind): number {
    const field = UPGRADE_FIELD_MAP[kind];
    const level = p.upgrades[field] ?? 0;
    return Math.round(UPGRADE_BASE_COST[kind] * Math.pow(1.28, level) + level * 12);
  }

  private isNearAltar(p: ServerPlayer): boolean {
    return (
      !p.inSewer &&
      Math.hypot(p.x - ALTAR_POS.x, p.z - ALTAR_POS.z) <= ALTAR_RADIUS + 1.2
    );
  }

  private isNearCityAltar(p: ServerPlayer): boolean {
    return (
      !p.inSewer &&
      Math.hypot(p.x - CITY_ALTAR_POS.x, p.z - CITY_ALTAR_POS.z) <=
        CITY_ALTAR_RADIUS + 1.4
    );
  }

  private isNearUpgradeLocation(p: ServerPlayer): boolean {
    return this.isNearAltar(p) || this.isNearCityAltar(p);
  }

  public buyUpgrade(playerId: string, kind: UpgradeKind): void {
    const p = this.players.get(playerId);
    if (!p || !(kind in UPGRADE_FIELD_MAP)) return;
    const cost = this.upgradeCost(p, kind);
    if (p.gold < cost) return;
    p.gold -= cost;

    const field = UPGRADE_FIELD_MAP[kind];
    p.upgrades[field] += 1;

    if (kind === 'PoderArcano') {
      p.damage += 5 + Math.floor(p.upgrades.poderArcano * 0.8);
    } else if (kind === 'Cadencia') {
      p.fireRate += 0.25;
    } else if (kind === 'Agilidade') {
      p.speed += 0.45;
    } else if (kind === 'Mochila') {
      p.maxCarry += 2;
    } else if (kind === 'Vitalidade') {
      p.maxHp += 20;
      p.hp = Math.min(p.maxHp, p.hp + 20);
    } else if (kind === 'Escudo') {
      p.maxShield = p.upgrades.escudo * 18;
      p.shield = Math.min(p.maxShield, p.shield + 18);
    } else if (kind === 'Ressurgimento') {
      p.reviveReady = true;
    }

    if (p.upgrades.reciclagem > 0) {
      const chance = Math.min(0.75, p.upgrades.reciclagem * 0.08);
      if (this.nextRand() < chance) {
        p.gold += Math.max(1, Math.round(cost * 0.3));
      }
    }

    if (this.isNearCityAltar(p) && p.returnPoint !== 'cidade') {
      p.returnPoint = 'cidade';
      this.pendingEvents.push({
        type: 'ReturnPointUpdated',
        point: 'cidade',
        playerId: p.id,
      });
    }
    this.pendingEvents.push({ type: 'UpgradePurchased', kind, playerId: p.id });
  }

  public buySkill(playerId: string, skill: BielSkillId): void {
    const p = this.players.get(playerId);
    if (!p) return;
    if (!(skill in BIEL_SKILL_COSTS)) return;
    if (!this.isNearUpgradeLocation(p)) return;
    if (p.unlockedSkills.includes(skill)) return;
    const cost = getHeroSkillMeta(p.character, skill).cost;
    if (p.gold < cost) return;
    p.gold -= cost;
    p.unlockedSkills.push(skill);
    if (p.equippedSkills.length < MAX_EQUIPPED_SKILLS && !p.equippedSkills.includes(skill)) {
      p.equippedSkills.push(skill);
    }
    if (this.isNearCityAltar(p) && p.returnPoint !== 'cidade') {
      p.returnPoint = 'cidade';
      this.pendingEvents.push({
        type: 'ReturnPointUpdated',
        point: 'cidade',
        playerId: p.id,
      });
    }
    this.pendingEvents.push({
      type: 'SkillPurchased',
      skill,
      cost,
      playerId: p.id,
    });
  }

  public toggleEquipSkill(playerId: string, skill: BielSkillId): void {
    const p = this.players.get(playerId);
    if (!p) return;
    if (!(skill in BIEL_SKILL_COSTS)) return;
    if (!p.unlockedSkills.includes(skill)) return;
    const idx = p.equippedSkills.indexOf(skill);
    if (idx >= 0) {
      p.equippedSkills.splice(idx, 1);
      return;
    }
    if (p.equippedSkills.length >= MAX_EQUIPPED_SKILLS) return;
    p.equippedSkills.push(skill);
  }

  public interactCitySanctuary(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || !this.isNearCityAltar(p)) return;
    if (p.returnPoint !== 'cidade') {
      p.returnPoint = 'cidade';
      this.pendingEvents.push({
        type: 'ReturnPointUpdated',
        point: 'cidade',
        playerId: p.id,
      });
    }
  }

  public interactCityNpcSell(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || p.z > -190.0 || p.carriedDrops.length === 0) return;
    const count = p.carriedDrops.length;
    const baseGold = p.carriedDrops.reduce((sum, d) => sum + DROP_GOLD[d], 0);
    const goldEarned = Math.round(baseGold * this.getGoldMultiplier(p));
    p.carriedDrops = [];
    p.gold += goldEarned;
    this.pendingEvents.push({
      type: 'DropsSold',
      count,
      goldEarned,
      atCity: true,
      playerId: p.id,
    });
  }

  public interactCityNpcService(
    playerId: string,
    kind: 'heal' | 'cooldowns' | 'wish',
    healAmount: number,
    goldCost: number,
    buffId?: CityBuffId,
  ): void {
    const p = this.players.get(playerId);
    if (!p || p.z > -190.0) return;
    const safeCost = Math.max(0, Math.min(50, Math.round(goldCost)));
    if (p.gold < safeCost) return;

    const resolvedBuffId: CityBuffId =
      buffId && buffId in CITY_BUFF_META
        ? buffId
        : kind === 'wish'
          ? 'fonte'
          : kind === 'cooldowns'
            ? 'arcano'
            : safeCost > 0
              ? 'taverna'
              : healAmount > 0
                ? 'padaria'
                : 'templo';
    const buffMeta = CITY_BUFF_META[resolvedBuffId];
    const existingBuff = p.activeBuffs.find((b) => b.id === resolvedBuffId);
    const buffNeedsRefresh =
      !existingBuff || existingBuff.remaining <= buffMeta.duration * 0.8;

    const needsHeal = p.hp < p.maxHp;
    const cds = p.bielSkillCooldowns;
    const hasCd =
      p.returnCooldown > 0 ||
      p.dashCooldown > 0 ||
      Boolean(
        cds &&
          (cds.bolaDeFogo > 0 ||
            cds.estacaDeGelo > 0 ||
            cds.laminaDeAgua > 0 ||
            cds.chuvaDePedras > 0),
      );
    if (kind === 'heal' && !needsHeal && !buffNeedsRefresh) return;
    if (kind === 'cooldowns' && !needsHeal && !hasCd && !buffNeedsRefresh) return;
    if (kind === 'wish' && !needsHeal && !buffNeedsRefresh) return;

    p.gold -= safeCost;
    if (healAmount <= 0) {
      p.hp = p.maxHp;
    } else {
      p.hp = Math.min(p.maxHp, p.hp + Math.min(100, Math.max(0, healAmount)));
    }
    if (kind === 'cooldowns') {
      p.returnCooldown = 0;
      p.dashCooldown = 0;
      p.bielSkillCooldowns = {
        bolaDeFogo: 0,
        estacaDeGelo: 0,
        laminaDeAgua: 0,
        chuvaDePedras: 0,
      };
    }

    const nextBuff: ActiveBuff = {
      id: resolvedBuffId,
      label: buffMeta.label,
      description: buffMeta.description,
      remaining: buffMeta.duration,
      duration: buffMeta.duration,
    };
    p.activeBuffs = p.activeBuffs.filter((b) => b.id !== resolvedBuffId);
    p.activeBuffs.push(nextBuff);
    this.pendingEvents.push({
      type: 'CityBuffApplied',
      buff: nextBuff,
      playerId: p.id,
    });
  }

  public unlockZone2(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || this.zone2Unlocked || !this.zone1BossDefeated) return;
    if (p.gold < ZONE2_UNLOCK_COST) return;
    p.gold -= ZONE2_UNLOCK_COST;
    this.zone2Unlocked = true;
    this.pendingEvents.push({ type: 'Zone2Unlocked', playerId: p.id });
  }

  public unlockZone3(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || this.zone3Unlocked || !this.zone2BossDefeated) return;
    if (p.gold < ZONE3_UNLOCK_COST) return;
    p.gold -= ZONE3_UNLOCK_COST;
    this.zone3Unlocked = true;
    this.zone2Unlocked = true;
    this.pendingEvents.push({ type: 'Zone3Unlocked', playerId: p.id });
  }

  public unlockZone4(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || this.zone4Unlocked || !this.zone3BossDefeated) return;
    if (p.gold < ZONE4_UNLOCK_COST) return;
    p.gold -= ZONE4_UNLOCK_COST;
    this.zone4Unlocked = true;
    this.zone3Unlocked = true;
    this.zone2Unlocked = true;
    this.pendingEvents.push({ type: 'Zone4Unlocked', playerId: p.id });
  }

  private isZoneBossDefeated(zone: ZoneId): boolean {
    if (zone === 1) return this.zone1BossDefeated;
    if (zone === 2) return this.zone2BossDefeated;
    if (zone === 3) return this.zone3BossDefeated;
    return false;
  }

  private advanceQuestKill(player: ServerPlayer, zone: ZoneId): void {
    const npcId: NpcId | null =
      zone === 1 ? 'npc_p1' : zone === 2 ? 'npc_p2' : zone === 3 ? 'npc_p3' : null;
    if (!npcId) return;
    const q = player.quests[npcId];
    const def = NPC_QUESTS[npcId];
    if (q.status === 'active') {
      q.progress = Math.min(def.targetKills, q.progress + 1);
      if (q.progress >= def.targetKills) {
        q.status = 'ready';
      }
    } else if (q.status === 'completed' && q.extraStatus === 'active') {
      q.extraProgress = Math.min(
        def.extraTargetKills,
        (q.extraProgress ?? 0) + 1,
      );
      if (q.extraProgress >= def.extraTargetKills) {
        q.extraStatus = 'ready';
      }
    }
  }

  public interactNpc(playerId: string, npcId?: NpcId): void {
    const p = this.players.get(playerId);
    if (!p) return;
    let targetId: NpcId | null = npcId ?? null;
    if (!targetId) {
      let bestDist = NPC_INTERACT_RADIUS;
      for (const id of ['npc_p1', 'npc_p2', 'npc_p3'] as NpcId[]) {
        const def = NPC_QUESTS[id];
        const d = Math.hypot(p.x - def.x, p.z - def.z);
        if (d <= bestDist) {
          bestDist = d;
          targetId = id;
        }
      }
    }
    if (!targetId || !(targetId in NPC_QUESTS)) return;
    const def = NPC_QUESTS[targetId];
    if (Math.hypot(p.x - def.x, p.z - def.z) > NPC_INTERACT_RADIUS + 0.6) {
      return;
    }

    const q = p.quests[targetId];
    if (q.status === 'available') {
      q.status = 'active';
      q.progress = 0;
      this.pendingEvents.push({
        type: 'QuestAccepted',
        npcId: targetId,
        title: def.title,
        playerId: p.id,
      });
    } else if (q.status === 'ready') {
      q.status = 'completed';
      const reward = Math.round(def.rewardGold * this.getGoldMultiplier(p));
      p.gold += reward;
      this.pendingEvents.push({
        type: 'QuestCompleted',
        npcId: targetId,
        title: def.title,
        goldEarned: reward,
        playerId: p.id,
      });
    } else if (q.status === 'completed' && this.isZoneBossDefeated(def.zone)) {
      const exStatus = q.extraStatus ?? 'available';
      if (exStatus === 'available') {
        q.extraStatus = 'active';
        q.extraProgress = 0;
        this.pendingEvents.push({
          type: 'QuestAccepted',
          npcId: targetId,
          title: def.extraTitle,
          playerId: p.id,
        });
      } else if (exStatus === 'ready') {
        q.extraStatus = 'completed';
        const reward = Math.round(
          def.extraRewardGold * this.getGoldMultiplier(p),
        );
        p.gold += reward;
        this.pendingEvents.push({
          type: 'QuestCompleted',
          npcId: targetId,
          title: def.extraTitle,
          goldEarned: reward,
          playerId: p.id,
        });
        if (this.isRoomEndgameUnlocked() && this.endgameBossTier === 0) {
          this.endgameBossTier = 1;
        }
      }
    }
  }

  private isRoomEndgameUnlocked(): boolean {
    for (const p of this.players.values()) {
      if (areAllQuestsCompleted(p.quests)) return true;
    }
    return false;
  }

  private applyDamageToColossus(
    p: ServerPlayer,
    rawDamage: number,
    isHeavyOrBoss: boolean,
  ): void {
    const col = p.francisColossus;
    if (!col || !col.active || col.hp <= 0) return;
    const armorBonus = col.armorBonus ?? FRANCIS_PASSIVE_ARMOR;
    const resBonus = col.resBonus ?? 0;
    const armorMult = 1 / (1 + armorBonus);
    const resMult = isHeavyOrBoss ? 1 / (1 + resBonus) : 1 / (1 + resBonus * 0.5);
    const fortalezaMult = (col.fortalezaTimer ?? 0) > 0 ? 0.55 : 1.0;
    let dmg = Math.max(1, rawDamage * armorMult * resMult * fortalezaMult);
    const colShield = col.shield ?? 0;
    if (colShield > 0) {
      const absorbed = Math.min(colShield, dmg);
      col.shield = colShield - absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      col.hp -= dmg;
      col.hurtFlash = 1.0;
      if (col.hp <= 0) {
        this.recallFrancisColossus(p, true);
      }
    }
  }

  private applyDamageToPlayer(
    p: ServerPlayer,
    rawDamage: number,
    isHeavyOrBoss: boolean,
    attackerX?: number,
    attackerZ?: number,
  ): void {
    if (p.invulnTimer > 0 || p.hp <= 0) return;
    const u = p.upgrades;
    const isFrancis = p.character === 'francis';
    const isMartins = p.character === 'martins';
    const isTaiga = p.character === 'taiga';
    const colActive = isFrancis && Boolean(p.francisColossus?.active);

    const armorScale = colActive
      ? 0
      : u.armadura * 0.08 + (isFrancis ? FRANCIS_PASSIVE_ARMOR : 0);
    const resScale = colActive
      ? 0
      : isHeavyOrBoss
        ? u.resistencia * 0.08
        : u.resistencia * 0.04;
    const armorMult = 1 / (1 + armorScale);
    const resMult = 1 / (1 + resScale);
    const mountainResMult =
      isFrancis && !colActive && (p.francisMountainSkinTimer ?? 0) > 0 ? 0.68 : 1.0;
    const exhaustionMult =
      isFrancis && (p.francisExhaustionTimer ?? 0) > 0 ? 1.4 : 1.0;
    const taigaGuardActive =
      isTaiga &&
      !p.taigaTigerForm &&
      (p.taigaGuardTimer ?? 0) > 0 &&
      (p.taigaGuardShield ?? 0) > 0;
    const taigaGuardMult = taigaGuardActive ? 1 - TAIGA_GUARD_DR : 1.0;
    const buffMult = colActive ? 1.0 : this.hasBuff(p, 'templo') ? 0.85 : 1.0;
    let dmg = Math.max(
      1,
      rawDamage *
        armorMult *
        resMult *
        mountainResMult *
        taigaGuardMult *
        exhaustionMult *
        buffMult,
    );

    if (isMartins && (p.martinsGuardTimer ?? 0) > 0) {
      let isFrontal = true;
      if (attackerX !== undefined && attackerZ !== undefined) {
        const adx = attackerX - p.x;
        const adz = attackerZ - p.z;
        const aLen = Math.hypot(adx, adz);
        if (aLen > 0.01) {
          const fx = Math.sin(p.yaw);
          const fz = Math.cos(p.yaw);
          const dot = (adx / aLen) * fx + (adz / aLen) * fz;
          isFrontal = dot >= 0.05;
        }
      }
      if (isFrontal) {
        dmg = Math.max(1, dmg * 0.4);
        p.martinsGuardBlocked = true;
        p.martinsGuardCounterTimer = MARTINS_GUARD_COUNTER_WINDOW;
        this.pendingEvents.push({
          type: 'MartinsGuardBlock',
          x: p.x,
          z: p.z,
          yaw: p.yaw,
          playerId: p.id,
          inSewer: p.inSewer,
        });
      }
    }

    if (isFrancis && !colActive) {
      p.francisGraniteStacks = Math.min(
        FRANCIS_MAX_GRANITE_STACKS,
        (p.francisGraniteStacks ?? 0) + 1,
      );
    }

    const mountainShield = !colActive ? (p.francisMountainShield ?? 0) : 0;
    if (mountainShield > 0) {
      const absorbed = Math.min(mountainShield, dmg);
      p.francisMountainShield = mountainShield - absorbed;
      dmg -= absorbed;
      if ((p.francisMountainShield ?? 0) <= 0) {
        p.francisMountainShield = 0;
        p.francisMountainSkinTimer = 0;
        this.triggerFrancisMountainShatter(p);
      }
    }

    if (taigaGuardActive) {
      const taigaShield = p.taigaGuardShield ?? 0;
      const energyGain = dmg * 0.65 + 4;
      p.taigaGuardStoredEnergy = Math.min(
        p.maxHp * 0.45,
        (p.taigaGuardStoredEnergy ?? 0) + energyGain,
      );
      const absorbed = Math.min(taigaShield, dmg);
      p.taigaGuardShield = taigaShield - absorbed;
      dmg -= absorbed;
      if ((p.taigaGuardShield ?? 0) <= 0) {
        this.detonateTaigaGuardianBlessing(p);
      }
    }

    const curShield = colActive ? 0 : p.shield;
    if (curShield > 0) {
      const absorbed = Math.min(curShield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
    }
    p.shieldRegenDelay = 3.5;
    if (dmg > 0) {
      p.hp -= dmg;
      p.hurtFlash = 1.0;
      this.pendingEvents.push({
        type: 'BielHurt',
        playerId: p.id,
      });
    }
  }

  public tick(dt: number): void {
    this.worldTimeOfDay = (this.worldTimeOfDay + dt / DAY_CYCLE_DURATION_SEC) % 1;
    this.isNight = evaluateDayNightCycle(this.worldTimeOfDay, false).isNight;

    for (const chest of this.chests) {
      if (chest.cooldown > 0) {
        chest.cooldown = Math.max(0, chest.cooldown - dt);
      }
    }

    if (this.taigaHitMarks.size > 0) {
      for (const [eid, markMap] of Array.from(this.taigaHitMarks.entries())) {
        for (const [pid, ttl] of Array.from(markMap.entries())) {
          const rem = ttl - dt;
          if (rem <= 0) markMap.delete(pid);
          else markMap.set(pid, rem);
        }
        if (markMap.size === 0) this.taigaHitMarks.delete(eid);
      }
    }
    if (this.taigaLeapMarks.size > 0) {
      for (const [eid, info] of Array.from(this.taigaLeapMarks.entries())) {
        const rem = info.ttl - dt;
        if (rem <= 0) this.taigaLeapMarks.delete(eid);
        else this.taigaLeapMarks.set(eid, { ...info, ttl: rem });
      }
    }
    if (this.taigaFireZones.length > 0) {
      const nextFireZones: typeof this.taigaFireZones = [];
      for (const fz of this.taigaFireZones) {
        fz.remaining -= dt;
        if (fz.remaining <= 0) continue;
        fz.tickTimer -= dt;
        if (fz.tickTimer <= 0) {
          fz.tickTimer = 0.4;
          const owner = this.players.get(fz.ownerId);
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(fz.inSewer)) continue;
            if (Math.hypot(enemy.x - fz.x, enemy.z - fz.z) <= fz.radius + enemy.radius) {
              const wasAlive = enemy.hp > 0;
              const dealt = owner
                ? this.computeHitDamage(owner, enemy, fz.dps * 0.4)
                : fz.dps * 0.4;
              enemy.hp -= dealt;
              enemy.hitFlash = Math.max(enemy.hitFlash, 0.55);
              if (owner) {
                this.applyLifesteal(owner, dealt);
                this.creditOwnerKill(owner, enemy, wasAlive);
                this.recordTaigaEnemyDamage(owner, enemy, 3);
              }
            }
          }
        }
        nextFireZones.push(fz);
      }
      this.taigaFireZones = nextFireZones;
    }

    for (const p of this.players.values()) {
      const u = p.upgrades;
      if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
      if (p.castAnimTimer > 0) p.castAnimTimer = Math.max(0, p.castAnimTimer - dt);
      if (p.hurtFlash > 0) {
        p.hurtFlash = Math.max(0, p.hurtFlash - dt * 3 * (1 + u.tenacidade * 0.18));
      }
      if (p.returnCooldown > 0) p.returnCooldown = Math.max(0, p.returnCooldown - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.comboResetTimer > 0) {
        p.comboResetTimer = Math.max(0, p.comboResetTimer - dt);
        if (p.comboResetTimer === 0) p.comboStep = 0;
      }
      for (const skillId of BIEL_SKILL_ORDER) {
        const cur = p.bielSkillCooldowns[skillId] ?? 0;
        if (cur > 0) {
          p.bielSkillCooldowns[skillId] = Math.max(0, cur - dt);
        }
      }
      if (p.dodgeCooldown > 0) p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.shieldRegenDelay > 0) {
        p.shieldRegenDelay = Math.max(0, p.shieldRegenDelay - dt);
      }
      if ((p.portalCooldown ?? 0) > 0) {
        p.portalCooldown = Math.max(0, (p.portalCooldown ?? 0) - dt);
      }
      if (p.activeBuffs.length > 0) {
        p.activeBuffs = p.activeBuffs
          .map((b) => ({ ...b, remaining: b.remaining - dt }))
          .filter((b) => b.remaining > 0);
      }
      if ((p.francisExhaustionTimer ?? 0) > 0) {
        p.francisExhaustionTimer = Math.max(0, (p.francisExhaustionTimer ?? 0) - dt);
      }
      if ((p.francisMountainSkinTimer ?? 0) > 0) {
        p.francisMountainSkinTimer = Math.max(0, (p.francisMountainSkinTimer ?? 0) - dt);
        if (
          p.francisMountainSkinTimer === 0 &&
          (p.francisMountainShield ?? 0) > 0
        ) {
          p.francisMountainShield = 0;
          this.triggerFrancisMountainShatter(p);
        }
      }
      if (p.character === 'martins') {
        if ((p.martinsCadenceStacks ?? 0) > 0) {
          p.martinsCadenceTimer = (p.martinsCadenceTimer ?? 0) - dt;
          if ((p.martinsCadenceTimer ?? 0) <= 0) {
            p.martinsCadenceStacks = Math.max(
              0,
              (p.martinsCadenceStacks ?? 0) - 1,
            );
            p.martinsCadenceTimer =
              (p.martinsCadenceStacks ?? 0) > 0
                ? MARTINS_CADENCE_DECAY_INTERVAL
                : 0;
          }
        }
        if ((p.martinsStepReachBuffTimer ?? 0) > 0) {
          p.martinsStepReachBuffTimer = Math.max(
            0,
            (p.martinsStepReachBuffTimer ?? 0) - dt,
          );
        }
        if ((p.martinsGuardTimer ?? 0) > 0) {
          p.martinsGuardTimer = Math.max(0, (p.martinsGuardTimer ?? 0) - dt);
        }
        if ((p.martinsGuardCounterTimer ?? 0) > 0) {
          p.martinsGuardCounterTimer = Math.max(
            0,
            (p.martinsGuardCounterTimer ?? 0) - dt,
          );
          if (p.martinsGuardCounterTimer === 0) {
            p.martinsGuardBlocked = false;
          }
        }
        if (p.martinsCapoeira) {
          const cap = p.martinsCapoeira;
          cap.timer -= dt;
          if (cap.timer <= 0) {
            const execStep = cap.nextStep;
            cap.bonusGranted = this.executeMartinsCapoeiraStep(
              p,
              execStep,
              cap.yaw,
              cap.accelerated,
              cap.hitCounts,
              cap.bonusGranted,
            );
            if (execStep === 2) {
              cap.nextStep = 3;
              cap.timer = cap.accelerated ? 0.14 : 0.28;
            } else {
              p.martinsCapoeira = null;
            }
          }
        }
      } else {
        p.martinsCapoeira = null;
        p.martinsRoda = null;
      }

      if (p.character === 'taiga') {
        if ((p.taigaQRecastTimer ?? 0) > 0) {
          p.taigaQRecastTimer = Math.max(0, (p.taigaQRecastTimer ?? 0) - dt);
          if (p.taigaQRecastTimer === 0 && !p.taigaTigerForm) {
            p.bielSkillCooldowns.bolaDeFogo = this.getPlayerSkillMaxCooldown(p, 'bolaDeFogo');
          }
        }
        if ((p.taigaGuardTimer ?? 0) > 0) {
          p.taigaGuardTimer = Math.max(0, (p.taigaGuardTimer ?? 0) - dt);
          if (p.taigaGuardTimer === 0 && (p.taigaGuardShield ?? 0) > 0) {
            this.detonateTaigaGuardianBlessing(p);
          }
        }
        if ((p.taigaPredatorHasteTimer ?? 0) > 0) {
          p.taigaPredatorHasteTimer = Math.max(
            0,
            (p.taigaPredatorHasteTimer ?? 0) - dt,
          );
        }
        if (p.taigaTigerQPending) {
          p.taigaTigerQPending.timer -= dt;
          if (p.taigaTigerQPending.timer <= 0) {
            const pending = p.taigaTigerQPending;
            p.taigaTigerQPending = null;
            this.executeTaigaTigerQStep(
              p,
              2,
              pending.yaw,
              pending.dmg,
              pending.reach,
              pending.firstHitIds,
            );
          }
        }
        if (p.taigaRoarPending) {
          p.taigaRoarPending.timer = Math.max(0, p.taigaRoarPending.timer - dt);
          p.taigaRoarWindupTimer = p.taigaRoarPending.timer;
          if (p.taigaRoarPending.timer <= 0) {
            this.executeTaigaTigerRoarBlast(p);
          }
        }
      } else {
        this.clearTaigaTransientStates(p, true);
      }

      const activeCol =
        p.character === 'francis' && p.francisColossus?.active
          ? p.francisColossus
          : null;

      if (activeCol) {
        p.velX = 0;
        p.velZ = 0;
        p.dashTimer = 0;
        p.francisTectonicDash = null;

        activeCol.timer = Math.max(0, activeCol.timer - dt);
        if ((activeCol.fortalezaTimer ?? 0) > 0) {
          activeCol.fortalezaTimer = Math.max(0, (activeCol.fortalezaTimer ?? 0) - dt);
        }
        if ((activeCol.castAnimTimer ?? 0) > 0) {
          activeCol.castAnimTimer = Math.max(0, (activeCol.castAnimTimer ?? 0) - dt);
        }
        if ((activeCol.hurtFlash ?? 0) > 0) {
          activeCol.hurtFlash = Math.max(0, (activeCol.hurtFlash ?? 0) - dt * 3);
        }
        if (activeCol.skillCooldowns) {
          activeCol.skillCooldowns.bolaDeFogo = Math.max(
            0,
            activeCol.skillCooldowns.bolaDeFogo - dt,
          );
          activeCol.skillCooldowns.estacaDeGelo = Math.max(
            0,
            activeCol.skillCooldowns.estacaDeGelo - dt,
          );
          activeCol.skillCooldowns.laminaDeAgua = Math.max(
            0,
            activeCol.skillCooldowns.laminaDeAgua - dt,
          );
        }

        if ((activeCol.dashTimer ?? 0) > 0) {
          activeCol.dashTimer = Math.max(0, (activeCol.dashTimer ?? 0) - dt);
          const [cx, cz] = this.constrainActorPosition(
            activeCol.x,
            activeCol.z,
            activeCol.x + (activeCol.dashVx ?? 0) * dt,
            activeCol.z + (activeCol.dashVz ?? 0) * dt,
            Boolean(activeCol.inSewer),
          );
          activeCol.x = cx;
          activeCol.z = cz;
          const dashSpd = Math.max(1, Math.hypot(activeCol.dashVx ?? 0, activeCol.dashVz ?? 0));
          const dnx = (activeCol.dashVx ?? 0) / dashSpd;
          const dnz = (activeCol.dashVz ?? 0) / dashSpd;
          const hitList = (p.francisColossusDashHitIds ??= []);
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(activeCol.inSewer)) continue;
            if (hitList.includes(enemy.id)) continue;
            if (Math.hypot(enemy.x - activeCol.x, enemy.z - activeCol.z) <= enemy.radius + 1.45) {
              hitList.push(enemy.id);
              const wasAlive = enemy.hp > 0;
              const dealt = this.computeHitDamage(
                p,
                enemy,
                (this.getEffectiveDamage(p) + activeCol.maxHp * 0.04) * 0.9,
              );
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.creditOwnerKill(p, enemy, wasAlive);
              if (!enemy.isBoss) {
                const sideX = -dnz;
                const sideZ = dnx;
                const sign =
                  (enemy.x - activeCol.x) * sideX + (enemy.z - activeCol.z) * sideZ >= 0 ? 1 : -1;
                enemy.x += sideX * sign * 1.4 + dnx * 0.8;
                enemy.z += sideZ * sign * 1.4 + dnz * 0.8;
              }
            }
          }
          if (activeCol.dashTimer === 0) {
            this.triggerColossusQuake(
              p,
              activeCol.x,
              activeCol.z,
              4.2,
              this.getEffectiveDamage(p) * 1.2 + activeCol.maxHp * 0.05,
              Boolean(activeCol.inSewer),
            );
            p.francisColossusDashHitIds = [];
          }
        } else {
          const moveLen = Math.hypot(p.moveX, p.moveZ);
          if (moveLen > 0.001) {
            const spd = this.getColossusEffectiveSpeed(p);
            const nx = p.moveX / moveLen;
            const nz = p.moveZ / moveLen;
            const [cx, cz] = this.constrainActorPosition(
              activeCol.x,
              activeCol.z,
              activeCol.x + nx * spd * dt,
              activeCol.z + nz * spd * dt,
              Boolean(activeCol.inSewer),
            );
            activeCol.x = cx;
            activeCol.z = cz;
            if ((activeCol.castAnimTimer ?? 0) <= 0) {
              activeCol.yaw = Math.atan2(nx, nz);
            }
          }
        }

        if (activeCol.timer <= 0) {
          this.recallFrancisColossus(p, false);
        }
      } else if (p.francisTectonicDash) {
        const dash = p.francisTectonicDash;
        dash.timer = Math.max(0, dash.timer - dt);
        const rawNextX = p.x + dash.vx * dt;
        const rawNextZ = p.z + dash.vz * dt;
        const [cx, cz] = this.constrainPosition(
          rawNextX,
          rawNextZ,
          p.z,
          p.x,
          p.inSewer,
        );
        const hitWall = Math.hypot(cx - rawNextX, cz - rawNextZ) > 0.08;
        p.x = cx;
        p.z = cz;
        p.velX = 0;
        p.velZ = 0;

        const dashSpd = Math.max(1, Math.hypot(dash.vx, dash.vz));
        const dnx = dash.vx / dashSpd;
        const dnz = dash.vz / dashSpd;
        let stoppedByBoss = false;

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          if (Math.hypot(enemy.x - cx, enemy.z - cz) <= enemy.radius + 1.15) {
            if (enemy.isBoss) {
              const wasAlive = enemy.hp > 0;
              const dealt = this.computeHitDamage(p, enemy, dash.dmg * 1.55);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, enemy, wasAlive);
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
              this.pendingEvents.push({
                type: 'FrancisTectonicCrash',
                x: cx,
                z: cz,
                radius: 3.4,
                wallHit: false,
                playerId: p.id,
                inSewer: p.inSewer,
              });
              stoppedByBoss = true;
              break;
            }
            if (!dash.hitIds.includes(enemy.id)) {
              dash.hitIds.push(enemy.id);
              const wasAlive = enemy.hp > 0;
              const dealt = this.computeHitDamage(p, enemy, dash.dmg * 0.78);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, enemy, wasAlive);
              const sideX = -dnz;
              const sideZ = dnx;
              const sign =
                (enemy.x - cx) * sideX + (enemy.z - cz) * sideZ >= 0 ? 1 : -1;
              enemy.x += sideX * sign * 1.5 + dnx * 0.9;
              enemy.z += sideZ * sign * 1.5 + dnz * 0.9;
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
        }

        if (hitWall) {
          const boomRadius = 4.2 * (1 + u.areaDeEfeito * 0.12) * 1.15;
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
            if (Math.hypot(enemy.x - cx, enemy.z - cz) <= boomRadius + enemy.radius) {
              const wasAlive = enemy.hp > 0;
              const dealt = this.computeHitDamage(p, enemy, dash.dmg * 1.25);
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, enemy, wasAlive);
            }
          }
          this.pendingEvents.push({
            type: 'FrancisTectonicCrash',
            x: cx,
            z: cz,
            radius: boomRadius,
            wallHit: true,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          p.francisTectonicDash = null;
        } else if (stoppedByBoss || dash.timer <= 0) {
          p.francisTectonicDash = null;
        }
      } else if (p.martinsRoda && p.character === 'martins') {
        const roda = p.martinsRoda;
        roda.timer = Math.max(0, roda.timer - dt);
        if ((p.martinsCadenceStacks ?? 0) > 0) {
          p.martinsCadenceTimer = Math.max(p.martinsCadenceTimer ?? 0, 1.2);
        }
        const steerSpeed = this.getEffectiveSpeed(p);
        const [cx, cz] = this.constrainPosition(
          p.x + roda.targetDx * steerSpeed * dt,
          p.z + roda.targetDz * steerSpeed * dt,
          p.z,
          p.x,
          p.inSewer,
        );
        p.x = cx;
        p.z = cz;
        p.yaw = roda.yaw;
        p.velX = roda.targetDx * steerSpeed;
        p.velZ = roda.targetDz * steerSpeed;

        roda.stepTimer -= dt;
        if (roda.timer <= 0) {
          this.executeMartinsRodaStep(p, roda.stepIndex, true);
          p.martinsRoda = null;
        } else if (roda.stepTimer <= 0) {
          this.executeMartinsRodaStep(p, roda.stepIndex, false);
          roda.stepIndex += 1;
          roda.stepTimer = MARTINS_RODA_STEP_INTERVAL;
        }
      } else if (p.taigaFlameDash && p.character === 'taiga') {
        const dash = p.taigaFlameDash;
        const fromX = p.x;
        const fromZ = p.z;
        dash.timer = Math.max(0, dash.timer - dt);
        const [cx, cz] = this.constrainPosition(
          p.x + dash.vx * dt,
          p.z + dash.vz * dt,
          p.z,
          p.x,
          p.inSewer,
        );
        p.x = cx;
        p.z = cz;
        p.velX = 0;
        p.velZ = 0;

        const durMult = 1 + u.duracao * 0.12;
        const areaMult = 1 + u.areaDeEfeito * 0.12;
        dash.trailTimer -= dt;
        if (dash.trailTimer <= 0) {
          dash.trailTimer = 0.07;
          this.taigaFireZones.push({
            id: this.allocId(),
            ownerId: p.id,
            x: cx,
            z: cz,
            radius: 1.85 * areaMult,
            remaining: 3.2 * durMult,
            tickTimer: 0.12,
            dps: 14 + this.getEffectiveDamage(p) * 0.45 + u.danoContinuo * 4.0,
            inSewer: p.inSewer,
          });
        }

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
          if (dash.hitIds.includes(enemy.id)) continue;
          if (Math.hypot(enemy.x - cx, enemy.z - cz) <= enemy.radius + 1.35) {
            dash.hitIds.push(enemy.id);
            dash.anyHit = true;
            const wasAlive = enemy.hp > 0;
            const dealt = this.computeHitDamage(p, enemy, dash.dmg);
            enemy.hp -= dealt;
            enemy.hitFlash = 1.0;
            enemy.dotTimer = Math.max(enemy.dotTimer ?? 0, 3.0 * durMult);
            enemy.dotDps = Math.max(enemy.dotDps ?? 0, 10 + this.getEffectiveDamage(p) * 0.25);
            enemy.dotOwnerId = p.id;
            this.applyLifesteal(p, dealt);
            this.creditOwnerKill(p, enemy, wasAlive);
            this.recordTaigaEnemyDamage(
              p,
              enemy,
              TAIGA_ESSENCE_MELEE + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
            );
            this.pendingEvents.push({
              type: 'EnemyHit',
              x: enemy.x,
              z: enemy.z,
              inSewer: enemy.inSewer,
            });
          }
        }

        if (dash.timer <= 0) {
          if (dash.anyHit) {
            p.bielSkillCooldowns.laminaDeAgua = Number(
              (p.bielSkillCooldowns.laminaDeAgua * 0.65).toFixed(1),
            );
          }
          this.pendingEvents.push({
            type: 'TaigaFlameDash',
            fromX,
            fromZ,
            toX: cx,
            toZ: cz,
            yaw: dash.yaw,
            cdReduced: dash.anyHit,
            playerId: p.id,
            inSewer: p.inSewer,
          });
          p.taigaFlameDash = null;
        }
      } else if (p.taigaLeap && p.character === 'taiga') {
        const leap = p.taigaLeap;
        leap.timer = Math.max(0, leap.timer - dt);
        const t = 1 - leap.timer / Math.max(0.01, leap.duration);
        p.x = leap.fromX + (leap.toX - leap.fromX) * t;
        p.z = leap.fromZ + (leap.toZ - leap.fromZ) * t;
        p.yaw = leap.yaw;
        p.velX = 0;
        p.velZ = 0;
        if (leap.timer <= 0) {
          this.finishTaigaHunterLeap(p);
        }
      } else if (p.taigaPredatorExec && p.character === 'taiga') {
        const exec = p.taigaPredatorExec;
        const target = this.enemies.find((e) => e.id === exec.targetId);
        if (!target || target.hp <= 0 || Boolean(target.inSewer) !== Boolean(p.inSewer)) {
          if (exec.phase !== 'pursuit') {
            this.triggerTaigaPredatorKillReward(p, exec.durMult);
          }
          p.taigaPredatorExec = null;
        } else {
          p.invulnTimer = Math.max(p.invulnTimer, 0.12);
          const dx = target.x - p.x;
          const dz = target.z - p.z;
          const dist = Math.hypot(dx, dz);
          const nx = dist > 0.01 ? dx / dist : Math.sin(exec.yaw);
          const nz = dist > 0.01 ? dz / dist : Math.cos(exec.yaw);
          exec.yaw = Math.atan2(nx, nz);
          p.yaw = exec.yaw;
          p.velX = 0;
          p.velZ = 0;

          if (exec.phase === 'pursuit') {
            exec.timer -= dt;
            const stepDist = Math.min(dist, 28.0 * dt);
            const [cx, cz] = this.constrainPosition(
              p.x + nx * stepDist,
              p.z + nz * stepDist,
              p.z,
              p.x,
              p.inSewer,
            );
            p.x = cx;
            p.z = cz;
            const newDist = Math.hypot(target.x - cx, target.z - cz);
            if (newDist <= target.radius + 1.45 || exec.timer <= 0) {
              const wasAlive = target.hp > 0;
              const dealt = this.computeHitDamage(p, target, exec.dmg * 0.78);
              target.hp -= dealt;
              target.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, target, wasAlive);
              this.recordTaigaEnemyDamage(p, target, 0);
              const killed = target.hp <= 0;
              if (killed) {
                this.triggerTaigaPredatorKillReward(p, exec.durMult);
              }
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: target.x,
                z: target.z,
                inSewer: target.inSewer,
              });
              this.pendingEvents.push({
                type: 'TaigaPredatorStep',
                kind: 'impact',
                x: target.x,
                z: target.z,
                yaw: exec.yaw,
                radius: 2.2,
                killed,
                playerId: p.id,
                inSewer: target.inSewer,
              });
              if (killed) {
                p.taigaPredatorExec = null;
              } else {
                exec.phase = 'slashes';
                exec.slashTimer = 0.06;
              }
            }
          } else if (exec.phase === 'slashes') {
            const anchorDist = target.radius + 1.05;
            const [cx, cz] = this.constrainPosition(
              target.x - nx * anchorDist,
              target.z - nz * anchorDist,
              p.z,
              p.x,
              p.inSewer,
            );
            p.x = cx;
            p.z = cz;
            exec.slashTimer -= dt;
            if (exec.slashTimer <= 0) {
              exec.slashesLeft -= 1;
              exec.slashTimer = 0.13;
              const wasAlive = target.hp > 0;
              const dealt = this.computeHitDamage(p, target, exec.dmg * 0.56);
              target.hp -= dealt;
              target.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, target, wasAlive);
              this.recordTaigaEnemyDamage(p, target, 0);
              const killed = target.hp <= 0;
              if (killed) {
                this.triggerTaigaPredatorKillReward(p, exec.durMult);
              }
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: target.x,
                z: target.z,
                inSewer: target.inSewer,
              });
              this.pendingEvents.push({
                type: 'TaigaPredatorStep',
                kind: 'claw',
                x: target.x,
                z: target.z,
                yaw: exec.yaw,
                radius: 2.4,
                killed,
                playerId: p.id,
                inSewer: target.inSewer,
              });
              if (killed) {
                p.taigaPredatorExec = null;
              } else if (exec.slashesLeft <= 0) {
                exec.phase = 'bite';
                exec.timer = 0.12;
              }
            }
          } else {
            const anchorDist = target.radius + 0.95;
            const [cx, cz] = this.constrainPosition(
              target.x - nx * anchorDist,
              target.z - nz * anchorDist,
              p.z,
              p.x,
              p.inSewer,
            );
            p.x = cx;
            p.z = cz;
            exec.timer -= dt;
            if (exec.timer <= 0) {
              const wasAlive = target.hp > 0;
              const missingRatio = Math.max(
                0,
                Math.min(1, 1 - target.hp / Math.max(1, target.maxHp)),
              );
              const biteRaw = exec.dmg * 1.48 * (1 + missingRatio * 0.9);
              const dealt = this.computeHitDamage(p, target, biteRaw);
              target.hp -= dealt;
              target.hitFlash = 1.0;
              this.applyLifesteal(p, dealt);
              this.creditOwnerKill(p, target, wasAlive);
              this.recordTaigaEnemyDamage(p, target, 0);
              const killed = target.hp <= 0;
              if (killed) {
                this.triggerTaigaPredatorKillReward(p, exec.durMult);
              }
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: target.x,
                z: target.z,
                inSewer: target.inSewer,
              });
              this.pendingEvents.push({
                type: 'TaigaPredatorStep',
                kind: 'bite',
                x: target.x,
                z: target.z,
                yaw: exec.yaw,
                radius: 2.8,
                killed,
                playerId: p.id,
                inSewer: target.inSewer,
              });
              p.taigaPredatorExec = null;
            }
          }
        }
      } else if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        const [cx, cz] = this.constrainPosition(
          p.x + p.dashVx * dt,
          p.z + p.dashVz * dt,
          p.z,
          p.x,
          p.inSewer,
        );
        p.x = cx;
        p.z = cz;
        p.velX = 0;
        p.velZ = 0;
      } else {
        const moveLen = Math.hypot(p.moveX, p.moveZ);
        const maxSpeed = this.getEffectiveSpeed(p);
        const targetVx = moveLen > 0.001 ? (p.moveX / moveLen) * maxSpeed : 0;
        const targetVz = moveLen > 0.001 ? (p.moveZ / moveLen) * maxSpeed : 0;
        const accelRate = 24 + u.aceleracao * 8;
        const blend = Math.min(1, accelRate * dt);
        p.velX += (targetVx - p.velX) * blend;
        p.velZ += (targetVz - p.velZ) * blend;

        if (Math.hypot(p.velX, p.velZ) > 0.01) {
          const [cx, cz] = this.constrainPosition(
            p.x + p.velX * dt,
            p.z + p.velZ * dt,
            p.z,
            p.x,
            p.inSewer,
          );
          p.x = cx;
          p.z = cz;
          if (moveLen > 0.001 && p.castAnimTimer <= 0) {
            p.yaw = Math.atan2(p.moveX / moveLen, p.moveZ / moveLen);
          }
        }
      }

      p.maxShield = u.escudo * 18;
      const distAltar = p.inSewer
        ? Infinity
        : Math.hypot(p.x - ALTAR_POS.x, p.z - ALTAR_POS.z);
      const distCityAltar = p.inSewer
        ? Infinity
        : Math.hypot(p.x - CITY_ALTAR_POS.x, p.z - CITY_ALTAR_POS.z);
      const atMainAltar = distAltar <= ALTAR_RADIUS;
      const atCityAltar = distCityAltar <= CITY_ALTAR_RADIUS;
      if (atMainAltar || atCityAltar) {
        p.hp = Math.min(p.maxHp, p.hp + 28 * dt);
        if (p.maxShield > 0) {
          p.shield = Math.min(p.maxShield, p.shield + 25 * dt);
        }
        if (u.ressurgimento > 0) p.reviveReady = true;
        if (p.carriedDrops.length > 0) {
          const count = p.carriedDrops.length;
          const baseGold = p.carriedDrops.reduce(
            (sum, d) => sum + DROP_GOLD[d],
            0,
          );
          const goldEarned = Math.round(baseGold * this.getGoldMultiplier(p));
          p.carriedDrops = [];
          p.gold += goldEarned;
          this.pendingEvents.push({
            type: 'DropsSold',
            count,
            goldEarned,
            atCity: atCityAltar,
            playerId: p.id,
          });
        }
      } else {
        const passive =
          0.6 +
          u.vitalidade * 0.35 +
          u.regeneracao * 1.2 +
          (this.hasBuff(p, 'padaria') ? 1.5 : 0);
        p.hp = Math.min(p.maxHp, p.hp + passive * dt);
        if (p.maxShield > 0 && p.shieldRegenDelay <= 0) {
          p.shield = Math.min(p.maxShield, p.shield + (2.5 + u.escudo * 1.8) * dt);
        }
      }

      const cdrScale = this.getEffectiveCdrScale(p);
      if (u.aura > 0) {
        p.auraTimer -= dt;
        if (p.auraTimer <= 0) {
          p.auraTimer = Math.max(0.42, 1.0 * cdrScale);
          const auraRadius =
            (2.8 + u.aura * 0.65) * (1 + u.areaDeEfeito * 0.08);
          const auraBaseDmg = (6 + u.aura * 4.5) * (1 + u.duracao * 0.08);
          for (const enemy of this.enemies) {
            if (Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
            const d = Math.hypot(enemy.x - p.x, enemy.z - p.z);
            if (d <= auraRadius + enemy.radius) {
              const wasAlive = enemy.hp > 0;
              const dealt = this.computeHitDamage(p, enemy, auraBaseDmg);
              enemy.hp -= dealt;
              enemy.hitFlash = Math.max(enemy.hitFlash, 0.7);
              this.applyLifesteal(p, dealt);
              if (wasAlive && enemy.hp <= 0) {
                p.totalKills += 1;
                this.advanceQuestKill(p, enemy.zone);
              }
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
        }
      }

      if (u.invocacao > 0 && this.enemies.length > 0) {
        p.summonTimer -= dt;
        if (p.summonTimer <= 0) {
          p.summonTimer = Math.max(0.65, 2.2 * cdrScale);
          const maxRange = 13.5 * (1 + u.alcance * 0.08);
          let nearest: ServerEnemy | null = null;
          let bestD = maxRange;
          for (const enemy of this.enemies) {
            if (Boolean(enemy.inSewer) !== Boolean(p.inSewer)) continue;
            const d = Math.hypot(enemy.x - p.x, enemy.z - p.z);
            if (d < bestD) {
              bestD = d;
              nearest = enemy;
            }
          }
          if (nearest) {
            const dx = nearest.x - p.x;
            const dz = nearest.z - p.z;
            const d = Math.max(0.01, Math.hypot(dx, dz));
            const sx = dx / d;
            const sz = dz / d;
            const summonSpeed = 19.0 * this.getOrbSpeedMultiplier(p);
            this.orbs.push({
              id: this.allocId(),
              ownerId: p.id,
              kind: 'dream',
              x: p.x + sx * 0.8,
              y: 1.45,
              z: p.z + sz * 0.8,
              vx: sx * summonSpeed,
              vz: sz * summonSpeed,
              damage:
                (10 + this.getEffectiveDamage(p) * 0.45) *
                (1 + u.invocacao * 0.2),
              ttl: 1.35 * (1 + u.duracao * 0.12),
              pierceLeft: Math.floor(u.perfuracao / 2),
              ricochetLeft: u.ricochete,
              hitIds: [],
              extraRadius: 0.52 * (1 + u.areaDeEfeito * 0.12),
              inSewer: p.inSewer,
            });
          }
        }
      }
    }

    const nextOrbs: ServerOrb[] = [];
    for (const orb of this.orbs) {
      if (orb.kind === 'herbario_seed') {
        if (orb.germinating) {
          orb.germinationTimer = (orb.germinationTimer ?? 0) - dt;
          if ((orb.germinationTimer ?? 0) <= 0) {
            this.germinateBielSeed(orb);
          } else {
            nextOrbs.push(orb);
          }
          continue;
        }

        orb.x += orb.vx * dt;
        orb.z += orb.vz * dt;
        orb.ttl -= dt;

        if (!orb.portalCrossed) {
          for (const portal of this.bielPortals) {
            if (
              portal.awaitingB ||
              portal.bx === undefined ||
              portal.bz === undefined ||
              Boolean(portal.inSewer) !== Boolean(orb.inSewer)
            ) {
              continue;
            }
            const distA = Math.hypot(orb.x - portal.ax, orb.z - portal.az);
            const distB = Math.hypot(orb.x - portal.bx, orb.z - portal.bz);
            if (distA <= 1.25 || distB <= 1.25) {
              const fromX = distA <= distB ? portal.ax : portal.bx;
              const fromZ = distA <= distB ? portal.az : portal.bz;
              const toX = distA <= distB ? portal.bx : portal.ax;
              const toZ = distA <= distB ? portal.bz : portal.az;
              const spd = Math.max(1, Math.hypot(orb.vx, orb.vz));
              const dnx = orb.vx / spd;
              const dnz = orb.vz / spd;
              orb.x = toX + dnx * 0.55;
              orb.z = toZ + dnz * 0.55;
              orb.vx *= 1.55;
              orb.vz *= 1.55;
              orb.ttl = Math.max(orb.ttl, 0.35);
              orb.germinationRadius = (orb.germinationRadius ?? 2.9) * 1.45;
              orb.portalCrossed = true;
              orb.portalEmpowered = true;
              this.pendingEvents.push({
                type: 'BielPortalUsed',
                fromX,
                fromZ,
                toX,
                toZ,
                inSewer: orb.inSewer,
              });
              break;
            }
          }
        }

        if (
          pointHitsStaticObstacle(orb.x, orb.z, orb.extraRadius || 0.5, {
            inSewer: orb.inSewer,
            zone2Unlocked: this.zone2Unlocked,
            zone3Unlocked: this.zone3Unlocked,
            zone4Unlocked: this.zone4Unlocked,
          })
        ) {
          orb.germinating = true;
          orb.vx = 0;
          orb.vz = 0;
          orb.germinationTimer = 0.25;
          nextOrbs.push(orb);
          continue;
        }

        let championHit = false;
        const seedExtraR = orb.extraRadius || 0.52;
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(orb.inSewer)) continue;
          if (!enemy.isBoss) continue;
          const dx = enemy.x - orb.x;
          const dz = enemy.z - orb.z;
          const hitR = enemy.radius + seedExtraR;
          if (dx * dx + dz * dz <= hitR * hitR) {
            championHit = true;
            break;
          }
        }

        if (championHit || orb.ttl <= 0) {
          orb.germinating = true;
          orb.vx = 0;
          orb.vz = 0;
          orb.germinationTimer = 0.34;
          nextOrbs.push(orb);
          continue;
        }

        nextOrbs.push(orb);
        continue;
      }

      orb.x += orb.vx * dt;
      orb.z += orb.vz * dt;
      orb.ttl -= dt;
      const extraR = orb.extraRadius || (orb.kind === 'dream' ? 0.62 : 0.48);

      if (
        pointHitsStaticObstacle(orb.x, orb.z, extraR, {
          inSewer: orb.inSewer,
          zone2Unlocked: this.zone2Unlocked,
          zone3Unlocked: this.zone3Unlocked,
          zone4Unlocked: this.zone4Unlocked,
        })
      ) {
        if (orb.kind === 'fireball') {
          this.detonateFireball(
            orb.ownerId,
            orb.x,
            orb.z,
            orb.explosionRadius ?? 3.6,
            orb.damage * 1.15,
            undefined,
            Boolean(orb.inSewer),
            orb.lifestealFlat ?? 0,
          );
        } else {
          this.pendingEvents.push({
            type: 'OrbBlocked',
            x: orb.x,
            z: orb.z,
            kind: orb.kind,
            inSewer: orb.inSewer,
          });
        }
        continue;
      }

      if (orb.ttl <= 0) {
        if (orb.kind === 'fireball') {
          this.detonateFireball(
            orb.ownerId,
            orb.x,
            orb.z,
            orb.explosionRadius ?? 3.6,
            orb.damage * 1.15,
            undefined,
            Boolean(orb.inSewer),
            orb.lifestealFlat ?? 0,
          );
        }
        continue;
      }

      const owner = this.players.get(orb.ownerId);
      let hitEnemy: ServerEnemy | null = null;
      for (const enemy of this.enemies) {
        if (Boolean(enemy.inSewer) !== Boolean(orb.inSewer)) continue;
        if (orb.hitIds.includes(enemy.id)) continue;
        const dx = enemy.x - orb.x;
        const dz = enemy.z - orb.z;
        const hitR = enemy.radius + extraR;
        if (dx * dx + dz * dz <= hitR * hitR) {
          hitEnemy = enemy;
          break;
        }
      }

      if (hitEnemy) {
        const wasAlive = hitEnemy.hp > 0;
        const dealt = owner
          ? this.computeHitDamage(owner, hitEnemy, orb.damage)
          : orb.damage;
        hitEnemy.hp -= dealt;
        hitEnemy.hitFlash = 1.0;
        if (owner) {
          this.applyLifesteal(owner, dealt);
          this.applyEnemyDot(owner, hitEnemy);
          if ((orb.lifestealFlat ?? 0) > 0) {
            owner.hp = Math.min(owner.maxHp, owner.hp + (orb.lifestealFlat ?? 0));
          }
          if (owner.character === 'taiga' && orb.kind === 'melee_wave') {
            this.recordTaigaEnemyDamage(
              owner,
              hitEnemy,
              TAIGA_ESSENCE_RANGED + (hitEnemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
            );
          }
        }
        if (orb.slowDuration && orb.slowDuration > 0) {
          hitEnemy.slowTimer = Math.max(hitEnemy.slowTimer ?? 0, orb.slowDuration);
        }
        const spd = Math.max(0.01, Math.hypot(orb.vx, orb.vz));
        const baseKb = orb.knockbackDist ?? 0.45;
        const kb = hitEnemy.isBoss ? Math.min(0.55, baseKb * 0.3) : baseKb;
        hitEnemy.x += (orb.vx / spd) * kb;
        hitEnemy.z += (orb.vz / spd) * kb;
        if (wasAlive && hitEnemy.hp <= 0 && owner) {
          owner.totalKills += 1;
          this.advanceQuestKill(owner, hitEnemy.zone);
        }
        this.pendingEvents.push({
          type: 'EnemyHit',
          x: hitEnemy.x,
          z: hitEnemy.z,
          inSewer: hitEnemy.inSewer,
        });
        orb.hitIds.push(hitEnemy.id);

        if (orb.kind === 'fireball') {
          this.detonateFireball(
            orb.ownerId,
            orb.x,
            orb.z,
            orb.explosionRadius ?? 3.6,
            orb.damage * 1.15,
            hitEnemy.id,
            Boolean(orb.inSewer),
            orb.lifestealFlat ?? 0,
          );
          continue;
        }

        if (orb.pierceLeft > 0) {
          orb.pierceLeft -= 1;
          nextOrbs.push(orb);
        } else if (orb.ricochetLeft > 0) {
          orb.ricochetLeft -= 1;
          let bounceTarget: ServerEnemy | null = null;
          let bestDist = 9.5;
          for (const candidate of this.enemies) {
            if (Boolean(candidate.inSewer) !== Boolean(orb.inSewer)) continue;
            if (candidate.hp <= 0 || orb.hitIds.includes(candidate.id)) continue;
            const d = Math.hypot(candidate.x - orb.x, candidate.z - orb.z);
            if (d < bestDist) {
              bestDist = d;
              bounceTarget = candidate;
            }
          }
          if (bounceTarget) {
            const bspd = Math.max(12, Math.hypot(orb.vx, orb.vz));
            const bdx = bounceTarget.x - orb.x;
            const bdz = bounceTarget.z - orb.z;
            const bdist = Math.max(0.01, Math.hypot(bdx, bdz));
            orb.vx = (bdx / bdist) * bspd;
            orb.vz = (bdz / bdist) * bspd;
            orb.ttl = Math.max(orb.ttl, 0.75);
            nextOrbs.push(orb);
          }
        }
      } else {
        nextOrbs.push(orb);
      }
    }
    this.orbs = nextOrbs;

    // Portais Dimensionais de Biel (W — Dois Pontos no Espaço)
    if (this.bielPortals.length > 0) {
      const nextPortals: BielPortalPair[] = [];
      for (const portal of this.bielPortals) {
        portal.ttl -= dt;
        if (portal.ttl <= 0) continue;
        if (!portal.awaitingB && portal.bx !== undefined && portal.bz !== undefined) {
          const portalOwner = this.players.get(portal.ownerId);
          for (const p of this.players.values()) {
            if (
              (p.portalCooldown ?? 0) > 0 ||
              Boolean(portal.inSewer) !== Boolean(p.inSewer)
            ) {
              continue;
            }
            const dA = Math.hypot(p.x - portal.ax, p.z - portal.az);
            const dB = Math.hypot(p.x - portal.bx, p.z - portal.bz);
            if (dA <= 1.15 || dB <= 1.15) {
              const fromX = dA <= dB ? portal.ax : portal.bx;
              const fromZ = dA <= dB ? portal.az : portal.bz;
              const toX = dA <= dB ? portal.bx : portal.ax;
              const toZ = dA <= dB ? portal.bz : portal.az;
              const [cx, cz] = this.constrainPosition(
                toX + Math.sin(p.yaw) * 0.4,
                toZ + Math.cos(p.yaw) * 0.4,
                p.z,
                p.x,
                p.inSewer,
              );
              p.x = cx;
              p.z = cz;
              p.portalCooldown = 1.35;
              this.pendingEvents.push({
                type: 'BielPortalUsed',
                fromX,
                fromZ,
                toX: cx,
                toZ: cz,
                playerId: p.id,
                inSewer: p.inSewer,
              });
            }
          }

          for (const enemy of this.enemies) {
            if (
              enemy.hp <= 0 ||
              (enemy.portalCooldown ?? 0) > 0 ||
              Boolean(enemy.inSewer) !== Boolean(portal.inSewer)
            ) {
              continue;
            }
            const enterR = 1.05 + enemy.radius * 0.35;
            const dA = Math.hypot(enemy.x - portal.ax, enemy.z - portal.az);
            const dB = Math.hypot(enemy.x - portal.bx, enemy.z - portal.bz);
            if (dA <= enterR || dB <= enterR) {
              const fromX = dA <= dB ? portal.ax : portal.bx;
              const fromZ = dA <= dB ? portal.az : portal.bz;
              const toRawX = dA <= dB ? portal.bx : portal.ax;
              const toRawZ = dA <= dB ? portal.bz : portal.az;
              const [toX, toZ] = this.constrainEnemyPosition(enemy, toRawX, toRawZ);
              const ownerDurMult = 1 + (portalOwner?.upgrades.duracao ?? 0) * 0.12;
              const ownerDmg = portalOwner ? this.getEffectiveDamage(portalOwner) : 22;
              enemy.portalCooldown = 1.85;
              enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, 1.8 * ownerDurMult);
              enemy.x = toX;
              enemy.z = toZ;
              this.applyBielAnnotationAndCorrelation(
                portalOwner,
                enemy,
                'coordenada',
                ownerDmg * 0.65,
                { x: fromX, z: fromZ },
              );
              this.pendingEvents.push({
                type: 'BielPortalUsed',
                fromX,
                fromZ,
                toX,
                toZ,
                isEnemy: true,
                inSewer: enemy.inSewer,
              });
            }
          }
        }
        nextPortals.push(portal);
      }
      this.bielPortals = nextPortals;
    }

    // Axioma da Realidade de Biel (R — detonação após 2,5s)
    if (this.bielAxiomZones.length > 0) {
      const nextAxioms: BielAxiomZone[] = [];
      for (const zone of this.bielAxiomZones) {
        zone.timer -= dt;
        if (zone.timer <= 0) {
          const owner = this.players.get(zone.ownerId);
          this.detonateAxiomAt(
            owner,
            zone.x,
            zone.z,
            zone.radius,
            zone.damage,
            1.0,
            zone.inSewer,
            false,
          );
          for (const portal of this.bielPortals) {
            if (
              portal.awaitingB ||
              portal.bx === undefined ||
              portal.bz === undefined ||
              Boolean(portal.inSewer) !== Boolean(zone.inSewer)
            ) {
              continue;
            }
            const aIn = Math.hypot(portal.ax - zone.x, portal.az - zone.z) <= zone.radius + 0.8;
            const bIn = Math.hypot(portal.bx - zone.x, portal.bz - zone.z) <= zone.radius + 0.8;
            if (aIn && !bIn) {
              this.detonateAxiomAt(
                owner,
                portal.bx,
                portal.bz,
                zone.radius * 0.72,
                zone.damage,
                0.6,
                zone.inSewer,
                true,
              );
            } else if (bIn && !aIn) {
              this.detonateAxiomAt(
                owner,
                portal.ax,
                portal.az,
                zone.radius * 0.72,
                zone.damage,
                0.6,
                zone.inSewer,
                true,
              );
            }
          }
        } else {
          nextAxioms.push(zone);
        }
      }
      this.bielAxiomZones = nextAxioms;
    }

    if (this.stoneRainZones.length > 0) {
      const nextZones: typeof this.stoneRainZones = [];
      for (const zone of this.stoneRainZones) {
        zone.waveTimer -= dt;
        if (zone.waveTimer <= 0) {
          zone.wavesLeft -= 1;
          zone.waveTimer = zone.waveInterval;
          const owner = this.players.get(zone.ownerId);
          this.pendingEvents.push({
            type: 'RockImpact',
            x: zone.x,
            z: zone.z,
            radius: zone.radius,
            inSewer: zone.inSewer,
          });
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0 || Boolean(enemy.inSewer) !== Boolean(zone.inSewer)) continue;
            const dx = enemy.x - zone.x;
            const dz = enemy.z - zone.z;
            const d = Math.hypot(dx, dz);
            if (d <= zone.radius + enemy.radius) {
              const wasAlive = enemy.hp > 0;
              const dealt = owner
                ? this.computeHitDamage(owner, enemy, zone.damagePerWave)
                : zone.damagePerWave;
              enemy.hp -= dealt;
              enemy.hitFlash = 1.0;
              if (owner) {
                this.applyLifesteal(owner, dealt);
                if ((zone.lifestealFlat ?? 0) > 0) {
                  owner.hp = Math.min(owner.maxHp, owner.hp + (zone.lifestealFlat ?? 0));
                }
              }
              if (!enemy.isBoss && d > 0.05) {
                enemy.x += (dx / d) * 0.45;
                enemy.z += (dz / d) * 0.45;
              }
              if (wasAlive && enemy.hp <= 0 && owner) {
                owner.totalKills += 1;
                this.advanceQuestKill(owner, enemy.zone);
              }
              this.pendingEvents.push({
                type: 'EnemyHit',
                x: enemy.x,
                z: enemy.z,
                inSewer: enemy.inSewer,
              });
            }
          }
        }
        if (zone.wavesLeft > 0) {
          nextZones.push(zone);
        }
      }
      this.stoneRainZones = nextZones;
    }

    for (const enemy of this.enemies) {
      if ((enemy.dotTimer ?? 0) > 0 && enemy.hp > 0) {
        const wasAlive = enemy.hp > 0;
        enemy.dotTimer = Math.max(0, (enemy.dotTimer ?? 0) - dt);
        enemy.hp -= (enemy.dotDps ?? 0) * dt;
        if (wasAlive && enemy.hp <= 0 && enemy.dotOwnerId) {
          const dotOwner = this.players.get(enemy.dotOwnerId);
          if (dotOwner) {
            dotOwner.totalKills += 1;
            this.advanceQuestKill(dotOwner, enemy.zone);
          }
        }
      }
    }

    const playerList = Array.from(this.players.values());

    // Explosão de inimigos derrotados
    const explosions: Array<{
      x: number;
      z: number;
      radius: number;
      dmg: number;
      owner: ServerPlayer;
      inSewer?: boolean;
    }> = [];
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 && playerList.length > 0) {
        let bestPlayer: ServerPlayer | null = null;
        let bestDist = 18.0;
        for (const p of playerList) {
          if (Boolean(p.inSewer) !== Boolean(enemy.inSewer)) continue;
          if (p.upgrades.explosao <= 0) continue;
          const d = Math.hypot(p.x - enemy.x, p.z - enemy.z);
          if (d < bestDist) {
            bestDist = d;
            bestPlayer = p;
          }
        }
        if (bestPlayer) {
          const expChance = Math.min(0.9, bestPlayer.upgrades.explosao * 0.12);
          if (this.nextRand() < expChance) {
            explosions.push({
              x: enemy.x,
              z: enemy.z,
              radius: 3.6 * (1 + bestPlayer.upgrades.areaDeEfeito * 0.08),
              dmg:
                25 +
                this.getEffectiveDamage(bestPlayer) *
                  (0.75 + bestPlayer.upgrades.explosao * 0.25),
              owner: bestPlayer,
              inSewer: enemy.inSewer,
            });
          }
        }
      }
    }
    for (const exp of explosions) {
      for (const target of this.enemies) {
        if (target.hp <= 0 || Boolean(target.inSewer) !== Boolean(exp.inSewer)) continue;
        const d = Math.hypot(target.x - exp.x, target.z - exp.z);
        if (d <= exp.radius + target.radius) {
          const wasAlive = target.hp > 0;
          target.hp -= exp.dmg;
          target.hitFlash = 1.0;
          if (wasAlive && target.hp <= 0) {
            exp.owner.totalKills += 1;
            this.advanceQuestKill(exp.owner, target.zone);
          }
          this.pendingEvents.push({
            type: 'EnemyHit',
            x: target.x,
            z: target.z,
            inSewer: target.inSewer,
          });
        }
      }
    }

    const aliveEnemies: ServerEnemy[] = [];
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) {
        const hitMap = this.taigaHitMarks.get(enemy.id);
        if (hitMap) {
          for (const pid of hitMap.keys()) {
            const tp = this.players.get(pid);
            if (tp && tp.character === 'taiga' && !tp.taigaTigerForm) {
              this.grantTaigaEssence(
                tp,
                TAIGA_ESSENCE_KILL + (enemy.isBoss ? TAIGA_ESSENCE_BOSS_BONUS : 0),
              );
            }
          }
        }
        const leapMark = this.taigaLeapMarks.get(enemy.id);
        if (leapMark && !this.taigaRefundedLeapCastIds.has(leapMark.castId)) {
          const lp = this.players.get(leapMark.ownerId);
          if (lp && lp.character === 'taiga' && lp.taigaTigerForm) {
            this.taigaRefundedLeapCastIds.add(leapMark.castId);
            lp.bielSkillCooldowns.laminaDeAgua = Number(
              (lp.bielSkillCooldowns.laminaDeAgua * 0.3).toFixed(1),
            );
            this.pendingEvents.push({
              type: 'TaigaLeapReset',
              x: enemy.x,
              z: enemy.z,
              playerId: lp.id,
              inSewer: enemy.inSewer,
            });
          }
        }
        this.taigaHitMarks.delete(enemy.id);
        this.taigaLeapMarks.delete(enemy.id);
        let killer: ServerPlayer | null = null;
        let bestDist = 20.0;
        for (const p of playerList) {
          if (Boolean(p.inSewer) !== Boolean(enemy.inSewer)) continue;
          const px = p.francisColossus?.active ? p.francisColossus.x : p.x;
          const pz = p.francisColossus?.active ? p.francisColossus.z : p.z;
          const d = Math.hypot(px - enemy.x, pz - enemy.z);
          if (d < bestDist) {
            bestDist = d;
            killer = p;
          }
        }
        if (killer && (killer.upgrades.ganancia > 0 || killer.upgrades.experiencia > 0)) {
          const bounty = Math.round(
            (killer.upgrades.ganancia * 1.5 + killer.upgrades.experiencia * 0.8) *
              enemy.zone,
          );
          if (bounty > 0) killer.gold += bounty;
        }
        if (enemy.kind === 'TitaClareira' && !enemy.customName && !enemy.inSewer) {
          this.zone1BossDefeated = true;
          const loot: DropKind[] = [
            'LascaQuartzo',
            'LascaQuartzo',
            'LascaQuartzo',
            'CristalEtereo',
          ];
          loot.forEach((kind, i) => {
            const ang = (i / loot.length) * Math.PI * 2;
            this.drops.push({
              id: this.allocId(),
              kind,
              x: enemy.x + Math.cos(ang) * 1.1,
              z: enemy.z + Math.sin(ang) * 1.1,
              age: 0,
            });
          });
        } else if (enemy.kind === 'SenhorObsidiana' && !enemy.customName && !enemy.inSewer) {
          this.zone2BossDefeated = true;
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2;
            this.drops.push({
              id: this.allocId(),
              kind: 'NucleoArcano',
              x: enemy.x + Math.cos(ang) * 1.2,
              z: enemy.z + Math.sin(ang) * 1.2,
              age: 0,
            });
          }
        } else if (enemy.kind === 'MonarcaAbissal' && !enemy.customName && !enemy.inSewer) {
          this.zone3BossDefeated = true;
          for (let i = 0; i < 5; i++) {
            const ang = (i / 5) * Math.PI * 2;
            this.drops.push({
              id: this.allocId(),
              kind: 'NucleoArcano',
              x: enemy.x + Math.cos(ang) * 1.35,
              z: enemy.z + Math.sin(ang) * 1.35,
              age: 0,
            });
          }
        } else if (enemy.isBoss) {
          for (let i = 0; i < 3; i++) {
            const ang = (i / 3) * Math.PI * 2;
            this.drops.push({
              id: this.allocId(),
              kind: enemy.zone >= 6 ? 'NucleoArcano' : 'CristalEtereo',
              x: enemy.x + Math.cos(ang) * 1.15,
              z: enemy.z + Math.sin(ang) * 1.15,
              age: 0,
              inSewer: enemy.inSewer,
            });
          }
          if (killer) {
            killer.gold += Math.round(
              (45 + enemy.zone * 12) * this.getGoldMultiplier(killer),
            );
          }
        } else {
          let dropKind: DropKind =
            enemy.kind === 'SlimeMusgo'
              ? 'EssenciaVerde'
              : enemy.kind === 'GolemBroto'
                ? 'LascaQuartzo'
                : enemy.kind === 'EspectroAmetista' ||
                    enemy.kind === 'AranhaAbissal' ||
                    enemy.kind === 'SentinelaRunica'
                  ? 'CristalEtereo'
                  : 'NucleoArcano';
          const nightRareBonus = this.isNight && !enemy.inSewer ? 0.25 : 0;
          const luckBonus =
            (killer && this.hasBuff(killer, 'fonte') ? 0.15 : 0) + nightRareBonus;
          if (
            ((killer && killer.upgrades.sorte > 0) || luckBonus > 0) &&
            this.nextRand() <
              Math.min(0.88, (killer?.upgrades.sorte ?? 0) * 0.1 + luckBonus)
          ) {
            dropKind = this.upgradeDropTier(dropKind);
          }
          if (enemy.isNocturnal) {
            dropKind = this.upgradeDropTier(dropKind);
            if (killer) {
              killer.gold += Math.round(
                (18 + enemy.zone * 12) * this.getGoldMultiplier(killer),
              );
            }
          } else if (this.isNight && !enemy.inSewer && killer) {
            killer.gold += Math.round(
              (4 + enemy.zone * 3) * this.getGoldMultiplier(killer),
            );
          }
          this.drops.push({
            id: this.allocId(),
            kind: dropKind,
            x: enemy.x,
            z: enemy.z,
            age: 0,
            inSewer: enemy.inSewer,
          });
          if (
            killer &&
            killer.upgrades.descoberta > 0 &&
            this.nextRand() < Math.min(0.6, killer.upgrades.descoberta * 0.08)
          ) {
            this.drops.push({
              id: this.allocId(),
              kind: this.upgradeDropTier(dropKind),
              x: enemy.x + 0.65,
              z: enemy.z - 0.55,
              age: 0,
              inSewer: enemy.inSewer,
            });
            killer.gold += Math.round(
              (8 + enemy.zone * 10) * this.getGoldMultiplier(killer),
            );
          }
        }
        if (enemy.isBoss && this.isRoomEndgameUnlocked()) {
          const tier = enemy.ascensionTier ?? Math.max(1, this.endgameBossTier);
          const extraCores = 1 + Math.min(3, Math.floor(tier / 2));
          for (let c = 0; c < extraCores; c++) {
            const ang = (c / Math.max(1, extraCores)) * Math.PI * 2 + 0.35;
            this.drops.push({
              id: this.allocId(),
              kind: 'NucleoArcano',
              x: enemy.x + Math.cos(ang) * 1.65,
              z: enemy.z + Math.sin(ang) * 1.65,
              age: 0,
              inSewer: enemy.inSewer,
            });
          }
          const endgameGold = Math.round(
            (75 + enemy.zone * 25 + tier * 40) *
              (killer ? this.getGoldMultiplier(killer) : 1),
          );
          if (killer) killer.gold += endgameGold;
          this.endgameBossTier = Math.min(10, Math.max(1, tier + 1));
          this.pendingEvents.push({
            type: 'EndgameBossDefeated',
            name: getBossHudTitle(enemy),
            ascensionTier: tier,
            goldEarned: endgameGold,
            x: enemy.x,
            z: enemy.z,
            inSewer: enemy.inSewer,
          });
        }
        this.pendingEvents.push({
          type: 'EnemyDefeated',
          x: enemy.x,
          z: enemy.z,
          kind: enemy.kind,
          isBoss: enemy.isBoss,
          customName: enemy.customName,
          zone: enemy.zone,
          inSewer: enemy.inSewer,
        });
      } else {
        aliveEnemies.push(enemy);
      }
    }
    this.enemies = aliveEnemies;

    if (this.enemyProjectiles.length > 0) {
      const nextProj: EnemyProjectile[] = [];
      for (const proj of this.enemyProjectiles) {
        proj.x += proj.vx * dt;
        proj.z += proj.vz * dt;
        proj.ttl -= dt;
        if (proj.ttl <= 0) continue;
        if (
          pointHitsStaticObstacle(proj.x, proj.z, proj.radius * 0.75, {
            inSewer: proj.inSewer,
            zone2Unlocked: this.zone2Unlocked,
            zone3Unlocked: this.zone3Unlocked,
            zone4Unlocked: this.zone4Unlocked,
          })
        ) {
          continue;
        }
        let hitPlayer: ServerPlayer | null = null;
        let hitColossusOwner: ServerPlayer | null = null;
        for (const p of playerList) {
          const col = p.francisColossus;
          if (col?.active && Boolean(col.inSewer) === Boolean(proj.inSewer)) {
            if (Math.hypot(proj.x - col.x, proj.z - col.z) <= proj.radius + 0.95) {
              hitColossusOwner = p;
              break;
            }
          }
          if (Boolean(p.inSewer) !== Boolean(proj.inSewer)) continue;
          if (Math.hypot(proj.x - p.x, proj.z - p.z) <= proj.radius + 0.45) {
            hitPlayer = p;
            break;
          }
        }
        if (hitColossusOwner) {
          this.applyDamageToColossus(
            hitColossusOwner,
            proj.damage,
            proj.kind.startsWith('boss_') || proj.kind === 'runic',
          );
          continue;
        }
        if (hitPlayer) {
          this.applyDamageToPlayer(
            hitPlayer,
            proj.damage,
            proj.kind.startsWith('boss_') || proj.kind === 'runic',
            proj.x - proj.vx * 0.05,
            proj.z - proj.vz * 0.05,
          );
          continue;
        }
        nextProj.push(proj);
      }
      this.enemyProjectiles = nextProj;
    }

    if (this.enemyTelegraphs.length > 0) {
      const nextTelegraphs: EnemyTelegraph[] = [];
      for (const tel of this.enemyTelegraphs) {
        tel.timer -= dt;
        if (tel.timer <= 0) {
          this.pendingEvents.push({
            type: 'EnemyTelegraphImpact',
            kind: tel.kind,
            x: tel.x,
            z: tel.z,
            radius: tel.radius,
            inSewer: tel.inSewer,
          });
          const telOwner = this.enemies.find((e) => e.id === tel.ownerId);
          if (tel.kind === 'charge') {
            if (telOwner && telOwner.hp > 0) {
              const cdx = (tel.targetX ?? tel.x) - telOwner.x;
              const cdz = (tel.targetZ ?? tel.z) - telOwner.z;
              const cdist = Math.max(0.05, Math.hypot(cdx, cdz));
              const chargeSpeed = telOwner.isBoss ? 15.0 : 13.0;
              telOwner.chargeTimer = 0.28;
              telOwner.chargeVx = (cdx / cdist) * chargeSpeed;
              telOwner.chargeVz = (cdz / cdist) * chargeSpeed;
              telOwner.yaw = Math.atan2(cdx / cdist, cdz / cdist);
            }
          }
          const isHeavyTel =
            tel.kind === 'void_rupture' || tel.kind === 'abyssal_nova';
          for (const p of playerList) {
            const col = p.francisColossus;
            if (col?.active && Boolean(col.inSewer) === Boolean(tel.inSewer)) {
              if (Math.hypot(col.x - tel.x, col.z - tel.z) <= tel.radius + 0.85) {
                this.applyDamageToColossus(p, tel.damage, isHeavyTel);
              }
            }
            if (Boolean(p.inSewer) !== Boolean(tel.inSewer)) continue;
            if (Math.hypot(p.x - tel.x, p.z - tel.z) <= tel.radius + 0.35) {
              if (
                tel.kind === 'slam' ||
                tel.kind === 'charge' ||
                tel.kind === 'void_rupture' ||
                tel.kind === 'abyssal_nova'
              ) {
                this.applyPlayerCrowdControl(p);
              }
              this.applyDamageToPlayer(
                p,
                tel.damage,
                isHeavyTel,
                telOwner?.x ?? tel.x,
                telOwner?.z ?? tel.z,
              );
            }
          }
        } else {
          nextTelegraphs.push(tel);
        }
      }
      this.enemyTelegraphs = nextTelegraphs;
    }

    const temporalSnapbacks: Array<{
      fromX: number;
      fromZ: number;
      toX: number;
      toZ: number;
      inSewer?: boolean;
    }> = [];
    for (const enemy of this.enemies) {
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 4.5);
      enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
      enemy.actionCooldown = Math.max(0, (enemy.actionCooldown ?? 0.9) - dt);
      if ((enemy.slowTimer ?? 0) > 0) {
        enemy.slowTimer = Math.max(0, (enemy.slowTimer ?? 0) - dt);
      }
      if ((enemy.rootTimer ?? 0) > 0) {
        enemy.rootTimer = Math.max(0, (enemy.rootTimer ?? 0) - dt);
      }
      if ((enemy.suspendTimer ?? 0) > 0) {
        enemy.suspendTimer = Math.max(0, (enemy.suspendTimer ?? 0) - dt);
      }
      if ((enemy.stunTimer ?? 0) > 0) {
        enemy.stunTimer = Math.max(0, (enemy.stunTimer ?? 0) - dt);
      }
      if ((enemy.taigaHuntMarkTimer ?? 0) > 0) {
        enemy.taigaHuntMarkTimer = Math.max(0, (enemy.taigaHuntMarkTimer ?? 0) - dt);
        if (enemy.taigaHuntMarkTimer === 0) {
          delete enemy.taigaHuntMarkOwnerId;
        }
      }
      if ((enemy.portalCooldown ?? 0) > 0) {
        enemy.portalCooldown = Math.max(0, (enemy.portalCooldown ?? 0) - dt);
      }
      if (enemy.bielAnnotations) {
        const ann = enemy.bielAnnotations;
        if ((ann.semente ?? 0) > 0) {
          ann.semente = Math.max(0, (ann.semente ?? 0) - dt);
          if (ann.semente <= 0) delete ann.semente;
        }
        if ((ann.coordenada ?? 0) > 0) {
          ann.coordenada = Math.max(0, (ann.coordenada ?? 0) - dt);
          if (ann.coordenada <= 0) {
            delete ann.coordenada;
            delete ann.coordPortalX;
            delete ann.coordPortalZ;
          }
        }
        if ((ann.instante ?? 0) > 0) {
          ann.instante = Math.max(0, (ann.instante ?? 0) - dt);
          if (ann.instante <= 0) delete ann.instante;
        }
        if (
          (ann.semente ?? 0) <= 0 &&
          (ann.coordenada ?? 0) <= 0 &&
          (ann.instante ?? 0) <= 0
        ) {
          enemy.bielAnnotations = undefined;
        }
      }
      if (enemy.bielTemporalMark) {
        enemy.bielTemporalMark.remaining -= dt;
        if (enemy.bielTemporalMark.remaining <= 0) {
          const mark = enemy.bielTemporalMark;
          const fromX = enemy.x;
          const fromZ = enemy.z;
          const [toX, toZ] = this.constrainEnemyPosition(
            enemy,
            mark.recordX,
            mark.recordZ,
          );
          enemy.x = toX;
          enemy.z = toZ;
          temporalSnapbacks.push({
            fromX,
            fromZ,
            toX,
            toZ,
            inSewer: enemy.inSewer,
          });
          delete enemy.bielTemporalMark;
        }
      }

      if (
        enemy.isBoss &&
        (enemy.phase ?? 1) === 1 &&
        enemy.hp > 0 &&
        enemy.hp <= enemy.maxHp * 0.5
      ) {
        enemy.phase = 2;
        enemy.speed = Number((enemy.speed * 1.22).toFixed(2));
        enemy.actionCooldown = Math.min(enemy.actionCooldown, 0.45);
        this.pendingEvents.push({
          type: 'BossPhaseChanged',
          name: getBossHudTitle(enemy),
          phase: 2,
          x: enemy.x,
          z: enemy.z,
          inSewer: enemy.inSewer,
        });
      }

      const nightActive = this.isNight && !enemy.inSewer;
      const aggroRadius = nightActive ? 22.0 : 16.0;
      const nightSpeedMult = nightActive ? 1.18 : 1.0;
      const nightDmgMult = nightActive ? 1.15 : 1.0;
      const nightCdMult = nightActive ? 0.8 : 1.0;

      let targetCoord: {
        x: number;
        z: number;
        player: ServerPlayer;
        isColossus: boolean;
      } | null = null;
      let bestDist = aggroRadius;
      for (const p of playerList) {
        const candidates: Array<{ x: number; z: number; inSewer: boolean; isColossus: boolean }> = [
          { x: p.x, z: p.z, inSewer: Boolean(p.inSewer), isColossus: false },
        ];
        if (p.francisColossus?.active) {
          candidates.push({
            x: p.francisColossus.x,
            z: p.francisColossus.z,
            inSewer: Boolean(p.francisColossus.inSewer),
            isColossus: true,
          });
        }
        for (const cand of candidates) {
          if (cand.inSewer !== Boolean(enemy.inSewer)) continue;
          const distAltar = cand.inSewer
            ? Infinity
            : Math.hypot(cand.x - ALTAR_POS.x, cand.z - ALTAR_POS.z);
          const eligible = enemy.inSewer
            ? true
            : enemy.zone === 1
              ? distAltar > ALTAR_RADIUS + 2.5 && cand.z > -24.5
              : enemy.zone === 2
                ? cand.z <= -24.5 && cand.z > -91.5
                : enemy.zone === 3
                  ? cand.z <= -91.5 && cand.z > -187.5
                  : this.getZoneFromCoords(cand.x, cand.z) === enemy.zone;
          if (!eligible) continue;
          const d = Math.hypot(cand.x - enemy.x, cand.z - enemy.z);
          if (d < bestDist) {
            bestDist = d;
            targetCoord = { x: cand.x, z: cand.z, player: p, isColossus: cand.isColossus };
          }
        }
      }

      const stunned = (enemy.stunTimer ?? 0) > 0;
      const immobilized =
        (enemy.rootTimer ?? 0) > 0 || (enemy.suspendTimer ?? 0) > 0 || stunned;
      if (immobilized) {
        enemy.chargeTimer = 0;
      } else if ((enemy.chargeTimer ?? 0) > 0) {
        enemy.chargeTimer = Math.max(0, (enemy.chargeTimer ?? 0) - dt);
        enemy.x += (enemy.chargeVx ?? 0) * dt;
        enemy.z += (enemy.chargeVz ?? 0) * dt;
      } else {
        const isRangedKind =
          !enemy.isBoss &&
          (enemy.kind === 'EspectroAmetista' || enemy.kind === 'SentinelaRunica');
        const tx = targetCoord ? targetCoord.x : enemy.homeX;
        const tz = targetCoord ? targetCoord.z : enemy.homeZ;
        const tdx = tx - enemy.x;
        const tdz = tz - enemy.z;
        const tdist = Math.hypot(tdx, tdz);

        if (targetCoord && isRangedKind && bestDist < 4.8) {
          const bvx = -tdx / Math.max(0.05, tdist);
          const bvz = -tdz / Math.max(0.05, tdist);
          const moveScale = (enemy.slowTimer ?? 0) > 0 ? 0.55 : 1.0;
          enemy.x += bvx * enemy.speed * 0.72 * nightSpeedMult * moveScale * dt;
          enemy.z += bvz * enemy.speed * 0.72 * nightSpeedMult * moveScale * dt;
          enemy.yaw = Math.atan2(tdx, tdz);
        } else if (tdist > (isRangedKind && targetCoord ? 6.2 : 0.45)) {
          const vx = tdx / tdist;
          const vz = tdz / tdist;
          const moveScale = (enemy.slowTimer ?? 0) > 0 ? 0.55 : 1.0;
          enemy.x += vx * enemy.speed * nightSpeedMult * moveScale * dt;
          enemy.z += vz * enemy.speed * nightSpeedMult * moveScale * dt;
          enemy.yaw = Math.atan2(vx, vz);
        }
      }

      if (enemy.inSewer) {
        const [sx, sz] = resolveSewerStaticCollisions(
          enemy.x,
          enemy.z,
          Math.max(0.65, enemy.radius * 0.65),
        );
        enemy.x = sx;
        enemy.z = sz;
      } else if (enemy.zone === 1) {
        const [ex, ez] = resolveZone1ActorObstacles(
          enemy.x,
          enemy.z,
          enemy.radius * 0.35,
        );
        enemy.x = Math.max(-21.0, Math.min(21.0, ex));
        enemy.z = Math.max(-19.5, Math.min(19.5, ez));
      } else if (enemy.zone === 2) {
        const [ex, ez] = resolveZone2ActorObstacles(
          enemy.x,
          enemy.z,
          enemy.radius * 0.35,
        );
        enemy.x = Math.max(-30.0, Math.min(30.0, ex));
        enemy.z = Math.max(-84.5, Math.min(-30.5, ez));
      } else if (enemy.zone === 3) {
        const [ex, ez] = resolveZone3ActorObstacles(
          enemy.x,
          enemy.z,
          enemy.radius * 0.35,
        );
        enemy.x = Math.max(-43.0, Math.min(43.0, ex));
        enemy.z = Math.max(-177.0, Math.min(-97.5, ez));
      } else if (enemy.zone === 5 || enemy.zone === 6 || enemy.zone === 7) {
        const [ex, ez] = resolveSingleForestCollisions(
          enemy.zone,
          enemy.x,
          enemy.z,
        );
        enemy.x = ex;
        enemy.z = ez;
      }

      if (!stunned && targetCoord && (enemy.actionCooldown ?? 0) <= 0) {
        this.triggerEnemyCombatAction(
          enemy,
          targetCoord.x,
          targetCoord.z,
          bestDist,
          nightDmgMult,
          nightCdMult,
        );
      }

      const contactReach = enemy.radius + (targetCoord?.isColossus ? 1.05 : 0.65);
      if (!stunned && targetCoord && bestDist <= contactReach && enemy.attackTimer <= 0) {
        enemy.attackTimer = 0.85 * nightCdMult;
        if (targetCoord.isColossus) {
          this.applyDamageToColossus(
            targetCoord.player,
            enemy.contactDamage * nightDmgMult,
            enemy.isBoss || enemy.zone >= 2,
          );
        } else {
          this.applyDamageToPlayer(
            targetCoord.player,
            enemy.contactDamage * nightDmgMult,
            enemy.isBoss || enemy.zone >= 2,
            enemy.x,
            enemy.z,
          );
        }
      }
    }

    if (temporalSnapbacks.length > 0) {
      this.pendingEvents.push({
        type: 'BielTemporalSnapback',
        targets: temporalSnapbacks.map(({ fromX, fromZ, toX, toZ }) => ({
          fromX,
          fromZ,
          toX,
          toZ,
        })),
        inSewer: temporalSnapbacks[0]?.inSewer,
      });
    }

    for (const p of this.players.values()) {
      if (p.hp <= 0) {
        if (p.francisColossus?.active) {
          this.recallFrancisColossus(p, false, true);
        }
        p.francisTectonicDash = null;
        p.francisMountainShield = 0;
        p.francisMountainSkinTimer = 0;
        this.clearMartinsTransientStates(p, true);
        this.clearTaigaTransientStates(p, false);
        if (p.upgrades.ressurgimento > 0 && p.reviveReady) {
          p.reviveReady = false;
          const revivePct = Math.min(
            1.0,
            0.45 + (p.upgrades.ressurgimento - 1) * 0.15,
          );
          p.hp = Math.max(10, Math.round(p.maxHp * revivePct));
          p.shield = p.maxShield;
          p.invulnTimer = 1.6;
          this.pendingEvents.push({ type: 'BielRevived', playerId: p.id });
        } else {
          p.hp = p.maxHp;
          p.shield = p.maxShield;
          p.reviveReady = p.upgrades.ressurgimento > 0;
          p.inSewer = false;
          p.dashTimer = 0;
          p.francisExhaustionTimer = 0;
          if (p.returnPoint === 'cidade') {
            p.x = CITY_ALTAR_POS.x;
            p.z = CITY_ALTAR_POS.z + 3.2;
          } else {
            p.x = ALTAR_POS.x + 3.0;
            p.z = ALTAR_POS.z;
          }
          const keep = Math.floor(p.carriedDrops.length / 2);
          p.carriedDrops = p.carriedDrops.slice(0, keep);
          this.pendingEvents.push({ type: 'BielRespawned', playerId: p.id });
        }
      }
    }

    const nextDrops: ServerDrop[] = [];
    for (const drop of this.drops) {
      drop.age += dt;
      let collector: ServerPlayer | null = null;
      let bestDist = Infinity;
      for (const p of playerList) {
        if (Boolean(p.inSewer) !== Boolean(drop.inSewer)) continue;
        if (p.carriedDrops.length >= p.maxCarry) continue;
        const pullRadius = 3.4 + p.upgrades.magnetismo * 1.2;
        const d = Math.hypot(p.x - drop.x, p.z - drop.z);
        if (d < pullRadius && d < bestDist) {
          bestDist = d;
          collector = p;
        }
      }

      if (collector) {
        const dx = collector.x - drop.x;
        const dz = collector.z - drop.z;
        const pullSpeed = 10.5 + collector.upgrades.magnetismo * 2.2;
        const pull = Math.min(bestDist, pullSpeed * dt);
        if (bestDist > 0.01) {
          drop.x += (dx / bestDist) * pull;
          drop.z += (dz / bestDist) * pull;
        }
        if (bestDist < 1.15) {
          collector.carriedDrops.push(drop.kind);
          this.pendingEvents.push({
            type: 'DropCollected',
            kind: drop.kind,
            playerId: collector.id,
          });
          continue;
        }
      }

      if (drop.age < 90.0) nextDrops.push(drop);
    }
    this.drops = nextDrops;

    const z1Count = this.enemies.filter((e) => e.zone === 1 && !e.isBoss).length;
    if (z1Count < 6) {
      this.spawnTimerZ1 += dt;
      if (this.spawnTimerZ1 >= 4.0) {
        this.spawnTimerZ1 = 0;
        this.spawnEnemy(1);
      }
    }
    if (!this.enemies.some((e) => e.kind === 'TitaClareira' && !e.customName && !e.inSewer)) {
      this.bossTimerZ1 += dt;
      if (this.bossTimerZ1 >= 60.0) {
        this.bossTimerZ1 = 0;
        this.spawnBoss(1);
      }
    }
    const z2Count = this.enemies.filter((e) => e.zone === 2 && !e.isBoss).length;
    if (z2Count < 8) {
      this.spawnTimerZ2 += dt;
      if (this.spawnTimerZ2 >= 4.5) {
        this.spawnTimerZ2 = 0;
        this.spawnEnemy(2);
      }
    }
    if (!this.enemies.some((e) => e.kind === 'SenhorObsidiana' && !e.customName && !e.inSewer)) {
      this.bossTimerZ2 += dt;
      if (this.bossTimerZ2 >= 75.0) {
        this.bossTimerZ2 = 0;
        this.spawnBoss(2);
      }
    }
    const z3Count = this.enemies.filter((e) => e.zone === 3 && !e.isBoss).length;
    if (z3Count < 11) {
      this.spawnTimerZ3 += dt;
      if (this.spawnTimerZ3 >= 4.2) {
        this.spawnTimerZ3 = 0;
        this.spawnEnemy(3);
      }
    }
    if (!this.enemies.some((e) => e.kind === 'MonarcaAbissal' && !e.customName && !e.inSewer)) {
      this.bossTimerZ3 += dt;
      if (this.bossTimerZ3 >= 90.0) {
        this.bossTimerZ3 = 0;
        this.spawnBoss(3);
      }
    }
    if (this.enemies.filter((e) => e.zone === 5 && !e.isBoss).length < 5) {
      this.spawnTimerZ5 += dt;
      if (this.spawnTimerZ5 >= 5.5) {
        this.spawnTimerZ5 = 0;
        this.spawnEnemy(5);
      }
    }
    if (!this.enemies.some((e) => e.zone === 5 && e.isBoss)) {
      this.bossTimerZ5 += dt;
      if (this.bossTimerZ5 >= 75.0) {
        this.bossTimerZ5 = 0;
        this.spawnBoss(5);
      }
    }
    if (this.enemies.filter((e) => e.zone === 6 && !e.isBoss).length < 6) {
      this.spawnTimerZ6 += dt;
      if (this.spawnTimerZ6 >= 5.5) {
        this.spawnTimerZ6 = 0;
        this.spawnEnemy(6);
      }
    }
    if (!this.enemies.some((e) => e.zone === 6 && e.isBoss)) {
      this.bossTimerZ6 += dt;
      if (this.bossTimerZ6 >= 80.0) {
        this.bossTimerZ6 = 0;
        this.spawnBoss(6);
      }
    }
    if (this.enemies.filter((e) => e.zone === 7 && !e.isBoss).length < 5) {
      this.spawnTimerZ7 += dt;
      if (this.spawnTimerZ7 >= 5.5) {
        this.spawnTimerZ7 = 0;
        this.spawnEnemy(7);
      }
    }
    if (!this.enemies.some((e) => e.zone === 7 && e.isBoss)) {
      this.bossTimerZ7 += dt;
      if (this.bossTimerZ7 >= 75.0) {
        this.bossTimerZ7 = 0;
        this.spawnBoss(7);
      }
    }
    if (this.enemies.filter((e) => e.inSewer && !e.isBoss).length < 4) {
      this.spawnTimerSewer += dt;
      if (this.spawnTimerSewer >= 6.0) {
        this.spawnTimerSewer = 0;
        this.spawnSewerEnemy();
      }
    }
    if (!this.enemies.some((e) => e.inSewer && e.isBoss)) {
      this.bossTimerSewer += dt;
      if (this.bossTimerSewer >= 75.0) {
        this.bossTimerSewer = 0;
        this.spawnSewerBoss();
      }
    }

    if (this.isNight) {
      this.nocturnalSpawnTimer += dt;
      if (this.nocturnalSpawnTimer >= 6.5) {
        this.nocturnalSpawnTimer = 0;
        const huntZones: ZoneId[] = [1];
        if (this.zone2Unlocked) huntZones.push(2);
        if (this.zone3Unlocked) huntZones.push(3);
        if (this.zone4Unlocked) huntZones.push(5, 6, 7);
        for (const hz of huntZones) {
          if (!this.enemies.some((e) => e.isNocturnal && e.zone === hz && !e.inSewer)) {
            this.spawnNocturnalEnemy(hz);
          }
        }
      }
    } else {
      this.enemies = this.enemies.filter((e) => {
        if (!e.isNocturnal) return true;
        return playerList.some(
          (p) => !p.inSewer && Math.hypot(e.x - p.x, e.z - p.z) <= 12.0,
        );
      });
    }
  }

  private clampZone1(x: number, z: number): [number, number] {
    return resolveZone1ActorObstacles(x, z, 0);
  }

  private clampZone2(x: number, z: number): [number, number] {
    return resolveZone2ActorObstacles(x, z, 0);
  }

  private clampZone3(x: number, z: number): [number, number] {
    return resolveZone3ActorObstacles(x, z, 0);
  }

  private clampZone4(x: number, z: number): [number, number] {
    return resolveCityCollisions(x, z);
  }

  private constrainPosition(
    x: number,
    z: number,
    prevZ: number,
    prevX = 0,
    inSewer = false,
  ): [number, number] {
    if (inSewer) {
      return resolveSewerStaticCollisions(x, z, 0.65);
    }

    if (prevZ >= -21.2) {
      if (z < -21.2) {
        if (this.zone2Unlocked && Math.abs(x) <= 3.6) {
          return [x, z];
        }
        return [Math.max(-22.0, Math.min(22.0, x)), -21.2];
      }
      return this.clampZone1(x, z);
    }

    if (prevZ > -28.0) {
      if (z >= -21.2) return this.clampZone1(x, z);
      if (z <= -28.0) return this.clampZone2(x, z);
      return [Math.max(-3.6, Math.min(3.6, x)), z];
    }

    if (prevZ >= -86.5) {
      if (z > -28.0) {
        if (this.zone2Unlocked && Math.abs(x) <= 3.6) {
          return [x, z];
        }
        return [Math.max(-31.5, Math.min(31.5, x)), -28.0];
      }
      if (z < -86.5) {
        if (this.zone3Unlocked && Math.abs(x) <= 4.0) {
          return [x, z];
        }
        return [Math.max(-31.5, Math.min(31.5, x)), -86.5];
      }
      return this.clampZone2(x, z);
    }

    if (prevZ > -95.0) {
      if (z >= -86.5) return this.clampZone2(x, z);
      if (z <= -95.0) return this.clampZone3(x, z);
      return [Math.max(-4.0, Math.min(4.0, x)), z];
    }

    if (prevZ >= -182.0) {
      if (z > -95.0) {
        if (this.zone3Unlocked && Math.abs(x) <= 4.0) {
          return [x, z];
        }
        return [Math.max(-44.8, Math.min(44.8, x)), -95.0];
      }
      if (z < -182.0) {
        if (this.zone4Unlocked && Math.abs(x) <= 4.1) {
          return [x, z];
        }
        return [Math.max(-44.8, Math.min(44.8, x)), -182.0];
      }
      return this.clampZone3(x, z);
    }

    if (prevZ > -192.0) {
      if (z >= -182.0) return this.clampZone3(x, z);
      if (z <= -192.0) return this.clampZone4(x, z);
      return [Math.max(-4.1, Math.min(4.1, x)), z];
    }

    return resolveCityAndForestMovement(
      prevX,
      prevZ,
      x,
      z,
      (cx, cz) => this.clampZone4(cx, cz),
      this.zone4Unlocked,
    );
  }

  private spawnSewerEnemy(): void {
    const spots: Array<[number, number]> = [
      [-6.5, 4.0],
      [6.5, 4.0],
      [-6.5, -5.0],
      [6.5, -5.0],
      [-7.2, -10.5],
      [7.2, -10.5],
    ];
    const [bx, bz] = spots[Math.floor(this.nextRand() * spots.length) % spots.length];
    const [x, z] = resolveSewerStaticCollisions(
      bx + (this.nextRand() - 0.5) * 1.6,
      bz + (this.nextRand() - 0.5) * 1.6,
      0.8,
    );
    const kind: EnemyKind =
      this.nextRand() < 0.55 ? 'SlimeMusgo' : 'AranhaAbissal';
    const hp = kind === 'SlimeMusgo' ? 280 : 420;
    this.enemies.push({
      id: this.allocId(),
      kind,
      isBoss: false,
      zone: 4,
      inSewer: true,
      x,
      z,
      yaw: 0,
      hp,
      maxHp: hp,
      speed: kind === 'SlimeMusgo' ? 2.4 : 3.2,
      radius: kind === 'SlimeMusgo' ? 0.75 : 0.88,
      contactDamage: kind === 'SlimeMusgo' ? 20 : 28,
      attackTimer: 0,
      hitFlash: 0,
      homeX: x,
      homeZ: z,
    });
  }

  private getBossAscensionScale(): {
    tier: number;
    hpMult: number;
    dmgMult: number;
    spdMult: number;
  } {
    if (!this.isRoomEndgameUnlocked()) {
      return { tier: 0, hpMult: 1, dmgMult: 1, spdMult: 1 };
    }
    const tier = Math.max(1, this.endgameBossTier);
    return {
      tier,
      hpMult: 1 + tier * 0.35,
      dmgMult: 1 + tier * 0.18,
      spdMult: 1 + Math.min(0.35, tier * 0.04),
    };
  }

  private triggerEnemyCombatAction(
    enemy: ServerEnemy,
    targetX: number,
    targetZ: number,
    distTarget: number,
    dmgMult: number,
    cdMult: number,
  ): void {
    const dx = targetX - enemy.x;
    const dz = targetZ - enemy.z;
    const d = Math.max(0.05, Math.hypot(dx, dz));
    const nx = dx / d;
    const nz = dz / d;
    const baseYaw = Math.atan2(nx, nz);
    const dmg = enemy.contactDamage * dmgMult;
    const phase = enemy.phase ?? 1;

    if (enemy.isBoss) {
      const cycle = Math.floor(this.nextRand() * (phase === 2 ? 3 : 2));
      enemy.actionCooldown = (phase === 2 ? 1.55 : 2.35) * cdMult;

      if (enemy.kind === 'TitaClareira' || (enemy.kind === 'GolemBroto' && enemy.zone === 5)) {
        if (cycle === 0) {
          this.enemyTelegraphs.push({
            id: this.allocId(),
            ownerId: enemy.id,
            kind: 'slam',
            x: enemy.x,
            z: enemy.z,
            radius: phase === 2 ? 4.4 : 3.4,
            timer: 0.88,
            duration: 0.88,
            damage: dmg * 1.65,
            inSewer: enemy.inSewer,
          });
          if (phase === 2) {
            const count = 6;
            for (let i = 0; i < count; i++) {
              const ang = (i / count) * Math.PI * 2 + 0.25;
              this.enemyProjectiles.push({
                id: this.allocId(),
                kind: 'boss_emerald',
                x: enemy.x + Math.sin(ang) * 1.2,
                y: 1.2,
                z: enemy.z + Math.cos(ang) * 1.2,
                vx: Math.sin(ang) * 10.5,
                vz: Math.cos(ang) * 10.5,
                radius: 0.48,
                damage: dmg * 0.95,
                ttl: 1.6,
                inSewer: enemy.inSewer,
              });
            }
          }
        } else {
          this.enemyTelegraphs.push({
            id: this.allocId(),
            ownerId: enemy.id,
            kind: 'charge',
            x: targetX,
            z: targetZ,
            targetX,
            targetZ,
            radius: 1.85,
            timer: 0.72,
            duration: 0.72,
            damage: dmg * 1.4,
            inSewer: enemy.inSewer,
          });
        }
        return;
      }

      if (enemy.kind === 'MonarcaAbissal') {
        if (cycle === 0) {
          this.enemyTelegraphs.push({
            id: this.allocId(),
            ownerId: enemy.id,
            kind: 'abyssal_nova',
            x: targetX,
            z: targetZ,
            radius: phase === 2 ? 4.6 : 3.6,
            timer: 0.92,
            duration: 0.92,
            damage: dmg * 1.7,
            inSewer: enemy.inSewer,
          });
        } else if (cycle === 1) {
          const bolts = phase === 2 ? 7 : 5;
          for (let i = 0; i < bolts; i++) {
            const spread = (i - (bolts - 1) / 2) * 0.26;
            const ang = baseYaw + spread;
            this.enemyProjectiles.push({
              id: this.allocId(),
              kind: 'boss_crimson',
              x: enemy.x + Math.sin(ang) * 1.4,
              y: 1.25,
              z: enemy.z + Math.cos(ang) * 1.4,
              vx: Math.sin(ang) * 12.2,
              vz: Math.cos(ang) * 12.2,
              radius: 0.46,
              damage: dmg * 0.95,
              ttl: 1.75,
              inSewer: enemy.inSewer,
            });
          }
        } else {
          this.enemyTelegraphs.push({
            id: this.allocId(),
            ownerId: enemy.id,
            kind: 'charge',
            x: targetX,
            z: targetZ,
            targetX,
            targetZ,
            radius: 2.1,
            timer: 0.68,
            duration: 0.68,
            damage: dmg * 1.45,
            inSewer: enemy.inSewer,
          });
        }
        return;
      }

      if (cycle === 0) {
        this.enemyTelegraphs.push({
          id: this.allocId(),
          ownerId: enemy.id,
          kind: 'void_rupture',
          x: targetX,
          z: targetZ,
          radius: phase === 2 ? 3.6 : 2.9,
          timer: 0.85,
          duration: 0.85,
          damage: dmg * 1.55,
          inSewer: enemy.inSewer,
        });
        if (phase === 2) {
          this.enemyTelegraphs.push({
            id: this.allocId(),
            ownerId: enemy.id,
            kind: 'slam',
            x: enemy.x,
            z: enemy.z,
            radius: 3.4,
            timer: 0.85,
            duration: 0.85,
            damage: dmg * 1.35,
            inSewer: enemy.inSewer,
          });
        }
      } else if (cycle === 1) {
        const bolts = phase === 2 ? 5 : 3;
        for (let i = 0; i < bolts; i++) {
          const spread = (i - (bolts - 1) / 2) * 0.28;
          const ang = baseYaw + spread;
          this.enemyProjectiles.push({
            id: this.allocId(),
            kind: enemy.kind === 'ColossoCarmesim' ? 'boss_crimson' : 'boss_void',
            x: enemy.x + Math.sin(ang) * 1.25,
            y: 1.2,
            z: enemy.z + Math.cos(ang) * 1.25,
            vx: Math.sin(ang) * 11.4,
            vz: Math.cos(ang) * 11.4,
            radius: 0.45,
            damage: dmg * 0.92,
            ttl: 1.65,
            inSewer: enemy.inSewer,
          });
        }
      } else {
        this.enemyTelegraphs.push({
          id: this.allocId(),
          ownerId: enemy.id,
          kind: 'charge',
          x: targetX,
          z: targetZ,
          targetX,
          targetZ,
          radius: 1.8,
          timer: 0.7,
          duration: 0.7,
          damage: dmg * 1.4,
          inSewer: enemy.inSewer,
        });
      }
      return;
    }

    if (enemy.kind === 'EspectroAmetista') {
      enemy.actionCooldown = 2.05 * cdMult;
      const bolts = enemy.isNocturnal ? 2 : 1;
      for (let i = 0; i < bolts; i++) {
        const spread = bolts === 2 ? (i === 0 ? -0.14 : 0.14) : 0;
        const ang = baseYaw + spread;
        this.enemyProjectiles.push({
          id: this.allocId(),
          kind: 'amethyst',
          x: enemy.x + Math.sin(ang) * 0.9,
          y: 1.15,
          z: enemy.z + Math.cos(ang) * 0.9,
          vx: Math.sin(ang) * 10.6,
          vz: Math.cos(ang) * 10.6,
          radius: 0.42,
          damage: dmg * 0.95,
          ttl: 1.75,
          inSewer: enemy.inSewer,
        });
      }
    } else if (enemy.kind === 'SentinelaRunica') {
      enemy.actionCooldown = 2.35 * cdMult;
      for (let i = 0; i < 3; i++) {
        const ang = baseYaw + (i - 1) * 0.24;
        this.enemyProjectiles.push({
          id: this.allocId(),
          kind: 'runic',
          x: enemy.x + Math.sin(ang) * 1.0,
          y: 1.2,
          z: enemy.z + Math.cos(ang) * 1.0,
          vx: Math.sin(ang) * 11.8,
          vz: Math.cos(ang) * 11.8,
          radius: 0.4,
          damage: dmg * 0.85,
          ttl: 1.6,
          inSewer: enemy.inSewer,
        });
      }
    } else if (enemy.kind === 'SlimeMusgo' || enemy.kind === 'AranhaAbissal') {
      if (distTarget >= 2.2 && distTarget <= 9.5) {
        enemy.actionCooldown = 2.55 * cdMult;
        this.enemyTelegraphs.push({
          id: this.allocId(),
          ownerId: enemy.id,
          kind: 'charge',
          x: targetX,
          z: targetZ,
          targetX,
          targetZ,
          radius: 1.3,
          timer: 0.62,
          duration: 0.62,
          damage: dmg * 1.25,
          inSewer: enemy.inSewer,
        });
      }
    } else if (distTarget <= 4.4) {
      enemy.actionCooldown = 2.65 * cdMult;
      this.enemyTelegraphs.push({
        id: this.allocId(),
        ownerId: enemy.id,
        kind: 'slam',
        x: enemy.x + nx * 1.1,
        z: enemy.z + nz * 1.1,
        radius: enemy.kind === 'ColossoCarmesim' ? 3.1 : 2.35,
        timer: 0.82,
        duration: 0.82,
        damage: dmg * 1.4,
        inSewer: enemy.inSewer,
      });
    }
  }

  private spawnNocturnalEnemy(zone: ZoneId): void {
    const id = this.allocId();
    const rx = this.nextRand();
    const rz = this.nextRand();
    let x = 0;
    let z = 0;
    let kind: EnemyKind = 'EspectroAmetista';
    let customName = 'Espectro Lunar';
    let hp = 195;
    let speed = 3.2;
    let radius = 0.88;
    let contactDamage = 18;

    if (zone === 1) {
      [x, z] = resolveZone1ActorObstacles(-17.0 + rx * 34.0, -16.0 + rz * 30.0, 0.5);
      if (Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z) < 9.0) {
        x = 12.0;
        z = -8.0;
      }
    } else if (zone === 2) {
      [x, z] = resolveZone2ActorObstacles(-26.0 + rx * 52.0, -79.0 + rz * 45.0, 0.5);
      kind = 'AranhaAbissal';
      customName = 'Caçador Noturno';
      hp = 540;
      speed = 3.7;
      contactDamage = 36;
    } else if (zone === 3) {
      [x, z] = resolveZone3ActorObstacles(-37.0 + rx * 74.0, -169.0 + rz * 64.0, 0.55);
      kind = 'SentinelaRunica';
      customName = 'Predador da Meia-Noite';
      hp = 820;
      speed = 3.05;
      radius = 1.02;
      contactDamage = 44;
    } else if (zone === 5 || zone === 6 || zone === 7) {
      const b = FOREST_ZONE_BOUNDS[zone];
      [x, z] = resolveSingleForestCollisions(
        zone,
        b.minX + 6 + rx * (b.maxX - b.minX - 12),
        b.minZ + 6 + rz * (b.maxZ - b.minZ - 12),
      );
      kind = zone === 5 ? 'EspectroAmetista' : 'SentinelaRunica';
      customName = zone === 6 ? 'Predador da Meia-Noite' : 'Caçador Noturno';
      hp = zone === 6 ? 860 : 620;
      speed = 3.25;
      radius = 0.98;
      contactDamage = zone === 6 ? 44 : 36;
    }

    this.enemies.push({
      id,
      kind,
      customName,
      isNocturnal: true,
      isBoss: false,
      zone,
      x,
      z,
      yaw: 0,
      hp,
      maxHp: hp,
      speed,
      radius,
      contactDamage,
      attackTimer: 0,
      actionCooldown: 0.7,
      hitFlash: 0,
      homeX: x,
      homeZ: z,
    });
  }

  private spawnSewerBoss(): void {
    const [x, z] = resolveSewerStaticCollisions(0, -11.5, 1.3);
    const asc = this.getBossAscensionScale();
    const hp = Math.round(1550 * asc.hpMult);
    this.enemies.push({
      id: this.allocId(),
      kind: 'GuardiaoObsidiana',
      customName: 'Rei dos Esgotos',
      isBoss: true,
      phase: 1,
      ascensionTier: asc.tier > 0 ? asc.tier : undefined,
      zone: 4,
      inSewer: true,
      x,
      z,
      yaw: 0,
      hp,
      maxHp: hp,
      speed: Number((2.3 * asc.spdMult).toFixed(2)),
      radius: 1.45,
      contactDamage: Math.round(40 * asc.dmgMult),
      attackTimer: 0,
      actionCooldown: 1.4,
      hitFlash: 0,
      homeX: x,
      homeZ: z,
    });
  }

  private spawnBoss(zone: ZoneId): void {
    const id = this.allocId();
    const asc = this.getBossAscensionScale();
    const ascTier = asc.tier > 0 ? asc.tier : undefined;
    if (zone === 1) {
      const hp = Math.round(680 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'TitaClareira',
        isBoss: true,
        phase: 1,
        ascensionTier: ascTier,
        zone: 1,
        x: 7.0,
        z: -13.5,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: Number((2.05 * asc.spdMult).toFixed(2)),
        radius: 1.65,
        contactDamage: Math.round(22 * asc.dmgMult),
        attackTimer: 0,
        actionCooldown: 1.4,
        hitFlash: 0,
        homeX: 7.0,
        homeZ: -13.5,
      });
    } else if (zone === 2) {
      const hp = Math.round(1650 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'SenhorObsidiana',
        isBoss: true,
        phase: 1,
        ascensionTier: ascTier,
        zone: 2,
        x: 0.0,
        z: -72.0,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: Number((2.35 * asc.spdMult).toFixed(2)),
        radius: 1.85,
        contactDamage: Math.round(42 * asc.dmgMult),
        attackTimer: 0,
        actionCooldown: 1.4,
        hitFlash: 0,
        homeX: 0.0,
        homeZ: -72.0,
      });
    } else if (zone === 3) {
      const hp = Math.round(3200 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'MonarcaAbissal',
        isBoss: true,
        phase: 1,
        ascensionTier: ascTier,
        zone: 3,
        x: 0.0,
        z: -158.0,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: Number((2.55 * asc.spdMult).toFixed(2)),
        radius: 1.95,
        contactDamage: Math.round(64 * asc.dmgMult),
        attackTimer: 0,
        actionCooldown: 1.4,
        hitFlash: 0,
        homeX: 0.0,
        homeZ: -158.0,
      });
    } else if (zone === 5) {
      const [bx, bz] = resolveSingleForestCollisions(5, -108.0, -239.5);
      const hp = Math.round(1750 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'GolemBroto',
        customName: 'Guardião do Bosque Oeste',
        isBoss: true,
        phase: 1,
        ascensionTier: ascTier,
        zone: 5,
        x: bx,
        z: bz,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: Number((2.15 * asc.spdMult).toFixed(2)),
        radius: 1.5,
        contactDamage: Math.round(44 * asc.dmgMult),
        attackTimer: 0,
        actionCooldown: 1.4,
        hitFlash: 0,
        homeX: bx,
        homeZ: bz,
      });
    } else if (zone === 6) {
      const [bx, bz] = resolveSingleForestCollisions(6, 0.0, -342.0);
      const hp = Math.round(2400 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'ColossoCarmesim',
        customName: 'Senhor da Mata Norte',
        isBoss: true,
        phase: 1,
        ascensionTier: ascTier,
        zone: 6,
        x: bx,
        z: bz,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: Number((2.25 * asc.spdMult).toFixed(2)),
        radius: 1.65,
        contactDamage: Math.round(54 * asc.dmgMult),
        attackTimer: 0,
        actionCooldown: 1.4,
        hitFlash: 0,
        homeX: bx,
        homeZ: bz,
      });
    } else if (zone === 7) {
      const [bx, bz] = resolveSingleForestCollisions(7, 108.0, -239.5);
      const hp = Math.round(1950 * asc.hpMult);
      this.enemies.push({
        id,
        kind: 'GuardiaoObsidiana',
        customName: 'Vigia da Floresta Leste',
        isBoss: true,
        phase: 1,
        ascensionTier: ascTier,
        zone: 7,
        x: bx,
        z: bz,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: Number((2.25 * asc.spdMult).toFixed(2)),
        radius: 1.55,
        contactDamage: Math.round(48 * asc.dmgMult),
        attackTimer: 0,
        actionCooldown: 1.4,
        hitFlash: 0,
        homeX: bx,
        homeZ: bz,
      });
    }
  }

  private spawnEnemy(zone: ZoneId): void {
    const id = this.allocId();
    const rx = this.nextRand();
    const rz = this.nextRand();
    const rkind = this.nextRand();

    if (zone === 1) {
      let x = -18.0 + rx * 36.0;
      let z = -17.0 + rz * 33.0;
      if (Math.hypot(x - ALTAR_POS.x, z - ALTAR_POS.z) < 9.0) {
        x = 12.0;
        z = -6.0;
      }
      [x, z] = resolveZone1ActorObstacles(x, z, 0.45);
      const kind: EnemyKind = rkind < 0.65 ? 'SlimeMusgo' : 'GolemBroto';
      const hp = kind === 'SlimeMusgo' ? 75 : 155;
      this.enemies.push({
        id,
        kind,
        isBoss: false,
        zone,
        x,
        z,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: kind === 'SlimeMusgo' ? 2.3 : 1.75,
        radius: kind === 'SlimeMusgo' ? 0.72 : 0.95,
        contactDamage: kind === 'SlimeMusgo' ? 9 : 15,
        attackTimer: 0,
        hitFlash: 0,
        homeX: x,
        homeZ: z,
      });
    } else if (zone === 2) {
      const [x, z] = resolveZone2ActorObstacles(
        -26.5 + rx * 53.0,
        -80.0 + rz * 47.0,
        0.5,
      );
      const kind: EnemyKind =
        rkind < 0.62 ? 'EspectroAmetista' : 'GuardiaoObsidiana';
      const hp = kind === 'EspectroAmetista' ? 320 : 580;
      this.enemies.push({
        id,
        kind,
        isBoss: false,
        zone,
        x,
        z,
        yaw: 0,
        hp,
        maxHp: hp,
        speed: kind === 'EspectroAmetista' ? 3.1 : 2.0,
        radius: kind === 'EspectroAmetista' ? 0.85 : 1.15,
        contactDamage: kind === 'EspectroAmetista' ? 22 : 34,
        attackTimer: 0,
        hitFlash: 0,
        homeX: x,
        homeZ: z,
      });
    } else if (zone === 3) {
      const [x, z] = resolveZone3ActorObstacles(
        -38.0 + rx * 76.0,
        -171.0 + rz * 68.0,
        0.55,
      );
      const kind: EnemyKind =
        rkind < 0.42
          ? 'AranhaAbissal'
          : rkind < 0.78
            ? 'SentinelaRunica'
            : 'ColossoCarmesim';
      const hp =
        kind === 'AranhaAbissal'
          ? 450
          : kind === 'SentinelaRunica'
            ? 640
            : 1120;
      this.enemies.push({
        id,
        kind,
        isBoss: false,
        zone,
        x,
        z,
        yaw: 0,
        hp,
        maxHp: hp,
        speed:
          kind === 'AranhaAbissal'
            ? 3.55
            : kind === 'SentinelaRunica'
              ? 2.65
              : 1.95,
        radius:
          kind === 'AranhaAbissal'
            ? 0.85
            : kind === 'SentinelaRunica'
              ? 0.95
              : 1.22,
        contactDamage:
          kind === 'AranhaAbissal'
            ? 27
            : kind === 'SentinelaRunica'
              ? 36
              : 50,
        attackTimer: 0,
        hitFlash: 0,
        homeX: x,
        homeZ: z,
      });
    } else if (zone === 5 || zone === 6 || zone === 7) {
      const b = FOREST_ZONE_BOUNDS[zone];
      let rawX = b.minX + 6 + rx * (b.maxX - b.minX - 12);
      let rawZ = b.minZ + 6 + rz * (b.maxZ - b.minZ - 12);
      if (Math.hypot(rawX - b.teleportX, rawZ - b.teleportZ) < 6.5) {
        rawX = b.minX + 10;
        rawZ = b.minZ + 10;
      }
      const [x, z] = resolveSingleForestCollisions(zone, rawX, rawZ);
      const kind: EnemyKind =
        zone === 5
          ? rkind < 0.55
            ? 'GolemBroto'
            : 'EspectroAmetista'
          : zone === 6
            ? rkind < 0.45
              ? 'SentinelaRunica'
              : rkind < 0.8
                ? 'AranhaAbissal'
                : 'ColossoCarmesim'
            : rkind < 0.55
              ? 'AranhaAbissal'
              : 'GuardiaoObsidiana';
      const hp =
        kind === 'GolemBroto'
          ? 320
          : kind === 'EspectroAmetista'
            ? 440
            : kind === 'AranhaAbissal'
              ? 520
              : kind === 'SentinelaRunica'
                ? 680
                : kind === 'GuardiaoObsidiana'
                  ? 740
                  : 1080;
      this.enemies.push({
        id,
        kind,
        isBoss: false,
        zone,
        x,
        z,
        yaw: 0,
        hp,
        maxHp: hp,
        speed:
          kind === 'AranhaAbissal'
            ? 3.45
            : kind === 'EspectroAmetista'
              ? 3.05
              : kind === 'SentinelaRunica'
                ? 2.65
                : 2.05,
        radius:
          kind === 'ColossoCarmesim'
            ? 1.22
            : kind === 'GuardiaoObsidiana'
              ? 1.15
              : 0.92,
        contactDamage:
          kind === 'ColossoCarmesim'
            ? 48
            : kind === 'GuardiaoObsidiana'
              ? 38
              : kind === 'SentinelaRunica'
                ? 34
                : 28,
        attackTimer: 0,
        hitFlash: 0,
        homeX: x,
        homeZ: z,
      });
    }
  }

  public broadcast(): void {
    if (this.players.size === 0) return;
    const events = this.pendingEvents.splice(0, this.pendingEvents.length);
    const playersPayload = Array.from(this.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      character: p.character,
      platform: p.platform,
      x: p.x,
      z: p.z,
      yaw: p.yaw,
      hp: p.hp,
      maxHp: p.maxHp,
      speed: this.getEffectiveSpeed(p),
      damage: this.getEffectiveDamage(p),
      fireRate: this.getEffectiveFireRate(p),
      maxCarry: p.maxCarry,
      returnCooldown: p.returnCooldown,
      dashCooldown: Number(p.dashCooldown.toFixed(1)),
      dashMaxCooldown: this.getDashMaxCooldown(p),
      activeBuffs: p.activeBuffs.map((b) => ({
        ...b,
        remaining: Number(b.remaining.toFixed(1)),
      })),
      inSewer: p.inSewer,
      bielSkillCooldowns:
        p.character === 'francis' && p.francisColossus?.active
          ? {
              bolaDeFogo: Number(
                (p.francisColossus.skillCooldowns?.bolaDeFogo ?? 0).toFixed(1),
              ),
              estacaDeGelo: Number(
                (p.francisColossus.skillCooldowns?.estacaDeGelo ?? 0).toFixed(1),
              ),
              laminaDeAgua: Number(
                (p.francisColossus.skillCooldowns?.laminaDeAgua ?? 0).toFixed(1),
              ),
              chuvaDePedras: Number(
                (p.bielSkillCooldowns.chuvaDePedras ?? 0).toFixed(1),
              ),
            }
          : {
              bolaDeFogo: Number((p.bielSkillCooldowns.bolaDeFogo ?? 0).toFixed(1)),
              estacaDeGelo: Number((p.bielSkillCooldowns.estacaDeGelo ?? 0).toFixed(1)),
              laminaDeAgua: Number((p.bielSkillCooldowns.laminaDeAgua ?? 0).toFixed(1)),
              chuvaDePedras: Number((p.bielSkillCooldowns.chuvaDePedras ?? 0).toFixed(1)),
            },
      bielSkillRecast: this.getPlayerBielSkillRecast(p),
      unlockedSkills: p.unlockedSkills,
      equippedSkills: p.equippedSkills,
      castAnimTimer: p.castAnimTimer,
      hurtFlash: p.hurtFlash,
      invulnTimer: Number(p.invulnTimer.toFixed(2)),
      comboStep: p.comboStep,
      gold: p.gold,
      carriedDrops: p.carriedDrops,
      upgrades: p.upgrades,
      totalKills: p.totalKills,
      quests: p.quests,
      returnPoint: p.returnPoint,
      zone: p.inSewer ? 4 : this.getZoneFromCoords(p.x, p.z),
      francisGraniteStacks:
        p.character === 'francis' ? (p.francisGraniteStacks ?? 0) : undefined,
      francisMountainSkinTimer:
        p.character === 'francis' && (p.francisMountainSkinTimer ?? 0) > 0
          ? Number((p.francisMountainSkinTimer ?? 0).toFixed(1))
          : undefined,
      francisMountainShield:
        p.character === 'francis' && (p.francisMountainShield ?? 0) > 0
          ? Math.ceil(p.francisMountainShield ?? 0)
          : undefined,
      francisExhaustionTimer:
        p.character === 'francis' && (p.francisExhaustionTimer ?? 0) > 0
          ? Number((p.francisExhaustionTimer ?? 0).toFixed(1))
          : undefined,
      francisColossus:
        p.character === 'francis' && p.francisColossus?.active
          ? {
              ...p.francisColossus,
              hp: Math.max(0, Math.ceil(p.francisColossus.hp)),
              maxHp: Math.ceil(p.francisColossus.maxHp),
              shield: Math.ceil(p.francisColossus.shield ?? 0),
              timer: Number(Math.max(0, p.francisColossus.timer).toFixed(1)),
            }
          : null,
      martinsCadenceStacks:
        p.character === 'martins' ? (p.martinsCadenceStacks ?? 0) : undefined,
      martinsCadenceTimer:
        p.character === 'martins' && (p.martinsCadenceTimer ?? 0) > 0
          ? Number((p.martinsCadenceTimer ?? 0).toFixed(1))
          : undefined,
      martinsLastStrikeForm:
        p.character === 'martins' ? (p.martinsLastStrikeForm ?? 'soco') : undefined,
      martinsStepReachBuffTimer:
        p.character === 'martins' && (p.martinsStepReachBuffTimer ?? 0) > 0
          ? Number((p.martinsStepReachBuffTimer ?? 0).toFixed(1))
          : undefined,
      martinsGuardTimer:
        p.character === 'martins' && (p.martinsGuardTimer ?? 0) > 0
          ? Number((p.martinsGuardTimer ?? 0).toFixed(1))
          : undefined,
      martinsGuardBlocked:
        p.character === 'martins' ? Boolean(p.martinsGuardBlocked) : undefined,
      martinsGuardCounterTimer:
        p.character === 'martins' && (p.martinsGuardCounterTimer ?? 0) > 0
          ? Number((p.martinsGuardCounterTimer ?? 0).toFixed(1))
          : undefined,
      martinsCapoeiraStep:
        p.character === 'martins' ? (p.martinsCapoeira ? 1 : 0) : undefined,
      martinsUltTimer:
        p.character === 'martins' && p.martinsRoda
          ? Number(Math.max(0, p.martinsRoda.timer).toFixed(1))
          : undefined,
      martinsUltEmpowered:
        p.character === 'martins' && p.martinsRoda
          ? Boolean(p.martinsRoda.empowered)
          : undefined,
      taigaEssence:
        p.character === 'taiga' ? Math.round(p.taigaEssence ?? 0) : undefined,
      taigaTigerForm:
        p.character === 'taiga' ? Boolean(p.taigaTigerForm) : undefined,
      taigaQRecastTimer:
        p.character === 'taiga' && (p.taigaQRecastTimer ?? 0) > 0
          ? Number((p.taigaQRecastTimer ?? 0).toFixed(1))
          : undefined,
      taigaGuardTimer:
        p.character === 'taiga' && (p.taigaGuardTimer ?? 0) > 0
          ? Number((p.taigaGuardTimer ?? 0).toFixed(1))
          : undefined,
      taigaGuardShield:
        p.character === 'taiga' && (p.taigaGuardShield ?? 0) > 0
          ? Math.ceil(p.taigaGuardShield ?? 0)
          : undefined,
      taigaGuardStoredEnergy:
        p.character === 'taiga' && (p.taigaGuardStoredEnergy ?? 0) > 0
          ? Math.round(p.taigaGuardStoredEnergy ?? 0)
          : undefined,
      taigaRoarWindupTimer:
        p.character === 'taiga' && (p.taigaRoarWindupTimer ?? 0) > 0
          ? Number((p.taigaRoarWindupTimer ?? 0).toFixed(1))
          : undefined,
      taigaPredatorHasteTimer:
        p.character === 'taiga' && (p.taigaPredatorHasteTimer ?? 0) > 0
          ? Number((p.taigaPredatorHasteTimer ?? 0).toFixed(1))
          : undefined,
      taigaPredatorExecActive:
        p.character === 'taiga' ? Boolean(p.taigaPredatorExec) : undefined,
      taigaLeapActive:
        p.character === 'taiga' ? Boolean(p.taigaLeap) : undefined,
    }));

    for (const p of this.players.values()) {
      if (p.ws.readyState !== WebSocket.OPEN) continue;
      p.ws.send(
        JSON.stringify({
          type: 'room:state',
          payload: {
            roomCode: this.code,
            youId: p.id,
            players: playersPayload,
            orbs: this.orbs,
            enemies: this.enemies,
            enemyTelegraphs: this.enemyTelegraphs,
            enemyProjectiles: this.enemyProjectiles,
            drops: this.drops,
            chests: this.chests,
            bielPortals: this.bielPortals,
            bielAxiomZones: this.bielAxiomZones,
            taigaFireZones: this.taigaFireZones,
            zone1BossDefeated: this.zone1BossDefeated,
            zone2BossDefeated: this.zone2BossDefeated,
            zone3BossDefeated: this.zone3BossDefeated,
            zone2Unlocked: this.zone2Unlocked,
            zone3Unlocked: this.zone3Unlocked,
            zone4Unlocked: this.zone4Unlocked,
            worldTimeOfDay: this.worldTimeOfDay,
            isNight: this.isNight,
            endgameBossTier: this.endgameBossTier,
            events,
          },
        }),
      );
    }
  }
}

const rooms = new Map<string, CrossplayRoom>();

function getOrCreateRoom(codeRaw: string): CrossplayRoom {
  const code =
    codeRaw
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 14) || 'CLAREIRA-1';
  let room = rooms.get(code);
  if (!room) {
    room = new CrossplayRoom(code);
    rooms.set(code, room);
  }
  return room;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => r.players.size > 0)
      .map((r) => ({
        code: r.code,
        players: r.players.size,
        platforms: Array.from(r.players.values()).map((p) => p.platform),
      }));
    res.json({ rooms: list });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  let clientCounter = 1;
  wss.on('connection', (ws) => {
    const playerId = `p_${clientCounter++}_${Date.now().toString(36)}`;
    let currentRoom: CrossplayRoom | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as {
          type: string;
          roomCode?: string;
          name?: string;
          platform?: PlatformKind;
          character?: CharacterId;
          moveX?: number;
          moveZ?: number;
          dirX?: number;
          dirZ?: number;
          kind?: UpgradeKind | 'heal' | 'cooldowns' | 'wish';
          npcId?: NpcId;
          skill?: BielSkillId;
          targetDist?: number;
          serviceKind?: 'heal' | 'cooldowns' | 'wish';
          healAmount?: number;
          goldCost?: number;
          buffId?: CityBuffId;
        };

        if (msg.type === 'room:join') {
          if (currentRoom) currentRoom.removePlayer(playerId);
          currentRoom = getOrCreateRoom(msg.roomCode || 'CLAREIRA-1');
          const safeName = (msg.name || 'Biel').trim().slice(0, 16) || 'Biel';
          const platform: PlatformKind =
            msg.platform === 'mobile' ? 'mobile' : 'pc';
          const charId: CharacterId =
            msg.character && msg.character in CHAR_BASE
              ? msg.character
              : 'biel';
          currentRoom.addPlayer(playerId, ws, safeName, platform, charId);
          currentRoom.broadcast();
        } else if (msg.type === 'input:move' && currentRoom) {
          const p = currentRoom.players.get(playerId);
          if (p) {
            p.moveX = Number(msg.moveX) || 0;
            p.moveZ = Number(msg.moveZ) || 0;
          }
        } else if (msg.type === 'input:cast' && currentRoom) {
          currentRoom.performAttack(
            playerId,
            Number(msg.dirX) || 0,
            Number(msg.dirZ) || 0,
          );
        } else if (msg.type === 'input:martinsAim' && currentRoom) {
          currentRoom.updateMartinsRodaAim(
            playerId,
            Number(msg.dirX) || 0,
            Number(msg.dirZ) || 0,
          );
        } else if (msg.type === 'action:dash' && currentRoom) {
          currentRoom.performDash(
            playerId,
            Number(msg.dirX) || 0,
            Number(msg.dirZ) || 0,
          );
        } else if (msg.type === 'action:enterSewer' && currentRoom) {
          currentRoom.enterSewer(playerId);
        } else if (msg.type === 'action:exitSewer' && currentRoom) {
          currentRoom.exitSewer(playerId);
        } else if (msg.type === 'action:openChest' && currentRoom) {
          currentRoom.openChest(playerId);
        } else if (msg.type === 'action:upgrade' && currentRoom && msg.kind) {
          currentRoom.buyUpgrade(playerId, msg.kind as UpgradeKind);
        } else if (msg.type === 'action:skillReturn' && currentRoom) {
          currentRoom.useReturnSkill(playerId);
        } else if (msg.type === 'action:bielSkill' && currentRoom && msg.skill) {
          currentRoom.useBielSkill(
            playerId,
            msg.skill,
            Number(msg.dirX) || 0,
            Number(msg.dirZ) || 0,
            msg.targetDist !== undefined ? Number(msg.targetDist) : undefined,
          );
        } else if (msg.type === 'action:buySkill' && currentRoom && msg.skill) {
          currentRoom.buySkill(playerId, msg.skill);
        } else if (msg.type === 'action:toggleEquipSkill' && currentRoom && msg.skill) {
          currentRoom.toggleEquipSkill(playerId, msg.skill);
        } else if (msg.type === 'action:unlockZone2' && currentRoom) {
          currentRoom.unlockZone2(playerId);
        } else if (msg.type === 'action:unlockZone3' && currentRoom) {
          currentRoom.unlockZone3(playerId);
        } else if (msg.type === 'action:unlockZone4' && currentRoom) {
          currentRoom.unlockZone4(playerId);
        } else if (msg.type === 'action:citySanctuaryInteract' && currentRoom) {
          currentRoom.interactCitySanctuary(playerId);
        } else if (msg.type === 'action:npcInteract' && currentRoom) {
          currentRoom.interactNpc(playerId, msg.npcId);
        } else if (msg.type === 'action:cityNpcSell' && currentRoom) {
          currentRoom.interactCityNpcSell(playerId);
        } else if (msg.type === 'action:cityNpcService' && currentRoom) {
          const rawKind = (msg as { kind?: unknown }).kind;
          if (
            rawKind === 'heal' ||
            rawKind === 'cooldowns' ||
            rawKind === 'wish'
          ) {
            currentRoom.interactCityNpcService(
              playerId,
              rawKind,
              Number(msg.healAmount) || 0,
              Number(msg.goldCost) || 0,
              msg.buffId,
            );
          }
        }
      } catch {
        // Ignora pacotes inválidos
      }
    });

    ws.on('close', () => {
      if (currentRoom) {
        const code = currentRoom.code;
        currentRoom.removePlayer(playerId);
        if (currentRoom.players.size === 0) {
          rooms.delete(code);
        } else {
          currentRoom.broadcast();
        }
      }
    });
  });

  setInterval(() => {
    for (const room of rooms.values()) {
      if (room.players.size > 0) {
        room.tick(0.05);
        room.broadcast();
      }
    }
  }, 50);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Biel 3D Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
